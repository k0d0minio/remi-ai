# Handoff rem-237

## Next action

Jamie answers Q1 to Q6 in the pull request (HUD card). Jamie then says `new REM-237`. The session runs `questions.sh REM-237`, puts the answers in `spec.md` and refreshes the body. Jamie ticks Spec approved, then says `build REM-237`.

## How to test

Nothing to test in define. After build: open the CI run and read the tests of `food-safety.test.ts`. Open the technical page of the docs preview and see each constant with its source and date.

## Blockers

- Q1 to Q6 wait for answers.
- The pregnancy and risk checks read the risk profile of REM-239 (`riskProfile.flags`). Build reads the flag names from REM-239 when it merges.

## Do not touch

- The compatibility gate (`ai/compatibility.ts`, REM-57).
- The risk-profile entry (REM-239).
