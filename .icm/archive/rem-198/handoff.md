# Handoff rem-198

## Next action

The operator tests the preview of https://github.com/k0d0minio/remi-ai/pull/276, ticks Ready to merge, and says `release REM-198`.

## How to test

On the preview, sign in as a fictitious patient and open the tab « Recettes ». Tap « Propose-moi une recette ».
Until REM-243 is done, you see « Désolé pour ce désagrément. Réessaie dans un petit moment. »: the check refuses each recipe whose steps name the spices of the profile.
In the console, the diagnostic view of REMI shows the runs of the flow `generation` with the reason of each refusal.

## Acceptance criteria

- Met (CI): the schema of the choice accepts only a code of the options of each slot (`02-choisir/step.test.ts`), and the code checks it again (`choice.test.ts`).
- Met (CI): the ingredient names come from the food records. The writing changes only the text of the steps (`plan.test.ts`, `generate.test.ts`).
- Met (CI, REM-195): the check refuses a title or a step that names a food outside the list (`text-names-listed-foods`).
- Met (CI): after two refusals or a provider failure, the result is a failure, the page shows the message of excuse, and the log keeps the reason as codes (`generate.test.ts`).
- Met (CI), with a difference: each model call is one log line `ai.generation` and one row of `remi_stage_records`. The table `ai_generations` does not exist (finding F3).
- Met (CI): the prompt of the writing asks for « tu » and gives the level (`04-rediger/step.test.ts`).
- Met (CI): no prompt holds the id of the patient (`generate.test.ts`).
- For the operator: the button and the message on the preview. A real recipe waits for REM-243 (finding F1).
- Met (agent, by reading the code): each new text that a user reads is French.

## Decisions

- Q1 to Q4: Jamie, chat, 2026-12-01, each default.
- Spices: Jamie, chat, 2026-12-01: each spice of a profile must become a CIQUAL record. Filed as REM-243. REM-198 does not change the check.
- Day check: Jamie, chat, 2026-12-01: one recipe is judged on its own checks. The day is judged by REM-91.
- Q3: the table of the meal shares (REM-197) is on `main`, so the targets come from it. With no validated value: the middle of the ranges.

## Shared changes (said in the pull request)

- `generation/02-controle` (REM-195) is now `generation/05-controle`. Its contract said that its number changes.
- Migration `0052_patient_recipe_from_skeleton`: `patient_recipes.template_id` is optional. The service refuses a row with neither a verified template nor a skeleton.

## Blockers

- The Ready to merge box waits for the operator's tick.
- A recipe reaches a patient only after REM-243.

## Do not touch

- none
