/**
 * The grams of each slot of a skeleton — REM-194.
 *
 * The model never sets a quantity (plan of
 * `.icm/docs/research/recipe-generation.md`, section 7.1). Code takes the
 * grams of each filled slot inside its range, so that one portion reaches the
 * protein target of the meal and comes near its energy target (decision M4:
 * protein at or above the target, energy within 10 %).
 *
 * The search is deterministic: a coordinate descent on a grid of grams that a
 * person can weigh. It starts at the middle of each range. For each slot in
 * the order of the skeleton, it takes the grid value with the lowest cost. It
 * stops when a full pass changes nothing. A tie goes to the value nearest to
 * the middle of the range, then to the lower value.
 *
 * The cost puts the rules in order: first the ratios of the skeleton, then
 * the protein target, then the energy target.
 *
 * Isomorphic and pure: no I/O and no clock.
 */
import type { FoodNutrientValues } from "../recipe-nutrients";
import { usableAmount } from "../recipe-nutrients";
import type { SkeletonRatio, SkeletonSlot } from "../recipe-skeletons";

/** The targets of one portion of the meal. */
export type MealPortionTargets = {
  /** Energy in kcal. */
  energy: number;
  /** Protein in g. */
  protein: number;
};

/** The weight of the size of a protein shortfall, in the cost. */
const PROTEIN_WEIGHT = 10;
/** The weight of a broken ratio: always worse than any nutrient gap. */
const RATIO_WEIGHT = 1_000;
const MAX_PASSES = 50;

/**
 * The grid step of a slot: 1 g for a slot of less than 20 g (fat, herbs),
 * else 5 g.
 */
export const gramStep = (slot: Pick<SkeletonSlot, "maxGrams">): number =>
  slot.maxGrams < 20 ? 1 : 5;

/**
 * The grams that a person can weigh inside the range of a slot. The bounds
 * are always on the grid, even when they are not a multiple of the step.
 */
export const gramGrid = (
  slot: Pick<SkeletonSlot, "minGrams" | "maxGrams">,
): number[] => {
  const step = gramStep(slot);
  const values = new Set<number>([slot.minGrams, slot.maxGrams]);
  for (
    let grams = Math.ceil(slot.minGrams / step) * step;
    grams <= slot.maxGrams;
    grams += step
  ) {
    values.add(grams);
  }
  return [...values].sort((a, b) => a - b);
};

const per100g = (
  values: FoodNutrientValues,
  key: "energy" | "protein",
): number => {
  const value = values[key];
  return value === undefined ? 0 : (usableAmount(value) ?? 0);
};

type SlotInput = {
  slot: SkeletonSlot;
  values: FoodNutrientValues;
};

/** The ratio gap: 0 when the ratio holds, else the distance to its range. */
const ratioGap = (
  ratio: SkeletonRatio,
  grams: ReadonlyMap<string, number>,
): number => {
  const slot = grams.get(ratio.slot);
  const per = grams.get(ratio.per);
  if (slot === undefined || per === undefined || per === 0) {
    return 0;
  }
  const value = slot / per;
  return value < ratio.min
    ? ratio.min - value
    : value > ratio.max
      ? value - ratio.max
      : 0;
};

/**
 * The grams for one portion of each filled slot, by slot key.
 *
 * A ratio of the skeleton applies only when its two slots are filled.
 */
export const portionGrams = (
  slots: readonly SlotInput[],
  ratios: readonly SkeletonRatio[],
  targets: MealPortionTargets,
): Map<string, number> => {
  const grids = slots.map(({ slot }) => gramGrid(slot));
  const middles = slots.map(
    ({ slot }) => (slot.minGrams + slot.maxGrams) / 2,
  );
  const energyOf = slots.map(({ values }) => per100g(values, "energy") / 100);
  const proteinOf = slots.map(({ values }) => per100g(values, "protein") / 100);

  // The start: the grid value nearest to the middle of each range.
  const chosen = grids.map((grid, index) =>
    nearest(grid, middles[index] ?? 0),
  );

  const cost = (values: readonly number[]): number => {
    let energy = 0;
    let protein = 0;
    const grams = new Map<string, number>();
    values.forEach((value, index) => {
      energy += value * (energyOf[index] ?? 0);
      protein += value * (proteinOf[index] ?? 0);
      grams.set(slots[index]?.slot.key ?? "", value);
    });
    const shortfall = Math.max(0, targets.protein - protein) / targets.protein;
    const gap = (energy - targets.energy) / targets.energy;
    const broken = ratios.reduce(
      (sum, ratio) => sum + ratioGap(ratio, grams),
      0,
    );
    // A broken ratio is worse than any gap, and a protein shortfall is worse
    // than an energy gap below 100 %. Thus a reachable target is reached.
    return (
      (broken > 0 ? RATIO_WEIGHT * (1 + broken) : 0) +
      (shortfall > 0 ? 1 + PROTEIN_WEIGHT * shortfall * shortfall : 0) +
      gap * gap
    );
  };

  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    let changed = false;
    for (let index = 0; index < slots.length; index += 1) {
      const grid = grids[index] ?? [];
      const middle = middles[index] ?? 0;
      let best = chosen[index] ?? 0;
      let bestCost = cost(chosen);
      for (const value of grid) {
        const candidate = [...chosen];
        candidate[index] = value;
        const candidateCost = cost(candidate);
        if (
          candidateCost < bestCost - 1e-12 ||
          (Math.abs(candidateCost - bestCost) <= 1e-12 &&
            closer(value, best, middle))
        ) {
          best = value;
          bestCost = candidateCost;
        }
      }
      if (best !== chosen[index]) {
        chosen[index] = best;
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }

  return new Map(
    slots.map(({ slot }, index) => [slot.key, chosen[index] ?? slot.minGrams]),
  );
};

/** True when `value` beats `best` at a tie: nearer the middle, then lower. */
const closer = (value: number, best: number, middle: number): boolean => {
  const a = Math.abs(value - middle);
  const b = Math.abs(best - middle);
  return a < b - 1e-9 || (Math.abs(a - b) <= 1e-9 && value < best);
};

const nearest = (grid: readonly number[], target: number): number =>
  grid.reduce(
    (best, value) => (closer(value, best, target) ? value : best),
    grid[0] ?? target,
  );
