import type { ComponentProps } from "react";
import type { GeneratedRecipe } from "@remi/services/server";
import { Typography } from "@remi/ui/server";
import { AssignRecipeForm } from "../assign-recipe-form";
import { GeneratedRecipes } from "../generated-recipes";
import { RecipeAssignments } from "../recipe-assignments";
import { SectionFold } from "../section-fold";

type Entries = ComponentProps<typeof RecipeAssignments>["entries"];

type Props = {
  patientId: string;
  assigned: Entries;
  past: Entries;
  /** The recipes that REMI generated around today (REM-193). */
  generated: readonly GeneratedRecipe[];
  /** The active library: an archived recipe is out of circulation. */
  library: ComponentProps<typeof AssignRecipeForm>["recipes"];
  today: string;
};

/**
 * « Recettes »: the current ones, the assign form, the previous ones, then the
 * recipes that REMI generated, each with its dish skeleton.
 */
export const RecipesSection = ({
  patientId,
  assigned,
  past,
  generated,
  library,
  today,
}: Props) => (
  <>
    {assigned.length === 0 ? (
      <Typography size="sm" tone="muted">
        Aucune recette attribuée pour le moment.
      </Typography>
    ) : (
      <RecipeAssignments entries={assigned} today={today} />
    )}

    <AssignRecipeForm patientId={patientId} recipes={library} today={today} />

    {past.length > 0 ? (
      <SectionFold
        id="past-recipes"
        label="Recettes précédentes"
        count={past.length}
      >
        <RecipeAssignments entries={past} today={today} />
      </SectionFold>
    ) : null}

    {generated.length > 0 ? (
      <SectionFold
        id="generated-recipes"
        label="Recettes générées par REMI"
        count={generated.length}
      >
        <GeneratedRecipes recipes={generated} />
      </SectionFold>
    ) : null}
  </>
);
