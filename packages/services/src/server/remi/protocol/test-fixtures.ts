import type { PatientSafetyData } from "../../../ai/compatibility";
import {
  PROTOCOL_SNAPSHOT_SCHEMA_VERSION,
  type ProtocolSnapshot,
} from "../../../shared/protocol-snapshot";
import type { ValidatedVersion } from "./resolve";

/**
 * The fixtures of the tests of the resolved protocol. Imported by `*.test.ts`
 * files only: nothing in `dist` reaches it.
 */

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const TODAY = "2026-11-30";

export const emptySnapshot: ProtocolSnapshot = {
  schemaVersion: PROTOCOL_SNAPSHOT_SCHEMA_VERSION,
  recommendations: [],
  goals: [],
  supplements: [],
  instruction: null,
  calculations: [],
  foodDirectives: [],
};

/** A validated protocol with a value at each level. */
export const fullSnapshot: ProtocolSnapshot = {
  schemaVersion: PROTOCOL_SNAPSHOT_SCHEMA_VERSION,
  recommendations: [
    {
      id: id(1),
      category: "nutrition",
      title: "Un légume à chaque repas",
      detail: "Cru ou cuit",
      position: 0,
    },
    {
      id: id(2),
      category: "habit",
      title: "Manger sans écran",
      detail: "",
      position: 1,
    },
    {
      id: id(3),
      category: "monitoring",
      title: "Se peser une fois par semaine",
      detail: "",
      position: 2,
    },
    {
      id: id(4),
      category: "sleep",
      title: "Se coucher avant 23 h",
      detail: "",
      position: 3,
    },
  ],
  goals: [
    { id: id(5), title: "Plus d'énergie", baseline: "3/10", position: 0 },
    { id: id(6), title: "Mieux dormir", baseline: "", position: 1 },
  ],
  supplements: [
    {
      id: id(7),
      name: "Magnésium",
      dose: "300 mg",
      timing: "le soir",
      reason: "fatigue",
      position: 0,
    },
  ],
  instruction: { id: id(8), body: "Priorité aux légumes.", patientBody: null },
  calculations: [
    {
      kind: "energy",
      value: 1900,
      parameters: {},
      validatedAt: "2026-11-20T10:00:00.000Z",
    },
    {
      kind: "protein",
      value: 90,
      parameters: {},
      validatedAt: "2026-11-20T10:00:00.000Z",
    },
  ],
  foodDirectives: [
    {
      id: id(9),
      kind: "favour",
      term: "légumineuses",
      limitLevel: null,
      startsOn: null,
      endsOn: null,
      durable: false,
      position: 0,
    },
    {
      id: id(10),
      kind: "limit",
      term: "sucre",
      limitLevel: "reduce",
      startsOn: null,
      endsOn: null,
      durable: false,
      position: 0,
    },
    {
      id: id(11),
      kind: "exclude",
      term: "kiwi",
      limitLevel: null,
      startsOn: null,
      endsOn: null,
      durable: true,
      position: 0,
    },
  ],
  mealConfiguration: {
    meals: {
      breakfast: { enabled: true, orientation: "protein_fat" },
      lunch: { enabled: true, orientation: "complete_balanced" },
      snack: { enabled: false, orientation: "carb_leaning" },
      dinner: { enabled: true, orientation: "light_plant" },
    },
    fasting: "none",
  },
  macroSplit: {
    mode: "none",
    decision: null,
    // 19 % of 1900 kcal is 90 g of protein: the targets agree.
    carbohydratePct: 50,
    fatPct: 31,
    proteinPct: 19,
    orientation: "Orientation A",
  },
};

export const versionOf = (
  snapshot: ProtocolSnapshot,
  versionNumber = 2,
): ValidatedVersion => ({
  versionNumber,
  validatedAt: new Date("2026-11-20T10:00:00.000Z"),
  snapshot,
});

/** A patient who answered each question. Gluten is the one allergy. */
export const glutenAllergy: PatientSafetyData = {
  allergens: [{ kind: "allergy", key: "gluten", subKey: null, otherText: null }],
  noKnownAllergies: false,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: "omnivore",
  evictions: [],
};
