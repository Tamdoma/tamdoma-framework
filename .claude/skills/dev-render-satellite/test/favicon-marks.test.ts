/**
 * favicon-marks library tests: catalog order and identity (criterion 3's
 * append stability).
 */

import { describe, expect, test } from "bun:test";
import {
	ACCENTS,
	markCandidates,
	markId,
	SHAPES,
} from "../../../shared/favicon-marks/draw";

describe("favicon-marks catalog", () => {
	test("catalog is 6 shapes x 4 accents in fixed shape-major order", () => {
		expect(SHAPES).toEqual([
			"roundel",
			"rounded-square",
			"hexagon",
			"shield",
			"diamond",
			"chamfer",
		]);
		expect(ACCENTS).toEqual(["ring", "dot", "bar", "tick"]);
		const candidates = markCandidates("A");
		expect(candidates.length).toBe(24);
		expect(candidates[0]).toBe("roundel:ring:A");
		expect(candidates[1]).toBe("roundel:dot:A");
		expect(candidates[23]).toBe("chamfer:tick:A");
		expect(markId("roundel", "ring", "A")).toBe("roundel:ring:A");
	});

});
