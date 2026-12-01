import { describe, expect, it } from "vitest";
import { z } from "zod";

import { IDENTITY_VOICE } from "./identity";
import { defineCodeStep, defineStep, prepareCall, refuseUnnamedInputs } from "./step";

const CONTRACT = [
  "## Inputs",
  "",
  "- `food`: one food.",
  "- `season`: the season. Optional.",
  "",
  "## Output",
  "",
  "- `title`: the title.",
  "",
  "## Model",
  "",
  "- Role: `fast`.",
  "- Maximum of output tokens: `256`.",
  "",
  "## Rules",
  "",
  "- One rule.",
].join("\n");

type Inputs = { food: string; season?: string };

const source = {
  id: "test/01-title",
  contract: CONTRACT,
  prompt: "Tu écris un titre.\n",
  schema: z.object({ title: z.string() }),
  render: (inputs: Inputs) => `Aliment : ${inputs.food}`,
};

describe("defineStep", () => {
  it("reads the contract and trims the prompt", () => {
    const step = defineStep(source);

    expect(step.id).toBe("test/01-title");
    expect(step.system).toBe("Tu écris un titre.");
    expect(step.contract).toEqual({
      kind: "model",
      inputs: ["food", "season"],
      output: ["title"],
      checks: [],
      validatedBy: "automatic",
      onFailure: "stop",
      role: "fast",
      maxTokens: 256,
    });
  });

  it("refuses a step whose contract names no output shape", () => {
    const contract = CONTRACT.replace("- `title`: the title.", "");

    expect(() => defineStep({ ...source, contract })).toThrow(
      "test/01-title: the contract names no output shape",
    );
  });

  it("refuses an id that is not the path of a step folder", () => {
    expect(() => defineStep({ ...source, id: "title" })).toThrow(
      "<flow>/NN-<step>",
    );
  });

  it("refuses an empty prompt", () => {
    expect(() => defineStep({ ...source, prompt: " \n" })).toThrow(
      "the prompt is empty",
    );
  });
});

describe("prepareCall", () => {
  it("gives the call of the step: the Voice, the prompt, then the user text", () => {
    expect(prepareCall(defineStep(source), { food: "courgette" })).toEqual({
      step: "test/01-title",
      role: "fast",
      maxTokens: 256,
      system: `${IDENTITY_VOICE} Tu écris un titre.`,
      prompt: "Aliment : courgette",
    });
  });

  it("accepts each input that the contract names", () => {
    const inputs: Inputs = { food: "courgette", season: "été" };

    expect(() => prepareCall(defineStep(source), inputs)).not.toThrow();
  });

  it("refuses an input that the contract does not name", () => {
    // A wider object than the type: the check is at run time too.
    const inputs = { food: "courgette", patientName: "A" } as Inputs;

    expect(() => prepareCall(defineStep(source), inputs)).toThrow(
      "test/01-title: the contract does not name the input patientName",
    );
  });

  it("never writes the value of a refused input in the message", () => {
    const inputs = { food: "courgette", note: "VALUE-SECRET" } as Inputs;

    let message = "";
    try {
      prepareCall(defineStep(source), inputs);
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }

    expect(message).toContain("the input note");
    expect(message).not.toContain("VALUE-SECRET");
  });
});

const CODE_CONTRACT = [
  "## Kind",
  "",
  "`code`",
  "",
  "## Inputs",
  "",
  "- `answer`: the reply to check.",
  "",
  "## Output",
  "",
  "- `status`: the verdict.",
  "",
  "## Checks",
  "",
  "- `answer-is-short`: the answer is short.",
  "",
  "## Rules",
  "",
  "- One rule.",
].join("\n");

describe("defineCodeStep (REM-212)", () => {
  const code = {
    id: "test/02-check",
    contract: CODE_CONTRACT,
    schema: z.object({ status: z.string() }),
  };

  it("reads the contract of a step that no model calls", () => {
    const step = defineCodeStep(code);

    expect(step.id).toBe("test/02-check");
    expect(step.contract.kind).toBe("code");
    expect(step.contract.checks).toEqual(["answer-is-short"]);
  });

  it("refuses a contract of the kind model: it needs a prompt", () => {
    const contract = CODE_CONTRACT.replace("`code`", "`model`").replace(
      "## Rules",
      "## Model\n\n- Role: `fast`.\n- Maximum of output tokens: `256`.\n\n## Rules",
    );

    expect(() => defineCodeStep({ ...code, contract })).toThrow(
      "needs a prompt",
    );
  });

  it("refuses a step with a prompt whose contract is of the kind code", () => {
    expect(() =>
      defineStep({
        id: "test/02-check",
        contract: CODE_CONTRACT,
        prompt: "Tu écris.",
        schema: z.object({ status: z.string() }),
        render: () => "",
      }),
    ).toThrow("has the kind model");
  });

  it("refuses an id that is not the path of a step folder", () => {
    expect(() => defineCodeStep({ ...code, id: "check" })).toThrow(
      "<flow>/NN-<step>",
    );
  });

  it("refuses an input that its contract does not name", () => {
    const step = defineCodeStep(code);

    expect(() => refuseUnnamedInputs(step, { answer: "x" })).not.toThrow();
    expect(() => refuseUnnamedInputs(step, { answer: "x", note: "Y" })).toThrow(
      "test/02-check: the contract does not name the input note",
    );
  });
});
