require 'digest'
require 'fileutils'
require 'json'
require 'net/http'
require 'uri'
require_relative 'listing_reader'

module Fastlane
  module StoreListingPreview
    # Other apps for the App Store's lists, from Apple's public Search API
    # (https://performance-partners.apple.com/search-api). That has no subtitles,
    # so those come from the App Store pages of the apps you list as competitors.
    # Google has no such API, and its robots.txt rules out reading its search.
    class StoreSearch
      API = "https://itunes.apple.com".freeze
      PAGES = "https://apps.apple.com".freeze
      # For listing languages without a region, and regions that aren't a country
      COUNTRIES = {
        "ca" => "es", "cs" => "cz", "da" => "dk", "el" => "gr", "en" => "us", "he" => "il", "hi" => "in", "ja" => "jp", "ko" => "kr",
        "ms" => "my", "sv" => "se", "uk" => "ua", "vi" => "vn", "zh-hans" => "cn", "zh-hant" => "tw", "sl" => "si",
        "bn" => "in", "gu" => "in", "kn" => "in", "ml" => "in", "mr" => "in", "or" => "in", "pa" => "in", "ta" => "in", "te" => "in", "ur" => "pk"
      }.freeze
      LOOKED_AT = 50 # how far down the results to look for your own app
      SHOWN = 8
      SCREENSHOTS = 3
      DAY = 24 * 60 * 60 # Apple lets answers be kept this long
      # Apple allows about 20 calls a minute
      CALLS_AT_ONCE = 15
      PAUSE = 3.5
      PAGE_PAUSE = 4 # at one a second it refused after about 25
      PROBLEMS = [SystemCallError, SocketError, Timeout::Error, IOError, OpenSSL::SSL::SSLError, Net::ProtocolError, Net::HTTPBadResponse, JSON::ParserError].freeze

      class Refused < StandardError; end
      class Missing < Refused; end

      # @param terms [Array, Hash] search terms for every language, or per language
      # @param competitors [Array] App Store ids, such as "id123" or 123
      # @param own [String, nil] your app's bundle id, to find its place
      def initialize(terms: nil, competitors: nil, own: nil, cache: File.join(FastlaneCore.fastlane_user_dir, "store_listing_preview"))
        @terms = terms || []
        @competitors = Array(competitors).map { |id| id.to_s[/\d+\z/] || UI.user_error!("Not an App Store id: '#{id}'") }
        @own = own
        @cache = cache
        @calls = 0
        @found = {}
        @ratings = {}
      end

      def self.country(language)
        code = language.downcase
        region = code.split("-").drop(1).find { |part| part.match?(/\A[a-z]{2}\z/) }
        region || COUNTRIES[code] || COUNTRIES[code.split("-").first] || code.split("-").first
      end

      # @return [Hash] language => [{ "term", "country", "position", "apps" }]
      def for_languages(languages)
        find_own_id(languages.first) unless @competitors.empty?
        unknown = @terms.kind_of?(Hash) ? @terms.keys.map(&:to_s) - languages : []
        UI.important("search_terms: no listing in #{unknown.join(', ')}") unless unknown.empty?
        result = languages.to_h { |language| [language, searches(language)] }.reject { |_, searches| searches.empty? }
        copy_pictures(result)
        result
      end

      # Your own app's ratings, which each country counts for itself
      # @return [Hash] language => { "rating", "ratings", "country" }, without the stores that don't have the app
      def ratings(languages)
        return {} unless @own
        languages.to_h { |language| [language, rating(self.class.country(language))] }.compact
      end

      private

      def rating(country)
        return @ratings[country] if @ratings.key?(country)
        remember_rating(country, ask("lookup", bundleId: @own, country: country, entity: "software") || [])
        @ratings[country] ||= nil
      end

      def remember_rating(country, found)
        app = found.find { |one| one["bundleId"] == @own }
        @ratings[country] ||= facts(app, country).merge("country" => country.upcase) if app
      end

      # Saves a call per country: your app is then asked for together with the others
      def find_own_id(language)
        app = @own && (ask("lookup", bundleId: @own, country: self.class.country(language), entity: "software") || []).find { |one| one["bundleId"] == @own }
        @own_id = app["trackId"].to_s if app
      end

      def searches(language)
        country = self.class.country(language)
        terms = @terms.kind_of?(Hash) ? (@terms[language] || @terms[language.to_sym]) : @terms
        list = Array(terms).map { |term| term.to_s.strip }.reject(&:empty?).uniq.map { |term| search(term, country) }
        list << lookup(country) unless @competitors.empty?
        list.compact.reject { |item| item["apps"].empty? }
      end

      def search(term, country)
        @found[[term, country]] ||= begin
          found = ask("search", term: term, country: country, entity: "software", limit: LOOKED_AT)
          return nil unless found
          remember_rating(country, found)
          position = @own && found.index { |app| app["bundleId"] == @own }
          { "term" => term, "country" => country.upcase, "position" => position, "lookedAt" => found.count, "apps" => others(found, country).first(SHOWN) }
        end
      end

      def lookup(country)
        @found[[nil, country]] ||= begin
          found = ask("lookup", id: [*@competitors, @own_id].compact.uniq.join(","), country: country, entity: "software")
          return nil unless found
          remember_rating(country, found)
          { "term" => nil, "country" => country.upcase, "apps" => others(found.sort_by { |app| @competitors.index(app["trackId"].to_s) || @competitors.count }, country) }
        end
      end

      def others(found, country)
        found.reject { |app| @own && app["bundleId"] == @own }.map do |app|
          {
            **facts(app, country),
            "name" => app["trackName"], "developer" => app["artistName"], "category" => app["primaryGenreName"],
            "price" => app["price"].to_f.positive? ? app["formattedPrice"] : nil,
            "icon" => smaller(app["artworkUrl512"] || app["artworkUrl100"]),
            "iphone" => Array(app["screenshotUrls"]).first(SCREENSHOTS),
            "ipad" => Array(app["ipadScreenshotUrls"]).first(SCREENSHOTS)
          }.compact
        end
      end

      def facts(app, country)
        id = app["trackId"].to_s
        {
          "rating" => app["averageUserRating"].to_f, "ratings" => app["userRatingCount"].to_i, "age" => app["contentAdvisoryRating"],
          "bytes" => app["fileSizeBytes"]&.to_i, "updated" => app["currentVersionReleaseDate"], "languages" => app["languageCodesISO2A"]&.count,
          **(@competitors.include?(id) || (id == @own_id && @competitors.any?) ? page_facts(id, country) : {})
        }.compact
      end

      # What only the app's public page has. robots.txt leaves those pages open, unlike the search
      def page_facts(id, country)
        file = File.join(@cache, "pages", "#{country}-#{id}.json")
        unless File.file?(file) && Time.now - File.mtime(file) < 7 * DAY
          raise Refused, @pages_down if @pages_down
          UI.message("Reading the App Store pages of the competitors, slowly because Apple refuses too many at once") unless @read_pages
          sleep(PAGE_PAUSE) if @read_pages
          @read_pages = true
          keep(file, JSON.generate(read_page(fetch("#{PAGES}/#{country}/app/id#{id}"))))
        end
        JSON.parse(File.read(file, encoding: "UTF-8"))
      rescue Missing
        {}
      rescue *PROBLEMS, KeyError, TypeError, NoMethodError, Refused => e
        UI.important("Some subtitles are missing: the App Store pages stopped answering (#{e.message.lines.first.to_s.strip[0, 100]}). Run this again later for the rest") unless @pages_down
        @pages_down ||= e.message
        File.file?(file) ? JSON.parse(File.read(file, encoding: "UTF-8")) : {}
      end

      # Apple's own data for the page. An app without a subtitle gets its category there, as in the store
      def read_page(html)
        html = html.dup.force_encoding("UTF-8").scrub
        data = JSON.parse(html[%r{<script[^>]*id="serialized-server-data"[^>]*>(.*?)</script>}m, 1] || raise(Refused, "Apple changed its pages"))
        page = (data.kind_of?(Hash) ? data.fetch("data") : data).first.fetch("data")
        lockup = page.fetch("lockup")
        counts = page.dig("shelfMapping", "productRatings", "items", 0, "ratingCounts")
        {
          "subtitle" => lockup["subtitle"], "inAppPurchases" => lockup.dig("offerDisplayProperties", "hasInAppPurchases"),
          # The Search API still has the older kind, such as 12+ for 13+
          "age" => (page.dig("shelfMapping", "information", "items") || []).map { |row| row["summary"].to_s }.find { |text| text.match?(/\A\d+\+\z/) },
          "stars" => counts.kind_of?(Array) && counts.count == 5 ? counts.map(&:to_i) : nil # five stars first
        }.compact
      end

      def smaller(url)
        url&.sub(/\d+x\d+bb/, "192x192bb")
      end

      # @return [Array, nil] the apps; nil when Apple can't be reached and nothing was kept
      def ask(kind, **query)
        url = "#{API}/#{kind}?#{URI.encode_www_form(query)}"
        file = File.join(@cache, "answers", "#{Digest::SHA256.hexdigest(url)[0, 32]}.json")
        unless File.file?(file) && Time.now - File.mtime(file) < DAY
          begin
            raise Refused, @down if @down # asking on would only make it worse
            wait_for_turn
            answer = fetch(url)
            JSON.parse(answer).fetch("results")
            keep(file, answer)
          rescue *PROBLEMS, KeyError, Refused => e
            @down = e.message
            kept = File.file?(file)
            UI.important("Apple's search didn't answer (#{e.message}). #{kept ? "Showing the results of #{File.mtime(file).strftime('%F')}." : "Nothing for #{query[:term] || query[:bundleId] || 'competitors'} in #{query[:country]}."}")
            return nil unless kept
          end
        end
        JSON.parse(File.read(file, encoding: "UTF-8"))["results"].select { |app| app["kind"] == "software" }
      end

      def wait_for_turn
        @calls += 1
        UI.message("Apple allows about 20 searches a minute, so the rest goes slower") if @calls == CALLS_AT_ONCE + 1
        sleep(PAUSE) if @calls > CALLS_AT_ONCE
      end

      def fetch(url, redirects = 3)
        uri = URI(url)
        response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 20) { |http| http.get(uri.request_uri) }
        if response.kind_of?(Net::HTTPRedirection) && redirects.positive?
          target = URI.join(url, response["location"].to_s)
          return fetch(target.to_s, redirects - 1) if target.scheme == "https" && target.host == uri.host
        end
        raise Missing if response.kind_of?(Net::HTTPNotFound)
        raise Refused, "status #{response.code}" unless response.kind_of?(Net::HTTPOK)
        response.body
      end

      def keep(file, content)
        FileUtils.mkdir_p(File.dirname(file))
        part = "#{file}.#{Process.pid}.#{Thread.current.object_id}"
        File.binwrite(part, content)
        File.rename(part, file)
      end

      # Puts pictures where the addresses are; what can't be had is left out
      def copy_pictures(result)
        apps = result.values.flatten.flat_map { |search| search["apps"] }.uniq(&:object_id)
        urls = Queue.new
        apps.flat_map { |app| [app["icon"], *app["iphone"], *app["ipad"]] }.compact.uniq.each { |url| urls << url }
        urls.close
        pictures = {}
        lock = Mutex.new
        Array.new(6) do
          Thread.new do
            while (url = urls.pop)
              picture = picture(url)
              lock.synchronize { pictures[url] = picture }
            end
          end
        end.each(&:join)
        missed = pictures.count { |_, picture| picture.nil? }
        UI.important("#{missed} pictures of other apps couldn't be downloaded") if missed.positive?
        apps.each do |app|
          app["icon"] = pictures[app["icon"]]
          %w(iphone ipad).each { |key| app[key] = app[key].filter_map { |url| pictures[url] } }
          app.compact!
        end
      end

      def picture(url)
        uri = URI(url)
        return nil unless uri.scheme == "https" && uri.host.to_s.end_with?(".mzstatic.com")
        file = File.join(@cache, "pictures", "#{Digest::SHA256.hexdigest(url)[0, 32]}#{File.extname(uri.path)[/\A\.(jpe?g|png|webp)\z/i] || '.jpg'}")
        keep(file, fetch(url)) unless File.file?(file)
        ListingReader.describe(file)
      rescue *PROBLEMS, Refused, URI::InvalidURIError
        nil
      end
    end
  end
end
