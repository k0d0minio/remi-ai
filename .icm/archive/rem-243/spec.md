# Spec: Les épices des profils de saveur sont des aliments CIQUAL confirmés

- ticket: REM-243
- requests: none
- touches: packages/services/src/shared/recipe-skeletons/, packages/services/src/shared/recipe-assembly/, packages/services/src/server/remi/recipes/, packages/services/src/db/fixtures/, packages/services/scripts/ciqual-fixture.mjs
- complexity: standard

## Problem

L'assembleur écrit chaque épice du profil de saveur (« paprika doux », « poivre ») sans code CIQUAL. Le contrôle d'une recette générée refuse tout ingrédient sans code. Chaque recette qui nomme les épices du profil est donc refusée, et le patient lit le message d'excuse. Décision de Jamie (2026-12-01) : chaque épice devient un aliment CIQUAL confirmé « cuisinable ». Le contrôle ne change pas et les épices restent.

## Proposed change

- Chaque épice d'un profil de saveur porte le code d'un aliment CIQUAL, dans les données du profil (Q1, Q2).
- L'assembleur écrit ce code sur la ligne de l'épice. La ligne garde « selon le goût », sans poids, hors nutriments (Q5). Le patient lit le mot du profil (Q4).
- La génération (REM-198) ne propose au modèle que les profils dont chaque épice est dans la liste des aliments permis du patient. Un canevas sans profil permis n'est pas proposé (Q6). Le contrôle du choix refuse un profil qui n'est pas proposé.
- Une personne confirme la fiche « cuisinable » de chaque épice sur la page « Aliments ». Sur l'UAT, Jamie le fait après le merge (Q3).
- La build commence après le merge de REM-198 (pull request #276) : elle change son service de génération.

## Acceptance criteria

- [ ] Chaque épice des profils a un code CIQUAL, et un test prouve que le code et son nom existent dans l'extrait CIQUAL du dépôt. (verify: CI)
- [ ] Une recette assemblée n'a aucune ligne sans code : un test de l'assembleur le prouve pour chaque profil. (verify: CI)
- [ ] Le contrôle accepte une recette dont les épices sont confirmées et permises, et refuse la même recette quand une épice n'est pas permise. (verify: CI)
- [ ] Un profil dont une épice n'est pas permise au patient n'est pas proposé au modèle, et le contrôle du choix le refuse. (verify: CI)
- [ ] La pull request donne la liste des codes CIQUAL des épices, pour la confirmation sur « Aliments ». (verify: agent)
- [ ] Sur l'UAT, avec les fiches des épices confirmées, le bouton « Propose-moi une recette » donne une recette avec ses épices. (verify: operator)

## Out of scope

- Le contrôle de REM-195 ne change pas : une ligne sans code reste refusée.
- Aucune fiche « cuisinable » n'est écrite par une migration ou par du code. Une personne confirme.
- Les herbes, aromates, acides et matières grasses des profils ne changent pas : ce ticket traite les épices seules.
- Aucun poids et aucun nutriment pour une épice.

## Decisions

- Jamie, 2026-12-01 (chat) : Q1 à Q6 prennent l'option par défaut. Le texte ci-dessus les applique.

## Open questions

- none
