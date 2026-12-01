import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { MockInstance } from "vitest";
import type { MealSuggestionReply } from "@remi/agent";

import type {
  ProviderReply,
  ProviderRequest,
  TextProvider,
} from "../../ai/index";
import type { ProtocolSnapshot } from "../../shared/protocol-snapshot";
import {
  TODAY,
  fullSnapshot,
  glutenAllergy,
  versionOf,
} from "../remi/protocol/test-fixtures";
import type { DatabaseClient } from "../../db/client";
import type { MealSuggestionInput } from "./suggest";

/**
 * The suggestion of a meal with its journal (REM-212), and the chain from the
 * validated protocol to the text that the model gets. A fake provider and the
 * in-memory database: no network, no key and no driver. The registries are
 * module state, thus each test loads a fresh copy of each module.
 */
const load = async (wrap?: (database: DatabaseClient) => DatabaseClient) => {
  vi.resetModules();
  const seam = await import("../../ai/index");
  const client = await import("../../db/client");
  const helpers = await import("../../db/test-helpers");
  const journal = await import("../../db/services/remi-journal");
  const { buildMealSuggestion: buildRaw } = await import("./suggest");
  const database = helpers.createMemoryDatabase();
  client.registerDatabase(wrap ? wrap(database) : database);
  // The journal is written after the answer. This one waits for it, so a test
  // reads the rows when the call ends. `buildRaw` does not wait.
  const buildMealSuggestion = async (given: MealSuggestionInput) => {
    const pending: Promise<void>[] = [];
    const result = await buildRaw({
      ...given,
      keepAlive: (work) => {
        pending.push(work);
      },
    });
    await Promise.all(pending);
    return result;
  };
  return { seam, database, journal, buildMealSuggestion, buildRaw };
};

const fakeProvider = (
  reply: ProviderReply | Error,
  seen: ProviderRequest[] = [],
): TextProvider => ({
  name: "fake",
  generateText: async (request) => {
    seen.push(request);
    if (reply instanceof Error) {
      throw reply;
    }
    return reply;
  },
});

const PATIENT = "11111111-1111-4111-8111-111111111111";
const VERSION = "22222222-2222-4222-8222-222222222222";

const input = (
  overrides: Partial<MealSuggestionInput> = {},
): MealSuggestionInput => ({
  meal: "poulet, riz",
  safety: glutenAllergy,
  dietNote: null,
  validated: versionOf(fullSnapshot, 4),
  today: TODAY,
  model: "acme/small",
  journal: { patientId: PATIENT, protocolVersionId: VERSION },
  ...overrides,
});

const reply = (overrides: Partial<MealSuggestionReply> = {}): ProviderReply => ({
  text: JSON.stringify({
    understood: true,
    excludedFound: [],
    goodPoints: ["Ton repas apporte des protéines."],
    improvement: null,
    ...overrides,
  } satisfies MealSuggestionReply),
  inputTokens: 200,
  outputTokens: 40,
});

const add = (
  food: string,
): NonNullable<MealSuggestionReply["improvement"]> => ({
  kind: "add",
  food,
  replaces: null,
  explanation: "Une piste simple pour suivre ta recommandation.",
  basis: "R1",
});

let info: MockInstance;
let error: MockInstance;

