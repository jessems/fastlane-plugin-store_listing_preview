# Changelog

## 0.6.1

Changed: languages have their own bar above the screens, with arrows to go through them. Click the name for the whole list, which now gets the full height of the sidebar.

## 0.6.0

New: for the apps in `competitors`, also the subtitle, the number of ratings per star and in-app purchases, from their App Store pages.

New: a Competitors screen, with your listing next to theirs.

## 0.5.1

New: your own App Store ratings, per country, when you use `search_terms` or `competitors`. They come from the same Apple service.

## 0.5.0

New: the App Store listing as an ad, in search results, on the Search tab, on the Today tab and on other apps’ pages.

New: other apps in the App Store's search results and ads. `search_terms` shows the real results for your searches with your app at its place, and `competitors` the apps you choose.

Changed: search results on iPhone and iPad look like the current App Store, with a grey button and a line with the category and developer.

Fixed: the device could be a little too large for the window until you switched to another screen.

## 0.4.0

New: zoom, from 25% to 400%. Use the buttons at the bottom, `+` and `-`, a pinch, or ctrl/⌘ with the wheel; `0` fits the window again and `A` is the actual size. Drag to move around when it doesn't fit. The address keeps the zoom; links with the old "actual size" still work.

New: known categories are translated, with the stores' own names. `android_category` is for a category with another name on Google Play.

Fixed:

- App Store: text showed below the floating tab bar, and on the open iPhone Duo the bar slid under the camera.
- App Store: a description that broke off at an empty line ended in a lone "…".
- Web search results cut off the last screenshots.
- The browser window stayed light in dark appearance, and "Free" wasn't translated on the web.
- Safari stretched the screenshots and cut off their sides.
- The device was a little too tall for the window at first.

## 0.3.2

Fixed: on a Mac, the action stopped with "unknown keyword: :log" instead of opening the page.

## 0.3.1

Fixed: the highlight disappeared while moving to the option you picked. Now it glides there.

## 0.3.0

A new look: a sidebar with screens and languages, devices to pick by shape, light in the colours of the app icon, and a screenshot viewer. Devices fit the window, side by side they scroll together, and there are keys for dark, landscape, full length and actual size.

## 0.2.0

Renamed from `store_preview` to `store_listing_preview`: the gem, the action, the environment variables and the default output folder.

## 0.1.1

Moved to github.com/jessems. No other changes.

## 0.1.0

First version: App Store and Google Play pages, search results, phones, tablets and web, all languages, dark appearance, and a comparison with an older copy.
