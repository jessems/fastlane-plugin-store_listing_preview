require_relative 'spec_helper'

describe Fastlane::StoreListingPreview::StoreSearch do
  around { |example| Dir.mktmpdir { |dir| @dir = dir; example.run } }

  PICTURE = "https://is1-ssl.mzstatic.com/image/thumb/%s/392x696bb.png".freeze

  def app(id, **more)
    { "kind" => "software", "trackId" => id, "bundleId" => "com.example.app#{id}", "trackName" => "App #{id}", "artistName" => "Maker #{id}", "primaryGenreName" => "Utilities",
      "averageUserRating" => 4.5, "userRatingCount" => 1200, "price" => 0.0, "formattedPrice" => "Free", "artworkUrl512" => format(PICTURE, "icon#{id}").sub("392x696", "512x512"),
      "screenshotUrls" => Array.new(5) { |i| format(PICTURE, "#{id}-#{i}") }, "ipadScreenshotUrls" => [] }.merge(more.transform_keys(&:to_s))
  end

  # Nothing here goes to the internet
  def search(answers = [], **options)
    described_class.new(cache: @dir, **options).tap do |it|
      @asked = []
      allow(it).to receive(:sleep) { |seconds| @slept = @slept.to_f + seconds }
      allow(it).to receive(:fetch) do |url|
        next png(39, 69, url.sum % 255) if url.include?("mzstatic")
        @asked << url
        next @page if url.include?("apps.apple.com")
        raise SocketError, "offline" if answers == :offline
        JSON.generate("results" => answers)
      end
    end
  end

  it "finds the other apps and your place between them" do
    found = search([app(1), app(2, price: 4.99, formattedPrice: "$4.99"), app(3)], terms: ["plant care"], own: "com.example.app3").for_languages(["en-US"])["en-US"].first
    expect(found).to include("term" => "plant care", "country" => "US", "position" => 2)
    expect(found["apps"].map { |one| [one["name"], one["price"]] }).to eq([["App 1", nil], ["App 2", "$4.99"]])
    expect(found["apps"].first["iphone"].map { |image| image.values_at("w", "h") }).to eq([[39, 69]] * 3)
    expect(found["apps"].first["icon"]).to include("path", "id")
    expect(@asked.first).to include("term=plant+care", "country=us")
  end

  it "finds your ratings per country, from the results when you are in them" do
    it = search([app(1), app(3, averageUserRating: 4.87, userRatingCount: 39)], terms: { "en-US" => ["plants"] }, own: "com.example.app3")
    it.for_languages(%w(en-US de-DE))
    expect(it.ratings(%w(en-US de-DE de-CH))).to include("en-US" => include("rating" => 4.87, "ratings" => 39, "country" => "US"), "de-DE" => include("country" => "DE"))
    expect(@asked.grep(/lookup/).count).to eq(2) # not for the US
    expect(search([app(1)], own: "com.example.app3").ratings(["en-US"])).to eq({})
    expect(search([app(1)]).ratings(["en-US"])).to eq({})
  end

  it "takes terms per language and asks each country once" do
    terms = { "de-DE" => ["pflanzen"], "en-US" => ["plants", "plants", " "] }
    result = search([app(1)], terms: terms).for_languages(%w(de-DE en-US ja))
    expect(result.transform_values { |list| list.map { |one| [one["term"], one["country"]] } }).to eq("de-DE" => [%w(pflanzen DE)], "en-US" => [%w(plants US)])
    expect(@asked.count).to eq(2)
  end

  it "knows the country of every kind of language code" do
    codes = { "en-US" => "us", "ja" => "jp", "zh-Hans" => "cn", "ar-SA" => "sa", "es-MX" => "mx", "it" => "it", "sv" => "se", "sl-SI" => "si" }
    expect(codes.keys.map { |code| described_class.country(code) }).to eq(codes.values)
  end

  it "looks up chosen apps in the given order" do
    @page = page
    found = search([app(1), app(2)], competitors: ["id2", 1]).for_languages(["fr-FR"])["fr-FR"].first
    expect(found["apps"].map { |one| one["name"] }).to eq(["App 2", "App 1"])
    expect(found["term"]).to be_nil
    expect { search(competitors: ["Notes"]) }.to raise_error(FastlaneCore::Interface::FastlaneError, /Notes/)
  end

  def page(**lockup)
    data = { "lockup" => { "subtitle" => "Water on time", "offerDisplayProperties" => { "hasInAppPurchases" => true } }.merge(lockup),
             "shelfMapping" => { "productRatings" => { "items" => [{ "ratingCounts" => [8.000001, 1, 0, 0, 1] }] }, "information" => { "items" => [{ "title" => "Alter", "summary" => "13+" }] } } }
    %(<html><script type="application/json" id="serialized-server-data">#{JSON.generate("data" => [{ "data" => data }])}</script></html>)
  end

  it "reads the pages of competitors, also for the results they are in" do
    @page = page
    it = search([app(1), app(2, contentAdvisoryRating: "12+"), app(3)], terms: ["plants"], competitors: [2], own: "com.example.app3")
    results, chosen = it.for_languages(["en-US"])["en-US"]
    expect(results["apps"].map { |one| one["subtitle"] }).to eq([nil, "Water on time"])
    expect(chosen["apps"].find { |one| one["name"] == "App 2" }).to include("inAppPurchases" => true, "stars" => [8, 1, 0, 0, 1], "age" => "13+")
    expect(it.ratings(["en-US"])["en-US"]).to include("stars" => [8, 1, 0, 0, 1])
    expect(@asked.grep(/apps\.apple\.com/)).to contain_exactly("https://apps.apple.com/us/app/id2", "https://apps.apple.com/us/app/id3")
  end

  it "goes on without the pages when Apple changes them" do
    @page = "<html></html>"
    apps = search([app(1), app(2)], competitors: [1, 2]).for_languages(["en-US"])["en-US"].first["apps"]
    expect(apps.map { |one| [one["name"], one["subtitle"]] }).to eq([["App 1", nil], ["App 2", nil]])
    expect(@asked.grep(/apps\.apple\.com/).count).to eq(1)
  end

  it "keeps the answers, also for when Apple can't be reached" do
    search([app(1)], terms: ["plants"]).for_languages(["en-US"])
    search([app(1)], terms: ["plants"]).for_languages(["en-US"])
    expect(@asked).to be_empty
    Dir["#{@dir}/answers/*"].each { |file| File.utime(Time.now - 200_000, Time.now - 200_000, file) }
    expect(search(:offline, terms: ["plants"]).for_languages(["en-US"])["en-US"].first["apps"].count).to eq(1)
    expect(search(:offline, terms: ["other"]).for_languages(["en-US"])).to eq({})
  end

  it "slows down before Apple's limit" do
    search([app(1)], terms: Array.new(17) { |i| "plants #{i}" }).for_languages(["en-US"])
    expect(@slept).to eq(7.0)
  end

  it "only downloads pictures from Apple" do
    one = app(1, screenshotUrls: ["https://example.com/x.png", "http://a.mzstatic.com/x.png"])
    expect(search([one], terms: ["plants"]).for_languages(["en-US"])["en-US"].first["apps"].first["iphone"]).to eq([])
  end
end
