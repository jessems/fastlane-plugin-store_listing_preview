require 'digest'
require 'fastimage'
require 'fastlane'
require 'deliver'
require 'supply'

module Fastlane
  module StoreListingPreview
    # Reads deliver's and supply's folders the way an upload would, into plain
    # hashes for the page. Images are only described here; PageBuilder copies them.
    class ListingReader
      IOS_TEXTS = %w(name subtitle promotional_text description keywords release_notes
                     marketing_url support_url privacy_url apple_tv_privacy_policy).freeze
      ANDROID_TEXTS = %w(title short_description full_description video).freeze
      LIMITS = {
        "ios" => { "name" => 30, "subtitle" => 30, "promotional_text" => 170, "description" => 4000,
                   "keywords" => 100, "release_notes" => 4000 },
        "android" => { "title" => 30, "short_description" => 80, "full_description" => 4000, "changelog" => 500 }
      }.freeze
      # What each store accepts per set
      MAX_SCREENSHOTS = { "ios" => 10, "android" => 8 }.freeze
      IMAGE_GLOB = "*.{png,jpg,jpeg}".freeze
      LANGUAGE = /\A[a-z]{2,3}(-[A-Za-z0-9]{2,8})*\z/

      # @param primary [String, nil] the app's primary language in App Store Connect
      def self.ios(metadata_path:, screenshots_path: nil, primary: nil)
        languages = {}
        each_language(metadata_path) { |language, dir| entry(languages, language)["texts"].merge!(read_texts(dir, IOS_TEXTS)) }
        ios_screenshot_folders(screenshots_path).each do |language, dir|
          entry(languages, language)["sets"].merge!(ios_sets(dir, languages[language]["problems"])) { |_, a, b| a + b }
        end
        apply_default_folder(languages)
        finish("ios", languages, primary)
      end

      def self.android(metadata_path:, changelogs_path: nil, primary: nil)
        languages = {}
        each_language(metadata_path) do |language, dir|
          item = entry(languages, language)
          item["texts"].merge!(read_texts(dir, ANDROID_TEXTS))
          item["images"] = android_images(dir)
          item["sets"] = android_sets(dir, item["problems"])
        end
        languages.each do |language, item|
          text = newest_changelog(File.join(changelogs_path || metadata_path, language, Supply::CHANGELOGS_FOLDER_NAME))
          item["texts"]["changelog"] = text if text
        end
        finish("android", languages, primary)
      end

      # What the page needs to know of an image; nil if it can't be read
      def self.describe(file)
        size = FastImage.size(file)
        return nil unless size
        { "path" => File.expand_path(file), "name" => File.basename(file), "w" => size[0], "h" => size[1],
          "id" => Digest::SHA256.file(file).hexdigest[0, 16] }
      end

      class << self
        private

        def entry(languages, language)
          languages[language] ||= { "texts" => {}, "sets" => {}, "images" => {}, "problems" => [] }
        end

        def each_language(root)
          subfolders(root).each do |dir|
            name = File.basename(dir)
            yield(name, dir) if name.match?(LANGUAGE) || name == "default"
          end
        end

        def subfolders(root)
          root ? Dir.glob(File.join(root, "*")).select { |path| File.directory?(path) }.sort : []
        end

        def read_texts(dir, keys)
          keys.each_with_object({}) do |key, texts|
            file = File.join(dir, "#{key}.txt")
            next unless File.file?(file)
            text = File.read(file, encoding: "UTF-8").delete_prefix("\uFEFF").scrub.strip
            texts[key] = text unless text.empty? # neither store is changed by an empty file
          end
        end

        # deliver also looks for language folders inside these two
        def ios_screenshot_folders(root)
          return [] unless root
          roots = [root] + subfolders(root).select { |dir| %w(appletv imessage).include?(File.basename(dir).downcase) }
          roots.flat_map { |dir| found = []; each_language(dir) { |language, path| found << [language, path] }; found }
        end

        def ios_sets(dir, problems)
          files = Dir.glob(File.join(dir, IMAGE_GLOB), File::FNM_CASEFOLD)
          # deliver skips the unframed originals once frameit has been run
          if files.any? { |file| file.downcase.match?(/_framed\.\w+\z/) }
            files = files.select { |file| file.downcase.match?(/framed|watch/) }
          end
          natural_sort(files).each_with_object({}) do |file, sets|
            image = describe(file)
            type = image && Deliver::AppScreenshot.calculate_display_type(file)
            if type
              (sets[type.to_s] ||= []) << image
            else
              problems << "#{File.basename(file)}: #{image ? "#{image['w']}×#{image['h']} is not an App Store screenshot size" : 'not a readable image'}"
            end
          end
        end

        def android_images(dir)
          Supply::IMAGES_TYPES.each_with_object({}) do |type, images|
            file = Dir.glob(File.join(dir, "images", "#{type}.{png,jpg,jpeg}"), File::FNM_CASEFOLD).last
            image = file && describe(file)
            images[type] = image if image
          end
        end

        def android_sets(dir, problems)
          Supply::SCREENSHOT_TYPES.each_with_object({}) do |type, sets|
            files = Dir.glob(File.join(dir, "images", type, IMAGE_GLOB), File::FNM_CASEFOLD).sort
            images = files.filter_map do |file|
              describe(file) || (problems << "#{type}/#{File.basename(file)}: not a readable image"; nil)
            end
            sets[type] = images unless images.empty?
          end
        end

        # App Store Connect ends up with this order: deliver sorts there by file name
        def natural_sort(files)
          files.sort_by { |file| File.basename(file).downcase.scan(/\d+|\D+/).map { |part| part.match?(/\d/) ? [0, part.to_i, part] : [1, 0, part] } }
        end

        def newest_changelog(dir)
          files = Dir.glob(File.join(dir, "*.txt"))
          file = files.select { |path| File.basename(path, ".txt").match?(/\A\d+\z/) }.max_by { |path| File.basename(path, ".txt").to_i }
          file ||= files.find { |path| File.basename(path) == "default.txt" }
          text = file && File.read(file, encoding: "UTF-8").scrub.strip
          text unless text.to_s.empty?
        end

        # deliver's `default` folder fills in what a language doesn't have itself
        def apply_default_folder(languages)
          return if languages.keys == ["default"] # nothing to fill in, so show it by itself
          default = languages.delete("default")
          return unless default
          languages.each_value do |item|
            item["texts"] = default["texts"].merge(item["texts"])
            item["problems"] |= default["problems"]
          end
        end

        def finish(store, languages, primary)
          return nil if languages.empty?
          languages.each_value { |item| add_limit_problems(store, item) }
          primary = nil unless languages.key?(primary)
          primary ||= languages.key?("en-US") ? "en-US" : languages.keys.min
          { "primary" => primary, "languages" => languages.sort.to_h }
        end

        def add_limit_problems(store, item)
          LIMITS.fetch(store).each do |key, limit|
            length = item["texts"][key].to_s.length
            item["problems"] << "#{key}: #{length} of #{limit} characters" if length > limit
          end
          item["sets"].each do |set, images|
            max = MAX_SCREENSHOTS.fetch(store)
            item["problems"] << "#{set}: #{images.count} screenshots, the store takes #{max}" if images.count > max
          end
        end
      end
    end
  end
end