beforeEach(() => {
  info = vi.spyOn(console, "info").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

const rowsOf = async (
  load_: Awaited<ReturnType<typeof load>>,
) => {
  const runs = await load_.journal.listRemiRunsOfPatient(PATIENT);
  const run = runs[0];
  if (!run) {
    throw new Error("no run in the journal");
  }
  return { runs, run, stages: await load_.journal.listRemiStageRecords(run.id) };
};

describe("the journal of the suggestion of a meal (REM-212, criterion 10)", () => {
  it("writes one row for the run and one row for each stage, in the order of the flow", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(
      fakeProvider(reply({ improvement: add("courgette") })),
    );

    await loaded.buildMealSuggestion(input());

    const { runs, run, stages } = await rowsOf(loaded);
    expect(runs).toHaveLength(1);
    expect(run).toMatchObject({
      flow: "meal",
      patientId: PATIENT,
      protocolVersionId: VERSION,
      trigger: "patient",
      status: "done",
    });
    expect(stages.map((stage) => [stage.stage, stage.kind, stage.outcome])).toEqual([
      ["protocole/01-resoudre", "code", "pass"],
      ["protocole/02-contradictions", "code", "pass"],
      ["meal/01-suggest", "model", "pass"],
      ["meal/02-control", "code", "pass"],
    ]);
  });

  it("writes the version of the protocol, the version of the prompt and the model on each row", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider(reply()));

    await loaded.buildMealSuggestion(input());

    const { stages } = await rowsOf(loaded);
    for (const stage of stages) {
      expect(stage.versions).toMatchObject({
        protocol: 4,
        resolvedProtocolSchema: 1,
      });
      expect(stage.versions.contract).toMatch(/^[0-9a-f]{12}$/);
      expect(stage.inputHash).toMatch(/^[0-9a-f]{64}$/);
    }
    const model = stages.find((stage) => stage.stage === "meal/01-suggest");
    expect(model?.versions.prompt).toMatch(/^[0-9a-f]{12}$/);
    expect(model?.versions.model).toBe("acme/small");
    expect(model).toMatchObject({ tokensIn: 200, tokensOut: 40 });
    expect(model?.checks).toEqual([
      { id: "reply-matches-schema", result: "pass", reason: null },
    ]);
  });

  it("writes the result of each check of each code step", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(
      fakeProvider(reply({ improvement: add("courgette") })),
    );

    await loaded.buildMealSuggestion(input());

    const { stages } = await rowsOf(loaded);
    const checksOf = (id: string) =>
      stages.find((stage) => stage.stage === id)?.checks.map((check) => check.id);
    expect(checksOf("protocole/01-resoudre")).toEqual([
      "snapshot-parses",
      "validated-only",
      "no-estimate",
      "terms-resolved",
    ]);
    expect(checksOf("protocole/02-contradictions")).toHaveLength(8);
    expect(checksOf("meal/02-control")).toEqual([
      "good-points-valid",
      "to-check-flagged-by-gate",
      "improvement-has-basis",
      "improvement-text-valid",
      "improvement-passes-gate",
      "explanation-adds-no-exclusion",
      "improvement-is-new",
    ]);
    const control = stages.find((stage) => stage.stage === "meal/02-control");
    expect(
      control?.checks.find((check) => check.id === "improvement-passes-gate"),
    ).toEqual({ id: "improvement-passes-gate", result: "pass", reason: null });
    // Not asked on a first suggestion: said so, not left out.
    expect(
      control?.checks.find((check) => check.id === "improvement-is-new"),
    ).toEqual({
      id: "improvement-is-new",
      result: "pass",
      reason: "not_applicable",
    });
  });

  it("writes the resolved protocol that the model received, and no text of the patient", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider(reply()));

    await loaded.buildMealSuggestion(
      input({
        dietNote: "NOTE-SECRET",
        safety: {
          ...glutenAllergy,
          allergens: [
            { kind: "allergy", key: "other", subKey: null, otherText: "OTHER-SECRET" },
          ],
          diet: "other",
        },
        preferences: {
          cookingLevel: null,
          equipment: [],
          cuisines: [],
          tastes: ["TASTE-SECRET"],
        },
      }),
    );

    const { stages } = await rowsOf(loaded);
    const resolved = stages.find((stage) => stage.stage === "protocole/01-resoudre");
    expect(resolved?.output).toMatchObject({
      schemaVersion: 1,
      protocolVersion: { number: 4 },
      parameters: { energyKcal: 1900, proteinGrams: 90 },
    });
    expect(JSON.stringify(resolved?.output)).toContain("[texte du patient]");
  });

  it("writes no prompt, no raw reply and no text of the patient in any row (criterion 10)", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(
      fakeProvider(
        reply({
          goodPoints: ["REPLY-SECRET bravo."],
          excludedFound: ["REPLY-FOOD-SECRET"],
          improvement: {
            ...add("courgette"),
            explanation: "REPLY-EXPLANATION-SECRET pour ta santé.",
          },
        }),
      ),
    );

    await loaded.buildMealSuggestion(
      input({
        meal: "MEAL-SECRET poulet, riz",
        dietNote: "NOTE-SECRET",
        preferences: {
          cookingLevel: null,
          equipment: [],
          cuisines: [],
          tastes: ["TASTE-SECRET"],
        },
      }),
    );

    for (const table of ["remi_runs", "remi_stage_records"]) {
      const rows = (await loaded.database.collection(table).findMany({})).items;
      expect(rows.length).toBeGreaterThan(0);
      const text = JSON.stringify(rows);
      for (const secret of [
        "MEAL-SECRET",
        "NOTE-SECRET",
        "TASTE-SECRET",
        "REPLY-SECRET",
        "REPLY-FOOD-SECRET",
        "REPLY-EXPLANATION-SECRET",
        "Tu es REMI",
        "<repas>",
        "Niveau 1",
      ]) {
        expect(text, `${table} holds ${secret}`).not.toContain(secret);
      }
    }
    // The server log holds none of them either.
    const lines = [...info.mock.calls, ...error.mock.calls]
      .map((call) => String(call[0]))
      .join("\n");
    expect(lines).not.toContain("MEAL-SECRET");
    expect(lines).not.toContain("REPLY-SECRET");
  });

  it("answers before the journal is written, and a slow database does not use the budget of the model", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const loaded = await load((database) => ({
      ...database,
      collection: ((name: string) => {
        const real = database.collection(name);
        return {
          ...real,
          insert: async (doc: Parameters<typeof real.insert>[0]) => {
            await gate;
            return real.insert(doc);
          },
        };
      }) as DatabaseClient["collection"],
    }));
    loaded.seam.registerTextProvider(
      fakeProvider(reply({ improvement: add("courgette") })),
    );
    const pending: Promise<void>[] = [];

    // 200 ms for the model: a journal that waited on the gate would use it.
    const result = await loaded.buildRaw({
      ...input({ timeoutMs: 200 }),
      keepAlive: (work) => {
        pending.push(work);
      },
    });

    expect(result.answer).toMatchObject({
      status: "answered",
      improvement: { status: "shown", food: "courgette" },
    });
    expect(await loaded.journal.listRecentRemiRuns()).toEqual([]);
    release();
    await Promise.all(pending);
    const { run, stages } = await rowsOf(loaded);
    expect(run.status).toBe("done");
    expect(stages).toHaveLength(4);
  });

  it("writes the reason code of a check that withheld an improvement", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(
      fakeProvider(reply({ improvement: add("boulgour") })),
    );

    const result = await loaded.buildMealSuggestion(input());

    expect(result.answer).toMatchObject({ improvement: { status: "withheld" } });
    const { stages } = await rowsOf(loaded);
    const control = stages.find((stage) => stage.stage === "meal/02-control");
    expect(control?.outcome).toBe("fail");
    expect(
      control?.checks.find((check) => check.id === "improvement-passes-gate"),
    ).toEqual({
      id: "improvement-passes-gate",
      result: "fail",
      reason: "gate_incompatible",
    });
    expect(JSON.stringify(stages)).not.toContain("boulgour");
    expect(control?.output).toEqual({
      status: "answered",
      toCheck: 0,
      goodPoints: 1,
      improvement: "withheld",
    });
  });

  it("writes a failed run, and no control stage, when the model fails", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider(new Error("network")));

    const result = await loaded.buildMealSuggestion(input());

    expect(result.answer).toEqual({ status: "unavailable" });
    const { run, stages } = await rowsOf(loaded);
    expect(run.status).toBe("failed");
    expect(stages.map((stage) => stage.stage)).toEqual([
      "protocole/01-resoudre",
      "protocole/02-contradictions",
      "meal/01-suggest",
    ]);
    expect(stages[2]).toMatchObject({ outcome: "fail" });
    expect(stages[2]?.checks).toEqual([
      { id: "reply-matches-schema", result: "fail", reason: "error" },
    ]);
  });

  it("writes a refused run when the model refused to answer", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider({ text: "", refused: true }));

    await loaded.buildMealSuggestion(input());

    const { run } = await rowsOf(loaded);
    expect(run.status).toBe("refused");
  });

  it("writes the contradictions of the protocol, and the suggestion still works with no calorie target (Q6)", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(
      fakeProvider(reply({ improvement: add("courgette") })),
    );
    const snapshot: ProtocolSnapshot = {
      ...fullSnapshot,
      calculations: fullSnapshot.calculations.filter(
        (row) => row.kind !== "energy",
      ),
    };

    const result = await loaded.buildMealSuggestion(
      input({ validated: versionOf(snapshot) }),
    );

    expect(result.answer).toMatchObject({
      status: "answered",
      improvement: { status: "shown", food: "courgette" },
    });
    const { stages } = await rowsOf(loaded);
    const contradictions = stages.find(
      (stage) => stage.stage === "protocole/02-contradictions",
    );
    expect(
      contradictions?.checks.find((check) => check.id === "calorie-target-missing"),
    ).toEqual({
      id: "calorie-target-missing",
      result: "fail",
      reason: "blocking:1",
    });
  });

  it("writes no row when the run has no journal", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider(reply()));
    const withoutJournal: MealSuggestionInput = { ...input() };
    delete withoutJournal.journal;

    await loaded.buildMealSuggestion(withoutJournal);

    expect(await loaded.journal.listRecentRemiRuns()).toEqual([]);
  });

  it("gives the second suggestion its own run, with the second attempt as the trigger", async () => {
    const loaded = await load();
    loaded.seam.registerTextProvider(fakeProvider(reply()));

    await loaded.buildMealSuggestion(input());
    await loaded.buildMealSuggestion(
      input({ refused: { kind: "add", food: "courgette", replaces: null } }),
    );

    expect(await loaded.journal.listRemiRunsOfPatient(PATIENT)).toHaveLength(2);
  });
});

