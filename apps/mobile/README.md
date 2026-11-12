# HypertrophyIQ mobile

The first iPhone UI slice includes Today, workout logging, and editable history. Saved sets and drafts are stored in SQLite on the device. The app uses the maroon design from the approved sketch.

## Run

On this Windows workspace, double-click `Launch HypertrophyIQ.cmd` in the project root. It starts the app and phone viewer as hidden background processes, waits for readiness and opens http://127.0.0.1:8101/. It reuses running HypertrophyIQ servers and leaves unrelated services untouched. Node.js 22.13+ and installed dependencies are required; the launcher also checks the available Codex Node runtime. Logs are under `apps/mobile/.expo/dev/logs`. Run the launcher again after restarting Windows. It does not change saved workouts or browser storage.

Use Node.js 22.13 or newer and an Expo Go build compatible with SDK 57. The SDK supports iOS 16.4 and later.

```powershell
cd apps/mobile
npm ci
npm run typecheck
npm start
```

Scan the development server’s QR code from the iPhone on the same network. For a restart test in airplane mode, use an installed build with a bundled copy of the app.

For a built local browser preview, run `npm run build:web` followed by `npm run preview` and open `http://127.0.0.1:8081/`. The preview keeps workouts in that browser’s local storage. Those workouts are separate from the iPhone’s SQLite data.

The current milestone and required device evidence are tracked in `../../docs/PIPELINE-STATUS.md`. Run the complete local checks from the workspace root with `python scripts/validate-pipeline.py --bundles`. iOS build profiles are in `eas.json`; configure the authorized Expo project and registered bundle identifier before starting a cloud build. Local compilation does not establish TestFlight readiness.

## Device check

1. From Today, tap **Log workout**. Add an exercise and save a set.
2. Force-quit and reopen the app. Tap **Resume workout** and check the saved set.
3. Finish the workout. Open it from **Workouts**, edit the set, and confirm there’s one updated entry.
4. Repeat with larger text and VoiceOver. Verify the workout loop in airplane mode on an installed build.

Today summarizes the selected day. Activity contains health breakdowns and editable goals, Nutrition contains macro totals and editing, and Workouts contains editable history and four-week frequency. Select a past date to record workouts or macros for that day. Only today's page displays sample health and nutrition imports. Entering your own macro totals replaces that day's sample macros. Live imports are not connected in this build.

## Latest development increment

For the live phone viewer, run `npm run live:app` and `npm run live:viewer` in separate terminals. Open http://127.0.0.1:8101/. The interactive app uses Expo Fast Refresh on localhost:8099, with 320/390/430px width choices. This is a local responsive web preview, not native-device verification. Its browser storage is separate from the static previews on other ports.

Workout entry and Settings support persisted kg/lb selection and optional RIR. Native schema v4 and the browser adapter preserve stable set identity and new-save/edit timestamps; older unknown timestamps remain null. A finished workout can be saved as a personal routine under Workouts → Routines. Starting it copies exercise order/names into fresh rows with empty sets and a routine ID/version/name snapshot. Later routine changes or removal do not rewrite history. These are user-created routines, not reviewed starter coaching content.

Version-2 JSON exports include routines, sessions and the active draft, including historical routine snapshots. Confirmed workout-only deletion preserves routines/macros/goals/preferences; remove routines individually in Workouts. Native sharing and cleanup are implemented but await device testing. Import is not implemented. See the [criterion-level checklist](../../docs/MVP-CHECKLIST.md) for the remaining MVP gates.

The workout editor also shows earlier saved sets for the exact same exercise name, from the latest other completed session on or before the selected workout date. It does not merge similarly named movements or infer muscle growth.

Workouts → Trends → Exercise history lets you search saved exercise names and expand up to ten recent entries across finished workouts. Each entry shows reps, kg/lb load and RIR, with a link to edit the original workout. Drafts are excluded and missing readings stay unrecorded. See [exercise-history evidence and remaining acceptance checks](../../docs/EXERCISE-HISTORY-2026-11-11.md).

See [execution evidence and blockers](../../docs/DEVELOPMENT-2026-11-11.md). The dependency security gate remains open, latest rendered UI review is blocked by unavailable browser control, and native verification remains pending. GitHub CI is configured under `.github/workflows/validate.yml`; no hosted run is claimed before publication. Do not distribute this increment as release-approved. Run the root validation command with `--bundles --security`; all-green local checks alone would still not pass the signed-device/review gates.

