/**
 * The two code steps of the flow `protocole`, run through the runner — REM-212.
 *
 * A flow that needs the protocol calls `runProtocolStages` first: it resolves
 * the protocol (`protocole/01-resoudre`) and lists its contradictions
 * (`protocole/02-contradictions`). Both write their row in the journal of the
 * run, with the result of each check. The journal keeps the resolved protocol
 * with each text of the patient replaced, so the diagnostic view shows what
 * REMI received and no row holds a text of the patient.
 */

import {
  contradictionsStep,
  redactContradictions,
  redactResolvedProtocol,
  resolveProtocolStep,
  type Contradiction,
  type ResolvedProtocol,
} from "@remi/agent";

import type { startFlow } from "../../agent/runner";
import {
  CONTRADICTION_CHECKS,
  contradictionChecks,
  findContradictions,
} from "./contradictions";
import {
  PROTOCOL_CHECKS,
  noPreferences,
  noSafetyExtras,
  protocolChecks,
  resolveProtocol,
  type ResolveProtocolInput,
} from "./resolve";

export type ProtocolStages = {
  resolved: ResolvedProtocol;
  contradictions: Contradiction[];
};

/** The flow that the stages run in. It must use the flow `protocole`. */
type Flow = ReturnType<typeof startFlow>;

/**
 * The check ids of each code step of the flow `protocole`, as the code reports
 * them. A test compares them with the checks of the contracts.
 */
export const PROTOCOL_STAGE_CHECKS = {
  "protocole/01-resoudre": PROTOCOL_CHECKS,
  "protocole/02-contradictions": CONTRADICTION_CHECKS,
} as const;

export const runProtocolStages = async (
  flow: Flow,
  input: ResolveProtocolInput,
): Promise<ProtocolStages> => {
  const resolved = await flow.runCode(
    resolveProtocolStep,
    {
      version: input.validated,
      safety: input.safety,
      dietNote: input.dietNote,
      safetyExtras: input.safetyExtras ?? noSafetyExtras,
      preferences: input.preferences ?? noPreferences,
      date: input.date,
    },
    () => {
      const output = resolveProtocol(input);
      return {
        output,
        checks: protocolChecks(input, output),
        // The text of the patient is replaced: the journal keeps no such text.
        kept: redactResolvedProtocol(output),
      };
    },
  );
  const { contradictions } = await flow.runCode(
    contradictionsStep,
    { protocol: resolved },
    () => {
      const found = findContradictions(resolved);
      return {
        output: { contradictions: found },
        checks: contradictionChecks(found),
        kept: { contradictions: redactContradictions(found) },
      };
    },
  );
  return { resolved, contradictions };
};
