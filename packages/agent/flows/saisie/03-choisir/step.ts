/**
 * The step `saisie/03-choisir`: the model picks one candidate for each
 * ambiguous item — REM-234, design §5.2. The contract is `CONTEXT.md`, and the
 * system text is `prompt.md`. This file has the shape of the reply and the
 * user text.
 *
 * Pure: no I/O and no clock. Each candidate has a short reference (`C1`) in
 * the text: the model never sees a food id of the base, and the code maps the
 * reference back (`saisie/04-verifier`).
 */

import { z } from "zod";

import { defineStep } from "../../../src/step";
import contract from "./CONTEXT.md";
import system from "./prompt.md";

export type ChoiceItem = {
  /** `I1`, as in the output of `saisie/02-relier`. */
  ref: string;
  /** The words of the patient. */
  written: string;
  /** Each candidate with its reference (`C1`) and the name of the food. */
  candidates: readonly { ref: string; label: string }[];
};

export type ChooseInputs = { items: readonly ChoiceItem[] };

const choiceSchema = z.object({
  choices: z.array(
    z.object({
      item: z.string().describe("the reference of the item, such as I1"),
      candidate: z
        .string()
        .nullable()
        .describe("the reference of the chosen candidate, or null for unknown"),
    }),
  ),
});

export type ChoiceReply = z.infer<typeof choiceSchema>;

/** A text of the patient or of the base, as one line with no angle bracket. */
const inline = (value: string) =>
  value.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const render = (inputs: ChooseInputs) =>
  inputs.items
    .map((item) =>
      [
        `Élément ${item.ref}`,
        `<element>${inline(item.written)}</element>`,
        "Liste :",
        ...item.candidates.map(
          (candidate) => `- ${candidate.ref} : ${inline(candidate.label)}`,
        ),
      ].join("\n"),
    )
    .join("\n\n");

export const choice = defineStep({
  id: "saisie/03-choisir",
  contract,
  prompt: system,
  schema: choiceSchema,
  render,
});
