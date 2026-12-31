require_relative 'spec_helper'

describe Fastlane::StoreListingPreview::ListingReader do
  around { |example| Dir.mktmpdir { |dir| @dir = dir; example.run } }

  def ios(**options)
    described_class.ios(metadata_path: "#{@dir}/metadata", screenshots_path: "#{@dir}/screenshots", **options)
  end

  def android(**options)
    described_class.android(metadata_path: "#{@dir}/android", **options)
  end

  it "reads texts, trims them and leaves out empty files" do
    write(@dir, "metadata/en-US/name.txt" => "Fernly\n", "metadata/en-US/subtitle.txt" => "\n")
    expect(ios["languages"]["en-US"]["texts"]).to eq("name" => "Fernly")
  end

  it "never reads the reviewer's contact details" do
    write(@dir, "metadata/en-US/name.txt" => "Fernly", "metadata/review_information/demo_password.txt" => "secret")
    expect(ios["languages"].keys).to eq(["en-US"])
    expect(JSON.generate(ios)).not_to include("secret")
  end

  it "fills in missing texts from the default folder" do
    write(@dir, "metadata/default/support_url.txt" => "https://example.com", "metadata/default/name.txt" => "Default",
                "metadata/de-DE/name.txt" => "Fernly DE")
    expect(ios["languages"]).to match("de-DE" => hash_including("texts" => { "name" => "Fernly DE", "support_url" => "https://example.com" }))
  end

  it "groups screenshots by device and sorts them like App Store Connect" do
    write(@dir, "screenshots/en-US/10_a.png" => png(1290, 2796, 1), "screenshots/en-US/2_a.png" => png(1290, 2796, 2),
                "screenshots/en-US/1_pad.png" => png(2064, 2752))
    sets = ios["languages"]["en-US"]["sets"]
    expect(sets["APP_IPHONE_67"].map { |image| image["name"] }).to eq(["2_a.png", "10_a.png"])
    expect(sets["APP_IPAD_PRO_3GEN_129"].count).to eq(1)
  end

  it "uses only the framed screenshots when there are any, as deliver does" do
    write(@dir, "screenshots/en-US/1.png" => png(1290, 2796), "screenshots/en-US/1_framed.png" => png(1290, 2796, 9))
    expect(ios["languages"]["en-US"]["sets"]["APP_IPHONE_67"].map { |image| image["name"] }).to eq(["1_framed.png"])
  end

  it "reports what the stores would refuse" do
    write(@dir, "metadata/en-US/name.txt" => "x" * 31, "screenshots/en-US/odd.png" => png(100, 100), "screenshots/en-US/broken.png" => "no image")
    expect(ios["languages"]["en-US"]["problems"]).to contain_exactly(
      "name: 31 of 30 characters", "odd.png: 100×100 is not an App Store screenshot size", "broken.png: not a readable image"
    )
  end

  it "reads Android texts, images and screenshots" do
    write(@dir, "android/en-US/title.txt" => "Fernly", "android/en-US/images/icon.png" => png(512, 512),
                "android/en-US/images/phoneScreenshots/1.png" => png(1080, 1920))
    language = android["languages"]["en-US"]
    expect(language["images"]["icon"]).to include("w" => 512)
    expect(language["sets"].keys).to eq(["phoneScreenshots"])
  end

  it "shows the changelog of the highest version code, else default.txt" do
    write(@dir, "android/en-US/changelogs/9.txt" => "nine", "android/en-US/changelogs/10.txt" => "ten",
                "android/de-DE/changelogs/default.txt" => "immer")
    changelogs = android["languages"].transform_values { |language| language["texts"]["changelog"] }
    expect(changelogs).to eq("en-US" => "ten", "de-DE" => "immer")
  end

  it "can read the changelogs from another folder" do
    write(@dir, "android/en-US/title.txt" => "Fernly", "releases/en-US/changelogs/3.txt" => "three", "releases/fr-FR/changelogs/3.txt" => "trois")
    listing = android(changelogs_path: "#{@dir}/releases")
    expect(listing["languages"].keys).to eq(["en-US"])
    expect(listing["languages"]["en-US"]["texts"]["changelog"]).to eq("three")
  end

  it "picks the primary language: the given one, else en-US, else the first" do
    write(@dir, "metadata/de-DE/name.txt" => "a", "metadata/fr-FR/name.txt" => "b")
    expect(ios["primary"]).to eq("de-DE")
    expect(ios(primary: "fr-FR")["primary"]).to eq("fr-FR")
    write(@dir, "metadata/en-US/name.txt" => "c")
    expect(ios["primary"]).to eq("en-US")
  end
end
