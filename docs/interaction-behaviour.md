# Interaction behaviour - 1.0.0

Settings > Live wallpaper shows Off and eleven filmed scenes with thumbnails: Snowfall in pines, Snowy woodland, Winter sunset, Above the winter forest, Log fireplace and Evening campfire. Moving focus leaves the applied scene unchanged; OK loads and saves the choice in place and updates the Home preview. Back cancels a pending poster load, including late callbacks, and restores the matching Settings row. Off restores the selected Norwegian photo. Choosing a flat background or another photo also turns live mode off. Photo rotation pauses during live mode; its setting is retained. Version 1.0 adds Snowy mountain cabin, Rain on the window, Icy woodland stream, Rain after dark and Lightning over the forest. Full Settings has nine rows. The library scrolls to keep its focused choice fully visible at both preview sizes. Clips loop silently offline. Home shows a small location/creator caption; Settings shows credit, licence URL and modification notice. A failed video shows its poster and Retry video; Back and Off stay available.

## Standby mode

After five minutes without input on visible, focused Home, CleanFrame hides the dock/list, Home controls and location/creator caption. The current wallpaper or live video stays visible with time, date and temperature at the top left. Settings > Standby mode > Start now enters the same view immediately. This is a display mode, not TV power standby.

The first remote key or pointer click restores the controls and is consumed, including held OK/Back repeats until key release. Editing panels and time spent in other apps do not count toward inactivity. Returning to CleanFrame restores controls and starts a fresh five-minute interval. The clock and weather continue updating. The application requests Samsung's screen saver to stay off while Home is visible, restoring it when entering panels or leaving the application; it does not alter global power settings. Standby does not overwrite appearance preferences.

## Home

- Dock: Six complete apps fit without scrolling. Longer rows scroll with Left/Right without wrapping. Up enters the top-right controls, starting with All apps or the last selected control. Left/Right moves between All apps, Video, Audio and Settings. Down or Back returns to the selected app. The clock, date and weather are at the top left.
- List: Up/Down scrolls the apps without wrapping. Right enters the bottom-right controls, aligned with the clock above. Up/Down moves between All apps, Video, Audio and Settings. Left or Back returns to the selected app. The list fades at both ends as it scrolls.
- Carousel: Up/Down moves through the Home apps without wrapping. The selected app stays centered while its neighbours recede. Right opens the same controls as List.
- OK opens the selected item. Focus alone never launches an app.
- Icons-only apps and controls reveal their names when focused. App presentation and control presentation are independent.
- Back from the app list or Dock opens a choice to stay or open Samsung Home.
- A panel keeps focus within its own controls. Back closes one panel at a time.
- Returning to the running launcher keeps the selected app or panel item. There is no auto-return timer. Held OK and Back keys act once until the key is released.

## Settings and appearance

Settings opens a grouped overview: Background, Live wallpaper, Standby mode, Layout, Typography, Focus, Apps on Home, Weather and clock, and Samsung. OK opens a group. Appearance groups use a two-pane screen with visible choices on the left and the committed Home preview on the right.

| Group | Choices |
| --- | --- |
| Background | Photo, Light, Dark; Wallpaper and Rotation when Photo is active |
| Live wallpaper | Off and eleven real winter/fire/rain videos, scrolling with remote focus |
| Standby mode | Start now; automatic after five minutes on Home |
| Layout | List, Dock or Carousel; independent Text, Icons or Both choices for apps and Home controls |
| Typography | Manrope, Neue Montreal, Mori, Pangram Sans, Geist and Newsreader, when available |
| Focus | Type or Glass; Soft, Frost or Clear tint material |
| Apps on Home | Membership and arrangement editor |
| Weather and clock | City search, current conditions, refresh, 24-hour or 12-hour time |
| Samsung | Samsung Home and TV settings |

Up/Down moves between rows. Left/Right moves between choices in a horizontal row. Focus alone changes neither the preview nor saved preferences in these appearance groups. Wallpaper has its own temporary photo preview, described below. OK applies the focused value. A checkmark identifies the applied value; the filled plate identifies remote focus. Applying the current value does not write again.

Material applies to a photographic Dock, or Glass focus on a photographic List. Inactive material choices remain visible with an explanation and are skipped during navigation. Their stored value is retained. Wallpaper and rotation are also inactive on flat backgrounds.

