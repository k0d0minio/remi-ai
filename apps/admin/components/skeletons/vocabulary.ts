import type { SkeletonVerification } from "@remi/services/server";
import type { Intent } from "@remi/ui/server";

/**
 * How the dish skeletons read in the console (REM-193). One place, so that
 * the list and the page of a skeleton say the same words.
 */

export const verificationLabels: Record<SkeletonVerification["state"], string> =
  {
    verified: "vérifié",
    not_verified: "non vérifié",
    // The data changed after the mark: it needs a new reading.
    changed: "non vérifié — modifié depuis",
  };

export const verificationIntents: Record<
  SkeletonVerification["state"],
  Intent
> = {
  verified: "success",
  not_verified: "warning",
  changed: "warning",
};

export const mealLabels = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  snack: "Collation",
  dinner: "Dîner",
} as const;

export const orientationLabels = {
  protein_fat: "Protéiné et lipidique",
  complete_balanced: "Complet et équilibré",
  light_plant: "Léger à dominante végétale",
  carb_leaning: "Plutôt glucidique",
  free: "Libre / selon les besoins",
} as const;

export const levelLabels = {
  1: "Niveau 1 — je débute",
  2: "Niveau 2 — je me débrouille",
  3: "Niveau 3 — je cuisine avec plaisir",
} as const;
