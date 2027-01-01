require 'fastlane/action'
require 'fastlane_core/configuration/config_item'
require_relative '../helper/listing_reader'
require_relative '../helper/page_builder'
require_relative '../helper/store_search'

module Fastlane
  module Actions
    module SharedValues
      STORE_LISTING_PREVIEW_PATH = :STORE_LISTING_PREVIEW_PATH
    end

    class StoreListingPreviewAction < Action
      def self.run(params)
        stores = {
          "ios" => listing(:ios, params[:ios_metadata_path], params[:ios_screenshots_path], params[:ios_primary_language],
                           params[:compare_ios_metadata_path], params[:compare_ios_screenshots_path]),
          "android" => listing(:android, params[:android_metadata_path], params[:android_changelogs_path], params[:android_default_language],
                               params[:compare_android_metadata_path], params[:compare_android_changelogs_path])
        }.compact
        UI.user_error!("No listing found. Set ios_metadata_path or android_metadata_path.") if stores.empty?
        add_other_apps(stores["ios"], params) if stores["ios"]

        data = {
          "stores" => stores,
          "compareLabel" => params[:compare_label],
          "limits" => StoreListingPreview::ListingReader::LIMITS,
          "app" => {
            "icon" => icon(params[:ios_icon_path]),
            "developer" => params[:developer_name], "category" => params[:category], "androidCategory" => params[:android_category],
            "price" => params[:price],
            "inAppPurchases" => params[:in_app_purchases]
          }.compact
        }
        path = File.expand_path(StoreListingPreview::PageBuilder.build(data, params[:output_path]))
        report(stores)
        UI.success("Store listing preview: #{path}")
        Actions.sh("open", path, log: false) if params[:open] && FastlaneCore::Helper.mac? && !FastlaneCore::Helper.ci?
        Actions.lane_context[SharedValues::STORE_LISTING_PREVIEW_PATH] = path
      end

      def self.listing(store, metadata, extra, primary, old_metadata, old_extra)
        current = read(store, metadata, extra, primary)
        return nil unless current
        { "current" => current, "compare" => read(store, old_metadata, old_extra, current["primary"]) }.compact
      end

      def self.read(store, metadata, extra, primary)
        return nil unless metadata || (store == :ios && extra)
        if store == :ios
          StoreListingPreview::ListingReader.ios(metadata_path: metadata, screenshots_path: extra, primary: primary)
        else
          StoreListingPreview::ListingReader.android(metadata_path: metadata, changelogs_path: extra, primary: primary)
        end
      end

      def self.add_other_apps(listing, params)
        return unless params[:search_terms] || params[:competitors]
        search = StoreListingPreview::StoreSearch.new(terms: params[:search_terms], competitors: params[:competitors], own: params[:app_identifier])
        languages = listing["current"]["languages"].keys
        listing["searches"] = search.for_languages(languages)
        listing["ratings"] = search.ratings(languages)
        UI.important("The page has other developers' icons and screenshots in it, so don't publish it") unless listing["searches"].empty?
      end

      def self.icon(path)
        return nil unless path
        { "path" => File.expand_path(path), "id" => "app-icon" }
      end

      def self.report(stores)
        stores.each do |store, listing|
          listing["current"]["languages"].each do |language, item|
            item["problems"].each { |problem| UI.important("#{store} #{language}: #{problem}") }
          end
        end
      end

      def self.description
        "Preview your App Store and Google Play listings as a web page before you upload them"
      end

      def self.details
        "Reads the folders that deliver and supply upload, and writes a page that shows every text and " \
          "screenshot where a customer would see it: product page and search results, per device, per language."
      end

      def self.authors
        ["jessems"]
      end

      def self.return_value
        "The path of the page"
      end

      def self.output
        [["STORE_LISTING_PREVIEW_PATH", "The path of the page"]]
      end

      def self.available_options
        [
          folder(:ios_metadata_path, "deliver's metadata folder", "metadata"),
          folder(:ios_screenshots_path, "deliver's screenshots folder", "screenshots"),
          folder(:android_metadata_path, "supply's metadata folder", "metadata/android"),
          folder(:android_changelogs_path, "Folder with <language>/changelogs, if not the Android metadata folder"),
          folder(:compare_ios_metadata_path, "An older copy of the metadata folder, to compare with"),
          folder(:compare_ios_screenshots_path, "An older copy of the screenshots folder, to compare with"),
          folder(:compare_android_metadata_path, "An older copy of the Android metadata folder, to compare with"),
          folder(:compare_android_changelogs_path, "Folder with the older changelogs, if not compare_android_metadata_path"),
          text(:compare_label, "What the older copy is, for example 'In the store'", "Before"),
          text(:ios_primary_language, "Primary language in App Store Connect (default: en-US if there is one)"),
          text(:android_default_language, "Default language in the Play Console (default: en-US if there is one)"),
          FastlaneCore::ConfigItem.new(key: :ios_icon_path, env_name: "STORE_LISTING_PREVIEW_IOS_ICON_PATH", optional: true,
                                       description: "The app icon (the App Store takes it from the build, so it isn't in the listing)",
                                       verify_block: proc { |value| UI.user_error!("No icon at '#{value}'") unless File.file?(value) }),
          text(:developer_name, "Developer name to show"),
          text(:category, "Category to show, in English; known ones are translated"),
          text(:android_category, "Google Play's category, if it has another name there, such as Tools for Utilities (default: category)"),
          text(:price, "Price for the button, such as '$4.99' (default: a free app)"),
          FastlaneCore::ConfigItem.new(key: :in_app_purchases, env_name: "STORE_LISTING_PREVIEW_IN_APP_PURCHASES", type: Boolean, default_value: false,
                                       description: "Show the 'In-App Purchases' line"),
          FastlaneCore::ConfigItem.new(key: :search_terms, env_name: "STORE_LISTING_PREVIEW_SEARCH_TERMS", optional: true, skip_type_validation: true,
                                       description: "Show the App Store's real results for these searches: a list for every language, or a hash of lists per language",
                                       verify_block: proc { |value| UI.user_error!("search_terms must be a list, or a hash of lists") unless value.kind_of?(Array) || value.kind_of?(Hash) }),
          FastlaneCore::ConfigItem.new(key: :competitors, env_name: "STORE_LISTING_PREVIEW_COMPETITORS", optional: true, type: Array,
                                       description: "App Store ids of apps to show next to yours, such as 'id123456789'; their subtitles come from their public App Store pages"),
          FastlaneCore::ConfigItem.new(key: :app_identifier, env_name: "STORE_LISTING_PREVIEW_APP_IDENTIFIER", optional: true,
                                       default_value: CredentialsManager::AppfileConfig.try_fetch_value(:app_identifier), default_value_dynamic: true,
                                       description: "Your bundle id, to find your ratings and your place in the results of search_terms"),
          text(:output_path, "Folder for the page", File.join(FastlaneCore::FastlaneFolder.path || ".", "store_listing_preview")),
          FastlaneCore::ConfigItem.new(key: :open, env_name: "STORE_LISTING_PREVIEW_OPEN", type: Boolean, default_value: true,
                                       description: "Open the page in the browser (macOS, not on CI)")
        ]
      end

      def self.text(key, description, default = nil)
        FastlaneCore::ConfigItem.new(key: key, env_name: "STORE_LISTING_PREVIEW_#{key.to_s.upcase}", description: description,
                                     default_value: default, optional: default.nil?)
      end

      # `default` is used only when that folder exists
      def self.folder(key, description, default = nil)
        path = default && File.join(FastlaneCore::FastlaneFolder.path || "fastlane", default)
        FastlaneCore::ConfigItem.new(key: key, env_name: "STORE_LISTING_PREVIEW_#{key.to_s.upcase}", description: description, optional: true,
                                     default_value: path && File.directory?(path) ? path : nil,
                                     verify_block: proc { |value| UI.user_error!("No folder at '#{value}'") unless File.directory?(value) })
      end

      def self.example_code
        [
          'store_listing_preview',
          'store_listing_preview(android_metadata_path: "listing/android", compare_android_metadata_path: "tmp/live", compare_label: "In the store")'
        ]
      end

      def self.category
        :app_store_connect
      end

      def self.is_supported?(_platform)
        true
      end
    end
  end
end
