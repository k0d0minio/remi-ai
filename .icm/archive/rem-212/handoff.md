# Handoff rem-212

## Next action

1. The operator tests the change on the UAT preview of PR #264 (section How to test).
2. The operator ticks Ready to merge on GitHub or on the HUD card.
3. The operator says `release REM-212`.

## How to test

Give a test patient a favoured "fromage" and a total eviction of "produits laitiers", validate, and open the activation recap: it shows the block. Then, as a patient with a validated protocol, ask for a meal suggestion: the screen and its two buttons are as before. Open Diagnostic in the admin console: the run shows the resolved protocol and each check.

## Acceptance criteria

- Met by CI (green run): 1, 2 (amended by Q8: live evictions also in the prompt), 3, 4, 5, 6, 7, 9, 10, 11 (for steps with a stored output; the meal suggestion is never reused, F9), 12, 14.
- Operator, on the UAT preview: 8, 13, 15. Not checked by the session.

## Decisions during build

- Q8 (Jamie, 2026-12-01): the prompt lists validated and live evictions. Contradictions read the validated protocol only.
- Review fixes: a narrow eviction no longer removes a broad limit (S1). Journal writes happen after the answer (C1). Two checks that could not fail now can (C4).

## Open points for the operator

- F2: three contradiction thresholds are the session's choice (protein vs split 10 %, split sum ±10 points, infeasible targets). Morgane confirms or changes them.
- F5: level 5 (tastes, equipment) and the risk profile have no data source yet (REM-199, REM-239).
- F7: "opérateur" is read as the role `admin`.
- F8: the input hash of a short meal text can be guessed. A salted hash is the fix if the policy asks.
- A broad favour stays when only a narrow eviction is in its family. The prompt shows the eviction and the gate protects.

## Do not touch

- The areas of the runs of REM-118, REM-216, REM-217 and REM-219.
- `.icm/_system/`. Finding F1 is for the operator.
