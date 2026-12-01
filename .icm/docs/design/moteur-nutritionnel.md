# Le moteur nutritionnel de REMI — une structure ICM à l'exécution

- Date : 2026-11-30
- Ticket : REM-212 (moteur nutritionnel commun). La spec de construction est
  `.icm/runs/rem-212/spec.md`.
- Statut : la vague 0 est construite par REM-212 (voir « 9 ter. Ce que la vague 0 a construit »). Le reste est une proposition.
- Recherche : `.icm/docs/research/flux-alimentaire-patient.md` (2026-11-30) et
  `.icm/docs/research/recipe-generation.md` (2026-11-20).
- Décisions conservées : D-16 (la sécurité est du code, après la génération), D-30 (ordre de
  priorité, inconnu jamais sûr), D-34 révisé le 2026-11-20 (canevas et aliments CIQUAL
  confirmés), REM-188 (le cerveau de REMI est un dossier ICM).

## 1. Le principe

ICM dit : les dossiers et les contrats sont l'orchestration. BAXTER l'applique au travail de
développement. REMI l'applique déjà à ses appels au modèle (`packages/agent`, REM-188) : un
dossier par étape, un contrat `CONTEXT.md` lu par le code, un exécuteur mince sans logique
métier.

Ce design étend la même idée à **tout le flux alimentaire**, pas seulement aux appels au modèle :

1. **Chaque étape est un dossier avec un contrat.** Le contrat dit la nature de l'étape (code,
   modèle ou personne), ses entrées, sa sortie, ses contrôles, son validateur et sa conduite en
   cas d'échec.
2. **Un flux est un dossier d'étapes numérotées.** L'ordre vient des numéros, comme aujourd'hui.
3. **Le code des étapes « code » vit dans `@remi/services`.** Le contrat vit dans
   `@remi/agent`. Un test vérifie que chaque contrat a son implémentation et que chaque
   implémentation a son contrat.
4. **Chaque exécution d'une étape écrit une ligne de journal.** Le journal est la preuve, la
   source de la vue de diagnostic et le moyen de reprendre une exécution sans rappeler le
   modèle.
5. **Le protocole résolu est l'entrée commune.** Un seul point d'entrée le construit. Toutes les
   étapes en aval le lisent, jamais la base directement.

Ce n'est pas un moteur de workflow. L'exécuteur reste mince : il lit l'ordre, vérifie les
entrées, appelle l'étape, écrit le journal. Les décisions sont dans le code des étapes.

## 2. Les trois natures d'étape

| Nature | Qui agit | Exemple | Validateur |
| --- | --- | --- | --- |
| `code` | une fonction pure ou un service | aliments permis, assemblage, contrôle | automatique : le contrôle du contrat |
| `model` | un appel au modèle par le seuil d'IA | choix des aliments, rédaction | automatique : schéma, puis l'étape `code` qui suit |
| `person` | le praticien ou le patient | validation du protocole, relecture d'une recette, « J'ai compris » | la personne nommée, avec son nom et la date |

Règle : une étape `model` est **toujours** suivie d'une étape `code` qui contrôle sa sortie
(D-16). Le test de l'arbre refuse un flux qui ne respecte pas cette règle.

## 3. Le contrat étendu

Le contrat d'aujourd'hui (`packages/agent/src/contract.ts`) a quatre sections : Inputs, Output,
Model, Rules. Le contrat étendu en ajoute quatre. Une étape `model` garde Model.

```markdown
# generation/04-choix — le modèle choisit un aliment par emplacement

## Kind
`model`

## Inputs
- `skeleton`: le canevas du repas (ses emplacements, sans grammes).
- `candidates`: pour chaque emplacement, 10 à 30 identifiants d'aliments permis, classés par le code.
- `favour`, `limit`: les identifiants à favoriser et à limiter (niveaux 2 et 4).
- `recent`: les titres des trois dernières semaines.

## Output
- `choices`: un identifiant par emplacement, pris dans `candidates`.
- `profile`: un profil de saveur de la liste du canevas.

## Checks
- `ids-in-candidates`: chaque identifiant est dans la liste de son emplacement (exact).
- `required-slots`: chaque emplacement obligatoire a un choix.

## Validated by
`automatic` — l'étape `05-assemblage` refait les contrôles sur la recette entière.

## On failure
`retry-once` avec le nom du contrôle échoué et les identifiants fautifs. Puis `stop`.

## Model
Rôle `fast`. Maximum `1024`.

## Rules
…
```

