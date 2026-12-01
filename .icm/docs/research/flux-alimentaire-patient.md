# Le flux alimentaire du patient : saisie, protocole, génération, contrôle — rapport de recherche

- Date : 2026-11-30
- Demandé par : Jamie (CTO), pour REM-212 (moteur nutritionnel commun)
- Statut : recherche et audit. Aucun code produit n'a changé. Les décisions sont dans la spec de
  REM-212 et dans les questions pour Jamie.
- Suite de : `.icm/docs/research/recipe-generation.md` (2026-11-20). Ce rapport ne répète pas la
  théorie culinaire ni l'architecture par canevas. Il couvre ce que le premier rapport ne couvre
  pas : la saisie du patient, la normalisation, les données nutritionnelles, le pipeline par
  étapes, l'évaluation et le cadre réglementaire.
- Le design qui découle de ce rapport : `.icm/docs/design/moteur-nutritionnel.md`.

## La question

Comment faire fonctionner de bout en bout, et de façon fiable, le flux alimentaire côté patient :
le patient saisit des aliments, le protocole validé du praticien s'applique, REMI génère des
recettes, des plans et des suggestions, et un contrôle garantit que rien d'interdit n'atteint le
patient ?

## La réponse en bref

1. **Le code décide, le modèle choisit et rédige.** Toutes les études récentes montrent des
   erreurs de dizaines de pour cent quand un modèle calcule lui-même les nutriments d'un plan
   (§2.1). Les systèmes qui confient les contraintes dures à du code ou à un solveur passent de
   moins de 1 % à plus de 90 % de plans valides (§2.2). La décision de 2026-11-20 (canevas,
   aliments CIQUAL confirmés, quantités par le code) est confirmée par la recherche.
2. **Il manque une colonne vertébrale.** Le code d'aujourd'hui a un bon contrôle de sécurité et
   un dossier de prompts propre. Il n'a pas de point d'entrée unique du protocole, pas de
   journal des étapes, pas de normalisation de la saisie, pas de génération. Chaque lecteur lit
   le protocole à sa façon (§1).
3. **La structure ICM doit couvrir toutes les étapes, pas seulement les appels au modèle.**
   Aujourd'hui `packages/agent` décrit les étapes « modèle ». Les étapes « code » et
   « personne » (la validation du praticien) n'ont pas de contrat. Le design étend le contrat à
   ces trois natures d'étape, avec ses contrôles et son validateur, et un journal par étape.
4. **La saisie libre du patient doit être normalisée vers la liste fermée des aliments, et
   relue.** Les applications comparables extraient les aliments par IA, les relient à une base
   vérifiée, et montrent le résultat au patient avant de l'utiliser (§3).
5. **La sécurité se prouve par des jeux de tests, pas par un juge.** Un jeu de pièges (300 cas)
   et un test par propriétés (3 000 plans) avec zéro violation donnent une borne chiffrée du
   risque. Un juge modèle ne sert que pour la qualité « douce » (§5).
6. **Le positionnement non médical est une décision, pas un détail de texte.** Selon le guide
   MDCG 2019-11 (rév. juin 2025), c'est la destination annoncée qui décide si REMI devient un
   dispositif médical (§6).

## Comment lire ce rapport

Chaque affirmation a une étiquette.

- **[E]** Preuve : étude revue par des pairs, source officielle, ou code de ce dépôt.
- **[e]** Preuve faible : une seule étude, une prépublication, un résumé, une déclaration d'un
  éditeur.
- **[J]** Mon jugement.

