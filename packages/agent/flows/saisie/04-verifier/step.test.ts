import { describe, expect, it } from "vitest";

import { verification, verificationSchema } from "./step";

describe("the step saisie/04-verifier", () => {
  it("is a code step that sends a failed item to the review list", () => {
    expect(verification.contract).toMatchObject({
      kind: "code",
      checks: ["choice-in-candidates", "each-item-decided", "unknowns-queued"],
      validatedBy: "automatic",
      onFailure: "queue-review",
    });
  });

  it("accepts an unknown item: a null food", () => {
    expect(
      verificationSchema.safeParse({
        items: [
          {
            ref: "I1",
            written: "zwanzeke",
            quantity: null,
            dish: false,
            food: null,
            alternatives: [],
          },
        ],
      }).success,
    ).toBe(true);
  });
});
