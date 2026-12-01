/**
 * The schemas of the dish skeletons (« canevas »), the flavour profiles and
 * the technique table — REM-193, D-34 as Jamie changed it on 2026-11-20.
 *
 * A skeleton is a dish family that a cook knows how to make: its slots, a
 * range of grams for each slot, its ratios, and its steps for each cooking
 * level that it permits. A flavour profile is a coherent seasoning. The
 * technique table gives the level and the equipment of each gesture.
 *
 * The three are data of the code, not rows of the database. The practitioner
 * reads a skeleton in the console and marks it « vérifié »; that mark is the
 * only thing that is stored (`db/services/recipe-skeletons`).
 *
 * The module is isomorphic: no I/O, no clock. The console renders the same
 * values that the generation reads.
 */

import { z } from "zod";
import { dishRoles } from "../food-record";
import { mealOrientations, mealSlots } from "../meal-configuration";
import { recipeEquipment } from "../structured-recipe";

/** A key of data: lowercase words joined by `_`. It never changes. */
const keySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, "a key is lowercase words joined by _")
  .max(60);

const frenchText = (max: number) => z.string().trim().min(1).max(max);

const levelSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

/* ───────────────────────── techniques ───────────────────────── */

export const techniqueSchema = z.object({
  key: keySchema,
  /** The gesture as a person says it: « Faire revenir à la poêle ». */
  label: frenchText(80),
  /** 1 is a gesture that a beginner does. 3 is a gesture that can fail. */
  level: levelSchema,
  /** The equipment that the gesture needs. Empty: a knife and a bowl. */
  equipment: z.array(z.enum(recipeEquipment)),
});

export type Technique = z.infer<typeof techniqueSchema>;

/* ───────────────────────── flavour profiles ───────────────────────── */

const wordsSchema = z.array(frenchText(60)).max(12);

/**
 * One spice of a profile (REM-243): the word that the patient reads, and the
 * CIQUAL code of its food. The assembler writes the code on the spice line, so
 * the check and the gate read the spice as they read each other ingredient.
 */
export const profileSpiceSchema = z.object({
  name: frenchText(60),
  /** CIQUAL's `alim_code`. A test proves it exists in the CIQUAL table. */
  foodCode: z.string().regex(/^[0-9]+$/, "a CIQUAL code is digits"),
});

export type ProfileSpice = z.infer<typeof profileSpiceSchema>;

export const flavourProfileSchema = z.object({
  key: keySchema,
  title: frenchText(80),
  /** One sentence: the cuisine and what the profile tastes of. */
  description: frenchText(240),
  aromatics: wordsSchema,
  herbs: wordsSchema,
  spices: z.array(profileSpiceSchema).max(12),
  acids: wordsSchema.min(1),
  fats: wordsSchema.min(1),
});

export type FlavourProfile = z.infer<typeof flavourProfileSchema>;

/* ───────────────────────── skeletons ───────────────────────── */

export const skeletonSlotSchema = z.object({
  /** The name that a step writes between braces: `{legumes}`. */
  key: keySchema,
  label: frenchText(60),
  /** The role in the dish: a food record with this role fills the slot. */
  role: z.enum(dishRoles),
  /** The weight for one portion, in grams. */
  minGrams: z.number().positive().max(1000),
  maxGrams: z.number().positive().max(1000),
  required: z.boolean(),
  /** A few foods that fill the slot well, for the person who reads. */
  examples: z.array(frenchText(60)).max(8),
});

export type SkeletonSlot = z.infer<typeof skeletonSlotSchema>;

/** The ratio of the grams of `slot` to the grams of `per`. */
export const skeletonRatioSchema = z.object({
  slot: keySchema,
  per: keySchema,
  min: z.number().positive().max(20),
  max: z.number().positive().max(20),
  /** Why the ratio holds, in one sentence. */
  note: frenchText(200),
});

export type SkeletonRatio = z.infer<typeof skeletonRatioSchema>;

const minutesRangeSchema = z
  .object({
    min: z.number().int().min(1).max(240),
    max: z.number().int().min(1).max(240),
  })
  .nullable();

export const skeletonStepSchema = z.object({
  /** The text of the step. A slot is written `{key}`. */
  text: frenchText(400),
  technique: keySchema,
  minutes: minutesRangeSchema,
  /** The oven temperature in °C, or null. */
  temperatureC: z.number().int().min(30).max(300).nullable(),
});

export type SkeletonStep = z.infer<typeof skeletonStepSchema>;

export const skeletonVariantSchema = z.object({
  level: levelSchema,
  steps: z.array(skeletonStepSchema).min(1).max(20),
});

export type SkeletonVariant = z.infer<typeof skeletonVariantSchema>;

export const skeletonSchema = z.object({
  key: keySchema,
  title: frenchText(100),
  description: frenchText(300),
  meals: z.array(z.enum(mealSlots)).min(1),
  orientations: z.array(z.enum(mealOrientations)).min(1),
  slots: z.array(skeletonSlotSchema).min(2).max(12),
  ratios: z.array(skeletonRatioSchema).max(6),
  profiles: z.array(keySchema).min(1).max(10),
  /**
   * True when the dish cannot be made at level 1. The skeleton then has no
   * variant of level 1, and it is never given to a beginner.
   */
  notForBeginners: z.boolean(),
  /** One variant for each level that the dish permits, from the lowest. */
  variants: z.array(skeletonVariantSchema).min(1).max(3),
});

export type Skeleton = z.infer<typeof skeletonSchema>;
