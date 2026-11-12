# Distance alongside steps

Implemented November 11, 2026. Steps now shows distance traveled in Overview, Activity and step details. Settings → Distance units switches between miles and kilometers; the preference persists locally and defaults to miles when no choice exists. Weight units remain independent.

Activity records accept optional `distanceMeters`. Display conversion uses 1 mile = 1609.344 meters and 1 kilometer = 1000 meters, rounded only for display to two fractional digits. Missing, negative, nonnumeric and nonfinite readings are unavailable; explicit zero remains zero. Distance is a separate reading, not a fixed step-length estimate. [Apple's walking/running distance type](https://developer.apple.com/documentation/healthkit/hkquantitytypeidentifier/distancewalkingrunning) informed this separation. No HealthKit integration was added.

The current 4,930-meter reading is an illustrative fixture (4.93 km or 3.06 mi), identified by the existing Apple Health sample source disclosure. Historical dates without a reading remain unrecorded. Actual distance import/record persistence remains dependent on a future health integration; this increment persists the display preference, not a live sensor feed.

## Integrity and recovery

The preference has its own versioned key in browser localStorage/native Expo SQLite KV storage. Reads and writes validate the unit against `mi`/`km`. Invalid values and storage errors do not silently reset saved settings or change workouts, profile, goals or appearance. Settings keeps the prior choice on failed writes, reports the failure and supports retry. A corrupt preference can be explicitly replaced by choosing a unit. Overview/Activity show a unit error with Retry instead of silently displaying the wrong unit.

No permission, network request, dependency, schema migration, retention change or remote API was added. Canonical distance is not rewritten on unit changes. Removing this view requires no workout-data migration. Local storage remains subject to the existing backup/device/same-origin risks. The dependency audit still blocks release with three high and four moderate affected packages; complete audit output is in local-validation.json.

## Verification

- All eleven implementation checks and web/iOS/Android exports passed. The integrated run remains failing solely on dependency advisories; release_approved is false.
- `check-distance.cjs` verifies conversions, zero/missing/invalid quantities, no conversion drift, both preference adapters, adapter reopening, invalid writes, corruption/retry, storage failures and unrelated-record preservation. Native preference tests mock the KV interface; they are not iPhone persistence evidence.
- Limited credential-pattern scanning passed across 66 files. This is not a comprehensive secret or security audit.
- Windows Chrome: observed the 430px light Overview with `3.06 mi traveled` beneath Steps, without clipped text. The Activity accessibility tree exposes the distance with fully spoken miles in the Steps button's name. Source disclosure and existing data remain visible. No automated accessibility conformance is claimed.
- UI input verification stopped because Computer Use returned `SendInput sent 0 of 1 events; GetLastError=87`. Settings selection/reload, both themes, 320px, large text/zoom, reduced motion, assistive traversal and error interactions remain manual acceptance work. No alternate UI automation bypassed that failure. No native simulator/device was tested.

Shared scalable text, wrapping labels and existing touch targets are reused. Selected settings controls expose selected state, failures use alert text, and successful unit changes use polite status feedback after storage commits. No new animation or gesture-only action was introduced.
