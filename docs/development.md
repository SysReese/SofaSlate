# Development

Version 1.0.0 adds five-minute idle standby and Settings > Standby mode > Start now. Standby only changes presentation: wallpaper/video and the top-left clock/date/temperature continue, controls and credits hide, and the first remote press/click wakes without activating anything. Focus loss, native launch, panels and visibility changes reset or stop the timer. `FrameDevice.keepAwake` requests Samsung AppCommon's screen-saver state only for visible Home. Eleven video choices now scroll with remote focus; asset work stays offline. Preferences and package identity remain unchanged. The firmware-recovery bootstrap is private packaging material, not a general preference migration.

Version 0.9.0 replaces the generated winter animation with six freely licensed filmed videos. `assets/live/catalog.js` defines the library; `app/live.js` owns one muted HTML5 video element. `main.js` owns selection, poster readiness, persistence and lifecycle. Keep `live` in appearance copies/migrations: missing preferences default to Off; the old cabin maps to Snowfall in pines and campfire maps to the real campfire. A choice applies after its poster decodes and the preference write succeeds. Failed video playback leaves the matching poster visible with an explicit retry in Settings. Full panels, native launches, document hiding and window blur release the media source and decoder; Home and the Settings detail preview reopen it. Reduced-motion users receive the still poster. The Norwegian photo and its rotation/material preferences remain intact.

## Browser preview

Start with Node.js 22+ and Python 3.10+, then `npm ci`. These are the supported development baselines; lower versions have not been checked. Install Chromium once with `npx playwright install chromium` for the optional browser tools. Linux hosts may also need Playwright's documented system dependencies (`npx playwright install --with-deps chromium`).

On Windows, or when Python is not named `python3`, set the `PYTHON` environment variable to the full Python executable path. The npm scripts and browser checks use that interpreter. Set `PYTHONUTF8=1` when using Python versions that default to a legacy Windows text encoding.

This adaptation starts with Netflix, Prime Video, WOW, Disney+ and YouTube. Existing saved Home orders are preserved. Primary shortcuts resolve the installed app ID before launching, including regional IDs; missing or ambiguous matches produce an error. Samsung Home remains under Settings > Samsung. Device installation and native Home routing still require separate on-TV verification.

`npm run dev` starts http://localhost:4795/home/, bound to this computer only. `/home/` serves `app/`, the same source used in the signed widget. Arrow keys, Enter and Escape mirror remote navigation. Device controls report that they require the TV; no success is simulated.

`npm run dev:public` serves the same interface using only the bundled public fonts, even when paid Pangram files exist locally. For a contributor's fresh clone, use the README and `docs/for-agents.md`; the signing/device setup below describes the reference machine and needs adaptation for another owner.

All UI assets, public fonts and the twelve Norwegian wallpapers are bundled. The Windows package uses public fonts. The upstream private Mac build can also include three locally installed Pangram families through an ignored build overlay; their binaries are not in the public source tree. Glass materials and blurred panel backgrounds are rendered ahead of time; see app/assets/wallpapers/README.md.

## Runtime map and compatibility

- `app/index.html` loads the device and weather adapters, gallery/font/palette catalogues, `assets/icons/metrics.js` and `main.js`, with `style.css`.
- `main.js` owns the List and Dock layouts, panel stack, focus, preferences and wallpaper timers. `device.js` owns installed-app discovery and Tizen calls. Keep device details in that adapter.
- `weather.js` uses bounded, cancellable XMLHttpRequests to the Open-Meteo forecast and geocoding APIs. The manifest grants Internet access only to those API origins. Current conditions are cached separately from preferences, and browser checks mock both services. `clockFormat` and validated `weatherLocation` are preserved by every preference write; migration defaults are 24-hour time and the default Berlin location.
- The logical stage is 1920 x 1080, scaled uniformly to the viewport. Check at 1920 x 1080 and 1280 x 720. Glass geometry and cached materials must stay aligned.
- Preferences use localStorage key `cleanframe.home.v1`, with a fallback read from `cleanframe.shore.v1`. Legacy fields are `dock`, `wallpaper`, `mode`, `lastApp` and `theme`. The 0.6 migration preserves app order, wallpaper, rotation and selection. Legacy `list` becomes Dark / List / Type; `shore` and `grid` become Photo / Dock / Glass. Appearance axes are stored separately. A saved dynamic app keeps its real app ID and name; discovery refreshes the installed catalogue. Keep migration checks when changing this format.
- `window.ShoreQA.state()` and `.where()` expose state and focus for browser tests. `minuteMs` can shorten rotation intervals in an isolated browser test.

This adaptation targets a Tizen 10.0 Samsung Q8F; the manifest requires 9.0 minimum. [TV status](tv-status.md) retains the upstream Frame experiment separately. Overscan's NUI WebView reported Chromium 120 on this TV; that does not prove identical behavior in the packaged web-app runtime. Keep runtime JavaScript ES5-compatible and verify any new DOM/CSS API on the target before claiming support. `node --check` checks syntax for Node; it does not enforce ES5 or TV API availability.

