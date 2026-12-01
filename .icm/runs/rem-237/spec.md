# Spec: Les constantes de sécurité sanitaire ont leur source (cuisson, riz, grossesse)

- ticket: REM-237
- requests: none
- touches: packages/services/src/shared/food-safety.ts, packages/services/src/shared/food-safety.test.ts, packages/services/src/shared/structured-recipe.ts, packages/services/src/shared/index.ts, apps/docs/app/technical
- complexity: standard

## Problem

Les règles de sécurité sanitaire de REMI n'ont pas de source écrite dans le code. Il n'y a pas de température à cœur, pas de règle du riz réchauffé et pas de liste des aliments à éviter pendant la grossesse. Le contrôle des recettes (§7, contrôle 8 du design du moteur) ne peut donc pas les lire. Une règle sans source ne se vérifie pas.

## Proposed change

Un fichier de constantes donne chaque règle de sécurité sanitaire avec sa source officielle, l'adresse de la source et la date de lecture. Les règles sont les températures à cœur, la conservation du riz cuit et les exclusions de grossesse.

Un contrôle de sécurité sanitaire lit une recette générée et le profil à risque du protocole résolu. Il rend « acceptée » ou la liste des raisons du refus. Chaque raison a un code et nomme la constante. REM-195 appelle ce contrôle comme contrôle 8 du §7. Une règle pour le plan de la semaine vérifie le riz cuit à l'avance. REM-91 l'appelle.

Une étape de cuisson peut porter une température à cœur. Le champ est facultatif : les recettes de la bibliothèque ne changent pas.

Choix de construction (Q1 à Q6, valeurs par défaut en attente des réponses) :

- Source : la valeur officielle la plus stricte. L'ordre de recherche est AFSCA, CSS, EFSA, ANSES et santé.fr, puis Santé Canada, USDA FSIS, NHS et Food Standards Scotland. Le fichier dit quand aucune source belge n'existe (Q1).
- Valeurs de départ, à confirmer à la source pendant la construction : volaille 74 °C ; viande hachée 71 °C ; pièce entière de bœuf, porc, veau ou agneau 63 °C avec 3 minutes de repos ; plat à base d'œuf 71 °C ; restes réchauffés 74 °C. Profil à risque : toute viande à 70 °C au moins (Q6).
- Riz cuit : refroidi dans l'heure, mangé ou réchauffé dans les 24 heures, réchauffé une seule fois (Food Standards Scotland) (Q4).
- Grossesse : lait cru et fromage au lait cru, viande crue ou peu cuite et charcuterie crue, foie et produits de foie, poisson cru, fruits de mer crus et poisson fumé, œuf cru ou coulant, espadon, requin et marlin (Q5).
- Le contrôle lit les familles d'aliments par la porte de compatibilité (REM-57), sans la changer. Un aliment que la porte ne sait pas classer n'est jamais sûr (D-30).
- Le profil à risque vient de REM-239 (`riskProfile.flags` du protocole résolu). Ce ticket lit le profil et ne le saisit pas.

## Acceptance criteria

- [ ] Chaque constante de sécurité sanitaire a une source officielle, une adresse et une date de lecture. Un test refuse une constante sans l'une des trois. (verify: CI)
- [ ] Une recette générée avec de la volaille sous 74 °C à cœur, ou sans température à cœur, est refusée avec un code qui nomme la constante. (verify: CI)
- [ ] Une recette générée qui réchauffe le riz deux fois est refusée. Un plan qui sert du riz cuit plus de 24 heures avant est refusé. (verify: CI)
- [ ] Pour un profil grossesse, une recette avec un aliment exclu est refusée. Sans profil grossesse, la même recette n'est pas refusée pour cette raison. (verify: CI)
- [ ] Pour un profil à risque, une viande sous 70 °C à cœur est refusée. (verify: CI)
- [ ] Les tests couvrent chaque constante : une recette qui la respecte passe, une recette qui l'enfreint est refusée. (verify: CI)
- [ ] Une recette de la bibliothèque sans température à cœur s'ouvre et s'enregistre comme avant. (verify: CI)
- [ ] La page technique du site de documentation donne la liste des constantes et leurs sources. (verify: operator)

## Out of scope

- Brancher le contrôle dans le contrôle unique des recettes (REM-195) et dans le plan de la semaine (REM-91).
- Saisir le profil à risque (REM-239).
- Les limites par semaine pour la grossesse : thon, poissons gras, caféine.
- Montrer une température à cœur au patient sur la page de la recette.
- Changer la porte de compatibilité (REM-57).
- Un avis médical ou réglementaire sur les valeurs.

## Open questions

- Les valeurs de départ viennent de la recherche du 2026-11-30 (`.icm/docs/research/flux-alimentaire-patient/annexe-d-evaluation-securite.md`, §4). La construction lit chaque source avant d'écrire la valeur, et garde la plus stricte.
