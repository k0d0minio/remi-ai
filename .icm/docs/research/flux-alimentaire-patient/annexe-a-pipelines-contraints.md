# REMI: constrained meal-plan generation and staged LLM pipelines (research w-20261130-025)

Date: 2026-11-30. Scope: 2023 to 2026. This report does not repeat the earlier report (culinary theory, CHEF/Taaable, diet-LP reviews, Niszczota 2023, the ICML 2026 "Agentic Numeric Optimization" abstract).

Labels: **[E]** strong evidence (peer-reviewed, official documentation). **[e]** thin evidence (preprint, one study, vendor claim). **[J]** my judgement.
Reading method: "read" = I fetched the page and read the text. "summary" = the claim comes from a search-engine summary or a secondary article, not from the page itself.

---

## 1. LLM meal plans under hard nutritional and clinical constraints

### 1.1 How wrong are free LLM meal plans? (nutrient accuracy studies)

- **Dialysis, GPT-4 (Wang et al., J Ren Nutr 2024).** GPT-4 nutrient analysis of its own plans, against approved nutrition software, underestimated energy by 36 %, protein 28 %, phosphorus 54 %, potassium 49 %, sodium 53 %. Confidence intervals are wide, and the published energy CI does not contain its point estimate (probable typo). Source: secondary article (summary of the paper), doi:10.1053/j.jrn.2024.09.001. [E] for the existence of a large systematic bias; [e] for the exact figures because I did not read the paper. https://www.healio.com/news/nephrology/20241126/chatgpt4-shows-utility-in-creating-personalized-meal-plans-for-patients-on-dialysis
- **CKD stage 3, GPT-4 / Gemini 2.0 / Copilot (Kairat et al., J Clin Med 2025, 14(22):8033).** Read. Five mock patients, stages 1–5. Manually computed values for stage 3: only the GPT-4 plan had protein in range (54 g vs guideline 50–66 g); Gemini 102 g and Copilot 96 g were above. Phosphorus was above 1000 mg in the Copilot plan. GPT-4's own nutrient estimates differed from manual values by up to 68 % (potassium) and −76 % (sodium); protein error range −6.7 % to +53.7 %. Inter-rater agreement of the physicians was poor (Krippendorff α 0.22, 0.11, −0.20). The paper also has internal inconsistencies between its tables and its discussion. [E] (peer-reviewed, but small n). https://www.mdpi.com/2077-0383/14/22/8033
- **Adolescents with overweight, five chatbots (Bilen et al., Front Nutr 2026).** Read. 60 three-day AI plans (ChatGPT-4o, Gemini 2.5 Pro, Claude 4.1, Bing/Copilot, Perplexity) vs a dietitian, analysed in BeBiS. Mean energy difference 695 kcal (SD 388) with AI plans lower; Cohen's d 1.79. AI plans had protein 21.5–23.7 % and lipid 41.5–44.5 % of energy vs dietitian 18–20 % and 36–37 %. Models differed significantly for energy, lipid and carbohydrate. [E] https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2026.1765598/full
- **Healthy adults, ChatGPT and Bard (Hieronimus et al., Nutrition Research 2024).** Plans had less energy and carbohydrate than reference, mostly exceeded protein; vitamin D and fluoride were low in all plans, B12 low in vegan plans. Summary only. [E] for the direction; I did not read the numbers. (Found via search; no direct link fetched.)
- **Gemini / Copilot / ChatGPT-4 calorie adherence (Kaçar et al., Nutrients 2025).** ChatGPT-4 had the best calorie adherence, Gemini the most variability. Summary only. [e] https://www.mdpi.com/2072-6643/17/2/206
- **NutriGen (arXiv 2502.20601, 2025).** Read. Prompt-only plans, 10 synthetic profiles, 1500–3500 kcal targets. Mean absolute calorie error vs target from 1.55 % (Llama 3.1 8B) to 24.67 % (GPT-4o mini); GPT-4o 13.47 %. Several models returned **no plan or incomplete plans** for some inputs (DeepSeek V3 for 4 of 10 inputs; Claude 3.5 Haiku returned 1 plan instead of 3 for 4 inputs); Gemini 1.5 Pro omitted requested protein and fat values. The paper has inconsistencies (abstract vs table). Important: the error is measured against the model's own calorie figures, not against a food database, so it measures arithmetic consistency, not truth. [e] https://arxiv.org/html/2502.20601
- **Renal food classification (Qarajeh et al., Clin Pract 2023).** On 240 foods, the best model classified potassium content correctly for 81 % of foods (GPT-4); phosphorus accuracy ranged from 77 % (GPT-4) to 100 % (Bard). Summary only. [E] https://pmc.ncbi.nlm.nih.gov/articles/PMC10605499/
- **Synthesis.** Every study that compared LLM nutrient numbers with a food-composition database found errors of tens of percent on at least one nutrient, in both directions, and different models fail differently. [E] A ±10 % energy band per day cannot be met by model arithmetic. [J]

