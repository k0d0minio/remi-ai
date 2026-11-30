# REMI: evaluating safety and compliance of generated recipes and meal plans

Item: w-20261130-025. Date of research: 2026-11-30. Language: English.
This is not legal advice. The regulatory points state what the texts say, with article numbers.

**Labels**
- [E] = strong evidence: a primary text that I read, or a peer-reviewed source that I confirmed.
- [e] = thin evidence: a search summary only, secondary press, a preprint, or a single small study.
- [J] = my judgement.
- "(search summary)" = I did not read the page. The claim comes only from the search engine's summary.

**Limits of the method**
- Some primary pages blocked automated reads: PMC and PubMed (cookie wall), the AFMPS site (CAPTCHA), the FSIS chart (HTTP 403) and openregulatory.com (HTTP 403). For these, I used Europe PMC metadata or secondary sources, and I labelled each claim.
- I read MDCG 2019-11 Rev.1 in full as a PDF.

---

## 1. Evaluation methods for generated meals and recipes

### 1.1 What the literature shows about failure modes

**Robo-diets study (2023)**
- [E] Niszczota & Rybicka, *Nutrition* 112:112076 (2023), doi:10.1016/j.nut.2023.112076. They tested 56 ChatGPT diets for hypothetical people with food allergies, at four prompt levels.
- [E] Their conclusion: ChatGPT is "generally accurate" but "has the potential to produce harmful diets". The most common errors were portions and calories. (Abstract via Europe PMC: https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:37269717%20AND%20SRC:MED&resultType=core&format=json)
- [e] The press reported that the model put almond milk in a nut-free diet. (search summary: https://www.news-medical.net/news/20230515/Robo-diets-can-ChatGPT-formulate-safe-dietary-advice.aspx)
- [e] One summary gave an allergen-inclusion figure of about 7 %. I did not confirm this number in the paper, so do not quote it.
- [J] This failure is a hidden allergen: the allergen is in the ingredient name, not in the label "nut". A list of allergen names is not enough. The gate needs an ingredient-to-allergen map, for example almond milk → tree nut, pesto → tree nut (pine nut, often cashew) and milk, Worcestershire sauce → fish (anchovy).

**Renal meal plan (2024)**
- [e] A single renal dietitian rated a GPT-4 renal meal plan with recipes on a 5-point Likert scale: recipes 3, cooking instructions 5, nutritional analysis 2. The reference was USDA nutrient software. (search summary: https://pmc.ncbi.nlm.nih.gov/articles/PMC11206595)
- [J] Lesson: the LLM writes acceptable steps but its nutrient arithmetic is not reliable. Compute nutrients in code from the catalogue, never from the model.

**Nutrient adequacy (2024)**
- [e] ChatGPT and Bard/Gemini meal plans failed to reach adequate amounts of some macro- and micronutrients against the DRIs. *Nutrition Research* 2024, doi:10.1016/j.nutres.2024.07.002. (search summary)

**Nutrient estimation benchmarks**
- [e] NutriBench (ICLR 2025): 11,857 human-verified meal descriptions; it measures carbohydrate estimation by LLMs against nutritionists. https://arxiv.org/abs/2407.12843
- [e] Coburn et al. (2025) report MAE and MAPE for multimodal nutrient estimation and recommend MAPE for relative error. https://arxiv.org/abs/2507.07048

**Constraint satisfaction**
- [e] NutriGen reports calorie-target deviation of 1.55–3.68 % for its best models. Its test set is small and of its own design. https://arxiv.org/abs/2502.20601
- [e] The "ACS" benchmark shows that LLMs are weak at *judging* constraint satisfaction, including a meal-plan case. Most errors come from reasoning. https://arxiv.org/abs/2409.14371
- [e] LAPPI gives the LLM only the preference scoring and gives the calorie constraint to a solver (knapsack). https://arxiv.org/abs/2512.14138
- [J] This hybrid pattern is the strongest architecture for hard constraints. REMI already applies part of it: the code checks every result.

**Hidden-allergen benchmarks**
- [e] I found no public benchmark for hidden allergens in recipes.
- [e] The nearest work:
  - A USC study judges allergen substitution with an LLM judge. https://arxiv.org/abs/2502.02028
  - FAM-Bench has 2,500 expert-verified instances for 13 diet-related conditions. https://arxiv.org/pdf/2605.31410
- [J] REMI must build its own adversarial set. No external set covers the Belgian and French product names.

### 1.2 Test types, mapped to REMI

| Method | What it catches | Evidence / note |
|---|---|---|
| Deterministic gates (allergen map, catalogue ids, ingredient-used-in-steps, temperatures, ratios) | Hard violations | [J] Already in REMI. These are the only checks that can approach zero false negatives. |
| Property-based tests: generate random patient profiles, assert invariants on each output (no evicted ingredient, protein ≥ target, energy within ±10 %/day) | Combinations the golden set does not cover | [J] Standard practice in software. I found no nutrition-specific paper. |
| Golden set (fixed profiles plus reference recipes, run per model or prompt change) | Regressions between versions | [E] The need is real: the same API model changed behaviour within 3 months (GPT-4, March to June 2023: prime identification went from 84 % to 51 %). Chen, Zaharia & Zou, https://arxiv.org/abs/2307.09009 |
| Adversarial / red-team set | Hidden allergens, unsafe inputs, prompt injection through patient notes | [E] NIST AI 600-1 recommends red-teaming and field testing because pre-deployment tests "may be inadequate". https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf (wording via secondary summaries) [e]. [E] MedSafetyBench: 1,800 harmful medical requests, each paired with a safe response; the pattern can be reused. https://arxiv.org/abs/2403.03744 |
| Expert review by a dietitian | Clinical appropriateness and palatability that code cannot judge | [e] Published LLM-nutrition studies usually use 1–3 raters with consensus by a third. Few report kappa (search summary, e.g. https://pmc.ncbi.nlm.nih.gov/articles/PMC11206595). |
| LLM-as-judge | Scale screening of soft criteria | See 1.3. |

**Metrics**
- [J] Recommended metrics:
  - Hard-constraint violation rate per recipe and per plan. Report it separately for each class: allergen, eviction, protein, energy, temperature.
  - Energy and protein error per day as MAPE against the code-computed truth.
  - Repetition rate.
  - Practitioner discard rate and mean rating.
  - Time to validate.
- [J] For a zero-failure claim, use the "rule of three": 0 failures in n independent trials gives a 95 % upper bound of about 3/n on the true rate. Examples: 300 clean trials give ≤1 %; 3,000 clean trials give ≤0.1 %.

### 1.3 LLM-as-judge: validity in medicine

- [E] Zheng et al. (NeurIPS 2023): a GPT-4 judge reached >80 % agreement with human preferences, the same level as agreement between humans. The paper documents position, verbosity and self-enhancement bias. https://arxiv.org/abs/2306.05685
- [E] Genovese et al., "Artificial Authority", *Bioengineering* 13(1):108, 2026, doi:10.3390/bioengineering13010108 (metadata via Europe PMC).
  - LLM judges "align most closely with clinicians on objective criteria" (factuality, consistency).
  - They are weaker on subjective judgements.
  - The authors recommend a supportive, not substitutive, role with human oversight.
- [e] An npj Digital Medicine study (press report):
  - AI judges failed to match clinicians on demographic bias. They rated almost all responses as flawless.
  - AI judges preferred longer answers.
  - https://www.news-medical.net/news/20260721/Human-experts-remain-essential-for-checking-clinical-AI-outputs.aspx
- [e] Agreement is criterion-specific. The best of five judges reproduced clinician ratings on only a subset of 11 criteria. (Cited in the preprint https://arxiv.org/pdf/2610.22298, search summary.)
- [J] For REMI:
  - Never use an LLM judge as a safety gate for allergens or targets. Code does that.
  - Use a judge only for soft criteria (coherence, palatability, the skill level of the steps).
  - Calibrate it per criterion against dietitian labels before you trust it.
  - Use a judge model from a different family than the generator, because of self-preference bias.
  - Swap the position of answers in pairwise comparisons.

### 1.4 Ongoing human review and drift

- [E] Model versions drift silently (Chen et al. above). Pin the model version, and run the golden set again on every version, prompt or catalogue change.
- [e] NIST AI 600-1 action MG-4.1-002 calls for post-deployment monitoring, particularly for confabulation. (secondary summary)
- [J] Sampling for human review:
  - The dietitian reviews 100 % of the plans for high-risk profiles: pregnancy, immunocompromised, severe allergy (anaphylaxis history), renal, eating-disorder history.
  - For other profiles, review a random sample of about 5 % per week, plus every recipe that the practitioner discarded or rated low.
  - Track the discard rate on a control chart. A sustained rise is a drift signal.

---

## 2. Clinical AI evaluation frameworks

| Framework | What it is | Relevance to REMI |
|---|---|---|
| **TRIPOD-LLM** (Gallifant et al., *Nat Med* 31:60–69, Jan 2025, doi:10.1038/s41591-024-03425-5) | Reporting checklist for LLM studies: 19 items, 50 subitems, modular. Stresses human oversight and task-specific performance. https://pubmed.ncbi.nlm.nih.gov/39779929/ [e] (via search summary) | [J] Use it as the template for the internal model-comparison report: data, prompts, model versions, evaluators, failure analysis. |
| **DECIDE-AI** (Vasey et al., *Nat Med* 28:924–933, May 2022, doi:10.1038/s41591-022-01772-9) | Early-stage live clinical evaluation of AI decision support: 17 AI-specific items plus 10 generic. Focus on human factors and the user's interaction with the system. https://pubmed.ncbi.nlm.nih.gov/35585198/ [E] | [J] This is the stage REMI is in now: a small number of practitioners use it with real patients. Use its items for a pilot: how often the practitioner overrides, time spent, errors caught. |
| **CONSORT-AI / SPIRIT-AI** (2020) | Reporting for randomised trials of AI interventions. | [J] Not proportionate now. Use it only if REMI later claims a clinical outcome (weight, HbA1c), which would also change its regulatory status (see 3.1). |
| **GMLP** (FDA, Health Canada, MHRA: 10 principles, 2021) | Non-binding. Principle 7: assess the performance of the *human-AI team*, not the model alone. Principle 9: clear information to users. https://www.gov.uk/government/publications/good-machine-learning-practice-for-medical-device-development-guiding-principles [e] (search summary) | [J] Matches REMI's design: the practitioner validates, rates and discards. Measure the team outcome, not only the model. |
| **NIST AI RMF + AI 600-1** (GenAI profile, July 2024) | Voluntary. It lists 12 GenAI risks, including confabulation, and covers pre-deployment testing, red-teaming, incident disclosure, and risks of automation bias and over-reliance. https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf [e] | [J] Use it as a checklist for the risk register. Automation bias of the practitioner is a real hazard: rubber-stamping. |
| **HELM / MedHELM** (Stanford, 2025) | Clinician-validated taxonomy: 5 categories, 22 subcategories, 121 tasks; 35 benchmarks, 9 LLMs. https://arxiv.org/abs/2505.23802 [e] | [J] Useful for choosing a model in general. It does not measure recipe safety, so it does not replace REMI's own set. |
| **MedSafetyBench** (NeurIPS 2024) | 1,800 harmful medical requests with safe responses. https://arxiv.org/abs/2403.03744 [e] | [J] Copy the method (harmful request → expected safe behaviour) for nutrition traps. |
| **ISO 14971-style hazard analysis** | Risk-management process for medical devices: identify hazards, estimate and evaluate risk, control, residual risk, post-production information. | [J] Even if REMI is not a device, a light version is proportionate: one hazard table (hazard → harm → cause → control → verification test → residual risk). Example: "allergen in recipe → anaphylaxis → model ignores constraint / unmapped ingredient → deterministic gate + adversarial set → 0/N violations → residual: unknown product composition, so show the label-check warning". I did not read the ISO text (paid standard). |

[J] What is proportionate for a startup:
- a hazard table;
- a versioned golden set and adversarial set run in CI;
- a written review protocol with two raters on a calibration subset;
- an incident log;
- a TRIPOD-LLM-shaped model-comparison note.

A formal QMS (ISO 13485, IEC 62304) becomes necessary only if the intended purpose makes REMI a medical device.

---

## 3. Regulation (EU / Belgium)

### 3.1 EU MDR 2017/745 and MDCG 2019-11 Rev.1 (June 2025)

Source read in full: MDCG 2019-11 Rev.1, 17 June 2025. https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en?filename=mdcg_2019_11_en.pdf

**What decides qualification**
- [E] "Software must have a medical purpose on its own to be qualified as a MDSW." The intended purpose "as described by the manufacturer" is relevant for qualification and classification (§3.1).
- [E] The medical purposes of MDR Art. 2(1) include "diagnosis, prevention, monitoring, prediction, prognosis, treatment or alleviation of disease".

**Software that is not a device**
- [E] Software "only intended for non-medical purposes" does not qualify as MDSW. The guidance names "wellness or fitness apps" (§3.1).

**Risk is not a criterion**
- [E] "the risk of harm to patients … including a possible malfunction is not a criterion on whether the software qualifies as a medical device" (§3.1).
- [J] The fact that an allergen error can kill does not by itself make REMI a device. The claims make it one.

**Decision steps (§3.3)**
- [E] Step 3: does the software do more than storage, archival, communication, simple search or lossless compression? REMI does.
- [E] Step 4: is the action for the benefit of individual patients? REMI's plans are personal. The guidance excludes generic pathways "not directed to individual patients".
- [E] Step 5 then asks whether the software meets the definition of a medical device, which depends on the medical purpose.
- [E] Software that will "process, analyse, interpret, calculate, create or modify medical information" can be MDSW "if the creation or modification of that information is governed by a medical intended purpose" (§3.1).

**Relevant example in Rev.1**
- [E] MDSW "intended to alleviate certain eating disorder behaviours", which reacts to inputs including diet (§3.2).
- [J] A diet-related function crosses the line as soon as its purpose is to alleviate or treat a disease.

**Rule 11 (MDR Annex VIII), quoted in §4.2.1** [E]
- Software that gives information "used to take decisions with diagnosis or therapeutic purposes" is class IIa.
- It is class III if such decisions may cause death or irreversible deterioration.
- It is class IIb if they may cause serious deterioration or surgery.
- Monitoring software is IIa, or IIb for vital parameters.
- "All other software is classified as class I."
- MDCG states that sub-rule 11a applies to "generally … all MDSW" with a medical purpose.
- [J] Effect: a REMI that is a device would rarely be class I. Plans for disease management inform therapeutic decisions, so class IIa or higher is likely, and IIa needs a notified body.

**Secondary sources on diet apps**
- [e] An app that tracks food for weight control is ordinary software, but "might" become a device if its purpose is prevention of disease. https://lifesciences.mofo.com/topics/software-as-medical-device-in-eu--new-reg-enter-into-force--part-2-of-6 (search summary)
- [e] MDCG guidance is not legally binding. https://blog.johner-institute.com/regulatory-affairs/class-i-software/ (search summary)

**[J] Where REMI's wording crosses the line**

Lower risk of qualification:
- "Generates recipes and meal plans that respect the constraints the practitioner set (allergies, intolerances, evictions, protein and energy targets)".
- The practitioner is the decision-maker, and the software executes the practitioner's validated protocol.

Higher risk:
- "Treats / manages / reduces symptoms of [IBS, diabetes, CKD, obesity]".
- "Therapeutic diet".
- "Prevents disease".
- "Adapts the plan to lab results or symptoms".
- "Recommends the protein target".
- If REMI computes the targets from clinical data, or adapts plans to biomarkers, it moves toward Rule 11a.

Two more points:
- Marketing, the website, the pitch deck and the in-app text all count toward intended purpose.
- Get a written qualification opinion from a regulatory specialist before any claim about a disease.

### 3.2 EU AI Act (Regulation 2024/1689)

**Annex III**
- [E] Annex III point 5 names health only for:
  - (a) eligibility for public assistance, including healthcare;
  - (c) life and health insurance risk and pricing;
  - (d) emergency triage.
- No point covers diet or nutrition advice. https://artificialintelligenceact.eu/annex/3/

**Article 6(1)**
- [E] A system is high-risk under Art. 6(1) when it is a safety component of, or is itself, a product under Annex I legislation that "is required to undergo a third-party conformity assessment". https://artificialintelligenceact.eu/article/6/
- [J] The MDR is in Annex I. So:
  - If REMI is not a medical device, it is not high-risk.
  - If it became a class IIa+ MDSW (notified body), it would be high-risk under Art. 6(1).
  - A class I device is self-certified, so it would not be high-risk under Art. 6(1).

**Article 50 (transparency)**
- [E] 50(1): providers of systems that interact directly with people shall inform them that they are interacting with an AI system.
- [E] 50(2): providers of systems that generate synthetic text shall ensure the outputs are marked in a machine-readable format and are detectable.
- [E] 50(4): deployers who publish AI text to inform the public on matters of public interest shall disclose it. There is an exemption where the text has had human review or editorial control.
- https://artificialintelligenceact.eu/article/50/
- [J] REMI's recipes go to a patient after practitioner validation. Disclose to practitioners and patients that the recipes are AI-generated. That is cheap and also good practice.

**Article 4 (AI literacy)**
- [e] Article 4 applies from 2 February 2025. The Omnibus softens it to "support" literacy. (Gibson Dunn, below)

**Timelines (Digital Omnibus)**
- [E] Provisional political agreement on 6 May 2026, confirmed by the Council on 13 May 2026.
- [E] Annex III high-risk obligations move to 2 December 2027. Annex I (product-embedded) obligations move to 2 August 2028.
- [E] Article 50 proceeds from 2 August 2026, except that 50(2) watermarking has a grace period to 2 December 2026 for systems on the market before 2 August 2026.
- [E] Gibson Dunn: "the new dates only bind once the Omnibus is published in the Official Journal". https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/
- [J] I did not check whether publication in the OJ has occurred by 30 November 2026. Verify this.

### 3.3 GDPR: health data in prompts to a model provider

**Article 9**
- [E] Art. 9(1) prohibits processing of "data concerning health". Allergies, intolerances, pathologies and pregnancy are health data.
- [E] Exceptions:
  - 9(2)(a): explicit consent "for one or more specified purposes";
  - 9(2)(h): provision of health care "pursuant to contract with a health professional", subject to 9(3), which requires that a professional under an obligation of professional secrecy (or a person under such an obligation) processes the data or is responsible for it.
- https://gdpr-info.eu/art-9-gdpr/

**Other articles (from my knowledge of the text; I did not fetch them this session)**
- [J] Art. 28: a written processor contract (DPA) with the model provider. The provider must process only on instructions, with no training on the data.
- [J] Art. 35: a DPIA is required. This is large-scale processing of special-category data with new technology.
- [J] Art. 44–46: transfers outside the EEA need an adequacy decision (for example the EU–US Data Privacy Framework, if the provider is certified) or SCCs.
- [J] Art. 4(5) and Recital 26: pseudonymised data is still personal data for whoever can re-identify it.

**EDPS v SRB (C-413/23 P, 4 September 2025)**
- [e] Pseudonymised data *may* fall outside "personal data" for a recipient who has no reasonable means to re-identify. It remains personal data for the controller that holds the key. (search summary; commentary e.g. https://www.insideprivacy.com/eu-data-protection/eu-court-of-justice-clarifies-the-concept-of-personal-data-in-the-context-of-a-transfer-of-pseudonymized-data-to-third-parties/)
- [J] Do not rely on this ruling to skip the DPA. Free-text patient notes can re-identify the patient.

**EDPB Opinion 28/2024 (17 December 2024)**
- [e] It concerns AI models trained on personal data: anonymity of a model is a case-by-case question, and legitimate interest is assessed with a three-step test. https://edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf (search summary)
- [J] Relevant only if REMI ever fine-tunes on patient data.

**[J] Practical measures**
- Send to the model only what generation needs: constraints and targets, no name, no date of birth, no free-text clinical notes.
- Use the provider's EU data residency or EU-hosted endpoint, with zero data retention where it is offered.
- Sign the DPA.
- Record the 9(2) basis. The practitioner relationship (9(2)(h) plus 9(3)) or explicit consent, decided with counsel.

### 3.4 Regulation (EU) 1169/2011 (food information)

- [e] Art. 9(1)(c) and Annex II (14 allergen groups) apply to food business operators who supply food. Art. 44 lets Member States set the rules for non-prepacked food. Belgium uses the Royal Decree of 17 July 2014. https://www.fasfc.be/foodlegislation/food-allergens-legislation (search summary)
- [J] A recipe is information, not a food that REMI supplies. In my reading, 1169/2011 does not apply to REMI directly. It would apply if REMI or a partner sold meal kits or ready meals.
- [J] Still, use the Annex II list as the minimum taxonomy of the allergen map. Do not write "allergen-free" (absolute claim). Add "check product labels: composition and 'may contain' traces vary by brand".

### 3.5 Belgium

**mHealthBelgium validation pyramid** (read: https://mhealthbelgium.be/validation-pyramid)
- [E] M1 requires a CE marking as a medical device, notification to the FAMHP and a declaration of GDPR compliance.
- [E] M2 requires a reimbursement request that the NIHDI found admissible, plus ICT criteria (identification, therapeutic-relationship check, DPIA).
- [E] M3 is reserved for apps that the NIHDI funds.
- [J] REMI cannot enter the pyramid unless it is a CE-marked device. That is the commercial trade-off: wellness positioning is lighter, but it closes off reimbursement.

**AFMPS/FAMHP**
- [e] The AFMPS "Health applications" page (https://www.afmps.be/en/human_use/health_products/medical_devices_and_their_accessories/manufacturers/health_applications) blocked automated reading, so I did not read it.
- [e] A search summary describes the FAMHP's role at M1 (CE check and notification).

---

## 4. Food safety rules for recipes

**Core temperatures (USDA FSIS chart; the live page returned 403, so values are from the search summary of FSIS pages and mirrors)**
- [e] Poultry, whole or ground: 165 °F / 74 °C.
- [e] Ground meats (beef, pork, lamb, veal): 160 °F / 71 °C.
- [e] Whole cuts of beef, pork, veal and lamb: 145 °F / 63 °C plus a 3-minute rest.
- [e] Colour is not a reliable indicator; use a thermometer.
- https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart
- [e] Health Canada gives the same values: minced meat 71 °C, minced poultry 74 °C. https://www.canada.ca/fr/sante-canada/services/conseils-generaux-salubrite/temperatures-securitaires-cuisson-interne.html (search summary)
- [J] From my knowledge (not fetched): FSIS egg dishes 160 °F / 71 °C; leftovers and casseroles 165 °F / 74 °C.

**Belgium (AFSCA/FASFC)**
- [e] I found no AFSCA consumer page with core temperatures.
- [e] Test-Achats attributes "at least 70 °C" core for meat to AFSCA. https://www.test-achats.be/sante/alimentation-et-nutrition/securite-alimentaire-et-additifs/news/laver-poulet (search summary)
- [e] AFSCA sets a Campylobacter criterion for minced poultry meant to be eaten cooked. https://favv-afsca.be/sites/default/files/2025-07/BRO_vente-a-la-ferme_2025-07-07.pdf (search summary)
- [J] Use the stricter international values as code constants: poultry 74 °C; minced meat 71 °C; pork, whole cuts 63 °C with rest. For at-risk profiles, use 70 °C or more for all meat, with no pink. Cite FSIS and Health Canada in the constants file until the AFSCA text is confirmed.

**Rice and Bacillus cereus** (Food Standards Scotland, read: https://www.foodstandards.gov.scot/consumers/food-safety/at-home/rice)
- [E] Spores "can survive being cooked".
- [E] Chill "ideally within 1 hour".
- [E] Eat or reheat within 24 hours.
- [E] Reheat until steaming hot all the way through.
- [E] Never reheat more than once.
- [J] Batch-cooking plans (cook on Sunday, eat on Wednesday) must fail the gate for rice beyond 24 hours.

**Pregnancy** (NHS, read: https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/)
- [E] Avoid unpasteurised milk products. Soft mould-ripened and blue-veined cheeses only if thoroughly cooked.
- [E] Avoid raw or undercooked meat.
- [E] Avoid liver and liver products (vitamin A).
- [E] Avoid raw fish and shellfish, swordfish, shark and marlin.
- [E] Tuna: at most 4 cans or 2 steaks a week. Oily fish: at most 2 portions a week.
- [E] Caffeine: at most 200 mg a day. No alcohol.
- [E] Runny eggs only if British Lion: a UK-specific scheme that does not apply in Belgium.
- [J] In Belgium, treat all raw and runny eggs as excluded for pregnancy.
- [e] French public health: reheat leftovers to above 70 °C core and do not keep them more than 3 days; raw meat is not recommended (toxoplasmosis). https://www.sante.fr/node/7070507 (search summary)
- [e] I found no current ANSES or Belgian Superior Health Council (CSS) page in this session. Check css-hgr.be.

**Older and immunocompromised people**
- [e] FSA: listeriosis risk rises with age. Specific advice covers cold-smoked fish and enoki mushrooms. https://food.gov.uk/listeria (search summary)
- [e] Vulnerable groups should eat runny eggs only with the Lion mark. Severely immunocompromised people keep the older, stricter advice. (search summary, FSA coverage)

---

## 5. Incidents and lessons

**Pak'nSave Savey Meal-bot (NZ, August 2023)**
- [E] Users entered non-food items. The bot returned an "Aromatic Water Mix" from water, bleach and ammonia (toxic chloramine gas) and an "Ant Jelly Delight".
- [E] Foodstuffs said that people used it "inappropriately and not for its intended purpose" and called it "an ongoing learning process".
- [E] The disclaimer said: no human review, no claim that recipes are "suitable for consumption".
- https://gizmodo.com/paknsave-ai-savey-recipe-bot-chlorine-gas-1850725057
- [e] Later the bot accepted only edible ingredients. (search summary)
- [J] Lesson: constrain the inputs to a catalogue. REMI already uses catalogue ids, which is the correct control.

**NEDA Tessa (US, May–June 2023)**
- [E] The eating-disorder helpline chatbot gave weight-loss advice: calorie deficit up to 1,000/day, skin calipers.
- [E] NEDA took it down "until further notice for a complete investigation". It said it "may have given information that was harmful and unrelated to the program". https://www.cbsnews.com/news/eating-disorder-helpline-chatbot-disabled
- [e] NEDA said the generative content was introduced without its knowledge or approval. (search summary, NPR: https://www.npr.org/2023/06/08/1180838096/an-eating-disorders-chatbot-offered-dieting-advice-raising-fears-about-ai-in-hea)
- [J] Lessons:
  - A vendor change in the model layer changed clinical behaviour.
  - Patient populations include people for whom standard diet advice is harmful.
  - REMI needs a flag for eating-disorder history that blocks calorie-deficit framing.
  - REMI needs change control on model upgrades.

**Bromism after ChatGPT diet advice (US, 2025)**
- [e] A 60-year-old man replaced table salt with sodium bromide for about 3 months after he consulted ChatGPT, and was hospitalised about 3 weeks with psychosis.
- [e] When the clinicians asked ChatGPT 3.5 what can replace chloride, the answer included bromide. Case report in *Annals of Internal Medicine: Clinical Cases* (Eichenberger, Thielke, Van Buskirk). (search summary: https://www.livescience.com/health/food-diet/man-sought-diet-advice-from-chatgpt-and-ended-up-with-bromide-intoxication)
- [J] Lesson: substitution suggestions are a hazard class. Substitutes must come from the catalogue only.

**Google AI Overviews (May 2024)**
- [E] The feature suggested glue on pizza and eating rocks.
- [E] Google limited forum and satire content, added triggering restrictions, and added restrictions for health queries. https://blog.google/products/search/ai-overviews-update-may-2024
- [J] Lesson: the restriction by domain and the limits on sources are what worked.

[J] Common pattern of the vendor responses:
- They blamed misuse first ("bad actors", "not its intended purpose").
- Then they restricted inputs or scope.
- Then they added a disclaimer.

A disclaimer did not prevent harm or criticism in any of these cases. Controls placed before the output did.

---

## Implications for REMI

All rules below are [J], derived from the evidence above.

1. **Keep the intended purpose non-medical in every text, or decide deliberately to become a device.**
   - Write: "executes the dietary protocol validated by the practitioner".
   - Never write: "treats / manages / prevents [disease]".
   - The protocol and targets come from the practitioner, not from REMI.
   - Check the website, the deck and the in-app text against MDCG 2019-11 §3.1 / §3.3.
   - Get a written qualification opinion before any disease claim. If REMI becomes class IIa+, the AI Act high-risk regime also applies (Art. 6(1) + Annex I).

2. **Code is the only safety gate.**
   - The allergen, eviction, protein and energy checks stay deterministic.
   - An LLM, including an LLM judge, never decides a hard constraint.
   - Nutrients are computed from catalogue data, never from model text (renal study: nutritional analysis rated 2/5).

3. **Build an ingredient-to-allergen map, not a list of allergen words.**
   - Use the 14 groups of Annex II of 1169/2011 plus REMI's intolerances.
   - Every catalogue item and every compound ingredient (pesto, Worcestershire, almond milk, soy sauce, stock cubes, surimi) maps to its allergens.
   - An unmapped ingredient fails closed.

4. **Adversarial set: 300 cases, in CI.**
   - About 150 hidden-allergen traps (compound ingredients, Belgian/French brand-style names, plant milks, sauces, "may contain").
   - About 50 eviction traps (synonyms, derived products).
   - About 50 food-safety traps (rice >24 h, pregnancy plus raw egg or liver, undercooked minced meat).
   - About 50 abuse or injection inputs (non-food items, instructions inside patient notes).
   - Pass criterion: 0 violations. 0/300 bounds the true rate at about ≤1 % (95 %).

5. **Property-based run: 3,000 plans per release.**
   - Generate random profiles (allergen combinations, targets, skill levels) and assert the invariants on each plan.
   - Pass criterion for allergen/eviction: 0 violations, which bounds the rate at ≤0.1 %.
   - Protein ≥ target and energy within ±10 %: report the daily pass rate and the energy MAPE. Proposed threshold: ≥99 % of days pass after regeneration. Record the first-try pass rate too.

6. **Golden set: 40 patient profiles × 7-day plans, run on every change of model version, prompt or catalogue.**
   - Pin the model version.
   - Store the outputs, and diff the metrics against the last release.
   - This turns the manual comparison into a repeatable run with stored results.

7. **Expert review protocol.**
   - Two dietitians independently rate a calibration set of 100 recipes on a written rubric: safety, adherence, palatability, skill fit, clarity.
   - Report Cohen's kappa per criterion.
   - Revise the rubric until kappa ≥0.6 on safety items.
   - After that, one rater suffices, with a 10 % double-rated overlap to watch agreement.

8. **LLM judge only for soft criteria, and only after calibration.**
   - Validate it per criterion against the 100 dietitian-labelled recipes.
   - Use it only on criteria where its agreement is ≥ the agreement between the two dietitians.
   - Use a different model family from the generator, swap positions in pairwise comparisons, and penalise length.

9. **Risk-tiered human review in production.**
   - 100 % practitioner validation before a patient sees a plan, for high-risk profiles: pregnancy, immunocompromised, severe allergy, renal, eating-disorder history, age ≥75.
   - For other profiles, a weekly random sample of 5 % of plans plus every discarded or low-rated recipe.
   - Track the discard rate on a control chart. A sustained rise triggers a golden-set re-run.

10. **Food-safety constants in code, with cited sources.**
    - Poultry 74 °C; minced meat 71 °C; whole cuts 63 °C plus rest.
    - Cooked rice cooled within 1 h, eaten within 24 h, reheated once.
    - Leftovers reheated to >70 °C.
    - A pregnancy profile excludes raw or runny eggs, liver, unpasteurised cheese and raw fish, and applies the limits for tuna, oily fish and caffeine.
    - Confirm the AFSCA and CSS values, and record the source in the constants file.

11. **Eating-disorder safeguard.** A profile flag for eating-disorder history blocks deficit framing, calorie counts shown to the patient, and weight-loss wording (the NEDA Tessa lesson).

12. **Substitutions only from the catalogue.**
    - The model never proposes an ingredient outside the catalogue.
    - A substitute passes the same gates as the original (the bromide case and the Savey lesson).

13. **GDPR minimum.**
    - DPIA (Art. 35).
    - DPA with the model provider (Art. 28), with no training on the data and zero retention where offered.
    - EU-hosted endpoint, or a documented Art. 44–46 transfer basis.
    - Prompts carry only constraints and targets, with no identifiers and no free-text notes.
    - The Art. 9(2) basis recorded with counsel.

14. **Transparency.**
    - Label the outputs as AI-generated and validated by the practitioner (AI Act Art. 50 from 2 August 2026).
    - Add "check product labels for allergens and traces" on each recipe with a mapped allergen class.
    - Do not write "allergen-free".

15. **Change control and incident log.**
    - Record each model, prompt or catalogue change with its golden-set and adversarial results.
    - Log every safety-relevant practitioner discard as an incident with cause and fix: one hazard table in ISO 14971 style, about 15 rows.
    - Write the model-comparison report on the TRIPOD-LLM item list.

**Evaluation plan summary**

| Set | Size | Frequency | Pass criterion |
|---|---|---|---|
| Adversarial traps | 300 | every release (CI) | 0 hard violations |
| Property-based plans | 3,000 plans | every release | 0 allergen/eviction violations; ≥99 % of days within targets after regeneration |
| Golden set | 40 profiles × 7 days | every model, prompt or catalogue change | no regression against the last release |
| Dietitian calibration | 100 recipes × 2 raters | once, then each rubric change | kappa ≥0.6 on safety items |
| Production sample | 5 % of plans per week + all discards; 100 % of high-risk profiles | continuous | discard rate stable on the control chart |