| Section | Lue par le code | Valeurs |
| --- | --- | --- |
| `## Kind` | oui | `code`, `model`, `person` |
| `## Inputs` | oui (comme aujourd'hui) | une puce par entrée |
| `## Output` | oui (comme aujourd'hui) | une puce par champ |
| `## Checks` | oui | une puce par contrôle : `- \`id\`: texte`. Chaque id a une fonction dans le code de l'étape |
| `## Validated by` | oui | `automatic`, `practitioner`, `patient` |
| `## On failure` | oui | `stop`, `retry-once`, `skip-item`, `ask-patient`, `queue-review` |
| `## Model` | oui, pour `model` seulement | rôle et maximum de jetons |
| `## Rules` | présence seulement | texte pour la personne qui lit |

Compatibilité : un contrat sans `## Kind` est lu comme `model`. Le flux `meal/01-suggest` reste
valide sans changement.

## 4. Le journal des exécutions

Deux tables remplacent la table `ai_generations` prévue par REM-89 et REM-91.

**`remi_runs`** — une exécution d'un flux.

| Colonne | Contenu |
| --- | --- |
| `id` | identifiant |
| `flow` | `meal`, `generation`, `saisie` |
| `patient_id` | le patient (jamais envoyé au modèle) |
| `protocol_version_id` | la version validée lue, ou nulle |
| `trigger` | `patient`, `cron`, `protocol-validated`, `profile-changed`, `operator` |
| `status` | `running`, `done`, `refused`, `failed` |
| `started_at`, `ended_at` | dates |

**`remi_stage_records`** — une exécution d'une étape.

| Colonne | Contenu |
| --- | --- |
| `run_id`, `stage` (`generation/04-choix`), `attempt` | clé unique : idempotence |
| `kind` | `code`, `model`, `person` |
| `input_hash` | empreinte SHA-256 des entrées |
| `versions` | JSON : version du contrat, du prompt, de CIQUAL, du lexique, du canevas, modèle |
| `output` | JSON de la sortie, sans texte libre du patient |
| `checks` | JSON : chaque contrôle du contrat, `pass` ou `fail` avec la raison |
| `outcome` | `pass`, `fail`, `retry`, `waiting` |
| `tokens_in`, `tokens_out`, `cost_micros`, `duration_ms` | pour une étape `model` |
| `actor` | pour une étape `person` : qui, et quand |

Règles :

- Aucun prompt, aucune réponse brute et aucun texte libre du patient dans le journal. La sortie
  structurée suffit pour reproduire et diagnostiquer.
- Une étape qui trouve une ligne `pass` avec la même clé et la même empreinte réutilise la
  sortie. Elle ne rappelle pas le modèle.
- Le journal est conservé aussi longtemps que le dossier du patient, et supprimé avec lui
  (Jamie, 2026-11-30, Q3). Une nouvelle ligne est nécessaire dans `.icm/docs/RETENTION.md`.

**La vue de diagnostic** (REM-212) lit ces deux tables dans la console, pour l'opérateur
seulement : pour une exécution, le protocole résolu reçu, chaque étape, chaque contrôle et sa
raison. Le patient ne la voit jamais.

## 5. Les flux et leurs étapes

### 5.1 Le protocole résolu (commun à tous les flux)

`protocole/01-resoudre` — nature `code`, validé par `practitioner` (en amont : la validation du
protocole, REM-75 et REM-76).

- Entrées : l'identifiant du patient et une date.
- Lit : la dernière version validée du protocole (`protocol_versions`), et **en direct** les
  allergies, les intolérances et le régime déclarés par le patient (D-30, REM-80).
- Sortie : `ResolvedProtocol`, schéma zod versionné, en cinq niveaux (REM-212) :

| Niveau | Contenu | Source |
| --- | --- | --- |
| 1 Sécurité | allergies, intolérances à exclusion, évictions totales avec période, contre-indications, profil à risque | patient (direct) et protocole validé |
| 2 Cadre | régime, impératifs, aliments à limiter (avec niveau), repas activés, jeûne | protocole validé |
| 3 Paramètres | objectif calorique validé (pas l'estimation, REM-211), protéines g/j, répartition validée avec décision, orientations des repas, orientation génotype validée | protocole validé |
| 4 Optimisation | objectif principal, objectifs secondaires (REM-63), aliments et micronutriments à favoriser (REM-56) | protocole validé |
| 5 Préférences | niveau en cuisine, équipement, cuisines (REM-199), goûts | réglages du patient |
| Transversal | compléments et conseils d'hygiène de vie, avec leurs précautions alimentaires | protocole validé |

- Contrôles : `snapshot-parses` (l'instantané passe son schéma), `validated-only` (aucune
  valeur non validée, aucune ligne `required` ou `practitioner` sans décision), `no-estimate`
  (l'énergie est l'objectif validé), `terms-resolved` (chaque terme de directive est résolu, ou
  marqué inconnu).
- Sortie aussi : la liste des **contradictions** (§6).
- En cas d'échec : `stop`. Sans protocole validé, aucun flux de génération ne démarre. La
  suggestion fonctionne avec le niveau 1 seul, comme aujourd'hui.

### 5.2 La saisie du patient (`saisie`)

| # | Étape | Nature | Rôle | Validé par | Échec |
| --- | --- | --- | --- | --- | --- |
| 01 | `extraire` | model | du texte libre aux items : nom tel qu'écrit, quantité si donnée, plat composé ou aliment | automatic | `ask-patient` |
| 02 | `relier` | code | chaque item → candidats (lexique, synonymes belges, `food_records`, CIQUAL). Un plat composé → sa recette type, avec la variante la plus défavorable pour les allergènes | automatic | `skip-item` (item « inconnu ») |
| 03 | `choisir` | model | pour chaque item ambigu, un candidat de la liste ou « inconnu ». Jamais un code de mémoire | automatic | `skip-item` |
| 04 | `verifier` | code | les identifiants sont dans les candidats ; un inconnu reste inconnu et part dans la file de relecture (REM-60, REM-61) | automatic | `queue-review` |
| 05 | `relire` | person | « J'ai compris : croque-monsieur, salade verte » ; le patient corrige d'un geste | patient | — |

Sortie : `NormalizedMeal` (items reliés, inconnus, quantités indicatives). La suggestion et,
plus tard, le journal alimentaire lisent cette sortie. Aucune calorie n'en sort vers le patient
(REM-213).

### 5.3 La suggestion d'amélioration (`meal`)

| # | Étape | Nature | Rôle | Validé par |
| --- | --- | --- | --- | --- |
| — | `protocole/01-resoudre` | code | le protocole résolu | — |
| — | `saisie/01…05` | | le repas normalisé | patient |
| 01 | `porte-repas` | code | la porte lit chaque item : évictions trouvées, inconnus | automatic |
| 02 | `suggerer` | model | ce qui est bien, une amélioration ; l'aliment proposé est un identifiant de la liste permise (REM-200) | automatic |
| 03 | `controler` | code | porte sur l'aliment proposé, la référence sert un élément validé, texte relu (aucun aliment hors liste, aucun nombre), formulations interdites | automatic |

C'est le flux `meal/01-suggest` d'aujourd'hui, avec deux changements : il lit le protocole
résolu (REM-212, REM-213), et son contrôle devient une étape avec contrat. Le patient garde
« Ça me convient » et « Pas pour moi » (REM-103).

### 5.4 La génération des recettes (`generation`)

| # | Étape | Nature | Rôle | Validé par | Ticket |
| --- | --- | --- | --- | --- | --- |
| — | `protocole/01-resoudre` | code | le protocole résolu | — | REM-212 |
| 01 | `aliments-permis` | code | pour le jour : aliments cuisinables confirmés, moins les exclusions, avec favoriser, limiter, saison | automatic | REM-196 |
| 02 | `cadre-du-jour` | code | repas à générer (jeûne), orientation adaptée au régime, part de chaque repas, faisabilité des cibles | automatic ; un manque est montré au praticien | REM-69, REM-71, REM-197, REM-110 |
| 03 | `plan-semaine` | code | un canevas par repas, sans répétition ; une recette de la réserve si elle convient | automatic | REM-91, REM-204 |
| 04 | `choix` | model | un aliment par emplacement, dans une liste courte classée | automatic | REM-198 |
| 05 | `assemblage` | code | grammes dans les fourchettes, ajustés sur la journée ; nutriments CIQUAL avec couverture | automatic | REM-194, REM-191 |
| 06 | `redaction` | model | titre et étapes en français, à partir des étapes du canevas | automatic | REM-198 |
| 07 | `controle` | code | §7 ; une réparation, puis refus | automatic | REM-195, REM-57 |
| 08 | `revue` | person | relecture : 100 % pour un profil à risque, échantillon sinon | practitioner | REM-202 |
| 09 | `publication` | code | la recette devient visible ; la porte relit à chaque lecture ; un changement de profil revérifie | automatic | REM-92, REM-80 |

Le déclencheur est un cron quotidien et la validation d'une nouvelle version du protocole
(REM-91). Chaque jour et chaque repas est une clé d'idempotence : une reprise ne refait que ce
qui manque.

## 6. Les contradictions du protocole

`protocole/02-contradictions` — nature `code`, validé par `practitioner`. Elle tourne sur la
copie de travail avant la validation, et sur la version validée avant chaque flux.

| Contradiction | Bloquante | Déjà couverte |
| --- | --- | --- |
| Protéines g/j en désaccord avec le % de la répartition | non, signalée | REM-109 |
| Répartition incohérente (somme très loin de 100 %, valeur hors bornes) | non, signalée | — |
| Orientation d'un repas incompatible avec le régime validé | non, « adapté au régime » | REM-69 |
| Aliment à favoriser aussi en éviction totale | oui | REM-54, REM-72 |
| Préférence du patient incompatible avec une allergie | non, la préférence est ignorée | — |
| Cibles irréalisables avec les repas activés | non, signalée | REM-71 |
| Objectif calorique validé absent ou nul | oui pour la génération | REM-211 |
| Profil à risque sans relecture choisie | oui pour la génération | nouveau |

Une contradiction bloquante s'ajoute au récapitulatif d'activation (REM-72). REMI ne modifie
jamais seul une valeur validée.

## 7. Les contrôles de l'étape `controle`

Repris de REM-195, complétés par la recherche du 2026-11-30 :

1. La porte de compatibilité (REM-57), en dernier, telle quelle.
2. Chaque ingrédient est un aliment confirmé et permis ce jour.
3. Le titre et chaque étape ne nomment aucun aliment hors de la liste des ingrédients (le
   parseur du lexique lit le texte). C'est la correction du point fragile « la porte ne lit pas
   les étapes ».
4. Aucun nombre du texte ne contredit les données (grammes, températures, durées).
5. Chaque ingrédient sert dans au moins une étape.
6. Quantités dans les fourchettes du canevas ; rapports tenus.
7. Énergie et protéines de la journée : protéines ≥ objectif validé, énergie à 10 % près, avec
   une couverture des données ≥ 95 % de la masse.
8. Sécurité sanitaire : températures à cœur et durées dans les bornes du fichier de constantes,
   avec sa source ; règles du riz réchauffé ; exclusions de grossesse pour un profil concerné.
9. Difficulté ≤ niveau du patient ; équipement du patient.
10. Aucun titre répété dans les trois dernières semaines.
11. Profil « antécédent de trouble alimentaire » : aucun vocabulaire de déficit ou de perte de
    poids.

Chaque contrôle a un identifiant. Le journal garde le résultat de chacun.

## 8. Correspondance avec le code d'aujourd'hui

| Élément du design | Aujourd'hui | Changement |
| --- | --- | --- |
| Contrat d'étape | `packages/agent/src/contract.ts` | ajouter Kind, Checks, Validated by, On failure ; garder la compatibilité |
| Exécuteur | `packages/services/src/server/agent/runner.ts` | écrire `remi_stage_records` ; réutiliser une sortie enregistrée ; exécuter une étape `code` |
| Flux `meal` | `packages/agent/flows/meal/01-suggest/`, `server/meals/suggest.ts` | lire `ResolvedProtocol` ; contrôle en étape |
| Protocole résolu | `shared/protocol-snapshot.ts`, lectures dispersées dans `suggest.ts` | nouveau `packages/services/src/server/remi/protocol/` ; un seul lecteur |
| Directives | `shared/food-directives.ts`, `TERM_TAG_MAP` | lues par le protocole résolu ; `activeDirectives` de REM-56 devient une partie du résolveur |
| Porte | `ai/compatibility.ts` | inchangée ; appelée par les étapes `porte-repas` et `controle` |
| Journal | `ai/index.ts` (`logGeneration`, console) | remplacé par `remi_stage_records` |
| Aliments cuisinables | `food_records`, page « Aliments » | lus par `aliments-permis` |
| Nutriments | `shared/recipe-nutrients.ts` | ajouter les états des valeurs et la couverture |
| Pages patient du plan | `apps/web/lib/queries/plans.ts` (données fictives) | lire `patient_recipes` publiées (REM-92) |

Le sens des dépendances ne change pas : application → `@remi/services` → `@remi/agent`.
`@remi/agent` reste pur : contrats, prompts, schémas, ordre des flux.

## 9. Chemin de migration

Chaque vague est livrable seule. Aucune vague ne casse la suggestion d'aujourd'hui.

**Vague 0 — la colonne vertébrale (REM-212).** Contrat étendu, journal, protocole résolu,
contradictions, vue de diagnostic. La suggestion lit le protocole résolu. Aucun changement visible
pour le patient sauf ce que REM-213 décidera.

**Vague 1 — la suggestion complète.** La saisie normalisée (nouveau ticket), la suggestion sur
tout le protocole (REM-213), l'amélioration choisie dans la liste permise (REM-200). Morgane peut
tester la pertinence nutritionnelle.

**Vague 2 — les fondations de la génération, sans modèle.** Canevas (REM-193), aliments permis
(REM-196), assembleur (REM-194), contrôle (REM-195), cadre du jour (REM-69 et REM-71 fusionnés,
REM-110), états des valeurs CIQUAL (nouveau ticket), jeu de pièges et test par propriétés dans la
CI (nouveau ticket).

**Vague 3 — la génération.** Choix et rédaction (REM-198), plan de sept jours (REM-91), pages
patient sur les vraies données (REM-92), revérification au changement de profil (REM-80).

**Vague 4 — la qualité.** Jeu de référence (REM-201), relecture du praticien par niveau de risque
(REM-202), signaux du patient (REM-203), réserve partagée (REM-204), juge de qualité douce.

## 9 ter. Ce que la vague 0 a construit (REM-212, 2026-11-30)

Écarts avec le texte ci-dessus, et choix faits à la construction. Tout écart est ici, nulle part ailleurs.

- **Contrat étendu.** `packages/agent/src/contract.ts` lit `## Kind`, `## Checks`, `## Validated by` et
  `## On failure`. Un contrat sans `## Kind` est une étape modèle. Une étape `code` n'a pas de
  `prompt.md` (`defineCodeStep`). Le test de l'arbre refuse un flux où une étape modèle n'est pas
  suivie d'une étape `code`. Le contrat dit la conduite en cas d'échec, l'exécuteur ne l'applique pas :
  aucune reprise, aucune boucle dans `runner.ts` (règle de `packages/agent/AGENTS.md`).
- **Flux.** `protocole/01-resoudre` et `protocole/02-contradictions` (étapes `code`), puis
  `meal/01-suggest` (modèle) et `meal/02-control` (code). Le flux `meal` utilise le flux `protocole`
  dans la même exécution. Le contrôle de la suggestion est `meal/02-control` : sept contrôles, un
  identifiant chacun.
- **Journal.** `remi_runs` et `remi_stage_records`, comme au §4. Deux précisions. `output` d'une étape
  modèle est un résumé (un statut, des nombres), jamais la réponse : elle contient des phrases qui
  peuvent citer le repas. Une étape rejouée réutilise donc la sortie enregistrée seulement quand la
  sortie enregistrée est celle du schéma de l'étape. `cost_micros` reste vide : aucune source de prix
  n'existe encore. Le journal est supprimé avec le dossier du patient (Q3, `RETENTION.md`).
- **Protocole résolu.** Les évictions du niveau 1 viennent de la version validée et de la copie de
  travail : l'ensemble le plus strict gagne (décision du 2026-12-01 transmise par le coordinateur, à
  enregistrer ; constat F3 de `.icm/runs/rem-212/findings.md`). Chaque éviction a sa source (`validated`
  ou `live`). Les contradictions lisent la version validée seulement. Le niveau 5 n'a pas encore de
  source : `loadProtocolSources` donne des préférences vides. Le profil à risque (N6) a sa source
  depuis REM-239 (voir « 9 sexies »).
- **Répartition.** `protocol_versions.snapshot.macroSplit` est une clé optionnelle du schéma. Aucun code
  ne l'écrit avant l'écran de la répartition (`genotype-macro-split/macro-split-proposal`). Une ligne
  `required` ou `practitioner` sans décision est absente du protocole résolu.
- **Contradictions.** Les huit du §6. Seule « aliment à favoriser aussi en éviction totale » bloque
  l'activation (Q5). « Objectif calorique absent » et « profil à risque sans relecture » bloquent la
  génération des recettes seulement : la suggestion fonctionne sans objectif calorique (Q6). Deux
  seuils sont des choix d'ingénierie, pas de Morgane (constat F2).
- **Vue de diagnostic.** `/diagnostic` dans la console, pour le rôle `admin` seulement (Q4). L'ouverture
  d'une exécution écrit l'événement d'audit `remi_run.opened`.

## 9 quater. Ce que la saisie a construit (REM-234, 2026-12-01)

Écarts avec le §5.2, et choix faits à la construction.

- **La base des liens.** Le lexique de la porte et les aliments CIQUAL dont une personne a confirmé
  la fiche « cuisinable ». Un aliment CIQUAL sans fiche confirmée n'est pas dans la base : la porte
  ne peut pas le juger. Le lexique gagne des plats belges et courants (croque-monsieur, chicons au
  gratin, stoemp, carbonnade, boulets, frites…), des marques (Nutella, Jupiler, Boursin…) et des
  mots belges (pistolet, cramique). Chaque plat porte les allergènes de toutes ses variantes connues
  (le pire cas). Morgane n'a pas validé ces lignes : c'est la dette du lexique de REM-57.
- **Les fautes de frappe.** Un lien demande la même première lettre et une distance d'édition de 0
  jusqu'à 3 lettres, 1 jusqu'à 8 lettres, 2 au-delà. « kinder » est à 2 de « ginger » : une borne
  plus large reliait une marque inconnue.
- **Deux requêtes.** L'enregistrement du repas lance les étapes 01 à 04 et garde la lecture
  (`patient_meal_readings`). « C'est bien ça » lance l'étape 05 et la suggestion dans la même
  exécution du flux `meal`. Le texte vient toujours de la ligne du repas, jamais de la page.
- **Les alertes.** Après la confirmation, la porte lit chaque aliment confirmé, et non plus le
  texte. Un aliment inconnu est un ingrédient inconnu : jamais sûr. Pour un patient avec une
  exclusion, la page le nomme « non vérifié ».
- **Sans lecture.** Quand le modèle ne répond pas, la page montre les alertes de la porte sur le
  texte et pas de suggestion, comme avant.
- **Les mots inconnus** vont dans `unknown_food_terms` et la page « Mots inconnus » de la console,
  pour l'équipe REMI (rôle `admin`) seulement (Jamie, 2026-12-01, Q1).

## 9 quinquies. Ce que REM-193 a construit (2026-12-01)

- **Données du code.** Les canevas, les profils de saveur et la table des techniques sont dans
  `packages/services/src/shared/recipe-skeletons/`, avec leurs schémas zod et les contrôles
  d'intégrité (`integrity.ts`, un identifiant par contrôle). Trois canevas (Q2) : poêlée de
  légumes, légumineuse et céréale ; soupe-repas ; omelette ou frittata. Six profils.
- **Marque « vérifié ».** Une ligne de `app_settings` par canevas vérifié, avec l'empreinte du
  canevas, des techniques de ses étapes et des profils qu'il nomme (Q3). Une modification dans le
  code rend la marque périmée : le canevas compte comme non vérifié. Aucune migration.
- **Règle unique.** `skeletonUse` (`choice.ts`) : en production, un canevas vérifié seulement ;
  sur l'UAT et les aperçus, tout canevas sans problème de cohérence (Q5) ; jamais un canevas dont
  le niveau minimal dépasse le niveau du patient (niveau 1 par défaut). `skeletonUseFor` l'applique
  avec la marque et `VERCEL_TARGET_ENV`. REM-194 et REM-91 l'appellent.
- **Recette générée.** `content.skeleton` et `content.skeletonVerified`. Le service d'écriture
  écrit `skeletonVerified` depuis la marque, jamais depuis l'appelant, et refuse un canevas que la
  règle ne permet pas pour le repas. Le niveau du patient reste le contrôle du planificateur.
- **Console.** « Canevas » (`/skeletons`) et la section « Recettes » du dossier (recettes générées,
  pour le praticien seulement, Q4).

## 9 sexies. Le profil à risque (REM-239, 2026-12-01)

- Le praticien coche deux cases sur le dossier : « Antécédent de trouble alimentaire » et « Maladie
  rénale » (`patient_profiles.risk_eating_disorder`, `risk_renal`). Seul un compte praticien qui tient
  le dossier les change. Le patient ne voit jamais le profil (Q4).
- « Grossesse » vient de la situation particulière de l'objectif calorique validé (un trimestre de
  grossesse, Q1). Rien n'écrit `patient_profiles.special_situation` : le profil ne lit pas cette colonne. « 75 ans ou plus »
  vient de la date de naissance, à la date du protocole résolu (Q2). Sans date de naissance, pas de
  drapeau, et le dossier montre « Date de naissance non renseignée ».
- Le protocole résolu lit le profil en direct, comme une allergie : aucune nouvelle validation. Le
  niveau 1 donne `safety.riskProfile.flags` : `grossesse`, `trouble-alimentaire`, `renal`,
  `75-ans-et-plus`. Le choix de la relecture reste vide jusqu'à REM-202 (Q3) : un profil à risque bloque
  donc la génération des recettes, pas la suggestion.
- Chaque changement écrit `patient.risk_profile_changed`. L'événement nomme la case, jamais sa valeur :
  le journal d'audit ne garde aucune donnée de santé (Jamie, 2026-12-01).

## 9 septies. Le contrôle des recettes générées (REM-195, 2026-12-01)

- **Une fonction pour la journée.** `checkGeneratedRecipes` (`packages/services/src/server/remi/recipes/`)
  reçoit les recettes générées d'un jour et rend un verdict par recette et un verdict pour la journée
  (Jamie, 2026-12-01, Q1). L'énergie et les protéines sont jugées sur la journée seulement : la journée
  peut être refusée quand chaque recette est acceptée. REM-198, qui demande une recette seule, lit le
  verdict de la recette.
- **L'étape porte le numéro 02.** Le test de l'arbre refuse un trou dans les numéros. L'étape est donc
  `generation/02-controle`. Elle prend le numéro suivant quand REM-194 et REM-198 ajoutent leurs étapes.
- **Douze contrôles**, un identifiant chacun, la porte en dernier : les contrôles 1 à 9 et 11 du §7. Le
  contrôle 10 (titre répété en trois semaines) reste au plan de sept jours (REM-91). Une raison est un
  code d'une liste fermée, une place et un index : jamais un texte.
- **Valeurs par défaut.** Sans niveau en cuisine : le niveau 1. Sans équipement : les plaques seulement
  (Q2). REM-199 donne « plaques et four » par défaut dans son lecteur : quand il rend toujours une
  valeur, la valeur par défaut du contrôle ne s'applique plus.
- **Mots refusés** pour un antécédent de trouble alimentaire : une liste fixe dans le code (Q3), relue
  par Morgane plus tard.
- **Lecture du mot « cru ».** Un nom CIQUAL dit « cru » d'un aliment que la recette cuit (« Saumon, cru,
  élevage »). Dans le nom, « cru » ne rend donc pas l'aliment cru : une étape de cuisson qui l'utilise
  le cuit. Les autres mots de `RAW_WORDS` (tartare, mi-cuit…) et tout mot cru de la note comptent. Un
  nom qui dit « cuit » (« Jambon cuit ») est un produit déjà cuit : pas de température à cœur demandée,
  et il n'est pas cru. Pour le lait cru, seul un mot cru compte : un yaourt n'est pas cuit, et il n'est
  pas au lait cru.
