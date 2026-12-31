require 'fastlane/plugin/store_listing_preview/version'

module Fastlane
  module StoreListingPreview
    # fastlane loads everything listed here when the plugin is used
    def self.all_classes
      Dir[File.expand_path('store_listing_preview/{actions,helper}/*.rb', __dir__)].sort
    end
  end
end

Fastlane::StoreListingPreview.all_classes.each { |file| require file }
