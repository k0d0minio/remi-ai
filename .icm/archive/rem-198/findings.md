# Findings rem-198

## F1. The spices of a flavour profile have no CIQUAL code, so the check refuses each recipe

- kind: follow-up
- found: build, 2026-12-01
- what: The assembler (REM-194) writes each spice of the profile (« paprika doux », « poivre ») as an ingredient with no CIQUAL code. The check (REM-195, `ingredients-allowed`) refuses each ingredient with no code (`no-food-code`). Thus each recipe whose steps name « les épices du profil » is refused twice, and the patient reads the message of excuse.
- decision: Jamie, chat, 2026-12-01: « Spices need CIQUAL records ». Each spice of a profile becomes a confirmed CIQUAL food « cuisinable », and the assembler writes its code. REM-198 does not change the check and does not drop the spices.
- effect on REM-198: the end-to-end test on UAT gives a recipe only after this follow-up.
- issue text (fr):
  - title: Les épices des profils de saveur sont des aliments CIQUAL confirmés
  - Problème: L'assembleur écrit chaque épice du profil sans code CIQUAL. Le contrôle refuse tout ingrédient sans code. Chaque recette qui nomme les épices du profil est donc refusée, et le patient lit le message d'excuse.
  - Changements proposés: Chaque épice d'un profil de saveur pointe vers un aliment CIQUAL. Une personne confirme sa fiche « cuisinable » sur la page « Aliments ». L'assembleur écrit le code de l'épice. Un profil dont une épice n'est pas permise au patient n'est pas proposé au modèle.
  - Critères d'acceptation: Chaque épice des profils a un code CIQUAL, et un test le prouve. Une recette assemblée n'a aucune ligne sans code. Le contrôle accepte une recette dont les épices sont confirmées et permises.
  - Résultat: Les recettes de REMI passent le contrôle avec leurs épices, et chaque épice passe par le contrôle de compatibilité.
- filed: REM-243 (Triage, related to REM-198)

## F2. A single recipe is judged on its own checks, not on the day

- kind: decision
- found: build, 2026-12-01
- what: `05-controle` judges the energy and the protein of the whole day. One recipe of one meal never reaches the day's targets.
- decision: Jamie, chat, 2026-12-01: « Recipe verdict only ». The verdict of the recipe decides. The journal keeps the day result. REM-91 judges the day.

## F3. `ai_generations` is not a table

- kind: difference from the spec
- what: AC 5 names `ai_generations`. No such table exists: `ai/index.ts` says that the log line `ai.generation` stands for it until the table exists. Each model call of REM-198 is one `ai.generation` line and one row of `remi_stage_records` (the journal). A test proves both.

## F4. `template_id` of `patient_recipes` becomes optional

- kind: shared schema change
- what: A recipe from a skeleton has no verified template. Migration `0052_patient_recipe_from_skeleton` drops NOT NULL on `template_id`. The service still refuses a row with neither a verified template nor a skeleton.

## F5. The protocol has no cooking preferences yet

- kind: follow-up note
- what: `loadProtocolSources` still gives `noPreferences` (REM-199 did not wire them). REM-198 reads `getPatientCookingProfileForGeneration` and puts the level and the equipment in the protocol that the check reads. The resolved protocol of the other flows still has no cooking level.
