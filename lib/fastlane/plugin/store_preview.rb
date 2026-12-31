require 'fastlane/plugin/store_preview/version'

module Fastlane
  module StorePreview
    # fastlane loads everything listed here when the plugin is used
    def self.all_classes
      Dir[File.expand_path('store_preview/{actions,helper}/*.rb', __dir__)].sort
    end
  end
end

Fastlane::StorePreview.all_classes.each { |file| require file }
