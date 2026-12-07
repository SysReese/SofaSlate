# Changelog

## 1.2.1 - 7 December 2026

- The wizard records completion. If a first run is interrupted, the next launch
  opens the wizard again instead of dropping the user on a default Home.
- Existing installs count as already set up, so an update never reopens it.

## 1.2.0 - 7 December 2026

Setup wizard and themes. Source and browser checks only; this build has not been
installed on the reference TV yet.

- First-run setup wizard: theme, photo, layout, clock, standby and apps, with the
  real Home screen live behind the choices.
- Ten new photographs across seven new themes: Nature, City lights, Neon nights,
  Animals, Cars, Night sky and Minimal. The twelve Norwegian photos become the
  Fjords theme.
- Standby is now a stored choice: off, 5, 10, 20 or 30 minutes. It stays editable
  in Settings, and the wizard sets it too.
- Settings gains a Setup wizard entry. Changes in a re-run preview in place and
  are dropped if you leave without saving.
- Settings overview tightened to fit ten rows at 1080p.

## 1.1.4 - Tizen 10 root-app test

- Add a one-time self-raise at startup: when the app is started hidden, it
  calls `tizen.application.launch` on its own ID once per session. A
  foreground start never self-raises, so a visible Home is never relaunched.
- Purpose: counter the Tizen 10 boot manager starting the web root app with
  `__K_BG_LAUNCH enable` (hidden/suspended) during the Tizen 9-variant test.
- No splash; no other behavior change.

## 1.1.3 - unreleased

- Remove the splash screen completely: no Tizen splash, no in-app boot overlay.
- CleanFrame goes straight to the Home UI when the web runtime is ready.

## 1.1.2 - unreleased

- Revert the Samsung video splash: this Q8F’s wgt parser rejects the element
  with `Load archive info fail`.
- Keep the installable static splash and the in-app boot overlay.

## 1.1.1 - unreleased

- Attempted Samsung video splash before the web runtime paints; not installable on this firmware.

## 1.1.0 - unreleased

Startup polish release.

- Branded static Tizen splash and a matching in-app boot overlay.
- The overlay fades out after the first Home paint, not after every asset loads.
- Weather refresh and live-video playback are deferred until after the first interactive frame.
- Startup timing marks are exposed through `window.SofaBoot` for measurement.

## 1.0.0 - 6 December 2026

First stable release of SofaSlate.

- Twelve Norwegian photo wallpapers with location captions and pre-rendered materials.
- Eleven filmed, silent live loops with poster fallback, retry and media release.
- List, Dock and Carousel layouts with independent app and control presentation.
- Five-minute idle standby; any remote press wakes the controls.
- Up to nine Home apps with discovery, reorder and undo.
- Video input picker, Samsung Sound Output and Settings shortcuts.
- Clock, date and temperature with 24/12-hour time and city search.
- Verified on a Samsung 75-inch Q8F (`GQ75Q8FAAUXZG`), Tizen 10.0, `T-RSLFDEUC-0100-2103.1`.
- Home button and automatic post-boot raise confirmed on that TV with a device-specific setup.

Known limits:

- The Tizen web runtime cold start is roughly 10-15 seconds on the verified TV; Samsung Home is native and faster.
- The boot/Home integration is TV-specific, root-assisted and not portable.
- Other models, sizes, regions and firmware versions are untested.
