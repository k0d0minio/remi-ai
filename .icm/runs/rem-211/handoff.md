# Handoff rem-211

## Next action

Jamie répond à Q1, Q2 et Q3 sur le HUD ou dans la pull request #267, puis coche « Spec approved ». Ensuite, Jamie dit `build REM-211`. La session de build lance `questions.sh REM-211` et reporte les réponses dans `spec.md`.

## How to test

Ouvrir un dossier patient, rubrique « Calculs », puis « Modifier l'objectif calorique ». Taper 1 700 quand les besoins estimés sont de 1 778 kcal/jour. L'encadré doit afficher « −78 kcal/jour (−4,4 %) » et « Déficit calorique ».

## Blockers

- Q1 à Q3 attendent la réponse de Jamie (pull request #267).
- Le seuil de Q1 doit être confirmé par Morgane.

## Do not touch

- Le formulaire des protéines garde son bouton « Annuler ».
- Le marquage « estimation à revalider » (REM-79).
