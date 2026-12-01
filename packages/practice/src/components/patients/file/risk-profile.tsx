"use client";

import { useState, useTransition } from "react";
import { ShieldAlert } from "lucide-react";
import { riskFlagLabels, type EnteredRiskFlag } from "@remi/services/shared";
import { Switch } from "@remi/ui";
import {
  Alert,
  AlertDescription,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Typography,
} from "@remi/ui/server";
import { setRiskFlagAction } from "../../../lib/patients/risk-profile";

type Props = {
  patientId: string;
  /** The practitioner's two boxes, as the file holds them. */
  eatingDisorder: boolean;
  renal: boolean;
  /** From the situation of the validated calorie target: a pregnancy trimester. */
  pregnancy: boolean;
  /** 75 years or more today. Null: the file has no birth date. */
  aged: boolean | null;
  /** An admin's open of another practitioner's file: no box changes. */
  readOnly: boolean;
};

type DerivedProps = {
  label: string;
  value: string;
  source: string;
  warning: boolean;
};

/** A flag that the file derives: its value and where it comes from. */
const DerivedRow = ({ label, value, source, warning }: DerivedProps) => (
  <li className="flex min-h-11 flex-col justify-center gap-0.5 py-2">
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
      <Typography as="span" size="sm" weight="medium">
        {label}
      </Typography>
      <Typography
        as="span"
        size="sm"
        weight={warning ? "medium" : undefined}
        className={warning ? "text-warning-text" : undefined}
        tone={warning ? undefined : "muted"}
      >
        {value}
      </Typography>
    </div>
    <Typography size="xs" tone="muted">
      {source}
    </Typography>
  </li>
);

/**
 * « Profil à risque » (REM-239): the cases that ask REMI for more care. The
 * practitioner ticks two boxes. Each click is saved at once and applies at
 * the next resolution of the protocol, with no new validation. The pregnancy
 * and the age come from the file and change where they are entered. The
 * patient never sees this block.
 */
export const RiskProfileBlock = ({
  patientId,
  eatingDisorder,
  renal,
  pregnancy,
  aged,
  readOnly,
}: Props) => {
  const [boxes, setBoxes] = useState({
    "trouble-alimentaire": eatingDisorder,
    renal,
  });
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = (flag: EnteredRiskFlag, active: boolean) => {
    setSaved(false);
    startTransition(async () => {
      const result = await setRiskFlagAction(patientId, flag, active);
      setError(result.error);
      if (result.active !== null) {
        setBoxes((current) => ({ ...current, [flag]: result.active }));
        setSaved(true);
      }
    });
  };

  const boxRow = (flag: EnteredRiskFlag) => {
    const id = `risk-${flag}`;
    return (
      <li key={flag} className="flex min-h-11 items-center gap-3 py-2">
        <Switch
          id={id}
          checked={boxes[flag]}
          disabled={pending || readOnly}
          onCheckedChange={(active) => save(flag, active)}
        />
        <label htmlFor={id} className="flex min-h-11 items-center">
          <Typography as="span" size="sm" weight="medium">
            {riskFlagLabels[flag].fr}
          </Typography>
        </label>
        <Typography
          as="span"
          size="sm"
          weight={boxes[flag] ? "medium" : undefined}
          className={boxes[flag] ? "text-warning-text" : undefined}
          tone={boxes[flag] ? undefined : "muted"}
        >
          {boxes[flag] ? "Oui" : "Non"}
        </Typography>
      </li>
    );
  };

  return (
    <section aria-labelledby="risk-profile-title">
      <Card>
        <CardHeader>
          <CardTitle id="risk-profile-title" className="flex items-center gap-2">
            <ShieldAlert
              aria-hidden="true"
              className="text-warning-text size-5 shrink-0"
            />
            Profil à risque
          </CardTitle>
          <CardDescription>
            Les cas qui demandent plus de prudence à REMI. Chaque choix est
            enregistré aussitôt et s&apos;applique sans nouvelle validation du
            protocole. La personne ne voit pas ce bloc.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ul className="divide-border flex flex-col divide-y">
            <DerivedRow
              label={riskFlagLabels.grossesse.fr}
              value={pregnancy ? "Oui" : "Non"}
              source="Vient de la situation particulière de l'objectif calorique validé, dans « Calculs »."
              warning={pregnancy}
            />
            {boxRow("trouble-alimentaire")}
            {boxRow("renal")}
            <DerivedRow
              label={riskFlagLabels["75-ans-et-plus"].fr}
              value={
                aged === null
                  ? "Date de naissance non renseignée"
                  : aged
                    ? "Oui"
                    : "Non"
              }
              source="Vient de la date de naissance."
              warning={aged !== false}
            />
          </ul>
          {error ? (
            <Alert variant="error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {saved && !error ? (
            <Typography size="sm" tone="muted" role="status">
              Enregistré.
            </Typography>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
};