- **Entrée.** Chaque recette donne l'emplacement du canevas de chaque ingrédient (`slots`). Un
  ingrédient sans emplacement (une épice du profil) n'a pas de fourchette.

## 10. Ce que ce design ne fait pas

- Aucun moteur de workflow externe (Temporal, Inngest, Vercel Workflow). Le journal en Postgres
  et un cron suffisent pour un plan par jour et par patient. À revoir si les volumes changent.
- Aucun solveur au départ. L'assembleur ajuste les grammes par règles. Un petit programme
  linéaire sur la journée vient seulement si les tests montrent des jours irréalisables.
- Le contrat de sous-traitance et l'hébergement dans l'UE avec les fournisseurs du modèle sont
  confirmés (Jamie, 2026-11-30). Un appel par lots garde les résultats 29 jours chez le
  fournisseur : l'analyse d'impact le mentionne avant le premier usage.
- Aucun calcul de vitamines montré au patient.

## 10 bis. Décisions de Jamie (2026-11-30)

- Les questions Q1 à Q7 du run REM-212 ont leurs réponses dans `.icm/runs/rem-212/questions.md`.
- MDR : le texte de REMI reste non médical. Aucun avis réglementaire pour l'instant.
- RGPD : le contrat de sous-traitance et l'hébergement dans l'UE sont confirmés.
- Taille des jeux d'évaluation et revue à 100 % des profils à risque : décision reportée au
  début de la génération des recettes (REM-193 et suivants).

