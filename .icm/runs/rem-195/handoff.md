# Handoff rem-195

## Next action

Jamie answered Q1 to Q3 in the chat (2026-12-01). Jamie reads the spec and ticks **Spec approved** on the pull request. Then Jamie says `build REM-195`.

## How to test

No page changes. The CI tests show each refusal reason. The checks of the step are in the console diagnostic view when REM-91 runs the flow.

## Blockers

- Spec approved is not ticked.

## Do not touch

- `packages/services/src/server/remi/foods/` (REM-196), and the steps 02 to 06 of the flow `generation` (REM-194, REM-198, REM-199).
