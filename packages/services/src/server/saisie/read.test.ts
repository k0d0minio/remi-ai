import { describe, expect, it, vi } from "vitest";

import type { ProviderReply, ProviderRequest } from "../../ai/index";
import { lexiconFoods } from "../../ai/compatibility";
import type { UnknownTermEntry } from "../../db/services/unknown-food-terms";
import type { FoodBase } from "./link";

/**
 * The reading of a meal with a fake provider: no network, no key and no
 * database (REM-234). The registry of the seam is module state, thus each test
 * loads a fresh copy of the seam and of the service that calls it.
 */
const load = async () => {
  vi.resetModules();
  const seam = await import("../../ai/index");
  const { readMealText } = await import("./read");
  return { seam, readMealText };
};

const base: FoodBase = { lexicon: lexiconFoods(), records: [] };

/**
 * A provider that answers each step from its own reply: the extraction first,
 * then the choice. It keeps each request it got.
 */
const scripted = (replies: readonly unknown[], seen: ProviderRequest[]) => {
  let call = 0;
  return {
    name: "fake",
    generateText: async (request: ProviderRequest): Promise<ProviderReply> => {
      seen.push(request);
      const next = replies[call];
      call += 1;
      return { text: JSON.stringify(next) };
    },
  };
};

const queue = () => {
  const words: UnknownTermEntry[] = [];
  return {
    words,
    add: async (terms: readonly UnknownTermEntry[]) => {
      words.push(...terms);
    },
  };
};

describe("readMealText", () => {
  it("reads a typo, a brand, a dish and an unknown word, and asks the model only for the ambiguous one", async () => {
    const { seam, readMealText } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(
      scripted(
        [
          {
            understood: true,
            items: [
              { name: "croque monsieur", quantity: "2", dish: true },
              { name: "tomatte", quantity: null, dish: false },
              { name: "Nutella", quantity: null, dish: false },
              { name: "spageti", quantity: null, dish: false },
              { name: "zwanzeke", quantity: null, dish: false },
            ],
          },
          { choices: [{ item: "I4", candidate: null }] },
        ],
        seen,
      ),
    );
    const list = queue();

    const result = await readMealText({
      text: "2 croque monsieur, tomatte, Nutella, spageti et zwanzeke",
      base,
      queue: list.add,
    });

    expect(result.status).toBe("understood");
    const items = result.status === "understood" ? result.items : [];
    expect(items.map((item) => item.food?.name ?? null)).toEqual([
      "croque monsieur",
      "tomate",
      "pâte à tartiner",
      null,
      null,
    ]);
    expect(items[0]?.quantity).toBe("2");
    // Two calls: the extraction, and the choice for the one ambiguous item.
    expect(seen).toHaveLength(2);
    expect(seen[1]?.prompt).toContain("Élément I4");
    expect(seen[1]?.prompt).not.toContain("Élément I1");
    expect(list.words.map((word) => word.term)).toEqual(["spageti", "zwanzeke"]);
  });

  it("sends text only to the model: a prompt and a system text, no image", async () => {
    const { seam, readMealText } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(
      scripted([{ understood: true, items: [{ name: "pain", quantity: null, dish: false }] }], seen),
    );

    await readMealText({ text: "pain", base, queue: queue().add });

    expect(seen).toHaveLength(1);
    expect(typeof seen[0]?.prompt).toBe("string");
    expect(seen[0]?.prompt).toBe("<repas>\npain\n</repas>");
    expect(Object.keys(seen[0] ?? {}).sort()).toEqual(
      expect.arrayContaining(["maxTokens", "model", "prompt", "system"]),
    );
    for (const key of ["image", "images", "attachments", "files"]) {
      expect(Object.keys(seen[0] ?? {})).not.toContain(key);
    }
  });

  it("drops a food that the model added to the text", async () => {
    const { seam, readMealText } = await load();
    seam.registerTextProvider(
      scripted(
        [
          {
            understood: true,
            items: [
              { name: "pain", quantity: null, dish: false },
              { name: "jambon", quantity: null, dish: false },
            ],
          },
        ],
        [],
      ),
    );

    const result = await readMealText({ text: "du pain", base, queue: queue().add });

    expect(
      result.status === "understood" && result.items.map((item) => item.written),
    ).toEqual(["pain"]);
  });

  it("answers unclear when the text describes no food", async () => {
    const { seam, readMealText } = await load();
    seam.registerTextProvider(scripted([{ understood: false, items: [] }], []));

    expect(
      await readMealText({ text: "bonjour", base, queue: queue().add }),
    ).toEqual({ status: "unclear" });
  });

  it("answers unavailable when no adapter is registered", async () => {
    const { readMealText } = await load();

    expect(
      await readMealText({ text: "pain", base, queue: queue().add }),
    ).toEqual({ status: "unavailable" });
  });

  it("keeps an ambiguous item unknown when the choice call fails", async () => {
    const { seam, readMealText } = await load();
    seam.registerTextProvider(
      scripted(
        [
          {
            understood: true,
            items: [{ name: "spageti", quantity: null, dish: false }],
          },
          "not json of the schema",
        ],
        [],
      ),
    );

    const result = await readMealText({ text: "spageti", base, queue: queue().add });

    expect(result.status === "understood" && result.items[0]?.food).toBeNull();
  });
});