/**
 * REM-212, criterion 6, from the validated protocol to the text that the model
 * gets: a change of each parameter of a validated protocol changes the user
 * text of the step of the suggestion. It is not enough that the value is stored.
 */
describe("each parameter of the validated protocol reaches the step of the suggestion (REM-212)", () => {
  const withSnapshot = (change: (value: ProtocolSnapshot) => ProtocolSnapshot) =>
    versionOf(change(structuredClone(fullSnapshot)));

  const changes: [string, (value: ProtocolSnapshot) => ProtocolSnapshot][] = [
    [
      "the instruction",
      (v) => ({
        ...v,
        instruction: v.instruction && { ...v.instruction, body: "Pas de snacking." },
      }),
    ],
    [
      "a recommendation",
      (v) => ({
        ...v,
        recommendations: v.recommendations.map((row, index) =>
          index === 0 ? { ...row, title: "Boire de l'eau" } : row,
        ),
      }),
    ],
    [
      "a lifestyle advice",
      (v) => ({
        ...v,
        recommendations: v.recommendations.map((row) =>
          row.category === "sleep" ? { ...row, title: "Marcher le soir" } : row,
        ),
      }),
    ],
    [
      "the main goal",
      (v) => ({
        ...v,
        goals: v.goals.map((row, index) =>
          index === 0 ? { ...row, title: "Perdre du poids" } : row,
        ),
      }),
    ],
    [
      "a secondary goal",
      (v) => ({
        ...v,
        goals: v.goals.map((row, index) =>
          index === 1 ? { ...row, title: "Marcher plus" } : row,
        ),
      }),
    ],
    [
      "a supplement",
      (v) => ({
        ...v,
        supplements: v.supplements.map((row) => ({ ...row, dose: "600 mg" })),
      }),
    ],
    [
      "the calorie target",
      (v) => ({
        ...v,
        calculations: v.calculations.map((row) =>
          row.kind === "energy" ? { ...row, value: 1500 } : row,
        ),
      }),
    ],
    [
      "the protein target",
      (v) => ({
        ...v,
        calculations: v.calculations.map((row) =>
          row.kind === "protein" ? { ...row, value: 70 } : row,
        ),
      }),
    ],
    [
      "the breakdown",
      (v) => ({
        ...v,
        macroSplit: v.macroSplit && { ...v.macroSplit, carbohydratePct: 40 },
      }),
    ],
    [
      "the orientation of the breakdown",
      (v) => ({
        ...v,
        macroSplit: v.macroSplit && { ...v.macroSplit, orientation: "Orientation B" },
      }),
    ],
    [
      "the orientation of a meal",
      (v) => ({
        ...v,
        mealConfiguration: v.mealConfiguration && {
          ...v.mealConfiguration,
          meals: {
            ...v.mealConfiguration.meals,
            lunch: { enabled: true, orientation: "light_plant" },
          },
        },
      }),
    ],
    [
      "a meal that is switched off",
      (v) => ({
        ...v,
        mealConfiguration: v.mealConfiguration && {
          ...v.mealConfiguration,
          meals: {
            ...v.mealConfiguration.meals,
            dinner: { enabled: false, orientation: "light_plant" },
          },
        },
      }),
    ],
    [
      "the fasting option",
      (v) => ({
        ...v,
        mealConfiguration: v.mealConfiguration && {
          ...v.mealConfiguration,
          fasting: "skip_dinner",
        },
      }),
    ],
    [
      "a food to favour",
      (v) => ({
        ...v,
        foodDirectives: v.foodDirectives.map((row) =>
          row.kind === "favour" ? { ...row, term: "poisson gras" } : row,
        ),
      }),
    ],
    [
      "the level of a food to limit",
      (v) => ({
        ...v,
        foodDirectives: v.foodDirectives.map((row) =>
          row.kind === "limit" ? { ...row, limitLevel: "rare" } : row,
        ),
      }),
    ],
    [
      "a total eviction",
      (v) => ({
        ...v,
        foodDirectives: v.foodDirectives.map((row) =>
          row.kind === "exclude" ? { ...row, term: "avocat" } : row,
        ),
      }),
    ],
  ];
  // One copy of the modules for the whole block: the seam takes a new provider
  // at each call, and these runs write no journal, so no database is read.
  let shared: Awaited<ReturnType<typeof load>>;

  beforeAll(async () => {
    shared = await load();
  });

  const promptOf = async (overrides: Partial<MealSuggestionInput>) => {
    const seen: ProviderRequest[] = [];
    shared.seam.registerTextProvider(fakeProvider(reply(), seen));
    const given: MealSuggestionInput = { ...input(), ...overrides };
    delete given.journal;
    await shared.buildMealSuggestion(given);
    expect(seen).toHaveLength(1);
    return seen[0]?.prompt ?? "";
  };

  it.each(changes)(
    "changes the text of the step when %s changes",
    async (_, change) => {
      const base = await promptOf({ validated: versionOf(fullSnapshot) });
      const changed = await promptOf({ validated: withSnapshot(change) });

      expect(changed).not.toBe(base);
    },
  );

  it("has one case for each parameter of the snapshot that the practitioner validates", () => {
    // A new key of the snapshot needs a case here. This count fails when it has none.
    expect(changes).toHaveLength(16);
    expect(Object.keys(fullSnapshot).sort()).toEqual(
      [
        "calculations",
        "foodDirectives",
        "goals",
        "instruction",
        "macroSplit",
        "mealConfiguration",
        "recommendations",
        "schemaVersion",
        "supplements",
      ].sort(),
    );
  });

  it("changes the text of the step when the patient changes an allergy or the diet, with no new validation", async () => {
    const base = await promptOf({ validated: versionOf(fullSnapshot) });

    const changed = await promptOf({
      validated: versionOf(fullSnapshot),
      safety: {
        ...glutenAllergy,
        allergens: [
          ...glutenAllergy.allergens,
          { kind: "allergy", key: "peanuts", subKey: null, otherText: null },
        ],
        diet: "vegan",
      },
    });

    expect(changed).not.toBe(base);
    expect(changed).toContain("Allergie : Arachides");
    expect(changed).toContain("Végétalien / vegan");
  });

  it("sends a food term that REMI did not read as unknown", async () => {
    const text = await promptOf({ validated: versionOf(fullSnapshot) });

    expect(text).toContain("légumineuses — terme non reconnu par REMI");
  });

  it("sends the eviction, and not the food to favour that the eviction holds", async () => {
    const text = await promptOf({
      validated: versionOf({
        ...fullSnapshot,
        foodDirectives: [
          {
            id: "00000000-0000-4000-8000-000000000501",
            kind: "favour",
            term: "fromage",
            limitLevel: null,
            startsOn: null,
            endsOn: null,
            durable: false,
            position: 0,
          },
          {
            id: "00000000-0000-4000-8000-000000000502",
            kind: "exclude",
            term: "produits laitiers",
            limitLevel: null,
            startsOn: null,
            endsOn: null,
            durable: true,
            position: 0,
          },
        ],
      }),
    });

    expect(text).toContain(
      "Éviction totale demandée par le praticien : produits laitiers",
    );
    expect(text).not.toContain("fromage");
  });

  it("sends an eviction of the working copy that no version has, and never says that no exclusion is declared (Q8)", async () => {
    const text = await promptOf({
      validated: null,
      safety: {
        ...glutenAllergy,
        allergens: [],
        noKnownAllergies: true,
        noKnownIntolerances: true,
        evictions: [{ term: "kiwi", startsOn: null, endsOn: null }],
      },
    });

    expect(text).toContain("Éviction totale demandée par le praticien : kiwi");
    expect(text).not.toContain("Aucune exclusion déclarée");
  });

  it("sends an eviction of the working copy that the validated version does not have (Q8)", async () => {
    const text = await promptOf({
      validated: versionOf(fullSnapshot),
      safety: {
        ...glutenAllergy,
        evictions: [{ term: "porc", startsOn: null, endsOn: null }],
      },
    });

    expect(text).toContain("Éviction totale demandée par le praticien : porc");
    // The validated eviction is there too.
    expect(text).toContain("Éviction totale demandée par le praticien : kiwi");
  });

  it("sends the level 1 data and the frame, with no calorie line, when no calorie target is validated (Q6)", async () => {
    const text = await promptOf({
      validated: versionOf({
        ...fullSnapshot,
        calculations: fullSnapshot.calculations.filter(
          (row) => row.kind !== "energy",
        ),
      }),
    });

    expect(text).toContain("Allergie :");
    expect(text).toContain("Un légume à chaque repas");
    expect(text).not.toContain("Besoins énergétiques");
    expect(text).toContain("Besoins protéiques");
  });
});
