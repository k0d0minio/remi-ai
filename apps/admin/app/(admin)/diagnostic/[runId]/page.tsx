import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { getDiagnosticRun } from "@remi/services/server";
import { canManageOperators, formatDateTime } from "@remi/services/shared";
import { Alert, AlertDescription, Badge, Typography } from "@remi/ui/server";
import { ResolvedProtocolView } from "@/components/diagnostic/resolved-protocol-view";
import { StageCard } from "@/components/diagnostic/stage-card";
import {
  flowLabels,
  runStatusIntents,
  runStatusLabels,
  triggerLabels,
} from "@/components/diagnostic/vocabulary";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

export const metadata: Metadata = {
  title: "Exécution de REMI",
};

/** Reads the database on every hit — never prerendered. */
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ runId: string }>;
};

/**
 * One run of REMI: the resolved protocol that it received, each stage, each
 * check and its reason (REM-212). For the REMI team only, guarded here and in
 * the service. Opening a run writes an audit event: the protocol is patient
 * data.
 */
const DiagnosticRunPage = async ({ params }: Props) => {
  const operator = await requireOperator();
  if (!canManageOperators(operator.role)) {
    notFound();
  }
  ensureDatabase();
  const { runId } = await params;
  const opened = await getDiagnosticRun(operator, runId);
  if (!opened.ok) {
    notFound();
  }
  const { run, pseudonym, stages, resolvedProtocol } = opened.data;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <NextLink href="/diagnostic" className="text-sm underline">
          Toutes les exécutions
        </NextLink>
        <Typography as="h1" size="2xl" weight="semibold">
          {flowLabels[run.flow] ?? run.flow}
        </Typography>
        <div className="flex flex-wrap items-center gap-3">
          <Badge
            variant={runStatusIntents[run.status]}
            tone="subtle"
            size="sm"
          >
            {runStatusLabels[run.status]}
          </Badge>
          <Typography as="span" size="sm">
            {pseudonym ?? "dossier supprimé"}
          </Typography>
          <Typography as="span" size="xs" tone="muted">
            {`${triggerLabels[run.trigger]} · ${formatDateTime(run.startedAt)}`}
            {run.endedAt ? ` · fin ${formatDateTime(run.endedAt)}` : ""}
          </Typography>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <Typography as="h2" size="lg" weight="semibold">
          Protocole résolu reçu
        </Typography>
        {resolvedProtocol ? (
          <ResolvedProtocolView protocol={resolvedProtocol} />
        ) : (
          <Alert variant="warning">
            <AlertDescription>
              Cette exécution n&apos;a pas écrit de protocole résolu lisible.
            </AlertDescription>
          </Alert>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <Typography as="h2" size="lg" weight="semibold">
          {`Étapes · ${stages.length}`}
        </Typography>
        {stages.length === 0 ? (
          <Typography size="sm" tone="muted">
            Aucune étape n&apos;a été enregistrée.
          </Typography>
        ) : (
          stages.map((stage) => (
            <StageCard key={stage.record.id} stage={stage} />
          ))
        )}
      </section>
    </div>
  );
};

export default DiagnosticRunPage;
