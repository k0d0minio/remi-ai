import type { LinkedItem } from "@remi/agent";
import { describe, expect, it } from "vitest";

import type { UnknownTermEntry } from "../../db/services/unknown-food-terms";
import { choiceInputs, unknownTermKey, verifyChoices } from "./verify";

const endive = { id: "lex:endive", name: "endive" };
const chou = { id: "lex:chou", name: "chou" };
const salade = { id: "lex:salade", name: "salade" };

const linked: LinkedItem[] = [
  {
    ref: "I1",
    written: "salade",
    quantity: null,
    dish: false,
    status: "linked",
    link: salade.id,
    candidates: [salade],
  },
  {
    ref: "I2",
    written: "chiconss",
    quantity: "2",
    dish: false,
    status: "ambiguous",
    link: null,
    candidates: [endive, chou],
  },
  {
    ref: "I3",
    written: "Zwanzeke",
    quantity: null,
    dish: false,
    status: "unknown",
    link: null,
    candidates: [],
  },
];

const queue = () => {
  const seen: UnknownTermEntry[][] = [];
  return {
    seen,
    add: async (terms: readonly UnknownTermEntry[]) => {
      seen.push([...terms]);
    },
  };
};

describe("choiceInputs", () => {
  it("asks only for the ambiguous items, with each candidate by reference", () => {
    expect(choiceInputs(linked)).toEqual({
      items: [
        {
          ref: "I2",
          written: "chiconss",
          candidates: [
            { ref: "C1", label: "endive" },
            { ref: "C2", label: "chou" },
          ],
        },
      ],
    });
  });
});

describe("verifyChoices", () => {
  it("maps a reference of the list back to its food", async () => {
    const list = queue();
    const result = await verifyChoices(
      linked,
      { choices: [{ item: "I2", candidate: "C1" }] },
      list.add,
    );

    expect(result.output.items.map((item) => item.food?.id ?? null)).toEqual([
      "lex:salade",
      "lex:endive",
      null,
    ]);
    expect(result.output.items[1]?.alternatives).toEqual([chou]);
    expect(result.checks.map((check) => check.result)).toEqual([
      "pass",
      "pass",
      "pass",
    ]);
  });

  it("leaves an item unknown when the model names a food outside its list", async () => {
    const result = await verifyChoices(
      linked,
      { choices: [{ item: "I2", candidate: "C9" }] },
      queue().add,
    );

    expect(result.output.items[1]?.food).toBeNull();
    expect(result.checks[0]).toEqual({
      id: "choice-in-candidates",
      result: "fail",
      reason: "outside:1",
    });
  });

  it("leaves an item unknown when the model gives no choice for it", async () => {
    const result = await verifyChoices(linked, null, queue().add);

    expect(result.output.items[1]?.food).toBeNull();
    expect(result.checks[1]).toEqual({
      id: "each-item-decided",
      result: "fail",
      reason: "no_reply",
    });
  });

  it("keeps « inconnu » of the model as unknown, with the candidates as alternatives", async () => {
    const result = await verifyChoices(
      linked,
      { choices: [{ item: "I2", candidate: null }] },
      queue().add,
    );

    expect(result.output.items[1]?.food).toBeNull();
    expect(result.output.items[1]?.alternatives).toEqual([endive, chou]);
  });

  it("refuses a choice for an item that was not asked", async () => {
    const result = await verifyChoices(
      linked,
      {
        choices: [
          { item: "I2", candidate: "C1" },
          { item: "I1", candidate: "C2" },
        ],
      },
      queue().add,
    );

    expect(result.output.items[0]?.food?.id).toBe("lex:salade");
    expect(result.checks[0]?.result).toBe("fail");
  });

  it("adds each unknown word to the list of the operator, by its key", async () => {
    const list = queue();
    await verifyChoices(linked, null, list.add);

    expect(list.seen).toEqual([
      [
        { term: "chiconss", example: "chiconss" },
        { term: "zwanzeke", example: "Zwanzeke" },
      ],
    ]);
  });

  it("fails unknowns-queued when the list cannot be written, and goes on", async () => {
    const result = await verifyChoices(linked, null, async () => {
      throw new Error("down");
    });

    expect(result.output.items).toHaveLength(3);
    expect(result.checks[2]).toEqual({
      id: "unknowns-queued",
      result: "fail",
      reason: "queue_error",
    });
  });
});

describe("unknownTermKey", () => {
  it("has no case, no accent, no plural and no filler word", () => {
    expect(unknownTermKey("Des Boulets à la Liégeoise")).toBe(
      "boulet liegeoise",
    );
  });
});
