import type { GeneratedRecipe } from "@remi/services/server";
import { formatDate, skeletonOf } from "@remi/services/shared";
import { Badge, Typography } from "@remi/ui/server";

const mealLabels = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  snack: "Collation",
  dinner: "Dîner",
} as const;

type Props = {
  recipes: readonly GeneratedRecipe[];
};

/**
 * The recipes that REMI generated for the patient, for the practitioner only
 * (REM-193). Each one names the dish skeleton that it comes from, and whether
 * that skeleton was « vérifié » when REMI generated the recipe. The patient
 * never reads this (Jamie, 2026-12-01, Q4).
 */
export const GeneratedRecipes = ({ recipes }: Props) => (
  <ul className="flex flex-col gap-1">
    {recipes.map((recipe) => {
      const key = recipe.content.skeleton;
      const skeleton = key === undefined ? null : skeletonOf(key);
      return (
        <li
          key={recipe.id}
          className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-4 py-2"
        >
          <Typography as="span" size="sm" weight="medium">
            {recipe.title}
          </Typography>
          <Typography as="span" size="xs" tone="muted">
            {`${formatDate(recipe.plannedOn)} · ${mealLabels[recipe.meal]}`}
          </Typography>
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {key === undefined ? (
              <Typography as="span" size="xs" tone="muted">
                Sans canevas
              </Typography>
            ) : (
              <>
                <Typography as="span" size="xs">
                  {`Canevas : ${skeleton?.title ?? key}`}
                </Typography>
                <Badge
                  variant={recipe.content.skeletonVerified ? "success" : "warning"}
                  tone="subtle"
                  size="sm"
                >
                  {recipe.content.skeletonVerified ? "vérifié" : "non vérifié"}
                </Badge>
              </>
            )}
          </span>
        </li>
      );
    })}
  </ul>
);
