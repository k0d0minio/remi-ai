# Spec: Les constantes de sécurité sanitaire ont leur source (cuisson, riz, grossesse)

- ticket: REM-237
- requests: none
- touches: packages/services/src/shared/food-safety.ts, packages/services/src/shared/food-safety.test.ts, packages/services/src/shared/structured-recipe.ts, packages/services/src/shared/index.ts, apps/docs/app/technical
- complexity: standard

## Problem

Les règles de sécurité sanitaire de REMI n'ont pas de source écrite dans le code. Il n'y a pas de température à cœur, pas de règle du riz réchauffé et pas de liste des aliments à éviter pendant la grossesse. Le contrôle des recettes (§7, contrôle 8 du design du moteur) ne peut donc pas les lire. Une règle sans source ne se vérifie pas.

## Proposed change

Un fichier de constantes donne chaque règle de sécurité sanitaire avec sa source officielle, l'adresse de la source et la date de lecture. Les règles sont les températures à cœur, la conservation du riz cuit et les exclusions de grossesse. Le fichier est la seule source de ces valeurs : le contrôle unique des recettes (REM-195, contrôle 8 du §7) et le plan de la semaine (REM-91) le lisent. Ce ticket ne refuse aucune recette : le refus arrive avec REM-195 (Q2).

Une étape de cuisson peut porter une température à cœur. Le champ est facultatif : les recettes de la bibliothèque ne changent pas. REM-195 refuse une recette générée avec viande, volaille, poisson ou œuf cuit sans cette température (Q3, inconnu jamais sûr, D-30).

Réponses de Jamie, 2026-12-01 (Q1 à Q6, dans le chat) :

- Q1. Source : la valeur officielle la plus stricte, avec sa source. L'ordre de recherche est AFSCA, CSS, EFSA, ANSES et santé.fr, puis Santé Canada, USDA FSIS, NHS et Food Standards Scotland. Le fichier dit quand aucune source belge n'existe.
- Q2. Les constantes seulement. Le refus d'une recette arrive avec REM-195.
- Q3. Une étape de cuisson peut porter une température à cœur.
- Q4. Le riz est une règle du plan de la semaine : refroidi dans l'heure, mangé ou réchauffé dans les 24 heures, réchauffé une seule fois (Food Standards Scotland). REM-91 l'applique.
- Q5. Grossesse : lait cru et fromage au lait cru ; viande crue ou peu cuite et charcuterie crue ; foie et produits de foie ; poisson cru, fruits de mer crus et poisson fumé ; œuf cru ou coulant ; espadon, requin et marlin.
- Q6. Profil grossesse seulement : toute viande à 70 °C au moins, sans rose. Les autres profils à risque gardent les valeurs de tous.

Valeurs de départ, à confirmer à la source pendant la construction : volaille 74 °C ; viande hachée 71 °C ; pièce entière de bœuf, porc, veau ou agneau 63 °C avec 3 minutes de repos ; plat à base d'œuf 71 °C ; restes réchauffés 74 °C.

Chaque exclusion de grossesse donne ses propres noms d'aliments en français, avec sa source et sa date. Exemples : « foie », « pâté de foie », « foie gras », « lait cru », « fromage au lait cru », « saumon fumé », « jambon cru », « espadon », « requin », « marlin », « œuf coulant », « tartare », « sushi ». Une exclusion d'aliment cru dit ce qui le rend cru : un état cru, ou aucune étape de cuisson qui utilise l'aliment. La porte de compatibilité (REM-57) ne change pas. Elle ne sert pas à lire une exclusion : elle lit « foie » comme toute viande, et elle ignore « cru » et « fumé ». REM-195 compare les ingrédients d'une recette à ces noms.

Le profil grossesse est un drapeau du profil à risque de REM-239 (`riskProfile.flags` du protocole résolu). Ce ticket nomme le drapeau et ne le saisit pas.

## Acceptance criteria

- [ ] Chaque constante de sécurité sanitaire a une source officielle, une adresse et une date de lecture. Un test refuse une constante sans l'une des trois. (verify: CI)
- [ ] Les tests couvrent chaque constante : sa valeur, son unité et sa source. (verify: CI)
- [ ] Chaque exclusion de grossesse donne ses noms d'aliments, sa source et sa date. Un test prouve que la porte de compatibilité connaît chaque nom : aucun nom n'est un aliment inconnu. (verify: CI)
- [ ] Chaque exclusion d'aliment cru dit ce qui le rend cru. Un test le prouve. (verify: CI)
- [ ] La température plus stricte (70 °C, sans rose) s'applique au profil grossesse seulement. Un test le prouve. (verify: CI)
- [ ] Une étape de cuisson accepte une température à cœur. Une recette de la bibliothèque sans température à cœur s'ouvre et s'enregistre comme avant. (verify: CI)
- [ ] La page technique du site de documentation donne la liste des constantes et leurs sources. (verify: operator)

## Out of scope

- Le refus d'une recette qui enfreint une constante : REM-195 (Q2).
- Comparer les ingrédients d'une recette aux noms des exclusions : REM-195.
- La règle du riz dans le plan de la semaine : REM-91 l'applique (Q4).
- Saisir le profil à risque (REM-239).
- Les limites par semaine pour la grossesse : thon, poissons gras, caféine.
- Une température plus stricte pour les autres profils à risque (Q6).
- Montrer une température à cœur au patient sur la page de la recette.
- Changer la porte de compatibilité (REM-57).
- Un avis médical ou réglementaire sur les valeurs.

## Open questions

- Les valeurs de départ viennent de la recherche du 2026-11-30 (`.icm/docs/research/flux-alimentaire-patient/annexe-d-evaluation-securite.md`, §4). La construction lit chaque source avant d'écrire la valeur, et garde la plus stricte.
- Le critère du ticket « le contrôle des recettes refuse une recette qui enfreint une constante » passe à REM-195 (Q2, Jamie, 2026-12-01).
- Revise du 2026-12-01 (Jamie : « Yes, revise ») : une exclusion de grossesse donne ses noms d'aliments. La porte ne lit pas une exclusion comme un seul terme (constat F2).
