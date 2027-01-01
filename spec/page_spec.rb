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

  def stage_at(page, hash, chrome)
    html, = Open3.capture2(chrome, "--headless=new", "--disable-gpu", "--no-sandbox", "--user-data-dir=#{@dir}/chrome", "--dump-dom", "file://#{page}##{hash}", err: File::NULL)
    html[%r{<nav id="side".*?<dialog}m].to_s
  end

  it "shows other apps from a search" do
    picture = { "src" => "images/x.png", "name" => "x.png", "w" => 392, "h" => 696, "id" => "x" }
    other = ->(name) { { "name" => name, "developer" => "Maker of #{name}", "category" => "Utilities", "rating" => 4.5, "ratings" => 12_345, "icon" => picture, "iphone" => [picture] * 3, "ipad" => [] } }
    searches = { "en-US" => [{ "term" => "plant care", "country" => "US", "position" => 1, "lookedAt" => 50, "apps" => [other["Moss"], other["Sprout"]] },
                             { "term" => "watering", "country" => "US", "position" => nil, "lookedAt" => 50, "apps" => [other["Drip"]] },
                             { "term" => nil, "country" => "US", "apps" => [other["Moss"].merge("subtitle" => "For shady corners", "inAppPurchases" => true, "stars" => [8, 1, 0, 0, 1])] }] }
    page = File.join(File.dirname(@page), "searched.html")
    File.write(page, File.read(@page).sub('"ios":{', "\"ios\":{\"searches\":#{JSON.generate(searches)},\"ratings\":{\"en-US\":{\"rating\":4.87,\"ratings\":39,\"country\":\"US\"},\"ja\":{\"rating\":0,\"ratings\":0,\"country\":\"JP\"}},"))

    results = stage_at(page, "store=ios&view=search&device=iphone&language=en-US", chrome)
    expect(results[/<div class="results">.*/m]).to match(/Moss.*Fernly.*Sprout/m) # at its own place
    expect(results).to include("number 2 now", "12K", "Maker of Moss", "--part: 97.4%")
    expect(stage_at(page, "store=ios&view=page&device=iphone&language=en-US", chrome)).to include("Ratings (39)", "4.9")
    expect(stage_at(page, "store=ios&view=page&device=iphone&language=ja", chrome)).to include("評価 (0)", "–")
    expect(stage_at(page, "store=ios&view=search&device=ipad&language=en-US&search=watering", chrome)).to include("Drip", "found in the first 50")
    expect(stage_at(page, "store=ios&view=adSearch&device=iphone&language=en-US", chrome)[/<div class="results">.*/m]).to match(/Fernly.*Moss.*Sprout/m)
    expect(stage_at(page, "store=ios&view=adProduct&device=iphone&language=en-US", chrome)).to include("Maker of Moss", "Sprout", "in its own way")
    expect(stage_at(page, "store=ios&view=search&device=iphone&language=de-DE", chrome)).not_to include("Moss")
    expect(stage_at(page, "store=ios&view=competitors&language=en-US", chrome)).to include("For shady corners", "17 characters", "12,345 ratings", "39 ratings", "5 ★: 8")
    expect(stage_at(page, "store=ios&view=competitors&language=de-DE", chrome)).to include("None of the chosen apps")
  end

  {
    "store=ios&view=page&device=iphone&language=de-DE" => ["Fernly: Pflanzenpflege", "Laden", "Neuheiten", "Nothing changed in this language", "Lifestyle", 'aria-pressed="true" title="Fit the window (0)"'],
    "store=ios&view=page&device=ipad&language=ja" => ["Fernly 植物のお世話", "No iPad 13″ screenshots"],
    "store=ios&view=search&device=iphone&language=ar-SA" => ['dir="rtl"'],
    "store=ios&view=page&device=web&version=both&language=en-US" => ["Plant watering reminders", "Water on time, every time"],
    "store=ios&view=adSearch&device=iphone&language=en-US" => ['class="ad-label">Ad<', "As an ad", "first keyword", "Lifestyle"],
    "store=ios&view=adTab&device=ipad&language=de-DE" => ['class="ad-label">Anzeige<', "Spiele, Apps, Storys und mehr"],
    "store=ios&view=adToday&device=ipad&language=en-US" => ['class="today-ad"', "custom product page", 'data-key="device-iphone" aria-pressed="true"'], # not on iPad
    "store=ios&view=adProduct&device=web&language=ar-SA" => ['dir="rtl"', "ربما يعجبك أيضًا", 'data-key="device-iphone" aria-pressed="true"'], # no ads on the web
    "store=android&view=adToday&device=phone&language=en-US" => ["Install"],
    "store=ios&view=content&language=en-US" => ["<ins>", "<del>", "76 / 100"],
    "store=android&view=page&device=phone&language=en-US" => ["Install", "Watering reminders that fit", "trailer", "House &amp; Home"],
    "store=android&view=page&device=phone&language=ja-JP&zoom=150" => ["住まい＆インテリア", "150%", 'aria-pressed="false" title="Fit the window (0)"'],
    "store=ios&view=page&device=iphone&language=en-US&zoom=9999" => ["400%"],
    "store=ios&view=page&device=iphone&language=en-US&actual=" => ["100%"], # a link from before 0.4
    "store=android&view=about&device=tablet-10&language=en-US" => ["Works offline", "Faster photo diary"],
    "store=android&view=feature&device=web&language=ja-JP" => ["Feature graphic", "Fernly 植物のお世話"],
    "store=ios&view=competitors&device=iphone&language=en-US" => ["Ratings &amp; Reviews"], # none chosen
    "store=nonsense&view=x&device=y&language=zz" => ["Fernly: Plant Care"]
  }.each do |hash, expected|
    it "shows #{hash}" do
      stage = stage_at(@page, hash, chrome)
      expected.each { |text| expect(stage).to include(text) }
    end
  end
end
