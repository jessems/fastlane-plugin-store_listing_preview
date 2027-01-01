require 'fileutils'
require 'json'

module Fastlane
  module StoreListingPreview
    # Writes index.html and an images folder next to it. The page needs no
    # server and loads nothing from the internet.
    class PageBuilder
      ASSETS = File.expand_path("../../../../../assets", __dir__)
      MARKER = '<meta name="generator" content="fastlane-plugin-store_listing_preview">'.freeze

      # @param listing [Hash] the page's data; image "path"s are replaced by relative "src"s
      # @return [String] path of the page
      def self.build(listing, output_path)
        page = File.join(output_path, "index.html")
        make_room(output_path, page)
        data = copy_images(listing, output_path)
        html = File.read(File.join(ASSETS, "page.html"), encoding: "UTF-8")
        parts = {
          "MARKER" => MARKER,
          "FONT" => [File.binread(File.join(ASSETS, "font", "bricolage.woff2"))].pack("m0"),
          "CSS" => asset("page.css") + asset("stores.css"),
          "DATA" => json_for_script(data),
          "JS" => %w(strings.js categories.js data.js app_store.js google_play.js content.js competitors.js page.js).map { |file| asset(file) }.join("\n")
        }
        File.write(page, html.gsub(/\{\{(\w+)\}\}/) { parts.fetch(Regexp.last_match(1)) })
        page
      end

      class << self
        private

        def asset(name)
          File.read(File.join(ASSETS, name), encoding: "UTF-8")
        end

        # Only ever clears a folder this plugin made
        def make_room(output_path, page)
          if File.directory?(output_path) && !Dir.empty?(output_path)
            ours = File.file?(page) && File.read(page, 2000, encoding: "UTF-8").to_s.scrub.include?(MARKER)
            UI.user_error!("#{output_path} has other files in it. Choose an empty folder for output_path.") unless ours
            FileUtils.rm_rf(File.join(output_path, "images"))
          end
          FileUtils.mkdir_p(File.join(output_path, "images"))
        end

        def copy_images(value, output_path)
          case value
          when Array then value.map { |item| copy_images(item, output_path) }
          when Hash
            return value.transform_values { |item| copy_images(item, output_path) } unless value.key?("path")
            # Named by content: the same picture in two languages is stored once
            src = "images/#{value['id']}#{File.extname(value['path']).downcase}"
            target = File.join(output_path, src)
            FileUtils.cp(value["path"], target) unless File.exist?(target)
            value.reject { |key, _| key == "path" }.merge("src" => src)
          else value
          end
        end

        # A listing text must not be able to close the script element
        def json_for_script(data)
          JSON.generate(data).gsub("<", '\u003c').gsub("\u2028", '\u2028').gsub("\u2029", '\u2029')
        end
      end
    end
  end
end
