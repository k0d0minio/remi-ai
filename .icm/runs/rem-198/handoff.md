# Handoff rem-198

## Next action

The operator answers Q1 to Q4 on the HUD and ticks Spec approved. Then the operator says `build REM-198`.
Build starts only when REM-194 (the assembler) and REM-195 (the check function) are on `main`.

## How to test

On UAT, sign in as a fictitious patient. Open the tab « Recettes » and ask for a recipe.
You see a recipe with a French title and steps that say « tu », or the message « Désolé pour ce désagrément. Réessaie dans un petit moment. »

## Blockers

- Answers to Q1 to Q4.
- REM-194 and REM-195 are not on `main`. Build calls their functions.

## Do not touch

- The step folders `04-assembler` (REM-194) and `06-controler` (REM-195) of `packages/agent/flows/generation/`. The proposal of the numbers is in the notes of the session group.
