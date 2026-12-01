/**
 * The cooking profile of a patient — REM-199.
 *
 * The patient answers three concrete questions, ticks their equipment and,
 * if they want, the cuisines that they like. The answers give one of three
 * levels. The research note (`.icm/docs/research/recipe-generation.md`, §7.3)
 * has the reasons: concrete questions, not one self-rating, and a safe default
 * (an easy recipe suits everyone, a hard one does not).
 *
 * `resolveCookingProfile` is the one reader for recipe generation. It always
 * gives a level, a list of equipment and a list of cuisines, with the defaults
 * when the patient gave no answer. Generation reads it, never the columns.
 *
 * The answers « aime cuisiner » and « temps de cuisine » of the questionnaire
 * stay where they are: they decide how long a recipe may be. The level decides
 * which techniques it may use.
 */

/** The three questions, in the order of the page. */
export const cookingSkillQuestions = ["saute", "rawProtein", "sauce"] as const;

export type CookingSkillQuestion = (typeof cookingSkillQuestions)[number];

/** The patient's words: the page speaks with « tu » (charter, section 2). */
export const cookingSkillQuestionLabels: Record<CookingSkillQuestion, string> =
  {
    saute: "Sais-tu faire revenir des légumes à la poêle ?",
    rawProtein: "Sais-tu cuire une viande ou un poisson cru ?",
    sauce: "Sais-tu préparer une sauce ?",
  };

/** `null`: no answer. A « Non » and no answer give the same level. */
export type CookingSkillAnswers = Record<CookingSkillQuestion, boolean | null>;

export const cookingLevels = [1, 2, 3] as const;

export type CookingLevel = (typeof cookingLevels)[number];

export const cookingLevelLabels: Record<CookingLevel, string> = {
  1: "Je débute",
  2: "Je me débrouille",
  3: "Je cuisine avec plaisir",
};

export const kitchenEquipment = [
  "oven",
  "hob",
  "microwave",
  "blender",
  "steamer",
] as const;

export type KitchenEquipment = (typeof kitchenEquipment)[number];

export const kitchenEquipmentLabels: Record<KitchenEquipment, string> = {
  oven: "Four",
  hob: "Plaques",
  microwave: "Micro-ondes",
  blender: "Mixeur",
  steamer: "Cuit-vapeur",
};

/**
 * The equipment that REMI assumes when the patient ticked none: the hob only
 * (Jamie, 2026-12-01, REM-199 Q3: "Hob only stays"). The recipe check of
 * REM-195 uses the same default.
 */
export const basicKitchenEquipment: readonly KitchenEquipment[] = ["hob"];

export const cuisineStyles = [
  "everyday",
  "mediterranean",
  "italian",
  "asian",
  "oriental",
  "latin_american",
] as const;

export type CuisineStyle = (typeof cuisineStyles)[number];

export const cuisineStyleLabels: Record<CuisineStyle, string> = {
  everyday: "Du quotidien belge et français",
  mediterranean: "Méditerranéenne",
  italian: "Italienne",
  asian: "Asiatique",
  oriental: "Orientale",
  latin_american: "Latino-américaine",
};

/** What the patient's file holds. */
export type CookingProfileEntry = {
  answers: CookingSkillAnswers;
  /** As ticked. Empty: the patient ticked none. */
  equipment: readonly KitchenEquipment[];
  cuisines: readonly CuisineStyle[];
};

/** What generation reads. Never empty where a default exists. */
export type ResolvedCookingProfile = {
  level: CookingLevel;
  /** True when no question has an answer: the level is the default. */
  levelIsDefault: boolean;
  equipment: readonly KitchenEquipment[];
  /** True when the patient ticked no equipment: the list is the basic one. */
  equipmentIsDefault: boolean;
  /** Empty: no preference. */
  cuisines: readonly CuisineStyle[];
};

export const isKitchenEquipment = (value: unknown): value is KitchenEquipment =>
  (kitchenEquipment as readonly unknown[]).includes(value);

export const isCuisineStyle = (value: unknown): value is CuisineStyle =>
  (cuisineStyles as readonly unknown[]).includes(value);

export const noCookingAnswers: CookingSkillAnswers = {
  saute: null,
  rawProtein: null,
  sauce: null,
};

/**
 * The level from the answers: the number of « Oui ». 0 or 1 gives level 1,
 * 2 gives level 2, 3 gives level 3 (Jamie, 2026-12-01, REM-199 Q2).
 */
export const cookingLevelOf = (answers: CookingSkillAnswers): CookingLevel => {
  const yes = cookingSkillQuestions.filter(
    (question) => answers[question] === true,
  ).length;
  if (yes >= 3) {
    return 3;
  }
  return yes === 2 ? 2 : 1;
};

/** Keeps the order of the vocabulary and drops a repeat. */
const inOrder = <T extends string>(
  vocabulary: readonly T[],
  picked: readonly T[],
): T[] => vocabulary.filter((value) => picked.includes(value));

export const resolveCookingProfile = (
  entry: CookingProfileEntry,
): ResolvedCookingProfile => {
  const equipment = inOrder(kitchenEquipment, entry.equipment);
  return {
    level: cookingLevelOf(entry.answers),
    levelIsDefault: cookingSkillQuestions.every(
      (question) => entry.answers[question] === null,
    ),
    equipment:
      equipment.length > 0
        ? equipment
        : inOrder(kitchenEquipment, basicKitchenEquipment),
    equipmentIsDefault: equipment.length === 0,
    cuisines: inOrder(cuisineStyles, entry.cuisines),
  };
};
