import { describe, expect, it } from "vitest";

import { prepareCall } from "../../../src/step";
import {
  recipeWriting,
  recipeWritingSchemaFor,
  writingStepKey,
  type RecipeWritingInputs,
} from "./step";

const inputs: RecipeWritingInputs = {
  dish: { title: "Poêlée de légumes, légumineuse et céréale", meal: "déjeuner" },
  profile: "Méditerranéen",
  ingredients: ["Pois chiche, appertisé, égoutté", "Poireau, cru", "Huile d'olive vierge extra"],
  steps: [
    { text: "Couper poireau en rondelles.", technique: "Couper grossièrement" },
    {
      text: "Faire revenir poireau dans huile d'olive vierge extra, puis ajouter pois chiche.",
      technique: "Faire revenir à la poêle",
    },
  ],
  level: 1,
  refusal: [],
};

describe("generation/04-rediger", () => {
  it("asks for exactly one text for each assembled step", () => {
    const schema = recipeWritingSchemaFor(inputs);
    const good = {
      title: "Poêlée de poireaux aux pois chiches",
      steps: { e1: "Coupe le poireau en rondelles.", e2: "Fais revenir le poireau." },
    };

    expect(schema.safeParse(good).success).toBe(true);
    expect(
      schema.safeParse({ ...good, steps: { e1: "Coupe le poireau." } }).success,
    ).toBe(false);
    expect(writingStepKey(0)).toBe("e1");
  });

  it("asks for « tu » and gives the level (AC 6)", () => {
    const { prompt, system, role } = prepareCall(recipeWriting, inputs);

    expect(role).toBe("fast");
    expect(system).toContain("Tutoie la personne");
    expect(system).toContain("« Fais revenir », « Ajoute »");
    expect(system).toContain("niveau 1 : la personne débute");
    expect(prompt).toContain("Niveau en cuisine : 1 — je débute");
    expect(prompt).toContain("Étapes à réécrire, en tutoyant la personne");
    expect(
      prepareCall(recipeWriting, { ...inputs, level: 3 }).prompt,
    ).toContain("Niveau en cuisine : 3 — je cuisine avec plaisir");
  });

  it("gives the ingredient names as the only foods to name", () => {
    const { prompt } = prepareCall(recipeWriting, inputs);

    expect(prompt).toContain(
      "Ingrédients (les seuls aliments que tu peux nommer)\n- Pois chiche, appertisé, égoutté",
    );
    expect(prompt).toContain("- e2 (Faire revenir à la poêle) : Faire revenir poireau");
  });

  it("gives the codes of a first refusal", () => {
    expect(
      prepareCall(recipeWriting, { ...inputs, refusal: ["text-numbers-match"] })
        .prompt,
    ).toContain("codes du refus : text-numbers-match");
  });
});
