import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "check-homepage-directions.ts");

function run(args: string[]): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8" });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

function setup(directions: unknown): { directionsPath: string; configPath: string } {
	const dir = mkdtempSync(join(tmpdir(), "directions-"));
	const directionsPath = join(dir, "homepage-directions.json");
	writeFileSync(directionsPath, JSON.stringify(directions));
	const configPath = join(dir, "config.json");
	writeFileSync(
		configPath,
		JSON.stringify({
			client: { name: "Bright Smile Dental", industry: "dental clinics" },
			sites: [
				{ site_id: "site-1", business_name_override: "Sunset Family Dentistry", domain: { preferred_name: "sunset-family.example" } },
				{ site_id: "site-2", domain: { preferred_name: "smile-guide.example" } },
			],
		})
	);
	return { directionsPath, configPath };
}

describe("check-homepage-directions", () => {
	test("F7: refuses directions naming the client's primary domain", (): void => {
		const dir: string = mkdtempSync(join(tmpdir(), 'directions-client-domain-'));
		try {
			const directionsPath: string = join(dir, 'directions.json');
			const configPath: string = join(dir, 'config.json');
			writeFileSync(configPath, JSON.stringify({
				client: { name: 'Lakefront Comfort Systems', primary_site: 'https://lakefrontcomfortsystems.com' },
				sites: [{ site_id: 'site-1', domain: { preferred_name: 'indoor-air.example' } }],
			}));
			writeFileSync(directionsPath, JSON.stringify([{ site_id: 'site-1', direction: 'Use lakefrontcomfortsystems.com as the visual reference' }]));
			expect(run([directionsPath, configPath]).status).toBe(1);
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("accepts a set-exact, distinct, clean directions file", () => {
		const { directionsPath, configPath } = setup([
			{ site_id: "site-1", direction: "mid-century editorial restraint" },
			{ site_id: "site-2", direction: "brutalist typographic posters" },
		]);
		expect(run([directionsPath, configPath]).status).toBe(0);
	});

	test("refuses a direction carrying a client or business-name token", () => {
		const { directionsPath, configPath } = setup([
			{ site_id: "site-1", direction: "Sunset Family Dentistry homepage look" },
			{ site_id: "site-2", direction: "swiss grid minimalism" },
		]);
		const result = run([directionsPath, configPath]);
		expect(result.status).toBe(1);
		expect(result.out).toContain("site-1");
	});

	test("accepts a direction naming only industry vocabulary the client name shares", () => {
		// A.F4 realistic source: a client name carrying the industry word
		// ("Bright Smile Dental"). Criterion 3 requires directions name only
		// industry-derived ideas, so the industry token must not be denied.
		const { directionsPath, configPath } = setup([
			{ site_id: "site-1", direction: "dental clinical warmth" },
			{ site_id: "site-2", direction: "swiss grid minimalism" },
		]);
		expect(run([directionsPath, configPath]).status).toBe(0);
	});

	test("refuses duplicate directions", () => {
		const { directionsPath, configPath } = setup([
			{ site_id: "site-1", direction: "brutalist typographic posters" },
			{ site_id: "site-2", direction: "brutalist typographic posters" },
		]);
		const result = run([directionsPath, configPath]);
		expect(result.status).toBe(1);
		expect(result.out.toLowerCase()).toContain("duplicate");
	});

	test("refuses a non-covering site set", () => {
		const { directionsPath, configPath } = setup([
			{ site_id: "site-1", direction: "one" },
		]);
		const result = run([directionsPath, configPath]);
		expect(result.status).toBe(1);
		expect(result.out).toContain("site-2");
	});

	test("the gate file binds this check to the network-plan route", () => {
		const gates = JSON.parse(
			readFileSync(join(import.meta.dir, "..", "verification-gates.json"), "utf8")
		);
		const gate = gates.gates.find(
			(entry: { id: string }) => entry.id === "homepage-directions-valid"
		);
		expect(gate).toBeDefined();
		expect(gate.routes).toEqual(["network-plan"]);
		expect(gate.blocking).toBe(true);
	});
});
