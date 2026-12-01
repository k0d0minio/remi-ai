import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getSkeletonEntry } from "@remi/services/server";
import {
  dishRoleLabels,
  formatDate,
  recipeEquipmentLabels,
  variantEquipment,
  type SkeletonStep,
  type Technique,
} from "@remi/services/shared";
import { Alert, AlertDescription, AlertTitle, Badge, Typography } from "@remi/ui/server";
import {
  levelLabels,
  mealLabels,
  orientationLabels,
  verificationIntents,
  verificationLabels,
} from "@/components/skeletons/vocabulary";
import { VerifySkeleton } from "@/components/skeletons/verify-skeleton";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

export const metadata: Metadata = {
  title: "Canevas",
};

/** Reads the database on every hit. */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ key: string }> };

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-2">
    <Typography as="h2" size="lg" weight="semibold">
      {title}
    </Typography>
    {children}
  </section>
);

const minutesText = (step: SkeletonStep) =>
  step.minutes === null
    ? null
    : step.minutes.min === step.minutes.max
      ? `${step.minutes.min} min`
      : `${step.minutes.min} à ${step.minutes.max} min`;

/** The step text with each slot in bold, as the practitioner reads it. */
const StepText = ({
  text,
  slotLabel,
}: {
  text: string;
  slotLabel: (key: string) => string;
}) => (
  <>
    {text.split(/(\{[a-z][a-z0-9_]*\})/).map((part, index) => {
      const slot = /^\{([a-z][a-z0-9_]*)\}$/.exec(part)?.[1];
      return slot ? (
        <strong key={index}>{slotLabel(slot).toLowerCase()}</strong>
      ) : (
        <span key={index}>{part}</span>
      );
    })}
  </>
);

/**
 * One dish skeleton, in full (REM-193): what the practitioner reads before
 * the mark « vérifié ». The profiles and the techniques that it names are on
 * the same page: they are verified with it (Jamie, 2026-12-01, Q3).
 */
const SkeletonPage = async ({ params }: Props) => {
  const { key } = await params;
  const operator = await requireOperator();
  ensureDatabase();
  const result = await getSkeletonEntry(operator, key);
  if (!result.ok) {
    notFound();
  }
  const { skeleton, verification, problems, profiles, techniques } =
    result.data;
  const slotLabel = (slotKey: string) =>
    skeleton.slots.find((slot) => slot.key === slotKey)?.label ?? slotKey;
  const technique = (techniqueKey: string): Technique | undefined =>
    techniques.find(({ key: k }) => k === techniqueKey);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <NextLink href="/skeletons" className="text-sm underline">
          Tous les canevas
        </NextLink>
        <div className="flex flex-wrap items-center gap-3">
          <Typography as="h1" size="2xl" weight="semibold">
            {skeleton.title}
          </Typography>
          <Badge
            variant={verificationIntents[verification.state]}
            tone="subtle"
            size="sm"
          >
            {verificationLabels[verification.state]}
          </Badge>
        </div>
        <Typography size="sm">{skeleton.description}</Typography>
        <Typography size="sm" tone="muted">
          {`Repas : ${skeleton.meals.map((meal) => mealLabels[meal]).join(", ")}. Orientations : ${skeleton.orientations.map((o) => orientationLabels[o]).join(", ")}.`}
        </Typography>
        {skeleton.notForBeginners ? (
          <Typography size="sm" tone="muted">
            Ce canevas ne peut pas se faire au niveau 1 : REMI ne le propose
            pas à une personne qui débute.
          </Typography>
        ) : null}
      </div>

      {problems.length > 0 ? (
        <Alert variant="error">
          <AlertTitle>Problèmes de cohérence</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-5">
              {problems.map((problem, index) => (
                <li key={index}>{`${problem.where} : ${problem.message}`}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <Block title="Emplacements, pour une portion">
        <ul className="flex flex-col gap-1">
          {skeleton.slots.map((slot) => (
            <li key={slot.key} className="border-border rounded-lg border px-4 py-2">
              <Typography size="sm" weight="medium">
                {`${slot.label} — ${slot.minGrams} à ${slot.maxGrams} g${slot.required ? "" : " (facultatif)"}`}
              </Typography>
              <Typography size="xs" tone="muted">
                {`Rôle : ${dishRoleLabels[slot.role]}. Par exemple : ${slot.examples.join(", ")}.`}
              </Typography>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Rapports">
        {skeleton.ratios.length === 0 ? (
          <Typography size="sm" tone="muted">
            Aucun rapport fixe.
          </Typography>
        ) : (
          <ul className="flex flex-col gap-1">
            {skeleton.ratios.map((ratio, index) => (
              <li key={index}>
                <Typography size="sm">
                  {`${slotLabel(ratio.slot)} pour ${slotLabel(ratio.per).toLowerCase()} : de ${ratio.min} à ${ratio.max} fois le poids. ${ratio.note}`}
                </Typography>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block title="Profils de saveur">
        <ul className="flex flex-col gap-1">
          {profiles.map((profile) => (
            <li key={profile.key} className="border-border rounded-lg border px-4 py-2">
              <Typography size="sm" weight="medium">
                {profile.title}
              </Typography>
              <Typography size="xs" tone="muted">
                {profile.description}
              </Typography>
              <Typography size="xs">
                {(
                  [
                    ["Aromates", profile.aromatics],
                    ["Herbes", profile.herbs],
                    [
                      "Épices",
                      profile.spices.map(
                        ({ name, foodCode }) => `${name} (CIQUAL ${foodCode})`,
                      ),
                    ],
                    ["Acide", profile.acids],
                    ["Matière grasse", profile.fats],
                  ] as const
                )
                  .filter(([, words]) => words.length > 0)
                  .map(([label, words]) => `${label} : ${words.join(", ")}`)
                  .join(" · ")}
              </Typography>
            </li>
          ))}
        </ul>
      </Block>

      {skeleton.variants.map((variant) => {
        const equipment = variantEquipment(variant, techniques);
        return (
          <Block key={variant.level} title={`Étapes — ${levelLabels[variant.level]}`}>
            <Typography size="xs" tone="muted">
              {`Équipement : ${equipment.length === 0 ? "aucun" : equipment.map((item) => recipeEquipmentLabels[item]).join(", ")}.`}
            </Typography>
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              {variant.steps.map((step, index) => {
                const used = technique(step.technique);
                return (
                  <li key={index}>
                    <Typography size="sm">
                      <StepText text={step.text} slotLabel={slotLabel} />
                    </Typography>
                    <Typography size="xs" tone="muted">
                      {[
                        used
                          ? `${used.label} (niveau ${used.level})`
                          : step.technique,
                        minutesText(step),
                        step.temperatureC === null ? null : `${step.temperatureC} °C`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Typography>
                  </li>
                );
              })}
            </ol>
          </Block>
        );
      })}

      <Block title="Vérification">
        {verification.state === "not_verified" ? null : (
          <Typography size="sm">
            {`Vérifié le ${formatDate(verification.at)} par ${verification.byName || "un compte supprimé"}.`}
            {verification.state === "changed"
              ? " Le canevas a changé depuis cette vérification : il compte comme non vérifié."
              : " REMI peut partir de ce canevas."}
          </Typography>
        )}
        <VerifySkeleton
          skeletonKey={skeleton.key}
          verified={verification.state === "verified"}
          blocked={problems.length > 0}
        />
      </Block>
    </div>
  );
};

export default SkeletonPage;