## 11. Proposition de restructuration des tickets REM

Appliquée dans Linear le 2026-11-30, sur l'accord de Jamie (« Yes, apply it »). Les nouveaux
tickets N1 à N6 sont REM-234 à REM-239. Le projet est « Moteur REMI : saisie, suggestion,
recettes ».

### 11.1 Un nouveau projet

Créer le projet **« Moteur REMI : saisie, suggestion, recettes »** et y placer, dans l'ordre des
vagues, les tickets ci-dessous. Aujourd'hui ils sont dispersés dans les bursts 06, 07, 08, 11, 12
et hors projet (REM-188 à REM-204, REM-211 à REM-213).

### 11.2 Fusions

| Ticket | Proposition | Raison |
| --- | --- | --- |
| REM-56 (lecteur unique des directives) | fusionner dans REM-212 | c'est le niveau 2 et 4 du protocole résolu |
| REM-63 (lecteur des objectifs) | fusionner dans REM-212 | c'est le niveau 4 du protocole résolu |
| REM-71 (jeûne dans la génération) | fusionner avec REM-69 en un ticket « Cadre du jour » | même fichier, même étape, mêmes tests |
| REM-149 (critères de la story 33) | fermer ; ajouter « aucune image n'atteint un modèle » aux critères de REM-213 | le stub est de l'ancien backlog markdown |
| REM-44 (question personnelle du praticien) | fermer comme doublon de REM-161 (validée) ; reporter dans REM-210 le seul critère non couvert : le dossier montre le texte de la question tel qu'il était à la réponse | même story 4, même fonction |

