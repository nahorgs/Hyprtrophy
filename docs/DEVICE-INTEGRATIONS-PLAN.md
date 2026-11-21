# Device integrations: source and storage contract

November 21, 2026. This is a plan for future increments, not a claim that every provider is connected. The current candidate adds an Apple Watch strength-workout target that writes to Apple Health; the existing iPhone Apple Health reader imports available workout duration and health readings into local, account-scoped daily snapshots.

## Common contract before another adapter

Use one normalized, versioned envelope at the repository boundary: `provider`, `providerAccountOrDevice`, `externalRecordId`, `ownerId` derived from the authenticated local account, `type`, `startAt`, `endAt`, `observedAt`, `unit`, `value`, `sourceName`, `importedAt`, and a deletion marker. For workouts, keep exercise/set identity and a stable event ID separate from physiological samples. Keep original provider IDs and source names for deduplication and attribution; do not expose access tokens in this envelope or logs. Validate types, finite values, units, timestamps, length, count, and owner before any write. Store a cursor and raw-to-normalized mapping version per owner/provider. Commit a batch and its cursor atomically. Replay must be idempotent. A provider error or malformed batch must preserve previously saved data and the cursor. Never infer granted read permission from an empty result.

Keep manual workouts and manual daily readings authoritative. Imported workouts remain a separate source until the user explicitly links them to a manual session; never convert a Health workout into sets/reps. Deduplicate the same activity by stable provider ID first; a cross-provider match by overlapping time is a user-review suggestion, not an automatic deletion. Trends must show source, date window, coverage, and missing data. Avoid diagnostic interpretations of HRV, oxygen or sleep.

Revocation stops new queries and offers owner-scoped removal of imported data and credentials without deleting manual logs. Account switching must isolate queues and records. Define backup/restore and device-loss behavior before enabling background sync. Remote ingestion requires server-verified owner authorization, provider OAuth with PKCE/state where offered, scoped tokens kept in secure storage, bounded pagination/rate limits, deletion propagation and independent security review. Health data must not be sent to analytics or AI by default.

## Provider sequence

| Source | Initial transport | First useful data | Gate before enablement |
| --- | --- | --- | --- |
| Apple Watch | watchOS `HKWorkoutSession` + `HKLiveWorkoutBuilder` writes a strength workout to Apple Health; iPhone HealthKit import reads it | Duration, active energy, heart rate and other approved Health types | Xcode target generation, signing, paired Watch/iPhone install, Health permission and background tests. Direct sets/reps and live phone control are a separate WatchConnectivity or HealthKit mirroring slice. |
| Google/other Wear OS watches | Android Health Connect for historical health records; Health Services for a first-party live Wear OS workout app | Workouts, activity, heart rate, sleep where permission and device support allow | Android data-type permission review, actual paired-device and offline tests. Do not start new Google Fit API work. |
| WHOOP | User-linked OAuth/API adapter | Recovery, strain, sleep and workouts where permitted | Current partner/API terms, scope and webhook/polling review, token security, pagination, revoke and duplicate tests. |
| Oura | User-linked OAuth/API adapter | Sleep, readiness, activity and heart rate where permitted | API access and consent review, token lifecycle, units and timezone validation, revoke and duplicate tests. |
| Fitbit | User-linked OAuth/API adapter | Activity, sleep, heart rate and workouts where permitted | Current API policy and scopes, OAuth and rate-limit review, revoke and duplicate tests. |

Do not promise every metric across every source. Availability varies by hardware, region, permissions and provider API. Show “not available” or “not imported” rather than zero when no valid sample exists.

## Next Apple Watch slice

Add a replay-safe watch-to-phone channel for exercise/sets only after the present target is built and tested. Use WatchConnectivity `transferUserInfo` for queued events, with a stable event ID and monotonic per-workout sequence. The phone must persist and acknowledge each event before the Watch marks it delivered; do not use last-value application context for set history. Route a Watch-started session to its own draft ID rather than overwrite the phone’s single active workout. Reconcile concurrent edits explicitly, show pending/synced/error state, and test force quit, disconnection, duplicate delivery and account switching on paired physical devices. HealthKit workout save remains independent so a phone outage does not lose the sensor workout.

References: [Apple workout sessions](https://developer.apple.com/documentation/healthkit/running-workout-sessions), [WatchConnectivity queued transfer](https://developer.apple.com/documentation/watchconnectivity/wcsession/transferuserinfo(_:)), [Health Connect](https://developer.android.com/health-and-fitness/health-connect/get-started), [Wear OS Health Services](https://developer.android.com/health-and-fitness/health-services), [WHOOP API](https://developer.whoop.com/api/), [Oura API](https://cloud.ouraring.com/v2/docs), [Fitbit API](https://dev.fitbit.com/build/reference/web-api/explore/).
