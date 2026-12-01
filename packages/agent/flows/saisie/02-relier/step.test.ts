import { describe, expect, it } from "vitest";

import { linking, linkingSchema } from "./step";

describe("the step saisie/02-relier", () => {
  it("is a code step with two checks, that skips the failing item", () => {
    expect(linking.contract).toMatchObject({
      kind: "code",
      checks: ["items-in-text", "candidates-from-base"],
      validatedBy: "automatic",
      onFailure: "skip-item",
    });
  });

  it("refuses an item with a status that the page does not know", () => {
    expect(
      linkingSchema.safeParse({
        items: [
          {
            ref: "I1",
            written: "pomme",
            quantity: null,
            dish: false,
            status: "safe",
            link: null,
            candidates: [],
          },
        ],
      }).success,
    ).toBe(false);
  });
});
