# Daily activity and training-time progress

Renamed Activity's Daily totals section to **Daily activity**. Steps and Active calories now use the same plain icon, numeric/unit baseline, flexible value area and progress/caption structure. The extra distance line expands the shared row while the flexible area keeps both tracks aligned. Units have explicit spacing beside the figures. Existing distance preferences and source disclosures remain intact.

Training time has a progress bar in both Overview and Activity. Activity → Edit goals includes a Training time (min) field; leaving it blank clears that optional target. Existing goals without a training target remain valid and unchanged. Unknown targets show an empty track and No daily goal set; unknown readings remain unavailable. Visual fill is capped at 100%, while the displayed amount/percentage remains accurate above a target. The existing source-disclosed preview now includes an illustrative 90-minute target, not a recommendation. Training minutes still come from the existing illustrative activity provider; no timer, automatic duration inference or live HealthKit integration was added.

## Data and recovery

Added optional `workoutMinutes` to the existing goals JSON contract. Both repository adapters validate it as a positive finite number within the existing numeric bound. Invalid writes preserve saved goals. Fractional minutes are supported. No database migration, network call, permission, dependency, retention or export-format change was introduced. Existing workout, macro, distance and profile records are unaffected.

Goal-save errors continue to preserve the form for retry. A UI rollback should retain validation support for the new optional key rather than delete the saved target or downgrade to a validator that rejects it. Local storage/backup and dependency risks remain those documented in SECURITY-ACCESSIBILITY.md.

## Verification and limits

All eleven implementation checks and web/iOS/Android exports passed in local-validation.json. Expanded real-adapter regression cases cover old goals without a target, adding a target while retaining supplied goals, fractional minutes, and rejection of zero/negative/nonfinite/nonnumeric/unsafe targets with saved values preserved. The limited source credential-pattern scan also passed. The live advisory check still fails with three high and four moderate affected packages; release_approved remains false.

The provided screenshot established the misaligned-track defect. The final native/browser layout was not observed: Computer Use reported `foreground window did not report a process id`, and inventory confirmed the dedicated preview window had closed. No alternate UI automation bypassed that failure. Current 320/390/430px and large-text layout, both themes, reduced motion, keyboard/editor behavior, automated browser accessibility scanning and native VoiceOver/TalkBack checks remain pending. Compilation does not establish those results.

Shared controls retain touch targets and scalable text. The parent metric's accessible name includes the value, spoken units, percentage, target or explicit missing-target state, plus distance for Steps. Progress tracks remain decorative duplicates of that text. No new animation or gesture-only action was added.
