"use client";

import { useState, useTransition } from "react";
import type {
  Locale,
  MealItemAnswer,
  MealSuggestion,
  MealUnderstoodItem,
} from "@remi/services/shared";
import { Button } from "@remi/ui";
import { Card, CardContent, Typography } from "@remi/ui/server";
import { fill } from "@/lib/content/fill";
import type { Content } from "@/lib/content/types";
import { confirmMealAction } from "@/lib/meals/actions";
import type { PlannedMeal } from "@/lib/meals/state";
import { MealExchange } from "./meal-exchange";

type Props = {
  locale: Locale;
  meal: PlannedMeal;
  /** The meal as REMI understood it (`saisie/04-verifier`). */
  items: MealUnderstoodItem[];
  content: Content["patientMeal"];
  /** « Modifier mon texte »: the form opens again with this text. */
  onEditText: (text: string) => void;
};

type Answers = Record<string, MealItemAnswer>;

type Confirmed = { suggestion: MealSuggestion; retry: string | null };

/** The food that the patient sees for an item, after the corrections. */
const shownFood = (item: MealUnderstoodItem, answer: MealItemAnswer | undefined) =>
  answer?.action === "food"
    ? (item.alternatives.find((food) => food.id === answer.food) ?? item.food)
    : item.food;

/**
 * « J'ai compris : … » (REM-234, `saisie/05-relire`): the meal as REMI
 * understood it, before the suggestion. A tap on a food shows its alternatives
 * and « Retirer ». An unknown food says so, and REMI never treats it as safe.
 * « C'est bien ça » sends the answer, and the suggestion takes the place of the
 * list. The page shows the quantities as the patient wrote them, and no
 * calorie (Jamie, 2026-12-01, Q3).
 */
export const MealUnderstanding = ({
  locale,
  meal,
  items,
  content,
  onEditText,
}: Props) => {
  const texts = content.understanding;
  const [answers, setAnswers] = useState<Answers>({});
  const [open, setOpen] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [pending, startTransition] = useTransition();

  if (confirmed) {
    return (
      <MealExchange
        locale={locale}
        meal={meal}
        suggestion={confirmed.suggestion}
        retry={confirmed.retry}
        content={content.saved}
      />
    );
  }

  const answer = (ref: string, next: MealItemAnswer | null) => {
    setAnswers((current) => {
      const copy = { ...current };
      if (next === null) {
        delete copy[ref];
      } else {
        copy[ref] = next;
      }
      return copy;
    });
    setOpen(null);
    setFailed(false);
  };

  const kept = items.filter((item) => answers[item.ref]?.action !== "remove");

  const confirm = () => {
    startTransition(async () => {
      try {
        const result = await confirmMealAction(
          locale,
          meal.id,
          Object.values(answers),
        );
        if (result.status === "saved") {
          setConfirmed({ suggestion: result.suggestion, retry: result.retry });
          return;
        }
      } catch {
        // A lost connection: the page says that the answer was not sent.
      }
      setFailed(true);
    });
  };

  const label = (item: MealUnderstoodItem) => {
    const food = shownFood(item, answers[item.ref]);
    if (food === null) {
      return fill(texts.unknown, { written: item.written });
    }
    return item.quantity
      ? fill(texts.withQuantity, { food: food.name, quantity: item.quantity })
      : food.name;
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Typography as="h2" size="lg" weight="semibold">
            {texts.title}
          </Typography>
          <Typography size="sm" tone="muted">
            {texts.lead}
          </Typography>
        </div>
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const current = answers[item.ref];
            const removed = current?.action === "remove";
            const food = shownFood(item, current);
            const panelId = `meal-item-${item.ref}`;
            const choices = [item.food, ...item.alternatives].filter(
              (choice): choice is NonNullable<typeof choice> =>
                choice !== null && choice.id !== food?.id,
            );
            return (
              <li key={item.ref} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Typography
                    weight="medium"
                    tone={removed ? "muted" : "default"}
                    className={removed ? "line-through" : ""}
                  >
                    {label(item)}
                  </Typography>
                  {removed ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => answer(item.ref, null)}
                    >
                      {texts.undo}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-expanded={open === item.ref}
                      aria-controls={panelId}
                      aria-label={fill(texts.correct, {
                        food: food?.name ?? item.written,
                      })}
                      onClick={() =>
                        setOpen(open === item.ref ? null : item.ref)
                      }
                    >
                      {texts.fix}
                    </Button>
                  )}
                </div>
                {food === null && !removed ? (
                  <Typography size="sm" tone="muted">
                    {texts.unknownHint}
                  </Typography>
                ) : null}
                {open === item.ref && !removed ? (
                  <div id={panelId} className="flex flex-col gap-2">
                    {choices.length > 0 ? (
                      <Typography size="sm" tone="muted">
                        {texts.alternativesTitle}
                      </Typography>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      {choices.map((choice) => (
                        <Button
                          key={choice.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            answer(
                              item.ref,
                              choice.id === item.food?.id
                                ? null
                                : { ref: item.ref, action: "food", food: choice.id },
                            )
                          }
                        >
                          {choice.name}
                        </Button>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          answer(item.ref, {
                            ref: item.ref,
                            action: "remove",
                            food: null,
                          })
                        }
                      >
                        {texts.remove}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        {kept.length === 0 ? (
          <Typography role="alert">{texts.empty}</Typography>
        ) : null}
        {failed ? (
          <Typography size="sm" className="text-error-text" role="alert">
            {texts.failed}
          </Typography>
        ) : null}
        <Button
          type="button"
          className="w-full"
          disabled={pending || kept.length === 0}
          onClick={confirm}
        >
          {pending ? texts.confirming : texts.confirm}
        </Button>
        <Button
          type="button"
          variant="link"
          className="w-full"
          disabled={pending}
          onClick={() => onEditText(meal.description)}
        >
          {texts.editText}
        </Button>
      </CardContent>
    </Card>
  );
};
