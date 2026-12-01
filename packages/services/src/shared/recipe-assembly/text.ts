/**
 * The text of a step of an assembled recipe — REM-194.
 *
 * A skeleton step writes a slot as `{key}` and the spices of the flavour
 * profile as « les épices du profil » (or « les épices entières du profil »).
 * This module puts the food names in their place.
 *
 * An optional slot can stay empty (Q3, Jamie, 2026-12-01). Its mention then
 * leaves the sentence:
 * - In a list, the name leaves the list: « {acide} et {herbes} » → « persil ».
 * - A list that is empty leaves with its preposition: « Battre {oeufs} avec
 *   {herbes}. » → « Battre œufs. »
 * - Else, after a named food of the same sentence, the list leaves with its
 *   clause: « Couper {legumes} en dés et ciseler {herbes}. » → « Couper
 *   courgette en dés. »
 * - A sentence that named a food and names none after this leaves the step.
 *   A step with no sentence left leaves the recipe.
 *
 * Isomorphic and pure: no I/O and no clock.
 */

/** A mention of the profile spices in a skeleton step. */
const PROFILE_SPICES = "les épices(?: entières)? du profil";
const ITEM = `\\{[a-z][a-z0-9_]*\\}|${PROFILE_SPICES}`;
const GROUP = new RegExp(`(?:${ITEM})(?:(?:, | et )(?:${ITEM}))*`, "g");
const ITEM_ONE = new RegExp(
  `^(?:\\{([a-z][a-z0-9_]*)\\}|(${PROFILE_SPICES}))$`,
);
const ITEM_ALL = new RegExp(ITEM, "g");
const PREPOSITION = /,?\s*\b(?:avec|sur|dans)\s+$/u;

/** What a step mention stands for. */
export type Mention = { kind: "slot"; key: string } | { kind: "spices" };

/** The names of a list in French: « a », « a et b », « a, b et c ». */
export const frenchList = (names: readonly string[]): string =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;

export type StepTextInput = {
  /** The text of the skeleton step. */
  text: string;
  /** The food name of each filled slot, by slot key. */
  names: ReadonlyMap<string, string>;
  /** The spice names of the profile, in order. Empty: no spice. */
  spices: readonly string[];
};

export type StepText = {
  /** The text with the names, or null when the step leaves the recipe. */
  text: string | null;
  /** The mentions that the text keeps. */
  mentions: Mention[];
};

const mentionOf = (item: string): Mention | null => {
  const match = ITEM_ONE.exec(item);
  if (!match) {
    return null;
  }
  return match[1] !== undefined
    ? { kind: "slot", key: match[1] }
    : { kind: "spices" };
};

const tidy = (text: string): string =>
  text
    .replace(/\s+/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/,\s*\./g, ".")
    .trim();

type SentenceText = { text: string; named: boolean; mentions: Mention[] };

const sentenceText = (
  sentence: string,
  input: StepTextInput,
): SentenceText => {
  const spicesText = (item: string): string | null =>
    input.spices.length === 0
      ? null
      : `${item.replace(/ du profil$/, "")} (${frenchList(input.spices)})`;

  let out = "";
  let cursor = 0;
  let named = false;
  const mentions: Mention[] = [];
  for (const match of sentence.matchAll(GROUP)) {
    named = true;
    const prefix = sentence.slice(cursor, match.index);
    const kept: string[] = [];
    const items = match[0].split(/, | et /);
    for (const item of items) {
      const mention = mentionOf(item);
      if (mention === null) {
        continue;
      }
      const text =
        mention.kind === "slot"
          ? (input.names.get(mention.key) ?? null)
          : spicesText(item);
      if (text !== null) {
        kept.push(text);
        mentions.push(mention);
      }
    }
    if (kept.length === items.length) {
      // No mention left: the list keeps the words of the skeleton.
      let place = 0;
      out += prefix + match[0].replace(ITEM_ALL, () => kept[place++] ?? "");
    } else if (kept.length > 0) {
      out += prefix + frenchList(kept);
    } else if (PREPOSITION.test(prefix)) {
      out += prefix.replace(PREPOSITION, "");
    } else {
      const boundary = Math.max(
        prefix.lastIndexOf(", "),
        prefix.lastIndexOf(" et "),
      );
      out +=
        mentions.length > 0 && boundary >= 0
          ? prefix.slice(0, boundary)
          : prefix;
    }
    cursor = match.index + match[0].length;
  }
  out += sentence.slice(cursor);
  return { text: tidy(out), named, mentions };
};

/** The text of one step with the food names, or null when it leaves. */
export const stepText = (input: StepTextInput): StepText => {
  const sentences = input.text.split(/(?<=\.)\s+/u);
  const kept: string[] = [];
  const mentions: Mention[] = [];
  for (const sentence of sentences) {
    const result = sentenceText(sentence, input);
    if (result.named && result.mentions.length === 0) {
      continue;
    }
    kept.push(result.text);
    mentions.push(...result.mentions);
  }
  if (kept.length === 0) {
    return { text: null, mentions: [] };
  }
  return { text: kept.join(" "), mentions };
};
