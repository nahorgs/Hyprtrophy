# GitHub connection and upload

Verified November 11, 2026: https://github.com/nahorgs/HypertrophyIQ is private, default branch main. The first reviewed upload contains 99 files at source commit a292c15566da33331d49f343695536d060b82e94. Remote main matched the local commit, and the GitHub tree contained all 99 files. CI started at https://github.com/nahorgs/HypertrophyIQ/actions/runs/43139325725; no successful CI or release approval is implied.

The uploaded Git checkout is github-upload/HypertrophyIQ-ready. The original development app and its saved data remain separate and unchanged. Future updates must be reviewed and copied into this checkout before a normal commit/push; do not force-push newly initialized review folders over its history. Do not run git add over the entire parent workspace.

Connection uses the official GitHub CLI, downloaded from cli/cli and verified against its release asset SHA-256. The account holder completed GitHub's device authorization as nahorgs. Authentication is stored in the Windows keyring, not a project file. This checkout uses a repository-local Git credential helper; no global safe.directory trust was added. The portable tool is outside the uploaded source tree.

Excluded from upload: credentials and environment files, installed dependencies, builds/caches, signing material, databases, personal workout/profile exports, raw prompt history, agent/plugin configuration, screenshots and original Office/ZIP containers. Complete planning Markdown, source, tests, font licenses, dependency lockfile and known security findings are retained. Workstation home paths are redacted in the upload copy. All 98 manifest entries matched committed Git blobs before push; the manifest excludes its own digest.

Known dependency advisories remain release blockers. Uploading private development source does not approve deployment, native behavior, scientific content or security. Subsequent documentation-only commits may update this record and its file manifest without changing the initial source-commit evidence above.

Apple enrollment is unrelated to this GitHub connection. See FREE-DEVELOPMENT.md for the no-payment development/testing path and CONTENT-REVIEW-PACKET.md for starter-content review.
