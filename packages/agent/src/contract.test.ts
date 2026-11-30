import { describe, expect, it } from "vitest";

import { parseContract } from "./contract";

const CONTRACT = [
  "# flow/01-step",
  "",
  "## Inputs",
  "",
  "- `meal`: the meal.",
  "- `diet`: the diet,",
  "  on two lines with `a word in backticks`.",
  "",
  "## Output",
  "",
  "- `title`: the title.",
  "- `steps`: the steps.",
  "",
  "## Model",
  "",
  "- Role: `balanced`.",
  "- Maximum of output tokens: `2048`.",
  "",
  "## Rules",
  "",
  "- One rule.",
  "",
  "### A sub-section is not a section",
  "",
  "- `notAnInput`: this bullet is in Rules.",
].join("\n");

/** The contract with the lines of one section removed, heading included. */
const without = (heading: string) => {
  const lines = CONTRACT.split("\n");
  const start = lines.indexOf(`## ${heading}`);
  const next = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  return [
    ...lines.slice(0, start),
    ...(next === -1 ? [] : lines.slice(next)),
  ].join("\n");
};

describe("parseContract", () => {
  it("reads the inputs, the output, the role and the token maximum", () => {
    expect(parseContract(CONTRACT, "flow/01-step")).toEqual({
      kind: "model",
      inputs: ["meal", "diet"],
      output: ["title", "steps"],
      checks: [],
      validatedBy: "automatic",
      onFailure: "stop",
      role: "balanced",
      maxTokens: 2048,
    });
  });

  it("reads a contract with no section Kind as a model step (REM-212)", () => {
    expect(parseContract(CONTRACT, "flow/01-step").kind).toBe("model");
  });

  it("refuses a contract that names no input", () => {
    expect(() => parseContract(without("Inputs"), "flow/01-step")).toThrow(
      "flow/01-step: the contract names no input",
    );
  });

  it("refuses a contract that names no output shape", () => {
    expect(() => parseContract(without("Output"), "flow/01-step")).toThrow(
      "names no output shape",
    );
  });

  it("refuses an output section with text and no field", () => {
    const text = CONTRACT.replace(
      "- `title`: the title.\n- `steps`: the steps.",
      "A JSON object.",
    );

    expect(() => parseContract(text, "flow/01-step")).toThrow(
      "names no output shape",
    );
  });

  it("refuses a contract with no model role", () => {
    expect(() => parseContract(without("Model"), "flow/01-step")).toThrow(
      "names no model role",
    );
  });

  it("refuses a role that is not one of the three", () => {
    const text = CONTRACT.replace("`balanced`", "`cheap`");

    expect(() => parseContract(text, "flow/01-step")).toThrow(
      "names no model role",
    );
  });

  it("refuses a contract with no token maximum", () => {
    const text = CONTRACT.replace("- Maximum of output tokens: `2048`.", "");

    expect(() => parseContract(text, "flow/01-step")).toThrow(
      "names no maximum of output tokens",
    );
  });

  it("refuses a contract with no rule", () => {
    expect(() => parseContract(without("Rules"), "flow/01-step")).toThrow(
      "has no rule",
    );
  });

  it.each(["name", "firstName", "e-mail", "email", "birth_date", "patientId"])(
    "refuses the input %s: a prompt is pseudonymous",
    (input) => {
      const text = CONTRACT.replace("- `diet`: the diet,", `- \`${input}\`: x,`);

      expect(() => parseContract(text, "flow/01-step")).toThrow(
        "identifies a person",
      );
    },
  );
});

/** A contract of the extended form (REM-212). */
const EXTENDED = [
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
  "- `ids-in-candidates`: each id is in the list of its slot.",
  "- `required-slots`: each mandatory slot has a choice.",
  "",
  "## Validated by",
  "",
  "`practitioner` — a person reads the verdict.",
  "",
  "## On failure",
  "",
  "`retry-once` with the name of the check. Then `stop`.",
  "",
  "## Rules",
  "",
  "- One rule.",
].join("\n");

describe("parseContract, the extended contract (REM-212)", () => {
  it("reads the kind, the checks, the validator and the conduct on failure", () => {
    expect(parseContract(EXTENDED, "flow/02-check")).toEqual({
      kind: "code",
      inputs: ["answer"],
      output: ["status"],
      checks: ["ids-in-candidates", "required-slots"],
      validatedBy: "practitioner",
      onFailure: "retry-once",
    });
  });

  it("needs no section Model for a step that is not a model step", () => {
    expect(() => parseContract(EXTENDED, "flow/02-check")).not.toThrow();
  });

  it("needs the section Model for a model step that says its kind", () => {
    const text = EXTENDED.replace("`code`", "`model`");

    expect(() => parseContract(text, "flow/02-check")).toThrow(
      "names no model role",
    );
  });

  it("reads a person step", () => {
    const text = EXTENDED.replace("`code`", "`person`");

    expect(parseContract(text, "flow/02-check").kind).toBe("person");
  });

  it.each([
    ["Kind", "`code`", "`robot`", "has a kind"],
    ["Validated by", "`practitioner`", "`nobody`", "has a validator"],
    ["On failure", "`retry-once`", "`panic`", "has a conduct on failure"],
  ])("refuses a value that is not in the list (%s)", (_, from, to, message) => {
    expect(() =>
      parseContract(EXTENDED.replace(from, to), "flow/02-check"),
    ).toThrow(message);
  });

  it("refuses a check id that is not in kebab-case", () => {
    const text = EXTENDED.replace("`required-slots`", "`Required_slots`");

    expect(() => parseContract(text, "flow/02-check")).toThrow(
      "not in kebab-case",
    );
  });

  it("refuses a check named two times", () => {
    const text = EXTENDED.replace("`required-slots`", "`ids-in-candidates`");

    expect(() => parseContract(text, "flow/02-check")).toThrow(
      "names a check two times",
    );
  });
});
