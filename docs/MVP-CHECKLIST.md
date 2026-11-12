# MVP completion checklist

Checked against the complete [iPhone v2 plan](plans/ios.md) and [RAG v2 plan](plans/rag.md), November 11, 2026. “Implemented” describes code; “locally verified” describes specific automated checks. Neither means an iPhone exit test passed. No complete milestone exit gate has passed yet.

| Plan requirement | Current implementation/evidence | Remaining exit evidence |
| --- | --- | --- |
| M0 Expo app, SQLite, lockfile, build profiles | Implemented; disposable SQLite persistence/reopen tests; earlier platform exports | Authorized Expo/EAS project, Apple signing and registered identifier; installed iPhone build and internal TestFlight |
| CI for type checking, domain/schema checks and migrations | GitHub workflow configured with pinned actions, read-only repository permissions, locked install, platform exports and a blocking advisory check | Publication and a real completed GitHub Actions run; known advisories are expected to fail the security step |
| Start → add exercise → save/edit/delete set → finish → History | Implemented in both adapters with scoped writes and validation | Current rendered flow plus signed-device offline/force-quit, backgrounding and low-storage/error recovery |
| One draft and idempotent set save | SQLite uniqueness; browser relationship checks; stable set identity and repeated-save regression tests | Repeated taps and interrupted saves on signed device |
| Units, RIR, timestamps and local workout dates | Implemented; conversion, null-vs-zero and persistence cases | Native date/unit interaction and travel/timezone checks |
| Atomic forward migration preserving drafts/history | v1/v2/v3 → v4 tests include schema rollback, stable IDs, stored units and retry | Signed-device app upgrade |
| Template provenance and historical snapshots | Personal routine ID/version/name copied into session; exercise order/name copied into fresh rows; update/removal tests preserve old sessions | Native template interaction and approved starter content |
| Search and manual exercise entry | Existing name suggestions and manual fallback | Reviewed stable catalog IDs, equipment filters, instructions and content rights |
| Earlier exercise performance in the workout flow | Exact-name lookup of the latest other completed session on/before the selected workout date; both adapters tested | Current rendered and signed-device interaction; broader exercise identity waits for reviewed catalog |
| Recent entries for a selected exercise in History | Workouts → Trends → Exercise history; searchable exact saved names, ten recent entries, reps/load/RIR and links to original workouts; both adapters regression-tested | Current rendered empty/error/theme/reflow/keyboard checks and signed-device persistence/accessibility; see EXERCISE-HISTORY-2026-11-11.md |
| Starter templates | Personal routines now support save, preview, start and remove; no coaching, set targets or loads are invented | Two or three independently reviewed starter templates for a defined audience/equipment setting |
| Offline Learn with sources and limitations | Research loader and synthetic engineering fixtures exist; no scientific fixture is exposed as advice | Two real curated topics, separate preparer/reviewer, rights/source records, approved mobile artifact and native source-opening checks |
| Export and local deletion | Version-2 export includes routines, sessions, snapshots and draft; workout-only deletion preserves routines/macros/goals/preferences; corruption and rollback tests | Native sharing, temporary-file cleanup, export matching and deletion after restart |
| Accessibility and privacy | Semantic controls, field errors, reduced-motion support, local profile, documented requirements; no third-party analytics SDK | Current rendered checks, VoiceOver/Dynamic Type, signed-device backup/storage protection; feedback contact |
| External TestFlight pilot | Build profiles and release runbook | Account-holder setup, internal installation evidence, review metadata, external approval and observed pilot sessions |

## What can and cannot be marked finished

Several implementation slices are finished and covered by local regression tests. M0–M3 remain open because their exit criteria explicitly require real-device, signing, independent content review or Apple approval. M4/remote Ask is optional post-pilot work; it is not needed to finish the original pilot and must remain disabled until R0–R2 and pilot-demand gates pass. R3 is an optional measured experiment, not an MVP requirement.

The existing RAG tests check deterministic lookup and artifact integrity on fictional records. They do not constitute a reviewed corpus, a frozen representative benchmark or scientific validation. No reviewer identity, content approval, account access, TestFlight result or security certification has been invented.

## Next actions needing external evidence

Latest supporting metric increment: distance alongside Steps and a saved mi/km setting are implemented. Eleven implementation checks and web/iOS/Android exports passed; the integrated report still fails on dependency advisories. See DISTANCE-UNITS.md for current preview-data limits and remaining manual/native acceptance. This does not close an MVP milestone gate.

1. Account holder establishes the authorized Expo/EAS and Apple Developer/App Store Connect setup and registered app identifier. Do not share credentials in chat.
2. Install the signed build and execute the M0/M1 offline/restart checks in PIPELINE-STATUS.md before claiming those milestones.
3. A separate qualified reviewer approves the catalog, starter templates and two evidence topics, with review records and source rights. Personal user-created routines remain distinct from reviewed coaching content.
4. Complete native accessibility, storage/backup, upgrade and export/deletion tests; resolve dependency advisories; establish a real private feedback/security contact.
5. Submit the first external TestFlight build and record approval before invitations.

Latest local run: eleven implementation checks and web/iOS/Android exports passed in local-validation.json. The live dependency audit failed with three high and four moderate affected packages, so the integrated run remains failing and release_approved is false. The limited credential-pattern check covered 66 files. See DISTANCE-UNITS.md and EXERCISE-HISTORY-2026-11-11.md for the latest implementation and remaining acceptance. The private GitHub upload was previously verified and its first CI run started; these increments' publication or hosted CI result is not claimed. See GITHUB-UPLOAD.md. A compile, upload or successful domain test cannot substitute for rendered or native acceptance evidence. The FREE-DEVELOPMENT.md track remains available.
