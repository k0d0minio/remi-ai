# Findings — REM-234

## F1. A stale husky hook blocks each commit in this worktree
- where: `.git/worktrees/hopeful-kapitsa-e33b0c/config.worktree` sets `core.hooksPath` to `<repo>/.husky`.
- what: `.husky/pre-commit` of the main checkout runs `pnpm -s lint-staged`. The repo has no `lint-staged` and no husky (`.icm/setup/remove-husky.md`). The hook fails with no message, and `new-run.sh` stops on its first commit.
- fix: step 6 of `.icm/setup/remove-husky.md` (`git config --unset core.hooksPath` in each clone and worktree), and remove `.husky/` of the main checkout.
- resolved: Jamie, 2026-12-01: "Yes, unset it". `git config --worktree --unset core.hooksPath` in this worktree only. The other worktrees keep the fault.
