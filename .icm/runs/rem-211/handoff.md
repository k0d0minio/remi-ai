# Handoff rem-211

## Next action

Jamie teste sur la preview admin, coche « Ready to merge » sur la pull request #267, puis dit `release REM-211`.

## How to test

Ouvrir un dossier patient, rubrique « Calculs », puis « Modifier l'objectif calorique ». Taper 1 700 quand les besoins estimés sont de 1 778 kcal/jour : l'encadré affiche « −78 kcal/jour (−4,4 %) » et « Déficit calorique ». Cliquer « Valider » : le formulaire se ferme, et « Objectif calorique validé : 1 700 kcal/jour » et la confirmation s'affichent.

## Criteria

- AC 3, 4, 5, 6, 9 (verify: CI) : couverts par `energy.test.ts` et `protocol-versions/index.test.ts`. Job `code` vert.
- AC 1, 2, 7, 8 (verify: operator) : à vérifier sur la preview.
- AC 6 : le formulaire affiche l'erreur sous le champ. Le service refuse la valeur à « Valider ». Le bouton reste actif.

## Blockers

- Le seuil de 20 % (Q1) doit être confirmé par Morgane. C'est la constante `LARGE_DEFICIT_PCT`.

## Do not touch

- Le formulaire des protéines garde son bouton « Annuler ».
- Le marquage « estimation à revalider » (REM-79).
