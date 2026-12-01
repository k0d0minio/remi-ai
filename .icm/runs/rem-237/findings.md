# Findings rem-237

## F1. The main clone still runs the removed husky hook
- The main clone has `core.hooksPath` set to `.husky`. The default branch has no `.husky/` folder (`.icm/setup/remove-husky.md`), but the main checkout still has one with `pnpm -s lint-staged`.
- In a worktree with no `node_modules`, `git commit` fails with no message. `new-run.sh` stops with "the commit of the run failed: .".
- Workaround of this run: `core.hooksPath=/dev/null` in the environment of each git command. The clone config is not changed.
- Fix: a person does step 6 of `.icm/setup/remove-husky.md` (`git config --unset core.hooksPath` in the main clone).
- filed: no, a local setup act, not a ticket.
- resolved: 2026-12-01, the coordinator session unset `core.hooksPath` in every worktree on Jamie's "Yes, fix all".

## F2. The gate cannot read a pregnancy exclusion as one term
- The spec says: each pregnancy exclusion is a term that the compatibility gate reads.
- The gate lexicon reads "foie", "foie gras" and "abats" as the family `meat`, with no species. An eviction "foie" therefore excludes all meat.
- "cru", "crue" and "fumé" are filler words of the gate. "lait cru" reads as "lait" (all dairy). "saumon fumé" reads as "saumon". The gate cannot tell raw from cooked.
- A test "the gate reads each term" passes, but the result is wrong. Build stopped: the spec needs `revise`.
- filed: no, a spec gap, in the stop report.
- resolved: 2026-12-01, spec revised on Jamie's "Yes, revise".
