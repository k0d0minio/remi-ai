/**
 * The step `saisie/01-extraire`: the foods of the patient's text — REM-234,
 * design §5.2. The contract is `CONTEXT.md`, and the system text is
 * `prompt.md`. This file has the shape of the reply and the user text.
 *
 * Pure: no I/O and no clock. The caller (`server/saisie/read.ts` of
 * `@remi/services`) gives the text, and links each item in code after the call.
 *
 * Text only. The one input is a string, and the user text is a string: no
 * image can reach the model through this step.
 */

import { z } from "zod";

import { defineStep } from "../../../src/step";
import contract from "./CONTEXT.md";
import system from "./prompt.md";

export type ExtractInputs = {
  /** The meal, as the patient typed it. */
  text: string;
};

/**
 * The reply. No length and no count is in the schema: a provider can refuse
 * such a constraint in a structured output. The code checks them.
 */
const extractionSchema = z.object({
  understood: z
    .boolean()
    .describe("false when the text does not describe food"),
  items: z
    .array(
      z.object({
        name: z
          .string()
          .describe("the words of the patient, with no quantity"),
        quantity: z
          .string()
          .nullable()
          .describe("the quantity as written, or null"),
        dish: z
          .boolean()
          .describe("true for a prepared dish with several foods"),
      }),
    )
    .describe("each food or dish of the text, in the order of the text"),
});

export type ExtractionReply = z.infer<typeof extractionSchema>;

export const extraction = defineStep({
  id: "saisie/01-extraire",
  contract,
  prompt: system,
  schema: extractionSchema,
  // The patient's text cannot close the block: it has no angle bracket.
  render: (inputs: ExtractInputs) =>
    `<repas>\n${inputs.text.replace(/[<>]/g, " ").trim()}\n</repas>`,
});
