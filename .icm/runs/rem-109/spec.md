# Spec: Le praticien voit la répartition proposée, la modifie et décide quand la table l'exige

- ticket: REM-109
- requests: none
- touches: packages/practice/src/components/patients/calculations-summary.tsx, packages/practice/src/components/patients/calculation-detail.tsx, packages/practice/src/components/patients/protocol-validation.tsx, packages/practice/src/lib/patients/, packages/services/src/shared/calculations.ts, packages/services/src/shared/macro-split.ts, packages/services/src/db/services/patient-calculations/, packages/services/src/db/services/protocol-versions/, apps/web/lib/content/, apps/admin/lib/content/
- complexity: standard

## Problem

Une proposition que le praticien ne peut ni voir, ni modifier, ni confirmer n'est pas utilisable. Le récit 10 demande un résumé avec « Modifier » sur chaque valeur, trois modes de validation et le cas E2/E4. REM-108 enregistre la proposition, mais aucun écran ne la montre.

## Proposed change

Dans l'onglet « Calculs » du dossier patient, une ligne « Répartition des macronutriments » affiche cinq valeurs : besoins énergétiques (kcal/j), protéines (g/j), glucides (%), lipides (%), protéines (%). Chaque valeur a « Modifier ». L'énergie et les protéines en g/j sont les valeurs validées des calculs existants, sinon leurs estimations marquées « Estimation ». L'orientation et l'indice s'affichent à côté. Le détail de la recherche dans la table s'ouvre seulement sur « Voir le détail ».

Le mode de la ligne de table décide :

- `required` : « À confirmer par le praticien » et « Confirmation par un médecin spécialisé en nutrigénétique recommandée ». Rien ne s'applique avant « Confirmer ». « Confirmer » enregistre qui et quand, dans le journal d'audit.
- `practitioner` : le praticien choisit « Appliquer » ou « Ne pas appliquer ». Rien ne s'applique avant ce choix.
- `none` : la proposition est la valeur de travail immédiatement.

Pour E2/E4, glucides et lipides sont des champs vides que le praticien remplit, et les protéines affichent 20 à 25 %. Une combinaison absente affiche DEFAULT et « Combinaison absente de la table ». Tant que la correspondance du laboratoire n'est pas validée, le texte suit Q3. Un désaccord entre les protéines en g/j et le pourcentage s'affiche (Q1) : REMI ne tranche rien.

Les valeurs du praticien sont la copie de travail. Elles deviennent validées à la validation du protocole, comme les autres calculs. Une décision manquante suit Q2. La ligne affiche « Estimation » jusqu'à la validation.

Ce ticket lit la proposition de REM-108. La construction commence quand REM-108 est sur `main`.

## Acceptance criteria

- [ ] La ligne affiche les cinq valeurs et « Modifier » sur chacune. Le détail de la recherche est masqué jusqu'à « Voir le détail ». (verify: agent)
- [ ] Une ligne `required` n'applique rien jusqu'à « Confirmer ». Le texte sur la nutrigénétique est visible. (verify: CI)
- [ ] « Confirmer » enregistre qui a confirmé et la date, dans le journal d'audit. (verify: CI)
- [ ] Quand l'objectif de protéines en g/jour est en désaccord avec le pourcentage de protéines (Q1), la ligne affiche le conflit, et aucune valeur ne change. (verify: CI)
- [ ] Une ligne `practitioner` n'applique rien tant que « Appliquer » ou « Ne pas appliquer » n'est pas choisi. (verify: CI)
- [ ] Une ligne `none` est la valeur de travail immédiatement. (verify: CI)
- [ ] E2/E4 affiche des champs glucides et lipides vides. Les valeurs du praticien sont enregistrées. Les protéines affichent 20 à 25 %. (verify: CI)
- [ ] Une combinaison absente affiche DEFAULT et « Combinaison absente de la table ». (verify: CI)
- [ ] Les protéines s'affichent en g/jour et en %. Une modification de l'une ne change pas l'autre. (verify: CI)
- [ ] Chaque modification est enregistrée dans la copie de travail avec l'auteur et la date. La validation du protocole la fige dans la version. (verify: CI)
- [ ] La ligne affiche « Estimation » jusqu'à la validation de la version du protocole. (verify: agent)
- [ ] Tout texte nouveau que lit un utilisateur est en français. (verify: agent)
- [ ] Sur l'environnement de test, le praticien ouvre « Calculs » d'un patient fictif, modifie les glucides et valide le protocole. La version porte la valeur. (verify: operator)

## Out of scope

- Les calculs d'énergie et de protéines eux-mêmes.
- La table et la recherche (REM-108).
- La génération (REM-110).
- La normalisation des trois pourcentages à 100 : REMI ne normalise rien.

## Open questions

- Q1 à Q3 sont dans le corps de la pull request. Chaque défaut est écrit ci-dessus.
