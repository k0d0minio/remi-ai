# Findings — REM-212

## F1. resolve-run.sh stopped once on a setup gap that does not block
- kind: blueprint fault (report to the operator, no Linear write)
- date: 2026-11-30
- what: the first `resolve-run.sh REM-212` in a new worktree printed `RESULT: STOP setup gap gh.ruleset`. `items.json` has `block: false` for `gh.ruleset`, and `features/setup.md` rule 5 says that the ruleset never stops a run. A direct `setup.sh --gate` then printed `RESULT: OK`, and the second `resolve-run.sh` printed `RESULT: NONE`.
- effect: a session can stop for no reason on its first act.
- filed: no, `.icm/_system/` belongs to the blueprint. Reported in the stop report.
