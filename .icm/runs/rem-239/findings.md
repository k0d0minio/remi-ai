# Findings rem-239

## F1. Every worktree had a stale `core.hooksPath` (2026-12-01)

- Each worktree's `config.worktree` pointed `core.hooksPath` at `remi-ai/.husky`, an untracked leftover. Its `pre-commit` runs `pnpm -s lint-staged` and fails with no output. `new-run.sh` then stopped on "the commit of the run failed: ." with an empty reason.
- Fix for this worktree only: `git config --worktree --unset core.hooksPath`, as `.icm/setup/remove-husky.md` step 6 says. Jamie, 2026-12-01: "Yes, clear it".
- Then the coordinating session unset `core.hooksPath` in every remi-ai worktree. Jamie, 2026-12-01: "Yes, fix all".
