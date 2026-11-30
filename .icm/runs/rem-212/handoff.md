# Handoff rem-212

## Next action

1. The operator answers Q1 to Q7 on the HUD or in the pull request.
2. The operator reads the spec, the design (`.icm/docs/design/moteur-nutritionnel.md`) and the research (`.icm/docs/research/flux-alimentaire-patient.md`), then ticks Spec approved.
3. The operator says `new REM-212`. The session runs `questions.sh REM-212`, puts the answers in `spec.md`, and runs `new-run.sh REM-212 --refresh-body`.
4. Then `build REM-212`.

The ticket restructure of section 11 of the design is a proposal. Make no change in Linear before the operator's yes.

## How to test

Not yet: this run is at Define. After Build: on the UAT preview, plan a meal as a test patient, then open the diagnostic view in the console and see the run, the resolved protocol and each check.

## Blockers

- Q1 to Q7 wait for the operator.
- Spec approved is not ticked.

## Do not touch

- The areas of the runs of REM-118, REM-216, REM-217 and REM-219 (other worktrees).
- `.icm/_system/` (blueprint). Finding F1 is for the operator.