Home controls contain All apps, Video, Audio and Settings. Video queries `tizen.systeminfo` (`VIDEOSOURCE`) and switches through `tizen.tvwindow.setSource`, then opens the native TV viewer. Its `tv.window` privilege is public. Input discovery is repeated before switching, and cancellation/timeout suppresses late viewer launches. Audio uses a public application-control request to Samsung's native Sound Output screen (`org.tizen.menu`, `type=menuitem`, `menuitem=soundoutput`, `launchoption=pressed`). This route was inspected on the Q8F and its visible speaker selector confirmed by the owner; it is not a documented cross-model Samsung contract. Neither control requires a computer service or changes native Home/startup assignments. The video popup reuses the cached Home scene with an opaque panel and no live blur. Its flow-layout rows retain DOM order as source discovery completes.

Samsung Internet (`org.tizen.browser`) and Overscan remain available in All apps when installed. The Home caption shows local time, a numeric day/month date and temperature, separated by subtle vertical lines. Time and date share the same local Date instance and refresh together at the minute boundary and on return.

Keep material rendering in the development tools. See [asset generation](assets.md) and [testing](testing.md).

## Local TV tools and signing

The upstream Mac setup lives under `.local/` and is excluded from Git:

- `tizen-sdk/`: official Tizen SDK command-line tools, embedded Java and SDB.
- `certificates/private/`: Samsung-issued author/distributor certificates, private keys, protected PKCS12 files and their generated password.
- `certificates/ca/`: CA certificates from Samsung's Certificate Extension.
- `device.json`: TV host address.

`npm run package` builds the widget from `app/`, configures the workspace-local SDK and signing profile, then signs it with the official SDK. It writes `dist/CleanFrame-unsigned.wgt` and `dist/CleanFrame.wgt`. `scripts/font_assets.py` adds only the six approved local Pangram files when complete pairs are available, plus their generated CSS/catalogue. It never copies private fonts into `app/`. Public checkouts use Manrope, Geist and Newsreader.

`npm run export:public` is a separate offline, unsigned export. It always disables the proprietary overlay, includes the project/third-party notices and writes `dist/CleanFrame-public-unsigned.wgt`. It reads no signing credentials and contacts no TV. Use it for public build preparation; `npm run package` on this machine remains a personal build that can contain paid fonts. Asset release checks are listed in `docs/public-release.md`.

The SDK requires a terminal when it prompts for certificate passwords and whether to save them. The packaging script supplies the generated certificate password from the ignored private file and declines the optional password-saving prompts. It redacts that password from output. Login credentials are not required for routine packaging.

The initial upstream custom XML-signature implementation was rejected by the TV. Use the official SDK packager for future builds.

On Windows, `.local/build.json` supplies `sdk`, `profiles`, `profile` and `app_id`. `scripts/package_windows.py` invokes the official CLI with the Samsung Certificate Manager profile, using its saved credentials without command-line passwords. It bundles public fonts, checks the manifest identity and fresh signing output, and verifies both signature files and current launcher source. The Q8F package uses Tizen CLI 2.5.25 and its own author/distributor certificates. `.local/device.json` may also specify the absolute SDB executable path and, for native operations, the verified `deviceId`.

## Another checkout or Mac

Install the official [Samsung TV SDK](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) into `.local/tizen-sdk`, or copy this Mac's local tools when appropriate. To retain in-place app updates, securely transfer the existing author certificate and its password. Keep those credentials local.

For new certificates, use Samsung's [certificate setup](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html). The distributor certificate must include the target TV's DUID. A generic emulator certificate does not establish compatibility with this consumer TV.

Create `.local/device.json` with:

```json
{"host": "YOUR_TV_IP_ADDRESS"}
```

For developer access, connect the TV and Mac to the same network, enable Developer Mode in Apps > App Settings > 12345 and enter the Mac's local address. Fully restart the TV if the developer port remains closed.

## Install and launch

`npm run tv:install` uploads the signed widget with a unique build filename and calls Samsung's `vd_appinstall` command. It checks for `install completed` and confirms the app appears in the installed-app list. `sdb install` on this TV only uploaded the widget and did not install it.

`npm run tv:launch` opens the installed test. It does not change startup defaults. All device scripts use the app identity in `app/config.xml`; changing that identity would create a different application.

## Sources

- [Samsung developer connection steps](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html)
- [Samsung app-launch sample](https://github.com/SamsungDForum/LaunchApp)
- [Samsung remote input guide](https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html)

## Native Home and recovery

Native Home/startup is configured separately from the app installer. The one-shot helper in `scripts/native-home/` targets the pre-update Tizen 9 firmware and the former SDK-side execution path. On Tizen 10 that path is closed; the verified 1.0 startup setup is device-specific and recorded in [supported devices](supported-devices.md) and [verification scope](verification-scope.md). Do not reuse the Tizen 9 guard or baseline on a newer build. `docs/tv-status.md` describes the upstream Frame only.

Query with `python3 scripts/native-home/run.py query`. Restore the saved pre-integration Home/startup values with `python3 scripts/native-home/run.py restore`. On Windows, substitute the configured Python executable. The private baseline is `.local/native-home/original.json`; preserve it and do not replace it with the applied state. Keep a separate recovery copy containing the baseline, helper source/output, transport tools and instructions. Restore before uninstalling CleanFrame or changing its stable app identity.

To rebuild the one-shot helper with this Mac's private verified SDK:

```sh
DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1 DOTNET_CLI_HOME="$PWD/.local/native-home/cli" .local/native-home/dotnet-sdk/dotnet build scripts/native-home/Control.csproj -c Release --nologo -p:BaseIntermediateOutputPath="$PWD/.local/native-home/obj/" -o .local/native-home/out
```

The helper's output is not packaged inside the web app. Keep the original values, compiler, runtime output and all device diagnostics ignored.
