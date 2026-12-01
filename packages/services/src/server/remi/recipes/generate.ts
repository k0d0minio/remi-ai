/**
 * The generation of one recipe for the next meal of a patient — REM-198.
 *
 * The flow `generation` of `@remi/agent`, in the order of its folders:
 * 1. `01-aliments-permis` (code): the foods that the patient can use today.
 * 2. `02-choisir` (model): one allowed food for each slot, and a profile. The
 *    schema of the call has only the codes of the options of each slot.
 * 3. `03-controle-choix` (code): the choice, checked again in code.
 *    Then the assembler (REM-194): the quantities, the ingredient names from
 *    the food records, and the steps of the level. It is code, not a step.
 * 4. `04-rediger` (model): the title and the text of each step, with « tu ».
 * 5. `05-controle` (code): the one check of a generated recipe (REM-195), with
 *    the compatibility gate last.
 *
 * A refusal at step 3, at the assembly or at step 5 makes the recipe again one
 * time, as a new run, with the codes of the refusal in the prompts (Q4). A
 * failed model call, or a second refusal, gives no recipe: the patient reads
 * the message of excuse, and the log and the journal keep the reason as codes.
 * No recipe of secours is made (Jamie, 2026-11-20).
 *
 * For one recipe of one meal, the verdict of the recipe decides. The day check
 * of `05-controle` (energy and protein of the whole day) is kept in the
 * journal, and it is judged when all the recipes of a day are made (REM-91;
 * Jamie, 2026-12-01).
 *
 * Each model call is one line `ai.generation` of the seam and one row of the
 * journal (`remi_stage_records`). No row and no log line holds a prompt, a
 * reply text or a food name: codes and counts only.
 */

import {
  allowedFoodsStep,
  choiceCheckStep,
  RESOLVED_PROTOCOL_SCHEMA_VERSION,
  recipeCheckStep,
  recipeChoice,
  recipeChoiceSchemaFor,
  recipeWriting,
  recipeWritingSchemaFor,
  summariseAllowedFoods,
  type RecipeChoiceInputs,
  type RecipeWritingInputs,
} from "@remi/agent";

import type { GateFood } from "../../../ai/compatibility";
import type { Actor } from "../../../db/models/actor";
import type { GeneratedRecipe as StoredRecipe } from "../../../db/models/generated-recipe";
import { systemActor } from "../../../db/services/access";
import { listConfirmedCookableFoods } from "../../../db/services/food-records";
import { getFoodNutrients } from "../../../db/services/foods";
import {
  listGeneratedRecipes,
  writeGeneratedRecipes,
} from "../../../db/services/generated-recipes";
import { getPatientCookingProfileForGeneration } from "../../../db/services/patient-cooking-profile";
import { skeletonUseFor } from "../../../db/services/recipe-skeletons";
import {
  addDays,
  PRACTICE_TIME_ZONE,
  todayAtPractice,
} from "../../../shared/format";
import type { DishRole } from "../../../shared/food-record";
import { mealTargets } from "../../../shared/meal-shares";
import { assembleRecipe, type AssemblyFood } from "../../../shared/recipe-assembly";
import {
  foodNutrientValuesOf,
  type FoodNutrientValues,
} from "../../../shared/recipe-nutrients";
import {
  allowedProfilesOf,
  skeletons,
  techniques,
  variantEquipment,
  type Skeleton,
} from "../../../shared/recipe-skeletons";
import { err, ok, type Result } from "../../../shared/result";
import type { RecipeLevel } from "../../../shared/structured-recipe";
import type { Id } from "../../../types";
import { startFlow, stepModel } from "../../agent/runner";
import { mealShareTable } from "../../meal-shares";
import { allowedFoods, allowedFoodsChecks } from "../foods/allowed";
import { loadProtocolSources } from "../protocol/load";
import {
  gateSafetyOf,
  resolveProtocol,
  type ResolveProtocolInput,
} from "../protocol/resolve";
import { checkGeneratedRecipes, recipeCheckChecks } from "./check";
import { checkChoice, choiceCheckChecks } from "./choice";
import {
  applyWriting,
  choiceSlots,
  MEAL_WORDS,
  nextMeal,
  pickSkeleton,
  portionTargets,
  slotsCanBeFilled,
} from "./plan";

/** Each attempt is one run of the flow. The second one is the last (Q4). */
export const MAX_ATTEMPTS = 2;

