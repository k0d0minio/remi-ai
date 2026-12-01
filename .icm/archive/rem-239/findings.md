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
- Update: main got its own `0049_meal_readings` (REM-234). The risk profile migration is now `0050_risk_profile`, generated again on main. It has the two columns only.

## F4. Nothing writes `patient_profiles.special_situation` (2026-12-01)

- The practitioner gives the « situation particulière » with the calorie target. It is stored in `patient_calculations.validation_parameters` of the `energy` row (REM-211). No code writes the column `patient_profiles.special_situation`.
- REM-239 first read that column, so « Grossesse » could not become active. The fix: the risk profile reads the situation of the validated calorie target.
- The protein estimate (`patient-calculations`, `proteinEstimateOf`) still reads the column. A pregnancy or a lactation thus adds no protein to the estimate. That is outside REM-239.
- filed: REM-241

## F5. `main` is red after REM-234 and REM-237 (2026-12-01)

- REM-234 added « tartare » to the lexicon of the gate. The REM-237 test `food-safety.test.ts` lists « tartare » as a pregnancy food that the gate does not know, and fails. Every pull request on `main` fails the job `code`.
- The fix moves « tartare » to `pregnancyExclusions`. It is not part of REM-239. Jamie gave no preference, so the default applies: a separate hotfix.
- filed: REM-242 (duplicate, already in Triage), related to REM-239.
