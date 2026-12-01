import { ChefHat } from "lucide-react";
import {
  basicKitchenEquipment,
  cookingLevelLabels,
  cookingSkillQuestionLabels,
  cookingSkillQuestions,
  cuisineStyleLabels,
  kitchenEquipmentLabels,
  type CookingProfileEntry,
  type ResolvedCookingProfile,
} from "@remi/services/shared";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Typography,
} from "@remi/ui/server";

type Props = {
  /** What the patient wrote. */
  entry: CookingProfileEntry;
  /** What generation reads: the defaults applied. */
  resolved: ResolvedCookingProfile;
};

type RowProps = { label: string; value: string; hint?: string };

const Row = ({ label, value, hint }: RowProps) => (
  <div className="flex flex-col gap-0.5">
    <Typography as="dt" size="sm" tone="muted">
      {label}
    </Typography>
    <dd className="flex flex-col gap-0.5">
      <Typography as="span" size="sm" weight="medium">
        {value}
      </Typography>
      {hint ? (
        <Typography as="span" size="xs" tone="muted">
          {hint}
        </Typography>
      ) : null}
    </dd>
  </div>
);

const answerLabel = (answer: boolean | null) => {
  if (answer === null) {
    return "Non renseigné";
  }
  return answer ? "Oui" : "Non";
};

const NOT_ENTERED = "Non renseigné (valeur par défaut)";

/**
 * « En cuisine » on the patient file (REM-199): the level, the equipment and
 * the preferred cuisines that the patient wrote in « Mes réglages en
 * cuisine ». The practitioner reads them and does not change them. With no
 * answer, the block names the default that REMI uses.
 */
export const CookingProfileBlock = ({ entry, resolved }: Props) => (
  <section aria-labelledby="cooking-profile-title">
    <Card>
      <CardHeader>
        <CardTitle id="cooking-profile-title" className="flex items-center gap-2">
          <ChefHat aria-hidden="true" className="size-5 shrink-0" />
          En cuisine
        </CardTitle>
        <CardDescription>
          Ce que le patient indique dans ses réglages. REMI s&apos;en sert pour
          garder les recettes à sa portée.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-3">
          <Row
            label="Niveau"
            value={
              resolved.levelIsDefault
                ? NOT_ENTERED
                : cookingLevelLabels[resolved.level]
            }
            hint={
              resolved.levelIsDefault
                ? `REMI utilise « ${cookingLevelLabels[1]} ».`
                : cookingSkillQuestions
                    .map(
                      (question) =>
                        `${cookingSkillQuestionLabels[question]} ${answerLabel(entry.answers[question])}`,
                    )
                    .join(" · ")
            }
          />
          <Row
            label="Équipement"
            value={
              resolved.equipmentIsDefault
                ? NOT_ENTERED
                : resolved.equipment
                    .map((item) => kitchenEquipmentLabels[item])
                    .join(", ")
            }
            hint={
              resolved.equipmentIsDefault
                ? `REMI utilise : ${basicKitchenEquipment
                    .map((item) => kitchenEquipmentLabels[item].toLowerCase())
                    .join(" et ")}.`
                : undefined
            }
          />
          <Row
            label="Cuisines préférées"
            value={
              resolved.cuisines.length === 0
                ? "Aucune préférence"
                : resolved.cuisines
                    .map((style) => cuisineStyleLabels[style])
                    .join(", ")
            }
          />
        </dl>
      </CardContent>
    </Card>
  </section>
);