### 1.2 Hybrid LLM + solver / verifier architectures

- **LLM-Modulo (Kambhampati et al., ICML 2024 position paper).** LLMs "can't plan" alone but can generate candidates that external sound verifiers check in a loop. In their autonomous-mode experiments only about 12 % of GPT-4 plans were executable and goal-reaching. Summary + abstract. [E] https://proceedings.mlr.press/v235/kambhampati24a.html
- **TravelPlanner (Xie et al., ICML 2024).** A multi-constraint planning benchmark (budget, hard user constraints, commonsense constraints). GPT-4-Turbo with ReAct reached a 0.6 % final pass rate. Summary. [E] https://arxiv.org/pdf/2402.01622
- **LLM-Modulo on TravelPlanner (Gundawar et al., 2024).** Read (abstract). With GPT-3.5-Turbo, the pass rate went from 0 % (CoT, Reflexion) / 0.6 % (ReAct) to 5 %; with GPT-4-Turbo a 4.6× gain over its baseline. Verifier feedback loops help, but the pass rate stays low when the LLM still makes all the choices. [e] https://arxiv.org/abs/2405.20625
- **LLM translates, solver solves (Hao et al., arXiv 2404.11891, 2024–2025).** Read (abstract). The LLM converts the request into a constraint-satisfaction problem; a sound and complete solver (Z3/SMT in the paper body, per summary) finds the plan: 93.9 % success on TravelPlanner vs about 10 % for o1-preview. For unsatisfiable requests, the system reports the unsatisfiable core and proposes modifications, and repairs 81.6 % and 91.7 % of them on two datasets. [e] (preprint, but very large effect). https://arxiv.org/abs/2404.11891
- **LLM roles in planning (Li et al., arXiv 2412.09666).** Read (abstract). LLMs are poor solvers "out of the box" and more useful as heuristics that give comparative feedback on partial solutions. [e] https://arxiv.org/abs/2412.09666
- **ShanLiangRen (Xie et al., arXiv 2610.07886, Oct 2026).** Read (abstract). Nutrition agent: (1) the request becomes a formal constrained instance; (2) exact retrieval narrows foods and recipes to a feasible candidate set; (3) the LLM revises plans from **deterministic nutrition computation and constraint-verification feedback** (Pareto-guided). Output: plan with portions plus a nutrition compliance report. No numeric results in the abstract. [e] https://arxiv.org/abs/2610.07886
- **LLM for data, BIP for the plan (arXiv 2511.18483, 2025).** A 15-week recipe schedule for a nonprofit from a binary integer program under nutritional thresholds; the LLM only standardises and matches ingredients. Summary. [e] https://arxiv.org/abs/2511.18483v1
- **Synthesis.** The strongest results put every hard constraint in a solver or in deterministic code, and give the LLM translation, candidate proposal or wording. When the LLM keeps the combinatorial choice and only receives feedback, pass rates stay low. [E/e mix] This matches the REMI design already decided. [J]

### 1.3 Benchmarks

- **NutriBench (Hua et al., ICLR 2025).** 11,857 human-verified meal descriptions from 11 countries with carbohydrate, protein, fat and energy labels; 12 LLMs tested; GPT-4o with chain-of-thought was best; most LLMs beat three nutritionists on speed and accuracy for carbohydrate estimation; includes a T1D glucose simulation. It tests **estimation from text**, not plan generation. Summary of the paper pages. [E] https://arxiv.org/abs/2407.12843
- **FAM-Bench (arXiv 2605.31410, 2026).** Read (abstract). 2,500 expert-verified items, 1,811 recipes, 13 diet-related conditions; task = is this dish suitable for this condition. It reports a large gap between models' suitability decisions and their rationales. [e] https://arxiv.org/abs/2605.31410
- **Gap.** I found no public benchmark that tests multi-day plan generation with allergies + evictions + energy/protein bands together. [J, from searches; absence of evidence] REMI must build its own test set. [J]

