/**
 * The food-safety constants of REMI — REM-237, design `moteur-nutritionnel.md`
 * §7, check 8.
 *
 * This file is the one home of the food-safety values: the core temperatures,
 * the rules for cooked rice and the foods that a pregnancy excludes. Each rule
 * gives its official sources, with the address and the date of the read. The
 * recipe check (REM-195) and the weekly plan (REM-91) read this file. This
 * file refuses no recipe.
 *
 * The source rule (Jamie, 2026-12-01, Q1): the strictest official value wins.
 * The search order is AFSCA, the Belgian Superior Health Council (CSS) and
 * Sciensano, then EFSA, ANSES and santé.fr, then Health Canada, USDA FSIS, the
 * NHS and Food Standards Scotland. `belgianSource` says if a Belgian text
 * gives the rule.
 *
 * The food names are names that the compatibility gate (REM-57) knows. A food
 * that the gate does not know (« requin », « marlin », « sushi ») needs no
 * entry: the gate never reads an unknown food as safe (D-30). The test proves
 * both facts.
 *
 * Pure data: no I/O and no clock.
 */

/* ───────────────────────── sources ───────────────────────── */

export type FoodSafetySource = {
  /** The body that publishes the text. */
  body: string;
  /** The title of the page or of the document. */
  title: string;
  url: string;
  /** The day of the read, `YYYY-MM-DD`. */
  readOn: string;
  /** What the read could not confirm, when a part of the page did not load. */
  note?: string;
};

const READ_ON = "2026-12-01";

export const foodSafetySources = {
  healthCanada: {
    body: "Santé Canada",
    title: "Températures de cuisson sécuritaires",
    url: "https://www.canada.ca/fr/sante-canada/services/conseils-generaux-salubrite/temperatures-securitaires-cuisson-interne.html",
    readOn: READ_ON,
  },
  foodStandardsScotland: {
    body: "Food Standards Scotland",
    title: "Food storage — Rice",
    url: "https://www.foodstandards.gov.scot/consumers/food-safety/at-home/rice",
    readOn: READ_ON,
  },
  nhs: {
    body: "NHS (England)",
    title: "Foods to avoid in pregnancy",
    url: "https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/",
    readOn: READ_ON,
  },
  santeFr: {
    body: "Santé publique France (santé.fr)",
    title:
      "Quels aliments éviter et quelles précautions prendre quand on est enceinte ?",
    url: "https://www.sante.fr/node/7070507",
    readOn: READ_ON,
  },
  sciensano: {
    body: "Sciensano (Belgique)",
    title: "Fiche informative Listeria (MATRA), version juillet 2016",
    url: "https://matra.sciensano.be/fiches/Listeria.pdf",
    readOn: READ_ON,
  },
  anses: {
    body: "ANSES",
    title:
      "Éviter les toxi-infections alimentaires en confinement : les bonnes pratiques",
    url: "https://www.anses.fr/fr/content/eviter-les-toxi-infections-alimentaires-en-confinement-les-bonnes-pratiques",
    readOn: READ_ON,
    note: "La page demande une vérification anti-robot. La valeur de 70 °C à cœur vient du résumé du moteur de recherche, pas de la page.",
  },
} as const satisfies Record<string, FoodSafetySource>;

/* ───────────────────────── core temperatures ───────────────────────── */

export type CoreTemperatureRule = {
  id: string;
  /** What the rule covers, in French, for the documentation page. */
  label: string;
  /** The form of the food that the rule covers. */
  form: "pieces" | "whole" | "minced" | "dish" | "any";
  /** The food names that the gate knows. Empty for a dish (« restes »). */
  foods: readonly string[];
  /** The lowest core temperature, in °C. */
  minCoreC: number;
  /** The rest after cooking, in minutes, when the source asks for one. */
  restMinutes?: number;
  belgianSource: boolean;
  sources: readonly FoodSafetySource[];
};

const POULTRY = ["poulet", "dinde", "canard", "volaille"] as const;
const RED_MEAT = ["bœuf", "veau", "agneau"] as const;

/**
 * The lowest core temperatures. No Belgian text gives core temperatures
 * (research of 2026-11-30, annexe D §4): Health Canada gives the strictest
 * official values that were read. USDA FSIS refused the read (HTTP 403).
 */
