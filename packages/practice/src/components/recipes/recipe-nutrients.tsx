import type { RecipeNutrientEstimate } from "@remi/services/server";
import {
  formatCoverage,
  formatNumber,
  formatRecipeNutrient,
  kitchenQuantityText,
  NUTRIENT_COVERAGE_THRESHOLD,
  recipeNutrientKeys,
  recipeNutrientSources,
  type RecipeNutrients as Nutrients,
} from "@remi/services/shared";
import { Typography } from "@remi/ui/server";

const NOT_COMPUTED = "Non calculé";
const NO_VALUE = "—";

type Line = RecipeNutrientEstimate["lines"][number];

/**
 * Why a line is not counted, or null when the line is counted. A line with no
 * weight stops the calculation. A line with no food lowers the coverage.
 */
const blockOf = (line: Line): string | null => {
  if (line.grams === null) {
    return "pas de quantité en grammes";
  }
  if (line.foodCode === null) {
    return "pas de code CIQUAL, non compté";
  }
  return line.foodName === null ? "code CIQUAL inconnu, non compté" : null;
};

/**
 * The sentences under the table about the coverage (REM-235): one for all the
 * components when they have the same coverage, else one for each component.
 */
const coverageNotes = (nutrients: Nutrients): string[] => {
  const partial = recipeNutrientKeys.flatMap((key) => {
    const { coverage } = nutrients[key];
    return coverage !== null && coverage < 1
      ? [{ key, text: formatCoverage(coverage) }]
      : [];
  });
  if (partial.length === 0) {
    return [];
  }
  const [first] = partial;
  const notes =
    first !== undefined &&
    partial.length === recipeNutrientKeys.length &&
    partial.every(({ text }) => text === first.text)
      ? [`Données CIQUAL pour ${first.text} du poids des ingrédients.`]
      : partial.map(
          ({ key, text }) =>
            `${recipeNutrientSources[key].label} : données CIQUAL pour ${text} du poids des ingrédients.`,
        );
  if (
    recipeNutrientKeys.some(
      (key) =>
        !nutrients[key].ok &&
        nutrients[key].reason === "coverage_below_threshold",
    )
  ) {
    notes.push(
      `Sous ${formatCoverage(NUTRIENT_COVERAGE_THRESHOLD)}, REMI ne donne pas de total.`,
    );
  }
  return notes;
};

/** The sentence about « traces » and « < x », when a total counts one. */
const markerNote = (nutrients: Nutrients): string | null => {
  const counted = recipeNutrientKeys.map((key) => nutrients[key]);
  const traces = counted.some((result) => result.ok && result.traces);
  const lessThan = counted.some((result) => result.ok && result.lessThan);
  if (!traces && !lessThan) {
    return null;
  }
  return [
    traces ? "Une valeur CIQUAL « traces » compte 0." : null,
    lessThan ? "Une valeur CIQUAL « < x » compte la moitié de x." : null,
  ]
    .filter((part) => part !== null)
    .join(" ");
};

type Props = {
  /** Null for a recipe of the old form: it has no structured ingredient. */
  estimate: RecipeNutrientEstimate | null;
};

/**
 * The energy and the macronutrients of a recipe, for the practitioner
 * (REM-191). Each value is an estimate that code computed from CIQUAL. A value
 * that the code cannot compute reads « Non calculé »: the table never shows a
 * total whose coverage is below the threshold (REM-235). A coverage below
 * 100 % is said under the table. The lines below the table say what was
 * counted, with the CIQUAL name of each food, which states its raw or
 * cooked form, and with the quantity as the patient reads it in the kitchen
 * units of the food.
 */
export const RecipeNutrients = ({ estimate }: Props) => {
  if (estimate === null) {
    return (
      <Typography size="sm" tone="muted">
        {NOT_COMPUTED} — cette recette n&apos;a pas d&apos;ingrédients
        structurés.
      </Typography>
    );
  }
  const { nutrients, lines } = estimate;
  const noWeight = lines.some((line) => line.grams === null);
  const notes = coverageNotes(nutrients);
  const markers = markerNote(nutrients);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="table"
        aria-label="Estimation des valeurs nutritionnelles"
        className="border-border grid grid-cols-[1fr_auto_auto] gap-x-6 gap-y-1.5 rounded-lg border p-3"
      >
        <div role="row" className="contents">
          {["Estimation", "Par portion", "Recette entière"].map((heading) => (
            <Typography
              key={heading}
              role="columnheader"
              size="xs"
              tone="muted"
              weight="medium"
            >
              {heading}
            </Typography>
          ))}
        </div>
        {recipeNutrientKeys.map((key) => {
          const result = nutrients[key];
          return (
            <div key={key} role="row" className="contents">
              <Typography role="rowheader" size="sm">
                {recipeNutrientSources[key].label}
              </Typography>
              <Typography role="cell" size="sm" weight="medium">
                {result.ok
                  ? formatRecipeNutrient(key, result.portion)
                  : NOT_COMPUTED}
              </Typography>
              <Typography role="cell" size="sm" tone="muted">
                {result.ok
                  ? formatRecipeNutrient(key, result.recipe)
                  : NOT_COMPUTED}
              </Typography>
            </div>
          );
        })}
      </div>

      {notes.map((note) => (
        <Typography key={note} size="sm" tone="muted">
          {note}
        </Typography>
      ))}

      {markers === null ? null : (
        <Typography size="sm" tone="muted">
          {markers}
        </Typography>
      )}

      {noWeight ? (
        <Typography size="sm" tone="muted">
          Sans la quantité en grammes de chaque ingrédient, REMI ne connaît pas
          le poids de la recette et ne donne pas de total. Choisissez un aliment
          CIQUAL et une quantité en grammes sous les ingrédients de la recette,
          puis enregistrez.
        </Typography>
      ) : null}

      <div
        role="table"
        aria-label="Ingrédients comptés dans l'estimation"
        className="border-border grid grid-cols-[1fr_6.5rem_1.5fr] gap-x-3 gap-y-1.5 rounded-lg border p-3"
      >
        <div role="row" className="contents">
          {["Ingrédient", "Quantité", "Aliment CIQUAL compté"].map(
            (heading) => (
              <Typography
                key={heading}
                role="columnheader"
                size="xs"
                tone="muted"
                weight="medium"
              >
                {heading}
              </Typography>
            ),
          )}
        </div>
        {lines.map((line, index) => {
          const block = blockOf(line);
          return (
            // The lines have no id, and two lines can be equal: the place is the key.
            <div key={index} role="row" className="contents">
              <Typography role="cell" size="sm">
                {line.name}
              </Typography>
              <Typography role="cell" size="sm">
                {line.grams === null
                  ? NO_VALUE
                  : `${formatNumber(line.grams)} g`}
                {/* What the patient reads, when it is not the grams. */}
                {line.shown !== null &&
                line.shown !== kitchenQuantityText(line.grams ?? 0, null) ? (
                  <Typography
                    as="span"
                    size="xs"
                    tone="muted"
                    className="block"
                  >
                    {line.grams === null
                      ? line.shown
                      : `affiché : ${line.shown}`}
                  </Typography>
                ) : null}
              </Typography>
              <Typography role="cell" size="sm">
                {line.foodName ?? NO_VALUE}
                {block === null ? null : (
                  <Typography as="span" size="sm" tone="muted">
                    {line.foodName === null ? " " : " — "}
                    {block}
                  </Typography>
                )}
              </Typography>
            </div>
          );
        })}
      </div>
    </div>
  );
};
