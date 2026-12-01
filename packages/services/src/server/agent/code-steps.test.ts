import { describe, expect, it } from "vitest";
import * as agent from "@remi/agent";

import { codeStepChecks } from "./code-steps";

/**
 * The design says: « Un test vérifie que chaque contrat a son implémentation et
 * que chaque implémentation a son contrat » (REM-212). The contracts are in
 * `@remi/agent`, and the functions of the steps of kind `code` are here.
 */
type AnyCodeStep = {
  id: string;
  contract: { kind: string; checks: readonly string[] };
};

const isStep = (value: unknown): value is AnyCodeStep =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  "contract" in value &&
  "schema" in value;

const codeSteps = (Object.values(agent) as unknown[])
  .filter(isStep)
  .filter((step) => step.contract.kind === "code");

describe("the code of the steps of kind code", () => {
  it("has the steps of the protocol, the checks of the meal and the saisie", () => {
    expect(codeSteps.map((step) => step.id).sort()).toEqual([
      "generation/01-aliments-permis",
      "generation/03-controle-choix",
      "generation/05-controle",
      "meal/02-control",
      "protocole/01-resoudre",
      "protocole/02-contradictions",
      "saisie/02-relier",
      "saisie/04-verifier",
    ]);
  });

  it.each(codeSteps.map((step) => [step.id, step] as const))(
    "the contract %s has its function, with the same checks",
    (id, step) => {
      expect(Object.keys(codeStepChecks), id).toContain(id);
      expect([...(codeStepChecks[id] ?? [])].sort()).toEqual(
        [...step.contract.checks].sort(),
      );
    },
  );

  it("has no function without a contract", () => {
    const ids = codeSteps.map((step) => step.id).sort();

    expect(Object.keys(codeStepChecks).sort()).toEqual(ids);
  });
});
