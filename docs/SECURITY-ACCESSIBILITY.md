# Security and accessibility development requirements

Established November 11, 2026. Applies to every feature, dependency, data migration and release. This is a development contract and evidence register, not a certification or a guarantee of zero vulnerabilities.

## Release rule

Use [OWASP MASVS](https://mas.owasp.org/MASVS/) and applicable MASTG tests for mobile security. Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) on web; apply its relevant interaction principles alongside native platform accessibility requirements on iOS/Android. Keep a criterion-by-criterion checklist; these summaries do not replace the standards. Do not claim conformance from an automated scanner alone.

Block release for unresolved exploitable critical/high findings, sensitive-data exposure, missing server ownership checks, data-loss defects or inaccessible core workout/consent/recovery flows. Record lower-severity residual risks with an owner, rationale and remediation date. A disabled feature is not tested or approved. No evidence means pending, not passed.

Security depends on ongoing maintenance, external services and device security. A compromised device or a hostile same-origin script can alter local records. Client validation protects integrity against malformed inputs; it cannot authenticate device owners or replace server authorization.

## Threat model and trust boundaries

Protect workout history, health imports, identity/session credentials, evidence integrity, backups and exports. Consider malicious clients, stolen sessions, cross-account access, altered provider payloads, hostile links, injected research content, compromised dependencies and accidental exposure through logs or shared files.

| Boundary | Required control | Evidence before enabling |
| --- | --- | --- |
| UI → repository | Runtime validation on reads/writes, finite numbers and valid record relationships, parameterized SQL, atomic writes, duplicate protection | Invalid input and failed-write regression tests preserve prior records |
| Browser persistence → app | Treat JSON as untrusted; reject malformed records without silently deleting them | Corruption tests and a recoverable error path |
| Device storage → backup/export | OS file protection, explicit backup policy, minimum retention, export cleanup; evaluate database encryption with hardware-backed key storage | Signed-device lock/restart/backup/restore/key-loss and migration tests; current SQLite is not claimed encrypted |
| App → account API | Server-verified identity, object/field ownership on every operation, bounded schemas and pagination, replay/idempotency protection | Two-account negative tests for every parent/child read/write/delete and export route |
| App → health provider | Least-privilege consent, supported types only, origin tracking, unit/time validation, deduplication and revocation handling | Real-provider partial-access, revoke, duplicate and deletion tests |
| App → external links/OAuth | Exact approved redirect hosts/paths, state/nonce and PKCE where supported, system browser, validated HTTPS links | Malicious redirect, replay, expired session and cancellation tests |
| Research → user | Approved immutable corpus, source/claim validation, explicit abstention; no database credentials, health context or write tools | Frozen adversarial evaluation and manual source support review |
| Build/update → installed app | Locked dependencies, restricted release permissions, verified artifacts, signed compatible updates, no embedded service secrets | Dependency/secret scan, signed artifact identity, update compatibility and rollback/forward-fix drill |

## Security controls for implementation

1. Validate at each external boundary on both client and server. Reject unexpected fields and invalid types; define request length, collection size, pagination, timeout and rate limits before exposing an API/import. Do not use arbitrary physiological cutoffs as substitutes for type/range correctness. SQL parameters bind values; table names and sort expressions come from fixed allowlists. Render user/provider/model text as text, never executable HTML.
2. Keep secrets out of source, bundles, URLs, crash reports and logs. Future tokens/keys use platform Keychain/Keystore-backed storage; partner/model/service-role secrets stay server-side. Redact headers and health payloads. No health session replay, advertising identifiers or raw research-question telemetry.
3. Use TLS with certificate validation. Do not add insecure transport exceptions. Assess pinning only with a rotation/recovery design; it is not a universal fix. Browser production hosting needs a tested CSP, anti-framing, MIME protections, restrictive permissions and secure cache/session policy; the localhost preview is not production hosting.
4. Treat the app binary and every request as attacker-controlled. Server ownership derives from verified identity, never a supplied user ID. Protect account recovery, revoke sessions, prevent account enumeration and rate-limit sensitive endpoints. Use accessible passkey/managed authentication where supported; biometric unlock is a local convenience and does not authorize a server request.
5. Keep local-only workouts usable during outages. Separate sync/import/research credentials and privileges. Retries are bounded and idempotent. Fail closed for authorization and unreviewed evidence; preserve local input for recoverable storage/network failures. A global research disable switch must not disable logging.
6. Define account logout, switch, deletion, revoked consent and device-loss behavior before accounts ship. Isolate queues/caches per account. Tombstones and server deletion must prevent a second device from restoring deleted records. Do not erase device-owned workouts merely because an optional cloud session expires.
7. Check dependencies and secrets on every change and before release; record tool versions, scan date, advisory IDs, exploitability and remediation. Do not blindly run force-upgrade commands. Track a software component inventory and transitive dependencies; make unsupported SDK/package remediation an explicit release decision.
8. Require independent security review and authorized penetration testing before public rollout of accounts, cloud health storage or remote Ask. Include object-level authorization, token replay, import/resource exhaustion, unsafe redirects, injection and sensitive-data leakage. Repeat review when a trust boundary changes.

Incident process: receive reports through an established private feedback/security channel, triage impact, revoke exposed credentials, disable affected remote features, preserve sanitized evidence, correct and retest, then communicate through an approved channel. Establish the contact and accountable release owner before external pilot invitations; none is invented here. Data-loss migrations need tested forward recovery, not an unsafe schema downgrade.

## Accessibility requirements for every screen

| Area | Required behavior and verification |
| --- | --- |
| Semantics | Meaningful names, roles and states; heading order; visible label included in accessible name; decorative icons hidden. Test VoiceOver/TalkBack traversal and Voice Control/Switch Control actions. |
| Fields/errors | Identify exercise and set in field labels; announce error text and associate it with the field. Preserve entries, focus the relevant error and explain recovery. Do not expose internal stack traces. |
| Feedback | Announce saves only after commit, avoid repeated announcements on rerender and timer ticks. Haptics, color and sound each have an equivalent visible/text state. |
| Focus/navigation | All actions reachable by keyboard or assistive controls. No drag/swipe-only actions. Sheets/dialogs contain focus, isolate background content, support appropriate dismissal and restore focus. Focus must remain visible above the keyboard and fixed navigation. |
| Size/reflow | At least 44-point iOS / 48-dp Android touch areas; use a 44-CSS-pixel product target for web controls, exceeding the WCAG 2.2 AA minimum where applicable. Test 320-CSS-pixel reflow, 200% web text, 400% zoom and largest native accessibility text without hiding essential actions. |
| Contrast | At least 4.5:1 normal text, 3:1 large text and essential UI boundaries/states; test both themes and focus/disabled/error/selected states appropriately. Never communicate source, completion or chart series by color alone. |
| Charts | Title, units, date range, source, coverage, summary and navigable data alternative. Explain missing data and estimates. Tooltips cannot depend on hover or precise dragging. |
| Motion/sensory | Honor reduced motion/transparency; no flashing, unavoidable parallax or timed success messages required to act. Optional timers have pause/stop controls and do not gate workout saving. |
| Authentication/consent | Support password managers, paste/autofill and accessible recovery; no memory puzzle or inaccessible CAPTCHA as the only route. Avoid redundant data re-entry. Do not block assistive technology to implement security. |
| Cognitive clarity | Plain action labels, consistent help placement, explicit destructive scope, reversible edits where feasible and confirmation for permanent deletion. No shame-based health messages or manipulative permission prompts. |

The [WCAG 2.2 additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) specifically inform focus visibility, alternatives to dragging, target sizing and accessible authentication. Native platform checks remain separate from browser checks.

## Development and release evidence

Every feature record must include affected assets/trust boundaries, abuse cases, permission/retention changes, accessibility states, rollback/recovery strategy, automated results, manual results and remaining risks. Tests use synthetic/disposable data. Never publish tokens or user health content in evidence artifacts.

Automate type checking, storage/domain tests, malformed/adversarial inputs, migration rollback, evidence integrity and platform exports using `scripts/validate-pipeline.py`. Add automated web accessibility scans when UI changes are implemented; manually review every reported issue and keyboard/assistive flow. Add API authorization/rate-limit tests when the API exists. Dependency/secret scanning and signed-device security/accessibility review are separate gates, not provided by the current pipeline.

Record actual platform, OS, build, screen reader, text scale, theme and result. For iPhone, test the signed installed build offline, after force-quit, during errors and through an upgrade. Windows bundle export does not establish native accessibility, encryption, permissions or runtime correctness.

## Initial implementation record

Latest exercise-history increment: see [November 11 history evidence](EXERCISE-HISTORY-2026-11-11.md) for local assets, input/read boundaries, corruption preservation, accessibility states, recovery, automated results and remaining rendered/native acceptance. Live dependency audit still fails the release gate with three high and four moderate affected packages. No new remote feature or permission is introduced.

Earlier increment: see the [November 11 execution record](DEVELOPMENT-2026-11-11.md) for units/RIR/provenance, export/delete controls, field-error associations/focus, navigation guards, dependency alignment and test evidence. Live dependency auditing is a failing release gate (3 high/4 moderate affected packages). Source credential-pattern checks are implemented but deliberately limited. Rendered and native accessibility verification is pending because the browser verification surface stopped and no signed device build is available.

November 11, 2026:

- Added shared repository validation for set positions/reps/load, macro totals and goals. Both native SQLite and browser adapters reject invalid writes independently of UI checks. Metric JSON reads are validated too.
- Added browser workout structure/relationship checks for malformed records, duplicate IDs/sets and multiple drafts. Rejected/corrupt records are not silently wiped or reset.
- Added disposable-store regression cases for invalid numbers/types, unknown fields, wrong-session writes and malformed persisted JSON, including preservation of saved records on rejection.
- No UI/assistive behavior was changed in this increment. Accessibility requirements are now explicit development/release gates; manual accessibility validation remains pending.
- No authentication, encrypted database, live provider integration or remote API is claimed implemented. See the latest pipeline result and release record for test evidence.

Open release work: native VoiceOver/Dynamic Type and other assistive checks; database/backup protection verification; dependency/secret scanning setup; signed artifact and update testing; provider-specific threat review; and independent review when remote services become available. Current validation is one integrity layer, not tamper-proof storage or a completed security audit.
