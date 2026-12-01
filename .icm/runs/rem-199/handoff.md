# Handoff rem-199

## Next action

The operator tests the change on the preview of https://github.com/k0d0minio/remi-ai/pull/273. Then the operator ticks Ready to merge and says `release REM-199`.

## How to test

Sign in as a patient, open Profil, then « Mes réglages en cuisine ». Answer « Oui » to the three questions, tick four and micro-ondes and « Méditerranéenne », save and reload: the page keeps them and shows « Je cuisine avec plaisir ». Open the same patient's file as the practitioner: the part « En cuisine » shows the level, the equipment and the cuisine.

## Acceptance criteria

- Met (CI): the reader gives level 1, the basic equipment (plaques seules) and no cuisine with no answer.
- Met (CI): the count of « Oui » gives the level, for 0, 1, 2 and 3.
- Met (CI): the reader gives the ticked equipment, and the basic equipment when none is ticked.
- Met (CI): the context block has « Niveau en cuisine », « Équipement » and « Cuisines préférées ».
- Met (agent, by reading the code): all text of the page and of the file part is French. Not checked on the preview.
- For the operator: the patient page saves and reloads; the file shows « En cuisine ».

## Decisions

- Q1 to Q4: Jamie, chat, 2026-12-01, each default. Q3 then changed to « Plaques seules » (Jamie, chat, 2026-12-01), the default of the REM-195 check.
- `getPatientCookingProfileForGeneration` is in the service module and not in the server barrel. Recipe generation (REM-198, REM-91) imports it in the services package, or calls `resolveCookingProfile`.

## Blockers

- The Ready to merge box waits for the operator's tick.

## Do not touch

- The migration is `0051_cooking_profile`. Other wave-1 runs (REM-194, REM-195, REM-198) can add a migration too. At the merge, the later run deletes its migration and its journal entry and runs `pnpm db:generate` again (CONVENTIONS.md, "Regenerate a migration, never renumber it").
