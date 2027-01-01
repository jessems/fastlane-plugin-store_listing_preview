# store_listing_preview: see your store listing before you upload it

A [fastlane](https://fastlane.tools) plugin that turns the texts and screenshots you're about to upload into a web page that looks like the App Store and Google Play. Switch language, device and appearance, and compare with what's in the store now.

![The new App Store page next to the one in the store](docs/app-store.jpg)

| Google Play, in the dark | All content, with changes marked |
|---|---|
| ![A Google Play listing on a phone](docs/google-play.jpg) | ![Every text with its length and changes](docs/all-content.jpg) |

fastlane's own preview (`deliver`'s `Preview.html`) is a plain list, for the App Store only.

## Install

Not on RubyGems yet, so add it to `fastlane/Pluginfile` by its address:

```ruby
gem "fastlane-plugin-store_listing_preview", git: "https://github.com/jessems/fastlane-plugin-store_listing_preview", tag: "v0.6.0"
```

If your `Gemfile` doesn't load the Pluginfile yet, add:

```ruby
plugins_path = File.join(File.dirname(__FILE__), "fastlane", "Pluginfile")
eval_gemfile(plugins_path) if File.exist?(plugins_path)
```

Then run `bundle install`.

## Use

```ruby
lane :preview do
  store_listing_preview
end
```

Without options it reads the folders `deliver` and `supply` use: `fastlane/metadata`, `fastlane/screenshots` and `fastlane/metadata/android`. It writes `fastlane/store_listing_preview/index.html` and opens it. Add `fastlane/store_listing_preview/` to your `.gitignore`.

To ask before an upload:

```ruby
lane :upload do
  store_listing_preview
  UI.user_error!("Not uploaded") unless UI.confirm("Does the listing look right?")
  upload_to_app_store(force: true, skip_binary_upload: true) # force skips deliver's own preview
end
```

To compare, pass an older copy of the folders, for example a fresh download or an earlier commit:

```ruby
store_listing_preview(
  compare_ios_metadata_path: "tmp/live/metadata",
  compare_ios_screenshots_path: "tmp/live/screenshots",
  compare_label: "In the store"
)
```

## Your app among the others

Give the searches you care about, and the App Store screens show the apps that are really there, with yours at its place. Your real ratings show too, in every language, because each country counts its own:

```ruby
store_listing_preview(
  app_identifier: "com.example.fernly", # default: the one in your Appfile
  search_terms: { "en-US" => ["plant care", "watering reminder"], "de-DE" => ["pflanzen gießen"] },
  competitors: ["id123456789"] # the number in an app's App Store address
)
```

A list instead of a hash counts for every language. Each language looks in its own country's store; pick the search above the device. Apple fills up searches with few results with well-known apps, so use words in the store's language.

**Competitors** are apps you choose yourself. They add:

- a choice "Chosen apps" next to your searches;
- a screen **Competitors**: your new texts and pictures next to theirs, with ratings, price, age, size, languages and last update;
- what Apple's Search API leaves out, read from each app's public App Store page: the **subtitle**, how many people gave each number of stars, and whether there are in-app purchases. You see it wherever these apps appear, also in the results of your searches. Your own app gets its star breakdown too.

Some things to know:

- The results come from Apple's public [Search API](https://performance-partners.apple.com/search-api). It has no subtitles (a grey bar, except for competitors), and its order can differ a little from the one on a device. It doesn't tell who advertises: next to your ad you see the normal results.
- The App Store pages aren't made for programs to read. They are read slowly (15 a minute, one per app and country) and kept for a week. If Apple refuses for a while, the rest comes the next time. If Apple changes them, you get grey bars again until this plugin is updated.
- Google has no such API, so Google Play's other apps stay grey.
- Apple allows about 20 searches a minute. Answers are kept for a day and pictures for good, in `~/.fastlane/store_listing_preview`; you can delete that folder at any time.
- **Don't publish the page.** It then has other developers' icons and screenshots in it, and Apple's terms only let you use those to promote the apps they belong to.

## What you can look at

| | App Store | Google Play |
|---|---|---|
| Screens | Product page, search results | Store listing, About this app, search results, feature graphic in a collection |
| Ads | In search results, on the Search tab, on the Today tab (iPhone only), on other apps’ pages | |
| Devices | iPhone 6.9″, 6.3″, 4.7″ and Duo, iPad 13″ and 11″, web | Phone, small phone, 7″ and 10″ tablet, web |
| Other screenshots | Mac, Apple Watch, Apple TV, Vision and iMessage: under the device line on the page | TV and watch: tabs on the web page |

