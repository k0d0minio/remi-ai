# Findings rem-196

## F1 — blueprint: `ci-status.sh` reported GREEN while `code` failed (2026-12-01)

- At commit 8d23e42, `ci.yml` had two runs: 46553909350 (skipped) and 46553909484 (failure in
  `code`). `ci-status.sh 268 --watch` printed `code ok` and `RESULT: GREEN`.
- The next commit (0b9cb29) showed `code failure` and `RESULT: RED`.
- Likely cause: the script reads the check of the skipped run, not the failed run.
- Owner: the blueprint (`.icm/_system/scripts/ci-status.sh`). Told to Jamie in the stop report.

## F2 — every worktree had a stale `core.hooksPath` (2026-12-01)

- `config.worktree` pointed at `remi-ai/.husky` (removed from the repo). Each commit failed
  with no message. The coordinating session unset it in each worktree on Jamie's word
  (« Yes, fix all »).
