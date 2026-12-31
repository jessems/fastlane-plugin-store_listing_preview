lib = File.expand_path("lib", __dir__)
$LOAD_PATH.unshift(lib) unless $LOAD_PATH.include?(lib)
require 'fastlane/plugin/store_preview/version'

Gem::Specification.new do |spec|
  spec.name          = 'fastlane-plugin-store_preview'
  spec.version       = Fastlane::StorePreview::VERSION
  spec.author        = 'Pingcoin'

  spec.summary       = 'Preview your App Store and Google Play listings as a web page before you upload them'
  spec.homepage      = 'https://github.com/Pingcoin/fastlane-plugin-store_preview'
  spec.license       = 'MIT'

  spec.files         = Dir['lib/**/*'] + Dir['assets/*'] + %w(README.md LICENSE CHANGELOG.md)
  spec.require_paths = ['lib']
  spec.metadata['rubygems_mfa_required'] = 'true'
  spec.required_ruby_version = '>= 3.0'

  # No dependency on fastlane: fastlane loads the plugin, so that would be circular
end
