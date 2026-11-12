# HypertrophyIQ front-end design and architecture plan

Planning baseline: November 11, 2026. Status: proposed design and implementation sequence; no application changes or release approval accompany this document.

Development requirement added November 11, 2026: [Security and accessibility requirements](SECURITY-ACCESSIBILITY.md) define mandatory acceptance criteria, threat boundaries, verification and release blockers for implementing this plan. The linked record distinguishes implemented integrity checks from future security/accessibility work.

Implementation update: the [November 11 development record](DEVELOPMENT-2026-11-11.md) supersedes planned-only status for units, RIR, set metadata, workout portability/deletion and added development guards. Their UI/native verification and the security release gate remain open. The work table below is the original planning baseline; use pipeline status and the execution record for actual progress.

## Basis, scope, and current state

This plan expands the existing app. It follows `PRODUCT.md`, `docs/DESIGN-DIRECTION.md`, and the release gates in `docs/PIPELINE-STATUS.md`. The v2.0 specifications at `../Job Search 2/hypertrophyiq-docs/content/ios.md` and `rag.md` supply the MVP and research sequence. Their original Train/History/Learn topology and deferred features predate the retained Today/Activity/Nutrition/Workouts experience. Preserve those working destinations; stage new capabilities behind the original milestone gates.

The request's `{{documentation_and_references_for_current_state_and_APIs}}` is a placeholder, not an API specification. No live workout-sync, health-import, or deployed research API contract was supplied or established by this review. Proposed contracts below require implementation and validation.

| Area | Evidence inspected | Planning consequence |
| --- | --- | --- |
| App foundation | `apps/mobile/package.json`: Expo ~57.0.32, React Native 0.86.3, React 19.2.3, TypeScript, Expo Router | Extend the current stack; retain the lockfile. Do not upgrade SDKs as part of design work. |
| Workouts | `src/workouts.ts`, `workouts.web.ts`, `workout-model.ts`, `app/workout.tsx` | SQLite native storage, a separate browser adapter, one active draft, manual exercises, sets and editable history exist. kg/lb selection, optional RIR, stable catalog references and pause-aware duration need development. |
| Health and nutrition | `src/journal.tsx`, `imported-metrics.tsx`, `health-model.ts` | Today uses explicitly labeled Apple Health/MyFitnessPal samples; macro totals and goals support manual editing. Live integrations are absent. |
| Analytics | `app/history.tsx` | Four-week workout counts and set totals exist. Exercise-level strength/volume analysis and broader health trends are new work. |
| Appearance | `src/ui.tsx`, `theme.tsx`, `motion.tsx`, `app/settings.tsx` | Retain light/dark/system preferences, maroon identity and reduced-motion support. Settings currently focuses on appearance. |
| Research | `research/README.md`, `evidence.py`, fixture and MVP specifications | Local deterministic lookup and synthetic fixtures exist; reviewed scientific cards and a network service are pending. |
| Release | Pipeline status, stored local-validation record and UI audit | M0 remains open. Earlier local checks are recorded evidence, not tests rerun for this plan. Signed iPhone installation, offline persistence and TestFlight remain unverified. |

Visual review used the actual supplied `MyFitnessPal iOS 36.png`, `How We Feel iOS 37.png`, and `Airbnb iOS 7.png` in `<local-user-home>/OneDrive/Desktop/Muscle App/UI References`, plus the existing `apps/mobile/docs/ui/phone-light.png` capture. The capture is historical implementation evidence, not a live rendering of this plan.

## 1. Overall design philosophy and principles

**A calm training instrument: immediately useful during a set, understandable across months.** The interface should reward reliable recording and thoughtful interpretation. Avoid guilt-based streaks, unsupported readiness scores, and claims that strength increases prove muscle growth.

- **Beauty through hierarchy:** neutral surfaces, aligned edges, generous spacing and a single typographic family. One main task per screen. Use maroon for primary actions and selection; reserve category colors for metric identification.
- **Speed through continuity:** resume the active workout, retain the selected day across destinations, keep recent exercises near the search field, and display saved local data before contacting providers.
- **Trust through visible state:** distinguish sample, manual, imported and calculated values. Show missing readings as unavailable, save failures beside the entered data, and stale imports with their last successful check time.
- **Motivation through personal context:** compare comparable sessions and user-selected goals. Say “Three sessions logged this week” rather than prescribing a universal target.
- **Privacy through choice:** a useful local workout loop requires no account and no health permissions. Explain each connection at the point of use.

