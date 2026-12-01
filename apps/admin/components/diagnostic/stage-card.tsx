import type { DiagnosticStage } from "@remi/services/server";
import { formatNumber } from "@remi/services/shared";
import { Badge, Typography } from "@remi/ui/server";
import {
  checkLabels,
  outcomeIntents,
  outcomeLabels,
  reasonText,
  stageKindLabels,
  stageLabels,
} from "./vocabulary";

type Props = {
  stage: DiagnosticStage;
};

/**
 * One stage of a run: what ran, with which versions, and the result of each
 * check with its reason. A result is a word and a mark, never a colour alone.
 * The page shows no prompt and no reply: the journal holds none.
 */
export const StageCard = ({ stage }: Props) => {
  const { record } = stage;
  const details = [
    `Tentative ${record.attempt}`,
    record.versions.protocol === null
      ? null
      : `protocole v${record.versions.protocol}`,
    record.versions.model ? `modèle ${record.versions.model}` : null,
    record.versions.prompt ? `prompt ${record.versions.prompt}` : null,
    `contrat ${record.versions.contract}`,
    record.durationMs === null ? null : `${record.durationMs} ms`,
    record.tokensIn === null && record.tokensOut === null
      ? null
      : `${formatNumber(record.tokensIn ?? 0, "fr-BE")} jetons en entrée, ${formatNumber(record.tokensOut ?? 0, "fr-BE")} en sortie`,
    record.costMicros === null ? null : `coût ${record.costMicros} µ€`,
  ].filter((part): part is string => part !== null);

  return (
    <section className="border-border flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Typography as="h3" size="sm" weight="semibold">
          {stageLabels[record.stage] ?? record.stage}
        </Typography>
        <Badge variant="neutral" tone="subtle" size="sm">
          {stageKindLabels[record.kind]}
        </Badge>
        <Badge variant={outcomeIntents[record.outcome]} tone="subtle" size="sm">
          {outcomeLabels[record.outcome]}
        </Badge>
        <Typography as="span" size="xs" tone="muted">
          {record.stage}
        </Typography>
      </div>
      <Typography size="xs" tone="muted">
        {details.join(" · ")}
      </Typography>
      {record.checks.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {record.checks.map((check) => {
            const reason = reasonText(check.reason);
            return (
              <Typography as="li" size="sm" key={check.id}>
                <span aria-hidden="true">{check.result === "pass" ? "✓" : "✗"} </span>
                <span className="font-medium">
                  {check.result === "pass" ? "Réussi" : "Échec"}
                </span>
                {` — ${checkLabels[check.id] ?? check.id}`}
                {reason ? (
                  <span className="text-muted-foreground">{` (${reason})`}</span>
                ) : null}
              </Typography>
            );
          })}
        </ul>
      ) : (
        <Typography size="sm" tone="muted">
          Aucun contrôle pour cette étape.
        </Typography>
      )}
    </section>
  );
};
