# Patient food input, allergy intake and safety UX — research for REMI

Item: w-20261130-025. Date: 2026-11-30. Language: English.

**Labels.** [E] strong evidence (peer-reviewed study, standard, regulation, or the vendor's own documentation for a feature fact). [e] thin evidence (preprint, small sample, press release, third-party listing, or a claim seen only in a search summary). [J] my judgement.

**Source access.** "(fetched)" means I read the page text. "(search summary)" means the claim comes only from a search-engine summary of the page; I did not read the page. Some pages refused the fetch (PMC reCAPTCHA, MyFitnessPal support 403, Practice Better help 403, two 404s). I mark these.

**Injection note.** One SNOMED documentation result had embedded text that told the reader to make an HTTP request. I ignored it. It has no effect on this report.

---

## 1. How comparable products take patient food input

### 1.1 Consumer trackers

| Product | Input modes | Ambiguity handling | Allergy / dislike handling |
|---|---|---|---|
| MyFitnessPal | Search, barcode, Meal Scan (photo), Voice Log (Premium, English/US only) | Voice: app "will suggest matches"; user confirms. Meal Scan: user confirms foods and portions; search inside the scan flow when an item is not recognised | Not found |
| Cronometer | Search, barcode, Photo Logging, Voice Logging (Gold) | AI identifies foods, then matches to a verified database; "The AI never generates a nutrition number itself"; user reviews "before anything gets logged" | Not researched in depth |
| Noom | Photo, voice, typed "Describe Meal" | Meal Review screen with item swap to "suggested alternates"; no clarifying questions documented; tips ask the user to list each item with a portion | Not found |
| Lifesum | Photo, voice, text chat, barcode (multimodal tracker, Feb 2025) | "AI estimates portion sizes based on your input"; vague entries ("a salad") give less precise results; edits in plain language ("replace rice with quinoa") | Has allergy settings; a help article for allergies that cannot be added exists (404 on fetch) |
| Lose It! | Search, barcode, Snap It (photo), Say It (voice) | Matches spoken description against a food database | Not found |
| Foodvisor (FR) | Photo, barcode | Not confirmed; voice logging claims conflict between sources | No allergy feature found |
| Yazio, Fooducate | Search, barcode, photo (Yazio) | No source found on text logging | Not found |

Evidence:
- [E] MyFitnessPal Voice Log suggests matches from what the member says; English and US only. Search summary of the vendor press release and blog: https://prnewswire.com/news-releases/say-it-log-it-myfitnesspal-unveils-voice-log-302329040.html ; support page refused fetch (403): https://support.myfitnesspal.com/hc/en-us/articles/30332897072269-Voice-Logging
- [E] MyFitnessPal Meal Scan: photo logs several items at once; search inside the scan flow for items it does not recognise (search summary): https://blog.myfitnesspal.com/meal-scan/
- [E] Cronometer: AI only identifies foods; nutrition values come from a verified, lab-analysed database; "the last word on accuracy stays yours"; user-submitted foods are "reviewed by hand by a member of our nutrition data team" (fetched): https://cronometer.com/blog/technology-changes-responsibility-doesnt-why-cronometers-approach-to-ai-starts-with-people-not-technology/
- [E] Noom Describe Meal: type or speak, then a Meal Review page with a swap icon for alternates; tips: list each ingredient and portion, "2 cups of spinach" beats "some spinach", include brands (fetched): https://www.noom.com/support/using-the-app/logging-and-tracking/food-and-water/2025/10/how-to-log-meals-using-photo-voice-or-text/
- [E] Lifesum: "Log one food or meal per message", include quantities and units; portion inferred from input; vague input less precise; plain-language edits (fetched): https://help.lifesum.com/en/article/ai-tracking-explained-15sw7rk/
- [e] Lose It! claims 6% greater weight loss and 3.5x faster logging with AI logging. Company internal data, press release only, method not described (search summary): https://www.newswire.com/news/lose-it-finds-ai-powered-logging-boosts-weight-loss-success-and-22557702
- [e] Foodvisor: photo and barcode confirmed by App Store listing; voice logging claims conflict (a competitor blog says no, a directory says yes) (search summary): https://apps.apple.com/app/id1064020872
- [J] The common pattern in 2024–2026 consumer apps: free text or voice → AI parse → match to a curated database → mandatory user review screen with swap and portion edit. None of the documented flows asks clarifying questions before the review screen; they push the correction to the user after the parse.

### 1.2 Meal planners (recipe output)

- [E] Eat This Much: exclusions are keyword matches against recipe title and ingredients; apply to new plans only; "Recurring Foods" override exclusions; keyword exclusions "may not apply to all branded food ingredients"; no allergy-specific disclaimer (fetched): https://help.eatthismuch.com/help/how-do-i-exclude-gluten-dairy-or-other-foods-i-dont-like-slash-want-to-avoid
- [e] Mealime: 10 selectable allergens; changes apply only when a new meal plan is created (search summary; support pages 404 on fetch): https://support.mealime.com/article/59-choose-your-allergies-and-restrictions
- [e] Jow (FR): profile holds diet, ingredients to avoid, dislikes and allergies; mechanism (hide vs flag) not documented in sources found (search summary): https://jow.com/help/6780cc870f65ba1290f805fd/6405785
- [J] Two failure modes are visible in vendor docs: (a) keyword matching misses derived ingredients and branded products; (b) a profile change does not reach plans already generated. REMI must avoid both.

### 1.3 Practitioner–patient platforms

- [E] Healthie models four separate lists: Allergies (allergen, reactions, severity unknown/mild/moderate/severe; types food, drug, environmental, pet, latex), Food intolerances, Food sensitivities (both: item + reactions, no severity), Food preferences (Like/Dislike). Providers enter data; clients supply it through intake forms that populate the profile; last-modified date shown (fetched): https://help.gethealthie.com/article/541-client-allergies-sensitivities-and-food-preferences
- [e] Healthie food journal is photo-based; providers are notified of new entries and comment on them (search summary): https://www.gethealthie.com/blog/photo-food-logging-a-pictures-worth-a-thousand-nutrients
- [e] Practice Better Food & Mood Journal: client logs by search, free-form entry, photo (with a description), custom food or recipe; practitioner comments or reacts; targets can be set (search summary; help page 403): https://help.practicebetter.io/hc/en-us/articles/360048777452-Using-the-Food-Mood-Journal
- [E] That Clean Life (practitioner meal planner): practitioner filters recipes with tags ("nutfree", "legumefree") and an "Exclude ingredients" box; a "Suggestions" toggle replaces several specific exclusions with one tag. The page does not explain how tags are assigned to ingredients and has no allergen safety caveat (fetched): https://blog.thatcleanlife.com/filtering-enhancements/
- [e] Nutrium: ready-to-choose fields for intolerances, allergies and diet types on the practitioner side; patient app shows the plan, recipes, grocery list, food diary and messaging; no source confirms patient self-entry of allergies (search summary, mostly third-party listings): https://nutrium.com/blog/funcionalidades/
- [J] Role split in clinical tools: the practitioner owns the allergy record and the plan; the patient supplies data (forms, journal) and receives the validated plan; the practitioner reviews journal entries asynchronously. This matches REMI's protocol-validation model.

---

## 2. Evidence on food logging accuracy and burden

### 2.1 Free text and voice

- [E] COCO (MIT CSAIL/Tufts, JMIR 2021): spoken vs typed logs mapped to food composition data. Food code correct in the default option: 100% spoken, 99.9% typed. Amount correct: 74.5% spoken vs 84.7% typed. No significant difference vs 24-h recalls for macronutrient percentages over 5 days. Small study by the developers (search summary; PMC page blocked by reCAPTCHA): https://www.jmir.org/2021/12/e26988/
- [e] Earlier COCO abstract: top-1 food recall 93.0%, top-1 quantity recall 86.9% (search summary): https://people.csail.mit.edu/korpusik/nutrition2019_korpusik.pdf
- [J] The weak point of free text is quantity, not food identity. Expect identity to be largely solved and portions to be the main error.

### 2.2 LLM-based estimation from text

- [E] NutriBench (ICLR 2025): 11,857 human-verified meal descriptions from 11 countries; 12 LLMs. Best: GPT-4o with chain-of-thought, Acc@7.5 g carbs 66.82%, MAE 8.61 g. Average across models: 43.24% (base), 47.46% (CoT). On a 72-query subset, nutritionists without lookup: 42.45%; GPT-4o CoT: 60.56%. Natural servings ("a bowl") gave higher error than metric servings for most models. RAG gave only minor gains; CoT alone beat RAG+CoT on natural-serving queries. High-error meals had more items (2.13 vs 1.81) (fetched): https://arxiv.org/html/2407.12843v6
- [E] Hoang et al., JAMA Network Open (Dec 2023): ChatGPT-3.5 and -4 vs nutritionists on 222 food items; energy within ±10% for about 35–48% of items; GPT-4 overestimated protein; could not give accurate household units (search summary of news coverage; paper not fetched): https://cm.healio.com/news/primary-care/20240103/ai-shows-potential-in-providing-nutritional-information-researchers-find
- [e] Text-only LLM on NHANES 24-h recalls (11,281 adolescents, preprint 2025): vanilla LLM energy MAE 652.08 (kcal); CoT + parameter-efficient fine-tuning made predictions accurate (search summary): https://arxiv.org/abs/2509.13268
- [E] ChatGPT-4 on 38 meal photos vs 7 dietitians (Nutrients 2025): ICC 0.31–0.67; good at identifying foods and small portions, poor for medium/large portions and nutrient content (search summary): https://mdpi.com/2072-6643/17/4/607
- [e] ChatGPT zero-shot entity linking to ontology identifiers "falls drastically" (Frontiers in Nutrition 2024, search summary): https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2024.1429259/full
- [J] A general LLM is good enough to parse "un croque-monsieur et une salade" into items, but must not be the source of nutrient numbers or of the food identifier. Use it to extract, then match against a closed list.

### 2.3 Clarifying questions

- [e] SnappyMeal (arXiv 2025, n=6 completers, 3 weeks): every log got LLM follow-up questions (34.3% about quantity, 31.8% food detail, 20.1% preparation, 12.4% share eaten). On a 100-image subset, follow-ups did **not** improve calorie MAE (161.82 with vs 148.88 without); authors cite ambiguous human answers. Users found questions relevant but not easier; asked to skip them for simple foods ("a banana"); text loggers got questions "phrased for photo input". 20.7% of logs edited (fetched): https://arxiv.org/html/2511.03907v1
- [e] A CVPR 2026 workshop agentic system generates clarifying questions on ingredients, portion and hidden preparation; justifies portion questions because portion is the largest calorie error (search summary, results not read): https://openaccess.thecvf.com/content/CVPR2026W/MTF/supplemental/Bhatambarekar_An_Agentic_Vision-Language_CVPRW_2026_supplemental.pdf
- [J] No controlled evidence found that clarifying questions improve accuracy. The evidence leans the other way for burden. Ask at most one question, only when the answer changes the suggestion or the safety verdict.

### 2.4 Structured recall method, under-reporting, portion aids

- [E] USDA AMPM (5 passes: quick list, forgotten foods, time/occasion, detail, final review) vs doubly labelled water, n=524: energy under-reported by 11% overall; <3% in normal-weight subjects; highest in obese subjects. Moshfegh et al., AJCN 2008;88(2):324–332 (fetched abstract record): https://agris.fao.org/search/ru/records/65df9094b766d82b18027a17
- [E] AMPM structure and the forgotten-foods probe (search summary): https://pmc.ncbi.nlm.nih.gov/articles/PMC8726032
- [e] ASA24 replaces food models with digital portion images; a 2016 trial suggests images may reduce portion misestimation (search summary): https://pmc.ncbi.nlm.nih.gov/articles/PMC5118765
- [e] Intake24 (self-completed multiple-pass, open source) claims data quality similar to interviewer recalls (vendor claim, search summary): https://intake24.abudhabi.nyu.edu/info/features

### 2.5 Adherence and burden

- [e] Scoping review (JMIR mHealth 2026): MyFitnessPal self-monitoring fell from 5.4 to 1.4 days/week between weeks 4 and 12 (search summary): https://mhealth.jmir.org/2026/1/e64139/PDF
- [e] Two 6-month RCTs: fewer than half of participants still tracked after week 10 (search summary): https://pubmed.ncbi.nlm.nih.gov/31155473/
- [e] Burden reduction options in reviews: digital recording, smaller monitoring scope, photo features; monitoring only specific food types reduces labour (search summary): https://pmc.ncbi.nlm.nih.gov/articles/PMC8928602
- [J] REMI asks for one meal's plan, not a full diary. This is a reduced-scope design, which the burden literature supports. Keep it to one input and one answer.

---

## 3. Allergy and intolerance intake design

### 3.1 Regulation: EU 14 allergens

- [E] Regulation (EU) No 1169/2011 Annex II lists 14 substances or products causing allergies or intolerances: cereals containing gluten (exhaustive list: wheat incl. spelt and khorasan, rye, barley, oats, hybrids; with listed exceptions such as wheat-based glucose syrups), crustaceans, eggs, fish, peanuts, soybeans (except e.g. fully refined soybean oil), milk, nuts (exhaustive list), celery, mustard, sesame, sulphur dioxide/sulphites >10 mg/kg or 10 mg/l, lupin, molluscs. "Egg" covers eggs of all farmed birds; "milk" covers milk of farmed animals. The exhaustive-list and exception wording was confirmed in search summaries of the UK legislation copy and EU guidance; the full list is standard but I did not read the EUR-Lex text: https://www.legislation.gov.uk/eur/2011/1169/annex/II and https://farrp.unl.edu/farrp-resources/regulatory/european-union
- [J] The 14 are the minimum, not the full scope: peach, kiwi, other fruits (pollen-related) are common outside the list (see 3.3).

### 3.2 Self-reported vs diagnosed

- [E] Europe meta-analysis (Allergy 2022, Spolidoro et al.): self-reported food allergy lifetime 19.9%, point 13.1%; food-challenge-positive 0.8% (search summary): https://eprints.soton.ac.uk/472056/
- [E] Cow's milk: self-reported lifetime 5.7% vs challenge-verified 0.3%; egg 2.4% vs 0.8% (2023 update, search summary): https://pubmed.ncbi.nlm.nih.gov/37405695
- [J] Most self-reported "allergies" in REMI's intake will not be confirmed allergies. The questionnaire must record the basis (diagnosed by a doctor / test / suspected) but the app must still enforce every declared allergy as hard. The practitioner, not the app, decides to downgrade one.

### 3.3 Cross-reactivity

- [E] EAACI 2015 position paper on food allergy due to cross-reactions with inhalant allergens: reactions can occur at first consumption of a cross-reactive food (search summary): https://pubmed.ncbi.nlm.nih.gov/26095197/
- [e] Birch pollen (Bet v 1) cross-reacts with apple, stone fruits, celery, carrot, hazelnut, soy; cross-reactive IgE does not always mean clinical allergy (search summary of reviews): https://pubmed.ncbi.nlm.nih.gov/12023194/
- [E] SNOMED CT allergy guide: "an external knowledge source outside of SNOMED CT is required for reliable cross reactivity checking" (search summary of SNOMED docs): https://docs.snomed.org/implementation-guides/allergy-implementation-guide/5-implementation-considerations/5.2-enabling-clinical-decision-support
- [J] REMI must not infer cross-reactive exclusions on its own. It may prompt the practitioner ("birch pollen allergy declared: review apple, hazelnut, celery?") and let the practitioner decide.

### 3.4 Precautionary "may contain" labels

- [E] FSA/FSANZ literature review: consumers find PAL unclear and confusing; ignoring PAL depends on risk perception (search summary): https://www.food.gov.uk/research/food-allergy-and-intolerance-research/consumers-and-allergen-labelling-literature-review
- [e] Holleman et al. 2021 (96 consumers): risk estimates for "may contain" ranged from 2% to 99% (search summary): https://pmc.ncbi.nlm.nih.gov/articles/PMC8519062
- [J] Ask "trace / may contain" tolerance per allergen (avoid traces: yes/no). It is a practitioner-validated field, because patients vary widely and the statement itself carries no reliable risk.

### 3.5 Clinical data models

- [E] FHIR R5 AllergyIntolerance (fetched): `type` allergy | intolerance (omit when unknown; "not a proxy for seriousness"); `category` food | medication | environment | biologic; `criticality` low | high | unable-to-assess (worst future harm, situation-agnostic); `clinicalStatus` active | inactive | resolved; `verificationStatus` unconfirmed | presumed | confirmed | refuted | entered-in-error; `reaction.substance`, `reaction.manifestation` (1..*), `reaction.severity` mild | moderate | severe (per event); `participant.actor` records who asserted it (patient, practitioner…); `code` can carry "No known allergy". Dietary preferences are not in scope; NutritionOrder can reference an AllergyIntolerance: https://hl7.org/fhir/AllergyIntolerance.html
- [E] SNOMED CT: "Allergy to X" is a disposition (propensity) with Causative agent = a Substance (substances preferred over products); intolerance uses "Associated with" instead (search summary): https://docs.snomed.org/implementation-guides/allergy-implementation-guide/3-allergy-content-in-snomed-ct
- [E] Healthie's four-list model (allergy with severity / intolerance / sensitivity / like-dislike) is a working product form of the same split (fetched, see 1.3).
- [J] Keep three tiers with different enforcement: **allergy** (hard block, criticality, verification, traces), **intolerance** (block or threshold, practitioner-set, e.g. lactose amount), **preference/avoidance** (soft, can be overridden by the practitioner). Never mix them in one free-text field.

### 3.6 Diet history questionnaires

- [E] No gold standard exists for validating FFQs; FFQs rank people better than they measure absolute intake (search summaries): https://www.cambridge.org/core/journals/public-health-nutrition/article/development-validation-and-utilisation-of-foodfrequency-questionnaires-a-review/463EFE9970053E8BD922CC88F52E6244 and https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3261099/
- [e] Self-administered FFQ vs interviewer diet history, n=203: broadly similar validity vs 7-day record (search summary): https://einstein.elsevierpure.com/en/publications/dietary-assessment-in-epidemiology-comparison-of-a-food-frequency-2/
- [e] Nutritionist review of a self-administered FFQ with follow-up probes improved data quality (search summary): https://core-prod.cambridgecore.org/core/services/aop-cambridge-core/content/view/5C8A66E15D439E20F19691A561AD4524/S1368980099000750a.pdf/does_nutritionist_review_of_a_selfadministered_food_frequency_questionnaire_improve_data_quality.pdf
- [e] FFQs are sensitive to local diet and culture (search summary): https://www.emro.who.int/emhj-volume-26-2020/volume-26-issue-9/comparison-of-validity-of-the-food-frequency-questionnaire-and-the-diet-history-questionnaire-for-assessment-of-energy-and-nutrients-intakes-in-an-iranian-population.html
- [J] REMI's preparatory questionnaire is a screening and preference tool, not a validated FFQ. Do not present nutrient estimates from it. Its value is the structured restriction profile plus flags for the practitioner to probe in the first consultation, which matches the "nutritionist review" finding.

---

## 4. Input normalisation

- [e] FoodOntoRAG (arXiv, March 2026): retrieve candidate FoodOn classes, an LLM chooses with evidence from labels, synonyms, definitions; reports up to 98% F1 on food entity linking to FoodOn, SNOMED CT and Hansard; handles ontology updates without retraining (search summary, preprint): https://arxiv.org/abs/2603.09758
- [e] FoodSEM (arXiv 2025): fine-tuned open LLM for food entity linking to FoodOn, SNOMED CT, Hansard (search summary): https://arxiv.org/html/2509.22125v1
- [e] Decompose-then-match (CEUR workshop): split complex terms ("fried onion") into base food + process modifier, then match (search summary): https://ceur-ws.org/Vol-4293/paper22.pdf
- [e] NutriRAG: retrieval-augmented LLM classification of raw diet-app text (search summary): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11957177/
- [E] Cronometer production pattern: AI identifies, database supplies values, user reviews, new user-submitted foods go to a human review queue (fetched, see 1.1).
- [E] Ciqual (ANSES, France): free French food composition table, latest version 3,484 foods and 74 constituents; includes composed dishes ("plats") (search summary): https://www.anses.fr/fr/content/la-table-de-composition-nutritionnelle-du-ciqual
- [E] NutriBench: error rises with number of items; CoT reduces it (fetched, see 2.2).
- [J] Mixed dishes: treat "un croque-monsieur" or "une salade niçoise" as a dish entity with a **canonical recipe** (ingredient list + allergen set) in REMI's own closed list. For allergen checks, always expand to ingredients; for the suggestion, the dish level is enough. When a dish has variants that change allergens (niçoise with or without anchovy/egg; croque with béchamel), the canonical recipe must take the superset of allergens (worst case), not the most common version.
- [J] Unknown terms (brand names, regional Belgian words such as "pistolet", "boulettes", "chicons au gratin") go to a review queue; until a reviewer maps them, the app must treat them as "unknown" and must not claim they are safe.
- [J] I found no published crosswalk from FoodOn to Ciqual or to the Belgian table; REMI would build its own map.

---

## 5. Safety UX

- [E] Pak'nSave Savey Meal-bot (NZ, Aug 2023): an LLM recipe generator produced a recipe that would make chlorine gas; the disclaimer said recipes are not reviewed by humans and there is no guarantee they are "suitable for consumption"; the fix was to restrict input to edible ingredients (search summary of news coverage): https://www.theregister.com/2023/08/11/supermarket_reins_in_ai_recipebot
- [E] Eat This Much documents limits of its exclusion (branded foods), but no allergy-specific warning (fetched, see 1.2).
- [E] That Clean Life filter page has no allergen safety caveat (fetched, see 1.3).
- [e] Meal-kit services (Marley Spoon, Simmer) state they "cannot guarantee against cross-contamination" and advise caution for severe allergies (search summary): https://support.marleyspoon.com/hc/en-us/articles/360001910135-Can-I-still-order-if-I-have-a-specific-food-allergy-e-g-gluten-dairy-nuts
- [E] Cronometer: "The AI never generates a nutrition number itself"; Crono Coach is "not making a call about your health" (fetched).
- [J] No product I found states "this recipe is safe for your allergies". They state what was filtered ("free of: milk, peanuts") and disclaim the rest. That is the correct pattern: claim the check that was done, not safety.
- [J] Uncertainty behaviour in good systems is: fall back to the user review screen, or to "unknown". Nobody documented a refusal flow for food input; REMI needs one for the allergy case.

---

## Implications for REMI

1. **Food input stays free text, one meal per entry.** Parse it with an LLM into items + quantities, then link each item to REMI's closed food list by retrieval + LLM choice. The LLM never produces a food identifier or an allergen fact that is not in the list. [E: Cronometer, NutriBench, Frontiers 2024]
2. **Show the parse back to the patient in one line before the suggestion** ("J'ai compris : croque-monsieur, salade verte, un yaourt"), with a tap to correct. Every comparable product has a review step. [E: Noom, Cronometer, MyFitnessPal]
3. **Ask at most one clarifying question, and only when the answer changes the suggestion or the allergy verdict.** Never ask about portions for a single simple food. Default to a standard portion and say so. [e: SnappyMeal; J]
4. **Do not show calories or nutrient numbers from free text.** Free-text portions are the main error (COCO amount accuracy 74.5–84.7%; best LLM 67% within 7.5 g carbs). The suggestion is qualitative. [E]
5. **Mixed dishes map to a canonical recipe in REMI's list; allergen checks run on the expanded ingredients with the worst-case variant.** [J]
6. **Unknown terms are "unknown", never "safe".** They go to a review queue (operator or practitioner). If an unknown item is in a meal of a patient with a declared allergy, the answer says the item could not be checked. [E: Cronometer review queue; J]
7. **Three tiers in the questionnaire and the data model: allergy, intolerance, avoidance/preference.** Store allergy in a FHIR-compatible shape: substance (EU 14 list + "other" free text that a practitioner maps), criticality, verification basis (diagnosed / tested / suspected), reaction, traces tolerance, asserter. [E: FHIR, SNOMED, Healthie]
8. **Enforce every declared allergy as a hard block, whether self-reported or diagnosed.** Only the practitioner can downgrade or refute one, and the change is recorded with name and date. Self-report overstates true allergy about 10x+ in Europe, but the app must not be the one to decide. [E: Spolidoro 2022; J]
9. **Ask "traces / may contain" tolerance per allergen**, with "avoid traces" as the default for any allergy marked high criticality or unknown. [E: FSA review; J]
10. **Cross-reactivity: prompt the practitioner, never auto-exclude or auto-allow.** A declared birch-pollen allergy creates a review prompt for apple, hazelnut, celery, carrot, stone fruit. [E: EAACI, SNOMED guide]
11. **Re-check the weekly plan every time the restriction profile changes**, and block delivery of any already-generated recipe that now conflicts. Competitors apply changes to new plans only. [E: Eat This Much, Mealime]
12. **Recipe safety text states the check, not safety:** "Sans : lait, arachides (selon ton profil validé par <praticien>)". Never "sans danger" or "sûr pour toi". Add the cross-contamination limit once in the plan, not on every card. [J; e: meal-kit disclaimers]
13. **The improvement suggestion must pass the same allergy filter as the recipes.** A suggestion of a swap food is a recommendation; it is checked against the full profile before display. If the check cannot complete, show no suggestion and say so. [J; E: Pak'nSave]
14. **The practitioner sees the restriction profile and each unknown term in the protocol view before validation**, with the patient's own words next to the mapped entity. This is where the questionnaire is "reviewed", which is what raises its data quality. [e: nutritionist FFQ review; J]
15. **Use Ciqual (and the Belgian table if licensed) as the composition reference; build REMI's own term map for Belgian French food words.** No ready crosswalk exists. [E: ANSES; J]
