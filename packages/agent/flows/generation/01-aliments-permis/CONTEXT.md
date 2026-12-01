# generation/01-aliments-permis — the foods that REMI can use for a patient on a day

For one patient and one day: the confirmed foods « cuisinables », less each food that the
compatibility gate does not let through for this patient (REM-196). Each food that stays carries
its marks: to favour, to limit, in season, and the Belgian food guidelines where the protocol says
nothing. The choice of a food in this list is a later step (REM-198).
The code of the step is `packages/services/src/server/remi/foods/`.

## Kind

`code`

## Inputs

A call gives these inputs and no other. The protocol and the safety data come from the one reader
of the protocol (`protocole/01-resoudre`), never from a read of this step.

- `protocol`: the resolved protocol of the patient for the day (`ResolvedProtocol`).
- `safety`: level 1 and the diet of the resolved protocol, in the form that the compatibility gate
  reads: the declaration of the patient, and the total evictions of the validated version and of
  the working copy (the stricter set).
- `foods`: the confirmed foods « cuisinables » (`food_records`), with what the gate reads of each
  one and its CIQUAL group.
- `date`: the day, `YYYY-MM-DD` at the practice.

## Output

- `date`: the day of the list.
- `status`: `listed`, or `no-list` when the gate cannot decide for any food of this patient: an
  exclusion that it cannot read (an intolerance with no food table, D-33, or the diet « Autre »),
  or a patient with no answer on allergies or on intolerances.
- `blockers`: for `no-list`, each reason, as the gate gives it. Empty for `listed`.
- `allowed`: each food that the patient can eat on the day, with its marks.
- `removed`: each food that the step removed, with the reasons of the gate. A total eviction past
  its end date that the practitioner did not end is marked `pastEnd`.

## Checks

- `gate-agrees`: each food of `allowed` is `compatible` for the gate, for this patient and day.
- `confirmed-only`: each food of `allowed` has a confirmed record and is « cuisinable ».
- `marks-from-protocol`: each mark « à favoriser » and « à limiter » names a term of the resolved
  protocol.
- `guidelines-where-silent`: a mark of the Belgian guidelines is only on a food that the protocol
  does not mark.

## Validated by

`automatic`

## On failure

`stop` — a list that fails a check is not given. The caller shows the failure, never a list.

## Rules

- The gate decides alone (D-16, D-30). A food that is `incompatible` or `uncertain` is removed. The
  list can never hold a food that the gate refuses.
- A total eviction applies from its start date. A total eviction past its end date still applies
  until the practitioner ends it, as in the gate (REM-196, Q1).
- An unknown term of the protocol marks nothing. It is never read as safe.
- A limit wins over a favour on the same food. The resolved protocol already removed such a favour.
- The Belgian guidelines are a soft preference: they mark, and they remove nothing.
- The season comes from a fixed calendar of Belgian fruits and vegetables (REM-196, Q2). It marks,
  and it removes nothing.
- The output holds the « Autre » text of an allergy in a reason of the gate. A journal row keeps
  the counts only, never the list.