### Proposed design system

| Element | Direction |
| --- | --- |
| Surfaces | Preserve current light `#F7F7F8` / white cards and dark `#111113` / `#1C1C1F` cards. Use dividers and spacing before shadows. |
| Identity | Brand maroon `#800000`; preserve the existing softer dark-theme foreground accent `#F2B3BB`. Do not put dark maroon text directly on black. |
| Typography | System sans; initial roles 34 title, 24 section, 17 body, 15 secondary, 13 caption, all scalable. Tabular numerals for sets and metrics; units visually secondary but always readable. |
| Layout | 4-point spacing foundation; typical 20-point phone gutters and 16–24-point group gaps. Allow vertical growth at large text sizes. |
| Controls | Clear text labels, consistent button styles, 44-point iOS / 48-dp Android minimum touch areas. A check icon is paired with a saved-state label. |
| Motion | Brief, interruptible transitions, usually 150–250 ms; no animation prerequisite for logging. Reduce Motion removes translation and chart drawing; Reduce Transparency uses opaque surfaces. |
| Chart language | One main metric per chart, visible units and date range, restrained gridlines, labeled selection and a text/table alternative. No decorative 3D charts or misleading axes. |

Reference translation: MyFitnessPal informs readable totals and goal bars; How We Feel informs daily context and focus; Airbnb informs field grouping and clear overlay exits. Preserve HypertrophyIQ's own brand. Do not inherit food search, account requirements or decorative rings from those references.

## 2. Target users and key journeys

These personas are planning hypotheses grounded in the MVP's 5–20 adult beginner-to-intermediate lifter pilot, not findings from completed user research.

| Persona | Situation | Primary need |
| --- | --- | --- |
| Consistent beginner | Knows basic movements; follows a repeatable routine | Log without learning a complex system; find the previous workout. |
| Analytical intermediate | Changes loads, reps and exercises over time | Compare equivalent exercises and inspect the underlying sets. |
| Health-aware exerciser | Uses a phone/watch and may track daily macros elsewhere | See useful daily totals without duplicating entry or surrendering control of data. |

### Journey A: first launch to first saved set

1. Show Today with a clear **Log workout** action and an honest empty state. Offer sample preview explicitly; never quietly mix demo values into personal trends.
2. Let the user select units inline when first entering load; optional goals can wait. No mandatory account, questionnaire or permission wall.
3. Start a blank workout or, after M2 review, choose a template showing equipment, intended audience and editable exercises.
4. Search an exercise or enter a custom name, enter reps/load and tap **Save set**. Confirm only after the local transaction commits.
5. Reopen into **Resume workout** with exact saved sets. Explain that uncommitted field edits may not survive termination until durable edit buffering is implemented.

Acceptance: in the first five observed pilot sessions, target four independent workout completions and successful reopenings, as specified by the MVP. Record the denominator and assistance provided.

### Journey B: log, interrupt, finish and correct

1. Resume the one active session. Show previous comparable performance alongside editable set fields, without automatically escalating load.
2. Save each set; keep the keypad and next-field navigation predictable. Duplicate taps cannot create duplicate rows.
3. Navigating away leaves saved sets intact. Explicit discard requires confirmation. A future pause control persists timer events; it does not discard or complete the session.
4. Finish only after pending edits are resolved and the completion transaction succeeds. Show a concise summary and **View workout**.
5. Open History, edit a set or date, and refresh affected aggregates. On storage failure retain inputs, explain what remains saved and offer retry.

### Journey C: connect a source and understand progress

1. From Settings → Connections or an empty health metric, choose a supported provider and read which metrics will be read and why.
2. Request only the selected data types using platform authorization. Canceling or granting partial access leaves manual logging available.
3. Show a bounded first-import state, then totals with source and freshness labels. No-records and inaccessible data share careful wording where permission status cannot be determined.
4. Tap a metric to inspect history, its source policy and missing intervals. Choose a date range and compare complete, comparable periods.
5. Disconnect and choose separately whether to remove local imports. Return to workout history without changing its records.

