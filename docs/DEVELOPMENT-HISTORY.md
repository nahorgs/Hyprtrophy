# Hosted infrastructure development history

## November 30, 2026 — Proposed free CI and dormant agent setup

- Scope: improve automatic check diagnostics and prepare opt-in agent review and
  feature draft workflows, with no AI spending, account enablement or deployment.
- Baseline: public `nahorgs/Hyprtrophy` main at `52a066249a39d136c679eea4d5bc75afcc9253ee`.
  Candidate: isolated `automation/github-agents-2026-11-30`. The local development
  root and PR #3 are separate sources; no source reconciliation is approved here.
- User preference: use free capacity and avoid unnecessary plan tokens. Ordinary
  CI uses standard public-repository runners; both inference gates remain unset.
  Copilot access/allowance is unknown. No secret values were read or written.
- Implementation: issue form, advisory reviewer, one-draft feature proposal with
  file allowlist/protected-file blocking, immutable action refs, fail-closed
  deployment placeholder, report diagnostics/artifact retention and setup runbook.
- Evidence: official gh-aw v1.2.2 Windows checksum verified; strict compilation
  of both Markdown workflows passed without warnings after action pinning.
  Native Actionlint v1.7.12 checksum verified. Handwritten workflows passed it
  directly; generated workflows passed using the compiler's narrow compatibility
  exclusions for queue, job workflow_ref/workflow_sha and cache-mode fields.
  Shellcheck and pyflakes were unavailable and not run. The compiler's Docker
  Actionlint wrapper failed without usable Docker; native validation replaced it.
  Reporting cases and final patch checks are recorded in the external review packet.
- Security/data/accessibility: no application UI, dependency, schema, user data,
  account flags or signing material changed. Reviewer does not run PR code.
  Feature execution remains a future sandboxed capability; prompts are not proof
  against injection. No human/device/accessibility conformance is claimed.
- Review/activation: draft PR preparation only; exact revision approval is still
  required. Main branch protections/environments were absent on inspection and
  were not changed. No agent inference, build, submission or deployment was run.
- Recovery: close/revert only this infrastructure proposal; disable variables,
  cancel any later agent runs and revoke its dedicated token if activated later.
  No database rollback or data clearing is needed.
- Next: review the exact hosted revision; keep AI disabled under the free-first
  preference. Separately reconcile app sources and diagnose PR #3's TypeScript
  failure, then configure branch protections and signed preview prerequisites.

This file starts on the older hosted main baseline. It does not replace or
retroactively certify the longer history in the separate local/development source.
