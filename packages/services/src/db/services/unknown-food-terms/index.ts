import { getDatabase } from "../../client";
import type { UnknownFoodTerm } from "../../models/meal-reading";

/**
 * The words that REMI could not link to a food of its base — REM-234 (Jamie,
 * 2026-12-01, Q1). The step `saisie/04-verifier` adds each unknown word, and
 * the operator reads the list in the console (`server/saisie/review-list.ts`
 * checks the role). The operator adds a word to the lexicon by a ticket.
 *
 * No row names a patient or a meal: the word, an example as written, a count
 * and two dates. This file checks no permission: the write has no patient
 * data to protect, and the read is checked by its caller.
 */

const terms = () => getDatabase().collection<UnknownFoodTerm>("unknown_food_terms");

/** The longest word that the list keeps. A longer text is cut. */
export const UNKNOWN_TERM_MAX_LENGTH = 80;

/** The list shows no more rows. */
const LIST_LIMIT = 500;

export type UnknownTermEntry = {
  /** The key of the word: lower case, no accent, no plural mark. */
  term: string;
  /** The word as the patient wrote it. */
  example: string;
};

const clip = (text: string) => text.trim().slice(0, UNKNOWN_TERM_MAX_LENGTH);

const addOne = async (entry: UnknownTermEntry, at: Date) => {
  const term = clip(entry.term);
  if (term === "") {
    return;
  }
  const found = (await terms().findMany({ term }, { limit: 1 })).items[0];
  if (found) {
    await terms().update(found.id, { count: found.count + 1, lastSeenAt: at });
    return;
  }
  try {
    await terms().insert({
      term,
      example: clip(entry.example),
      count: 1,
      firstSeenAt: at,
      lastSeenAt: at,
    });
  } catch {
    // Two readings added the same new word at once: the unique index refused
    // the second insert. Count it on the row that the first one wrote.
    const again = (await terms().findMany({ term }, { limit: 1 })).items[0];
    if (!again) {
      throw new Error("the unknown word was not stored");
    }
    await terms().update(again.id, { count: again.count + 1, lastSeenAt: at });
  }
};

/**
 * Adds each word to the list, or counts it one more time. A word that is two
 * times in the same meal counts one time. It throws when a write fails: the
 * caller records the check `unknowns-queued` as failed.
 */
export const recordUnknownFoodTerms = async (
  entries: readonly UnknownTermEntry[],
  at: Date = new Date(),
): Promise<void> => {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!seen.has(entry.term)) {
      seen.add(entry.term);
      await addOne(entry, at);
    }
  }
};

/** The list, the most frequent word first, then the latest. */
export const listUnknownFoodTermRows = async (): Promise<UnknownFoodTerm[]> => {
  const page = await terms().findMany({}, { limit: LIST_LIMIT });
  return [...page.items].sort(
    (a, b) =>
      b.count - a.count || b.lastSeenAt.getTime() - a.lastSeenAt.getTime(),
  );
};
