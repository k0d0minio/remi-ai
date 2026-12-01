import { Button } from "@remi/ui";
import { Badge, Field, Input, Typography } from "@remi/ui/server";
import {
  allergenLabels,
  dietLabels,
  intoleranceLabels,
  type AllowedFoods,
} from "@remi/services/shared";
import { SectionFold } from "../section-fold";

type Props = {
  /** The path of the patient file, with no query: the form reloads it. */
  action: string;
  /** The day of the list, `YYYY-MM-DD`. */
  day: string;
  /** Null when the list could not be read. The page then says so. */
  list: AllowedFoods | null;
};

/** The name of the query parameter that holds the day of the list. */
export const ALLOWED_FOODS_DAY_PARAM = "aliments";

type Reason = AllowedFoods["removed"][number]["reasons"][number];

const labelOf = (labels: Record<string, { fr: string }>, key: string) =>
  Object.hasOwn(labels, key) ? (labels[key]?.fr ?? key) : key;

/** A reason of the gate, in her words. */
const reasonText = (reason: Reason): string => {
  const [key = "", sub] = reason.rule.split("/");
  switch (reason.source) {
    case "allergy":
      return key.startsWith("other:")
        ? `Allergie : ${key.slice("other:".length).trim()}`
        : `Allergie : ${labelOf(allergenLabels, key)}${sub ? ` (${sub})` : ""}`;
    case "intolerance":
      return key.startsWith("other:")
        ? `Intolérance : ${key.slice("other:".length).trim()}`
        : `Intolérance : ${labelOf(intoleranceLabels, key)}`;
    case "coeliac":
      return "Maladie cœliaque";
    case "diet":
      return `Régime : ${labelOf(dietLabels, key)}`;
    case "eviction":
      return reason.pastEnd
        ? `Éviction totale : ${reason.rule} — période finie, à terminer par le praticien`
        : `Éviction totale : ${reason.rule}`;
  }
};

const UNKNOWN_TEXT: Record<string, string> = {
  possible_trace: "Peut contenir des traces",
  cross_contamination: "Risque de contamination croisée",
  unconfirmed_food: "Fiche de l'aliment non confirmée",
  unknown_ingredient: "Étiquette inconnue",
};

const removedText = (entry: AllowedFoods["removed"][number]): string => {
  const reasons = entry.reasons.map(reasonText);
  const doubts = entry.unknowns.map((unknown) =>
    unknown.rule
      ? `${UNKNOWN_TEXT[unknown.kind] ?? "Incertain"} (${unknown.rule})`
      : (UNKNOWN_TEXT[unknown.kind] ?? "Incertain"),
  );
  return [...new Set([...reasons, ...doubts])].join(" · ");
};

const LIMIT_LEVEL_TEXT = { reduce: "réduire", rare: "rarement" } as const;

const Marks = ({ marks }: { marks: AllowedFoods["allowed"][number]["marks"] }) => (
  <span className="flex flex-wrap gap-1">
    {marks.favour ? (
      <Badge variant="success">À favoriser : {marks.favour}</Badge>
    ) : null}
    {marks.limit ? (
      <Badge variant="warning">
        À limiter : {marks.limit.term}
        {marks.limit.level ? ` (${LIMIT_LEVEL_TEXT[marks.limit.level]})` : ""}
      </Badge>
    ) : null}
    {marks.guideline ? (
      <Badge variant="neutral">
        Repère belge, {marks.guideline.kind === "favour" ? "à favoriser" : "à limiter"} :{" "}
        {marks.guideline.label}
      </Badge>
    ) : null}
    {marks.season ? <Badge variant="info">De saison</Badge> : null}
  </span>
);

const BLOCKER_TEXT: Record<string, string> = {
  unresolved_exclusion: "REMI ne sait pas lire cette exclusion",
  missing_patient_data: "Réponse manquante au questionnaire",
};

/**
 * « Aliments permis » (REM-196): the foods that REMI can use for this patient
 * on a day, with their marks, and the foods that it removed with the reason.
 * The removed foods are folded (Q3).
 */
export const AllowedFoodsSection = ({ action, day, list }: Props) => (
  <div className="flex flex-col gap-4">
    <form
      method="get"
      action={`${action}#allowed-foods`}
      className="flex flex-wrap items-end gap-2"
    >
      <Field id="allowed-foods-day" label="Jour">
        <Input
          id="allowed-foods-day"
          name={ALLOWED_FOODS_DAY_PARAM}
          type="date"
          required
          defaultValue={day}
        />
      </Field>
      <Button type="submit" size="sm" variant="secondary">
        Afficher
      </Button>
    </form>

    {list === null ? (
      <Typography size="sm" tone="muted">
        La liste n'a pas pu être lue. Réessayez plus tard.
      </Typography>
    ) : list.status === "no-list" ? (
      <div className="flex flex-col gap-1">
        <Typography size="sm">
          Pas de liste pour ce jour : REMI ne peut décider pour aucun aliment.
        </Typography>
        <ul className="list-disc pl-5">
          {list.blockers.map((blocker) => (
            <li key={`${blocker.kind}:${blocker.subject}`}>
              <Typography as="span" size="sm" tone="muted">
                {BLOCKER_TEXT[blocker.kind] ?? blocker.kind} : {blocker.subject}
              </Typography>
            </li>
          ))}
        </ul>
      </div>
    ) : (
      <>
        {list.allowed.length === 0 ? (
          <Typography size="sm" tone="muted">
            Aucun aliment permis ce jour.
          </Typography>
        ) : (
          <ul className="divide-border flex flex-col divide-y">
            {list.allowed.map((food) => (
              <li
                key={food.code}
                className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <Typography as="span" size="sm">
                  {food.name}
                </Typography>
                <Marks marks={food.marks} />
              </li>
            ))}
          </ul>
        )}
        {list.removed.length > 0 ? (
          <SectionFold
            id="removed-foods"
            label="Aliments retirés"
            count={list.removed.length}
          >
            <ul className="divide-border flex flex-col divide-y">
              {list.removed.map((food) => (
                <li key={food.code} className="flex flex-col gap-0.5 py-2">
                  <Typography as="span" size="sm">
                    {food.name}
                  </Typography>
                  <Typography as="span" size="xs" tone="muted">
                    {removedText(food)}
                  </Typography>
                </li>
              ))}
            </ul>
          </SectionFold>
        ) : null}
      </>
    )}
  </div>
);
