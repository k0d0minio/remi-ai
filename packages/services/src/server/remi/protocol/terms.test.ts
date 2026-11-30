import { describe, expect, it } from "vitest";

import { isTermResolved, termsOverlap } from "./terms";

describe("isTermResolved", () => {
  it.each(["kiwi", "sucre", "produits laitiers", "poisson", "Porc"])(
    "reads %s: a food or a family of the lexicon",
    (term) => {
      expect(isTermResolved(term)).toBe(true);
    },
  );

  it.each(["légumineuses", "zorglub", "composés soufrés"])(
    "does not read %s: the term is unknown",
    (term) => {
      expect(isTermResolved(term)).toBe(false);
    },
  );
});

describe("termsOverlap", () => {
  it("reads the same food written two ways as one term", () => {
    expect(termsOverlap("Brocolis", "brocoli")).toBe(true);
  });

  it("reads a food and its family as overlapping, in both directions", () => {
    expect(termsOverlap("fromage", "produits laitiers")).toBe(true);
    expect(termsOverlap("produits laitiers", "fromage")).toBe(true);
    expect(termsOverlap("saumon", "poisson")).toBe(true);
  });

  it("does not overlap two foods that have nothing in common", () => {
    expect(termsOverlap("kiwi", "sucre")).toBe(false);
    expect(termsOverlap("saumon", "fromage")).toBe(false);
  });

  it("overlaps nothing for a term with no letter and no digit", () => {
    expect(termsOverlap("???", "???")).toBe(false);
    expect(termsOverlap("", "kiwi")).toBe(false);
  });
});
