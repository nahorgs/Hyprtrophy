# GitHub automation setup

## Free automation first

The user's current choice is to use free capacity and avoid unnecessary plan
tokens. Standard GitHub-hosted runners for this public repository run ordinary
CI without AI inference or Codex/ChatGPT plan usage. Artifact/cache storage has
separate limits; this change retains only a small JSON report for seven days.
No paid runner, AI key, plan upgrade or spending setting is enabled here.

The AI workflows below are dormant options, not the current active path. Do
not enable them until a real included entitlement and its limits are verified
with the account holder, or a separate budget is explicitly approved. There
is no verified free hosted AI-agent allowance in this session. Ordinary CI
can check code automatically; it does not independently invent or repair
features. Use an existing interactive agent only for work that needs it.

## Current state — November 30, 2026

This is a proposed infrastructure change, not an activated agent or deployment.
Live inspection found the public personal repository `nahorgs/Hyprtrophy`, with
Actions enabled, no Actions secrets/variables, no protected `main` branch and
no configured deployment environments. The old HypertrophyIQ URL redirects.
No visibility, billing, branch protection, secret or account setting was changed.

The default branch is the older `52a066249a39d136c679eea4d5bc75afcc9253ee`.
The local app and development branches differ. PR #3 is a separate local-source
snapshot, not approved source reconciliation. Its hosted checks at `86c0b70`
passed secret-history/account-policy and failed TypeScript in local-checks;
platform exports passed. Do not merge it just to enable automation.

## What this change prepares

- `agent-review.md` and its compiled lock file: advisory review on updates to
  non-draft, same-repository PRs from authorized collaborators. No execution of
  PR code; at most one comment per run. No approve/merge/deploy output.
- `agent-feature.md` and its compiled lock file: a maintainer manually dispatches
  an existing open issue with `agent-ready` and acceptance criteria. The agent
  proposes one draft PR against main. No automatic issue assignment or repair
  recursion. Two test/implementation attempts is an instruction, not a hard
  retry counter; time/credit limits are machine-enforced by the runtime.
- The feature issue form captures scope and acceptance criteria.
- Existing CI retains failed validation reports as artifacts and prints the
  failed check output. Agents and humans can see why a check failed.
- `deploy-preview.yml` is an explicit blocker with no secrets or build command.
  It cannot sign, publish, submit or deploy even if manually dispatched.

Both agent workflows are off unless their corresponding repository variable
equals `true`: `AGENT_REVIEW_ENABLED` and `AGENT_FEATURE_ENABLED`. Missing variables
leave them off. Do not set them during review or until account/budget setup and
the exact infrastructure revision are approved.

## Required before activation

1. Review this exact infrastructure PR. Choose and reconcile the authoritative
   application source separately; preserve newer hosted/local features and
   history. The agent workflows only exist on the default branch after an
   explicitly approved merge. This PR does not move the canonical local app.
2. Configure a `main` branch ruleset: require PRs, passing `local-checks`, stale
   approval dismissal, and block force pushes/deletion. Require the additional
   security/database checks when their workflows reach the default branch.
   Configure human review appropriate to the available reviewers; a sole author
   cannot approve their own PR. Agent comments are not approval. Any automation
   bypass account must not be able to bypass human approval/release policy.
3. Only if AI is wanted later, confirm a Copilot entitlement and its included
   allowance or an explicitly approved usage budget. This proposal
   uses Copilot for this personal repository, which requires the Actions secret
   `COPILOT_GITHUB_TOKEN` with Copilot Requests read permission. Add it in GitHub
   Settings, not chat, source or an environment file. No credential is bundled.
   Switching engines requires recompilation and a new reviewed revision.
4. Proposed caps are 100 AI credits per run and 300 per workflow per 24 hours,
   plus 10/20-minute timeouts. These caps are not spending authorization, an
   account-wide budget or a guarantee of exact provider charges. Two workflows
   have separate daily caps. Set provider/Actions billing limits and approve
   spending before enabling either variable.
5. After approval, create the `agent-ready` issue label and allow Actions to
   create pull requests in repository workflow permissions if not already
   allowed. Enable the reviewer first, smoke-test one trusted PR, then enable
   feature proposals and dispatch one small non-sensitive issue from main.
   Verify disabled variables skip inference, authorized review produces a
   SHA-specific comment, forks/untrusted actors cannot trigger agent runs,
   and feature output is draft-only. These hosted checks remain pending.

Agent-created PRs using the built-in token may not trigger ordinary push/PR
Actions automatically. Until separately configured with a narrowly scoped GitHub
App or an approved trigger mechanism, a maintainer must manually dispatch MVP
validation on that exact generated branch. Never merge an agent PR with missing
CI or interpret an absent check as passing. This is a known activation gate,
not an end-to-end autonomous deployment claim.

## Required for preview deployment

Select the approved source revision and EAS project; verify its real Expo/Apple
account, app identifier, signing credentials and registered test device. Confirm
preview account flags remain disabled and exclude credentials/personal data from
the upload. Prepare a separately reviewed build workflow with pinned tooling,
an exact approved revision, required CI, a protected `preview` environment and
an environment-scoped `EXPO_TOKEN`. Do not grant these credentials to agents.
Only then replace the deployment blocker. Internal iPhone preview and TestFlight
submission are separate authorizations; public release remains disabled.

GitHub-hosted Linux checks and exports do not prove installed-iPhone restart,
offline logging, upgrade preservation, VoiceOver, large text or native security.
Retain the physical-device and release gates in the existing project records.

## Maintenance and recovery

Compile Markdown with official `github/gh-aw` v1.2.2; commit source and lock files
together. The downloaded Windows compiler was checked against the official
release checksums; tool downloads remain outside uploaded source. Run
   `gh aw compile --strict --action-mode action --action-tag 53d0749e19424a918acd82b4d140264ce48f2f14`
   after editing either workflow. Inspect generated
permissions, conditions, action pins and safe outputs before review.

Stop agents by setting both enable variables to `false`, cancel active runs and
revoke the dedicated agent token if needed. Reverting this infrastructure PR
does not require changing an app database or clearing user records. Keep failed
CI artifacts and draft proposals for diagnosis. This workflow has no automatic
merge, release or background-resumption authority.

References: [GitHub setup](https://docs.github.com/en/actions/tutorials/develop-agentic-workflows-in-github-actions),
[safe outputs](https://github.github.com/gh-aw/reference/safe-outputs/),
[cost controls](https://github.github.com/gh-aw/reference/frontmatter/#ai-credits-guardrail-max-ai-credits),
[free standard runners and storage limits](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
