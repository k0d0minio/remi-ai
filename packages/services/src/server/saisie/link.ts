/**
 * The step `saisie/02-relier`: each item of the patient's text to the foods of
 * the base — REM-234, design §5.2. Pure: no I/O and no clock. The caller gives
 * the base (`base.ts` loads it).
 *
 * The base is the lexicon of the compatibility gate (its names, its Belgian
 * words, its brands, its dishes) and the CIQUAL foods with a record that a
 * person confirmed as « cuisinable ». A CIQUAL food with no confirmed record is
 * not in it: the gate cannot judge such a food, so a link would add nothing.
 *
 * The rules of a link, from the contract:
 * - One exact match, after the case, the accents, the plural and the filler
 *   words are removed, is a link.
 * - A typo is a link when one food alone is within the bounded distance of edit
 *   (`typoBound`), and the two start with the same letter.
 * - Else the close foods are candidates, and the model picks one in
 *   `saisie/03-choisir`. With no candidate the item is unknown.
 * - A text that names several foods (« pâtes au pesto ») gives one item for
 *   each food, and one more item for its words that no food holds.
 */

import type { BaseFood, LinkedItem, LinkingOutput } from "@remi/agent";

import {
  foodTokens,
  isFillerWord,
  parseFoodText,
  type LexiconFood,
} from "../../ai/compatibility";
import type { RemiStageCheck } from "../../db/models/remi-run";

/** The checks of the contract of `saisie/02-relier`, in its order. */
export const LINK_CHECKS = ["items-in-text", "candidates-from-base"] as const;

/** A CIQUAL food with a record that a person confirmed as « cuisinable ». */
export type BaseRecord = { code: string; name: string };

export type FoodBase = {
  lexicon: readonly LexiconFood[];
  records: readonly BaseRecord[];
};

/** The most candidates that an item keeps. The contract says ten. */
export const CANDIDATES_MAX = 10;

export const lexiconFoodId = (id: string) => `lex:${id}`;
export const recordFoodId = (code: string) => `ciqual:${code}`;

/* ───────────────────────── distance ───────────────────────── */

/**
 * The distance of edit between two texts (optimal string alignment: an
 * insertion, a deletion, a change or a swap of two letters is one edit). It
 * stops at `max + 1`: a larger distance is not needed.
 */
export const editDistance = (a: string, b: string, max = 3): number => {
  if (Math.abs(a.length - b.length) > max) {
    return max + 1;
  }
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i += 1) {
    rows.push([i]);
  }
  for (let j = 1; j <= b.length; j += 1) {
    (rows[0] as number[])[j] = j;
  }
  for (let i = 1; i <= a.length; i += 1) {
    const row = rows[i] as number[];
    const above = rows[i - 1] as number[];
    let best = Infinity;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        (above[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (above[j - 1] as number) + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        value = Math.min(value, ((rows[i - 2] as number[])[j - 2] as number) + 1);
      }
      row[j] = value;
      best = Math.min(best, value);
    }
    if (best > max) {
      return max + 1;
    }
  }
  return Math.min((rows[a.length] as number[])[b.length] as number, max + 1);
};

/**
 * The distance of a typo that is still a link: none up to 3 letters, 1 up to
 * 8 letters, 2 for a longer text. « kinder » is two edits from « ginger »: a
 * looser bound would link a brand that REMI does not know.
 */
export const typoBound = (key: string) => {
  const letters = key.replace(/ /g, "").length;
  return letters <= 3 ? 0 : letters <= 8 ? 1 : 2;
};

/* ───────────────────────── matching ───────────────────────── */

type Match = {
  status: LinkedItem["status"];
  link: BaseFood | null;
  candidates: BaseFood[];
};

const contentTokens = (text: string) =>
  foodTokens(text).filter((token) => !isFillerWord(token));

/** True when two words are the same word, or one typo apart (4 letters and more). */
const nearWord = (a: string, b: string) =>
  a === b || (a.length >= 4 && b.length >= 4 && editDistance(a, b, 1) <= 1);

const buildIndex = (base: FoodBase) => {
  const byKey = new Map<string, BaseFood>();
  const lexicon = base.lexicon.map((food) => {
    const entry = { id: lexiconFoodId(food.id), name: food.label };
    for (const key of food.keys) {
      if (!byKey.has(key)) {
        byKey.set(key, entry);
      }
    }
    return { entry, keys: food.keys };
  });
  const records = base.records.map((record) => ({
    entry: { id: recordFoodId(record.code), name: record.name },
    // The name before the first comma: « Courgette » of « Courgette, crue ».
    words: contentTokens(record.name.split(",")[0] ?? ""),
  }));
  const ids = new Set([
    ...lexicon.map((food) => food.entry.id),
    ...records.map((record) => record.entry.id),
  ]);
  return { byKey, lexicon, records, ids };
};

type Index = ReturnType<typeof buildIndex>;

