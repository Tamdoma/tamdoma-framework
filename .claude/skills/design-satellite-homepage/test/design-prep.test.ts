import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { load as loadYaml } from "js-yaml";
import { parseChromeJson, sectionRoots } from "../../_shared/libraries/chrome-copy";
import { RENDERER_VERSION, resolveRendererVersion } from "../../dev-render-satellite/scripts/render-sites";
import { loadSiteInputs } from "../../dev-render-satellite/scripts/site-dist";

const SCRIPT = join(import.meta.dir, "..", "scripts", "design-prep.ts");
const GATE = join(import.meta.dir, "..", "scripts", "check-homepage-directions.ts");
const REPO_ROOT = resolve(import.meta.dir, "..", "..", "..", "..");
const PRETOOL_SCRIPT = join(REPO_ROOT, ".claude", "hooks", "pretool", "pretool-skill.ts");

// A partner_business sitemap whose section roots are /furnace-repair then
// /about (contact + thank-you satisfy loadSiteInputs; never roots).
const SITEMAP_PAGES = [
	{ url_path: "/", slug: "home", page_kind: "home", parent_url_path: null, display_title: "Home", depth: 0 },
	{ url_path: "/furnace-repair", slug: "furnace-repair", page_kind: "service", parent_url_path: "/", display_title: "Furnace Repair", depth: 1 },
	{ url_path: "/about", slug: "about", page_kind: "about", parent_url_path: "/", display_title: "About", depth: 1 },
	{ url_path: "/contact", slug: "contact", page_kind: "contact", parent_url_path: "/", display_title: "Contact", depth: 1, contact_pair: { field_profile: "standard", layout: "two-column" } },
	{ url_path: "/contact/thank-you", slug: "thank-you", page_kind: "thank_you", parent_url_path: "/contact", display_title: "Thank You", depth: 2, noindex: true },
];
const SITEMAP_ROOTS = ["/furnace-repair", "/about"];

// Roots-shape chrome (pre-selection contract): nav_labels keyed by section
// roots, no nav_routes key. labels overrides the per-root labels; nav_routes
// emits a selection-shape file instead.
function chromeDoc(
	siteId: string,
	overrides: { nav_labels?: Record<string, string>; nav_routes?: string[] } = {},
): Record<string, unknown> {
	const doc: Record<string, unknown> = {
		_schema_version: "1.0.0",
		site_id: siteId,
		nav_labels: overrides.nav_labels ?? Object.fromEntries(SITEMAP_ROOTS.map((route, index) => [route, "Section " + index])),
		menu_label: "Menu",
		not_found: { heading: "Nothing here", body: "The page moved.", return_link: "Back home" },
		footer_line: "Written locally.",
	};
	if (overrides.nav_routes !== undefined) doc.nav_routes = overrides.nav_routes;
	return doc;
}

// Minimal schema-valid build record: parseBuildRecord requires every field.
function buildRecordDoc(siteId: string, rendererVersion: string): Record<string, unknown> {
	const empty = "0".repeat(64);
	return {
		_schema_version: "1.0.0",
		site_id: siteId,
		renderer_version: rendererVersion,
		site_url: "https://" + siteId + ".example",
		dist_tree_hash: empty,
		built_at: "2026-01-01T00:00:00Z",
		input_hashes: Object.fromEntries(
			["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content",
				"weave_manifest", "tokens", "images", "variant_assignment", "chrome",
				"chrome_plan", "design"].map((key) => [key, empty])),
	};
}

interface FixtureSite {
	/** write a manifest_version 2 package under 05-design-system/site-design/ */
	hasPackage?: boolean;
	/** write a manifest_version 1 homepage-only design under 05-design-system/homepage-design/ */
	hasHomepageDesign?: boolean;
	cycle?: number;
	revision?: number;
	repairsUsed?: number;
	bindingRepair?: object;
	reviewRequest?: object;
	homeDisplay?: boolean;
	/** write 04-content/link-plan.json with this site_placement */
	clientLinkPlacement?: "footer" | "rank" | "home";
	/** write 07-build/build-record.json pinned at builtVersion (default 1.11.3) */
	built?: boolean;
	builtVersion?: string;
	/** chrome.json overrides; false writes no file; default roots-shape */
	chrome?: { nav_labels?: Record<string, string>; nav_routes?: string[] } | false;
	sitemapPages?: typeof SITEMAP_PAGES;
}

