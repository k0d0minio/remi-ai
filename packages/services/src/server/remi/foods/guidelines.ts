/**
 * The Belgian food guidelines, as a soft preference — REM-196.
 *
 * Source: Conseil Supérieur de la Santé, « Recommandations alimentaires pour
 * la population belge adulte » (avis 9284, 2019): more fish, more legumes,
 * whole grains in place of refined ones, less red meat and less processed
 * meat. Morgane has not validated how this file reads a food.
 *
 * A guideline marks a food only where the protocol of the patient says
 * nothing on it. It never removes a food.
 *
 * Pure: no I/O and no clock. It reads the record of the food (its tags), its
 * CIQUAL sub-group and its CIQUAL name.
 */

import type { GateFood } from "../../../ai/compatibility";

/** What a guideline reads of a food. */
export type GuidelineFood = {
  gate: GateFood;
  /** The CIQUAL sub-group: « poissons crus », « charcuteries »… */
  subGroupName: string;
};

export type GuidelineMark = { kind: "favour" | "limit"; label: string };

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const hasFamily = (food: GuidelineFood, family: string) =>
  food.gate.contains.some((tag) => tag === family || tag.startsWith(`${family}:`));

/** Red meat in the sense of the guidelines: not poultry, not rabbit. */
const RED_MEAT_TAGS: readonly string[] = [
  "meat:beef",
  "meat:veal",
  "meat:pork",
  "meat:lamb",
];

type Guideline = GuidelineMark & { matches: (food: GuidelineFood) => boolean };

/** In order: the first guideline that matches a food marks it. */
const GUIDELINES: readonly Guideline[] = [
  {
    kind: "limit",
    label: "Viande transformée",
    matches: (food) => plain(food.subGroupName).includes("charcuterie"),
  },
  {
    kind: "limit",
    label: "Viande rouge",
    matches: (food) =>
      food.gate.contains.some((tag) => RED_MEAT_TAGS.includes(tag)),
  },
  {
    kind: "favour",
    label: "Poisson",
    matches: (food) => hasFamily(food, "fish"),
  },
  {
    kind: "favour",
    label: "Légumineuses",
    matches: (food) => plain(food.subGroupName).includes("legumineuse"),
  },
  {
    kind: "favour",
    label: "Céréales complètes",
    matches: (food) => /\b(complet|complete|integral|integrale)s?\b/.test(
      plain(food.gate.name),
    ),
  },
];

/** The mark of the Belgian guidelines for a food, or null. */
export const guidelineOf = (food: GuidelineFood): GuidelineMark | null => {
  const found = GUIDELINES.find((guideline) => guideline.matches(food));
  return found ? { kind: found.kind, label: found.label } : null;
};
