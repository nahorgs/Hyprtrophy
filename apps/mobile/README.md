# HypertrophyIQ mobile

The dashboard labels active energy as Energy Burned and macro-derived intake as Calories Consumed. Set Target/Edit Target opens daily goals, where an optional calorie target is saved locally. Progress distinguishes unknown, zero and above-target values. Daily readings and goals appear only when saved; empty and failed dates do not receive sample values. Main-page sections/cards use a bounded scroll-linked cascade that reverses with scroll and disables with Reduce Motion. See [dashboard scope, tests and limited dark-phone observation](../../docs/DASHBOARD-CASCADE-2026-11-13.md).

See the [technology and delivery plan](../../docs/TECH-STACK.html) for the current stack, roadmap, release gates, and detailed Apple App Store approval guide.

Custom app typography uses DM Sans Regular, SemiBold and Bold from the pinned Expo Google Fonts package, bundled for offline delivery. Current page/section headings are centered, the macro section emphasizes Total calories, and the journal summary is compact. See [typography and layout evidence](../../docs/TYPOGRAPHY-2026-11-13.md) for verified results and remaining rendered/native acceptance.

The first iPhone UI slice includes Today, workout logging, and editable history. Saved sets and drafts are stored in SQLite on the device. The app uses the maroon design from the approved sketch.

## Run

On this Windows workspace, double-click `Launch HypertrophyIQ.cmd` in the project root. It starts the app and phone viewer as hidden background processes, waits for readiness and opens http://127.0.0.1:8101/. It reuses running HypertrophyIQ servers and leaves unrelated services untouched. A Node.js version allowed by package.json engines and installed dependencies are required; the launcher also checks the available Codex Node runtime. Logs are under `apps/mobile/.expo/dev/logs`. Run the launcher again after restarting Windows. It does not change saved workouts or browser storage.

Use Node 24.22.1 (the locally verified runtime), or another version allowed by package.json engines. Use a native build compatible with SDK 58; installed-device OS and runtime compatibility remain acceptance gates.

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

Today summarizes the selected day. Activity contains health breakdowns and editable goals, Nutrition contains macro totals and editing, and Workouts contains editable history and four-week frequency. Select a past date to record workouts or macros for that day. Activity and Nutrition display saved values and manual entries only. Provider imports are not connected in this build.

## Latest development increment

For the live phone viewer, run `npm run live:app` and `npm run live:viewer` in separate terminals. Open http://127.0.0.1:8101/. The interactive app uses Expo Fast Refresh on localhost:8099, with 320/390/430px width choices. This is a local responsive web preview, not native-device verification. Its browser storage is separate from the static previews on other ports.

Workout entry and Settings support persisted kg/lb selection and optional RIR. Native schema v4 and the browser adapter preserve stable set identity and new-save/edit timestamps; older unknown timestamps remain null. A finished workout can be saved as a personal routine under Workouts → Routines. Starting it copies exercise order/names into fresh rows with empty sets and a routine ID/version/name snapshot. Later routine changes or removal do not rewrite history. These are user-created routines, not reviewed starter coaching content.

Version-2 JSON exports include routines, sessions and the active draft, including historical routine snapshots. Confirmed workout-only deletion preserves routines/macros/goals/preferences; remove routines individually in Workouts. Native sharing and cleanup are implemented but await device testing. Import is not implemented. See the [criterion-level checklist](../../docs/MVP-CHECKLIST.md) for the remaining MVP gates.

Export recovery now handles a cache-reference failure without blocking future attempts, and browser download resources are released on DOM errors. The normal pipeline checks exact export bytes, failed-share retries, duplicate requests and scoped cleanup using synthetic platform ports. See [M2 export evidence](../../docs/M2-EXPORT-RECOVERY-2026-11-12.md). For a fresh dependency check without disrupting the running app, use the root `scripts/check-clean-install.py` helper or add `--clean-install` to the pipeline; this isolated install disables lifecycle scripts.

The workout editor also shows earlier saved sets for the exact same exercise name, from the latest other completed session on or before the selected workout date. It does not merge similarly named movements or infer muscle growth.

The workout editor confirms stack-removal navigation while input is open. Cancelling keeps entries; confirming follows the original navigation action. Failed saves, finish and discard retain their retry paths. Browser reload and Android root exit use separate guards. Unsaved field text is still lost on force-quit; saved sets remain the durable record. See [M1 recovery evidence and remaining device checks](../../docs/M1-NAVIGATION-RECOVERY-2026-11-12.md).

Workouts → Routines → Edit opens the personal routine editor. Change the name and exercise names, add/remove exercises, or use Move up / Move down to reorder them. Save changes affects future workouts; old sessions and active drafts keep their snapshots. Failed saves retain input, and detected stale edits require reloading the saved version. This is not reviewed coaching content. See [routine editing and pending rendered/native acceptance](../../docs/M2-ROUTINE-EDITING-2026-11-12.md), including the limitation for simultaneous localStorage writes in separate tabs.

Workouts → Trends → Exercise history lets you search saved exercise names and expand up to ten recent entries across finished workouts. Each entry shows reps, kg/lb load and RIR, with a link to edit the original workout. Drafts are excluded and missing readings stay unrecorded. See [exercise-history evidence and remaining acceptance checks](../../docs/EXERCISE-HISTORY-2026-11-11.md).

Selecting an exercise also shows 28/84-day progress through the selected journal date: workout/set/repetition counts, highest entered load, recorded volume and seven-day breakdowns. The summary includes all matching sets in the window, independently of the ten-entry detail cap. Missing load is excluded from volume with visible coverage; explicit zero stays recorded zero. Weight units follow Settings. This describes saved performance, not measured muscle growth. See [progress calculations and remaining rendered/native acceptance](../../docs/EXERCISE-PROGRESS-2026-11-12.md).

The [SDK 58 application record](../../docs/SDK58-APPLIED-2026-11-13.md) supersedes earlier dependency-gate results: 21 implementation checks, all platform exports and an isolated locked install passed; the active dependency audit reports zero findings. Metro excludes rollback, trial and disposable install folders while retaining the generated Expo entry. Latest rendered UI review is blocked by unavailable browser control, and native verification remains pending. GitHub CI is configured under `.github/workflows/validate.yml`; no hosted run of this upgrade is claimed. Do not distribute this increment as release-approved. Run the root validation command with `--bundles --security`; all-green local checks alone would still not pass the signed-device/review gates.