Validate with observed task completion, mis-taps and recovery attempts. Collect feedback with consent; do not add health-content analytics or session replay to measure these journeys.

## 3. Core screens and reusable components

### Today dashboard

Order: selected date and full calendar → active workout/resume action → activity totals → recent training summary → optional daily macros → connection status when relevant. On an empty account, the workout action and explanation lead. Populated views prioritize metrics the user pins.

Steps, active calories and workout minutes drill into Activity with the same date. A goal bar accompanies its number; exceeding a target remains legible without overflowing the track. Future sample mode needs a persistent banner and an exit action. Existing sample labels stay visible until that mode exists.

### Workout interface

Use a full-screen task view: session name/date and save state; ordered exercises; set rows; **Add exercise**; **Finish workout**. Fields show set number, prior comparable values, weight with explicit unit, reps and optional RIR. Keep RIR optional and explain it on request. Blank load means untracked load, distinct from zero external load and bodyweight classification.

Exercise selection supports recent/favorite items, search, equipment filters and manual fallback. Selecting a reviewed template copies a versioned snapshot into the workout so later catalog edits cannot rewrite history. Custom routines can evolve from saved completed workouts after the reviewed starter kit, with explicit preview and editing.

Proposed lifecycle: active ↔ paused → completed; reopening history edits a completed record without creating a second active session. Persist pause intervals before introducing a timer. Manual historical sessions can leave duration unknown; never derive duration from arbitrary backdated entry times. Rest timers and background alerts remain optional post-pilot work.

### Workouts and progress

Keep Workouts with **History / Trends** segments. Expand the existing Trends progressively rather than adding another primary tab now. History supports date filtering, session detail and edits. Trends adds 4-week, 12-week and custom ranges, then metric/exercise selection.

| Metric | Definition and guardrail |
| --- | --- |
| Consistency | Completed sessions per local calendar week; label partial current weeks. A zero is valid only when the underlying log is available. |
| Logged sets | Count saved sets; later separate warm-up/working sets only when explicitly classified. Do not retroactively call every set a hard set. |
| External-load volume | Sum reps × recorded external load for compatible exercise variants. Exclude unknown loads and label the result; machine, assisted and bodyweight work require distinct handling. |
| Strength trend | Show actual best load at a chosen rep count first. Any later estimated 1RM shows formula/version, supported rep range and “estimate”; do not treat it as measured strength. |
| Health trend | Daily steps, active calories and duration from a stated source policy, with freshness and coverage. Missing days remain gaps. |
| Body measures, later | Optional manually entered/imported measurements with units and provenance. Do not claim changes measure hypertrophy directly. |

Each chart has a plain-language summary, accessible values and **View contributing sessions/readings**. Avoid dual axes and causal claims from correlations. Require comparable prior periods for percentage change; otherwise show “Not enough comparable data.” User-configurable reports initially mean filters and pinned metrics; shareable reports follow versioned export and privacy checks, not a new report builder in the pilot.

### Activity and connection management

Activity retains daily breakdowns and goal editing, with metric history added only when real observations exist. Connection rows show supported device, selected metrics, last successful import and a plain action such as **Connect**, **Review access**, **Retry** or **Disconnect**. Separate the source app from the device that originally recorded a reading when that metadata is available.

### Nutrition overview

Preserve the current Nutrition route and manual protein/carbohydrate/fat totals by date. Future authorized imports populate daily totals, with source labels and a manual override/revert action. The overview supports health context; meal timelines, meal chat, food photography, generated food images and a food database remain outside scope. Do not derive food intake from active calories.

### Profile and settings

Use grouped settings: appearance; units and goals; connections; data/privacy/export/delete; accessibility preferences; help and feedback. Profile remains local preferences until accounts have a demonstrated purpose. Cloud sign-in, backup status and account deletion appear only when those features exist. Explain that export creates a separate user-controlled copy and that reinstall/device loss can lose local-only data.

### Learn and future Ask

Add Learn through Workouts or a clearly labeled secondary entry once reviewed cards exist. A card includes summary, studied population, measured outcome, limitations, supporting/contrasting sources and review date. Ask lives within Learn when its gates pass; do not reserve a dead tab or show a disabled chatbot button during the pilot.

### Component system

