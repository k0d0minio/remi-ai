import { describe, expect, it } from "vitest";

import { checkCompatibility, lexiconFoods } from "../../ai/compatibility";
import type { PatientSafetyData } from "../../ai/compatibility";
import {
  editDistance,
  itemInText,
  linkItems,
  typoBound,
  type FoodBase,
} from "./link";

/**
 * The step `saisie/02-relier` on the real lexicon of the gate (REM-234). The
 * ticket asks for tests of the typos, the brands and the dishes.
 */

const base: FoodBase = {
  lexicon: lexiconFoods(),
  records: [{ code: "99999", name: "Topinambour, cuit" }],
};

const item = (name: string, dish = false) => ({ name, quantity: null, dish });

/** The items of one written food, linked against the base. */
const linkOne = (name: string, dish = false) =>
  linkItems([item(name, dish)], name, base).output.items;

const linkedName = (name: string) => {
  const [first] = linkOne(name);
  return first?.status === "linked"
    ? first.candidates.find((food) => food.id === first.link)?.name
    : undefined;
};

describe("editDistance", () => {
  it("counts a change, an insertion, a deletion and a swap as one edit", () => {
    expect(editDistance("tomate", "tomate")).toBe(0);
    expect(editDistance("tomate", "tomatte")).toBe(1);
    expect(editDistance("tomate", "tomat")).toBe(1);
    expect(editDistance("tomate", "tomtae")).toBe(1);
    expect(editDistance("kinder", "ginger")).toBe(2);
  });

  it("stops above its maximum", () => {
    expect(editDistance("a", "abcdefgh", 2)).toBe(3);
  });
});

describe("typoBound", () => {
  it("allows no typo up to 3 letters, one up to 8 and two above", () => {
    expect(typoBound("riz")).toBe(0);
    expect(typoBound("tomate")).toBe(1);
    expect(typoBound("courgette")).toBe(2);
  });
});

describe("linkItems — the exact words", () => {
  it("links a food with no case, no accent and no plural", () => {
    expect(linkedName("Tomates")).toBe("tomate");
    expect(linkedName("salade")).toBe("salade");
  });

  it("links a Belgian word to its food", () => {
    expect(linkedName("chicons")).toBe("endive");
    expect(linkedName("pistolet")).toBe("pain");
  });

  it("gives an id of the base, never a code of the model", () => {
    const [first] = linkOne("salade");

    expect(first?.link).toMatch(/^lex:/);
  });
});

describe("linkItems — the typos", () => {
  it("links a typo of one letter to the one close food", () => {
    expect(linkedName("tomatte")).toBe("tomate");
    expect(linkedName("courgete")).toBe("courgette");
    expect(linkedName("brocolli")).toBe("chou");
  });

  it("gives candidates and no link when the typo is too far", () => {
    const [first] = linkOne("spageti");

    expect(first?.status).not.toBe("linked");
  });
});

describe("linkItems — the brands", () => {
  it("links a brand that the lexicon names to its generic food", () => {
    expect(linkedName("Nutella")).toBe("pâte à tartiner");
    expect(linkedName("Jupiler")).toBe("bière");
    expect(linkedName("Boursin")).toBe("fromage");
  });

  it("does not link a brand that the lexicon does not name", () => {
    const [first] = linkOne("Kinder Bueno");

    expect(first?.status).not.toBe("linked");
    expect(first?.link).toBeNull();
  });
});

describe("linkItems — the dishes", () => {
  it("links a dish to its own row, as one item", () => {
    const items = linkOne("un croque-monsieur", true);

    expect(items).toHaveLength(1);
    expect(linkedName("croque-monsieur")).toBe("croque monsieur");
    expect(linkedName("croque madame")).toBe("croque monsieur");
    expect(linkedName("chicons au gratin")).toBe("chicons au gratin");
  });

  it("gives one item for each food of a text that names several", () => {
    const items = linkOne("pâtes au pesto");

    expect(items.map((entry) => entry.status)).toEqual(["linked", "linked"]);
    expect(items.map((entry) => entry.written)).toEqual(["pâtes", "pesto"]);
  });

  it("keeps the words that no food holds as one more item", () => {
    const items = linkOne("salade de zwanzeke");

    expect(items[0]?.status).toBe("linked");
    expect(items.at(-1)?.written).toBe("zwanzeke");
    expect(items.at(-1)?.status).not.toBe("linked");
  });
});

describe("linkItems — the confirmed CIQUAL foods", () => {
  it("offers a confirmed food as a candidate, by its CIQUAL id", () => {
    const [first] = linkOne("topinambours");

    expect(first?.status).toBe("ambiguous");
    expect(first?.candidates.map((food) => food.id)).toContain("ciqual:99999");
  });
});

describe("linkItems — the checks", () => {
  it("drops an item that the model added, and fails items-in-text", () => {
    const result = linkItems(
      [item("pain"), item("jambon")],
      "du pain et du fromage",
      base,
    );

    expect(result.output.items.map((entry) => entry.written)).toEqual(["pain"]);
    expect(result.checks[0]).toEqual({
      id: "items-in-text",
      result: "fail",
      reason: "dropped:1",
    });
  });

  it("passes both checks for items of the text", () => {
    const result = linkItems([item("pain")], "du pain", base);

    expect(result.checks.every((check) => check.result === "pass")).toBe(true);
  });

  it("numbers the items in the order of the text", () => {
    const result = linkItems(
      [item("pain"), item("salade")],
      "pain, salade",
      base,
    );

    expect(result.output.items.map((entry) => entry.ref)).toEqual(["I1", "I2"]);
  });

  it("reads a typo of the model as a word of the text", () => {
    expect(itemInText("tomates", "des tomattes")).toBe(true);
    expect(itemInText("jambon", "du pain")).toBe(false);
  });
});

describe("a dish at the gate: the worst case of its variants", () => {
  const allergy = (key: string): PatientSafetyData => ({
    allergens: [{ kind: "allergy", key, subKey: null, otherText: null }],
    noKnownAllergies: false,
    noKnownIntolerances: true,
    celiacDisease: false,
    diet: "omnivore",
    evictions: [],
  });
  const croque = {
    kind: "recipe" as const,
    ingredients: [{ name: "croque monsieur" }],
  };

  it("is incompatible with an allergen that each variant holds", () => {
    expect(
      checkCompatibility(allergy("gluten"), croque, "2026-12-01").status,
    ).toBe("incompatible");
    expect(checkCompatibility(allergy("milk"), croque, "2026-12-01").status).toBe(
      "incompatible",
    );
  });

  it("is never compatible with an allergen that one variant holds (the egg of the croque-madame)", () => {
    expect(checkCompatibility(allergy("eggs"), croque, "2026-12-01").status).toBe(
      "uncertain",
    );
  });
});