A font or photo change applies only after its resources are ready and storage succeeds. A load or storage failure keeps the previous appearance and checkmark, with a Try again action. Back cancels a pending change, leaves the group and keeps completed changes. Late load callbacks cannot apply a cancelled choice. There is no Save button. Returning to a group restores its last choice focus; returning to Settings restores its category focus. Rotation is nested within Background, and Back returns to its Rotation row.

The selected font applies to Home app names, the clock and Home controls, including Newsreader. Settings, All apps, the Home editor and status text retain Manrope. The preview shows the committed Home appearance and its clock continues to update. Pangram faces are available in Nathan's private build when the local files are present; their binaries are not included in the public source. An unavailable optional face is omitted. If the baseline font is slow or missing, Home remains usable with a local fallback and can recover when the font loads.

## Weather and clock

The clock uses the TV's local time, defaults to 24-hour format, and can be switched to 12-hour time with AM/PM. Settings > Weather and clock saves changes immediately. Existing app order and appearance choices are preserved.

Home shows time, date and temperature on one baseline in the same font and size, with two subtle vertical dividers. The date uses DD.MM. (for example 26.10.) and includes the year in its accessible label. Temperature retains the raised °C suffix and links to its provider, with full attribution and city/condition details in settings. Unavailable or stale Home temperatures use a dash; cached readings remain explicitly labelled in settings.

A fresh installation starts with Berlin, Germany. OK on Find a city opens Samsung's keyboard. Enter a name, choose Done, then choose a result using its region and country. Back from the keyboard cancels text entry; a second Back returns to Settings. Keyboard Backspace edits the text. A search never changes the saved city until a result is selected and saved successfully.

Current conditions and location search use the HTTPS Open-Meteo APIs. Temperatures are rounded to Celsius. Refresh runs every 15 minutes while the launcher is visible, with a one-minute retry after a failed request. The last successful reading can be shown for up to 24 hours, explicitly marked as cached after a failed refresh or when the reading is over 30 minutes old. No network request blocks app launching, the clock or navigation. Refresh weather retries immediately. Attribution is shown beside the data and in settings.

## Streaming apps

This adaptation starts with Netflix, Prime Video, WOW, Disney+ and YouTube. Existing saved Home orders remain unchanged. Primary shortcuts resolve against the installed app catalogue, preferring a known native ID and otherwise requiring a unique matching regional name. Other installed consumer apps can also be added to Home. Launching uses the public `tizen.application.launch` API with the app's native ID. Missing or ambiguous apps and denied launches produce a real error. No web player, placeholder success page or account credential is embedded.

## All apps

The panel reads `tizen.application.getAppsInfo` on entry and shows the filtered consumer apps alphabetically. Samsung's visibility flag alone also exposes system utilities, so EP packages, background services, ad players, account utilities, placeholders and duplicates are omitted. Known brands use bundled marks. Other apps use their local installed icon, with initials as a fallback.

The five-column grid scrolls with remote focus. OK launches an app; its On Home badge shows membership. Up from the first row reaches Apps on Home, which opens the editor. An API failure shows a retry and keeps saved Home choices. Browser previews report that installed-app discovery and launching require the TV.

## Apps on Home

Open the editor from Settings or All apps. On Home shows the current order on the left. Not on Home shows Recently removed first, followed by other installed apps on the right. Home holds one to nine apps.

- Reorder: OK on an app name picks it up. Up/Down moves it. OK places it and saves the order. Back puts an unplaced app back without saving that move.
- Remove: Right from an app name reaches Remove from Home. OK saves the removal and moves focus to the same app in Recently removed. The app stays installed.
- Add: OK on an app in Not on Home adds it and saves. A recently removed app returns to its previous position within the editing session; another app is added at the end. Focus follows the app to its Remove from Home control, so another OK can reverse the addition.
- Undo reverses a completed addition, removal or reorder from the current editing session. Done or Back closes the editor and keeps completed changes. Undo history ends when the editor closes.

Removing the last Home app or adding a tenth app is prevented. A failed storage write keeps the committed choices and order, with a retry message. Saved native app IDs and names survive a restart or a failed catalogue refresh.

## Samsung screens

CleanFrame has no Art Mode or dedicated Browser shortcut. Samsung Internet remains available in All apps through the normal installed-app catalogue.

Video opens a compact popup over Home. It reads the TV's inputs each time, marks the current input when reported, and labels disconnected inputs while skipping them during remote navigation. Up/Down chooses a row, OK switches and opens the native picture, and Back closes the popup and restores the Video icon. Refresh inputs reads the connections again. Focus alone never switches. A failed operation stays in the popup with an error. Back cancels pending follow-up actions; an input change already accepted by the TV cannot be undone by cancelling its callback.