### 1.4 Allergen and clinical safety (newer than Niszczota 2023)

- No peer-reviewed 2024–2026 study of allergen leaks in LLM recipes was found. Student projects (Berkeley AllerGenie 2024, Toronto SafePlates) report residual leaks such as peanut oil in a nut-free recipe and "butter" vs "nut-free butter" ambiguity. Summary. [e] https://www.ischool.berkeley.edu/projects/2024/allergenie , https://www.eecg.utoronto.ca/~jayar/1786_24_projects/reports/safeplates.pdf
- Diabetes-specific plan studies were found only indirectly (expert review needed for adequacy). [e] Gap.

---

## 2. Staged, contract-driven LLM pipelines

### 2.1 Structured outputs: what the providers guarantee, and the limits

- **Anthropic structured outputs.** Read. Grammar-constrained output from a JSON Schema (`output_config.format`) or `strict: true` tools. Unsupported: numeric constraints (`minimum`, `maximum`), string length, array constraints other than `minItems` 0/1, recursion, `oneOf`. Explicit limits per request: 20 strict tools, 24 optional parameters, 16 union-typed parameters; internal grammar-size limit ("Schema is too complex"); 180 s compile timeout; grammars cached 24 h. **Known invalid outputs**: `stop_reason: "refusal"` (output may not match schema), `max_tokens` (truncated), and **enum casing is not guaranteed** (a value can differ from the enum in capitalisation, with no error). **PHI must not appear in schema** (enum values, property names), because schemas are cached outside the HIPAA protections. Works with Batch (50 % discount). [E] https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- **OpenAI structured outputs.** Read. Up to 5000 object properties, 10 nesting levels, **1000 enum values across all enum properties**, and for one string enum with more than 250 values the total length is capped at 15,000 characters; total of names and enum values ≤ 120,000 characters. All fields must be `required` (optional = union with null); `additionalProperties: false`. First request with a new schema has extra latency; refusals come back in a `refusal` field. The docs say you must still validate business rules the schema cannot express. [E] https://developers.openai.com/api/docs/guides/structured-outputs
- **Consequence for an enumerated food list.** Schema validity is not semantic validity: a grammar guarantees the token sequence is one of the allowed values, not that it is the right one. [J] A food list of several hundred CIQUAL ids per slot will reach the OpenAI cap and inflate grammar size on Anthropic. [J, from the limits above] Do not put patient data (allergies, names) in schemas. [E for Anthropic PHI rule]
- **Constrained decoding distorts the distribution (Park et al., "Grammar-Aligned Decoding", NeurIPS 2024).** Grammar-constrained decoding can produce outputs that are grammatical but unlikely under the model. [E] https://arxiv.org/abs/2405.21047 Implication: when the model "wants" a food that is not in the enum, the grammar forces the nearest allowed prefix, silently. [J]
- **Format restrictions and quality (Tam et al., "Let Me Speak Freely?", EMNLP 2024 Industry).** Strict format restrictions, JSON mode most, reduced reasoning performance; looser formats did better. [E] https://aclanthology.org/2024.emnlp-industry.91 The .txt rebuttal ("Say What You Mean") argues the prompts were unequal and that proper structured generation does not hurt; an independent replication found the rebuttal held for Llama-3-8B but not GPT-4o-mini. [e] https://blog.dottxt.ai/say-what-you-mean.html , https://dylancastillo.co/posts/say-what-you-mean-sometimes.html A common resolution: reason first (or in thinking blocks), constrain only the final answer. Anthropic states the grammar does not apply to thinking blocks. [E for the Anthropic fact; e for the general advice]
- **JSONSchemaBench (Geng et al., 2025; ICML 2025 workshop).** About 10K real schemas; constrained-decoding frameworks differ about 2× in the schemas they support; constrained decoding can speed generation and improved downstream tasks by up to 4 %. Summary. [e] https://arxiv.org/abs/2501.10868

