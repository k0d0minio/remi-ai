"use client";

import { useState, type ReactNode } from "react";
import {
  energyGoalLabels,
  energyGoals,
  energyTarget,
  energyTargetBounds,
  energyTargetGap,
  formatNumber,
  LARGE_DEFICIT_PCT,
  specialSituationLabels,
  specialSituations,
  type EnergyGoal,
  type EnergyTargetAlert,
  type EnergyTargetDefaults,
} from "@remi/services/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@remi/ui";
import {
  Alert,
  AlertDescription,
  Field,
  Input,
  Separator,
  Typography,
} from "@remi/ui/server";

type Props = {
  /** The values that the detail opens with: the validated target, or the estimate. */
  defaults: EnergyTargetDefaults;
  /** kcal/day, not rounded: the estimated need that the row shows. */
  estimateKcalPerDay: number;
  /** « Voir le détail du calcul ». */
  formula: ReactNode;
};

/** The value of a list with no choice yet. The action reads it as null. */
const UNSET = "unset";

/** An empty field or text that is no number is null. « − 300 » is −300. */
const fieldNumber = (text: string) => {
  const value = text.replace(/\s/g, "").replace("−", "-").replace(",", ".");
  const parsed = Number(value);
  return value !== "" && Number.isFinite(parsed) ? parsed : null;
};

const kcal = (value: number) => `${formatNumber(value, "fr-BE", 0)} kcal/jour`;

/** « −78 kcal/jour (−4,4 %) », « +120 kcal/jour (+6,0 %) ». */
const signedGap = (difference: number, percent: number) => {
  const sign = difference > 0 ? "+" : difference < 0 ? "−" : "";
  const percentText = formatNumber(Math.abs(percent), "fr-BE", 1);
  return `${sign}${kcal(Math.abs(difference))} (${sign}${percentText} %)`;
};

const balanceLabels = {
  deficit: "Déficit calorique",
  surplus: "Surplus calorique",
  balance: "Équilibre calorique",
} as const;

const alertTexts: Record<EnergyTargetAlert, string> = {
  "loss-with-surplus":
    "L'objectif est une perte de poids, et l'objectif calorique est un surplus. Vérifiez la valeur.",
  "gain-with-deficit":
    "L'objectif est une prise de poids, et l'objectif calorique est un déficit. Vérifiez la valeur.",
  "large-deficit":
    `Vigilance : le déficit calorique est de plus de ${LARGE_DEFICIT_PCT} % des besoins estimés.`,
};

const isEnergyGoal = (value: string): value is EnergyGoal =>
  (energyGoals as readonly string[]).includes(value);

/**
 * The form of the calorie target (story 9, REM-211). The practitioner types
 * the target in kcal/jour. The field opens with the validated target, or
 * with the estimated need when no target is validated. REMI shows the gap
 * from the estimated need at each keystroke, and the alerts of coherence.
 * An alert informs: it changes no value and blocks no « Valider ».
 *
 * `energyTarget` computes here and in the service, so the target on screen is
 * the value that « Valider » writes. The fields are the children of
 * `CalculationDetail`, which holds the form.
 */
export const EnergyTargetFields = ({
  defaults,
  estimateKcalPerDay,
  formula,
}: Props) => {
  const [goal, setGoal] = useState<string>(defaults.goal ?? UNSET);
  const [situation, setSituation] = useState<string>(
    defaults.specialSituation ?? UNSET,
  );
  const [amount, setAmount] = useState(
    defaults.amount === null ? "" : String(defaults.amount),
  );

  const typed = fieldNumber(amount);
  // The goal changes no number: the preview does not wait for it.
  const target = energyTarget({
    estimateKcalPerDay,
    goal: energyGoals[0],
    specialSituation: null,
    entry: "value",
    amount: typed,
  });
  const gap =
    target.state === "computed"
      ? energyTargetGap({
          estimatedNeed: target.estimatedNeed,
          value: target.value,
          goal: isEnergyGoal(goal) ? goal : null,
        })
      : null;
  const range = energyTargetBounds.value;

  return (
    <>
      <input type="hidden" name="entry" value="value" />
      <Typography as="h3" size="base" weight="semibold">
        Objectif calorique
      </Typography>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="energy-goal" label="Objectif">
          <Select name="goal" value={goal} onValueChange={setGoal}>
            <SelectTrigger id="energy-goal">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNSET}>À choisir</SelectItem>
              {energyGoals.map((key) => (
                <SelectItem key={key} value={key}>
                  {energyGoalLabels[key].fr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="energy-situation" label="Situation particulière" optional>
          <Select
            name="specialSituation"
            value={situation}
            onValueChange={setSituation}
          >
            <SelectTrigger id="energy-situation">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNSET}>Non renseignée</SelectItem>
              {specialSituations.map((key) => (
                <SelectItem key={key} value={key}>
                  {specialSituationLabels[key].fr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Separator />
      <div className="flex flex-col gap-1">
        <Typography size="sm" tone="muted">
          Besoins énergétiques journaliers estimés
        </Typography>
        <Typography size="2xl" weight="bold">
          {kcal(estimateKcalPerDay)}
        </Typography>
      </div>
      <Field
        id="energy-amount"
        label="Objectif calorique journalier (kcal)"
        error={
          target.state === "invalid"
            ? `Indiquez un nombre entier de ${formatNumber(range.min, "fr-BE")} à ${formatNumber(range.max, "fr-BE")} kcal/jour.`
            : undefined
        }
      >
        <Input
          id="energy-amount"
          name="amount"
          inputMode="numeric"
          autoComplete="off"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </Field>
      <div
        role="status"
        className="border-border flex flex-col gap-1 rounded-lg border p-3"
      >
        <Typography size="sm" tone="muted">
          Écart par rapport aux besoins estimés
        </Typography>
        {gap ? (
          <>
            <Typography size="base" weight="semibold">
              {signedGap(gap.difference, gap.percent)}
            </Typography>
            <Typography size="sm">{balanceLabels[gap.balance]}</Typography>
          </>
        ) : (
          <Typography size="sm">—</Typography>
        )}
      </div>
      {gap?.alerts.map((alert) => (
        <Alert key={alert} variant="warning" role="status">
          <AlertDescription>{alertTexts[alert]}</AlertDescription>
        </Alert>
      ))}
      <Typography size="sm">
        L&apos;objectif calorique validé par le praticien sera utilisé par REMI
        pour personnaliser les recettes et leurs portions.
      </Typography>
      {formula}
    </>
  );
};
