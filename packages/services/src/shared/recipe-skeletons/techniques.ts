import type { Technique } from "./schema";

/**
 * The technique table (REM-193, section 7.3 of the recipe plan). Each row is
 * one gesture with its level:
 * - 1: assemble, cut roughly, boil, bake on a tray, heat a canned or frozen
 *   food, cook in a microwave.
 * - 2: sauté, sear, cook a fish in a pan, make a vinaigrette, cook two things
 *   at the same time.
 * - 3: a sauce that can fail, a step where timing is critical, a fine cut.
 *
 * A step of a skeleton names one key of this table. The level of a variant is
 * at least the level of its most difficult technique.
 */
export const techniques: readonly Technique[] = [
  { key: "assemble", label: "Assembler", level: 1, equipment: [] },
  {
    key: "rinse",
    label: "Rincer et égoutter",
    level: 1,
    equipment: [],
  },
  {
    key: "cut_rough",
    label: "Couper grossièrement",
    level: 1,
    equipment: [],
  },
  { key: "whisk", label: "Battre à la fourchette", level: 1, equipment: [] },
  { key: "season", label: "Assaisonner", level: 1, equipment: [] },
  {
    key: "boil",
    label: "Cuire dans l'eau bouillante",
    level: 1,
    equipment: ["hob"],
  },
  {
    key: "simmer",
    label: "Laisser mijoter à couvert",
    level: 1,
    equipment: ["hob"],
  },
  {
    key: "heat_ready",
    label: "Réchauffer un aliment en conserve, surgelé ou précuit",
    level: 1,
    equipment: ["hob"],
  },
  {
    key: "microwave",
    label: "Cuire au micro-ondes",
    level: 1,
    equipment: ["microwave"],
  },
  {
    key: "bake_tray",
    label: "Cuire au four sur une plaque",
    level: 1,
    equipment: ["oven"],
  },
  {
    key: "scramble",
    label: "Cuire des œufs brouillés",
    level: 1,
    equipment: ["hob"],
  },
  {
    key: "dice",
    label: "Couper en dés réguliers",
    level: 2,
    equipment: [],
  },
  {
    key: "saute",
    label: "Faire revenir à la poêle",
    level: 2,
    equipment: ["hob"],
  },
  {
    key: "sear",
    label: "Saisir une viande ou un poisson",
    level: 2,
    equipment: ["hob"],
  },
  {
    key: "vinaigrette",
    label: "Faire une vinaigrette",
    level: 2,
    equipment: [],
  },
  {
    key: "fold_omelette",
    label: "Cuire et plier une omelette",
    level: 2,
    equipment: ["hob"],
  },
  {
    key: "two_at_once",
    label: "Cuire deux préparations en même temps",
    level: 2,
    equipment: ["hob"],
  },
  {
    key: "fine_cut",
    label: "Ciseler finement",
    level: 3,
    equipment: [],
  },
  {
    key: "toast_spices",
    label: "Torréfier des épices à sec, sans les brûler",
    level: 3,
    equipment: ["hob"],
  },
  {
    key: "emulsion",
    label: "Monter une sauce émulsionnée",
    level: 3,
    equipment: [],
  },
];
