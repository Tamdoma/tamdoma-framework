/**
 * Aggregation seam proof for record-expectations.ts: two failing checks must
 * both be named in the output and the runner's report must return non-zero,
 * where the old verifyVersion loop threw on the first failure.
 */

import { describe, expect, test } from "bun:test";
import {
	reportCheckResults,
	runAllChecks,
	type NamedCheck,
} from "./record-expectations";

describe("record-expectations aggregation", () => {
	test("two failing checks are both named and the report is non-zero", async () => {
		const checks: NamedCheck[] = [
			{
				name: "expectations 9.9.0 reproduce on Bun x",
				run: () => {
					throw new Error("first frozen version drifted");
				},
			},
			{
				name: "expectations 9.9.1 reproduce on Bun x",
				run: () => Promise.reject(new Error("second frozen version drifted")),
			},
			{ name: "expectations 9.9.2 reproduce on Bun x", run: () => Promise.resolve() },
		];

		const results = await runAllChecks(checks);
		// the third check ran: failures do not stop the sweep
		expect(results.map((result) => result.status)).toEqual([
			"fail",
			"fail",
			"pass",
		]);
		expect(results[0]?.name).toContain("9.9.0");
		expect(results[1]?.name).toContain("9.9.1");
		expect(results[0]?.error).toContain("first frozen version drifted");
		expect(results[1]?.error).toContain("second frozen version drifted");

		const lines: string[] = [];
		const errLines: string[] = [];
		const log = console.log;
		const err = console.error;
		console.log = (...args: unknown[]): void => {
			lines.push(args.map(String).join(" "));
		};
		console.error = (...args: unknown[]): void => {
			errLines.push(args.map(String).join(" "));
		};
		let code: number;
		try {
			code = reportCheckResults(results);
		} finally {
			console.log = log;
			console.error = err;
		}
		expect(code).toBe(1);
		expect(errLines.some((line) => line.includes("9.9.0"))).toBe(true);
		expect(errLines.some((line) => line.includes("9.9.1"))).toBe(true);
		expect(lines.some((line) => line.includes("9.9.2"))).toBe(true);
	});

	test("all-pass checks report zero", async () => {
		const results = await runAllChecks([
			{ name: "expectations 1.0.0 reproduce on Bun x", run: () => Promise.resolve() },
		]);
		expect(reportCheckResults(results)).toBe(0);
	});
});
