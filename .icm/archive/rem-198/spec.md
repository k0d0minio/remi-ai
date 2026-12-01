# Spec: Le modèle choisit parmi les aliments permis et rédige le titre et les étapes

- ticket: REM-198
- requests: none
- touches: packages/agent/flows/generation/, packages/agent/src/index.ts, packages/agent/REMI.md, packages/services/src/server/remi/recipes/, packages/services/src/server/agent/code-steps.ts, packages/services/src/server/index.ts, packages/services/src/shared/user-message.ts, apps/web/app/[locale]/(patient)/recettes/, apps/web/components/patient-recipes/, apps/web/lib/content/
- complexity: complex

## Problem

Le code sait assembler une recette correcte, mais simple et toujours pareille (REM-194). Le
modèle apporte le choix des associations et une rédaction naturelle. Aujourd'hui, rien n'appelle
le modèle pour faire une recette : seule l'étape `generation/01-aliments-permis` existe.

## Proposed change

Deux étapes modèle du cerveau de REMI, chacune suivie de son étape de contrôle en code :

1. **Le choix.** Pour un canevas, le modèle choisit un aliment pour chaque emplacement et un
   profil de saveur. Le schéma de sa réponse n'accepte que les identifiants de la liste permise
   du patient pour ce jour (REM-196), et les profils du canevas. Il n'a aucun champ libre pour un
   aliment.
2. **L'assemblage** (REM-194). Le code fait la recette : quantités en grammes, ingrédients et
   leurs noms tirés de la fiche de l'aliment, étapes du niveau du patient.
3. **La rédaction.** Le modèle écrit le titre et le texte des étapes en français. Il tutoie le
   patient et suit le niveau demandé. Il ne touche ni aux ingrédients, ni aux quantités, ni aux
   temps, ni aux températures.
4. **Le contrôle** (REM-195). La fonction de contrôle lit la recette finie. Une recette refusée
   est régénérée une fois (Q4). Après un second refus, ou si le fournisseur ne répond pas, le
   patient lit « Désolé pour ce désagrément. Réessaie dans un petit moment. » Aucune recette de
   secours n'est montrée. Le journal garde la raison, sous forme de code.

Le code choisit le canevas, avec la règle de REM-193 (Q2). Les deux étapes modèle utilisent le
rôle `fast`. La demande au modèle est pseudonyme : ni nom, ni adresse e-mail, ni identifiant de
base.

En attendant le plan de sept jours (REM-91), le patient demande une recette dans son onglet
« Recettes » (Q1). La recette acceptée s'ajoute à ses recettes.

Ce ticket dépend de REM-194 (l'assembleur) et de REM-195 (la fonction de contrôle). La
construction commence quand les deux sont sur `main`.

## Acceptance criteria

- [ ] La sortie du choix ne peut contenir qu'un identifiant de la liste permise : le schéma le garantit. Un test donne une réponse avec un autre identifiant et la voit refusée. (verify: CI)
- [ ] Le nom d'un ingrédient vient toujours de la fiche de l'aliment, jamais du texte du modèle. Un test donne une rédaction qui renomme un ingrédient : la recette garde le nom de la fiche. (verify: CI)
- [ ] Une recette dont le titre ou une étape nomme un aliment hors liste est refusée par le contrôle. (verify: CI)
- [ ] Après deux refus ou une panne du fournisseur, le patient lit « Désolé pour ce désagrément. Réessaie dans un petit moment. », et le journal garde la raison sous forme de code. (verify: CI)
- [ ] Chaque appel au modèle est une ligne dans `ai_generations`. (verify: CI)
- [ ] Les étapes s'adressent au patient avec « tu » et suivent le niveau demandé : la demande au modèle donne le niveau, et un test lit le tutoiement dans le texte de la demande. (verify: CI)
- [ ] La demande au modèle ne contient ni nom, ni adresse e-mail, ni identifiant de base : un test le prouve. (verify: CI)
- [ ] Sur l'environnement de test, un patient fictif demande une recette dans son onglet « Recettes ». Il lit une recette au titre et aux étapes en français, ou le message d'excuse. (verify: operator)
- [ ] Tout texte nouveau que lit un utilisateur est en français. (verify: agent)

## Out of scope

- Le plan de sept jours et le lot quotidien (REM-91).
- La note de qualité par un second appel (le juge).
- L'assembleur (REM-194) et la fonction de contrôle (REM-195) : ce ticket les appelle.
- La part de chaque repas dans la journée (REM-197) : Q3 donne la valeur d'attente.
- Le niveau, l'équipement et les goûts dans les réglages du patient (REM-199). Sans réponse : niveau 1 et équipement de base.
- Une recette de secours sans modèle.
- Le choix du rôle par étape : les deux étapes restent sur `fast`.

## Open questions

- Q1 à Q4 ont leur réponse (Jamie, 2026-12-01, dans le chat), chacune le défaut : Q1 un bouton dans l'onglet « Recettes » du patient, pour le prochain repas pris du jour ; Q2 le code choisit le canevas que le patient a eu le moins récemment pour ce repas ; Q3 les valeurs validées du jour divisées par le nombre de repas pris, et sans valeur validée le milieu des fourchettes ; Q4 la régénération refait le choix et la rédaction, avec les codes du refus dans la demande.
- Les étapes sont des dossiers de `packages/agent/flows/generation/` : `02-choisir`, `03-controler-choix`, `05-rediger`. `04-assembler` (REM-194) et `06-controler` (REM-195) sont proposés aux sessions de ces tickets. Les numéros suivent ce qui arrive sur `main` en premier.
- Le schéma du choix est construit pour chaque appel à partir de la liste permise : une énumération des identifiants pour chaque emplacement. Une longue énumération sur le rôle `fast` n'est pas encore testée (rapport de recherche, 7.6). Le test se fait sur l'environnement de test.
