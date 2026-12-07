# The Tizen 9 to Tizen 10 story

This is the short, factual version of what happened to SofaSlate’s predecessor on one Samsung Q8F. It is written so another owner can understand which part broke, what the firmware update changed, and what did **not** break.

The short version: **the app was never blocked. The system Home assignment was.**

## Timeline

### Tizen 9: it worked

On the Q8F running `T-RSLFDEUC-0090-1300.9`, CleanFrame 0.7 (and earlier 0.x builds) was installed with the original app identity (`YxxkPd0OCG.CleanFrame`). The native Home and startup values were assigned to it, the physical Home button returned to it, and a normal restart brought it back. The assignment was applied by a guarded one-shot helper running as the SDK user (UID 901) through the developer connection, with the original values saved first.

That was the setup this project grew out of.

### 23 November 2026: the update

The TV updated to Tizen 10:

| Field | Value |
| --- | --- |
| Software | `T-RSLFDEUC-0100-2103.1` |
| Build | `TIZEN-TRUNK2026-RoseL-OSU-2025-HOTFIX-RELEASE_20260917.6` |
| Platform | Tizen 10.0, ARMv7 |

After the update:

- CleanFrame was no longer installed.
- The system Home, startup and boot-backup assignments pointed at Samsung Home or the TV viewer again.
- The Smart Hub auto-start flag was off.
- The developer port still worked, and the signed app could be reinstalled and launched.
- The installed app could read the Home and startup values.
- An app-context attempt to set the Home operation returned `-13` (permission denied), and the readback did not change.
- The web-app boot-eligibility query returned `false` in that app context.

The app was visible in the installed-app list and opened normally. The failure was in the system-level assignment, not in the widget.

## What changed, as observed

These are the values read at the time of the denied app-context call. “Samsung Home” means `com.samsung.tv.csfs`; “CleanFrame” means `YxxkPd0OCG.CleanFrame`.

| Field | Tizen 9 | Tizen 10, before and after the denied call |
| --- | --- | --- |
| Default main/Home operation | CleanFrame | Samsung Home |
| `db/appfw/home_appid` | CleanFrame | Samsung Home |
| `db/appfw/startup_appid` | CleanFrame | Samsung Home |
| `db/appfw/booting_appid_backup` | CleanFrame | Samsung Home |
| `db/first_screen/type` | Samsung Home | Samsung Home |
| Smart Hub auto-start | `1` | `1` at the probe; later read as `0` |
| Web-app boot eligibility | `1` | `false` |

The derived startup values are updated by the firmware after boot; later reads on this build showed `org.tizen.tv-viewer` for the startup and backup keys. The point is the same: none of them named CleanFrame.

## The three doors that closed

### 1. The assignment was reset by the update

The firmware update removed the app and restored the stock Home/startup values. An installed app can read those values, but cannot change them from its own context on this build.

### 2. The developer-side execution path was closed

The old workaround used the developer connection’s package-name command path to run a helper as the SDK user (UID 901). On this Tizen 10 build:

- `intershell_support` is `disabled`; ordinary `sdb shell` commands do not run.
- The SDB daemon is `sdbd 2.2.31` with plugin `3.8.12_TV_REL`.
- The package-name injection used by that workaround is rejected: backticks, `$` and pipes are filtered by the daemon.
- `sdbd_rootperm` and `rootonoff_support` are disabled.

The normal developer operations still work: connection, app listing, installation, launch. It is the arbitrary execution path that is gone.

### 3. The app-context Home setter is denied

An installed app running as UID 5001, with the `internet` privilege only, called `app_operation_set_current_app` for `http://tizen.org/appcontrol/operation/main` and received `-13` (permission denied). The readback stayed on Samsung Home. The same app context reported web-app boot eligibility as `false`.

This is a denial **as observed by that caller**. It does not identify which library, service, certificate class or policy engine made the decision, and it does not prove that every caller on every Tizen 10 TV is denied.

## What this does and does not prove

It proves:

- The update reset the stored assignment on this Q8F.
- The signed app still installed and launched.
- The old developer-side execution route no longer ran.
- An app-context Home setter was denied on this build.

It does not prove:

- Which internal component enforced the denial.
- That Samsung changed the setter itself, rather than the caller environment around it.
- That every Tizen 10 model, region or firmware behaves the same way.
- That no third-party app can ever be the Home app on Tizen 10.

The update may have been a deliberate policy change or a side effect of broader firmware hardening. The observations above are the same either way.

## The workaround that worked

The way back was not to fight the app-context denial. It was to change the same settings from a privileged context:

1. Obtain a transient root shell through the TV’s debug-menu conversion (see [Rooting a Samsung Tizen TV](rooting.md)).
2. Keep **Samsung Home as the stable root app** and set the Smart Hub auto-start flag.
3. Set the system Home operation to CleanFrame.
4. Start CleanFrame through Tizen’s boot sequence after the first screen, and raise its window with a small boot hook.

Why not make CleanFrame the root app directly? On this Q8F that made the boot manager start the web app hidden and suspended. The screen showed a still background, the UI did not come up, and the first boot after the change could freeze the panel. Keeping the native Samsung Home as the root app and raising CleanFrame afterwards is the stable arrangement.

The result:

- Samsung’s boot animation, then SofaSlate automatically, roughly 10-15 seconds after power-on.
- The physical Home button opens SofaSlate.
- The app remains a normal Tizen web app; the assignment is external to it.

The full guide, including the exact values, the boot-sequence entry, the hook and the restore path, is in [Rooting a Samsung Tizen TV](rooting.md). It is TV- and firmware-specific and carries real risk. Read the warnings before touching anything.

## Why this is in the repository

Because the TV belongs to its owner, and because “it stopped working after the update” is not a useful explanation. The update moved a boundary. Documenting the boundary makes it possible to decide whether to cross it, and how to get back.

If you only want the app, install it normally. If you want the Home/boot integration, read the guide, keep a recovery baseline, and use hardware you can afford to lose.
