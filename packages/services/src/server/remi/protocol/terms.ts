/**
 * What REMI can say about a food term of the practitioner — REM-212, D-30.
 *
 * The compatibility gate (`ai/compatibility.ts`) is the one reader of a food
 * term. This file asks it two questions and decides nothing of its own:
 * « did you read this term ? » and « do these two terms name the same food, or
 * a food and its family ? ». The gate is not changed (REM-57).
 *
 * Pure: no I/O and no clock.
 */

import {
  checkCompatibility,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import { foodDirectiveTermKey } from "../../../shared/food-directives";

/**
 * A patient with no data of their own: only the eviction that the question
 * names. The two « none known » flags are true so that the gate adds no
 * missing-answer unknown.
 */
const asEviction = (term: string): PatientSafetyData => ({
  allergens: [],
  noKnownAllergies: true,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: null,
  evictions: [{ term, startsOn: null, endsOn: null }],
});

/** The day does not matter: an eviction with no date applies. */
const ANY_DAY = "2000-01-01";

/**
 * True when the gate reads the term: it names a family or foods of the
 * lexicon. A term that the gate cannot interpret is `unknown`, and REMI never
 * reads an unknown term as safe (D-30).
 */
export const isTermResolved = (term: string): boolean => {
  const result = checkCompatibility(
    asEviction(term),
    { kind: "text", text: "x" },
    ANY_DAY,
  );
  return (
    result.status === "compatible" ||
    !result.unknowns.some((unknown) => unknown.kind === "unresolved_exclusion")
  );
};

/** True when the gate says that `text` holds the food or the family `term`. */
const covers = (term: string, text: string): boolean =>
  checkCompatibility(asEviction(term), { kind: "text", text }, ANY_DAY)
    .status === "incompatible";

/**
 * True when `broad` is `narrow`, or names a family or a food that holds
 * `narrow` (« produits laitiers » covers « fromage » and « yaourt »). It is not
 * symmetric: « fromage » does not cover « produits laitiers ». A term with no
 * letter and no digit covers nothing and is covered by nothing.
 *
 * An eviction overrides a term of a weaker level only when it covers it
 * (REM-212, S1): a narrow eviction never removes a broad limit.
 */
export const termCovers = (broad: string, narrow: string): boolean => {
  const keyBroad = foodDirectiveTermKey(broad);
  const keyNarrow = foodDirectiveTermKey(narrow);
  if (keyBroad === "" || keyNarrow === "") {
    return false;
  }
  return keyBroad === keyNarrow || covers(broad, narrow);
};

/**
 * True when the two terms name the same food, or when one covers the other, in
 * either direction. For two terms of the same weight, a limit and a favour: a
 * favour that a limit touches is dropped, and dropping a favour is the safe
 * side.
 */
export const termsOverlap = (a: string, b: string): boolean =>
  termCovers(a, b) || termCovers(b, a);
