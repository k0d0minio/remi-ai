import { describe, expect, it } from "vitest";

import { flowOrder, stepPlace, unguardedModelSteps } from "./flow";

describe("stepPlace", () => {
  it("reads the flow and the number from the path of the folder", () => {
    expect(stepPlace("meal/01-suggest")).toEqual({ flow: "meal", position: 1 });
    expect(stepPlace("food-record/12-propose-tags")).toEqual({
      flow: "food-record",
      position: 12,
    });
  });

  it.each([
    "meal",
    "meal/suggest",
    "meal/1-suggest",
    "meal/01_suggest",
    "Meal/01-suggest",
    "meal/01-suggest/extra",
    "",
  ])("refuses the id %j", (id) => {
    expect(() => stepPlace(id)).toThrow("<flow>/NN-<step>");
  });
});

describe("flowOrder", () => {
  it("takes the steps of the flow in the order of the folders", () => {
    const order = flowOrder("recipe");

    expect(() => {
      order.take("recipe/01-choose");
      order.take("recipe/02-write");
      order.take("recipe/03-score");
    }).not.toThrow();
  });

  it("refuses a step before one that the run already took", () => {
    const order = flowOrder("recipe");
    order.take("recipe/02-write");

    expect(() => order.take("recipe/01-choose")).toThrow(
      "already at step 2",
    );
  });

  it("refuses a step two times in one run", () => {
    const order = flowOrder("recipe");
    order.take("recipe/01-choose");

    expect(() => order.take("recipe/01-choose")).toThrow("already at step 1");
  });

  it("refuses a step of another flow", () => {
    expect(() => flowOrder("recipe").take("meal/01-suggest")).toThrow(
      "meal/01-suggest: this step is not in the flow recipe",
    );
  });

  it("starts each run at the first step", () => {
    flowOrder("recipe").take("recipe/03-score");

    expect(() => flowOrder("recipe").take("recipe/01-choose")).not.toThrow();
  });
});

describe("unguardedModelSteps (REM-212)", () => {
  it("accepts a model step that a code step follows", () => {
    expect(
      unguardedModelSteps([
        { id: "meal/01-suggest", kind: "model" },
        { id: "meal/02-control", kind: "code" },
      ]),
    ).toEqual([]);
  });

  it("refuses a model step that is the last step of its flow", () => {
    expect(
      unguardedModelSteps([
        { id: "meal/01-suggest", kind: "model" },
        { id: "other/01-step", kind: "code" },
      ]),
    ).toEqual(["meal/01-suggest"]);
  });

  it("refuses a model step that another model step or a person follows", () => {
    expect(
      unguardedModelSteps([
        { id: "gen/01-choose", kind: "model" },
        { id: "gen/02-write", kind: "model" },
        { id: "gen/03-review", kind: "person" },
      ]),
    ).toEqual(["gen/01-choose", "gen/02-write"]);
  });

  it("does not ask a code step or a person step to be followed", () => {
    expect(
      unguardedModelSteps([
        { id: "saisie/01-read", kind: "code" },
        { id: "saisie/02-confirm", kind: "person" },
      ]),
    ).toEqual([]);
  });
});