function fixtureNetwork(
	sites: Record<string, FixtureSite>,
	opts: { operatorNamed?: string[]; directions?: boolean | unknown[]; plant?: Record<string, string> } = {}
): string {
	const root = mkdtempSync(join(tmpdir(), "design-prep-"));
	writeFileSync(
		join(root, "network.json"),
		JSON.stringify({
			network_id: "test-network",
			sites: Object.keys(sites).map((site_id) => ({ site_id })),
		})
	);
	mkdirSync(join(root, "00-network"), { recursive: true });
	if (opts.operatorNamed !== undefined) {
		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: opts.operatorNamed })
		);
	}
	if (Array.isArray(opts.directions)) {
		writeFileSync(join(root, "00-network", "homepage-directions.json"), JSON.stringify(opts.directions));
	} else if (opts.directions !== false) {
		writeDirections(root, sites);
	}
	if (opts.plant !== undefined) {
		mkdirSync(join(root, "00-network", "homepage-design-handoffs"), { recursive: true });
		for (const [name, contents] of Object.entries(opts.plant)) {
			writeFileSync(join(root, "00-network", "homepage-design-handoffs", name), contents);
		}
	}
	for (const [siteId, site] of Object.entries(sites)) {
		const siteDir = join(root, siteId);
		mkdirSync(join(siteDir, "04-content", "pages"), { recursive: true });
		writeFileSync(join(siteDir, "04-content", "pages", "home.md"), "body");
		mkdirSync(join(siteDir, "06-images"), { recursive: true });
		writeFileSync(join(siteDir, "06-images", "photos.json"), "{}");
		mkdirSync(join(siteDir, "01-persona"), { recursive: true });
		writeFileSync(join(siteDir, "01-persona", "persona.json"), "{}");
		mkdirSync(join(siteDir, "02-schema"), { recursive: true });
		writeFileSync(join(siteDir, "02-schema", "schema.json"), JSON.stringify({ pages: {} }));
		mkdirSync(join(siteDir, "03-ia"), { recursive: true });
		writeFileSync(join(siteDir, "03-ia", "sitemap.json"), JSON.stringify({
			_schema_version: "0.1.0",
			site_id: siteId,
			site_type: "partner_business",
			niche: "hvac",
			geography: { city: "Fixture City", region: "Fixture Region", country: "US" },
			seed: "fixture-seed",
			pages: site.sitemapPages ?? SITEMAP_PAGES,
		}));
		if (site.chrome !== false) {
			writeFileSync(join(siteDir, "04-content", "chrome.json"), JSON.stringify(chromeDoc(siteId, site.chrome ?? {}), null, 2) + "\n");
		}
		if (site.homeDisplay !== false) {
			mkdirSync(join(siteDir, "04-content"), { recursive: true });
			writeFileSync(join(siteDir, "04-content", "home-display.json"), "{}");
		}
		if (site.clientLinkPlacement !== undefined) {
			writeFileSync(
				join(siteDir, "04-content", "link-plan.json"),
				JSON.stringify({
					site_placement: site.clientLinkPlacement,
					client_url: "https://client.example/",
					pages: [],
				})
			);
		}
		if (site.built) {
			mkdirSync(join(siteDir, "07-build"), { recursive: true });
			writeFileSync(join(siteDir, "07-build", "build-record.json"), JSON.stringify(buildRecordDoc(siteId, site.builtVersion ?? "1.11.3"), null, 2));
		}
		if (site.hasPackage) {
			const designDir = join(siteDir, "05-design-system", "site-design");
			mkdirSync(designDir, { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({
					manifest_version: 2,
					cycle: site.cycle ?? 1,
					revision: site.revision ?? 1,
					repairs_used: site.repairsUsed ?? 0,
				})
			);
		}
		if (site.hasHomepageDesign) {
			const designDir = join(siteDir, "05-design-system", "homepage-design");
			mkdirSync(designDir, { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({ manifest_version: 1, revision: site.revision ?? 1, repairs_used: site.repairsUsed ?? 0 })
			);
		}
		if (site.bindingRepair) {
			mkdirSync(join(siteDir, "05-design-system", "site-design"), { recursive: true });
			writeFileSync(
				join(siteDir, "05-design-system", "site-design", "binding-repair.json"),
				JSON.stringify(site.bindingRepair)
			);
		}
		if (site.reviewRequest) {
			mkdirSync(join(siteDir, "05-design-system"), { recursive: true });
			writeFileSync(
				join(siteDir, "05-design-system", "design-review-request.json"),
				JSON.stringify(site.reviewRequest)
			);
		}
	}
	return root;
}

// The directions gate requires one idea per sitemap page kind, so the
// fixture derives kinds from the same pages each site's sitemap gets.
function ideaMap(pages: typeof SITEMAP_PAGES, index: number): Record<string, string> {
	return Object.fromEntries(
		[...new Set(pages.map((p) => p.page_kind))].map((kind) => [kind, `${kind}-idea-${index}`])
	);
}

function writeDirections(root: string, sites: Record<string, FixtureSite>): void {
	writeFileSync(
		join(root, "00-network", "homepage-directions.json"),
		JSON.stringify(
			Object.entries(sites).map(([site_id, site], i) => ({
				site_id,
				direction: `direction-${i}`,
				kinds: ideaMap(site.sitemapPages ?? SITEMAP_PAGES, i),
			}))
		)
	);
}

function run(networkId: string, root: string, env: Record<string, string> = {}): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, networkId, "--root", root], {
		encoding: "utf8",
		env: { ...process.env, ...env },
	});
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

