# Verification scope

SofaSlate 1.0.0 has been exercised on exactly one television. This file states what that means so the notes are not read as a broader compatibility claim.

## The only tested device

| Field | Value |
| --- | --- |
| TV | Samsung 75-inch Q8F |
| Model | `GQ75Q8FAAUXZG` |
| Platform | Tizen 10.0, ARMv7 / 32-bit |
| Software | `T-RSLFDEUC-0100-2103.1` |
| Exact build | `TIZEN-TRUNK2026-RoseL-OSU-2025-HOTFIX-RELEASE_20260917.6`, release, 17 September 2026 |
| Package | `YxxkPd0OCG` |
| Application | `YxxkPd0OCG.CleanFrame` |
| Verified app version | 1.1.4 installed on the TV. 1.2.1 is being checked on the TV. |

## What was observed

- A signed 1.1.4 widget installed in place and showed the full Home interface with no splash.
- The owner confirmed the six Home apps (including Spotify), Snowfall in pines, the live wallpaper library, the video input picker, the Sound Output menu and five-minute standby with one-press wake.
- The physical Home button opens SofaSlate.
- On a full boot, the TV shows the Samsung boot animation and then opens SofaSlate directly, with no Samsung Home, roughly 10-30 seconds after power-on.
- Standby wake opens SofaSlate directly, with no Samsung Home and no splash; a brief black transition is visible.
- Preferences and Home order survive relaunch and reboot.

Not yet observed on the TV: the ten new photographs per theme, the stored standby delay and the Theme groups. The wizard itself has been run on the TV. Those are covered by the browser suite and the asset checks in this repository, which run in Chromium and do not certify the TV's packaged web runtime.

## How the boot/Home result was obtained

Installing the widget alone does not replace Samsung Home. On this Q8F the TV uses a device-specific configuration that mirrors the Tizen 9 setup:

- `home_appid`, `startup_appid` and `booting_appid_backup` all point at `YxxkPd0OCG.CleanFrame`.
- `auto_start = 1`, so the TV starts a fixed app instead of resuming the last source.
- `memory/appfw/is_root_app_init_mode_fg = 1`, so the root app is created in the foreground instead of hidden.
- The system Home operation points at `YxxkPd0OCG.CleanFrame`.
- No boot-sequence row and no wake watcher are used. The TV starts the root app itself and resumes it after standby.

An earlier arrangement kept Samsung Home as the root app and raised SofaSlate with a boot-sequence row, a boot hook and a wake watcher. That fallback is documented in the rooting guide, and it is what the 1.1.3 build used.

This setup uses privileged device access and is specific to the tested model, firmware and caller environment. It is not a portable installer, and the repository does not publish the private recovery values, addresses or keys.

## What was not established

- No second model, panel size, region, firmware branch or Tizen release was tested.
- Browser and Playwright checks run in Chromium. They do not certify the TV's packaged web runtime.
- The upstream project's LS03D/Tizen 9 results are historical and do not apply here, and these results do not apply there.
- The Tizen web runtime cold start was not optimized below roughly 10 seconds. Samsung Home is native and faster.
- Firmware updates may reset the Home operation, startup values or boot hook; survival across updates is unverified.
- The root-assisted setup was not compared across caller identities or signing levels.

## Reporting a result

Include the model, the full firmware string, the app version and the SHA-256 of the installed widget, the caller/setup (TV UI, SDB, boot hook), what was attempted, the returned status or error, and what was visible on the TV. Separate command output from observed behavior.
