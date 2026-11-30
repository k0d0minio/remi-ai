import { describe, expect, it } from "vitest";

import {
  contradictionIds,
  contradictionsStep,
  redactContradictions,
  type Contradiction,
} from "./step";

describe("contradictionsStep", () => {
  it("has one check for each of the eight contradictions of the design", () => {
    expect(contradictionIds).toHaveLength(8);
    expect([...contradictionsStep.contract.checks].sort()).toEqual(
      [...contradictionIds].sort(),
    );
  });

  it("is a step of the kind code, validated by the practitioner", () => {
    expect(contradictionsStep.contract).toMatchObject({
      kind: "code",
      validatedBy: "practitioner",
    });
  });
});

describe("redactContradictions", () => {
  it("replaces the subject that is a text of the patient", () => {
    const list: Contradiction[] = [
      {
        id: "preference-vs-allergy",
        severity: "flagged",
        blocks: [],
        subjects: [{ label: "PATIENT-SECRET arachide", freeText: true }],
      },
      {
        id: "favour-and-eviction",
        severity: "blocking",
        blocks: ["activation"],
        subjects: [{ label: "fromage", freeText: false }],
      },
    ];

    const redacted = redactContradictions(list);

    expect(JSON.stringify(redacted)).not.toContain("PATIENT-SECRET");
    expect(redacted[1]?.subjects[0]?.label).toBe("fromage");
  });
});
