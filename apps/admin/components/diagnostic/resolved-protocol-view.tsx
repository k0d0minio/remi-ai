import type { ReactNode } from "react";
import type { DiagnosticRun } from "@remi/services/server";
import {
  formatDate,
  formatDateTime,
  riskFlagLabel,
} from "@remi/services/shared";
import { Typography } from "@remi/ui/server";

type Resolved = NonNullable<DiagnosticRun["resolvedProtocol"]>;

const slotLabels = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  snack: "Collation",
  dinner: "Dîner",
} as const;

const stateLabels = {
  on: "pris",
  off: "non pris",
  removed_by_fasting: "supprimé par le jeûne",
  not_entered: "non renseigné",
} as const;

const orientationLabels = {
  protein_fat: "Protéiné et lipidique",
  complete_balanced: "Complet et équilibré",
  light_plant: "Léger à dominante végétale",
  carb_leaning: "Plutôt glucidique",
  free: "Libre / selon les besoins",
} as const;

const fastingLabels = {
  none: "Aucun jeûne intermittent",
  skip_breakfast: "Suppression du petit-déjeuner",
  skip_dinner: "Suppression du dîner",
} as const;

const limitLevelLabels = { reduce: "à réduire", rare: "rarement" } as const;

const NOT_ENTERED = "Non renseigné";

const Level = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-border flex flex-col gap-2 rounded-lg border p-4">
    <Typography as="h3" size="sm" weight="semibold">
      {title}
    </Typography>
    {children}
  </section>
);

const Lines = ({ lines }: { lines: readonly string[] }) =>
  lines.length === 0 ? (
    <Typography size="sm" tone="muted">
      Rien
    </Typography>
  ) : (
    <ul className="flex flex-col gap-1">
      {lines.map((line, index) => (
        <Typography as="li" size="sm" key={`${index}-${line}`}>
          {line}
        </Typography>
      ))}
    </ul>
  );

const periodOf = (entry: Resolved["safety"]["exclusions"][number]) => {
  if (entry.kind !== "eviction") {
    return "";
  }
  if (entry.durable) {
    return " — durable";
  }
  const from = entry.startsOn ? `du ${formatDate(entry.startsOn)}` : "";
  const to = entry.endsOn ? `jusqu'au ${formatDate(entry.endsOn)}` : "";
  const period = [from, to].filter(Boolean).join(" ");
  return period === "" ? "" : ` — ${period}`;
};

const percent = (label: string, value: number | null) =>
  value === null ? null : `${label} ${value} %`;

/**
 * The resolved protocol that a run received, as the journal keeps it: the five
 * levels and the transversal items. The text of the patient is replaced by
 * « [texte du patient] » in the journal, and this view shows what the journal
 * has (REM-212).
 */
