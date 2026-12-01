# Handoff rem-243

## Next action

Jamie confirme les six fiches d'épices sur l'UAT après le merge, teste, puis coche **Ready to merge** et dit `release REM-243`.

## How to test

Sur la preview, ouvrir « Canevas » : chaque épice d'un profil montre son code CIQUAL. Après le merge, sur la page « Aliments » de l'UAT, faire proposer puis confirmer « cuisinable » les six aliments ci-dessous. Ensuite, en patient, cliquer « Propose-moi une recette » dans Recettes : la recette garde ses épices « selon le goût ».

## Acceptance criteria

- Met by green CI (c87a103): codes in CIQUAL, no line without a code, the check accepts and refuses, the profile filter.
- Met (agent): the codes are in the PR comment https://github.com/k0d0minio/remi-ai/pull/277#issuecomment-7319188495.
- Waits for the operator: a recipe with its spices on UAT, after the six records are confirmed.

## Spice foods to confirm (Ciqual 2025)

| Code | CIQUAL name | Word in the profiles |
|---|---|---|
| 11005 | Curry, poudre | curry |
| 11015 | Poivre noir, poudre | poivre |
| 11042 | Cumin, graine | cumin |
| 11048 | Noix de muscade | noix de muscade |
| 11049 | Paprika, poudre | paprika |
| 11089 | Curcuma, poudre | curcuma |

## Decisions

- Jamie, 2026-12-01, dans le chat : Q1 à Q6 prennent l'option par défaut. Q1 permet à la build de télécharger l'export public CIQUAL 2025 (ANSES).
- Jamie, 2026-12-01, dans le chat : une build locale de `@remi/services` (tsup), une fois, pour lancer `ciqual:fixture`.

## Notes

- Q2 : « garam masala doux » devient « curry » (Curry, poudre). « paprika fumé doux » et « paprika doux » deviennent « paprika » (Paprika, poudre). « doux » n'est pas un mot du lexique de la barrière de compatibilité, et la barrière refuse un mot qu'elle ne connaît pas. Un test vérifie que chaque mot d'épice est dans le lexique.
- L'extrait CIQUAL a 117 aliments (111 + les 6 épices). Les 111 aliments sont identiques. Les sommes de contrôle changent : le fichier de data.gouv a d'autres octets (même valeurs, autre échappement XML).
- Le changement des profils change l'empreinte des canevas qui les nomment. En production, la praticienne vérifie ces canevas à nouveau. L'UAT accepte un canevas non vérifié.

## Blockers

- none

## Do not touch

- Le contrôle de REM-195 (`check.ts`, contrôle `ingredients-allowed`) : il refuse toujours une ligne sans code.