function handoffs(root: string): string[] {
	const dir = join(root, "00-network", "homepage-design-handoffs");
	return existsSync(dir) ? readdirSync(dir) : [];
}

function readHandoff(root: string, name: string): Record<string, unknown> {
	return JSON.parse(
		readFileSync(join(root, "00-network", "homepage-design-handoffs", name), "utf8")
	) as Record<string, unknown>;
}

function spec(root: string, siteId: string): Record<string, unknown> {
	return loadYaml(
		readFileSync(join(root, "00-network", "homepage-design-specs", siteId + ".yaml"), "utf8")
	) as Record<string, unknown>;
}

function sha256File(path: string): string {
	return createHash("sha256").update(readFileSync(path)).digest("hex");
}

describe("design-prep classification", () => {
	test("a new unbuilt site with full prerequisites gets a create unit starting cycle 1", () => {
		const root = fixtureNetwork({ "site-1": {} });
		const result = run("test-network", root);
		expect(result.status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(1);
		expect(emitted.revision).toBe(1);
		expect(emitted.repairs_used).toBe(0);
	});

	test("a built site with no package is never selected on its own", () => {
		// The update cycle reopened the site (baseline recorded), but it has no
		// design package; prep must skip it instead of emitting a create unit.
		const root = fixtureNetwork({ "site-1": { built: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("a saved homepage-only design is never treated as a package", () => {
		const root = fixtureNetwork({ "site-1": { hasHomepageDesign: true, built: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("missing home-display.json puts the site in needs_display_copy with no design handoff", () => {
		const root = fixtureNetwork({ "site-1": { homeDisplay: false } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const ledger = readFileSync(join(root, "00-network", "homepage-design-prep.json"), "utf8");
		expect(ledger).toContain("needs_display_copy");
	});

	test("a binding-repair naming missing: photo puts the site in needs_photo_gate", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true,
				bindingRepair: { site: "site-1", missing: "photo", binding: "{{photo.hero}}" },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		const ledger = readFileSync(join(root, "00-network", "homepage-design-prep.json"), "utf8");
		expect(ledger).toContain("needs_photo_gate");
	});

	test("an unchanged package with no triggers emits zero handoffs", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("an operator-named site gets a new cycle even with a saved package", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, cycle: 2, revision: 3, repairsUsed: 1 } }, { operatorNamed: ["site-1"] });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.route).toBe("default");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(3);
		expect(emitted.repairs_used).toBe(0);
		expect(emitted.repair).toBeUndefined();
	});

	test("an operator-named built site with no package starts cycle 1", () => {
		const root = fixtureNetwork({ "site-1": { built: true } }, { operatorNamed: ["site-1"] });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(spec(root, "site-1").cycle).toBe(1);
	});

	test("a stale handoff for a site with no emitted unit is pruned", () => {
		// A.F1 realistic source: phase re-entry after a completed design run.
		// runBatchPhase dispatches every .json in the handoff dir, so a file
		// left by the earlier run redispatches an unchanged site's paid unit.
		const root = fixtureNetwork({ "site-1": { hasPackage: true } });
		mkdirSync(join(root, "00-network", "homepage-design-handoffs"), { recursive: true });
		writeFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "{}");
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toEqual([]);
	});

	test("the spec carries the site's client_link_placement", () => {
		const root = fixtureNetwork({ "site-1": { clientLinkPlacement: "rank" } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(spec(root, "site-1").client_link_placement).toBe("rank");
	});

	test("the spec carries the site's drawn contact profile (contact-form-profiles criterion 6)", () => {
		const root = fixtureNetwork({ "site-1": {} });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const emitted = spec(root, "site-1").contact_profile as {
			field_profile: string;
			layout: string;
			fields: Array<{ id: string; label: string; type: string; required: boolean }>;
		};
		expect(emitted.field_profile).toBe("standard");
		expect(emitted.layout).toBe("two-column");
		expect(emitted.fields.map((field) => field.id)).toEqual(["name", "email", "phone", "message"]);
		expect(emitted.fields.find((field) => field.id === "phone")?.required).toBe(false);
	});
});

describe("design-prep renderer upgrade intent", () => {
	test("an admitted below-floor site is listed at RENDERER_VERSION and its chrome migrated", () => {
		// Criterion 1: built roots-shape site admitted for redesign gets listed
		// at the current renderer and its chrome.json carries nav_routes equal
		// to its section roots in sitemap order with its existing labels.
		const labels = { "/furnace-repair": "Furnace Repair", "/about": "Our Team" };
		const root = fixtureNetwork(
			{
				"site-1": { built: true, builtVersion: "1.11.3", chrome: { nav_labels: labels } },
				"site-2": { chrome: { nav_labels: { "/furnace-repair": "Hvac", "/about": "About Us" } } },
			},
			{ operatorNamed: ["site-1"] },
		);
		const before = readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8");
		const result = run("test-network", root);
		expect(result.status, result.out).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.to_version).toBe(RENDERER_VERSION);
		expect(pin.site_ids).toEqual(["site-1"]);
		// site-1: migrated, labels unchanged, sitemap order.
		const migrated = JSON.parse(readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8"));
		expect(migrated.nav_routes).toEqual(SITEMAP_ROOTS);
		expect(migrated.nav_labels).toEqual(labels);
		expect(before).not.toContain("nav_routes");
		// Both consumers of chrome.json accept it: the gate's parse under the
		// routes rule and check-site-design's own chrome path (site-dist's
		// loadSiteInputs, which parseChromeJson's under {kind:'routes'}).
		expect(() => parseChromeJson(migrated, "site-1", { kind: "routes", sitemap: SITEMAP_PAGES })).not.toThrow();
		expect(loadSiteInputs(join(root, "site-1"), "site-1", "https://site-1.example", null).chrome?.nav_routes).toEqual(SITEMAP_ROOTS);
		// Criterion 2: the never-built admitted site is migrated the same way
		// and is not listed.
		const migrated2 = JSON.parse(readFileSync(join(root, "site-2", "04-content", "chrome.json"), "utf8"));
		expect(migrated2.nav_routes).toEqual(SITEMAP_ROOTS);
		expect(migrated2.nav_labels).toEqual({ "/furnace-repair": "Hvac", "/about": "About Us" });
		expect(pin.site_ids).not.toContain("site-2");
		// The emitted spec still names the chrome input path; no spec shape change.
		expect(spec(root, "site-1").chrome_path).toBe("04-content/chrome.json");
	});

	test("a run whose only admissions are never-built emits an empty site_ids", () => {
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} });
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.to_version).toBe(RENDERER_VERSION);
		expect(pin.site_ids).toEqual([]);
	});

	test("an unadmitted package site at or above the floor is unlisted, chrome and resolution unchanged", async () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, built: true, builtVersion: "1.12.0" } });
		const chromeBefore = readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8");
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual([]);
		expect(readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8")).toBe(chromeBefore);
		expect(await resolveRendererVersion({ siteRoot: join(root, "site-1"), siteId: "site-1" })).toBe("1.12.0");
	});

	test("an unadmitted packaged site keeps its pin whatever its version", () => {
		// contact-form-profiles criterion 7: only an emitted design unit selects
		// a site for upgrade; a package on disk alone never does — not below the
		// package floor and not below the current renderer.
		const root = fixtureNetwork({ "site-1": { hasPackage: true, built: true, builtVersion: "1.11.3" }, "site-2": { hasPackage: true, built: true, builtVersion: RENDERER_VERSION } });
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual([]);
	});

	test("an admitted site pinned below RENDERER_VERSION is listed for upgrade", () => {
		// contact-form-profiles criterion 7: a redesigned package must build
		// through the renderer whose contract its new package satisfies.
		const root = fixtureNetwork(
			{ "site-1": { hasPackage: true, built: true, builtVersion: "1.12.1" } },
			{ operatorNamed: ["site-1"] },
		);
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.to_version).toBe(RENDERER_VERSION);
		expect(pin.site_ids).toEqual(["site-1"]);
	});

	test("a plan-only run leaves an existing renderer-upgrade.json byte-identical and absent stays absent", () => {
		const root = fixtureNetwork({ "site-1": {} }, { directions: false });
		const seeded = JSON.stringify({ to_version: "1.12.0", site_ids: ["site-9"], note: "hand-seeded" }, null, 2) + "\n";
		writeFileSync(join(root, "00-network", "renderer-upgrade.json"), seeded);
		expect(run("test-network", root).status).toBe(0);
		expect(sha256File(join(root, "00-network", "renderer-upgrade.json"))).toBe(sha256File(join(root, "00-network", "renderer-upgrade.json")));
		expect(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8")).toBe(seeded);
		const root2 = fixtureNetwork({ "site-1": {} }, { directions: false });
		expect(run("test-network", root2).status).toBe(0);
		expect(existsSync(join(root2, "00-network", "renderer-upgrade.json"))).toBe(false);
	});

	test("every roots-shape chrome migrates to a routes-parseable selection", () => {
		// Criterion 5 invariant: under strict roots-parse eligibility the
		// routes rule cannot refuse the emitted doc — nav_routes is exactly the
		// section roots (unique, in-sitemap, non-noindex by construction) and
		// nav_labels already covers exactly that set. Each row is a chrome that
		// parses under the roots rule; each must parse under routes after the
		// mechanical migration the product performs.
		const roots = sectionRoots(SITEMAP_PAGES, "partner_business").map((root) => root.route);
		expect(roots).toEqual(SITEMAP_ROOTS);
		const cases: Record<string, unknown>[] = [
			chromeDoc("site-1"),
			// nav_labels in the opposite key order — roots parse is order-blind,
			// the migration must emit sitemap order regardless.
			chromeDoc("site-1", { nav_labels: { "/about": "About", "/furnace-repair": "Repair" } }),
			chromeDoc("site-1", { nav_labels: { "/furnace-repair": "x".repeat(22), "/about": "a" } }),
		];
		for (const doc of cases) {
			expect(() => parseChromeJson(doc, "site-1", { kind: "roots", routes: roots })).not.toThrow();
			const migrated = { ...doc, nav_routes: roots };
			expect(() => parseChromeJson(migrated, "site-1", { kind: "routes", sitemap: SITEMAP_PAGES })).not.toThrow();
		}
		// And a roots-shape file migrated end-to-end: label key order reversed
		// still yields nav_routes in sitemap order.
		const root = fixtureNetwork(
			{ "site-1": { built: true, builtVersion: "1.11.3", chrome: { nav_labels: { "/about": "About", "/furnace-repair": "Repair" } } } },
			{ operatorNamed: ["site-1"] },
		);
		expect(run("test-network", root).status).toBe(0);
		const migrated = JSON.parse(readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8"));
		expect(migrated.nav_routes).toEqual(SITEMAP_ROOTS);
	});
});

describe("design-prep directions revalidation", () => {
	test("a non-string direction produces collected violations and a repair handoff", () => {
		const root: string = fixtureNetwork({ "site-1": {} }, {
			directions: [{
				site_id: "site-1",
				direction: 42,
				kinds: ideaMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 0),
			}],
		});
		try {
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root)).toEqual(["network-plan.json"]);
			const plan: Record<string, unknown> = readHandoff(root, "network-plan.json");
			const carried: string[] = (plan.inputs as { directions_violations: string[] }).directions_violations;
			expect(carried).toHaveLength(2);
			const directionsPath: string = join(root, "00-network", "homepage-directions.json");
			const gate: ReturnType<typeof spawnSync> = spawnSync(
				"bun", [GATE, directionsPath, join(root, "network.json"), root], { encoding: "utf8" }
			);
			expect(gate.status).toBe(1);
			const reported: string[] = String(gate.stderr).trim().split("\n")
				.map((line: string): string => line.slice(directionsPath.length + 2));
			expect(reported).toEqual(carried);
		} finally {
			rmSync(root, { recursive: true });
		}
	});

	test("an existing directions file that fails the gate goes back to one network-plan unit carrying the violations", () => {
		// C1/C4: prep validated existence only, so an old-contract file missing
		// a per-kind idea flowed into every site spec as kinds: {}.
		const root = fixtureNetwork(
			{ "site-1": {}, "site-2": {} },
			{
				directions: [
					{ site_id: "site-1", direction: "direction-0", kinds: { home: "idea-0", about: "about-idea-0" } },
					{ site_id: "site-2", direction: "direction-1", kinds: { home: "idea-1" } },
				],
				plant: { "site-1.json": "{}" },
			}
		);
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toEqual(["network-plan.json"]);
		const plan = readHandoff(root, "network-plan.json");
		const inputs = plan.inputs as Record<string, unknown>;
		const violations = inputs.directions_violations as string[];
		expect(Array.isArray(violations)).toBe(true);
		expect(violations.length).toBeGreaterThan(0);
		expect(violations.join("\n")).toContain("about");
		const items = (plan.work as { items: { path: string }[] }).items;
		expect(items[0].path).toContain("homepage-directions.json");
		const specs = readdirSync(join(root, "00-network", "homepage-design-specs"));
		expect(specs).toEqual(["network-plan.yaml"]);
		const planSpec = loadYaml(
			readFileSync(join(root, "00-network", "homepage-design-specs", "network-plan.yaml"), "utf8")
		) as Record<string, unknown>;
		expect(planSpec.violations).toEqual(violations);
	});

	test("a valid directions file still emits site specs carrying its per-kind ideas verbatim", () => {
		// C2/C4: the happy path is unchanged — each site spec's kinds equal the
		// file's ideas, never an empty default, covering every sitemap kind.
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} });
		expect(run("test-network", root).status).toBe(0);
		const file = JSON.parse(
			readFileSync(join(root, "00-network", "homepage-directions.json"), "utf8")
		) as { site_id: string; direction: string; kinds: Record<string, string> }[];
		for (const entry of file) {
			expect(handoffs(root)).toContain(entry.site_id + ".json");
			const emitted = spec(root, entry.site_id);
			expect(emitted.direction).toBe(entry.direction);
			expect(emitted.kinds).toEqual(entry.kinds);
			const sitemapKinds = [
				...new Set(
					(JSON.parse(readFileSync(join(root, entry.site_id, "03-ia", "sitemap.json"), "utf8")) as { pages: { page_kind: string }[] }).pages.map(
						(p) => p.page_kind
					)
				),
			].sort();
			expect(Object.keys(emitted.kinds as object).sort()).toEqual(sitemapKinds);
		}
	});

	test("the gate CLI and design-prep report the same violations for the same file", () => {
		// C3/D1: two violations from different check stages pin the collected
		// list — a fail-fast refactor drops the second one.
		const directions = [
			{ site_id: "site-1", direction: "shared direction", kinds: ideaMap(SITEMAP_PAGES, 0) },
			{ site_id: "site-2", direction: "shared direction", kinds: ideaMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 1) },
		];
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, { directions });
		expect(run("test-network", root).status).toBe(0);
		const plan = readHandoff(root, "network-plan.json");
		const carried = (plan.inputs as Record<string, unknown>).directions_violations as string[];
		const directionsPath = join(root, "00-network", "homepage-directions.json");
		const gate = spawnSync("bun", [GATE, directionsPath, join(root, "network.json"), root], { encoding: "utf8" });
		expect(gate.status).toBe(1);
		const reported = `${gate.stderr ?? ""}`
			.split("\n")
			.filter((line) => line.length > 0)
			.map((line) => line.slice(directionsPath.length + 2));
		expect(carried.length).toBe(2);
		expect(reported).toEqual(carried);
	});
});

