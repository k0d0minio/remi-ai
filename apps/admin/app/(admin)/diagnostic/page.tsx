import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { DIAGNOSTIC_RUN_LIMIT, listDiagnosticRuns } from "@remi/services/server";
import { canManageOperators, formatDateTime } from "@remi/services/shared";
import { Badge, EmptyState, Typography } from "@remi/ui/server";
import { Activity } from "lucide-react";
import {
  flowLabels,
  runStatusIntents,
  runStatusLabels,
  triggerLabels,
} from "@/components/diagnostic/vocabulary";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

export const metadata: Metadata = {
  title: "Diagnostic REMI",
};

/** Reads the database on every hit — never prerendered. */
export const dynamic = "force-dynamic";

/**
 * The runs of REMI, newest first (REM-212). For the REMI team only (Jamie,
 * 2026-11-30, Q4): the page and the service both check the role, and a
 * practitioner who types the address gets the not-found page, which does not
 * say that the view exists.
 */
const Diagnostic = async () => {
  const operator = await requireOperator();
  if (!canManageOperators(operator.role)) {
    notFound();
  }
  ensureDatabase();
  const listed = await listDiagnosticRuns(operator);
  if (!listed.ok) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Typography as="h1" size="2xl" weight="semibold">
          Diagnostic REMI
        </Typography>
        <Typography size="sm" tone="muted">
          {`Les ${DIAGNOSTIC_RUN_LIMIT} dernières exécutions de REMI. Une exécution montre le protocole résolu que REMI a reçu, chaque étape et chaque contrôle avec sa raison. Aucune exécution ne garde le texte de la personne, ni la réponse brute du modèle.`}
        </Typography>
      </div>

      {listed.data.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="Aucune exécution enregistrée"
          body="Une exécution apparaît dès qu'une personne demande une suggestion pour un repas."
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {listed.data.map(({ run, pseudonym }) => (
            <li
              key={run.id}
              className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-4 py-2.5"
            >
              <Badge
                variant={runStatusIntents[run.status]}
                tone="subtle"
                size="sm"
              >
                {runStatusLabels[run.status]}
              </Badge>
              <Typography as="span" size="sm" weight="medium">
                {flowLabels[run.flow] ?? run.flow}
              </Typography>
              <Typography as="span" size="sm">
                {pseudonym ?? "dossier supprimé"}
              </Typography>
              <Typography as="span" size="xs" tone="muted">
                {triggerLabels[run.trigger]}
              </Typography>
              <span className="ml-auto flex flex-wrap items-center gap-3">
                <Typography as="span" size="xs" tone="muted">
                  {formatDateTime(run.startedAt)}
                </Typography>
                <NextLink
                  href={`/diagnostic/${run.id}`}
                  className="text-sm underline"
                >
                  Ouvrir
                </NextLink>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Diagnostic;
