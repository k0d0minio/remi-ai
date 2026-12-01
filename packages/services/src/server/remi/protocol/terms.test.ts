import { describe, expect, it } from "vitest";

import { isTermResolved, termCovers, termsOverlap } from "./terms";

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

describe("termCovers (S1)", () => {
  it("is true for the same food, written two ways", () => {
    expect(termCovers("Brocolis", "brocoli")).toBe(true);
  });

  it("is true when the broad term holds the narrow one", () => {
    expect(termCovers("produits laitiers", "fromage")).toBe(true);
    expect(termCovers("produits laitiers", "yaourt")).toBe(true);
    expect(termCovers("poisson", "saumon")).toBe(true);
  });

  it("is not true the other way: a narrow term covers no family", () => {
    expect(termCovers("fromage", "produits laitiers")).toBe(false);
    expect(termCovers("saumon", "poisson")).toBe(false);
  });

  it("does not cover a food of the same family that it does not hold", () => {
    expect(termCovers("fromage", "yaourt")).toBe(false);
  });

  it("covers nothing for a term with no letter and no digit", () => {
    expect(termCovers("???", "kiwi")).toBe(false);
    expect(termCovers("kiwi", "")).toBe(false);
  });
});