describe("design-prep repair bound", () => {
	test("a review request after the one cycle repair reports blocked, whatever the revision", () => {
		// The revision bumped twice since the spent repair; the bound reads
		// repairs_used within the cycle, not the revision number.
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, revision: 4, repairsUsed: 1, reviewRequest: { reasons: ["still similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const blocked = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"));
		expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
	});

	test("a first review request emits a repair unit keeping the cycle with reasons", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 1, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
		expect(handoff.inputs.repair.kind).toBe("design");
		expect(handoff.inputs.repair.items).toContain("too similar to site-2");
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(2);
		expect(emitted.revision).toBe(2);
		expect(emitted.repairs_used).toBe(1);
		expect((emitted.repair as { reasons?: string[] } | undefined)?.reasons).toEqual(["too similar to site-2"]);
	});
});

// design-attempt-identity (Q2): plan and site handoff ids carry a generation
// / cycle+revision so a new design generation never reuses a DONE log path,
// while identical outstanding work keeps its id. The DONE evidence a raised
// id must clear lives under the spec root (TAMDOMA_TEST_SPEC_ROOT), resolved
// through the same resolveRepoPathField pretool's log-collision guard uses.
describe("design-prep attempt identities", () => {
	const NETWORK = "attempt-network";

	function designLogRel(networkId: string, handoffId: string): string {
		return join(
			"workspaces", "seo", "satellite-network", networkId, "design-logs", handoffId + ".md"
		);
	}

	function seedDoneLog(specRoot: string, networkId: string, handoffId: string, frontmatter = "result: DONE\n"): void {
		const file = join(specRoot, designLogRel(networkId, handoffId));
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, `---\nskill: design-satellite-homepage\n${frontmatter}---\n\n# log\n`);
	}

	function handoff(root: string, name: string): { id: string; outputs: { log_path: string } } {
		return JSON.parse(
			readFileSync(join(root, "00-network", "homepage-design-handoffs", name), "utf8")
		);
	}

	// Seats the same blueprint state chain-design-close.test.ts uses so the
	// real pretool-skill admission reaches (and passes) every rule before and
	// after the log-collision check for the emitted blueprint handoff.
	function seatPretoolFixture(root: string): void {
		mkdirSync(join(root, ".claude", "workspaces", "seo", "blueprints"), { recursive: true });
		copyFileSync(
			join(REPO_ROOT, ".claude", "workspaces", "seo", "blueprints", "satellite-network-v2.md"),
			join(root, ".claude", "workspaces", "seo", "blueprints", "satellite-network-v2.md")
		);
		writeFileSync(
			join(root, ".claude", "workspaces", "seo", "manifest.yaml"),
			"name: seo\nscope: named\ndefault_artifact_root: seo/\ndefault_planning_root: .spec/workspaces/seo/\n"
		);
		// The admission rules load their schemas from the fixture checkout.
		mkdirSync(join(root, ".claude", "schemas"), { recursive: true });
		for (const schema of ["resume-state.schema.yaml", "state-workspace.schema.yaml", "operator-invariant.schema.yaml"]) {
			copyFileSync(
				join(REPO_ROOT, ".claude", "schemas", schema),
				join(root, ".claude", "schemas", schema)
			);
		}
		mkdirSync(join(root, ".claude", "skills", "design-satellite-homepage"), { recursive: true });
		writeFileSync(
			join(root, ".claude", "skills", "design-satellite-homepage", "SKILL.md"),
			[
				"---",
				"name: design-satellite-homepage",
				"description: fixture skill",
				"argument-kind: handoff",
				"output-type: log",
				"context: fork",
				"model: claude-opus-5-5",
				"effort: medium",
				"---",
				"# t",
				""
			].join("\n")
		);
	}

	function seatWorkspaceState(specRoot: string): void {
		mkdirSync(specRoot, { recursive: true });
		writeFileSync(join(specRoot, "config.md"), "---\nmode: direct\n---\n\n# Config\n");
		const rootState = join(specRoot, "orchestrator", "state.md");
		mkdirSync(dirname(rootState), { recursive: true });
		writeFileSync(rootState, "---\nmode: direct\nworkspace: seo\n---\n\n# Root State\n");
		const wsState = join(specRoot, "workspaces", "seo", "orchestrator", "state.md");
		mkdirSync(dirname(wsState), { recursive: true });
		writeFileSync(wsState, [
			"---",
			"mode: blueprint",
			"blueprint: satellite-network-v2",
			"phase: network-homepage-design",
			"current_phase_index: 9",
			"phase_entered_at: " + Date.now(),
			"blueprint_bindings:",
			"  network_id: " + NETWORK,
			"selected_extension_ids: []",
			"---",
			"",
			"# Fixture State",
			""
		].join("\n"));
	}

	// Runs the real admission hook on an emitted handoff file copied under the
	// fixture spec root (absolute tool_input.args resolve repo-root-relative).
	function admitPretool(root: string, specRoot: string, emittedHandoffPath: string): { status: number; out: string } {
		const specHandoffRel = join("handoffs", emittedHandoffPath.replace(/\//g, "-"));
		const specHandoffAbs = join(specRoot, specHandoffRel);
		mkdirSync(dirname(specHandoffAbs), { recursive: true });
		copyFileSync(emittedHandoffPath, specHandoffAbs);
		const result = spawnSync("bun", [PRETOOL_SCRIPT], {
			cwd: root,
			input: JSON.stringify({
				tool_name: "Skill",
				tool_input: { skill: "design-satellite-homepage", args: "/.spec/" + specHandoffRel.replace(/\\/g, "/") },
				session_id: "sess-attempt-identity",
				tool_use_id: "tu-attempt-" + emittedHandoffPath,
			}),
			encoding: "utf8",
			timeout: 30000,
			env: {
				...process.env,
				CLAUDE_PROJECT_DIR: root,
				TAMDOMA_TEST_SPEC_ROOT: specRoot,
				TAMDOMA_TEST_MODE: "true",
			},
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	test("a DONE plan-1 log raises the generation and legacy DONE site logs get cycle+revision ids pretool accepts", () => {
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, { directions: false });
		const specRoot = join(root, ".spec");
		seatPretoolFixture(root);
		seatWorkspaceState(specRoot);
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };

		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-plan-1");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-plan-2");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-site-1-1", "status: success\n");
		seedDoneLog(specRoot, NETWORK, "homepage-design-" + NETWORK + "-site-2-1", "status: partial\n");

		// Plan admission: every DONE generation path raises the counter, so the
		// emitted plan handoff lands at plan-3 with generation 3 in the spec.
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		const plan = handoff(root, "network-plan.json");
		expect(plan.id).toBe("homepage-design-" + NETWORK + "-plan-3");
		expect(plan.outputs.log_path.endsWith("homepage-design-" + NETWORK + "-plan-3.md")).toBe(true);
		expect(existsSync(join(specRoot, plan.outputs.log_path.replace(/^\.spec\//, "")))).toBe(false);
		const planSpec = loadYaml(
			readFileSync(join(root, "00-network", "homepage-design-specs", "network-plan.yaml"), "utf8")
		) as Record<string, unknown>;
		expect(planSpec.generation).toBe(3);

		// Outstanding plan: a no-change rerun reuses the same id and log path.
		const firstPlan = readFileSync(join(root, "00-network", "homepage-design-handoffs", "network-plan.json"), "utf8");
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readFileSync(join(root, "00-network", "homepage-design-handoffs", "network-plan.json"), "utf8")).toBe(firstPlan);

		const planAdmission = admitPretool(root, specRoot, join(root, "00-network", "homepage-design-handoffs", "network-plan.json"));
		expect(planAdmission.status, planAdmission.out).toBe(0);

		// Site admission: legacy DONE logs at revision 1 never meet the new
		// cycle+revision ids, and a rerun is byte-identical while outstanding.
		writeDirections(root, { "site-1": {}, "site-2": {} });
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		const site1 = handoff(root, "site-1.json");
		const site2 = handoff(root, "site-2.json");
		expect(site1.id).toBe("homepage-design-" + NETWORK + "-site-1-c1-r1");
		expect(site2.id).toBe("homepage-design-" + NETWORK + "-site-2-c1-r1");
		for (const emitted of [site1, site2]) {
			expect(existsSync(join(specRoot, emitted.outputs.log_path.replace(/^\.spec\//, "")))).toBe(false);
		}
		const site1Bytes = readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8");
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8")).toBe(site1Bytes);

		for (const file of ["site-1.json", "site-2.json"]) {
			const admission = admitPretool(root, specRoot, join(root, "00-network", "homepage-design-handoffs", file));
			expect(admission.status, `${file}: ${admission.out}`).toBe(0);
		}
	});

	test("a site create on a legacy design, a redesign and a repair each emit a new id", () => {
		const ids = new Set<string>();
		const root = fixtureNetwork({ "site-1": { hasHomepageDesign: true, revision: 1 } });
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Operator redesign: new cycle, revision continues — id differs again.
		mkdirSync(join(root, "site-1", "05-design-system", "site-design"), { recursive: true });
		writeFileSync(
			join(root, "site-1", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0 })
		);
		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: ["site-1"] })
		);
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Repair inside the redesigned cycle: revision 3 — a third distinct id.
		writeFileSync(
			join(root, "site-1", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 2, revision: 2, repairs_used: 0 })
		);
		writeFileSync(
			join(root, "site-1", "05-design-system", "design-review-request.json"),
			JSON.stringify({ reasons: ["same hero as site-9"] })
		);
		expect(run("test-network", root).status).toBe(0);
		ids.add(handoff(root, "site-1.json").id);

		// Every earlier id of that site must differ: the create id must not
		// collide with the legacy `homepage-design-<net>-<site>-1` spelling and
		// all three emitted ids are pairwise distinct.
		expect(ids.has("homepage-design-test-network-site-1-1")).toBe(false);
		expect(ids).toEqual(new Set([
			"homepage-design-test-network-site-1-c1-r1",
			"homepage-design-test-network-site-1-c2-r2",
			"homepage-design-test-network-site-1-c2-r3",
		]));
	});
});