### 2.2 Long enums / many choices

- **High-cardinality classification (Pattnaik et al., EMNLP 2025 Industry).** Read (abstract). LLM accuracy "degrade[s] with increasing label space", with inconsistency and sensitivity to label order; a retrieve-then-choose two-step framework gave up to 14.6 % accuracy gain and 60–91 % lower cost. [E] https://aclanthology.org/2025.emnlp-industry.137/
- **Label Space Reduction (arXiv 2502.08436)** and **dynamic label schema (arXiv 2501.12332)**: putting all labels in one prompt degrades accuracy at high cardinality; iterative pruning or binary decomposition helps. Summary. [e] https://arxiv.org/abs/2502.08436 , https://arxiv.org/pdf/2501.12332
- No study I found measures enum size inside a JSON schema directly. [J] Practical reading: keep each choice list short (tens, not hundreds), ranked by code, with stable ids and the name visible to the model. [J]

### 2.3 Validators, repair loops and how many rounds

- **Intrinsic self-correction fails (Huang et al., ICLR 2024).** Without external feedback, LLMs struggle to self-correct reasoning and sometimes get worse after a self-correction pass; earlier Reflexion gains used oracle correctness labels. [E] https://arxiv.org/abs/2310.01798
- **Critical survey (Kamoi et al., TACL 2024).** No prior work shows successful self-correction with feedback from prompted LLMs in general tasks; self-correction works well **when reliable external feedback exists**; many positive studies over-evaluate. [E] https://aclanthology.org/2024.tacl-1.78/
- **Self-repair is not a silver bullet (Olausson et al., ICLR 2024).** Read (summary + abstract). Once repair cost is counted, gains are modest, vary across datasets and are sometimes absent; the bottleneck is feedback quality; better feedback (stronger model or human) gave much larger gains (human feedback: 1.58× more programs repaired). Under a fixed budget, more independent samples can match or beat repair. [E] https://arxiv.org/abs/2306.09896
- **Self-Refine (Madaan et al., NeurIPS 2023).** Read. Max 4 iterations; most of the gain is in the first refinement (constrained generation: +11.3, then +6.4, then +3.0 points); "performance may not always monotonically increase", so they keep the best-scored output, not the last. [E] https://arxiv.org/html/2303.17651
- **DSPy Assertions (Singhvi et al., arXiv 2312.13382).** On a failed constraint, backtrack and retry the module with the bad output and error message in the prompt; reported up to 164 % more constraint passes. [e] https://arxiv.org/abs/2312.13382 In DSPy ≥ 2.6 Assert/Suggest are deprecated in favour of `dspy.Refine` (feedback loop) and `dspy.BestOfN` (independent samples, reward function, threshold, `fail_count`). Summary of the official docs. [E] https://dspy.ai/learn/programming/7-assertions/
- **Instructor.** Validation retries are separate from transport retries: `create(max_retries=N)` re-asks with the Pydantic validation errors as feedback; a `token_budget` can stop retries. Summary of official docs. [E] https://python.useinstructor.com/concepts/retrying/
- **Guardrails AI.** On-fail actions per validator: REASK, FIX (deterministic fix value), FIX_REASK, FILTER (drop the failing field), REFRAIN (return nothing), EXCEPTION; `num_reasks` caps retries. The docs recommend an exception-based approach as use cases grow complex. Summary of official docs. [E] https://guardrailsai.com/docs/concepts/validator_on_fail_actions
- **Synthesis.** Repair works when the feedback is precise and comes from a deterministic checker; one or two rounds take most of the gain; more rounds cost tokens and can regress; keep the best candidate, not the last. [E] REMI's "refuse after two failures" sits inside the evidence. [J]

### 2.4 Deterministic validators vs LLM judges

- **LLM judges are biased.** Position bias, verbosity bias, possible self-preference (Zheng et al., MT-Bench, NeurIPS 2023 D&B); a more consistent judge is not always fairer (Judging the Judges, arXiv 2406.07791); judges are sensitive to prompt framing even with unchanged content (arXiv 2604.16790). Summary. [E for MT-Bench, e for the others] https://arxiv.org/abs/2306.05685 , https://arxiv.org/html/2406.07791v1
- **FAM-Bench** (1.3) shows decision/rationale mismatch in diet suitability judgements. [e]
- [J] Use LLM judges only for soft qualities (French fluency, appetite appeal, coherence of instructions), never for allergens, evictions or nutrient bands.