/** The days of history that the choice of the skeleton reads (Q2). */
const HISTORY_DAYS = 28;

/**
 * Why no recipe was made. The patient reads the same message of excuse for
 * each one. The log keeps the reason.
 */
export type GenerationStop =
  | "no-allowed-list"
  | "no-skeleton"
  | "provider-failed"
  | "refused-twice";

export type GenerateRecipeOptions = {
  /** The time of the request. Absent: now. */
  at?: Date;
  /**
   * The promise of the journal of each run. The answer does not wait for it:
   * an app gives it to `after()` of Next.js. Absent: the call waits for it.
   */
  keepAlive?: (journal: Promise<void>) => void;
};

/** The hour (0 to 23) at the practice. */
const hourAtPractice = (at: Date): number =>
  Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: PRACTICE_TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(at),
  );

const log = (fields: Record<string, unknown>) => {
  const line = JSON.stringify({ event: "remi.recipe.generate", ...fields });
  if (fields.outcome === "stored") {
    console.info(line);
  } else {
    console.error(line);
  }
};

const stop = (reason: GenerationStop, codes: readonly string[] = []) => {
  log({ outcome: "stopped", reason, codes });
  return err("upstream_failed", `no recipe: ${reason}`);
};

/**
 * Makes one recipe for the next meal of the patient (Q1), stores it, and gives
 * the stored row. A failure is `upstream_failed`: the screen shows the message
 * of excuse. A refused access is the failure of the reader (D-26).
 */