Audio opens Samsung's Sound Output selector directly, including the speaker choices the TV supports. Selection and Bluetooth pairing remain in Samsung's native interface. Home returns to CleanFrame with the Audio icon selected. It does not confuse digital audio format with speaker output, or guess a list of available sound devices. The exact native destination must be checked on each model/firmware.

Samsung Home explicitly launches the original `com.samsung.tv.csfs` app, independently of the new Home assignment. The earlier `com.samsung.tv.coba.newhome` component did not open Smart Hub visibly and is no longer the escape target. TV settings still uses `com.samsung.tv.coba.setting`. Exact on-device destinations are recorded in docs/tv-status.md; launch callbacks alone are not visual proof. There is no blind power-key fallback.

All calls have bounded response handling. A failure leaves CleanFrame usable. No simulated device success views remain. Browser validation cannot confirm the visible Samsung destination.

## Preferences and wallpaper

The launcher stores appearance, Home order, recently removed apps, the last launched Home app, wallpaper and rotation locally. List and Dock share these preferences. The existing `cleanframe.home.v1` key is retained, with a fallback read from `cleanframe.shore.v1`. Legacy List maps to Dark + List + Type; Glass Dock and Glass Grid map to Photo + Dock + Glass. App order, wallpaper, rotation and the last Home app are preserved.

The gallery contains 12 Norwegian landscape wallpapers. A small location caption follows the displayed photo, including unsaved previews, and is hidden on flat backgrounds. Saved IDs from the replaced collection fall back to Geirangerfjord while preserving app order, rotation, weather location and clock format. Settings > Background > Wallpaper keeps the two-pane Settings frame. Up/Down browses a vertical thumbnail list without wrapping; the right-hand Home preview shows the candidate while the surrounding Settings backdrop stays on the applied photo. OK applies the focused photo and stays in Wallpaper. The tick marks the applied photo and preview status distinguishes unsaved browsing. Back restores the latest applied photo, cancels pending loading and returns to Background’s Wallpaper row. Photo and material assets change as one complete bundle; a failed load restores the applied preview and offers retry. Preview loading waits briefly for remote focus to settle. OK during loading queues application for that photo; another browse move or Back cancels it. Browsing never saves, and repeated OK on the applied photo does not write again.

Settings > Background > Rotation offers Fixed, Each time Home opens, Every 5 minutes, Every 15 minutes and Every hour. Each time Home opens advances once when the launcher loads; a return to the already-running launcher does not advance it. Timed rotation counts only visible Photo Home time in either List or Dock. Panels, flat backgrounds and time spent in other apps pause the cycle. Changing the photo or rotation mode starts a new interval.

Launcher wallpaper is separate from native Art Mode. Runtime photos, materials and available fonts are local assets; they do not require the Mac or a network download.

## Sources

- [Samsung Application API](https://developer.samsung.com/smarttv/develop/api-references/tizen-web-device-api-references/application-api.html): installed-app discovery and application control.
- [Samsung application termination guide](https://developer.samsung.com/smarttv/develop/guides/fundamentals/terminating-applications.html): exiting is not treated as a deterministic Samsung Home route.

The native Home operation and startup configuration from 19 October remain separate from this app update. Home from Netflix was confirmed for that configuration; power-on after Netflix remains provisional. Streaming apps retain their own Back navigation. Netflix did not exit on repeated Back in the observed test, so there was no app-exit destination to verify. No global Back interception or key-filter hook was installed. See [TV status](tv-status.md) for device evidence; this behaviour specification is not an installation or visual-verification record for 0.6.0.

## Clock and rendering

Both layouts show the TV's local time in the selected 24-hour or 12-hour format; 24-hour is the default and 12-hour includes AM/PM. Seconds are omitted. Time and date update together at the minute boundary and on return to the launcher, including across midnight and year changes. No separate date or clock panel is shown.

Photographic materials and blurred panel backgrounds are generated before packaging and stay aligned with the full-screen image. Photo colour and contrast metadata are also prepared offline. Navigation does not sample image pixels, run an optics engine or apply live backdrop blur. Flat backgrounds use matching light or dark panel colours. Focus feedback uses transforms and opacity; reduced motion removes animated scaling and movement while retaining opacity feedback.