Extend existing `Button`, `Card`, `Field`, `Reading`, `CalendarControl`, `WorkoutCard`, theme and motion primitives before introducing another UI kit. Extract typed components for `SetRow`, `SaveStatus`, `MetricSummary`, `SourceBadge`, `TrendChart`, `ConnectionRow`, `EvidenceCard` and reusable empty/error states. All share tokens, scalable text, accessible labels and state contracts. Keep platform adapters behind the same view interfaces.

## 4. UI/UX behavior, accessibility and personalization

**Navigation:** retain Today, Activity, Nutrition and Workouts. The central Add control is an action opening quick entry, not a destination. Settings stays in the header. Use stack navigation for details and full workout editing; use sheets for short choices and calendars. Preserve date, scroll position and draft context on return. At large text sizes the primary action moves to a full-width row rather than compressing tab labels. Retain the web sidebar on wide displays.

| State | UI contract |
| --- | --- |
| Local loading | Stable layout and short loading copy; never show empty history before the repository resolves. |
| Saving | Disable duplicate submission briefly, preserve values, announce success after commit. Optional light haptic accompanies success, never replaces it. |
| Failed write | Inline error, retained inputs and retry; do not navigate away as if saved. |
| Import running | Existing readings remain visible; show source-specific progress and freshness. |
| Offline/stale | Local workouts remain usable; cached imports show last check time. No promise of continuous background syncing. |
| No permission/no readings | Explain available recovery without asserting a read-denial state the OS does not expose. |
| Deletion | Identify exact scope, confirm destructive actions, report completion only after persistence succeeds. |

Accessibility acceptance includes VoiceOver and Android TalkBack reading order; descriptive set-field names; announced save/error changes; visible keyboard focus on web; scalable text without clipping; 4.5:1 normal-text and 3:1 large-text/essential-control contrast targets; non-color selection indicators; labeled chart alternatives; and controls reachable without swiping or long pressing. Test at small widths, large accessibility text and with numeric keyboards open. Restore focus after dialogs and keep actions above safe areas. Avoid announcing every timer tick or chart animation.

Personalization is explicit: units, appearance, optional goals, pinned metrics, favorite exercises and preferred ranges. Goal changes should be versioned before historical goal comparisons are added: current global goals must not silently rewrite prior success. Do not infer medical conditions or change training targets from sensitive data. Reminders, if later requested, are opt-in with quiet hours and neutral copy.

## 5. Technical front-end architecture

### Stack and boundaries

Retain Expo/React Native/TypeScript, Expo Router and SQLite. This preserves working code, offline persistence and shared web support, with native adapters where platform health APIs require them. Flutter or a Swift rewrite would add migration risk without resolving an established requirement. Evaluate native health bridges in isolated technical spikes against the locked SDK; use a development build and real devices before selection. Expo Go/web cannot establish native health integration correctness.

Proposed dependency flow:

```mermaid
flowchart TD
  Screens[Expo Router screens] --> Features[Feature hooks and domain services]
  Features --> Repos[Typed repositories]
  Repos --> DB[SQLite local records]
  Features --> Catalog[Versioned catalog and reviewed Learn bundle]
  Imports[Platform health adapters] --> Normalize[Validation and provenance normalization]
  Normalize --> Repos
  Features --> Sync[Optional cloud sync adapter]
  Sync --> Account[Authenticated workout service]
  Learn[Learn and optional Ask] --> Research[Separate read-only research client]
  Research --> Service[Feature-gated research service]
```

Keep screens thin. Extract domain calculations and repository interfaces from existing `src/` modules incrementally, with platform implementations retained. Proposed feature boundaries: workouts, activity, nutrition, progress, connections, settings and research. No network client or secret belongs inside a presentation component.

Use component state for unsaved fields, context for small shared preferences, repository-backed subscriptions/invalidation for saved local records, and a server-query cache only when remote APIs exist. Avoid duplicating SQLite records into a second global state store. Derive aggregates from committed records and invalidate only affected dates/exercises after edits.

### Data model evolution

Migrate the existing schema transactionally, preserving IDs, dates, loads, macros and drafts. Keep existing session/exercise relations; add stable set IDs before cloud sync, optional catalog ID plus name snapshot, template version/snapshot, unit preference, optional RIR, explicit completion state and pause events as their features arrive. Do not invent missing timestamps for old sets; mark unknown provenance explicitly.

