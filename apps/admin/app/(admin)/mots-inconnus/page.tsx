import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listUnknownFoodTerms } from "@remi/services/server";
import { canManageOperators, formatDateTime } from "@remi/services/shared";
import { EmptyState, Typography } from "@remi/ui/server";
import { FileQuestionMark } from "lucide-react";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

export const metadata: Metadata = {
  title: "Mots inconnus",
};

/** Reads the database on every hit — never prerendered. */
export const dynamic = "force-dynamic";

/**
 * The words that REMI could not link to a food of its base (REM-234, Jamie,
 * 2026-12-01, Q1). For the REMI team only, as the diagnostic view: the page
 * and the service both check the role. A row names no patient and no meal.
 */
const UnknownTerms = async () => {
  const operator = await requireOperator();
  if (!canManageOperators(operator.role)) {
    notFound();
  }
  ensureDatabase();
  const listed = await listUnknownFoodTerms(operator);
  if (!listed.ok) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Typography as="h1" size="2xl" weight="semibold">
          Mots inconnus
        </Typography>
        <Typography size="sm" tone="muted">
          Les mots qu&apos;une personne a écrits dans un repas et que REMI n&apos;a relié à aucun aliment de sa base. REMI ne considère jamais un mot inconnu comme sûr. Pour ajouter un mot au lexique, ouvrez un ticket. La liste ne garde ni la personne ni le repas.
        </Typography>
      </div>

      {listed.data.length === 0 ? (
        <EmptyState
          icon={FileQuestionMark}
          title="Aucun mot inconnu"
          body="Un mot apparaît ici dès que REMI ne le relie à aucun aliment."
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {listed.data.map((term) => (
            <li
              key={term.id}
              className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-4 py-2.5"
            >
              <Typography as="span" size="sm" weight="medium">
                {term.example || term.term}
              </Typography>
              <Typography as="span" size="xs" tone="muted">
                {term.count === 1 ? "1 fois" : `${term.count} fois`}
              </Typography>
              <Typography as="span" size="xs" tone="muted" className="ml-auto">
                {`Vu pour la dernière fois le ${formatDateTime(term.lastSeenAt)}`}
              </Typography>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default UnknownTerms;
