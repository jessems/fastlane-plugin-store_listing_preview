require_relative 'spec_helper'

describe Fastlane::Actions::StoreListingPreviewAction do
  around { |example| Dir.mktmpdir { |dir| @dir = dir; example.run } }

  def preview(**options)
    options = { output_path: "#{@dir}/out", open: false }.merge(options)
    Fastlane::FastFile.new.parse("lane :test do store_listing_preview(#{options.inspect.sub(/\A\{/, '').sub(/\}\z/, '')}) end").runner.execute(:test)
  end

  def data
    JSON.parse(File.read("#{@dir}/out/index.html")[%r{<script type="application/json" id="data">(.*?)</script>}m, 1])
  end

  it "writes a page with its images next to it" do
    write(@dir, "m/en-US/title.txt" => "Fernly", "m/en-US/images/phoneScreenshots/1.png" => png(1080, 1920))
    expect(preview(android_metadata_path: "#{@dir}/m")).to eq(File.expand_path("#{@dir}/out/index.html"))
    image = data["stores"]["android"]["current"]["languages"]["en-US"]["sets"]["phoneScreenshots"].first
    expect(File).to exist("#{@dir}/out/#{image['src']}")
    expect(File.read("#{@dir}/out/index.html")).not_to include(@dir, "{{")
  end

  it "stores the same picture once" do
    write(@dir, "m/en-US/images/icon.png" => png(512, 512), "m/de-DE/images/icon.png" => png(512, 512))
    preview(android_metadata_path: "#{@dir}/m")
    expect(Dir["#{@dir}/out/images/*"].count).to eq(1)
  end

  it "keeps a listing text from ending the script" do
    text = "</script><script>alert(1)</script> <!-- \u2028 \\0 {{CSS}}"
    write(@dir, "m/en-US/full_description.txt" => text)
    preview(android_metadata_path: "#{@dir}/m")
    expect(data["stores"]["android"]["current"]["languages"]["en-US"]["texts"]["full_description"]).to eq(text)
    expect(File.read("#{@dir}/out/index.html").scan("</script>").count).to eq(2)
  end

  it "adds the older copy to compare with" do
    write(@dir, "new/en-US/title.txt" => "New", "old/en-US/title.txt" => "Old")
    preview(android_metadata_path: "#{@dir}/new", compare_android_metadata_path: "#{@dir}/old", compare_label: "Live")
    expect(data["stores"]["android"]["compare"]["languages"]["en-US"]["texts"]["title"]).to eq("Old")
    expect(data["compareLabel"]).to eq("Live")
  end

  it "replaces its own older page but never touches another folder" do
    write(@dir, "m/en-US/images/icon.png" => png(512, 512))
    preview(android_metadata_path: "#{@dir}/m")
    write(@dir, "m/en-US/images/icon.png" => png(512, 512, 200))
    preview(android_metadata_path: "#{@dir}/m")
    expect(Dir["#{@dir}/out/images/*"].count).to eq(1)

    write(@dir, "mine/images/holiday.png" => "x")
    expect { preview(android_metadata_path: "#{@dir}/m", output_path: "#{@dir}/mine") }.to raise_error(FastlaneCore::Interface::FastlaneError, /other files/)
    expect(File).to exist("#{@dir}/mine/images/holiday.png")
  end

  it "opens the page in the browser on a Mac" do
    write(@dir, "m/en-US/title.txt" => "Fernly")
    allow(FastlaneCore::Helper).to receive_messages(mac?: true, ci?: false, sh_enabled?: false)
    # Runs no command (sh_enabled?), but still checks the options
    expect(Fastlane::Actions).to receive(:sh_control_output).with("open", File.expand_path("#{@dir}/out/index.html"), any_args).and_call_original
    preview(android_metadata_path: "#{@dir}/m", open: true)
  end

  it "says so when there is no listing" do
    Dir.mkdir("#{@dir}/m")
    expect { preview(android_metadata_path: "#{@dir}/m") }.to raise_error(FastlaneCore::Interface::FastlaneError, /No listing found/)
  end
end
