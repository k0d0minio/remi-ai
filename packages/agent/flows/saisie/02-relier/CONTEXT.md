# saisie/02-relier — each item to the foods of the base, in code

The code links each item of `saisie/01-extraire` to the base of REMI (REM-234, design §5.2). No
model is called. An item with one sure match is linked. An item with several possible matches
is ambiguous and goes to `saisie/03-choisir` with its candidates. An item with no match is unknown.

The code of the step is `packages/services/src/server/saisie/link.ts`.

## Kind

`code`

## Inputs

- `extraction`: the reply of `saisie/01-extraire`, checked by its schema.
- `text`: the meal, as the patient typed it. Read to check the items only.

## Output

- `items`: each kept item with `ref` (`I1`, `I2`…), `written` (the words of the patient),
  `quantity`, `dish`, `status` (`linked`, `ambiguous` or `unknown`), `link` (the id of the food
  for a linked item, else null) and `candidates` (the foods of the base that can match, best
  first, at most ten).

## Checks

- `items-in-text`: each word of an item is in the text of the patient. An item that the model
  added is dropped.
- `candidates-from-base`: each candidate and each link is a food of the base.

## Validated by

`automatic` — the base is the lexicon of the compatibility gate and the CIQUAL foods that a
person confirmed. The step adds no food of its own.

## On failure

`skip-item` — an item that fails a check is dropped, or it is `unknown`. The other items stay.

## Rules

- The base: the lexicon of the gate (its names, its Belgian words, its brands, its dishes) and
  the food records that a person confirmed as « cuisinable ». A CIQUAL food with no confirmed
  record is not in the base: the gate cannot judge it.
- A link needs one match, exact after the code removes the case, the accents, the plural and the
  filler words. A typo is a match when the distance of edit is 0 for up to 3 letters, at most 1
  for up to 8 letters and at most 2 for a longer text, when the two start with the same letter,
  and when one food alone is that close.
- A larger distance, or two foods at the same distance, gives candidates and no link.
- A dish is linked to its row of the lexicon. That row holds the allergens that any variant of the
  dish can contain (the worst case).
- An unknown item is never safe. The gate reads it as an unknown ingredient (D-30).
- The output holds the words of the patient. The journal keeps counts only.
