# Handoff rem-195

## Next action

Jamie answers Q1 to Q3 on the HUD card or in the pull request body, and reads the spec. Jamie ticks **Spec approved** on the pull request. Then Jamie says `build REM-195`.

## How to test

No page changes. The CI tests show each refusal reason. The checks of the step are in the console diagnostic view when REM-91 runs the flow.

## Blockers

- Q1 to Q3 wait for answers.
- Spec approved is not ticked.

## Do not touch

- `packages/services/src/server/remi/foods/` (REM-196), and the steps 02 to 06 of the flow `generation` (REM-194, REM-198, REM-199).
