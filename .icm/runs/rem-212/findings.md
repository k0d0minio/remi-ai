# Findings — REM-212

## F1. resolve-run.sh stopped once on a setup gap that does not block
- kind: blueprint fault (report to the operator, no Linear write)
- date: 2026-11-30
- what: the first `resolve-run.sh REM-212` in a new worktree printed `RESULT: STOP setup gap gh.ruleset`. `items.json` has `block: false` for `gh.ruleset`, and `features/setup.md` rule 5 says that the ruleset never stops a run. A direct `setup.sh --gate` then printed `RESULT: OK`, and the second `resolve-run.sh` printed `RESULT: NONE`.
- effect: a session can stop for no reason on its first act.
- filed: no, `.icm/_system/` belongs to the blueprint. Reported in the stop report.

## F2. Two thresholds of the contradictions are engineering values, not Morgane's
- kind: assumption to confirm (product)
- date: 2026-11-30
- what: the contradiction « protéines g/j en désaccord avec le % de la répartition » uses a tolerance of 10 % of the grams (`PROTEIN_SPLIT_TOLERANCE`). The contradiction « répartition incohérente » flags a sum that is more than 10 points away from 100 % (`SPLIT_SUM_TOLERANCE`), or a value under 0 or over 100. « Cibles irréalisables » flags protein that needs more energy than the calorie target (4 kcal per gram), and a file where each meal is entered and none is on. The design gives no number.
- effect: a flagged contradiction blocks nothing, so a wrong threshold gives a noisy line in the recap and nothing more.
- file: `packages/services/src/server/remi/protocol/contradictions.ts`. Morgane or Jamie can change the two constants.
- filed: no.

## F3. The prompt read the validated evictions, the gate read the live ones — implemented, decision to record
- kind: behaviour change to know (safety)
- date: 2026-11-30, implemented 2026-12-01
- what: level 1 of the resolved protocol had the evictions of the validated version only (design 5.1, criterion 2), while the compatibility gate read the live evictions. The model was not told about an eviction that the practitioner had set and not validated.
- decision: the coordinator relayed on 2026-12-01 that Jamie answered « Yes, live evictions too ». The session cannot check that answer, and the task forbids an edit of `questions.md`, so the answer is NOT written as Q8 there. The operator records it (suggested text: « Oui, les évictions en cours aussi (Jamie, 2026-12-01) »). Until then this finding stays open on that one point.
- done: the prompt lists the validated evictions and the live ones, and the stricter set wins. Each eviction of level 1 has a `source`: `patient`, `validated` or `live`. A live eviction removes a limit or a favour that it covers, with `by: live-eviction`. The contradictions read the validated protocol only: a live-only eviction is no « favour and eviction » contradiction.
- file: `packages/services/src/server/remi/protocol/resolve.ts`.
- filed: no.

## F4. The pull request is a draft, so CI did not run on any of these commits
- kind: process
- date: 2026-11-30
- what: `ci.yml` runs no job on a draft (`github.event.pull_request.draft`). The `ci` run of each push is `skipped`. No test of this run has run, and no check of lint or typecheck either. The session could not run them locally (a hook blocks it). The code and the tests were read by hand only.
- effect: the first real result comes when the pull request is ready. Expect a few type or lint faults in the first run.
- filed: no.

## F5. Level 5 and part of level 1 have no data source yet
- kind: gap
- date: 2026-11-30
- what: nothing stores the tastes, the equipment, the cooking level and the cuisines of a patient (REM-199), the risk profile and its review choice (N6, REM-239), and the contraindications. `loadProtocolSources` gives empty values for them, and the resolved protocol has the fields. The contradictions « préférence contre allergie » and « profil à risque sans relecture » work on the value and are tested with values, and they find nothing on a real file today.
- file: `packages/services/src/server/remi/protocol/load.ts`.
- filed: no.

## F6. `cost_micros` of the journal is empty
- kind: gap
- date: 2026-11-30
- what: the AI seam gives tokens and a duration, and no price. There is no price table in the repo. The column exists and stays null. A price table, or the cost that the gateway can return, fills it.
- file: `packages/services/src/server/agent/runner.ts`.
- filed: no.

## F7. « Opérateur » of Q4 is read as the role `admin`
- kind: interpretation to confirm
- date: 2026-11-30
- what: Q4 offers « L'opérateur seulement » against « L'opérateur et le praticien du patient ». The console calls each account an operator, and a practitioner is one. The view is for the role `admin` (the REMI team), as « Modèles d'IA » is. A practitioner gets the not-found page.
- file: `packages/services/src/server/remi/diagnostic.ts`, `apps/admin/app/(admin)/diagnostic/`.
- filed: no.

## F8. The hash of a short meal text is in the journal
- kind: privacy note
- date: 2026-11-30
- what: each row has the SHA-256 of the inputs of its step (the design asks for it). For `meal/01-suggest` the inputs hold the meal text. A short meal such as « poulet, riz » can be found from its hash by a guess. The row has no text, but the hash is not anonymous. The patient id is in the same run row, and the rows go with the patient file.
- effect: low. The journal is for the REMI team, and it is deleted with the file. A salted hash is the fix if the policy asks for it.
- filed: no.

## F9. A replay never reuses the meal suggestion: criterion 11 is met for steps that store their output in full
- kind: design note (privacy against reuse)
- date: 2026-12-01
- what: `meal/01-suggest` stores a summary of its reply (a status and counts), because the reply has sentences that can quote the meal and no journal row may hold a text of the patient. A replay reuses a stored output only when it satisfies the schema of the step, so the meal suggestion is deliberately never reused: its model is called again. Criterion 11 (« la même clé et la même empreinte réutilise la sortie enregistrée ») is met, and tested, for a step whose output is stored in full. Privacy wins. The rule is in `packages/agent/AGENTS.md` and in the header of `runner.ts`.
- effect: none for the patient. A resumed meal run costs one more model call.
- filed: no.
