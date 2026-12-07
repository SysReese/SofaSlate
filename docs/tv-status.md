# Reference TV and verification status

## SofaSlate 1.1.4 - 7 December 2026

SofaSlate 1.1.4 restores the Tizen 9 arrangement on Tizen 10. The TV starts `YxxkPd0OCG.CleanFrame` as the root app: `home_appid`, `startup_appid` and `booting_appid_backup` all point at it, `auto_start = 1`, and `memory/appfw/is_root_app_init_mode_fg = 1` keeps the web app in the foreground instead of hidden. The Home operation points at the app as well.

The owner confirmed a full power cycle opened SofaSlate directly after the Samsung boot animation, with no Samsung Home, and that standby wake opened SofaSlate directly. No boot-sequence row and no wake watcher are used in this arrangement. The 1.1.3 fallback configuration is still available as a private backup.

One behaviour was still under test when this note was written: roughly thirty seconds after standby wake the UI briefly reloaded. The suspected cause was a duplicate `app_launcher -s` from the wake watcher arriving during standby resume. The watcher is stopped in this arrangement. If the reload returns, the next suspect is the one-time self-raise in the app.

The app also self-raises once at 1.2 seconds when it is started hidden, which covers the Tizen 10 boot manager starting the root app in the background.

## SofaSlate 1.1.3 - 7 December 2026

SofaSlate 1.1.3 was the startup release before the root-app variant and remains the fallback. The splash screen was removed completely; the Home UI is the first SofaSlate paint. On the Q8F, standby wake opens SofaSlate directly with no Samsung Home and a brief black transition. A full boot shows the Samsung first screen, then SofaSlate automatically in roughly 10-30 seconds.

The app remains a Tizen web app. Samsung Home stays the root app; a boot-sequence entry, boot hook and persistent `deviced` watcher raise CleanFrame after boot and standby. The live generation uses the `SofaSlateQ8F` certificate and was installed fresh, with preferences restored. The Home button opens SofaSlate. No splash assets remain in the widget.

## SofaSlate 1.0.0 - 6 December 2026

SofaSlate 1.0.0 is the first stable release. It was installed on the Q8F on Tizen 10.0, software 2103.1, and confirmed by the owner: full Home UI, six Home apps, twelve photo wallpapers, eleven live loops, the video input picker, Sound Output and five-minute standby.

The physical Home button opens SofaSlate. On a full boot the TV shows its first screen and then raises SofaSlate automatically, roughly 10-15 seconds after power-on. Samsung Home remains the stable root app; the boot/Home result uses a device-specific boot-sequence entry, a boot hook and the system Home operation. It is not part of the portable app install. See [supported devices](supported-devices.md) and [verification scope](verification-scope.md).

Do not treat this as a compatibility claim for another model, size, region or firmware. Keep the private recovery baseline and restore Samsung Home before uninstalling SofaSlate or changing its identity.

## Independent Q8F firmware recovery - 23 November 2026

The owner's Samsung firmware update moved this TV to Tizen 10, software 2103.1, removed CleanFrame and reset the native Home/startup values to Samsung Home. Developer access was recovered and the same physical device verified against its signing identity. The existing signed 0.9.0 package installed and launched; the owner confirmed it opened with reset preferences.

The former SDK package-name execution workaround is rejected on this firmware. A temporary signed diagnostic running as application UID 5001 read the exact current Home/startup baseline, saved privately alongside the original Tizen 9 baseline. A guarded native Home API call from that app returned permission denied (-13); readback stayed at Samsung Home. The native boot-eligibility query also returned false in this app context. This is not evidence that every possible startup route is unsupported, but the previous integration has not been restored. Do not reuse the old firmware guard/baseline or claim Home and startup work from the app installation alone.

CleanFrame 1.0.0 was subsequently signed with the preserved author certificate, installed and launched. The owner confirmed Spotify as the sixth app, Snowfall in pines, and manual standby with one-press wake. The release adds five filmed loops (eleven total) and five-minute Home inactivity standby. The owner reports Start Screen Options contains Smart Hub Home (On), Samsung TV Plus (Off) and Multi-view mirroring (Off), with no Autorun Last App option. These menu values have not been changed.

A SmartThings cloud power-on rule waits after the reported power-on event, rechecks that the TV is still on, and launches CleanFrame. The owner confirmed automatic launch after Netflix and a normal remote off/on cycle in about thirty seconds with the original eight-second wait. CleanFrame did not open during the owner's test with a three-second wait. After restoring eight seconds, the owner again confirmed automatic launch in about thirty seconds on normal power-on. No always-on computer is required, but this route depends on internet/SmartThings. Full cold boot has not been tested. Native Home remains Samsung Home. Rule identifiers, recovery instructions and device evidence remain private.

## Independent Q8F video library - 14 November 2026

Developer access and the saved device identity were verified. CleanFrame 0.9.0 was signed with the existing author certificate, installed in place and launched successfully. Settings > Live wallpaper now contains Off and six freely licensed filmed video loops, with thumbnails and credits. Source/resource validation and all 581 public-font browser checks passed, including decoding and looping each video, media release on app handoff, persistence, migration, reduced motion and playback failure/retry. Every bundled video also decoded fully without errors using FFmpeg. Browser screenshots and signed package contents were reviewed. The owner confirmed that videos play and controls work on the physical TV after the requested playback and Netflix/Home navigation check. No native Home/startup setting was written, and the exact recovery baseline remains unchanged. The previous signed widget and source remain in the private 0.8.0 backup.

