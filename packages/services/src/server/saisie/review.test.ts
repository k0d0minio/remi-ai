import type { UnderstoodItem } from "@remi/agent";
import { describe, expect, it } from "vitest";

import { reviewAnswer } from "./review";

const endive = { id: "lex:endive", name: "endive" };
const chou = { id: "lex:chou", name: "chou" };
const croque = { id: "lex:croque monsieur", name: "croque monsieur" };

const understood: UnderstoodItem[] = [
  {
    ref: "I1",
    written: "croque",
    quantity: "2",
    dish: true,
    food: croque,
    alternatives: [],
  },
  {
    ref: "I2",
    written: "chicons",
    quantity: null,
    dish: false,
    food: endive,
    alternatives: [chou],
  },
  {
    ref: "I3",
    written: "zwanzeke",
    quantity: null,
    dish: false,
    food: null,
    alternatives: [],
  },
];

describe("reviewAnswer — saisie/05-relire", () => {
  it("keeps each item as REMI understood it when the patient changes nothing", () => {
    const result = reviewAnswer(understood, []);

    expect(result.ok && result.data.items).toEqual([
      { written: "croque", quantity: "2", dish: true, food: croque },
      { written: "chicons", quantity: null, dish: false, food: endive },
      { written: "zwanzeke", quantity: null, dish: false, food: null },
    ]);
    expect(result.ok && result.data.checks.map((check) => check.id)).toEqual([
      "choices-offered",
      "patient-confirmed",
    ]);
  });

  it("takes an alternative that the page offered, and removes an item", () => {
    const result = reviewAnswer(understood, [
      { ref: "I2", action: "food", food: "lex:chou" },
      { ref: "I3", action: "remove", food: null },
    ]);

    expect(result.ok && result.data.items.map((item) => item.food?.id)).toEqual([
      "lex:croque monsieur",
      "lex:chou",
    ]);
  });

  it("keeps an unknown item unknown: never a food that the patient names", () => {
    const result = reviewAnswer(understood, [
      { ref: "I3", action: "food", food: "lex:pomme" },
    ]);

    expect(result.ok).toBe(false);
  });

  it("refuses a food that the page did not offer for that item", () => {
    expect(
      reviewAnswer(understood, [{ ref: "I1", action: "food", food: "lex:chou" }])
        .ok,
    ).toBe(false);
  });

  it("refuses an item that REMI did not show, and two answers for one item", () => {
    expect(
      reviewAnswer(understood, [{ ref: "I9", action: "keep", food: null }]).ok,
    ).toBe(false);
    expect(
      reviewAnswer(understood, [
        { ref: "I1", action: "keep", food: null },
        { ref: "I1", action: "remove", food: null },
      ]).ok,
    ).toBe(false);
  });

  it("refuses an answer of another shape, and a meal with no item left", () => {
    expect(reviewAnswer(understood, "everything is fine").ok).toBe(false);
    expect(
      reviewAnswer(
        understood,
        understood.map((item) => ({ ref: item.ref, action: "remove", food: null })),
      ).ok,
    ).toBe(false);
  });
});
