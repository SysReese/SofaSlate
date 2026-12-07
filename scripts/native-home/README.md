# Native Home control

This adaptation is scoped to the Samsung GQ75Q8FAAUXZG on firmware T-RSLFDEUC-0090-1300.9 and application YxxkPd0OCG.CleanFrame. The runner checks the model and privately saved device identity; the native helper independently checks firmware, architecture and UID. It does not run inside CleanFrame or remain active on the TV. It uses the existing SDB developer connection and the published package-name command workaround to execute as SDK UID 901. It does not request root or change security policy.

`Control.cs` exposes read-only query, guarded apply, and exact-value restore through native Home and vconf APIs. It refuses other firmware, root, changed original values, or an ineligible/missing app. Apply failures attempt immediate restore. The baseline and compiled tools remain in ignored `.local/native-home/`.

From the project root:

```sh
python3 scripts/native-home/run.py query
python3 scripts/native-home/run.py restore
```

The private `original.json` is the baseline captured from this TV before native writes. Do not overwrite it with the applied state. The runner re-stages the helper and baseline each time. It normalizes shell-script line endings and collects bounded output through a temporary LAN callback accepted only from the configured TV. It requires an explicit success record, since the command workaround can return a nonzero SDB exit even after execution. The query/apply/restore/inspect shell source is retained beside the runner. It needs the compiled output in `.local/native-home/out/`; build with the private verified Microsoft SDK when the C# source changes. No local address, device identifier, compiled binary or signing secret belongs in this source folder.

Even query/inspect stages temporary helper files on the device. These are device operations, not offline repository checks. A clone without the private baseline, SDK and compiled output cannot perform the tested rollback. Preserve the local recovery folder separately; GitHub is a source backup only.

The implementation derives from the reference Frame experiment and [published S90D native Home work](https://github.com/splitcipher/couchroot/blob/83906b468836869933012da03a4018fb339462b3/docs/devices/s90d/README.md). Results for the reference Frame in `docs/tv-status.md` are historical, not proof for this Q8F. Current installation and physical-check status live in the private `.local/setup.json`. Source review and settings readback do not replace physical Home and startup tests or compatibility checks after firmware changes.

On this Q8F, the initial native assignment read back correctly while the physical Home button still opened Samsung Home. The owner first observed CleanFrame through Home after a full restart; the assignment survived that restart. Treat physical behavior and startup timing as separate checks. After apply or restore, a full restart may be needed before the running Home handler adopts the new assignment. Confirm the physical destination before declaring either operation complete.
