# Hosted automation checkpoint — November 30, 2026

Candidate infrastructure is prepared against hosted main `52a0662` on
`automation/github-agents-2026-11-30`; see `GITHUB-AUTOMATION.md` and the latest
`DEVELOPMENT-HISTORY.md` entry. No canonical app promotion, agent activation,
account/billing setting change or deployment has occurred.

Current preference: free deterministic CI first. Both agent-enable variables
are absent; no Copilot credential/entitlement was established. The deployment
workflow deliberately fails before any build, credential or publication step.

The local source snapshot PR #3 has a failing TypeScript check; its passing
secret/database/export results do not make it ready to merge. Hosted main,
development branches and local canonical source still require deliberate
reconciliation. Do not adopt one by overwriting the others.

Next: obtain approval of the exact infrastructure revision, verify its hosted CI,
and configure main protections separately. Leave inference disabled unless an
included allowance or separate budget is explicitly approved. EAS/signing/device
setup and an exact deployment review remain required for an installable preview.
No background agent or automatic continuation is running.


---

# Development resumption checkpoint

Updated November 13, 2026. The user requests automatic resumption after token limits reset. This session exposes no token-reset trigger or scheduler for restarting local development, so no automatic resumption was scheduled. Do not claim otherwise. If an appropriate scheduler becomes available, verify its reset timing and capabilities before creating a resumption task; do not guess the reset time or substitute a calendar reminder for an executing development job.

When nearing a context or usage limit, preserve the current changes and update this checkpoint with completed work, exact verification evidence, outstanding steps and active process details. Do not reset, stash, overwrite user changes or clear app records to prepare a handoff. Context compaction does not cancel the task; continue from the checkpoint when execution remains available.

## Current checkpoint

- Latest continuation: implemented Nutrition-only calorie Details/target actions, consistent 16px Activity gaps, 8px reversible card cascade and time-based greeting symbols. All 22 implementation checks, audit and platform exports pass, as do the 17 HTTP route/script checks, font/photo delivery and calculated color checks. Dark 430px Home/Activity/Nutrition were observed through Computer Use and the preview was returned to Home. No data was edited. See [latest scope and remaining acceptance](HOME-ACTIVITY-POLISH-2026-11-13.md). Broader responsive/theme/accessibility/native acceptance remains pending.

- Latest follow-up: unified HI/Add/date selection fills to #800000 and visually checked the dark 430px Overview/calendar. Selected date was unchanged. The latest full validation still passes 22 implementation checks plus audit and all platform exports.

- App: `apps/mobile`. Read PRODUCT.md, DESIGN.md, docs/DESIGN-DIRECTION.md, docs/SECURITY-ACCESSIBILITY.md and docs/PIPELINE-STATUS.md before continuing. Existing instructions and later user steering take precedence over this snapshot.
- Latest completed implementation: dashboard reference refinement, Energy Burned/Calories Consumed labels, optional persisted calorie target and progress, aligned header/source-footer structure, title-cased authored labels and reversible scroll-position cascade with Reduce Motion support.
- Evidence: [dashboard implementation and acceptance boundaries](DASHBOARD-CASCADE-2026-11-13.md), [active validation](local-validation.json), [preview checks](preview-validation.json). The last run passed 22 implementation checks, the live dependency audit and web/iOS/Android exports. Recheck timestamps/status before making a current completion claim.
- Previews last verified: development app `http://localhost:8099/`, phone viewer `http://127.0.0.1:8101/`, active built preview at port 8114, historical SDK 58 trial comparison at port 8118. The comparison is not the latest app. `scripts/start-app.ps1 -NoOpen` safely starts/reuses the development app and viewer; inspect ports and ownership before restarting services.
- Available validated runtime: Node `<local-user-home>/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe`; Python `<local-user-home>/AppData/Local/Programs/Python/Python312/python.exe`.
- Outstanding acceptance: controlled desktop and 320px layouts, light/dark/large-text/keyboard checks, both-direction cascade smoothness and Reduce Motion toggling, expanded source-footer alignment, and actual native/device/assistive testing. A limited dark 430px embedded web preview was observed; no full visual or native acceptance was established.
- Keep native signing/content/account-provider gates open. No publishing, release or live account-database persistence was established by these local checks. No development work is currently running in the background on the agent's behalf; preview servers are separate.

On resumption, read the newest user request first, inspect current files/reports, preserve any intervening changes, and continue the outstanding work. A user message such as “continue” can resume from this record when a new run is available.