export const generatePatientRecipe = async (
  actor: Actor,
  patientId: Id,
  options: GenerateRecipeOptions = {},
): Promise<Result<StoredRecipe>> => {
  const at = options.at ?? new Date();
  const keep = (journal: Promise<void>) =>
    options.keepAlive ? (options.keepAlive(journal), Promise.resolve()) : journal;

  const sources = await loadProtocolSources(actor, patientId);
  if (!sources.ok) {
    return sources;
  }
  const cooking = await getPatientCookingProfileForGeneration(actor, patientId);
  if (!cooking.ok) {
    return cooking;
  }
  const level: RecipeLevel = cooking.data.level;
  const equipment = new Set<string>(cooking.data.equipment);

  /* The day and the meal (Q1). */
  const today = todayAtPractice(at);
  const resolveFor = (date: string): ResolveProtocolInput => ({
    date,
    validated: sources.data.validated,
    safety: sources.data.safety,
    dietNote: sources.data.dietNote,
    preferences: sources.data.preferences,
    safetyExtras: sources.data.safetyExtras,
  });
  const active = resolveProtocol(resolveFor(today))
    .frame.meals.filter((entry) => entry.state === "on")
    .map((entry) => entry.slot);
  const next = nextMeal(active, hourAtPractice(at));
  const { meal } = next;
  const date = next.tomorrow ? addDays(today, 1) : today;

  const resolveInput = resolveFor(date);
  const resolved = resolveProtocol(resolveInput);
  // The check reads the level and the equipment of the patient here (REM-199).
  const protocol = {
    ...resolved,
    preferences: {
      ...resolved.preferences,
      cookingLevel: String(level),
      equipment: [...equipment],
    },
  };
  const safety = gateSafetyOf(resolveInput);

  /* Step 1 input: the confirmed foods « cuisinables ». */
  const confirmed = await listConfirmedCookableFoods();
  const foodsInput = confirmed.map((entry) => ({
    gate: entry.gateFood,
    subGroupName: entry.food.subGroupNameFr,
  }));
  const allowedInput = { protocol, safety, foods: foodsInput, date };
  const allowed = allowedFoods(allowedInput);
  const allowedChecks = allowedFoodsChecks(allowedInput, allowed);
  if (
    allowed.status !== "listed" ||
    allowedChecks.some((check) => check.result === "fail")
  ) {
    return stop("no-allowed-list");
  }
  const roles = new Map<string, DishRole>(
    confirmed.map((entry) => [entry.gateFood.code, entry.role]),
  );
  const gateFoods = new Map<string, GateFood>(
    confirmed.map((entry) => [entry.gateFood.code, entry.gateFood]),
  );

  /*
   * The skeleton (Q2): permitted, within the equipment, fillable, and with a
   * profile whose spices are all allowed (REM-243, Q6).
   */
  const allowedCodes = new Set(allowed.allowed.map((food) => food.code));
  const candidates: Skeleton[] = [];
  for (const skeleton of skeletons) {
    const use = await skeletonUseFor(skeleton.key, { level, meal });
    if (!use.usable) {
      continue;
    }
    const variant = [...skeleton.variants]
      .filter((entry) => entry.level <= use.level)
      .sort((a, b) => b.level - a.level)[0];
    const fits =
      variant !== undefined &&
      variantEquipment(variant, techniques).every((item) =>
        equipment.has(item),
      );
    if (
      fits &&
      slotsCanBeFilled(choiceSlots(skeleton, allowed.allowed, roles)) &&
      allowedProfilesOf(skeleton, allowedCodes).length > 0
    ) {
      candidates.push(skeleton);
    }
  }
  const history = (
    await listGeneratedRecipes(actor, patientId, {
      from: addDays(date, -HISTORY_DAYS),
      to: addDays(date, -1),
    })
  )
    .filter((recipe) => recipe.meal === meal)
    .map((recipe) => ({
      skeleton: recipe.content.skeleton,
      plannedOn: recipe.plannedOn,
    }));
  const skeleton = pickSkeleton(candidates, history);
  if (skeleton === null) {
    return stop("no-skeleton");
  }

  const slots = choiceSlots(skeleton, allowed.allowed, roles);
  // A profile with a spice that the patient may not eat is not offered (REM-243).
  const profiles = allowedProfilesOf(skeleton, allowedCodes);
  const profileKeys = profiles.map((profile) => profile.key);
  const table = mealTargets(
    sources.data.validated?.snapshot.mealConfiguration ?? null,
    {
      energyKcal: protocol.parameters.energyKcal,
      proteinG: protocol.parameters.proteinGrams,
    },
    await mealShareTable(),
  );
  const valuesCache = new Map<string, FoodNutrientValues>();
  const valuesOf = async (code: string) => {
    const cached = valuesCache.get(code);
    if (cached) {
      return cached;
    }
    const values = foodNutrientValuesOf(await getFoodNutrients(code));
    valuesCache.set(code, values);
    return values;
  };

  let refusal: string[] = [];
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const flow = startFlow("generation", {
      journal: {
        patientId,
        protocolVersionId: sources.data.validated?.id ?? null,
        trigger: "patient",
        versions: {
          protocol: sources.data.validated?.versionNumber ?? null,
          resolvedProtocolSchema: RESOLVED_PROTOCOL_SCHEMA_VERSION,
        },
      },
    });
    const end = (status: "done" | "refused" | "failed") =>
      keep(flow.finish(status));

    // 1. The allowed foods: the list above, with its row in the journal.
    await flow.runCode(allowedFoodsStep, allowedInput, () => ({
      output: allowed,
      checks: allowedChecks,
      kept: summariseAllowedFoods(allowed),
    }));

    // 2. The choice. The schema of the call has the codes of the options only.
    const choiceInputs: RecipeChoiceInputs = {
      dish: {
        title: skeleton.title,
        description: skeleton.description,
        meal: MEAL_WORDS[meal],
      },
      slots,
      profiles: profiles.map((profile) => ({
        key: profile.key,
        title: profile.title,
        description: profile.description,
      })),
      refusal,
    };
    const choiceSchema = recipeChoiceSchemaFor(choiceInputs);
    if (choiceSchema === null) {
      await end("failed");
      return stop("no-skeleton");
    }
    const choice = await flow.run(
      { ...recipeChoice, schema: choiceSchema },
      choiceInputs,
      // A code and a key only: no text of the model.
      { model: await stepModel(recipeChoice), keep: (reply) => reply },
    );
    if (!choice.ok) {
      await end(choice.error === "refused" ? "refused" : "failed");
      return stop("provider-failed", [choice.error]);
    }

    // 3. The choice, checked in code.
    const checkedChoice = await flow.runCode(
      choiceCheckStep,
      { reply: choice.data, slots, profiles: profileKeys },
      () => {
        const output = checkChoice({
          reply: choice.data,
          slots,
          profiles: profileKeys,
        });
        return { output, checks: choiceCheckChecks(output), kept: output };
      },
    );
    if (checkedChoice.status === "refused") {
      refusal = [...new Set(checkedChoice.reasons.map((reason) => reason.code))];
      await end("refused");
      continue;
    }

    // The assembly (REM-194). The names come from the food records.
    const names = new Map(allowed.allowed.map((food) => [food.code, food.name]));
    const chosen: Record<string, AssemblyFood> = {};
    const chosenValues = new Map<string, FoodNutrientValues>();
    for (const [slot, code] of Object.entries(choice.data.foods)) {
      if (code === null) {
        continue;
      }
      const values = await valuesOf(code);
      chosen[slot] = { foodCode: code, name: names.get(code) ?? code, values };
      chosenValues.set(slot, values);
    }
    const targets = portionTargets(meal, table, skeleton, chosenValues);
    const assembled =
      targets === null
        ? null
        : assembleRecipe({
            skeleton,
            foods: chosen,
            profile: choice.data.profile,
            level,
            targets,
          });
    if (assembled === null || !assembled.ok) {
      refusal = [
        `assembly-${assembled === null ? "no-targets" : assembled.error}`,
      ];
      log({ outcome: "refused", attempt, codes: refusal });
      await end("refused");
      continue;
    }
    const { recipe } = assembled.data;

    // 4. The writing: the title and the text of each step, with « tu ».
    const profile = profiles.find((entry) => entry.key === choice.data.profile);
    const writingInputs: RecipeWritingInputs = {
      dish: { title: skeleton.title, meal: MEAL_WORDS[meal] },
      profile: profile?.title ?? choice.data.profile,
      ingredients: recipe.ingredients.map((ingredient) => ingredient.name),
      steps: recipe.steps.map((step) => ({
        text: step.text,
        technique:
          techniques.find((entry) => entry.key === step.technique)?.label ??
          "",
      })),
      level:
        recipe.level === 1 || recipe.level === 2 || recipe.level === 3
          ? recipe.level
          : level,
      refusal,
    };
    const writing = await flow.run(
      {
        ...recipeWriting,
        schema: recipeWritingSchemaFor(writingInputs),
      },
      writingInputs,
      // A text of the model: the journal keeps a count only.
      {
        model: await stepModel(recipeWriting),
        keep: (reply) => ({ steps: Object.keys(reply.steps).length }),
      },
    );
    if (!writing.ok) {
      await end(writing.error === "refused" ? "refused" : "failed");
      return stop("provider-failed", [writing.error]);
    }
    const written = applyWriting(recipe, writing.data);

    // 5. The one check of a generated recipe, with the gate last.
    const slotOf = new Map(
      Object.entries(chosen).map(([slot, food]) => [food.foodCode, slot]),
    );
    const generated = {
      title: written?.title ?? "",
      recipe: written?.recipe ?? recipe,
      slots: recipe.ingredients.map((ingredient) =>
        ingredient.foodCode === null
          ? null
          : (slotOf.get(ingredient.foodCode) ?? null),
      ),
    };
    const values = new Map(
      Object.values(chosen).map((food) => [food.foodCode, food.values]),
    );
    const checkInput = {
      date,
      protocol,
      safety,
      allowed,
      foods: gateFoods,
      values,
      recipes: [generated],
    };
    const checked = await flow.runCode(recipeCheckStep, checkInput, () => {
      const output = checkGeneratedRecipes(checkInput);
      return { output, checks: recipeCheckChecks(output), kept: output };
    });
    const verdict = checked.recipes[0];
    if (written === null || verdict === undefined || verdict.status !== "accepted") {
      refusal = [
        ...new Set([
          ...(written === null ? ["writing-incomplete"] : []),
          ...(verdict?.reasons ?? []).map((reason) => reason.check),
        ]),
      ];
      log({
        outcome: "refused",
        attempt,
        codes: (verdict?.reasons ?? []).map(
          (reason) => `${reason.check}:${reason.code}`,
        ),
      });
      await end("refused");
      continue;
    }

    // The recipe passed each check and the gate: REMI stores it for the patient.
    const stored = await writeGeneratedRecipes(systemActor, patientId, [
      {
        templateId: null,
        title: generated.title,
        content: generated.recipe,
        plannedOn: date,
        meal,
        gateStatus: "compatible",
      },
    ]);
    if (!stored.ok || stored.data[0] === undefined) {
      await end("failed");
      return stop("refused-twice", ["store-refused"]);
    }
    await end("done");
    log({ outcome: "stored", attempt, meal, skeleton: skeleton.key });
    return ok(stored.data[0]);
  }
  return stop("refused-twice", refusal);
};