export const ResolvedProtocolView = ({ protocol }: { protocol: Resolved }) => {
  const { safety, frame, parameters, optimisation, preferences, transversal } =
    protocol;
  const split = parameters.breakdown;
  return (
    <div className="flex flex-col gap-3">
      <Typography size="sm" tone="muted">
        {protocol.protocolVersion
          ? `Version ${protocol.protocolVersion.number} du protocole, validée le ${formatDateTime(new Date(protocol.protocolVersion.validatedAt))}. Résolu pour le ${formatDate(protocol.date)}.`
          : `Aucune version validée. Résolu pour le ${formatDate(protocol.date)} : niveau 1 et régime seulement.`}
      </Typography>

      <Level title="Niveau 1 — Sécurité">
        <Lines
          lines={[
            ...safety.exclusions.map(
              (entry) =>
                `${entry.label}${periodOf(entry)}${entry.source === "live" ? " — pas encore validée" : ""}`,
            ),
            ...(safety.unanswered
              ? ["Allergies ou intolérances : réponse manquante"]
              : []),
            ...(safety.riskProfile.flags.length > 0
              ? [
                  `Profil à risque : ${safety.riskProfile.flags.map(riskFlagLabel).join(", ")} (relecture : ${safety.riskProfile.reviewChoice ?? "non choisie"})`,
                ]
              : []),
            ...safety.contraindications.map(
              (entry) => `Contre-indication : ${entry}`,
            ),
          ]}
        />
      </Level>

      <Level title="Niveau 2 — Cadre">
        <Lines
          lines={[
            `Régime : ${frame.diet.label ?? NOT_ENTERED}${frame.diet.note ? ` — ${frame.diet.note}` : ""}`,
            ...(frame.instruction ? [`Consigne : ${frame.instruction}`] : []),
            ...frame.recommendations.map(
              (entry) =>
                `Recommandation : ${entry.title}${entry.detail ? ` — ${entry.detail}` : ""}`,
            ),
            ...frame.limits.map(
              (entry) =>
                `À limiter : ${entry.term}${entry.level ? ` (${limitLevelLabels[entry.level]})` : ""}${entry.status === "unknown" ? " — terme non reconnu" : ""}`,
            ),
            ...frame.meals.map(
              (entry) => `${slotLabels[entry.slot]} : ${stateLabels[entry.state]}`,
            ),
            ...(frame.fasting ? [`Jeûne : ${fastingLabels[frame.fasting]}`] : []),
          ]}
        />
      </Level>

      <Level title="Niveau 3 — Paramètres">
        <Lines
          lines={[
            `Objectif calorique validé : ${parameters.energyKcal === null ? "aucun" : `${parameters.energyKcal} kcal par jour`}`,
            `Protéines : ${parameters.proteinGrams === null ? "aucun objectif validé" : `${parameters.proteinGrams} g par jour`}`,
            ...(split
              ? [
                  `Répartition : ${[
                    percent("glucides", split.carbohydratePct),
                    percent("lipides", split.fatPct),
                    percent("protéines", split.proteinPct),
                  ]
                    .filter(Boolean)
                    .join(", ")}${split.orientation ? ` — ${split.orientation}` : ""}`,
                ]
              : ["Répartition : aucune (absente, ou sans décision du praticien)"]),
            ...parameters.mealOrientations.map(
              (entry) =>
                `${slotLabels[entry.slot]} : ${orientationLabels[entry.orientation]}`,
            ),
          ]}
        />
      </Level>

      <Level title="Niveau 4 — Optimisation">
        <Lines
          lines={[
            `Objectif principal : ${optimisation.mainGoal?.title ?? "aucun"}`,
            ...optimisation.secondaryGoals.map(
              (entry) => `Objectif secondaire : ${entry.title}`,
            ),
            ...optimisation.favours.map(
              (entry) =>
                `À favoriser : ${entry.term}${entry.status === "unknown" ? " — terme non reconnu" : ""}`,
            ),
          ]}
        />
      </Level>

      <Level title="Niveau 5 — Préférences">
        <Lines
          lines={[
            ...(preferences.cookingLevel
              ? [`Niveau en cuisine : ${preferences.cookingLevel}`]
              : []),
            ...(preferences.equipment.length > 0
              ? [`Équipement : ${preferences.equipment.join(", ")}`]
              : []),
            ...(preferences.cuisines.length > 0
              ? [`Cuisines : ${preferences.cuisines.join(", ")}`]
              : []),
            ...(preferences.tastes.length > 0
              ? [`Goûts : ${preferences.tastes.length}`]
              : []),
            ...(preferences.ignored.length > 0
              ? [
                  `Préférences ignorées (contredisent une exclusion) : ${preferences.ignored.length}`,
                ]
              : []),
          ]}
        />
      </Level>

      <Level title="Éléments transversaux">
        <Lines
          lines={[
            ...transversal.supplements.map(
              (entry) =>
                `Complément : ${[entry.name, entry.dose, entry.timing].filter(Boolean).join(" — ")}`,
            ),
            ...transversal.lifestyleAdvice.map(
              (entry) => `Conseil de vie : ${entry.title}`,
            ),
          ]}
        />
      </Level>

      {protocol.overridden.length > 0 ? (
        <Level title="Termes écartés par un terme plus fort">
          <Lines
            lines={protocol.overridden.map(
              (entry) =>
                `${entry.kind === "favour" ? "À favoriser" : "À limiter"} : ${entry.term} — écarté par ${entry.by === "eviction" ? "une éviction totale" : entry.by === "live-eviction" ? "une éviction totale pas encore validée" : "une limitation"}`,
            )}
          />
        </Level>
      ) : null}
    </div>
  );
};