- **All content** lists every text with its length and limit, including what customers never see (keywords), and every image at its size.
- **Ads:** how the listing looks as an Apple Ads placement, after the pictures in Apple’s help of December 2026. Apple may use a custom product page’s screenshots instead (the Today tab always does); those aren’t in the files, so you see the normal ones.
- **Languages:** the stores' own words are translated for Arabic, Chinese, Dutch, English, French, German, Italian, Japanese, Korean, Portuguese and Spanish; elsewhere they are English. That goes for known categories too, except Arabic ones in the App Store. Arabic, Hebrew, Persian and Urdu run from right to left.
- **Missing screenshots:** the page shows what a customer would get instead (another size, or the primary language) and says so.
- **Checks:** texts that are too long, wrong screenshot sizes, too many screenshots and unreadable images are shown on the page and in the terminal.
- **Finding your way:** the arrow keys (or the arrows next to the language) go through the languages and keep your place on the page. Click the language for the whole list; `Esc` closes it. `D` is dark, `R` turns the device, `F` shows the whole page. Side by side, both devices scroll together. A yellow dot marks a language that changed.
- **Zoom:** `+` and `-`, a pinch, or ctrl/⌘ with the wheel, up to 400%; drag to move around. `0` fits the window and `A` is the actual size. The size stays the same when you go through languages and devices.
- **Links:** the address keeps your choices, so you can send someone the exact screen. The page is a folder with no server or outside files, so any static host will do. Mind that an unreleased listing is then public.

## Options

| Option | Default | |
|---|---|---|
| `ios_metadata_path`, `ios_screenshots_path` | `fastlane/metadata`, `fastlane/screenshots` | |
| `android_metadata_path` | `fastlane/metadata/android` | |
| `android_changelogs_path` | the Android metadata folder | Folder with `<language>/changelogs`; the highest version code is shown |
| `compare_ios_metadata_path`, `compare_ios_screenshots_path`, `compare_android_metadata_path`, `compare_android_changelogs_path` | | The older copy |
| `compare_label` | `Before` | |
| `ios_primary_language`, `android_default_language` | `en-US`, else the first | What customers in other languages see |
| `ios_icon_path` | the Google Play icon | The App Store takes its icon from the build |
| `developer_name`, `category`, `price`, `in_app_purchases` | | Shown on the page; not part of the listing files. Give the category in English |
| `android_category` | `category` | When Google Play's name differs, such as Tools for Utilities |
| `search_terms`, `competitors` | | See [Your app among the others](#your-app-among-the-others) |
| `app_identifier` | the Appfile's | Your bundle id, to find your ratings and your place in the results |
| `output_path` | `fastlane/store_listing_preview` | Must be empty or an earlier preview |
| `open` | `true` | Open the browser (macOS, never on CI) |

Each has an environment variable: `STORE_LISTING_PREVIEW_` and the option in capitals. The lane gets the page's path back, also as `lane_context[SharedValues::STORE_LISTING_PREVIEW_PATH]`.

## How close is it?

- The web pages follow sizes and colours measured on apps.apple.com and play.google.com in December 2026. The phone and tablet screens are drawn after the store apps, without exact measurements. Both stores keep changing and test variants, so treat line breaks as a good estimate.
- Google Play's dark colours are estimates too; its website has no dark version.
- Ratings, downloads and age ratings aren't in the listing files. Except for App Store ratings with `search_terms` or `competitors`, they appear as grey bars, not made-up numbers.
- Google's typeface isn't included. Without Google Sans or Roboto on your computer, Play texts use another font.
- Not shown: app preview videos, the App Store's product page header image, in-app events and custom product pages. fastlane doesn't keep these in the folders this plugin reads.

## Develop

```bash
bundle install
bundle exec rake                                          # tests; the page tests need Chrome
cd example && bundle install && bundle exec fastlane preview
```

`lib/` reads the files and `assets/` is the page: plain JavaScript and CSS, no build step. Fernly, the app in `example/`, is made up.

MIT licence, except the typeface [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), which is under the [SIL Open Font License](assets/font/OFL.txt). Not affiliated with Apple or Google; App Store and Google Play are their trademarks.