/** The match of words that no name of the base holds as they are. */
const matchWords = (words: readonly string[], index: Index): Match => {
  const key = words.join(" ");
  if (key === "") {
    return { status: "unknown", link: null, candidates: [] };
  }
  const exact = index.byKey.get(key);
  if (exact) {
    return { status: "linked", link: exact, candidates: [exact] };
  }
  const bound = typoBound(key);
  const scored: { food: BaseFood; score: number }[] = [];
  for (const food of index.lexicon) {
    let distance = bound + 2;
    let sameStart = false;
    for (const name of food.keys) {
      const value = editDistance(key, name, bound + 1);
      if (value < distance || (value === distance && name[0] === key[0])) {
        distance = value;
        sameStart = name[0] === key[0];
      }
    }
    if (distance <= bound + 1) {
      // A typo rarely changes the first letter: without it, no link.
      scored.push({
        food: food.entry,
        score: sameStart || distance > bound ? distance : bound + 1,
      });
      continue;
    }
    // A word of the item is a word of a name: « tomate » in « sauce tomate ».
    const shared = words.filter((word) =>
      food.keys.some((name) =>
        name.split(" ").some((part) => part.length >= 3 && nearWord(word, part)),
      ),
    ).length;
    if (shared > 0) {
      scored.push({ food: food.entry, score: 10 - shared });
    }
  }
  for (const record of index.records) {
    const shared = words.filter((word) =>
      record.words.some((part) => part.length >= 3 && nearWord(word, part)),
    ).length;
    if (shared > 0) {
      scored.push({ food: record.entry, score: 20 - shared });
    }
  }
  scored.sort(
    (a, b) => a.score - b.score || a.food.name.localeCompare(b.food.name, "fr"),
  );
  const best = scored[0];
  const tied = scored.filter((entry) => entry.score === best?.score);
  if (best && best.score <= bound && tied.length === 1) {
    return { status: "linked", link: best.food, candidates: [best.food] };
  }
  const candidates = scored.slice(0, CANDIDATES_MAX).map((entry) => entry.food);
  return candidates.length === 0
    ? { status: "unknown", link: null, candidates: [] }
    : { status: "ambiguous", link: null, candidates };
};

type Part = { written: string; match: Match };

/** One item of the model, as one or several items of the base. */
const matchItem = (written: string, index: Index): Part[] => {
  const tokens = foodTokens(written);
  const content = tokens.filter((token) => !isFillerWord(token));
  const direct =
    index.byKey.get(tokens.join(" ")) ?? index.byKey.get(content.join(" "));
  if (direct) {
    return [
      { written, match: { status: "linked", link: direct, candidates: [direct] } },
    ];
  }
  const parsed = parseFoodText(written);
  if (parsed.foods.length === 0) {
    return [{ written, match: matchWords(content, index) }];
  }
  const parts: Part[] = [];
  const seen = new Set<string>();
  for (const id of parsed.foods) {
    const food = index.byKey.get(id);
    if (food && !seen.has(food.id)) {
      seen.add(food.id);
      parts.push({
        written: parsed.foods.length === 1 && parsed.unknownWords.length === 0
          ? written
          : food.name,
        match: { status: "linked", link: food, candidates: [food] },
      });
    }
  }
  if (parsed.unknownWords.length > 0) {
    parts.push({
      written: parsed.unknownWords.join(" "),
      match: matchWords(parsed.unknownWords, index),
    });
  }
  return parts;
};

/* ───────────────────────── the step ───────────────────────── */

/** The items of `saisie/01-extraire`, as the schema of its reply gives them. */
export type ExtractedItem = {
  name: string;
  quantity: string | null;
  dish: boolean;
};

/**
 * True when each word of the item is a word of the text, or one typo from it.
 * The model writes the words of the patient: an item whose words are not in
 * the text is a food that the model added.
 */
export const itemInText = (item: string, text: string) => {
  const words = foodTokens(text);
  const wanted = contentTokens(item);
  return (
    wanted.length > 0 &&
    wanted.every((word) => words.some((other) => nearWord(word, other)))
  );
};

export type LinkResult = {
  output: LinkingOutput;
  checks: RemiStageCheck[];
};

/** The step: each item to its foods, and the result of each check. */
export const linkItems = (
  items: readonly ExtractedItem[],
  text: string,
  base: FoodBase,
): LinkResult => {
  const index = buildIndex(base);
  const kept = items.filter((item) => itemInText(item.name, text));
  const dropped = items.length - kept.length;

  const linked: LinkedItem[] = [];
  for (const item of kept) {
    for (const part of matchItem(item.name, index)) {
      linked.push({
        ref: `I${linked.length + 1}`,
        written: part.written.trim(),
        quantity: item.quantity?.trim() || null,
        dish: item.dish,
        status: part.match.status,
        link: part.match.link?.id ?? null,
        candidates: part.match.candidates,
      });
    }
  }

  const outside = linked.filter(
    (item) =>
      (item.link !== null && !index.ids.has(item.link)) ||
      item.candidates.some((candidate) => !index.ids.has(candidate.id)),
  ).length;

  return {
    output: { items: linked },
    checks: [
      dropped === 0
        ? { id: "items-in-text", result: "pass", reason: null }
        : { id: "items-in-text", result: "fail", reason: `dropped:${dropped}` },
      outside === 0
        ? { id: "candidates-from-base", result: "pass", reason: null }
        : {
            id: "candidates-from-base",
            result: "fail",
            reason: `outside:${outside}`,
          },
    ],
  };
};

/** What the journal keeps of the step: counts only, no word of the patient. */
export const linkSummary = (output: LinkingOutput) => ({
  items: output.items.length,
  linked: output.items.filter((item) => item.status === "linked").length,
  ambiguous: output.items.filter((item) => item.status === "ambiguous").length,
  unknown: output.items.filter((item) => item.status === "unknown").length,
});
