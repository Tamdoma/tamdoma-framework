/**
 * photo-gate.md route doc (criterion 5): step 3 says the phase holds until
 * the reply is written and a later dispatch may carry it, and the route ends
 * with the run-verification-gates.ts --handoff step.
 */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const DOC = join(REPO, ".claude", "skills", "dev-render-satellite", "subroutines", "phases", "photo-gate.md");

describe("photo-gate.md reply-hold doc", () => {
	const raw = readFileSync(DOC, "utf8");
	// The procedure body starts after the frontmatter fence pair.
	const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
	const step3 = body.match(/^3\.\s+([\s\S]*?)(?=^4\.\s)/m)?.[1] ?? "";
	const numberedSteps = [...body.matchAll(/^\d+\.\s/gm)].length;
	const gateStepIndex = body.indexOf("run-verification-gates.ts --handoff");

	test("step 3 says the phase holds until the reply is written and a later dispatch may carry it", () => {
		expect(step3, "step 3 must say the phase holds at network-photo-gate until the reply is written").toMatch(/holds? .{0,80}(until|before) .{0,40}reply|until the reply is written/i);
		expect(step3, "step 3 must say a later dispatch may carry the reply").toMatch(/later dispatch .{0,80}(may|can) .{0,30}(carry|--reply)|a later dispatch carries? (the )?reply/i);
	});

	test("the route ends with the run-verification-gates.ts --handoff step", () => {
		expect(gateStepIndex, "no run-verification-gates.ts --handoff step present").toBeGreaterThan(-1);
		// It is a numbered procedure step, and the last one in the procedure.
		const gateStepLine = body.slice(0, gateStepIndex).split("\n").pop() ?? "";
		const stepMatch = body.slice(0, gateStepIndex).match(/(\d+)\.\s+[^\n]*$/);
		expect(stepMatch, "the gate run is a numbered procedure step").not.toBeNull();
		expect(Number(stepMatch?.[1])).toBe(numberedSteps);
		expect(body.slice(gateStepIndex, gateStepIndex + 200)).toContain("--handoff $ARGUMENTS");
		expect(gateStepLine + stepMatch?.[0]).toBeTruthy();
	});
});
