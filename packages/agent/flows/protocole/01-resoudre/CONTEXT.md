# protocole/01-resoudre — the resolved protocol

One function, for each patient and each day: the validated protocol in five levels and the
transversal items (REM-212, D-30). Every step after it reads this value, and never the database.
The code of the step is `packages/services/src/server/remi/protocol/`.

## Kind

`code`

## Inputs

A call gives these inputs and no other. They are the reads that the loader made.

- `version`: the latest validated version of the protocol (`protocol_versions`): its number, its
  date and its snapshot. Null when no version is validated.
- `safety`: the allergies, the intolerances, the coeliac flag and the diet of the patient, as the
  patient declared them. Read live (D-30), never from the version.
- `dietNote`: the note that the patient wrote behind the diet « Autre ». A text of the patient.
- `safetyExtras`: the risk profile, the choice of review and the contraindications of level 1.
  The risk profile is read live from the file (REM-239): the practitioner's two boxes, the
  « situation particulière » of the validated calorie target and the birth date. The choice of review (REM-202) and the
  contraindications are empty.
- `preferences`: the settings of the patient (cooking level, equipment, cuisines, tastes). Level 5.
- `date`: the day, `YYYY-MM-DD` at the practice.

## Output

The value `ResolvedProtocol`. The schema is `resolvedProtocolSchema` of `step.ts`.

- `schemaVersion`: the version of this shape. Raise it when the shape changes.
- `date`: the day that the value was resolved for.
- `protocolVersion`: the number and the date of the validated version that was read, or null.
- `safety`: level 1. Allergies, intolerances, coeliac line, total evictions with their period and
  their source (`validated` or `live`), risk profile, contraindications.
- `frame`: level 2. Diet, the practitioner's instruction and recommendations, the foods to limit,
  the meals that are on, the fasting option.
- `parameters`: level 3. The validated calorie target, the protein target, the macronutrient
  breakdown when it is decided, the orientation of each meal.
- `optimisation`: level 4. The main goal, the secondary goals, the foods to favour.
- `preferences`: level 5. The settings and the tastes of the patient, and the preferences that
  were ignored.
- `transversal`: the supplements and the lifestyle advice, with their precautions.
- `overridden`: each food term that a stronger term removed (a limit over a favour, an eviction
  over both).

## Checks

- `snapshot-parses`: the stored version passes the schema of the snapshot.
- `validated-only`: no value is in the output that the practitioner did not validate. A line of
  the breakdown that needs a decision of the practitioner and has none is absent.
- `no-estimate`: each target (the energy, the protein) is empty, or it is the value of a row that the
  practitioner validated. An estimate has no such row.
- `terms-resolved`: each food term of the validated version is in the output with the status
  `resolved` or `unknown`, or in `overridden`. A term that is lost fails the check. An unknown term
  is never read as safe (D-30).

## Validated by

`practitioner` — upstream: the practitioner validated the version (REM-75, REM-76). This step
adds no validation of its own.

## On failure

`stop` — a version that cannot be read gives no resolved protocol. The caller never falls back to
the working copy. With no validated version at all, the value has level 1 only and no failure.

## Rules

- Levels follow the order of D-30. A stronger level wins on a conflict: an eviction over a limit
  over a favour.
- An allergy, an intolerance or a diet that the patient changed applies at the next resolution,
  with no new validation. So does the risk profile. Every other change applies after the validation of a new version, one
  exception: the total evictions below.
- A value that is not validated is absent. It is never filled with an estimate or a default.
- A total eviction of the working copy that is not validated yet is in level 1 with the source
  `live`: the stricter set wins (decision of 2026-12-01 relayed by the coordinator, Q8). It removes a limit or a favour that it
  covers with `by: live-eviction`, and the contradictions ignore it. No other change of the
  working copy is read.
- The risk profile is a list of flags, in this order: `grossesse` (a pregnancy trimester in the
  « situation particulière » of the validated calorie target), `trouble-alimentaire` and `renal` (the practitioner's boxes),
  `75-ans-et-plus` (75 years or more on `date`; no birth date gives no flag). A step reads the
  flags, never the file (REM-239).
- A preference that conflicts with an allergy is ignored and listed in `preferences.ignored`
  (Jamie, 2026-11-30, Q7).
- The value holds text of the patient (the « Autre » text of an allergy, the note of the diet, the
  tastes). The journal keeps `redactResolvedProtocol()` of it, never the value.
