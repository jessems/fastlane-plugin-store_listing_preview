# Changelog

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
