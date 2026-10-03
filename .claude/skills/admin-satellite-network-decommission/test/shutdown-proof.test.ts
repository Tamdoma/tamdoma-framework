// Criterion 3: runSteps runs every step, names each failure, exits non-zero.

import { describe, expect, test } from "bun:test";
import { runSteps } from "./shutdown-proof";

describe("shutdown-proof runSteps aggregation", () => {
  test("two injected failures are both named and the result is non-zero", async () => {
    const order: string[] = [];
    const steps = [
      { name: "case.first-fails", run: async () => { order.push("first"); throw new Error("first boom"); } },
      { name: "case.middle-passes", run: async () => { order.push("middle"); } },
      { name: "case.second-fails", run: async () => { order.push("second"); throw new Error("second boom"); } },
      { name: "case.tail-runs", run: async () => { order.push("tail"); } },
    ];
    const { results, exitCode } = await runSteps(steps);
    expect(order).toEqual(["first", "middle", "second", "tail"]);
    expect(exitCode).toBe(1);
    const failed = results.filter((result) => result.status === "fail");
    expect(failed.map((result) => result.name)).toEqual(["case.first-fails", "case.second-fails"]);
    expect(failed[0].error).toContain("first boom");
    expect(failed[1].error).toContain("second boom");
  });
});