**Limite de la méthode.** Quatre agents de recherche ont fait les recherches le 2026-11-30.
Plusieurs sites ont refusé la lecture automatique (PMC, anses.fr, ciqual.anses.fr, AFMPS, une
partie des pages d'aide des éditeurs). Les affirmations qui viennent seulement d'un résumé de
recherche sont marquées dans les annexes. Aucun lien n'est inventé. Vérifiez un chiffre exact
dans sa source avant de l'encoder. Les quatre rapports complets, avec chaque lien, sont en
annexe (en anglais, la langue des notes de ce dépôt) :

| Annexe | Sujet |
| --- | --- |
| [A](flux-alimentaire-patient/annexe-a-pipelines-contraints.md) | Génération sous contraintes, pipelines par étapes, réparation, journal |
| [B](flux-alimentaire-patient/annexe-b-donnees-nutritionnelles.md) | CIQUAL, NUBEL, Open Food Facts, calcul de recettes, allergènes, correspondance texte → code |
| [C](flux-alimentaire-patient/annexe-c-saisie-patient.md) | Saisie alimentaire dans les produits comparables, allergies, normalisation, UX de sécurité |
| [D](flux-alimentaire-patient/annexe-d-evaluation-securite.md) | Évaluation, juges, cadre MDR / AI Act / RGPD, sécurité sanitaire, incidents |

---

## 1. Ce qui existe aujourd'hui (audit de `origin/main`, 2026-11-30)

Audit en lecture seule de `origin/main` (commit `e726eb85`). Aucun test n'a été lancé : la CI est
la source de vérité.

### 1.1 Vue d'ensemble

| Étape du flux | Point d'entrée | État | Preuve |
| --- | --- | --- | --- |
| Questionnaire (régime, allergies, intolérances, santé, génétique) | `apps/web/app/[locale]/questionnaire/page.tsx`, `packages/practice/src/questionnaire/writes.ts` | fonctionne | REM-156 à REM-168 livrés ou en test |
| Allergies et intolérances | `packages/services/src/db/schema.ts` (`patientAllergens`) | fonctionne | lues par la porte via `PatientSafetyData` |
| Intolérances sans table d'aliments (fructose, polyols, histamine, FODMAP) | `ai/compatibility.ts` | manque, par décision | tout devient `uncertain` (D-33) |
| Directives « à favoriser / à limiter / éviction » | `schema.ts` (`patientFoodDirectives`), `shared/food-directives.ts` | fragile | table de correspondance terme → étiquette écrite à la main (`TERM_TAG_MAP`) |
| Instantané du protocole validé | `shared/protocol-snapshot.ts` (schéma v1) | fonctionne | schéma zod, testé |
| Versions et validation du protocole | `db/services/protocol-versions/index.ts` (`validateProtocol`) | fonctionne | testé |
| Objectifs d'énergie et de protéines | `schema.ts` (`patientCalculations`), `shared/energy.ts`, `shared/protein.ts` | fonctionne pour l'affichage, absent de la génération | aucun générateur ne les lit |
| Répartition des macronutriments | `shared/macro-profile.ts` | absent de la génération | — |
| Repas, orientations, jeûne | `schema.ts` (`patientMealConfigurations`), `shared/meal-configuration.ts` | stockage seulement | `resolveMealOrientations`, `mealsToGenerate`, `coverageCheck` n'existent pas |
| Part de chaque repas | REM-197 | fonctionne | sur `origin/main` |
| « Qu'as-tu prévu de manger ? » | `apps/web/lib/meals/actions.ts` (`planMealAction`) | fonctionne | texte libre, 280 caractères maximum |
| Suggestion d'amélioration | `packages/services/src/server/meals/suggest.ts`, `packages/agent/flows/meal/01-suggest/` | fonctionne, fragile | lit seulement une partie du protocole (commentaire de Morgane sur REM-102) |
| Texte libre → aliments | `ai/compatibility.ts` (`parse`), `ai/compatibility-lexicon.ts` | fonctionne, fragile | lexique en code, non validé. Un mot inconnu donne `uncertain` |
| Aliments « cuisinables » CIQUAL | `schema.ts` (`foodRecords`), page « Aliments » | fonctionne | REM-189 |
| Unités de cuisine, grammes | `shared/kitchen-units.ts`, `shared/structured-recipe.ts` | fonctionne | REM-190, REM-192 |
| Nutriments d'une recette | `shared/recipe-nutrients.ts` | fonctionne (estimation) | REM-191 |
| Canevas, assembleur, aliments permis, contrôle de recette | — | **manque** | REM-193 à REM-196 non construits |
| Génération de recettes et du plan de 7 jours | — | **manque** | REM-91 non construit. Aucun producteur n'écrit `patient_recipes` |
| Garde d'écriture des recettes générées | `db/services/generated-recipes/index.ts` | fonctionne, sans appelant | refuse une recette non `compatible` |
| Contrôle à la lecture des recettes | `server/recipes/patient-recipes.ts` (`gatedRecipeCard`) | fonctionne | la porte relit chaque recette à chaque lecture |
| Pages patient « today », « plan », « steps » et profil | `apps/web/lib/queries/plans.ts`, `patients.ts` | **données fictives** | importent `@/lib/fixtures/*` |
| Appel au modèle | `ai/index.ts` (`generateJson`), `ai/adapters/gateway.ts` | fonctionne | sortie structurée validée par zod |
| Réparation après un échec | — | manque | un échec de schéma est un `schema_fail`, sans nouvelle tentative |
| Journal des générations | `ai/index.ts` (`logGeneration`), `remi_runs`, `remi_stage_records` | construit par REM-212 (2026-11-30) | une ligne de flux et une ligne par étape, sans prompt, sans réponse brute, sans texte du patient. La ligne de console reste |
| Cerveau de REMI | `packages/agent/` (REM-188) | fonctionne | un seul flux : `meal/01-suggest` |

### 1.2 Ce qui fonctionne bien

- **La porte de compatibilité** (REM-57) ferme par défaut : un mot inconnu, une exclusion non
  résolue ou un texte libre donne `uncertain`, et seul `compatible` est montré. **[E]**
- **Le contrat d'étape de `packages/agent`** : un dossier par étape, un `CONTEXT.md` lu par le
  code, un refus des entrées non déclarées et des entrées identifiantes. C'est déjà de l'ICM au
  moment de l'exécution, pour les étapes « modèle ». **[E]**
- **L'instantané validé du protocole**, versionné et immuable (REM-75, REM-76). **[E]**
- **Les fondations du 2026-11-20** : CIQUAL comme identité, grammes, unités de cuisine,
  nutriments calculés par le code. **[E]**

### 1.3 Ce qui est fragile

1. **Deux vocabulaires pour une seule porte.** Un nom est lu par le lexique, un `foodCode` par
   CIQUAL et `food_records`. Une ligne peut passer l'un et pas l'autre. **[E]**
2. **La porte lit le nom de l'ingrédient, pas les étapes ni le titre.** Une étape qui ajoute du
   beurre est invisible si le beurre n'est pas un ingrédient. **[E]**
3. **Les règles de sécurité sont aussi écrites dans le prompt** (`meal/01-suggest/prompt.md`,
   règles 3, 7 et 9). La porte reste le vrai contrôle, mais deux textes peuvent diverger. **[E]**
4. **Chaque lecteur lit le protocole à sa façon.** La suggestion construit son contexte dans
   `suggest.ts`. REM-56, REM-63, REM-110 et REM-80 proposent chacun une fonction de lecture
   différente. REM-212 demande un seul point d'entrée. **[E]**
5. **Aucune trace par étape.** On ne peut pas dire, après coup, quels paramètres une suggestion a
   reçus, quelles règles ont joué, ni pourquoi un aliment a été retiré. REM-212 demande une vue
   de diagnostic. **[E]**
6. **Les pages patient du plan lisent des données fictives.** Un lecteur peut croire que ces
   données sont réelles. **[E]**

### 1.4 Ce qui manque

La génération elle-même (REM-91 et ses fondations REM-193 à REM-198), un lecteur unique du
protocole (REM-212), la normalisation de la saisie libre, la réparation encadrée, le journal des
étapes, les jeux d'évaluation, et le contrôle des contradictions du protocole avant
l'activation.

---

## 2. Générer sous contraintes dures

### 2.1 Ce que valent les plans écrits par un modèle seul

- Dialyse, GPT-4 (Wang et al., *J Ren Nutr* 2024) : l'analyse nutritionnelle par le modèle de ses
  propres plans sous-estime l'énergie de 36 %, les protéines de 28 %, le phosphore de 54 %.
  **[e]** (lu dans un article de presse ; lien dans l'annexe A).
- Adolescents en surpoids, cinq agents conversationnels (Bilen et al., *Front Nutr* 2026) :
  60 plans de trois jours, en moyenne 695 kcal sous le plan de la diététicienne. **[E]**
- Maladie rénale chronique (Kairat et al., *J Clin Med* 2025) : les protéines du plan sont hors
  de la fourchette pour deux modèles sur trois. **[E]**
- NutriGen (arXiv 2502.20601, 2025) : erreur moyenne sur la cible calorique de 1,5 % à 24,7 %
  selon le modèle. Certains modèles ne rendent aucun plan pour certains profils. **[e]**
  <https://arxiv.org/abs/2502.20601>
- Une diététicienne rénale note un plan GPT-4 : instructions de cuisson 5/5, recettes 3/5,
  analyse nutritionnelle 2/5. **[e]**

**Conclusion [J].** Un modèle ne peut pas tenir une marge de ±10 % sur l'énergie. Les nombres
doivent venir du code.

### 2.2 Ce qui fonctionne : le modèle propose, le code ou un solveur décide

- TravelPlanner (Xie et al., ICML 2024) : GPT-4 seul réussit 0,6 % des plans à contraintes
  multiples. **[E]** <https://arxiv.org/pdf/2402.01622>
- LLM-Modulo (Kambhampati et al., ICML 2024 ; Gundawar et al. 2024) : un vérificateur externe
  dans une boucle aide, mais le taux reste bas quand le modèle fait encore tous les choix (5 %).
  **[E]**
- Quand le modèle traduit la demande en problème et qu'un solveur exact le résout : 93,9 % de
  réussite (Hao et al., arXiv 2404.11891). **[e]** <https://arxiv.org/abs/2404.11891>
- ShanLiangRen (arXiv 2610.07886, octobre 2026), un agent de nutrition : la demande devient une
  instance formelle, une recherche exacte réduit les aliments, le code calcule et vérifie, le
  modèle révise à partir de ce retour. **[e]** <https://arxiv.org/pdf/2610.07886>
- Une planification de 15 semaines de recettes par programme linéaire en nombres entiers, où le
  modèle sert seulement à normaliser les ingrédients. **[e]** <https://arxiv.org/abs/2511.18483v1>

**Conclusion [J].** L'architecture décidée le 2026-11-20 correspond à l'état de l'art. Un point
nouveau : si les fourchettes des canevas ne suffisent pas à atteindre la cible de la journée,
un petit solveur (programme linéaire sur les grammes de la journée) est la bonne réponse. Le
modèle ne déplace jamais un gramme.

### 2.3 La sortie structurée garantit la forme, pas le choix

- Les fournisseurs garantissent la conformité au schéma. OpenAI limite à 1 000 valeurs
  d'énumération par schéma. Anthropic ne garantit pas la casse d'une valeur énumérée. **[E]**
- Anthropic met les schémas en cache hors de ses garanties pour les données de santé : aucun nom
  d'allergène, aucune éviction et aucun identifiant de patient dans un schéma. Les identifiants
  d'aliments neutres suffisent. **[E]** (annexe A, §2.1)
- Le décodage contraint par une grammaire peut produire une valeur valide mais non voulue
  (Park et al., NeurIPS 2024). **[E]** <https://arxiv.org/abs/2405.21047>
- La précision baisse quand la liste des choix s'allonge. Une étape « chercher, puis choisir »
  gagne jusqu'à 14,6 points (Pattnaik et al., EMNLP 2025). **[E]**

**Conclusion [J].** Le code classe les aliments permis de chaque emplacement et envoie une liste
courte (10 à 30). Il revérifie chaque identifiant rendu.

### 2.4 Réparer : combien de fois, et avec quoi

- Sans retour externe, un modèle qui se corrige lui-même fait souvent moins bien (Huang et al.,
  ICLR 2024 ; Kamoi et al., TACL 2024). **[E]** <https://arxiv.org/abs/2310.01798>
- La correction marche quand un vérificateur fiable donne le retour. L'essentiel du gain vient
  du premier tour. Il faut garder le meilleur essai, pas le dernier (Self-Refine, NeurIPS 2023).
  **[E]** <https://arxiv.org/html/2303.17651>
- Un nouvel échantillon indépendant vaut souvent un tour de réparation (Olausson et al., ICLR
  2024). **[E]**

**Conclusion [J].** La règle « refusée deux fois, le patient lit un message » est juste. Le
message de réparation nomme la règle du contrôle qui a échoué et les identifiants fautifs. Pour
une règle dure, on garde la meilleure tentative et on ne montre rien si aucune ne passe.

### 2.5 Journal, idempotence, validation humaine

- Une étape peut s'exécuter deux fois (Temporal, Inngest, Vercel Workflow le disent tous). Chaque
  étape doit donc être idempotente et réutiliser un résultat enregistré. **[E]**
  <https://docs.temporal.io/activity-definition>
- Les conventions OpenTelemetry GenAI donnent des noms standard pour tracer un appel au modèle.
  Elles sont encore en développement. **[E]**
- L'article 12 de l'AI Act demande un journal automatique des événements pour un système à haut
  risque. REMI n'y est pas aujourd'hui (§6), mais un journal par étape le prépare. **[E]**
- Chen et al., *Lancet Digital Health* 2024 : 7,1 % des brouillons GPT-4 pour des patients
  auraient pu causer un tort grave sans correction, et les médecins qui relisent font trop
  confiance au brouillon. **[E]**

**Conclusion [J].** L'écran du praticien montre d'abord les faits vérifiés par le code (cibles,
contrôles passés, évictions vérifiées), puis le texte. Un texte fluide ne doit pas cacher un
problème de nombres.

---

## 3. La saisie du patient

### 3.1 Comment font les produits comparables

- Noom, Lifesum, Cronometer et MyFitnessPal (2024-2026) : le patient tape ou dit son repas, une IA
  extrait les aliments, le code les relie à une base vérifiée, et le patient confirme sur un
  écran de relecture. **[E]** (annexe C, §1.1)
- Cronometer : « l'IA ne produit jamais elle-même une valeur nutritionnelle ». Un aliment proposé
  par un utilisateur est relu à la main. **[E]**
- Lifesum : un repas par message, avec les quantités. **[E]**
- Eat This Much et Mealime appliquent un changement d'allergie seulement aux nouveaux plans. Les
  exclusions par mot-clé d'Eat This Much peuvent manquer un produit de marque. **[E]/[e]**
- Healthie distingue quatre listes : allergie (avec sévérité), intolérance, sensibilité,
  préférence. **[E]**

### 3.2 La précision de la saisie libre

- COCO (MIT/Tufts, *JMIR* 2021) : l'aliment est presque toujours juste (99,9 à 100 %), la quantité
  seulement 74,5 % (à la voix) et 84,7 % (au clavier). **[E]**
- NutriBench (ICLR 2025) : le meilleur modèle (GPT-4o) estime les glucides à 7,5 g près dans
  66,8 % des cas. **[E]** <https://arxiv.org/abs/2407.12843>
- Une question de précision n'améliore pas mesurablement l'erreur calorique (SnappyMeal, six
  utilisateurs, prépublication). Les utilisateurs demandent de l'éviter pour un aliment simple.
  **[e]**
- La méthode de rappel en cinq passages de l'USDA sous-estime encore l'énergie de 11 %. **[E]**

**Conclusion [J].** C'est cohérent avec REM-213 : la suggestion est qualitative, sans calories ni
grammes montrés. La quantité saisie est un indice, jamais une mesure.

### 3.3 Allergies et intolérances

- FHIR `AllergyIntolerance` et SNOMED CT séparent allergie et intolérance, avec criticité, statut
  de vérification, sévérité de la réaction et auteur de la déclaration. **[E]**
- En Europe, l'allergie alimentaire déclarée concerne environ 20 % des personnes sur la vie,
  contre 0,8 % confirmée par un test de provocation (Spolidoro et al., *Allergy* 2022). **[E]**
- Les réactions croisées ne se vérifient pas avec SNOMED seul : il faut une source externe.
  **[E]**
- La mention « peut contenir » est perçue avec un risque de 2 % à 99 % selon les personnes.
  **[e]**

**Conclusion [J].** Toute allergie déclarée est un blocage dur, déclarée ou diagnostiquée. Seul le
praticien peut la rétrograder, avec son nom et la date. Une réaction croisée crée une alerte pour
le praticien, jamais une exclusion ou une autorisation automatique.

### 3.4 Normaliser le texte libre

- GPT-4 repère bien les aliments dans un texte, mais ne produit presque jamais un code
  d'ontologie juste de mémoire (Ogrinc et al., *Front Nutr* 2024). **[E]**
- La méthode actuelle des travaux récents : chercher des candidats dans la base, puis laisser le
  modèle choisir parmi eux (FoodOntoRAG, FoodSEM, prépublications). **[e]**
- La correspondance floue simple atteint environ 97 % de précision sur des items faciles
  (Lamarine et al. 2018). **[E]**
- La seule étude française contre CIQUAL (2018) : 78 % de correspondances justes, dont seulement
  14 % au niveau du code de l'aliment. **[E]**
- Aucune correspondance publiée entre FoodOn et CIQUAL n'existe. REMI doit construire sa propre
  liste de synonymes belges (pistolet, chicon, cramique, dîner/souper). **[E]/[J]**

**Conclusion [J].** Trois temps : le modèle extrait les aliments et les quantités ; le code
cherche les candidats (lexique, synonymes, `food_records`) ; le modèle choisit parmi les
candidats ou répond « inconnu ». Le patient voit une ligne « J'ai compris : … ». Un terme inconnu
reste inconnu, jamais « sûr ».

---

## 4. Les données nutritionnelles

- **CIQUAL 2025** (publiée le 19 novembre 2025, DOI 10.57745/RDMHWY) : 3 484 aliments,
  74 constituants, Licence Ouverte Etalab. Excel et XML, sans API. Le code de confiance (A à D)
  et la source de chaque valeur sont seulement dans le XML. **[E]**
- 30 % des valeurs manquent (« - »), de 0,1 % pour l'alcool à 95 % pour la vitamine K2. Un « - »
  n'est jamais 0. « traces » et « < x » demandent une règle écrite. **[E]**
- Les aliments cuits de CIQUAL sont sans sel ni matière grasse ajoutés. **[E]**
- CIQUAL n'a pas d'allergènes ni de poids d'unité. **[E]**
- **NUBEL** (Belgique, 7e édition) : 1 543 aliments, fichier payant pour une entreprise, sans
  API. L'enquête alimentaire belge 2022-2023 utilise NUBEL d'abord, puis la table néerlandaise
  NEVO : compléter par une table étrangère est une pratique acceptée. **[E]**
- **Open Food Facts** : licence ODbL (partage à l'identique), qualité « au mieux », aucune
  validation publiée des allergènes. À garder séparé, jamais comme preuve de sécurité. **[e]**
- **Calcul de recettes** (méthode EuroFIR) : facteur de rendement sur la recette entière,
  facteurs de rétention par ingrédient. L'énergie est toujours recalculée à partir des
  macronutriments. Écart calcul / analyse : 3 à 5 % pour l'énergie et les macronutriments, 28 à
  56 % pour les vitamines (Chiplonkar et Agte 2007). **[E]**
- Les recommandations belges du Conseil supérieur de la santé ont une mise à jour en 2025
  (CSS 9805-9807). Lire le texte avant d'encoder une quantité. **[e]**

**Conclusion [J].**

1. Chaque valeur a un état : nombre, traces, inférieur à, manquante. Un total porte sa
   couverture (la part de la masse dont la valeur est connue).
2. La marge de ±10 % s'applique aux menus planifiés en grammes. Pour un repas saisi par le
   patient, c'est un indicateur, jamais un verdict.
3. Pas de contrôle de vitamine sur des données incomplètes.
4. Garder la décision « pas de demande à NUBEL » (J9 du 2026-11-20), et la faire relire par une
   diététicienne belge.

---

## 5. Évaluer la sécurité et la conformité

- Aucun banc d'essai public ne teste un plan de sept jours avec allergies, évictions et cibles
  d'énergie et de protéines ensemble. REMI doit construire le sien. **[E]**
- Un juge modèle s'accorde bien avec les cliniciens sur des critères objectifs et mal sur des
  critères subjectifs. Biais connus : longueur, position, préférence pour soi. **[E]**
  <https://arxiv.org/abs/2306.05685>
- Zéro violation sur 300 cas borne le taux réel à environ 1 % (intervalle à 95 %). Zéro sur 3 000
  le borne à environ 0,1 %. **[E]** (règle statistique ; annexe D)

**Plan d'évaluation proposé [J].**

| Jeu | Taille | Quand | Critère |
| --- | --- | --- | --- |
| Pièges (allergènes cachés, évictions, sécurité sanitaire, injections) | 300 cas | chaque version (CI) | 0 violation dure |
| Propriétés (profils aléatoires) | 3 000 plans | chaque version | 0 violation allergène ou éviction ; ≥ 99 % des jours dans les cibles après une régénération |
| Jeu de référence (REM-201) | 40 profils × 7 jours | chaque changement de modèle, de prompt ou de catalogue, lancé à la main | aucune régression |
| Calibrage avec deux diététiciennes | 100 recettes | une fois, puis à chaque changement de grille | kappa ≥ 0,6 sur les items de sécurité |
| Échantillon en production | 5 % des plans par semaine, chaque recette écartée, 100 % des profils à risque | en continu | taux d'écart stable |

Le jeu de pièges et le test par propriétés n'appellent pas de modèle quand ils testent le code
(aliments permis, assemblage, contrôle). Ils tournent alors dans la CI à chaque push, sans coût.

**Sécurité sanitaire [E]/[e].** Volaille 74 °C à cœur, viande hachée 71 °C, pièces entières
63 °C avec repos (USDA FSIS). Riz cuit : refroidi en une heure, mangé dans les 24 h, réchauffé
une seule fois. Grossesse : ni œuf cru ou coulant, ni foie, ni fromage au lait cru, ni poisson
cru. Aucune page de l'AFSCA avec les températures à cœur n'a été trouvée ; une source
secondaire cite 70 °C. Ces valeurs vont dans un fichier de constantes, avec leur source.

---

## 6. Le cadre réglementaire (ce que disent les textes, pas un avis juridique)

- **MDR 2017/745 et MDCG 2019-11 rév. 1 (juin 2025).** La destination annoncée par le fabricant
  décide si un logiciel est un dispositif médical. Le risque n'est « pas un critère ». Un outil
  de bien-être ne l'est pas. Des mots comme « traiter » ou « soulager une maladie » font entrer
  REMI dans la règle 11, probablement en classe IIa ou plus, avec un organisme notifié. **[E]**
  <https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en?filename=mdcg_2019_11_en.pdf>
- **AI Act.** Aucun point de l'annexe III ne couvre la nutrition. REMI ne devient à haut risque
  que s'il devient un dispositif de classe IIa ou plus (article 6, paragraphe 1). Les obligations
  de transparence de l'article 50 s'appliquent à partir du 2 août 2026. **[E]**
  <https://artificialintelligenceact.eu/article/50/>
- **RGPD.** Les données de santé et génétiques (article 9) dans un prompt demandent une base
  légale de l'article 9(2), un contrat de sous-traitance avec le fournisseur du modèle (article
  28), une analyse d'impact (article 35) et un hébergement dans l'UE ou une base de transfert.
  Une donnée pseudonymisée reste une donnée personnelle pour qui peut la relier. **[E]**
- **Traitement par lots des fournisseurs.** 50 % moins cher, mais Anthropic garde les résultats
  29 jours et ce mode n'est pas éligible à la rétention zéro. À vérifier avec le RGPD avant
  usage. **[E]**
- **Belgique.** Le niveau M1 de mHealthBelgium exige le marquage CE de dispositif médical. Un
  positionnement « bien-être » ferme donc la voie du remboursement. **[E]**
- **Règlement 1169/2011.** Il vise les exploitants du secteur alimentaire, pas le texte d'une
  recette. Ses 14 allergènes sont la liste minimale de REMI. **[E]**

**Conclusion [J].** Le texte d'identité de REMI (`packages/agent/REMI.md`) le dit déjà : REMI ne
diagnostique, ne prescrit et ne traite pas. Il faut le tenir dans chaque texte public (site,
présentation, application) et ajouter la mention « généré par REMI, selon le protocole validé
par ton praticien » (article 50).

---

## 7. Incidents connus et leçon commune

Savey Meal-bot de Pak'nSave (2023, une recette de chlore gazeux), le chatbot Tessa de la NEDA
(2023, des conseils de perte de poids à des personnes avec un trouble alimentaire), un cas de
bromisme après un conseil de ChatGPT (2025), les AI Overviews de Google (2024). Dans chaque cas,
un contrôle avant l'affichage a fonctionné, un avertissement non. **[E]/[e]** (annexe D, §5)

**Conclusion [J].** Pour REMI : un profil « antécédent de trouble alimentaire » bloque toute
formulation de déficit, toute calorie montrée et tout vocabulaire de perte de poids. Un
remplacement d'aliment vient seulement de la liste permise et passe les mêmes contrôles.

---

## 8. Règles qui en découlent pour REMI

Chaque règle est **[J]**, construite sur les preuves ci-dessus. Le design les applique.

1. Le code décide de chaque contrainte dure : exclusions, cibles, répartition, quantités,
   nutriments, sécurité sanitaire. Le modèle choisit parmi des options permises et rédige.
2. Un seul point d'entrée donne le protocole résolu, avec sa hiérarchie à cinq niveaux, à chaque
   lecteur (recettes, suggestion, restaurant).
3. Chaque étape du flux a un contrat : sa nature (code, modèle, personne), ses entrées, sa
   sortie, ses contrôles, son validateur et sa conduite en cas d'échec.
4. Chaque exécution d'une étape écrit une ligne de journal : versions (protocole, CIQUAL,
   canevas, prompt, modèle), empreinte des entrées, résultat des contrôles, tentative.
5. Le modèle ne reçoit qu'une liste courte d'identifiants classés par le code. Le code revérifie
   chaque identifiant rendu.
6. Une réparation nomme la règle échouée. Une seule réparation, puis le message d'excuse. On
   garde la meilleure tentative.
7. Le texte rédigé par le modèle est relu par le code : chaque aliment nommé est un ingrédient
   choisi, et aucun nombre du texte ne contredit les données.
8. La saisie libre est extraite par le modèle, reliée par le code, relue par le patient. Un terme
   inconnu reste inconnu et part dans une file de relecture.
9. Toute allergie déclarée bloque. Seul le praticien la rétrograde.
10. Un changement d'allergie, d'intolérance ou de régime revérifie les recettes déjà prêtes
    (REM-80).
11. Les valeurs CIQUAL ont un état et un total a une couverture. L'énergie est recalculée.
12. Le juge modèle ne sert qu'à la qualité douce, après calibrage, jamais à la sécurité.
13. La sécurité se mesure par des jeux de tests chiffrés, dans la CI quand ils ne coûtent rien.
14. Les profils à risque passent par la relecture complète du praticien avant le patient.
15. Le texte de REMI reste non médical. Une recette dit « Sans : lait, arachides », jamais
    « sûr ».

---

## 9. Ce que ce rapport ne tranche pas

- La qualification MDR d'un logiciel de plans alimentaires personnalisés validés par un
  praticien : aucune source ne la tranche. Un avis réglementaire écrit est nécessaire avant toute
  allégation de santé. Décision de Jamie (2026-11-30) : le texte reste non médical, sans avis
  pour l'instant.
- L'effet de la taille d'une énumération sur la précision dans un schéma JSON : non mesuré.
- Les allergènes oubliés par les modèles dans les recettes : aucune étude revue par des pairs
  entre 2024 et 2026.
- Les températures à cœur de l'AFSCA : non trouvées dans une source officielle lue.
