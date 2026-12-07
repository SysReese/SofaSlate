# SofaSlate

A quiet, self-owned home screen for Samsung Tizen TVs.

SofaSlate replaces the stock Smart Hub landing experience with one calm screen: a photograph or a filmed loop, the time, date and temperature, up to nine app shortcuts, and four controls for apps, video inputs, sound and settings. A short setup wizard handles the first run. It is built for the sofa, the remote, and a TV you actually own.

![SofaSlate home screen in Carousel layout with Netflix selected and controls on the right](docs/images/sofaslate-carousel.png)

![The setup wizard choosing a theme, with the live Home preview on the left](docs/images/sofaslate-setup.png)

> **One television, one firmware.**
>
> Samsung 75-inch Q8F, model `GQ75Q8FAAUXZG`, Tizen 10.0, software `T-RSLFDEUC-0100-2103.1`, ARMv7.
> No other model, panel size, region, firmware branch or Tizen release has been tested. Treat everything else as untested, not as supported.
>
> The source here is **1.2.1**. It passed the browser checks; the wizard has been run on the reference TV, and the rest of the release is being checked there now.

SofaSlate is a fork of [CleanFrame](https://github.com/nthnclrk/CleanFrame). The installed app deliberately keeps the CleanFrame name and identity (`YxxkPd0OCG.CleanFrame`) so in-place updates continue to work. SofaSlate is the project and repository name.

## What it does

- **Three Home layouts** - List, Dock and Carousel, with independent Text, Icons or Both presentation for apps and controls.
- **A first-run setup wizard**: choose a theme, photo, layout, clock, standby delay and apps, with the real Home screen updating behind each choice. Rerun it from Settings at any time.
- **22 photographs in eight themes**: Fjords, Nature, City lights, Neon nights, Animals, Cars, Night sky and Minimal, each with a location caption and pre-rendered glass materials.
- **Eleven filmed, silent loops** - snow, woodland, fire, rain and storm - with poster fallback and explicit retry.
- **Clock, date and temperature** in one baseline; 24- or 12-hour time and city search via Open-Meteo.
- **Up to nine Home apps**, discovered from the TV, reorderable with undo.
- **Home controls** - All apps, Video input picker, Samsung Sound Output and Settings.
- **Standby** - after 5, 10, 20 or 30 idle minutes, or never, the dock, controls and captions hide; the wallpaper, clock and weather remain. Any remote press wakes the controls without activating an app.
- **Home and boot integration** - on the verified Q8F, the physical Home button opens SofaSlate and the app is raised automatically after the TV's first screen.

Everything runs locally. The only network use is the optional weather/geocoding request to Open-Meteo. Runtime JavaScript is ES5-compatible and the interface renders on a 1920 × 1080 stage.

## Supported devices

| Device | Status | Details |
| --- | --- | --- |
| Samsung Q8F 75-inch `GQ75Q8FAAUXZG` | ✅ **Verified** | Tizen 10.0, `T-RSLFDEUC-0100-2103.1`, ARMv7. App 1.1.4 installed and confirmed: cold boot straight into SofaSlate after the Samsung boot animation, direct standby wake, Home button, full UI, six dock apps, live loops, inputs and sound. 1.2.1 is undergoing the same check on the TV. |
| Other Q8F sizes / regions | ⚠️ Untested | The app may run, but boot/Home integration is TV- and firmware-specific. No claim. |
| Samsung The Frame LS03D (upstream reference) | ⚠️ Untested by this fork | The upstream CleanFrame project was verified on this model on Tizen 9. This fork's 1.0 assets and startup behavior have not been tested there. |
| Other Samsung Tizen TVs | ❌ Not supported | A Tizen web app may install, but Home/boot behavior, app IDs and remote behavior are unverified. |
| Android TV, Google TV, LG webOS, Roku | ❌ Not supported | SofaSlate is a Tizen web app. |

The detailed record, including evidence and limits, is in [docs/supported-devices.md](docs/supported-devices.md) and [docs/verification-scope.md](docs/verification-scope.md).

## The Tizen 9 to 10 story

On this Q8F, CleanFrame ran as the Home app on Tizen 9. The November 2026 update to Tizen 10 removed the app, reset the Home and startup assignments, and closed the developer-side execution path that had been used to restore them. The app itself still installs and launches; the system assignment is what changed.

The full record - the before/after values, the three doors that closed, and what the evidence does and does not prove - is in [The Tizen 9 to Tizen 10 story](docs/tizen9-to-tizen10.md).

## Rooting (own risk)

The verified boot/Home integration uses privileged device access. The step-by-step guide is [Rooting a Samsung Tizen TV](docs/rooting.md). It is specific to this TV and firmware, can freeze or brick the TV, may void the warranty, and is not supported by Samsung. Use it only on hardware you own and can recover.

## Prerequisites

To run the browser preview:

- Node.js 22 or newer
- Python 3.10 or newer
- Git

To build and install on a TV:

- A Samsung Tizen TV with **Developer Mode** enabled
- Samsung **Tizen Studio / TV SDK** and **Samsung Certificate Manager**
- Your own **author** and **distributor** certificates; the distributor certificate must cover your TV
- The TV and PC on the same network

The signing and TV scripts in this repository were written for the owner's Windows PC and one Q8F. A fresh clone must create its own `.local/` configuration and certificates. The published source does not contain private keys, passwords, device IDs or network addresses.

## Install

### 1. Preview in the browser

```sh
git clone https://github.com/SysReese/SofaSlate.git
cd SofaSlate
npm ci
npm run dev:public
```

Open the URL printed by the preview. Arrow keys, Enter and Escape mirror the remote. Device actions report that they need the TV; nothing is simulated as successful.

### 2. Build and sign

Create your own Samsung certificate profile, then point `.local/build.json` at the SDK and profile. On Windows:

```sh
npm run package
```

This writes `dist/CleanFrame-unsigned.wgt` and `dist/CleanFrame.wgt`. The scripts check the manifest identity, the signature files and that the packaged launcher matches the source.

For an unsigned public widget, use:

```sh
npm run export:public
```

That build contains only bundled public fonts. It still needs your own identity and signing before installation.

### 3. Install on the TV

1. On the TV: **Samsung Home > Apps > App Settings**, enter `12345`, enable **Developer Mode**, and enter your PC's LAN address as **Host PC IP**.
2. Connect Tizen Studio's **Device Manager > Remote Device Manager** to the TV on port `26101`, or use the bundled SDB.
3. Install and launch:

```sh
npm run tv:info
npm run tv:install
npm run tv:launch
```

Keep the package ID and author certificate stable for in-place updates. For an independent installation, use your own app identity and certificates, and update the manifest checks and helper targets consistently.

### 4. Start at boot and open Home (advanced, TV-specific)

Installing the widget does **not** replace Samsung Home by itself. On the verified Q8F the TV is configured the way it was on Tizen 9:

- `db/appfw/home_appid`, `db/appfw/startup_appid` and `db/appfw/booting_appid_backup` all point at `YxxkPd0OCG.CleanFrame`.
- `db/menu/smart_hub/ontvsetting/auto_start` is `1`, so the TV starts a fixed app instead of resuming the last source.
- `memory/appfw/is_root_app_init_mode_fg` is `1`, so the root app is created in the foreground rather than hidden.
- The system Home operation points at `YxxkPd0OCG.CleanFrame`.
- No boot-sequence row and no wake watcher are needed: the TV starts the root app itself and resumes it after standby.

Starting the same app hidden is what fails on Tizen 10. The panel shows a still wallpaper, the UI never comes up, and the first boot after the change can freeze the TV. With the foreground flag and the root assignment, cold boot and standby wake both land in SofaSlate.

A second arrangement keeps Samsung Home as the root app and raises SofaSlate afterwards with a boot-sequence row, a boot hook and a wake watcher. It survives where the root assignment does not, and the guide documents both.

That configuration is specific to this TV and firmware, uses privileged device access, and is not part of the portable install. Do not attempt it without a recovery baseline. A firmware update can reset the keys and the boot hook. The step-by-step guide, including the exact values and the restore path, is [Rooting a Samsung Tizen TV](docs/rooting.md). Read its warnings first.

## Verified behavior on the Q8F

| Check | Result |
| --- | --- |
| Cold boot | Samsung boot animation, then SofaSlate directly; no Samsung Home; roughly 10-30 seconds |
| Standby wake | Opens SofaSlate directly, with no Samsung Home; brief black transition |
| Physical Home button | Opens SofaSlate |
| First paint | Full Home UI; no splash; standby starts after five idle minutes |
| Apps | Netflix, Prime Video, WOW, Disney+, YouTube and Spotify launch |
| Wallpapers | Twelve Norwegian photos and eleven live loops |
| Controls | Video input picker and Samsung Sound Output confirmed |
| Persistence | Preferences and app order survive relaunch and reboot |

The cold start is the Tizen **web runtime**, not the boot logic. Samsung Home is native and faster; a web app cannot match its first-frame time. Starting SofaSlate before the first screen was tested and caused network errors and missed launches, so the boot hook waits for `/tmp/firstscreen_done` first. Standby is different: the TV resumes the root app itself, with no Samsung Home and no splash.

## Development

```sh
npm run check          # JavaScript syntax, identity and bundled resources
npm run check:browser  # Playwright checks against a loopback preview
npm run check:public   # public-source checks
npm run export:public  # unsigned public widget
```

The browser checks never contact a TV. Read [docs/development.md](docs/development.md), [docs/interaction-behaviour.md](docs/interaction-behaviour.md), [docs/testing.md](docs/testing.md) and [docs/assets.md](docs/assets.md) before changing the app.

## Recovery and safety

- Keep a copy of the signed widget that matches the installed version.
- Keep the native Home/startup baseline private.
- Restore Samsung Home before uninstalling SofaSlate or changing its identity. The verified Q8F has no package-manager uninstall hook that would restore the previous home app automatically.
- A firmware update may reset the Home/boot configuration. Re-check it after every update. The [Tizen 9 to 10 story](docs/tizen9-to-tizen10.md) explains why.
- The TV-specific startup setup is not a supported warranty path. Use it only on hardware you can recover. The full procedure and restore steps are in [Rooting a Samsung Tizen TV](docs/rooting.md).

## An homage to CleanFrame

SofaSlate would not exist without [CleanFrame](https://github.com/nthnclrk/CleanFrame), built by **Nathan Clark** for his own Samsung The Frame.

The layout system, remote-first focus model, the idea of a quiet photographic home screen, and a large part of the original code and documentation are his. This fork keeps that foundation, adapts it to a 75-inch Q8F on Tizen 10, and adds the 1.x wallpaper library, standby mode and the startup work described above. The name, the interface and the care are inherited; the bugs introduced here are ours.

If CleanFrame is useful to you, please visit the upstream project, star it and contribute there. Thank you, Nathan.

## Credits and licence

SofaSlate's original code and documentation are MIT licensed; see [LICENSE](LICENSE). The upstream CleanFrame copyright is retained. Fonts, photographs, video clips, icons and service marks keep their own terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [docs/asset-sources.md](docs/asset-sources.md).

SofaSlate is an independent project with no Samsung or streaming-service affiliation. Brand marks identify services only. Proprietary fonts are never published; personal builds that include them must stay private.
