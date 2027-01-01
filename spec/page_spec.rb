require_relative 'spec_helper'
require 'open3'

# Opens the example in a real browser, because the page is built by JavaScript
describe "the page" do
  chrome = ENV["CHROME"] || ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", *%w(google-chrome chromium).map { |name| `which #{name}`.strip }]
           .find { |path| !path.empty? && File.exist?(path) }
  listing = File.expand_path("../example/fastlane", __dir__)

  before(:all) do
    skip("needs Chrome") unless chrome
    @dir = Dir.mktmpdir
    options = { ios_metadata_path: "#{listing}/metadata", ios_screenshots_path: "#{listing}/screenshots", android_metadata_path: "#{listing}/metadata/android",
                compare_ios_metadata_path: "#{listing}/before", compare_ios_screenshots_path: "#{listing}/screenshots", output_path: "#{@dir}/out", open: false, category: "Lifestyle", android_category: "House & Home" }
    config = FastlaneCore::Configuration.create(Fastlane::Actions::StoreListingPreviewAction.available_options, options)
    @page = Fastlane::Actions::StoreListingPreviewAction.run(config)
  end
  after(:all) { FileUtils.rm_rf(@dir) if @dir }

  {
    "store=ios&view=page&device=iphone&language=de-DE" => ["Fernly: Pflanzenpflege", "Laden", "Neuheiten", "Nothing changed in this language", "Lifestyle", 'aria-pressed="true" title="Fit the window (0)"'],
    "store=ios&view=page&device=ipad&language=ja" => ["Fernly 植物のお世話", "No iPad 13″ screenshots"],
    "store=ios&view=search&device=iphone&language=ar-SA" => ['dir="rtl"'],
    "store=ios&view=page&device=web&version=both&language=en-US" => ["Plant watering reminders", "Water on time, every time"],
    "store=ios&view=content&language=en-US" => ["<ins>", "<del>", "76 / 100"],
    "store=android&view=page&device=phone&language=en-US" => ["Install", "Watering reminders that fit", "trailer", "House &amp; Home"],
    "store=android&view=page&device=phone&language=ja-JP&zoom=150" => ["住まい＆インテリア", "150%", 'aria-pressed="false" title="Fit the window (0)"'],
    "store=ios&view=page&device=iphone&language=en-US&zoom=9999" => ["400%"],
    "store=ios&view=page&device=iphone&language=en-US&actual=" => ["100%"], # a link from before 0.4
    "store=android&view=about&device=tablet-10&language=en-US" => ["Works offline", "Faster photo diary"],
    "store=android&view=feature&device=web&language=ja-JP" => ["Feature graphic", "Fernly 植物のお世話"],
    "store=nonsense&view=x&device=y&language=zz" => ["Fernly: Plant Care"]
  }.each do |hash, expected|
    it "shows #{hash}" do
      html, = Open3.capture2(chrome, "--headless=new", "--disable-gpu", "--no-sandbox", "--user-data-dir=#{@dir}/chrome", "--dump-dom", "file://#{@page}##{hash}", err: File::NULL)
      stage = html[%r{<nav id="side".*?<dialog}m].to_s
      expected.each { |text| expect(stage).to include(text) }
    end
  end
end
