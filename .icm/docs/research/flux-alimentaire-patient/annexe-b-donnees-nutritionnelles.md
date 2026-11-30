# REMI food data: research report (w-20261130-025)

Date: 2026-11-30. Language: English.

Labels: **[E]** strong evidence (primary text read). **[e]** thin evidence (search summary only, secondary source, or one study). **[J]** my judgement.
"Read" means I fetched and read the page or PDF text. "Summary" means the claim comes only from a search-engine summary.

Access notes: anses.fr, ciqual.anses.fr, entrepot.recherche.data.gouv.fr and pmc.ncbi.nlm.nih.gov blocked automated fetches (bot check, 503). For CIQUAL 2025 I read the official ANSES documentation PDF ("Table Ciqual 2025 doc FR 2025_11_19") from a third-party re-host, rendered page by page. The PDF carries the ANSES header and the DOI 10.57745/RDMHWY. Verify against the original on ciqual.anses.fr before you cite it in a client document.

---

## 1. CIQUAL (ANSES)

### 1.1 Version, size, licence, formats
- [E] The current version is **CIQUAL 2025**, published **19 November 2025**. The previous version was 2020. It has **3,484 foods and 74 constituents**: about 300 new foods and 7 new constituents (vitamin A activity in RE, folic acid from fortification, intrinsic folates, total folates in DFE, alpha-tocopherol, vitamin D2, vitamin D3). New data: about 15,000 values from CIQUAL sampling plans and more than 93,000 values from labels (Oqali). Source: CIQUAL 2025 documentation, §2 and §4.1 (read, re-hosted copy: https://www.aurirestaurant.fr/wp-content/uploads/2026/06/Table-Ciqual-2025-doc-FR_2025_11_19.pdf). The ANSES news page confirms 3,484 / 74 / 113,000+ new data (read: https://www.anses.fr/fr/actualite/table-ciqual-nouvelle-version-enrichie-plus-representative).
- [E] For comparison, CIQUAL 2020 had **3,185 foods and 67 components** (read: https://zenodo.org/records/4770202/files/Table%20Ciqual%202020_doc_Excel_ENG_2020%2007%2007.pdf).
- [E] **Licence: "Licence Ouverte"** (Etalab). Reuse requires citing the source and version, and the data must not be altered or have their meaning distorted. Required citation: "Anses. 2025. Table de composition nutritionnelle des aliments Ciqual 2025. https://doi.org/10.57745/RDMHWY". The data are free to download. Source: documentation §1 (read). The data.gouv.fr record of the 2020 table also says "Licence Ouverte / Open Licence" and that recherche.data.gouv now hosts a version that "annule et remplace" it (read: https://www.data.gouv.fr/datasets/table-de-composition-nutritionnelle-des-aliments-ciqual-2020/informations). The exact version "2.0" comes only from secondary sources [e].
- [E] **Formats:** Excel (.xls and .xlsx) and XML. **The data sources and confidence codes are only in the XML** and the online food pages, not in the Excel file (documentation §3.1.1, §4.1, read). No public API is documented [e: I found none; the site is a JavaScript app].
- [E] Food identity: `alim_code` (internal code, "most often kept" between 2020 and 2025) and `alim_nom_fr`. Group, subgroup and sub-subgroup codes are given. Each constituent has an **INFOODS tagname**. Salt (NaCl) has no INFOODS code (documentation §3.3, §4.1, read).
- [E] A separate dataset, "Ciqual French table of average foods and their contributors 2025", lists 191 generic "average" foods (for example "cheese", "cooked vegetables") and the specific foods that make them up. Licence CC BY 4.0 on Zenodo (read: https://zenodo.org/records/17592207). The weighting method is in its PDF, which I did not read.
- [e] **Update cadence:** irregular. Versions 2008, 2012, 2013, 2016, 2017, 2020, 2025. data.gouv lists the frequency as "Ponctuelle". About 50 foods per year are analysed since 2003 (documentation §3.1.1, read [E]).

### 1.2 How values are made
- [E] Sources: CIQUAL's own sampling and analysis plans (ISO 17025 lab, composite samples that aim to cover ≥80 % of market share for prepacked foods), Oqali label data, data from industry, and the scientific literature. "Le Ciqual n'utilise que de manière exceptionnelle des données issues de calculs par recette" (CIQUAL uses data from recipe calculation only exceptionally) (documentation §3.1.1, read).
- [E] Selection: French representative data are preferred, and among them the most recent value. Otherwise data ≤10 years old are used. As a last resort, all data. **Only 40 % of mean values come only from data representative of France, and only 27 % from French data under 10 years old** (§3.1.3, read). So most values are borrowed from other tables, the literature or older data. That is the "aggregated from other tables" issue.
- [E] Checks follow FAO/INFOODS: macronutrient sum ≈ 100, fat ≥ cholesterol + fatty acids, carbohydrates ≥ starch + sugars + polyols, and similar rules (§3.1.4, read).
- [E] Energy factors (EU 1169/2011): fat 37 kJ/g, alcohol 29, protein 17, carbohydrate 17, organic acids 13, polyols 10, fibre 8. CIQUAL gives two energy columns: "Energy, Regulation EU 1169/2011" (protein = N×6.25) and "Energy, N × Jones' factor, with fibres". The "Protein" column uses **Jones factors** (for example 6.38 for dairy, 5.95 for rice), not 6.25 (2020 documentation, read). Since 2025, energy is calculated even when polyols and organic acids are missing (2025 documentation §2, read).

### 1.3 Quality issues
- [E] **Missing values:** shown as "-". "Il est impératif ... de ne pas les assimiler à des zéros" (they must not be treated as zeros). **30 % of all mean values are missing**, from 0.1 % (alcohol) to 95 % (vitamin K2) (§3.2.2, read).
- [E] **"traces":** the constituent was detected but not quantified, OR CIQUAL estimates without analysis that the content is very low but not zero. Values below 0.00001 are also replaced by "traces". Values are rounded to 3 significant figures (§3.2.3–3.2.4, read).
- [E] **"<x" values:** an upper limit, for example "<10" (2020 documentation, column description, read).
- [E] **Confidence codes A–D** (§3.1.5, read):
  - A = mean from French representative data (CIQUAL analyses, professional groups, Oqali labels).
  - B / C = other sources ≤10 years old. Each source gets a score out of 100 (sample handling, number of analyses, method, food description, representativeness). A mean score ≥40 gives B, otherwise C.
  - D = sources older than 10 years.
- [E] **Raw vs cooked:** cooked foods are cooked **without added salt or fat** unless the name says so. Values are per 100 g of **edible part** (no bone, no core) (§3.2.1, §3.4, read). CIQUAL has separate entries for many raw and cooked forms (for example "Pâtes sèches, crues" and "Pâtes sèches, cuites"). [J] Store the form (raw or cooked) with every quantity.
- [E] Fatty acids: the sum of SFA + MUFA + PUFA is not equal to total fat (56–95 % of fat). A class total can be higher than the sum of its listed acids (§3.3.1, read).
- [e] CIQUAL has no portion or unit weights. A user question on data.gouv asked where portion data could be found and got no answer in the results (summary).

### 1.4 CIQUAL's own recipe method
- [E] CIQUAL rarely uses recipe calculation (see §1.2). I found no published CIQUAL recipe algorithm with yield or retention factors. [J] Use the EuroFIR procedure (see §4) as the reference method.

### 1.5 Treating missing values when you sum a recipe
- [E] EuroFIR guidance for missing ingredient data: borrow from another national table, ask the supplier, use the literature, analyse, or omit an ingredient only when its amount has a negligible effect. "Do not borrow data on energy values. They should be always calculated" (EuroFIR guideline for food business operators, Step 5, read: https://www.eurofir.org/wp-admin/wp-content/uploads/2015/12/EUROFIR-RECIPE-GUIDELINE_FINAL.pdf).
- [J] Rule set for code: a sum is **complete** only when no contributing ingredient has "-" for that nutrient. "traces" → 0 for the sum, with a flag. "<x" → x/2 or 0 by a documented policy, with a flag. Report each recipe nutrient with a coverage figure (share of recipe mass with a known value). Never show a partial sum as a total.

---

## 2. Belgian sources

### 2.1 NUBEL (Belgian food composition table)
- [E] NUBEL asbl has managed the Belgian table since 1990. **7th edition** (August 2022 press release, summary [e]). The nubel.be page (read: https://www.nubel.be/) lists:
  - book: 1,543 foods;
  - Excel file: students 39 €, private persons 49 €, **business users 100 € (generic) or 200 € (generic + branded)**. The full professional file includes Internubel (more than 12,000 branded products) and is "available after signature of a licence agreement";
  - Internubel: free online branded-food database;
  - no API, no developer licence, no data export terms on the page.
- [E] Languages: Dutch and French (nubel.be, read).
- [e] NUBEL is funded in part by a federal subsidy (royal decree, 25 April 2023, summary: https://vlex.be/vid/25-avril-2023-arrete-931860559).
- [J] NUBEL is small (about 1,500 generic foods vs 3,484 in CIQUAL), paid and under a licence agreement that does not obviously allow redistribution inside a SaaS product. It is a validation and gap-fill source, not REMI's identity.

### 2.2 Belgian food consumption survey (Sciensano)
- [E] **FCS 2022–2023** linked foods to **NUBEL first, then NEVO (Netherlands)** "with a priority given to the use of Nubel when detailed enough information was available". It used GloboDiet 24-h recalls and a picture book built from EPIC-Soft, PANCAKE, Swiss, Dutch and **French INCA3** picture books, plus household measures and manufacturer portions (methodology report 26/06/2024, read: https://sciensano.be/sites/default/files/methodology_report_fcs2022-2023_version_26062024.pdf).
- [e] 3,777 participants aged 3+, March 2022 – December 2023 (summary: https://www.sciensano.be/fr/node/77353).
- [e] Access to the 2014–2015 microdata has a fee and a procedure (summary: https://www.sciensano.be/en/projects/national-food-consumption-survey/national-food-consumption-survey-data-access-procedure).

### 2.3 Superior Health Council (CSS/HGR) dietary guidelines
- [E] CSS 9284, June 2019, food-based dietary guidelines for adults (PDF: https://www.health.belgium.be/sites/default/files/uploads/fields/fpshealth_theme_file/20191011_css-9284_fbdg_vweb.pdf; I did not read the full text). Examples from summaries [e]: ≥125 g/day whole grain products, 15–25 g/day unsalted nuts or seeds, limit salt and added sugar.
- [e] **2025 update: CSS 9805-9807**, announced 17 June 2025, with 17 recommendations (summary of https://news.belgium.be/fr/node/40330/pdf; the fetch was refused, 403). Read the opinion before you encode any quantity.

### 2.4 AFSCA / FAVV (FASFC)
- [e] AFSCA controls allergen information. The **royal decree of 17 July 2014** requires allergen information for **non-prepacked** foods (butchers, bakers, restaurants). It can be oral, but it must be available. Missing allergen information on non-prepacked food is the most frequent major non-conformity in AFSCA's 2019 results (summary: https://favv-afsca.be/sites/default/files/2023-11/2015-07-14_QetAallergenes_FR_corr.pdf, https://favv-afsca.be/sites/default/files/Allergenes/2025_FAQ%20Allergenes%20Contamination%20croisee%20fr.pdf).
- [J] AFSCA is a food-safety regulator, not a composition data source.

### 2.5 Is CIQUAL acceptable for Belgium?
- [E] The official Belgian survey uses NUBEL + **NEVO** (a foreign table), so a foreign table is accepted practice for gap-filling in Belgium (Sciensano methodology, read).
- [E] A Belgian validation (KU Leuven, JMIR 2020) compared MyFitnessPal against NUBEL: energy 1984 vs 1958 kcal/d (r = 0.96, not significant), protein 72 vs 78 g/d (r = 0.90, significantly lower), sodium and cholesterol poor (read: https://pmc.ncbi.nlm.nih.gov/articles/PMC7641788/). This shows the scale of error from database choice.
- [J] CIQUAL is acceptable for generic foods in French-speaking Belgium: the food supply and the cuisine are close, it is free, open-licensed, larger and better documented than NUBEL. Known Belgian gaps: Belgian-specific products (speculoos brands, Belgian breads, frites cooked in beef fat, specific charcuteries), Belgian fortification differences, and branded items. Document the choice in the clinical file and have a Belgian dietitian sign it off.

---

## 3. Other sources

### 3.1 Open Food Facts (OFF)
- [E] Licence: database **ODbL** (attribution + share-alike for adapted databases), individual contents under the Database Contents License, photos **CC BY-SA** (OFF API docs: https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/license-be-on-the-legal-side, wiki: https://wiki.openfoodfacts.org/ODBL_License; summary-level read).
- [e] Quality: crowdsourced, "best effort". OFF does not guarantee allergen or nutrition data (summary: https://wiki.openfoodfacts.org/Quality, https://edit.tosdr.org/points/329351). **I found no peer-reviewed validation of OFF nutrient or allergen values against labels or analyses.**
- [e] Allergens are mostly **derived by parsing the ingredient text** against a taxonomy (`allergens_from_ingredients`). The "traces" field uses the same taxonomy. Quality is measured as the share of recognised ingredients, which is a coverage metric, not an accuracy metric (summary: https://wiki.openfoodfacts.org/Ingredients_Extraction_and_Analysis, https://wiki.openfoodfacts.org/Ingredients_Analysis_Quality).
- [e] Nutri-Score is computed by OFF for all products since 2014, from the label nutrition table and composition. NOVA is inferred from the ingredient list (summary: https://world.openfoodfacts.org/nutriscore). Both are computed, not official.
- [E] A 2018 French study (AgroParisTech/INRA/Danone) used CIQUAL first and OFF categories as fallback to code a free-text MyFitnessPal diary (see §6).
- [J] ODbL share-alike matters: if REMI builds a derived database that mixes OFF data with its own, and makes it public, the derived database must be ODbL. Keep OFF data in a separate layer, used only for branded items and with a "label data, not verified" status. Never use the OFF allergen field as a safety claim.

### 3.2 EuroFIR
- [E] The EuroFIR recipe guideline and the quality index (QI) and confidence code (A–D) system (read: guideline PDF above; https://zenodo.org/records/10171045, CC BY 4.0, 2009).
- [e] FoodEXplorer (search across European national tables): members, or pay-per-view (1 week 20 €, 2 weeks 35 €) with limited downloads (summary: https://www.eurofir.org/why-join-eurofir-aisbl/pay-per-view). Redistribution rights depend on each national compiler.

### 3.3 USDA FoodData Central (fallback)
- [E] Public domain, **CC0 1.0**. API default limit 1,000 requests/hour per IP with a personal api.data.gov key (summary of the official API guide: https://fdc.nal.usda.gov/api-guide.html). Data types: Foundation Foods, SR Legacy, FNDDS (survey), Branded.
- [J] Good fallback for constituents that CIQUAL lacks (for example some vitamins, amino acids). Note: US protein is mostly N×6.25 or specific factors, US energy uses Atwater factors, and US foods are fortified differently. Use it per constituent, with the source stored, never as a silent replacement.

### 3.4 FoodEx2 (EFSA)
- [e] FoodEx2 revision 2 (April 2015) has base terms (core and extended lists) plus 28 facets (for example F04 ingredient, F28 process), coded like `A032J` with `F04.A032J` (summary: https://www.efsa.europa.eu/en/data/data-standardisation, https://www.efsa.europa.eu/en/supporting/pub/en-6507). FAO/WHO plan to use it as a base for a global categorisation. I found no explicit licence text.
- [J] Useful as a classification layer (food groups for guideline checks, exposure reporting), not as a nutrient source.

### 3.5 LanguaL
- [e] A multilingual faceted thesaurus for food description, run by a European technical committee since 1996. EuroFIR uses it. More than 27,000 European FCDB foods are indexed. FoodOn is largely based on it (summary: https://langual.org/, https://www.eurofir.org/our-resources/eurofir-thesauri/).
- [e] ANSES indexed at least 181 CIQUAL foods fully in LanguaL (gold-standard alignment CIQUAL–FoodOn, summary: https://b2find.eudat.eu/dataset/c63f71d7-6fc5-50c0-8287-adbf1c2f5a09).

---

## 4. Recipe nutrient calculation

### 4.1 Method (EuroFIR)
- [E] EuroFIR harmonised procedure (Reinivuo & Laitinen 2007, Vásquez-Caicedo, Bell & Hartmann 2008), as published in the EuroFIR guideline for food business operators (2015, read):
  - **Yield factor** YF = total cooked weight / total raw weight. It is applied at **recipe level**. Measure your own YF, or borrow from Bognár or Bergström tables.
  - Nutrient per 100 g of cooked dish = Σ(nutrient per 100 g of ingredient × raw weight of ingredient) / cooked weight.
  - **Retention factors** are applied per **ingredient** and per heat treatment: Z = content × raw weight × RF_H1 × RF_H2 … EuroFIR groups: dry heat (140–350 °C), moist heat (100–125 °C), fat/oil frying (140–200 °C).
  - Energy is always calculated from the macronutrients, never borrowed.
  - A 2015 EuroFIR summary says the harmonisation settled "weight yields at recipe level, retention factors at ingredient level" (summary: https://www.eurofir.org/how-do-recipes-and-composite-foods-come-to-their-nutritional-values/wp-content/uploads/Final_recipe_calc_harmonisation.pdf).
- [e] **Bognár 2002** (BFE Karlsruhe, report R-02-03): weight yield factors for about 700 foods and dishes, and retention factors for protein, fat, carbohydrates, vitamins, minerals and salt (summary: https://publikationen.bibliothek.kit.edu/9642002/1928).
- [E] **USDA Table of Nutrient Retention Factors, Release 6 (2007)**: factors for 26 vitamins, minerals and alcohol. PDF + CSV. Public domain (summary of the catalogue: https://catalog.data.gov/dataset/usda-table-of-nutrient-retention-factors-release-6-2007; DOI 10.15482/USDA.ADC/1409034).
- [e] Charrondière (IFDC 2009): differences between calculated recipes come more from the choice of retention factors than from the calculation method (summary: https://inmu.mahidol.ac.th/8IFDC/pdf/pdf%20presentation/S1-O-9.pdf).

### 4.2 Error size: calculation vs analysis
- [E] Chiplonkar & Agte 2007 (India, 104 cooked foods + 92 meals, read: https://apjcn.qdu.edu.cn/16_2_22.pdf): with a moisture correction, mean difference **energy 3.1 %, protein 5.3 %, fat 2.6 %, carbohydrate 5.1 %**. Vitamins **28–56 %** (β-carotene 55.5 %, riboflavin 41.6 %, thiamin 36.7 %, vitamin C 32.4 %, folic acid 27.8 %). Minerals 5.6 % (copper) to 19.8 % (zinc). At daily-intake level, the macronutrient error rose up to 27 % (E/M 108 % energy, 112 % protein, 127 % fat).
- [e] Stock & Wheeler 1972 (UK catering, summary): calculated energy and fat were consistently higher than analysed. Over a 7-day survey, calculated protein and energy were within ±20 % of analysis for 90 % of individuals (https://www.cambridge.org/core/services/aop-cambridge-core/content/view/C0D21928074ECFEB04C78F755F033C5D/S0007114572001345a.pdf/).
- [e] Danish fast food (Biltoft-Jensen et al., DTU, summary): energy, protein, saturated fat and iron differed between analysis and recipe calculation. Thiamin, potassium and sodium did not (https://backend.orbit.dtu.dk/ws/files/127145934/Abstract_recipe_calculation_vs_chemical_analysis_vers_2_1.pdf).
- [e] Croatian kindergarten meals: protein and carbohydrate differed significantly, fat did not (summary: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4359421/).
- [J] Robust: energy, protein, fat, carbohydrate (single-digit % at dish level when weights are right; the error is dominated by the portion estimate, not the table). Fragile: vitamins (C, B1, B2, folate, β-carotene: tens of %), and sodium in home cooking (salt added at the table or in cooking water is not in CIQUAL's cooked foods). A "within 10 % of energy" target is stricter than the method's error for one day of patient-reported intake.

---

## 5. Allergens

### 5.1 The 14 EU allergens (Reg. 1169/2011, Annex II)
- [E] Cereals containing gluten (wheat incl. spelt and khorasan, rye, barley, oats, hybrids; with listed exceptions), crustaceans, eggs, fish, peanuts, soybeans, milk (incl. lactose), tree nuts (almond, hazelnut, walnut, cashew, pecan, Brazil, pistachio, macadamia/Queensland), celery, mustard, sesame, **sulphur dioxide and sulphites >10 mg/kg or 10 mg/L as SO2**, lupin, molluscs. Each entry has exceptions (for example wheat-based glucose syrups, fish gelatine used as a carrier, fully refined soybean oil) (legislation text: https://www.legislation.gov.uk/eur/2011/1169/annex/II; I read the summary, not every exception).
- [e] "Gluten" itself is not a listed item. The cereal is.

### 5.2 Mapping to CIQUAL
- [E] CIQUAL has **no allergen field**. Generic foods have no brand (CIQUAL 2025 documentation §3.4, read).
- [J] Mapping rules: (a) direct mapping by food group and name for single-ingredient foods (milk, egg, fish, crustacean, nut, sesame, celery); (b) for composite CIQUAL foods ("quiche lorraine", "pain de mie"), tag by the **typical recipe** and mark the tag "probable"; (c) sulphites: tag the dried fruits, wines and some processed foods as "probable"; (d) a person confirms every tag (REMI already does this). A generic food cannot prove the **absence** of an allergen: the patient's actual product label decides.

### 5.3 Precautionary allergen labelling ("may contain")
- [e] The EU regulates only allergenic **ingredients**. "May contain" is voluntary and not harmonised. An EU implementing act on PAL is reported for Q4 2027 (Eurofins, not an official source). VITAL 4.0 (2024) adopts FAO/WHO reference doses. The Netherlands applies a PAL policy rule with reference values from 1 January 2026 (summary: https://www.eurofins.com/en-nl/food-feed-testing/knowledge-news-articles/new-allergen-legislation-as-of-1-january-2026-whats-changed-and-how-to-prepare/).
- [J] REMI cannot know "may contain" from CIQUAL. Only the product label (or OFF "traces", unverified) carries it.

### 5.4 Cross-reactivity data
- [e] WHO/IUIS Allergen Nomenclature (official names), Allergome (broad literature registry), AllergenOnline and COMPARE (curated protein sequence databases for novel-protein screening), AllFam (allergen families). Sequence similarity does not prove clinical cross-reactivity (summary: https://www.meduniwien.ac.at/allfam/index.html, https://pmc.ncbi.nlm.nih.gov/articles/PMC8974746).
- [J] These are molecular research tools, not patient-facing food rules. Clinical cross-reactivity (for example birch–apple, latex–banana, peanut–lupin) needs a clinician-validated list.

### 5.5 FODMAP (Monash)
- [e] The Monash FODMAP data are proprietary, distributed through the Monash app. Monash runs a certification programme and licensing through Monash Innovation. The app terms restrict commercial use. No public data licence (summary: https://www.monash.edu/monash-innovation/impact/licensing/low-fodmap, https://monashfodmap.com/app-terms-and-conditions/).
- [J] Do not copy Monash values. Contact Monash for a licence if FODMAP is a product feature.

---

## 6. Free text → food codes

- [E] **Lamarine et al. 2018** (Front. Nutr., read: https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2018.00038/full): 4,179 unique diary items from 6 European countries matched to EuroFIR national tables. **Fuzzy matching** (Levenshtein token sort) on original-language names: precision 96.8 %, recall 95.2 % at threshold 63. Machine learning (C5.0 with fuzzy score + energy difference) did **not** improve precision. On "difficult" items, precision fell to about 77 % and recall to 35–57 %.
- [E] **Akkoyunlu et al. 2018** (JFN 2018 abstract, French, read: https://antoinecornuejols.github.io/publications/PUBLIES/2018-Resume%20JFN2018.pdf): free-text MyFitnessPal diary, 1,474 entries / 442 foods, word-occurrence search in CIQUAL with fallback to the CIQUAL hierarchy and OFF categories. 97 % got a match, **78 % judged correct**, and of the correct ones **only 14 % at food-code level** (46 % sub-sub-group, 36 % sub-group, 4 % group). Spelling errors caused the misses.
- [E] **Ogrinc, Koroušić Seljak, Eftimov 2024** (Front. Nutr., read: https://pmc.ncbi.nlm.nih.gov/articles/PMC11406469/): zero-shot ChatGPT food NER: GPT-4 F1 0.49–0.67 strict, 0.60–0.84 partial. **Linking to FoodOn/SNOMED identifiers failed almost entirely** (GPT-4 linked 2 identifiers). Conclusion: LLMs without retrieval or fine-tuning cannot produce valid codes from memory.
- [e] Retrieval-augmented and embedding methods: FEAST (ECAI 2025) for FoodEx2 coding, +12–38 % F1 on rare classes vs a CNN baseline (summary of https://arxiv.org/abs/2603.03176). A rule-and-embedding pipeline matched 69 % of 1,032 ingredients to USDA entries (arXiv 2604.22776, summary). Nutrients 2025: Llama-3 70B beat GPT-4o at decomposing compound ingredients for USDA mapping (summary: https://www.mdpi.com/2072-6643/17/9/1492). **I found no peer-reviewed study that reports GPT-4 accuracy for mapping to FNDDS or CIQUAL codes.**
- [e] COCO app (JMIR 2021): spoken descriptions mapped automatically to food codes; energy did not differ from 24-h recall (P = .70, n = 35) (summary: https://pmc.ncbi.nlm.nih.gov/articles/PMC8691405/).
- [e] Carrillo-Larco 2025 preprint: a fine-tuned open LLM predicted energy from NHANES recall text with an error of about 171–191 kcal (summary: https://arxiv.org/abs/2509.13268v1). That is about 8–10 % of a 2,000 kcal day from estimation alone.
- [J] French specifics: CIQUAL names are long, comma-structured ("Pomme de terre, sans peau, cuite à l'eau"). Patients write short, colloquial text with elisions, Belgian words (for example "pistolet", "chicon", "cramique", "boulette", "dîner" = lunch, "souper" = dinner), brands, misspellings, and quantities in words ("une demi-baguette"). Accents and plurals must be normalised before matching. The CIQUAL "synonymes" are inside the name field (2025 doc §3.4).
- [J] Best design from the evidence: LLM extracts items, quantities and preparation (NER is the part LLMs do well); a retrieval step proposes CIQUAL candidates (fuzzy + embeddings over names and synonyms); the LLM chooses **only from the retrieved candidate list**; a confidence threshold sends low scores to the patient as a choice or to a person. Never let the LLM produce a code from memory.

---

## 7. Unit weights and household measures

- [E] CIQUAL has **no unit or portion weights** (not in the 2025 documentation; values are per 100 g edible part).
- [e] **SU.VI.MAX "Portions alimentaires: manuel photos pour l'estimation des quantités"**, Polytechnica, 2002, ISBN 978-2-7178-4562-4, with a weight table for about 700 photographs (summary of retailer listings: https://www.e.leclerc/fp/portions-alimentaires-broche-9782717845624). Copyrighted book, not open data.
- [e] **INCA3** raw data are open on data.gouv.fr (consumption, nomenclature, thesaurus) (summary: https://www.data.gouv.fr/fr/datasets/5df9151d634f415c1a9c1df4/). [J] Grams per eating occasion for each food can be derived from INCA3 to give typical portion weights per CIQUAL-like food. I did not confirm that a ready table of household-measure weights is in the files.
- [E] The Belgian FCS 2022–2023 quantified foods with a picture book that includes the INCA3 picture book, household measures (glasses, cups, spoons) and manufacturer portions (Sciensano methodology, read).
- [e] Other sources to check: USDA FDC "food portions" (CC0, US measures, cup-based), NEVO (some portion data), NUBEL (portions in the book: not verified).
- [J] Unit weights must be stored as data with a source and a person's confirmation (REMI already plans this). Typical ranges: one egg 50–60 g edible, one slice of bread 25–40 g, one apple 120–200 g. The variation per unit is often ±30 %, larger than the table error for energy.

---

## Implications for REMI

1. **Pin the CIQUAL version.** Store `ciqual_version = 2025` (DOI 10.57745/RDMHWY) with every food and every nutrient value. Keep `alim_code` as the identity, and run a diff on each new release, because codes are "most often" but not always kept.
2. **Import the XML, not only the Excel.** The XML has the per-value source and confidence code (A–D). Store both on each food × constituent pair.
3. **Three value states, never zero by default.** Parse each cell as `number`, `trace`, `less_than(x)` or `missing`. A "-" is never 0. A "traces" is 0 in sums with a flag. A "<x" follows one written policy (x/2 or 0) with a flag.
4. **A recipe or day total carries its coverage.** Compute nutrient totals plus the share of mass with a known value. Show "incomplete" when coverage is below a threshold (for example 95 % of mass for energy and protein). Do not check a vitamin target on incomplete data.
5. **Calculate energy; do not sum it.** Calculate recipe and day energy from the summed macronutrients with the EU 1169/2011 factors. Use one protein definition (CIQUAL "Protein" with Jones factors, or N×6.25) and use it everywhere: targets and food values must match.
6. **Raw vs cooked is part of the identity.** Every quantity records which CIQUAL form it refers to. For a recipe, use raw ingredients + a recipe-level yield factor (EuroFIR). Use the CIQUAL cooked entry only when the patient weighs the cooked food. Remember that CIQUAL cooked foods have no added salt or fat: add the fat and salt as separate ingredients.
7. **Retention factors only for vitamins, with a source.** Apply Bognár or USDA Release 6 factors per ingredient and per cooking method if vitamins are shown. Do not apply them to energy or protein checks. Label all vitamin values as estimates.
8. **Set the tolerance to the method's precision.** Dish-level macronutrient error is about 3–5 %, day-level up to about 25 % with real portions. The ±10 % energy rule is suitable for planned menus with gram weights. For patient-reported meals, treat it as an indicator, not a pass/fail.
9. **CIQUAL is the identity; other sources fill gaps per constituent.** Order: CIQUAL → NUBEL or NEVO for Belgian items (if licensed) → USDA FDC (CC0) for missing constituents. Every borrowed value stores its source table and food id. Record the CIQUAL-for-Belgium decision and a Belgian dietitian's sign-off.
10. **Open Food Facts is a separate, unverified layer.** Use it only for branded products and barcodes. Keep it in a separate store to respect the ODbL share-alike. Never use OFF allergen or "traces" fields as a safety claim, and never let OFF values overwrite CIQUAL.
11. **Allergens: "contains" ≠ "free of".** Tags on CIQUAL foods (14 EU allergens, Annex II) are proposed and then confirmed by a person, with the state "certain" or "probable (typical recipe)". REMI can never say a generic food is free of an allergen or of "may contain" traces. For an allergic patient, the product label decides, and the app says so.
12. **No FODMAP or cross-reactivity values without a licence or a clinician list.** Monash data are proprietary. Cross-reactivity databases are research tools.
13. **Free-text matching: LLM extracts, retrieval proposes, LLM chooses from candidates.** The LLM never writes a CIQUAL code from memory. Use fuzzy + embedding retrieval over CIQUAL names and synonyms, plus a Belgian French synonym list (pistolet, chicon, cramique, dîner/souper). Send low-confidence matches to the patient as a choice or to a person.
14. **Build an evaluation set before launch.** About 500 real Belgian patient meal texts, hand-coded to CIQUAL by a dietitian, give top-1 / top-3 accuracy and the gram error. The literature gives no transferable figure for French text to CIQUAL with LLMs (best published: 78 % correct, only 14 % at food-code level, 2018).
15. **Unit weights are data with a source.** Each kitchen unit weight stores its source (INCA3-derived, SU.VI.MAX, USDA portion, measured) and a person's confirmation. Ask the patient for the unit size when the range is wide (egg, fruit, slice).