## Independent Q8F live wallpapers - 14 November 2026

Developer access and saved device identity were verified. CleanFrame 0.8.0 was signed with the existing author certificate, installed in place and launched successfully. Settings offered Off, Snowy cabin window and Winter campfire. Source/resource validation and all 540 public-font browser checks passed, including animation lifecycle, cancellation/failure, persistence and both preview sizes. Browser screenshots were reviewed. The owner confirmed the scenes worked, but found them unrealistic and requested freely licensed real footage instead; version 0.9.0 supersedes this generated collection. No native Home/startup setting was written. The previous signed widget and application source remain in the private recovery backup.

## Independent Q8F adaptation - 8 November 2026

The separate Q8F/Tizen 9 installation now has CleanFrame 0.7.0 with Video and Audio controls. The SDK confirmed an in-place installation and launch with its existing identity and author certificate. Video uses the public source APIs; Audio targets Samsung's native Sound Output menu. The owner confirmed that the installed Video popup lists inputs and opens the selected picture, with Home returning to CleanFrame. The owner also confirmed that Audio opens Sound Output directly and permits speaker selection. Source validation and all 504 public-font browser checks passed. No Home/startup setting was written for this update. Addresses, exact device identity, firmware, backups and diagnostic evidence remain in ignored `.local/`.

## Maintainer's Frame reference

Recorded through 20 October 2026. These results describe the maintainer's TV. Other models, firmware and operating systems need their own checks. Repo-only work must not contact the TV.

## Hardware and OS

| Item | Reference setup |
| --- | --- |
| TV | Samsung 55-inch The Frame, QA55LS03DAWXXY / LS03D |
| Firmware | 2130.0; displayed firmware string T-PTMDUABC-0090-2130.0 |
| OS and architecture | Tizen 9.0.0, ARMv7 / 32-bit ARM, confirmed by developer capability and native probe |
| Native helper environment | SDK user UID 901, .NET 6 runtime and required native libraries confirmed on this TV |
| Web engine | Exact Chromium/WebKit version has not been recorded; keep runtime ES5-compatible |

Developer Mode is enabled. The developer connection needed a full mains power cycle after enabling it. Network address, device identifier, signing material and diagnostic dumps are private local configuration.

## Current app and identity

CleanFrame 0.6.1 was signed, installed in place and launched on 20 October. The SDK reported installation complete, retained the app in its installed list and returned a successful launch. The author certificate and application identity stayed stable. The original Home/startup recovery snapshot and previous signed 0.6.0 package remain local.

- Package: `nClrkHome1`
- Application: `nClrkHome1.FrameHome`
- Display name: `CleanFrame` (earlier builds used `Frame Home Test`)

The current interface has List and Dock, independent appearance choices, an app editor, grouped Settings and fifteen wallpapers. Public builds contain Manrope, Geist and Newsreader. The public-source cleanup changed neither the installed widget nor the native configuration.

## Physically confirmed

The maintainer confirmed that the custom interface appears, opens Netflix and YouTube using the normal remote, and opens Other apps. The physical Home button from Netflix returns to CleanFrame. Netflix handles repeated Back inside its own app; an exit destination was not observed.

Netflix uses `org.tizen.netflix-app`. YouTube uses `9Ur5IzDKqV.TizenYouTube`, with `com.samsung.tv.cobalt-yt` as a fallback. These IDs came from this TV's installed-app list. Other TVs must discover their own IDs.

## Pending physical checks

The 0.6.1 installation and launch responses are command evidence. Current rendering, fonts, expanded catalogue, Settings and remote feel still need physical observation. Also pending are native Art Mode's destination, TV settings, corrected Samsung Home escape through `com.samsung.tv.csfs`, and normal power-on after streaming or Art Mode. An earlier report of startup after Netflix was provisional.

Browser and package checks establish source behaviour and archive contents. CPU-throttled Chromium timings are development comparisons; they are not TV benchmarks. Current browser checks are described in [testing](testing.md).

## Native Home and recovery

Native Home/startup was configured separately on 19 October. A guarded one-shot helper ran as the SDK user. Original typed values were saved privately before apply; exact-value restore/readback and reapply passed. The latest recorded readback assigns CleanFrame to Home, startup and boot-backup, with Home autostart enabled. The first-screen type still names Samsung Home.

Preserve this configuration and `.local/native-home/original.json`. Restore the original Home/startup values before uninstalling CleanFrame or changing its identity. The maintained command is `python3 scripts/native-home/run.py restore`; use it only in an explicitly authorised TV task. The earlier last-app-resume menu experiment does not describe the current native assignment.

The helper uses undocumented native operations, guarded for the reference identity and firmware. Its source is in `scripts/native-home/`; compiled tools, original values and diagnostics stay private. See [development](development.md), the [setup guide](agent-tv-setup-guide.md) and the [native helper notes](../scripts/native-home/README.md).

Implementation reference: [S90D firmware 2130 native Home work](https://github.com/splitcipher/couchroot/blob/83906b468836869933012da03a4018fb339462b3/docs/devices/s90d/README.md). That is a different model; it does not establish compatibility with another TV.
