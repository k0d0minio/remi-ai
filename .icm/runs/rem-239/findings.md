# Findings rem-239

## F1. Every worktree had a stale `core.hooksPath` (2026-12-01)

- Each worktree's `config.worktree` pointed `core.hooksPath` at `remi-ai/.husky`, an untracked leftover. Its `pre-commit` runs `pnpm -s lint-staged` and fails with no output. `new-run.sh` then stopped on "the commit of the run failed: ." with an empty reason.
- Fix for this worktree only: `git config --worktree --unset core.hooksPath`, as `.icm/setup/remove-husky.md` step 6 says. Jamie, 2026-12-01: "Yes, clear it".
- Then the coordinating session unset `core.hooksPath` in every remi-ai worktree. Jamie, 2026-12-01: "Yes, fix all".

## F2. The 0048 snapshot stored the default of `remi_stage_records.attempt` as a string (2026-12-01)

- `drizzle-kit generate` added `ALTER COLUMN "attempt" SET DEFAULT 1` to 0049. The database already has that default (0048 creates it). The line is a no-op, so 0049 does not have it. The 0049 snapshot stores the default as a number, so the next migration does not repeat it.

## F3. `ci-status.sh --watch` reported GREEN on a red commit (2026-12-01, blueprint fault)

- `gh pr ready 269` made two `ci.yml` runs on d18504c: one `skipped` (the draft event) and one `failure`. `ci-status.sh 269 --watch` printed `RESULT: GREEN` with `code ok`.
- Two tests of `@remi/services` failed on that commit. The build stop report said CI GREEN, and that was wrong. Jamie ticked Ready to merge after that report.
- `.icm/_system/` belongs to the blueprint: this repo does not change it. The operator reports it to the blueprint.
