import { describe, expect, it } from "vitest";

import { prepareCall } from "../../../src/step";
import {
  optionMarks,
  recipeChoice,
  recipeChoiceSchemaFor,
  type RecipeChoiceInputs,
  type RecipeChoiceOption,
} from "./step";

const plain = { favour: null, limit: null, season: false, guideline: null };

const option = (
  code: string,
  name: string,
  marks: Partial<RecipeChoiceOption["marks"]> = {},
): RecipeChoiceOption => ({ code, name, marks: { ...plain, ...marks } });

const inputs: RecipeChoiceInputs = {
  dish: {
    title: "Poêlée de légumes, légumineuse et céréale",
    description: "Un plat complet à la poêle.",
    meal: "déjeuner",
  },
  slots: [
    {
      key: "legumineuse",
      label: "Légumineuse",
      required: true,
      options: [
        option("20532", "Pois chiche, appertisé, égoutté", { favour: "légumineuses" }),
        option("20504", "Lentille verte, cuite"),
      ],
    },
    {
      key: "legumes",
      label: "Légumes",
      required: true,
      options: [option("20009", "Poireau, cru", { season: true })],
    },
    { key: "herbes", label: "Herbes", required: false, options: [] },
  ],
  profiles: [
    {
      key: "mediterraneen",
      title: "Méditerranéen",
      description: "Ail, origan, citron, huile d'olive.",
    },
  ],
  refusal: [],
};

describe("generation/02-choisir", () => {
  it("accepts only a code of the options of each slot (AC 1)", () => {
    const schema = recipeChoiceSchemaFor(inputs);
    expect(schema).not.toBeNull();

    const good = {
      foods: { legumineuse: "20532", legumes: "20009", herbes: null },
      profile: "mediterraneen",
    };
    expect(schema?.safeParse(good).success).toBe(true);

    // A code that is not an option of the slot: refused.
    expect(
      schema?.safeParse({ ...good, foods: { ...good.foods, legumes: "20532" } })
        .success,
    ).toBe(false);
    // A code of no option at all: refused.
    expect(
      schema?.safeParse({
        ...good,
        foods: { ...good.foods, legumineuse: "99999" },
      }).success,
    ).toBe(false);
    // A free food name: refused.
    expect(
      schema?.safeParse({
        ...good,
        foods: { ...good.foods, legumineuse: "pois chiches" },
      }).success,
    ).toBe(false);
    // A required slot left empty: refused.
    expect(
      schema?.safeParse({ ...good, foods: { ...good.foods, legumes: null } })
        .success,
    ).toBe(false);
    // An optional slot with no option is null, and only null.
    expect(
      schema?.safeParse({ ...good, foods: { ...good.foods, herbes: "20009" } })
        .success,
    ).toBe(false);
    // A profile that the skeleton does not accept: refused.
    expect(schema?.safeParse({ ...good, profile: "curry" }).success).toBe(false);
  });

  it("has no schema when a required slot has no option", () => {
    expect(
      recipeChoiceSchemaFor({
        ...inputs,
        slots: [{ key: "proteine", label: "Protéine", required: true, options: [] }],
      }),
    ).toBeNull();
  });

  it("has no schema when the skeleton has no profile", () => {
    expect(recipeChoiceSchemaFor({ ...inputs, profiles: [] })).toBeNull();
  });

  it("writes the codes, the names and the marks in the user text", () => {
    const { prompt, role } = prepareCall(recipeChoice, inputs);

    expect(role).toBe("fast");
    expect(prompt).toContain("20532 : Pois chiche, appertisé, égoutté (à favoriser)");
    expect(prompt).toContain("20009 : Poireau, cru (de saison)");
    expect(prompt).toContain("mediterraneen : Méditerranéen");
    expect(prompt).not.toContain("refusé");
  });

  it("gives the codes of a first refusal", () => {
    const { prompt } = prepareCall(recipeChoice, {
      ...inputs,
      refusal: ["text-names-listed-foods"],
    });

    expect(prompt).toContain("codes du refus : text-names-listed-foods");
  });

  it("writes the marks of a limit and of the guidelines", () => {
    expect(
      optionMarks(
        option("1", "x", {
          limit: { term: "charcuterie", level: "rare" },
          guideline: { kind: "limit", label: "viande rouge" },
        }),
      ),
    ).toEqual(["à limiter (rarement)", "repère belge : à limiter"]);
  });

  it("refuses an input that the contract does not name", () => {
    expect(() =>
      prepareCall(recipeChoice, {
        ...inputs,
        patientName: "Jeanne",
      } as RecipeChoiceInputs),
    ).toThrow(/patientName/);
  });
});