### 2.5 Provenance, audit logging, idempotency

- **OpenTelemetry GenAI semantic conventions** (status: Development). Standard span and attribute names for model calls (`gen_ai.provider.name`, operation, token usage, duration, tool execution); message content attributes may hold user data and have their own guidance. Summary of the spec pages. [E, but unstable spec] https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-spans/
- **EU AI Act Art. 12** requires automatic event logs over the lifetime of a high-risk system; **Art. 14(4)(b)** requires that overseers stay aware of automation bias. Application dates for high-risk obligations are in flux (one source: 2 Dec 2027 / 2 Aug 2028). Summary. [E for the text, e for the dates] https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-12
- **Temporal docs.** Read. "Because Activities may be retried, these functions may be executed more than once" — so activities must be idempotent; Temporal records completion exactly once. [E] https://docs.temporal.io/activity-definition
- **Inngest.** Each `step.run` result is persisted; on retry, completed steps return stored results (no repeated LLM call); memoization is per run. Vendor docs/blog, summary. [e] https://www.inngest.com/docs/learn/how-functions-are-executed.md
- **Vercel Workflow DevKit.** `"use workflow"` / `"use step"` directives; state persists after each step and resumes from the last completed step; values across the boundary must be serialisable. Summary (docs and third-party pages). [e] https://vercel.com/docs/workflows/concepts.md

### 2.6 Human approval in clinical AI

- **Chen et al., Lancet Digital Health 2024.** GPT-4 drafts of replies to patient messages, edited by radiation oncologists: 58 % usable without edits; physicians judged 7.1 % (11/156) of drafts to risk severe harm and 0.6 % to risk death if unedited; the authors warn that review may not catch errors because clinicians anchor on drafts. [E] https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11829255/
- **EU MDR / MDCG 2019-11 Rev.1 (June 2025).** Intended purpose decides if software is a medical device; a general nutrition tracker is not, an app that computes doses from nutrition intake is. I found no source that classifies patient-specific diet plans; the practitioner-in-the-loop design and the claims made will matter. Summary. [e] https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en
- [J] The human approval stage must show the practitioner what code verified (numbers, flags) separately from what the model wrote, so that approval is not just reading fluent French.

---

## 3. Architecture references

