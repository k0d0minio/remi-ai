/**
 * The contract of a step: the `CONTEXT.md` of its folder, read as data.
 *
 * Pure: no I/O and no clock. The text comes in as a string (the build inlines
 * the file). A contract that misses a part is a programmer's error, thus this
 * file throws. `tree.test.ts` reads each contract of the tree, so a bad
 * contract is a red test before it is a failed call.
 *
 * The parts that code reads:
 * - `## Kind` (REM-212): `code`, `model` or `person`, in backticks. A contract
 *   with no such section is a `model` step: a contract of before REM-212 stays
 *   valid with no change.
 * - `## Inputs`: one bullet for each input, `- \`name\`: …`. A call can give
 *   these inputs and no other.
 * - `## Output`: one bullet for each field of the reply, `- \`field\`: …`.
 * - `## Checks` (REM-212): one bullet for each check, `- \`id\`: …`. Each id
 *   has one function in the code of the step. The journal keeps the result of
 *   each check under its id.
 * - `## Validated by` (REM-212): `automatic`, `practitioner` or `patient`, in
 *   backticks. Default: `automatic`.
 * - `## On failure` (REM-212): the conduct of the step when a check fails,
 *   one of `failureConducts`, in backticks. Default: `stop`.
 * - `## Model`: the role in backticks, and the maximum of output tokens in
 *   backticks. Needed for a `model` step only.
 * - `## Rules`: text for the person who reads the contract. Code checks only
 *   that it is there.
 *
 * The contract says the conduct. The runner does not carry it out: a retry or
 * a skipped item is code of the service that calls (`packages/agent/AGENTS.md`).
 */

export const modelRoles = ["fast", "balanced", "deep"] as const;

/** The same three roles as the AI seam of `@remi/services`. */
export type ModelRole = (typeof modelRoles)[number];

/** Who acts in a step: a function, a model call, or a person. */
export const stepKinds = ["code", "model", "person"] as const;

export type StepKind = (typeof stepKinds)[number];

/** Who validates the output of a step. */
export const validators = ["automatic", "practitioner", "patient"] as const;

export type Validator = (typeof validators)[number];

/** What a step does when a check fails. */
export const failureConducts = [
  "stop",
  "retry-once",
  "skip-item",
  "ask-patient",
  "queue-review",
] as const;

export type FailureConduct = (typeof failureConducts)[number];

type ContractBase = {
  inputs: readonly string[];
  output: readonly string[];
  /** The ids of the checks of the step, in the order of the contract. */
  checks: readonly string[];
  validatedBy: Validator;
  onFailure: FailureConduct;
};

/** The contract of a step that calls a model. */
export type ModelContract = ContractBase & {
  kind: "model";
  role: ModelRole;
  maxTokens: number;
};

/** The contract of a step that a function or a person does: no model part. */
export type OtherContract = ContractBase & { kind: "code" | "person" };

export type Contract = ModelContract | OtherContract;

/**
 * Input names that a contract can never have: a prompt is pseudonymous
 * (`REMI.md`, fixed rule 3). Compared with no case and no separator.
 */
const IDENTIFYING_INPUTS: ReadonlySet<string> = new Set([
  "name",
  "firstname",
  "lastname",
  "fullname",
  "email",
  "emailaddress",
  "phone",
  "address",
  "birthdate",
  "dateofbirth",
  "patientid",
  "userid",
  "accountid",
]);

const plain = (name: string) => name.toLowerCase().replace(/[^a-z]/g, "");

/** The lines of each `## ` section, with the heading in lower case as the key. */
const sectionsOf = (text: string) => {
  const sections = new Map<string, string[]>();
  let lines: string[] | null = null;
  for (const line of text.split("\n")) {
    const heading = /^##\s+(.+?)\s*$/.exec(line)?.[1];
    if (heading !== undefined) {
      lines = [];
      sections.set(heading.toLowerCase(), lines);
    } else if (lines !== null) {
      lines.push(line);
    }
  }
  return sections;
};

/** The names of the bullets `- \`name\`` of a section. */
const namesIn = (lines: readonly string[]) =>
  lines.flatMap((line) => {
    const name = /^- `([^`]+)`/.exec(line)?.[1];
    return name === undefined ? [] : [name];
  });

const CHECK_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The first word in backticks of a section, or null. */
const wordIn = (lines: readonly string[] | undefined) =>
  /`([^`]+)`/.exec((lines ?? []).join("\n"))?.[1] ?? null;

/** `step` is the id of the step. Each error message starts with it. */
export const parseContract = (text: string, step: string): Contract => {
  const sections = sectionsOf(text);
  const fail = (problem: string): never => {
    throw new Error(`${step}: the contract ${problem}`);
  };

  const kindWord = sections.has("kind") ? wordIn(sections.get("kind")) : "model";
  const kind = stepKinds.find((candidate) => candidate === kindWord);
  if (kind === undefined) {
    return fail(
      `has a kind that is not one of ${stepKinds.join(", ")} (section Kind)`,
    );
  }
  const validatorWord = sections.has("validated by")
    ? wordIn(sections.get("validated by"))
    : "automatic";
  const validatedBy = validators.find((candidate) => candidate === validatorWord);
  if (validatedBy === undefined) {
    return fail(
      `has a validator that is not one of ${validators.join(", ")} (section Validated by)`,
    );
  }
  const conductWord = sections.has("on failure")
    ? wordIn(sections.get("on failure"))
    : "stop";
  const onFailure = failureConducts.find((candidate) => candidate === conductWord);
  if (onFailure === undefined) {
    return fail(
      `has a conduct on failure that is not one of ${failureConducts.join(", ")} (section On failure)`,
    );
  }

  const checks = namesIn(sections.get("checks") ?? []);
  const badCheck = checks.find((id) => !CHECK_ID.test(id));
  if (badCheck !== undefined) {
    fail(`has a check id that is not in kebab-case (${badCheck})`);
  }
  if (new Set(checks).size !== checks.length) {
    fail("names a check two times (section Checks)");
  }

  const inputs = namesIn(sections.get("inputs") ?? []);
  if (inputs.length === 0) {
    fail("names no input (section Inputs)");
  }
  const identifying = inputs.filter((name) =>
    IDENTIFYING_INPUTS.has(plain(name)),
  );
  if (identifying.length > 0) {
    fail(
      `names an input that identifies a person (${identifying.join(", ")}). A prompt is pseudonymous`,
    );
  }

  const output = namesIn(sections.get("output") ?? []);
  if (output.length === 0) {
    fail("names no output shape (section Output)");
  }

  const rules = (sections.get("rules") ?? []).filter(
    (line) => line.trim() !== "",
  );

  const model = (sections.get("model") ?? []).join("\n");
  const role = modelRoles.find((candidate) =>
    model.includes(`\`${candidate}\``),
  );
  const maxTokens = Number(/`(\d+)`/.exec(model)?.[1] ?? "0");
  if (kind === "model") {
    if (role === undefined) {
      return fail("names no model role (section Model)");
    }
    if (maxTokens <= 0) {
      fail("names no maximum of output tokens (section Model)");
    }
  }
  if (rules.length === 0) {
    fail("has no rule (section Rules)");
  }

  const base = { inputs, output, checks, validatedBy, onFailure };
  if (kind === "model" && role !== undefined) {
    return { ...base, kind, role, maxTokens };
  }
  return { ...base, kind: kind === "person" ? "person" : "code" };
};