### 11.3 Tickets à compléter

| Ticket | Ajout |
| --- | --- |
| REM-110 | lire l'objectif calorique validé, pas l'estimation (commentaire de Morgane, REM-211) ; lire le protocole résolu |
| REM-91 | lire le protocole résolu (objectifs, préférences, REM-199) ; écrire le journal des étapes |
| REM-195 | contrôles 3, 4, 8 et 11 du §7 ; couverture des données |
| REM-202 | relecture à 100 % pour un profil à risque ; échantillon de 5 % sinon |
| REM-201 | 40 profils × 7 jours ; résultats enregistrés et comparés à la version précédente |
| REM-213 | dépend de REM-212 et du ticket de saisie normalisée |

### 11.4 Nouveaux tickets

| Proposé | Titre | Vague |
| --- | --- | --- |
| N1 | La saisie du patient est relue : extraction, liaison aux aliments, « J'ai compris », termes inconnus | 1 |
| N2 | Les valeurs CIQUAL portent leur état (traces, inférieur à, manquante) et un total porte sa couverture | 2 |
| N3 | Un jeu de pièges et un test par propriétés prouvent dans la CI qu'aucune exclusion ne passe | 2 |
| N4 | Les constantes de sécurité sanitaire ont leur source (cuisson, riz, grossesse) | 2 |
| N5 | Le questionnaire précise une allergie : criticité, diagnostic, tolérance aux traces | après accord de Morgane |
| N6 | Le profil à risque (grossesse, trouble alimentaire, rénal, ≥ 75 ans) est saisi par le praticien | 2 |

### 11.5 Ordre proposé

1. REM-211 (objectif calorique) — déjà en Triage, petit, débloque REM-110.
2. REM-212 (ce run).
3. N1, puis REM-213 et REM-200.
4. REM-193, REM-196, N2, N4, N6 (en parallèle), puis REM-194, REM-195, REM-69 fusionné, REM-110,
   N3.
5. REM-198, puis REM-91, REM-92, REM-80.
6. REM-201, REM-202, REM-203, REM-204.

REM-109 (écran de la répartition) reste dans le burst 06 : c'est un écran du praticien, sans
dépendance au moteur au-delà de ses valeurs validées.
