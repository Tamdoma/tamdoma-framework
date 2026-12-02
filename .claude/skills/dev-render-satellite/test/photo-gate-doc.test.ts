// photo-gate-holds-reply criterion 5 (D13): the photo-gate route's final
// step is the numbered gate command — the operator the reply reached is told
// to run the verification gates and keep running until they pass.
// The hold-until-reply communication of step 3 is a model choice read on the
// route prose, recorded in the leaf plan's implementation notes; it takes no
// test (standing-design model-choice line — no output-text match stands in
// for the reading).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const REPO = join(import.meta.dir, "../../../..");
const DOC_PATH = join(REPO, ".claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md");
const GATE_CMD = "run-verification-gates.ts --handoff $ARGUMENTS";

describe("photo-gate route doc (photo-gate-holds-reply criterion 5)", () => {
	test("the route's final step is the gate-run step", () => {
		const doc = readFileSync(DOC_PATH, "utf8");
		const lines = doc.split("\n").filter((line) => /^\d+\./.test(line));
		const last = lines.at(-1) as string;
		// The gate step is the final numbered step.
		expect(last).toContain(GATE_CMD);
		// The gate command appears exactly once in the numbered steps.
		const gateStepLines = lines.filter((line) => line.includes(GATE_CMD));
		expect(gateStepLines.length).toBe(1);
	});
});
