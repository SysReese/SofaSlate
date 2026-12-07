# Rooting a Samsung Tizen TV (own risk)

> **Read this first.**
>
> This guide is for a TV **you own and can afford to lose**. The method runs commands as `uid=0` through a debug-menu path. It can freeze the panel, corrupt settings, void your warranty, or brick the TV. It is not supported by Samsung, and it is not a remote exploit: it requires Developer Mode, the TV’s developer host address, and SDB access on your own network.
>
> It was tested on one Samsung 75-inch Q8F, model `GQ75Q8FAAUXZG`, software `T-RSLFDEUC-0100-2103.1`, Tizen 10.0, ARMv7. Other models, regions and firmware versions may fail or behave differently. Nothing here is a compatibility promise, and no one is responsible for your TV but you.
>
> The method is based on the public [geckods/samsung-tizen-root](https://github.com/geckods/samsung-tizen-root) write-up and its `tvroot.sh` script. That project, not SofaSlate, owns the technique. Read its README and warnings before running anything.

## What this does

The Q8F exposes a root-marked SDB conversion, `0 hyperuart_vddebugmenu`, which starts the TV’s debug menu with elevated privilege. The menu’s “Dlog ByPass List” handler passes a task name to `system()` without quoting it. A task string beginning with `x;` escapes the intended command and runs as root.

The result is **transient**: a command runs as `uid=0` and the session ends. It does not install a service, change the trust store, disable updates or leave a listener. A reboot ends the root session. Settings you deliberately write with it, such as vconf keys, persist.

The path requires:

- Developer Mode enabled on the TV.
- The PC registered as the TV’s **Host PC IP**.
- SDB connectivity on port `26101`.
- The `hyperuart_vddebugmenu` conversion and `BypassListMenu` handler present on the build.

The script temporarily kills the `dlogd_sdb` log relay; a reboot restores it.

## Prerequisites

- The TV and PC on the same trusted LAN.
- Samsung SDB **4.2.36** (the version used for the tested build).
- `bash`, `awk`, `sed`, `grep`, `tr`, `timeout`, `mktemp`, `seq`, `curl` on the host. Git Bash on Windows works.
- The `tvroot.sh` script from the upstream project. The version used here had SHA-256:

  ```text
  5edf2437d21060992317b294362efe4257c0f7f4f301e0641997fc5b85cf9ae1
  ```

  Download it from the upstream repository, review it, and verify that hash before running it.

## Step 1 - prove the path with a read-only command

Connect SDB first:

```sh
sdb connect <TV_IP>:26101
sdb devices
```

Then run the upstream script with a command that proves `uid=0` and a root-only read:

```sh
./tvroot.sh <TV_IP>:26101 'id; head -c1 /etc/shadow | wc -c'
```

A successful result contains:

```text
uid=0(root) gid=0(root) ... context="User::Shell"
1
```

The `1` is the byte count from reading the first byte of `/etc/shadow`. If you do not see `uid=0` **and** `1`, stop. Do not loop or start changing settings. Capture the output and treat the build as unsupported.

The context is `User::Shell`. It is real `uid=0`, but it is not a claim that Samsung’s SMACK policy is fully bypassed. Unsigned native binaries and unsigned shell-script files may still be refused by UEP.

## Step 2 - understand the constraints

- **No general shell.** `intershell_support` is disabled. The normal `sdb shell` does not run commands. The root path is the debug-menu conversion, not a shell service.
- **Input length.** The debug menu’s task field is short; long one-liners are truncated. Stage a script on the TV and run it by path.
- **Push path.** SDB push only accepts the SDK tools directory, and only when the target is the directory, not a full filename:

  ```sh
  sdb push ./helper.sh /home/owner/share/tmp/sdk_tools/
  ```

- **Pull is blocked.** Do not rely on pulling diagnostic files back. Print to the root command’s stdout or write to a path you can read another way.
- **UEP.** Unsigned shell scripts and native binaries may be refused. Inline `sh -c` and `awk` scripts work; a `gawk` boot hook is used below.
- **Root is transient.** A reboot ends it. The vconf and boot-sequence changes persist.

Run a staged script through the root path with a short command:

```sh
./tvroot.sh <TV_IP>:26101 'bash -c "$(cat /home/owner/share/tmp/sdk_tools/helper.sh)"'
```

## Step 3 - capture the baseline

Before writing anything, record the stock values and keep a copy of the boot script you may replace:

```sh
vconftool get db/appfw/home_appid
vconftool get db/appfw/startup_appid
vconftool get db/appfw/booting_appid_backup
vconftool get db/first_screen/type
vconftool get db/menu/smart_hub/ontvsetting/auto_start
vconftool get db/menu/app_booting
get_root_app
aul_test get_default_app http://tizen.org/appcontrol/operation/main NULL NULL
aulctl list-apps
cp -p /opt/etc/parseinfo.sh /opt/etc/parseinfo.sh.orig
```

On the tested Q8F the stock values were:

```text
home_appid               = com.samsung.tv.csfs
startup_appid            = org.tizen.tv-viewer
booting_appid_backup     = org.tizen.tv-viewer
first_screen/type        = com.samsung.tv.csfs
auto_start               = 0
app_booting              = 0
operation/main          = com.samsung.tv.csfs
```

Keep your own copy. The stock values on another TV may differ.

## Step 4 - choose the arrangement

There are two ways to make a third-party launcher the Home app:

1. **Make it the root app.** Write the Home, startup and boot keys, turn `auto_start` on and set the foreground flag. This is the Tizen 9 arrangement and it is what the verified Q8F runs.
2. **Keep Samsung Home as the root app** and raise the launcher after the first screen. This is the fallback for a model where the first arrangement misbehaves.

Option 1 failed on this Q8F at first: the boot manager created the web app hidden and suspended, the panel showed a still background, the UI did not come up, and the first boot after the change could freeze the TV. The missing piece was `memory/appfw/is_root_app_init_mode_fg`. With that flag at `1`, the root app is created in the foreground and the UI comes up on cold boot and on standby wake.

Read through both arrangements before writing anything. Mixing them, for example a root assignment plus a wake watcher, is what causes a duplicate launch during standby resume.

### 4a. Make the launcher the root app

```sh
vconftool set -f -t string db/appfw/home_appid <APP_ID>
vconftool set -f -t string db/appfw/startup_appid <APP_ID>
vconftool set -f -t string db/appfw/booting_appid_backup <APP_ID>
vconftool set -f -t int db/menu/smart_hub/ontvsetting/auto_start 1
vconftool set -f -t int db/menu/app_booting 0
vconftool set -f -t int memory/appfw/is_root_app_init_mode_fg 1
get_root_app
```

`auto_start = 1` gives the TV a fixed start app instead of resuming the last HDMI source. `is_root_app_init_mode_fg = 1` is what keeps the web app in the foreground instead of hidden.

`get_root_app` must print `<APP_ID>` before you restart. If it still prints `com.samsung.tv.csfs`, stop and re-check every key.

Do **not** run the wake watcher from step 4e in this arrangement. The TV resumes the root app itself, and a second `app_launcher -s` on top of the resume relaunches the app, which shows up as a dark reload roughly thirty seconds after wake.

### 4b. Point the Home operation at the launcher

```sh
aul_test set_default_app_by_operation http://tizen.org/appcontrol/operation/main <APP_ID>
aul_test get_default_app http://tizen.org/appcontrol/operation/main NULL NULL
```

For this Q8F, `<APP_ID>` is `YxxkPd0OCG.CleanFrame`. The readback must print that ID. If it prints `(null)` or another app, stop and do not reboot into a half-applied state.

### 4c. Fallback - start the launcher after the first screen

Use steps 4c to 4e when the root assignment gives you a hidden app, a still background or a frozen first boot. In this arrangement Samsung Home stays the root app and the launcher is raised afterwards.

```sh
vconftool set -f -t string db/appfw/home_appid com.samsung.tv.csfs
vconftool set -f -t int db/menu/smart_hub/ontvsetting/auto_start 1
vconftool set -f -t int db/menu/app_booting 0
```

`auto_start = 1` makes the native Samsung Home the first screen instead of the last HDMI source. It does not make the launcher the root app, so step 4b still has to point the Home operation at it.

Then add a boot-sequence row so the app starts after the first screen.

Tizen’s boot sequence lives in `/opt/dbspace/.appsvc.db`. Add a row for the app, with `background_launch=false` and a condition on `/tmp/firstscreen_done` so it starts after the first screen:

```sql
insert or replace into boot_sequence
  (package, appid, after, before, requires, conflicts,
   vconf, path_exists, args, background_launch, wait_until_ready, timeout)
values
  ('<PACKAGE>', '<APP_ID>', '', '', '', '',
   '', '/tmp/firstscreen_done', '', 'false', 'false', '90000');
```

Then:

```sh
aulctl reload
aulctl list-apps
aulctl status <APP_ID>
```

`aulctl status` should show `bg-launch: false`. This row starts the app; it does not necessarily raise its window, which is why the next step exists.

### 4d. Fallback - raise the window with the boot hook

The TV runs `/opt/etc/parseinfo.sh` at boot through `AT-HUB.service`. The stock file is UEP-marked and must be backed up first. Replacing it with a `gawk` script works because awk scripts are allowed, and lets the boot hook wait for the first screen and then raise the launcher.

In the root-app arrangement you still need this file for the `/proc/target_version` write, but you do not need the raise. Keep the `printf` and `close` lines and drop the `system(...)` line that launches the app. A hook that raises an app which is already the root app launches it a second time.

A minimal hook, preserving the stock `/proc/target_version` write:

```awk
#!/usr/bin/gawk -f
BEGIN {
  repo = ""; model = "";
  while ((getline line < "/etc/prd_info.ini") > 0) {
    if (line ~ /^Build=/) { split(line, a, "="); repo = a[2]; sub(/;.*/, "", repo); }
    if (line ~ /^Model=/) { split(line, a, "="); model = a[2]; sub(/;.*/, "", model); }
  }
  close("/etc/prd_info.ini");
  printf "__%s__%s", repo, model > "/proc/target_version";
  close("/proc/target_version");
  system("sh -c 'for i in $(seq 1 40); do [ -f /tmp/firstscreen_done ] && break; sleep 0.5; done; for i in $(seq 1 20); do app_launcher -r <APP_ID> >/dev/null 2>&1 && break; sleep 0.5; done; sleep 1; app_launcher -s <APP_ID>'");
}
```

Install it, preserving the backup:

```sh
cat /home/owner/share/tmp/sdk_tools/parseinfo.awk > /opt/etc/parseinfo.sh
chmod 755 /opt/etc/parseinfo.sh
chown root:root /opt/etc/parseinfo.sh
```

The call is **synchronous** on purpose. `AT-HUB.service` uses the systemd control group; background children are killed when the one-shot service exits. The service waits for the first screen and the launcher, then exits. This adds a few seconds to the boot target but keeps the launcher in front.

If the hook is wrong, `AT-HUB.service` fails. The TV usually still boots, but `/proc/target_version` may not be written. Restore the backup before debugging further.

### 4e. Fallback - raise on standby resume

The boot hook only runs at boot. Standby resume needs a persistent watcher. It polls the `deviced` display state and raises the launcher after a wake.

A compact watcher, saved as `/opt/etc/sofaslate-wake.sh` and run through inline `sh -c` to avoid UEP:

```sh
#!/bin/sh
APP=YxxkPd0OCG.CleanFrame
LOG=/tmp/sofaslate-wake.log
LAST=""; LASTT=$(date +%s); COOLDOWN=0
while true; do
  NOW=$(date +%s)
  STATE=$(busctl call org.tizen.system.deviced /Org/Tizen/System/DeviceD/Display org.tizen.system.deviced.display GetPowerState 2>/dev/null | awk '{print $2}' | tr -d '"')
  GAP=$((NOW-LASTT))
  WAKE=0
  [ -n "$LAST" ] && [ "$LAST" != "$STATE" ] && [ "$STATE" = "lcdon" ] && WAKE=1
  [ -n "$LAST" ] && [ "$GAP" -gt 4 ] && WAKE=1
  if [ "$WAKE" = "1" ] && [ "$NOW" -ge "$COOLDOWN" ]; then
    sleep 3
    app_launcher -s "$APP"
    sleep 2
    COOLDOWN=$((NOW+15))
    LASTT=$(date +%s)
  else
    LASTT=$NOW
  fi
  LAST=$STATE
  sleep 1
done
```

Start it from the boot hook, outside the AT-HUB control group:

```awk
system("systemd-run --unit=sofaslate-wake2 --collect /bin/sh -c \"$(cat /opt/etc/sofaslate-wake.sh)\"");
```

The watcher is what makes standby open SofaSlate directly on this Q8F. Without it, the TV resumes Samsung Home. The three-second settle delay lets the TV's resume sequence finish; the 15-second cooldown prevents flicker.

## Step 5 - restart the TV the safe way

On this Q8F, `systemctl reboot` and the systemd `Reboot` D-Bus method left the panel frozen. Do **not** use them as your normal restart path.

Use the remote’s power button for a normal restart, or hold it for a full power cycle. Watch the screen: Samsung’s boot animation, then the launcher after the first screen. If the TV freezes, hold the power button until it restarts and use the restore steps below.

## Step 6 - verify from the TV

After the restart, with root or from the TV itself:

```sh
get_root_app
aul_test get_default_app http://tizen.org/appcontrol/operation/main NULL NULL
aulctl status <APP_ID>
aulctl list-apps
curl -s http://127.0.0.1:8001/api/v2/applications/<APP_ID>
```

Expected:

- `get_root_app` prints `<APP_ID>` in the root-app arrangement, or `com.samsung.tv.csfs` in the fallback.
- The operation default prints `<APP_ID>`.
- `aulctl status` shows the app running with `bg-launch: false`.
- The app’s state API reports `"running":true,"visible":true` once it is in front.

The physical Home button should open the launcher. If it does not, check the operation default before changing anything else.

## Step 7 - restore

To return the TV to stock:

```sh
vconftool set -f -t string db/appfw/home_appid com.samsung.tv.csfs
vconftool set -f -t int db/menu/smart_hub/ontvsetting/auto_start 0
vconftool set -f -t int memory/appfw/is_root_app_init_mode_fg 0
vconftool set -f -t string db/appfw/startup_appid org.tizen.tv-viewer
vconftool set -f -t string db/appfw/booting_appid_backup org.tizen.tv-viewer
vconftool set -f -t int db/menu/app_booting 0
aul_test set_default_app_by_operation http://tizen.org/appcontrol/operation/main com.samsung.tv.csfs
```

Remove the boot-sequence row:

```sh
sqlite3 /opt/dbspace/.appsvc.db "delete from boot_sequence where appid='<APP_ID>';"
aulctl reload
```

Restore the original boot script:

```sh
cp -p /opt/etc/parseinfo.sh.orig /opt/etc/parseinfo.sh
```

Then restart with the power button.

**Do not uninstall the launcher while it is the Home target.** This Q8F does not have the `libroot-app-parser.so` uninstall hook that some other models use to fall back to the stock home app. Restore Samsung Home first.

If the launcher is uninstalled anyway, the platform quietly resets the Home assignment. Observed on 7 December 2026: after `vd_appuninstall`, `db/appfw/home_appid`, `db/appfw/startup_appid` and `db/appfw/booting_appid_backup` all read `com.samsung.tv.csfs` again, and the `operation/main` default did too. `memory/appfw/is_root_app_init_mode_fg` kept its value. Installing the app again does **not** restore any of them, so re-run step 4a and 4b after every reinstall. Until you do, the TV boots into Samsung Home and the launcher only appears afterwards, because the boot hook is the only thing still raising it.

## Step 8 - after a firmware update

A firmware update can reset the Home operation, the startup values or the boot hook, and may remove the debug-menu path entirely. Re-check the values after every update. Do not assume the setup survived.

## What to report

If you try this on another TV, report the exact model, full firmware string, Tizen version, SDB daemon/plugin version, the read-only root result, and what remained usable afterwards. Do not include serial numbers, DUIDs, IP addresses, account tokens or signing material.

## Credit and scope

The root path is the work of the [geckods/samsung-tizen-root](https://github.com/geckods/samsung-tizen-root) project and the owners who tested it on Tizen 10. SofaSlate documents the arrangement that made a web launcher usable on one Q8F; it does not claim the exploit or support it on other hardware.

Use it on your own TV, at your own risk.
