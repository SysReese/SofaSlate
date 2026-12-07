# Supported devices

SofaSlate 1.0.0 has been tested on exactly one television. This page records what was actually verified, what is untested, and what “supported” means here.

## Verified

| Field | Value |
| --- | --- |
| TV | Samsung 75-inch Q8F |
| Model code | `GQ75Q8FAAUXZG` (European retail model) |
| Panel | 75-inch 4K QLED |
| Platform | Tizen 10.0, ARMv7 / 32-bit (`arm_32`) |
| Software | `T-RSLFDEUC-0100-2103.1` |
| Exact build | `TIZEN-TRUNK2026-RoseL-OSU-2025-HOTFIX-RELEASE_20260917.6`, release, 17 September 2026 |
| App package | `YxxkPd0OCG` |
| Application | `YxxkPd0OCG.CleanFrame` |
| App version | 1.2.1 |
| Verification date | 7 December 2026 |

### Verified on this TV

- Signed in-place installation over the existing identity, followed by launch from the app list, SDB and the TV UI.
- A clean uninstall and reinstall, where the first-run wizard opened on an empty data directory and was completed on the TV.
- Full Home interface at first paint, in the Dock layout, on a 1920 × 1080 surface.
- Twelve Norwegian photo wallpapers and eleven filmed live loops, including Snowfall in pines. 1.2.x adds ten more photographs in seven themes; the wizard previewed them on the panel, and their materials still need a per-photo review.
- Six Home apps: Netflix, Prime Video, WOW, Disney+, YouTube and Spotify.
- Video input picker and Samsung Sound Output menu.
- Idle standby: controls and captions hide; one remote press wakes them. 1.2.x makes the delay a stored choice.
- Preferences and Home order survive relaunch and reboot.
- Physical Home button opens SofaSlate.
- Standby wake opens SofaSlate directly, with no Samsung Home; a brief black transition is visible.
- After a clean reinstall the platform resets the Home assignment; re-apply it as the rooting guide describes.
- Cold boot goes to SofaSlate directly after the Samsung boot animation, with no Samsung Home; roughly 10-30 seconds after power-on.
- No splash screen: the Home UI is the first SofaSlate paint.

### Known limits on this TV

- The cold start is the Tizen web runtime. Samsung Home is native and appears faster; SofaSlate cannot match a native first frame. Cold start on this Q8F has been observed at roughly 10-30 seconds depending on boot and network state.
- Cold boot and standby depend on the root-app assignment and the foreground init flag. Without them the TV shows Samsung Home or a still background.
- The boot/Home integration is TV-specific and root-assisted. It is not part of the portable app install and is not published as a one-click installer.
- This model has no package-manager uninstall hook that restores the previous home app. Restore Samsung Home before uninstalling SofaSlate or changing its identity.
- A firmware update may reset the Home operation, the startup values or the boot hook. Re-check after every update.
- Only the exact firmware above was tested. Other Q8F builds may behave differently.

## Untested

| Device | Status | Notes |
| --- | --- | --- |
| Other Q8F panel sizes (55", 65", 85") | Untested | Same family, different panel and possibly different firmware. No claim. |
| Other Q8F regions | Untested | Model suffixes and preinstalled apps differ. No claim. |
| Other Q8F firmware branches | Untested | The boot manager and Home operation are firmware-specific. |
| Samsung The Frame LS03D (55") | Untested by this fork | The upstream CleanFrame project was verified on this model on Tizen 9. SofaSlate 1.x assets and startup behavior have not been tested there. |
| Other Samsung Tizen TVs (2024-2026) | Untested | A web app may install; Home/boot behavior and app IDs are unverified. |
| Tizen 9 Q8F (historical) | Worked before the update | CleanFrame was the Home/startup app on `T-RSLFDEUC-0090-1300.9`; the November 2026 Tizen 10 update reset it. See [the story](tizen9-to-tizen10.md). The 1.0 boot integration described here is Tizen 10-specific. |
| Android TV, Google TV, LG webOS, Roku | Not supported | SofaSlate is a Tizen web app. |

The Tizen 9 to 10 history, including what the update changed, is in [the story](tizen9-to-tizen10.md). The privileged setup that restored the Home/boot behavior on the Q8F is in [the rooting guide](rooting.md).

## What “supported” means

“Verified” means the owner used the listed app on the listed TV and firmware, with the listed result. It is a record, not a warranty. “Untested” means no claim is made either way. “Not supported” means the platform is outside the project's scope.

If you install SofaSlate on another TV, expect to adapt the app identity, certificates, installed-app IDs and startup behavior. Do not reuse the Q8F's private signing material, recovery values or network addresses.

## Reporting a result

Include:

- TV model code and marketing name
- Full firmware string and exact build, if available
- App version and the SHA-256 of the installed widget
- What was attempted and how it was launched (TV UI, SDB, boot hook)
- The returned status or error, and what was visible on the screen
- Whether the TV remained usable afterward

Separate command output from observed behavior. Do not include serial numbers, DUIDs, IP addresses, account tokens or signing material.
