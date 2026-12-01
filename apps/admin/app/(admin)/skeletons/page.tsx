import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { listSkeletonEntries } from "@remi/services/server";
import { formatDate, skeletonLevels } from "@remi/services/shared";
import { Badge, Typography } from "@remi/ui/server";
import {
  levelLabels,
  mealLabels,
  verificationIntents,
  verificationLabels,
} from "@/components/skeletons/vocabulary";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

export const metadata: Metadata = {
  title: "Canevas",
};

/** Reads the database on every hit. */
export const dynamic = "force-dynamic";

/**
 * The dish skeletons (REM-193): the structures that REMI starts from to
 * generate a recipe. REMI drafted them. Each console account reads one and
 * marks it « vérifié ». The skeletons hold no patient data.
 */
const Skeletons = async () => {
  const operator = await requireOperator();
  ensureDatabase();
  const listed = await listSkeletonEntries(operator);
  if (!listed.ok) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Typography as="h1" size="2xl" weight="semibold">
          Canevas
        </Typography>
        <Typography size="sm" tone="muted">
          Un canevas décrit un type de plat : ses emplacements, une fourchette
          de grammes pour chacun, ses rapports, ses profils de saveur et ses
          étapes pour chaque niveau de cuisine. REMI part d&apos;un canevas
          pour générer une recette. En production, REMI utilise seulement un
          canevas vérifié.
        </Typography>
        <Typography size="sm" tone="muted">
          Pour corriger un canevas, faites une demande avec le bouton de
          demande. Une correction remet le canevas à « non vérifié ».
        </Typography>
      </div>

      <ul className="flex flex-col gap-2">
        {listed.data.map(({ skeleton, verification, problems }) => (
          <li
            key={skeleton.key}
            className="border-border flex flex-col gap-2 rounded-lg border px-4 py-3"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Typography as="span" size="base" weight="medium">
                {skeleton.title}
              </Typography>
              <Badge
                variant={verificationIntents[verification.state]}
                tone="subtle"
                size="sm"
              >
                {verificationLabels[verification.state]}
              </Badge>
              {problems.length > 0 ? (
                <Badge variant="error" tone="subtle" size="sm">
                  {`${problems.length} problème${problems.length > 1 ? "s" : ""} de cohérence`}
                </Badge>
              ) : null}
              <NextLink
                href={`/skeletons/${skeleton.key}`}
                className="ml-auto text-sm underline"
              >
                Lire
              </NextLink>
            </div>
            <Typography size="xs" tone="muted">
              {[
                skeleton.meals.map((meal) => mealLabels[meal]).join(", "),
                skeletonLevels(skeleton)
                  .map((level) => levelLabels[level].split(" — ")[0])
                  .join(", "),
                skeleton.notForBeginners ? "pas pour un débutant" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Typography>
            {verification.state === "not_verified" ? null : (
              <Typography size="xs" tone="muted">
                {`Vérifié le ${formatDate(verification.at)} par ${verification.byName || "un compte supprimé"}${verification.state === "changed" ? ". Le canevas a changé depuis : relisez-le." : "."}`}
              </Typography>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Skeletons;