Future health observations need metric/type, canonical value/unit, interval or instant, provider, original source, external record ID/version, observed/imported times and local time context. Daily aggregates additionally record coverage, calculation version and source policy. Preserve local day for user-authored historical workouts; store timestamps with offsets/timezone context for imports and handle daylight-saving boundaries explicitly.

### Performance

- Keep save-set and resume independent of network and research initialization.
- Page indexed history queries and virtualize long lists. The current history maps all rows; replace that path as data grows. Use stable IDs and narrow updates so editing one set does not redraw every chart.
- Compute aggregates in bounded queries, cache by range/source/calculation version, and recompute when contributing data changes. Move large imports off interaction-critical work; batch transactions and yield between batches.
- Prefer asynchronous SQLite work for growing datasets. Preserve transaction semantics and measure before changing the current synchronous write path.
- Load optional analytics/Ask code on entry; bundle small catalogs and Learn content. Choose a lightweight SVG chart implementation before considering a graphics engine, and verify accessibility and locked-SDK compatibility.
- Profile release builds. Proposed budgets: p95 local save acknowledgement ≤150 ms; cached route content ≤300 ms; cold usable workout entry ≤2 seconds; normal 60 Hz interactions within the 16.7 ms frame budget. These are targets, not current measurements. Establish baselines with a representative multi-year history and the minimum supported test phone.

