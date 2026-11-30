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
 * True when the two terms name the same food, or when one names a family or a
 * food that the other holds (« fromage » and « produits laitiers »). The
 * check is the same in both directions. A term with no letter and no digit
 * overlaps nothing.
 */
export const termsOverlap = (a: string, b: string): boolean => {
  const keyA = foodDirectiveTermKey(a);
  const keyB = foodDirectiveTermKey(b);
  if (keyA === "" || keyB === "") {
    return false;
  }
  return keyA === keyB || covers(a, b) || covers(b, a);
};