export const coreTemperatureRules = [
  {
    id: "volaille-morceaux",
    label: "Volaille en morceaux ou hachée",
    form: "pieces",
    foods: POULTRY,
    minCoreC: 74,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "volaille-entiere",
    label: "Volaille entière",
    form: "whole",
    foods: POULTRY,
    minCoreC: 82,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "viande-hachee",
    label: "Viande hachée de bœuf, de veau, d'agneau ou de porc",
    form: "minced",
    foods: [...RED_MEAT, "porc", "viande hachée", "saucisse"],
    minCoreC: 71,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "viande-rouge-piece",
    label: "Pièce entière de bœuf, de veau ou d'agneau",
    form: "pieces",
    foods: RED_MEAT,
    minCoreC: 63,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "porc-piece",
    label: "Pièce entière de porc",
    form: "pieces",
    foods: ["porc"],
    minCoreC: 71,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "plat-aux-oeufs",
    label: "Plat à base d'œufs (omelette, quiche, frittata)",
    form: "dish",
    foods: ["œuf", "omelette"],
    minCoreC: 74,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "poisson",
    label: "Poisson",
    form: "any",
    foods: ["poisson", "saumon", "thon", "truite", "maquereau", "hareng"],
    minCoreC: 70,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "fruits-de-mer",
    label: "Crustacés et mollusques",
    form: "any",
    foods: ["fruits de mer", "crevette", "moule", "palourde", "saint-jacques"],
    minCoreC: 74,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
  {
    id: "restes",
    label: "Restes réchauffés",
    form: "dish",
    foods: [],
    minCoreC: 74,
    belgianSource: false,
    sources: [foodSafetySources.healthCanada],
  },
] as const satisfies readonly CoreTemperatureRule[];

export type CoreTemperatureRuleId = (typeof coreTemperatureRules)[number]["id"];

/**
 * The risk-profile flag of a pregnancy, as REM-239 names it in
 * `safety.riskProfile.flags` of the resolved protocol.
 */
export const PREGNANCY_FLAG = "grossesse";

/**
 * For a pregnancy, each meat is cooked to 70 °C at least, with no pink
 * (Jamie, 2026-12-01, Q6: the pregnancy profile only). The other risk profiles
 * keep the values of all patients.
 */
export const pregnancyMeatRule = {
  id: "grossesse-viande",
  label: "Grossesse : toute viande bien cuite, sans rose",
  minCoreC: 70,
  belgianSource: false,
  sources: [foodSafetySources.santeFr, foodSafetySources.anses],
} as const satisfies Omit<CoreTemperatureRule, "form" | "foods">;

/** The meat rules that the pregnancy rule raises. Fish and dishes keep theirs. */
const MEAT_RULES: ReadonlySet<CoreTemperatureRuleId> = new Set([
  "volaille-morceaux",
  "volaille-entiere",
  "viande-hachee",
  "viande-rouge-piece",
  "porc-piece",
]);

/**
 * The lowest core temperature of a rule for a patient with these risk flags.
 * The pregnancy flag raises a meat rule to 70 °C. No other flag changes it.
 */
export const minCoreTemperatureFor = (
  ruleId: CoreTemperatureRuleId,
  riskFlags: readonly string[],
): number => {
  const rule = coreTemperatureRules.find((entry) => entry.id === ruleId);
  if (!rule) {
    throw new Error(`no core-temperature rule ${ruleId}`);
  }
  return riskFlags.includes(PREGNANCY_FLAG) && MEAT_RULES.has(ruleId)
    ? Math.max(rule.minCoreC, pregnancyMeatRule.minCoreC)
    : rule.minCoreC;
};

/* ───────────────────────── cooked rice ───────────────────────── */

/**
 * Cooked rice can carry spores of Bacillus cereus that cooking does not kill.
 * The weekly plan (REM-91) applies this rule to rice cooked in advance (Q4).
 * A recipe check refuses only a text that reheats rice twice.
 */
export const cookedRiceRule = {
  id: "riz-cuit",
  label: "Riz cuit : refroidi dans l'heure, mangé dans les 24 heures, réchauffé une fois",
  foods: ["riz"],
  coolWithinMinutes: 60,
  eatWithinHours: 24,
  maxReheats: 1,
  belgianSource: false,
  sources: [foodSafetySources.foodStandardsScotland],
} as const;

/* ───────────────────────── pregnancy ───────────────────────── */

/**
 * When an exclusion applies to an ingredient:
 * - `always`: each time the recipe names the food.
 * - `raw`: when the food is raw. The food is raw when its name or its note
 *   holds a word of `RAW_WORDS`, or when no cooking step uses it (REM-195
 *   reads the steps).
 */
export type PregnancyExclusionWhen = "always" | "raw";

export type PregnancyExclusion = {
  id: string;
  label: string;
  /** The food names that the gate knows. */
  foods: readonly string[];
  when: PregnancyExclusionWhen;
  belgianSource: boolean;
  sources: readonly FoodSafetySource[];
};

/**
 * The words that make a food raw or not cooked through. The gate drops « cru »
 * and « crue » as filler words, so it cannot read them: REM-195 reads them in
 * the ingredient name and note.
 */
export const RAW_WORDS = [
  "cru",
  "crue",
  "crus",
  "crues",
  "tartare",
  "carpaccio",
  "saignant",
  "saignante",
  "rosé",
  "rosée",
  "mi-cuit",
  "mi-cuite",
  "coulant",
  "coulants",
  "mollet",
  "mollets",
  "à la coque",
  "poché",
  "pochés",
  "gravlax",
  "ceviche",
  "sushi",
  "sashimi",
  "au lait cru",
] as const;

/**
 * The foods that a pregnancy excludes (Jamie, 2026-12-01, Q5: all six). The
 * weekly limits (tuna, oily fish, caffeine) belong to the weekly plan and are
 * not here.
 */
export const pregnancyExclusions = [
  {
    id: "lait-cru",
    label: "Lait cru et produits au lait cru",
    foods: ["lait", "fromage", "beurre", "crème", "yaourt"],
    when: "raw",
    belgianSource: true,
    sources: [
      foodSafetySources.sciensano,
      foodSafetySources.santeFr,
      foodSafetySources.nhs,
    ],
  },
  {
    id: "fromage-pate-molle-persillee",
    label: "Fromage à pâte molle ou persillée, même pasteurisé",
    foods: ["brie", "camembert", "roquefort"],
    when: "always",
    belgianSource: true,
    sources: [foodSafetySources.sciensano, foodSafetySources.santeFr],
  },
  {
    id: "viande-crue",
    label: "Viande crue ou peu cuite",
    foods: [
      "bœuf",
      "veau",
      "porc",
      "agneau",
      "poulet",
      "dinde",
      "canard",
      "volaille",
      "lapin",
      "gibier",
      "viande",
      "viande hachée",
      // The gate knows it since REM-234 (« américain », « steak tartare »).
      // It is raw each time: « tartare » is a raw word too (REM-242).
      "tartare",
    ],
    when: "raw",
    belgianSource: true,
    sources: [
      foodSafetySources.sciensano,
      foodSafetySources.santeFr,
      foodSafetySources.nhs,
    ],
  },
  {
    id: "charcuterie-crue",
    label: "Charcuterie crue ou fumée, sauf cuite à cœur",
    foods: ["jambon", "saucisson", "chorizo", "charcuterie", "pancetta"],
    when: "raw",
    belgianSource: true,
    sources: [foodSafetySources.sciensano, foodSafetySources.nhs],
  },
  {
    id: "foie",
    label: "Foie et produits de foie",
    foods: ["foie", "foie gras"],
    when: "always",
    belgianSource: false,
    sources: [foodSafetySources.nhs],
  },
  {
    id: "poisson-fume",
    label: "Poisson fumé",
    foods: ["saumon fumé"],
    when: "always",
    belgianSource: true,
    sources: [foodSafetySources.sciensano, foodSafetySources.santeFr],
  },
  {
    id: "poisson-cru",
    label: "Poisson cru",
    foods: ["poisson", "saumon", "thon", "truite", "maquereau", "hareng"],
    when: "raw",
    belgianSource: true,
    sources: [foodSafetySources.sciensano, foodSafetySources.nhs],
  },
  {
    id: "fruits-de-mer-crus",
    label: "Fruits de mer et coquillages crus",
    foods: [
      "fruits de mer",
      "huître",
      "moule",
      "palourde",
      "crevette",
      "saint-jacques",
    ],
    when: "raw",
    belgianSource: false,
    sources: [foodSafetySources.santeFr, foodSafetySources.nhs],
  },
  {
    id: "oeuf-cru",
    label: "Œuf cru ou coulant, et préparation à l'œuf cru",
    foods: ["œuf"],
    when: "raw",
    belgianSource: true,
    sources: [
      foodSafetySources.sciensano,
      foodSafetySources.santeFr,
      foodSafetySources.nhs,
    ],
  },
  {
    id: "mayonnaise",
    label: "Mayonnaise maison (œuf cru)",
    foods: ["mayonnaise"],
    when: "always",
    belgianSource: true,
    sources: [foodSafetySources.sciensano, foodSafetySources.santeFr],
  },
  {
    id: "espadon-requin-marlin",
    label: "Espadon, requin et marlin",
    foods: ["espadon"],
    when: "always",
    belgianSource: false,
    sources: [foodSafetySources.nhs],
  },
] as const satisfies readonly PregnancyExclusion[];

/**
 * Foods that the sources exclude for a pregnancy and that the gate does not
 * know. They need no entry: the gate never shows an unknown food (D-30). The
 * test proves that the gate does not know them. When the lexicon learns one,
 * the test fails, and the food moves to `pregnancyExclusions`.
 */
export const pregnancyFoodsUnknownToTheGate = [
  "requin",
  "marlin",
  "rillettes",
  "sushi",
  "carpaccio",
  "gravlax",
  "tiramisu",
] as const;