These strategies follow [React Native performance guidance](https://reactnative.dev/docs/performance); package-specific tuning must match the project's installed versions.

### Security and privacy

Use [OWASP MASVS](https://mas.owasp.org/MASVS/) as the review framework. Current SQLite/browser persistence is not evidence of application-level encryption. Before storing live imported health data, validate OS file protection, backup exclusions/restore behavior and whether the threat model requires database encryption. Expo documents optional [SQLCipher configuration](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/); adopting it requires a native build, key lifecycle design and a tested data-preserving migration. Do not flip encryption on against an existing database without that work.

Keep small authentication secrets in platform-backed [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), not AsyncStorage, SQLite rows or the browser adapter. Select the SDK-compatible package when implementing it. SecureStore is not a backup or a store for the full workout database. Keep biometric convenience separate from server authorization; handle unavailable/invalidated credentials and reinstall/logout explicitly.

For future cloud accounts, use managed sessions, short-lived access tokens and server-side ownership checks. The MVP proposes Supabase Auth/Postgres only after a recovery/multi-device need is demonstrated; enforce row-level access for parent and child records and test cross-account isolation. Validate HTTPS certificates, request/response schemas and deep-link destinations. Never embed provider client secrets, service-role credentials or model keys. Provider OAuth uses a system browser, state validation, PKCE where supported and an approved redirect; long-lived partner credentials stay behind the backend when required.

Health data, questions and tokens stay out of routine logs, crash breadcrumbs, notifications and session replay. Use sanitized error codes/request IDs. Exports are explicit, versioned and temporary-file cleanup is tested. Specify retention and deletion for each storage location, including cached imports and queued writes. Web preview uses isolated synthetic data for development; do not treat browser localStorage as secure health storage. Public production web health support requires a separate storage/auth threat assessment.

### Synchronization and scalability

SQLite remains the local authority for user-created workouts. Future cloud sync writes a mutation and outbox entry atomically, uploads with an idempotency key and base revision, then applies acknowledged revisions. Retry transient failures with backoff/jitter; authentication failures require renewed access. Network success never replays a set as a new row.

Conflicts use optimistic concurrency. Disjoint record edits can merge; conflicting edits to the same set show both versions and require a choice. Never silently overwrite logged sets using device-clock last-write-wins. Tombstones prevent deleted records from reappearing. Scope caches, queues and credentials by account; account switching cannot upload the previous user's records. Recovery/export and delete propagation need multi-device tests before release.

Health import is a separate ingestion pipeline: fetch bounded increments/change tokens where supported, validate, normalize units, upsert by provider plus external ID, process updates/deletions, then checkpoint only after commit. Expired cursors trigger a bounded rescan with deduplication. Refresh on foreground/manual retry; background execution is best effort. Mark stale data rather than blocking logging.

Do not sum phone/watch/provider daily totals blindly. Define a per-metric source policy and use platform aggregation where appropriate. Preserve original provenance, reconcile overlapping workout intervals, and exclude imported copies of app-authored sessions from double-counted training totals. Imported records are read-only; manual corrections create a documented override instead of modifying provider history. Version calculation/source policies so reports remain explainable.

## 6. Integration strategy

| Provider | Proposed experience | Technical/release condition |
| --- | --- | --- |
| Apple Health | iPhone connection detail explains selected reads; launch OS authorization; show per-metric availability and last check | HealthKit entitlement, purpose descriptions, privacy policy and tested native adapter. Treat read access as privacy-limited: an empty result does not prove denial. [Apple authorization guidance](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) |
| Android health | Label the initial Android connection **Health Connect** and explain its supported sources. “Google Health” is not assumed to identify one interchangeable API | Scope an on-device Health Connect adapter. Google-account/cloud or tracker-specific access is a separate discovery item. Respect historical permission limits and use documented aggregation/origin filters. [Android aggregation guidance](https://developer.android.com/health-and-fitness/health-connect/aggregate-data) |
| MyFitnessPal | Daily macro totals only; manual entry remains available. If later authorized through an intermediary, identify both origin and transport | The official developer site currently says new API access requests are not accepted. Keep direct connection unavailable until actual partner access and scopes are confirmed; no scraping, password collection or cookie workaround. [Provider status](https://myfitnesspalapi.com/) |

Initial health permissions cover only metrics displayed by the feature. Additional metrics such as sleep or heart rate need a separate user benefit and consent flow. Read-only imports precede any write-back permission. Do not promise that an upstream app exports every metric to a health aggregator; verify each path with real accounts and device records.

Connection state model: unavailable → available/disconnected → requesting → importing → current or stale/error. Permission detail may be unknown or partial; avoid a fabricated universal connected boolean. Handle cancel, OS restriction, unsupported device, unavailable provider, empty history, revoked access and expired partner sessions separately where observable.

Source display examples are copy templates, not current readings: “Manual entry”; “Apple Health · checked 10:42”; “MyFitnessPal via Apple Health”; “Calculated from 6 logged sets”; “Sample data.” A detail sheet explains source policy, imported coverage and exclusions. Samples never enter personal totals, exports or trend calculations.

Disconnect stops future reads and cancels pending import work. Explain how to revoke OS/provider permissions separately; app disconnect and external authorization revocation are distinct actions. Offer a separate confirmed **Remove imported data** action. It preserves workouts authored here and recomputes affected aggregates. Provider-origin records can reappear after reconnection unless the user also revokes/removes them upstream; explain that behavior.

## 7. Future AI assistant concept

The initial interaction is **Learn → Ask about the evidence**, with supported-topic suggestions and a compact question composer. It is read-only general education for the reviewed population and topics. It does not write programs, alter workouts or diagnose injuries. Personalized program generation is a separate future product and evidence decision.

Start with independently reviewed offline cards, then deterministic retrieval. Only introduce a model ranker if held-out results justify it. Keep synthetic fixtures visibly restricted to development; no current fixture may appear as reviewed training advice.

An answer contains a concise approved claim, applicability and mandatory limitations, expandable supporting/contrasting citations, and corpus/review information. Citations open exact approved source locators via safe HTTPS links. Never stream unvalidated claims or render server text as executable HTML. Insufficient evidence and out-of-scope responses explain the boundary and link to Learn without fabricating an answer. History is ephemeral initially, with no saved conversations or automatic health-profile context.

Use the existing proposed `POST /research/ask` contract: a trimmed 1–400-character question; response status `answered`, `insufficient_evidence` or `out_of_scope`; claims, limitations, source references and corpus version. Reject extra fields. Map 401/403 to access guidance, 422 to input help, 429 to retry guidance and 503/timeout to offline Learn. Draft questions remain available when a request fails. The research service receives no workout database credentials, health records or profile attachments.

Preserve the RAG plan's launch gates: independent development/release cases, at least 20 supported plus 10 boundary cases, Recall@3 ≥0.80, useful expected answers on at least 16/20 supported questions, complete citation integrity and zero critical boundary failures. Require manual source-support review, authenticated staging access, quotas, rollback, 30 real-iPhone requests, p95 target ≤3 seconds and a 5-second client timeout. Feature flag Ask off until these pass; an outage must never affect workout logging.

## Delivery sequence and work record

This sequence extends the product without marking its release gates complete prematurely.

| Work item | Stage | Reviewable output and acceptance | Status |
| --- | --- | --- | --- |
| PLAN-01 Ground design in docs, code and references | This planning task | Current-state map, seven design/architecture sections and source links | Completed: documentation only |
| PLAN-02 Record implementation and verification boundaries | This planning task | This work table and pipeline cross-reference | Completed: documentation only |
| M0 Device/signing | Existing release gate | Authorized accounts/project/bundle ID, signed iPhone persistence test, internal TestFlight evidence | Pending; unchanged |
| FE-01 Harden workout loop | M1 | Unit selection, optional RIR, save/error states, scoped edits and provenance migration; restart/double-tap/write-failure checks | Planned |
| FE-02 Starter kit and data control | M2 | Reviewed stable catalog/templates, reviewed offline Learn, versioned share export, confirmed transactional deletion | Planned; review required |
| FE-03 Preserve and refine current surfaces | M1–M3, after core stability | Today/Activity/Nutrition/Workouts and settings designs, date continuity and accessible components; no data loss | Planned |
| FE-04 External pilot quality | M3 | Signed-device accessibility, offline, upgrade, privacy and feedback evidence; external TestFlight approval | Planned |
| FE-05 Richer progress | Post-pilot | Versioned metric definitions, source/coverage labeling and contributing-record drill-down; calculation fixtures | Planned |
| INT-01 Live health imports | Post-pilot | Adapter spike, consent/source/dedupe policy, real-device import/revoke/delete tests and storage protection | Planned |
| INT-02 Nutrition provider | Conditional | Confirmed authorized path and supported daily fields; manual fallback | Blocked on provider access/path validation |
| SYNC-01 Recovery/multi-device | Demand-gated | Account-scoped sync, conflicts, tombstones, export/delete and isolation evidence | Deferred |
| AI-01 Reviewed library and benchmark | R0–R1 | Independent review and frozen real-evidence evaluation | Pending; synthetic mechanics exist |
| AI-02 Ask | R2/M4 | Authenticated staging and all citation/privacy/reliability gates | Deferred |

For each implementation slice, record owner, changed files, schema/corpus version, actual commands/results, platform/build/device, failure cases, screenshots, unresolved issues and gate decision in the pipeline record or a linked feature note. Assign owners at implementation; no estimate or approval is implied here.

### Verification matrix for implementation

- **Persistence:** disposable-database migration fixtures preserve old draft/history/macros/goals; failed writes/upgrades roll back; repeated saves stay unique; reopen checks preserve exact values. Never exercise destructive fixtures on the user's database.
- **Flows:** first launch, empty/populated history, custom exercise, historical date, edit/finish/resume, delete/export, missing readings and connection failure/recovery.
- **Presentation:** 320/375-point small layouts and large phone; both themes/system switching; largest supported accessibility text; safe areas/keyboards; reduced motion/transparency; web keyboard and responsive sidebar.
- **Native:** actual signed iPhone build for VoiceOver, permission UI, app termination, low-storage errors, airplane mode and release performance. Android device/emulator checks are separately required when that platform ships.
- **Integrations:** partial/unknown/revoked access, stale/empty imports, duplicate phone/watch records, provider updates/deletions, DST/travel dates, cursor expiry, disconnect and local removal.
- **Security:** backup/key lifecycle, export cleanup, malicious deep links, sanitized diagnostics, account separation and expired authorization; research response/citation validation and outage fallback.

### Work performed for this plan

Reviewed the project/MVP/RAG documents, current package and relevant route/storage/theme code, prior UI audit and stored validation record. Ran the Impeccable context loader once and reviewed its planning/Operate guidance. Inspected three supplied reference images and one existing app screenshot. Checked official integration, storage, security and performance documentation. Created this plan and linked it from pipeline status.

No application UI, database, dependency, account, integration, scientific corpus or hosted site was changed. No runtime, simulator, physical-device, build, accessibility or performance tests were run in this planning task. The context loader misclassified the prose-valued Platform field and missed the nested app; code inspection establishes that this is an existing Expo mobile app. That metadata warning is recorded here without silently rewriting product guidance.
