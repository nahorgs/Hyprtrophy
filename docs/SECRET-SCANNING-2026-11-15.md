# Repository secret-scanning checkpoint

Prepared November 15, 2026. This is pipeline configuration evidence, not a completed hosted scan or an independent security review.

## Implemented

- `.github/workflows/validate.yml` now includes a separate `secret-history` job with only the workflow-level `contents: read` permission.
- Checkout is pinned to the existing reviewed `actions/checkout` commit, uses `fetch-depth: 0`, and disables persisted GitHub credentials.
- TruffleHog is pinned to immutable commit `fd43a8805ec64ad285726735dbb09b7555a42b3c`, resolved from the official signed `v3.99.6` release tag on November 15, 2026.
- The job scans the complete checked-out branch history and fails on verified or unknown findings. Raw credentials must never be copied into documentation, logs, chat, or an allowlist.
- The existing local `scripts/check-source-secrets.py` remains a fast, deliberately limited current-source pattern check. It is not treated as equivalent to history scanning.

## Acceptance and response

The next authorized source checkpoint must run this job in the private authoritative repository. Record the exact source commit and completed workflow URL. If the scanner reports a finding, do not expose its raw value: identify the detector, path and commit through the protected job log; revoke or rotate the credential first; remove it from active source and history using an owner-approved recovery plan; then rerun the scan. Rewriting published history or force-pushing is not authorized by this checkpoint.

Artifact scanning and independent security review remain open under D04. A successful history scan does not establish signed-device security, account authorization, storage protection, privacy compliance or release approval.