- **Workflows before agents (Anthropic, "Building effective agents").** Read. Prompt chaining with programmatic "gates" between steps; evaluator-optimizer only when there are clear evaluation criteria; start simple and use the API directly before a framework. [E for the vendor's guidance] https://www.anthropic.com/engineering/building-effective-agents
- **Decision by code, wording by model, in finance (CFPB Circular 2022-03).** A creditor using complex algorithms must still give specific and accurate reasons that describe the factors actually considered; a model that prevents this is not permitted. Summary. [E] https://www.consumerfinance.gov/compliance/circulars/circular-2022-03-adverse-action-notification-requirements-in-connection-with-credit-decisions-based-on-complex-algorithms/ [J] The pattern this forces: the decision and its reasons are data produced by the deterministic system; any generated text only renders those reasons.
- **Plan-and-execute / LLM-Modulo / solver-first** (1.2): the plan is a data object that a verifier accepts before execution. [E/e]
- **Workflow engines** (2.5): Temporal (durable execution, activities retried, LLM calls as activities, signals for multi-day human approval; Temporal AI docs) https://docs.temporal.io/ai [e]; Inngest (step memoization, per-step retries) [e]; Vercel Workflow (directives, resume from last step) [e]. [J] For 7-day plans for one practice, a Postgres table of stage records with idempotency keys gives the same properties without a new service; adopt an engine only when multi-day waits or high volume appear.
- **Batch cost and latency.**
  - Anthropic Message Batches: 50 % discount; up to 100,000 requests or 256 MB per batch; most batches finish within 1 hour, expiry at 24 h (expired requests are not billed); results kept 29 days; **not ZDR-eligible** (29-day retention); stacks with prompt caching, cache hit rates 30–98 % best effort; use the 1-hour cache for shared context. Read. [E] https://platform.claude.com/docs/en/build-with-claude/batch-processing
  - OpenAI Batch: 50 % lower cost, separate rate-limit pool, 24 h window; outputs expire after 30 days by default (configurable 1 h–30 d). Summary of official docs. [E] https://developers.openai.com/api/docs/guides/batch
  - [J] Batch suits night pre-generation of weekly plans; it does not suit an interactive repair loop (each round could wait up to 24 h). Check the retention against GDPR obligations for health data before batching patient context.

---

## Implications for REMI

1. **Keep every hard constraint out of the model.** Allergies, evictions, energy ±10 %, protein ≥ target and macro split are decided by code (filter + quantities + optional small MILP/CP-SAT per day). Every measured LLM nutrient figure is off by tens of percent. [E→J]
2. **Use a solver for the day, not the model, when slots interact.** If skeleton gram ranges cannot reach the daily band by local rules, solve quantities per day with a small MILP/CP-SAT (exact, fast, auditable). The model never moves grams. [e→J]
3. **Short ranked choice lists per slot.** Code ranks and cuts each slot's allowed foods to a short list (order of 10–30) with stable ids; do not send hundreds of CIQUAL ids. Accuracy drops with label count, and OpenAI caps enums at 1000 per schema. [E→J]
4. **Never trust the enum alone.** Re-check every chosen id against the allowed set after decoding, with exact-match on id (Anthropic does not guarantee enum casing). A forced grammar can produce a valid but unwanted value. [E]
5. **No patient data in schemas.** Allergen names, patient ids or evictions must not appear in property names or enum values; put them in the message only (Anthropic PHI rule; cached schemas). Use neutral food ids in enums. [E]
6. **Reason, then constrain.** Let the model think in a thinking block or a free step, and constrain only the final selection object; this avoids the format-restriction penalty. [e]
7. **Repair only with deterministic feedback, max one or two rounds.** The re-ask message names the exact failed rule and the offending ids/values from the checker. Keep the best candidate (fewest violations), not the last. Your "refuse after two failures" rule matches the evidence. [E]
8. **Prefer re-sampling to arguing.** When a selection fails a soft check, a fresh independent sample (BestOfN) is often as good as a repair turn and is simpler to audit. [E]
9. **Wording check after writing.** Check the French text by code: every ingredient named in the text must map to a selected id; no grams or kcal in the text that differ from the computed values (or no numbers in text at all; insert numbers from data). This catches "peanut oil" style leaks introduced by wording. [e→J]
10. **LLM judge only for soft quality.** Fluency, appetite appeal, clarity of steps. Never for safety or nutrients. Log the judge verdict as advisory. [E]
11. **Typed stage records with provenance.** Each stage writes one record: input hash, output, schema version, CIQUAL table version, skeleton version, model id, prompt version, validator results, attempt number, timestamps. Use OpenTelemetry GenAI names for spans. This supports EU AI Act Art. 12-style logs if REMI ever falls in scope. [E→J]
12. **Idempotent stages.** Key each stage by (plan id, day, slot, attempt); a retry must re-use a stored model output, not call the model again unless the stage is explicitly re-run. [E]
13. **Practitioner approval screen separates verified facts from generated text.** Show per day: energy and protein vs targets, flags passed, and the evictions checked, then the French text. Do not let a fluent draft hide a numbers problem (automation bias, 7.1 % severe-harm drafts in Chen 2024). [E]
14. **Build REMI's own test set.** No public benchmark covers multi-day plans with allergies + evictions + energy/protein bands. Make 50–100 synthetic patient profiles with hard edge cases (multi-allergy, vegan + high protein, fasting windows, low skill) and measure first-pass and second-pass success and refusal rate per release. [J]
15. **Batch for the night, live for repairs.** Pre-generate weekly plans in a provider batch (50 % cheaper) only after checking retention terms for health data; run repairs and practitioner-requested changes synchronously. [E→J]

### Open gaps
- No peer-reviewed 2024–2026 study of allergen leaks in LLM recipe generation was found.
- No direct measurement of enum-size vs accuracy inside JSON schemas.
- MDR qualification of practitioner-facing diet-plan software: not settled by any source I found; needs regulatory advice.
