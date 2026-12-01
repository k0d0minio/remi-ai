"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  basicKitchenEquipment,
  cookingLevelLabels,
  cookingLevelOf,
  cookingSkillQuestionLabels,
  cookingSkillQuestions,
  cuisineStyleLabels,
  cuisineStyles,
  kitchenEquipment,
  kitchenEquipmentLabels,
  type CookingProfileEntry,
  type CookingSkillAnswers,
  type CookingSkillQuestion,
  type CuisineStyle,
  type KitchenEquipment,
} from "@remi/services/shared";
import { Button, Checkbox } from "@remi/ui";
import { RadioCard, Typography } from "@remi/ui/server";
import { saveCookingProfileAction } from "@/lib/cooking/actions";
import type { CookingActionError } from "@/lib/cooking/state";
import { fill } from "@/lib/content/fill";
import type { Content } from "@/lib/content/types";

type Props = {
  initial: CookingProfileEntry;
  text: Content["patientCooking"];
};

const groupClass = "bg-card flex flex-col gap-4 rounded-2xl border p-4";

/** Adds or removes one value, in the order of the list. */
const toggled = <T extends string>(
  vocabulary: readonly T[],
  picked: readonly T[],
  value: T,
  on: boolean,
): T[] =>
  vocabulary.filter((item) =>
    item === value ? on : picked.includes(item),
  );

/**
 * « Mes réglages en cuisine » (REM-199): three questions with « Oui » or
 * « Non », the level that they give, the equipment and the preferred
 * cuisines. One « Enregistrer » saves all three parts.
 *
 * The level shows as the patient answers. The rule is the shared
 * `cookingLevelOf`, the same one that generation reads.
 */
export const CookingForm = ({ initial, text }: Props) => {
  const router = useRouter();
  const [answers, setAnswers] = useState<CookingSkillAnswers>(initial.answers);
  const [equipment, setEquipment] = useState<KitchenEquipment[]>([
    ...initial.equipment,
  ]);
  const [cuisines, setCuisines] = useState<CuisineStyle[]>([
    ...initial.cuisines,
  ]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<CookingActionError | null>(null);
  const [saved, setSaved] = useState(false);

  const answered = cookingSkillQuestions.some(
    (question) => answers[question] !== null,
  );
  const level = cookingLevelOf(answers);

  const answer = (question: CookingSkillQuestion, value: boolean) => {
    setAnswers((current) => ({ ...current, [question]: value }));
    setSaved(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      try {
        const result = await saveCookingProfileAction({
          answers,
          equipment,
          cuisines,
        });
        if (result.ok) {
          setSaved(true);
          router.refresh();
        } else {
          setError(result.error);
        }
      } catch {
        setError("unavailable");
      }
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <fieldset className={groupClass}>
        <Typography as="legend" size="lg" weight="semibold" className="mb-2">
          {text.levelTitle}
        </Typography>
        {cookingSkillQuestions.map((question) => (
          <fieldset key={question} className="flex flex-col gap-2">
            <Typography as="legend" weight="medium" className="mb-2">
              {cookingSkillQuestionLabels[question]}
            </Typography>
            <div className="grid grid-cols-2 gap-2">
              <RadioCard
                size="compact"
                name={`cooking-${question}`}
                value="yes"
                label={text.yes}
                checked={answers[question] === true}
                onChange={() => answer(question, true)}
              />
              <RadioCard
                size="compact"
                name={`cooking-${question}`}
                value="no"
                label={text.no}
                checked={answers[question] === false}
                onChange={() => answer(question, false)}
              />
            </div>
          </fieldset>
        ))}
        <div className="flex flex-col gap-1" aria-live="polite">
          <Typography weight="semibold">
            {fill(text.levelResult, { level: cookingLevelLabels[level] })}
          </Typography>
          {answered ? null : (
            <Typography size="sm" tone="muted">
              {text.levelDefault}
            </Typography>
          )}
        </div>
      </fieldset>

      <fieldset className={groupClass}>
        <Typography as="legend" size="lg" weight="semibold" className="mb-2">
          {text.equipmentTitle}
        </Typography>
        <div className="flex flex-col gap-1">
          {kitchenEquipment.map((item) => (
            <label key={item} className="flex min-h-11 items-center gap-3">
              <Checkbox
                checked={equipment.includes(item)}
                onCheckedChange={(checked) => {
                  setEquipment(
                    toggled(kitchenEquipment, equipment, item, checked === true),
                  );
                  setSaved(false);
                }}
              />
              <Typography as="span">{kitchenEquipmentLabels[item]}</Typography>
            </label>
          ))}
        </div>
        {equipment.length === 0 ? (
          <Typography size="sm" tone="muted">
            {fill(text.equipmentDefault, {
              list: basicKitchenEquipment
                .map((item) => kitchenEquipmentLabels[item].toLowerCase())
                .join(" et "),
            })}
          </Typography>
        ) : null}
      </fieldset>

      <fieldset className={groupClass}>
        <Typography as="legend" size="lg" weight="semibold" className="mb-2">
          {text.cuisinesTitle}
        </Typography>
        <Typography size="sm" tone="muted">
          {text.cuisinesHint}
        </Typography>
        <div className="flex flex-col gap-1">
          {cuisineStyles.map((style) => (
            <label key={style} className="flex min-h-11 items-center gap-3">
              <Checkbox
                checked={cuisines.includes(style)}
                onCheckedChange={(checked) => {
                  setCuisines(
                    toggled(cuisineStyles, cuisines, style, checked === true),
                  );
                  setSaved(false);
                }}
              />
              <Typography as="span">{cuisineStyleLabels[style]}</Typography>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" className="min-h-11" disabled={pending}>
          {pending ? text.saving : text.save}
        </Button>
        <div aria-live="polite">
          {error ? (
            <Typography size="sm" className="text-error-text" role="alert">
              {text.errors[error]}
            </Typography>
          ) : saved ? (
            <Typography size="sm" tone="muted">
              {text.saved}
            </Typography>
          ) : null}
        </div>
      </div>
    </form>
  );
};
