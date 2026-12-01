# Handoff rem-234

## Next action

Jamie teste la pull request #270 sur la préview, puis coche « Ready to merge » et dit `release REM-234`.

## How to test

Sur l'accueil du patient, écris « 2 croque monsieur, chicons, zwanzeke » et appuie sur « Améliorer mon repas ». REMI montre « J'ai compris : croque monsieur (2), endive, « zwanzeke » : inconnu ». Corrige un aliment, appuie sur « C'est bien ça » : pour un patient allergique, la suggestion dit que « zwanzeke » n'a pas pu être vérifié, et le mot est dans « Mots inconnus » de la console.

## Critères d'acceptation

| Critère | Vérifié par | État |
| --- | --- | --- |
| Chaque aliment extrait est lié à un aliment de la base, ou marqué inconnu | CI (`link.test.ts`, `verify.test.ts`, `read.test.ts`) | vert |
| Le patient voit « J'ai compris : … » et peut corriger avant la suggestion | opérateur | à tester |
| Un terme inconnu n'est jamais sûr pour la porte | CI (`suggest.test.ts`, `review.test.ts`) | vert |
| Aucune image n'atteint un modèle | CI (`01-extraire/step.test.ts`, `read.test.ts`) | vert |
| Fautes de frappe, marques et plats composés | CI (`link.test.ts`) | vert |
| Cinq dossiers d'étape avec contrat, acceptés par le test de l'arbre | CI (`tree.test.ts`, `code-steps.test.ts`) | vert |
| Un identifiant hors des candidats est refusé par `verifier` | CI (`verify.test.ts`) | vert |
| Un plat porte les allergènes de toutes ses variantes | CI (`link.test.ts`) | vert |
| Un patient allergique voit qu'un mot inconnu n'a pas pu être vérifié | opérateur | à tester |
| L'opérateur voit le mot inconnu, sa date et son compte, sans le patient | opérateur | à tester |
| Aucune calorie ni gramme calculé montré au patient | agent | voir les images de `review-shots` |
| Texte en français, charte graphique | agent | voir les images de `review-shots` |

## Blockers

- La coche « Ready to merge » de Jamie.

## Do not touch

- `packages/services/src/server/meals/suggest.ts` au-delà de la lecture du repas confirmé : REM-213 le change ensuite.
