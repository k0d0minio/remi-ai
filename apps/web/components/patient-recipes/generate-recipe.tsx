"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { localePath, type Locale } from "@remi/services/shared";
import { Button } from "@remi/ui";
import { Typography } from "@remi/ui/server";
import type { Content } from "@/lib/content/types";
import { recipePath } from "@/lib/patient-auth/paths";
import { generateRecipeAction } from "@/lib/recipe-generation/actions";
import type { RecipeGenerationError } from "@/lib/recipe-generation/state";

type Props = {
  locale: Locale;
  content: Content["patientRecipes"]["generate"];
};

/**
 * « Propose-moi une recette » (REM-198): REMI makes one recipe for the next
 * meal, and the patient opens it. With no recipe, the patient reads the
 * message of excuse, and no recipe of secours.
 */
export const GenerateRecipe = ({ locale, content }: Props) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<RecipeGenerationError | null>(null);

  const generate = () => {
    setError(null);
    startTransition(async () => {
      const result = await generateRecipeAction();
      if (result.ok) {
        router.push(localePath(locale, recipePath(result.id)));
        return;
      }
      if (result.error === "signed_out") {
        router.refresh();
      }
      setError(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        size="lg"
        className="min-h-11"
        disabled={pending}
        onClick={generate}
      >
        {pending ? content.pending : content.action}
      </Button>
      <div aria-live="polite">
        {pending ? (
          <Typography size="sm" tone="muted">
            {content.pendingHint}
          </Typography>
        ) : error ? (
          <Typography size="sm" className="text-error-text" role="alert">
            {content.apology}
          </Typography>
        ) : null}
      </div>
    </div>
  );
};
