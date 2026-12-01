import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { copyFileSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { load as loadYaml } from "js-yaml";
import { parseChromeJson, sectionRoots } from "../../_shared/libraries/chrome-copy";
import { RENDERER_VERSION, resolveRendererVersion } from "../../dev-render-satellite/scripts/render-sites";
import { loadSiteInputs } from "../../dev-render-satellite/scripts/site-dist";
import { mergeBlockedVarietyRows } from "../../test-audit-satellite-network/scripts/verify-rendered-review";
import { CONTACT_FIELD_PROFILES, type ContactPair } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";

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
	/** repair_cycle_id written into the package manifest; undefined writes the
	 * key absent (a pre-walk manifest). */
	repairCycleId?: string | null;
	bindingRepair?: object;
	reviewRequest?: object;
	/** false writes no 04-content/home-display.json; an object overrides the
	 * default sidecar's headline text and line texts */
	homeDisplay?: boolean | { headline?: string; lines?: string[] };
	/** custom bytes for templates/home.html under a package fixture; false
	 * declares the template in the manifest but leaves the file absent */
	homeTemplate?: string | false;
	/** custom bytes for chrome.html under a package fixture */
	packageChrome?: string;
	/** write 04-content/link-plan.json with this site_placement */
	clientLinkPlacement?: "footer" | "rank" | "home";
	/** write 07-build/build-record.json pinned at builtVersion (default 1.11.3) */
	built?: boolean;
	builtVersion?: string;
	/** chrome.json overrides; false writes no file; default roots-shape */
	chrome?: { nav_labels?: Record<string, string>; nav_routes?: string[] } | false;
	sitemapPages?: typeof SITEMAP_PAGES;
	/** raw bytes for a planted 00-network/display-copy-handoffs/<site>.json */
	displayCopyHandoff?: string;
	/** business_name written into 01-persona/persona.json */
	personaName?: string;
	/** plan-inputs.json record beside the package; 'absent' writes none,
	 * 'mismatch' writes a record the current inputs differ from. Default a
	 * record matching the fixture's current inputs. */
	planInputs?: { site_name?: string; page_paths?: string[] } | 'absent' | 'mismatch';
}

function fixtureNetwork(
	sites: Record<string, FixtureSite>,
	opts: { operatorNamed?: string[]; operatorReasons?: unknown; directions?: boolean | unknown[]; plant?: Record<string, string>; upgradeFile?: string } = {}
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
			JSON.stringify({
				operator_named_sites: opts.operatorNamed,
				operator_reasons: "operatorReasons" in opts
					? opts.operatorReasons
					: Object.fromEntries(opts.operatorNamed.map((siteId) => [siteId, "operator reason for " + siteId])),
			})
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
	if (opts.upgradeFile !== undefined) {
		writeFileSync(join(root, "00-network", "renderer-upgrade.json"), opts.upgradeFile);
	}
	for (const [siteId, site] of Object.entries(sites)) {
		const siteDir = join(root, siteId);
		mkdirSync(join(siteDir, "04-content", "pages"), { recursive: true });
		writeFileSync(join(siteDir, "04-content", "pages", "home.md"), "---\nslug: home\ntitle: Home\nmeta_description: Fixture meta.\n---\n\nbody\n");
		writeFileSync(join(siteDir, "04-content", "weave-manifest.json"), JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			placed_dilutor_urls: [],
			pages: [{ slug: "home", kind: "home", links: [] }],
		}));
		mkdirSync(join(siteDir, "06-images"), { recursive: true });
		writeFileSync(join(siteDir, "06-images", "photos.json"), "{}");
		mkdirSync(join(siteDir, "01-persona"), { recursive: true });
		writeFileSync(join(siteDir, "01-persona", "persona.json"), JSON.stringify(
			site.personaName === undefined ? {} : { business_name: site.personaName }
		));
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
			const display = typeof site.homeDisplay === "object" && site.homeDisplay !== null ? site.homeDisplay : {};
			writeFileSync(join(siteDir, "04-content", "home-display.json"), JSON.stringify({
				schema_version: 1,
				headline: { text: display.headline ?? siteId + " display headline", claims: [] },
				lines: (display.lines ?? []).map((text) => ({ text, claims: [] })),
			}));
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
			mkdirSync(join(designDir, "templates"), { recursive: true });
			writeFileSync(
				join(designDir, "manifest.json"),
				JSON.stringify({
					manifest_version: 2,
					cycle: site.cycle ?? 1,
					revision: site.revision ?? 1,
					repairs_used: site.repairsUsed ?? 0,
					...(site.repairCycleId === undefined ? {} : { repair_cycle_id: site.repairCycleId }),
					theme_mode: "light",
					direction: "fixture direction",
					palette: {},
					fonts: [],
					acceptance: null,
					templates: { home: "templates/home.html" },
					chrome: "chrome.html",
					stylesheet: "site.css",
					logo: "logo.svg",
					mark: "mark.svg",
				})
			);
			writeFileSync(join(designDir, "chrome.html"), site.packageChrome ?? `<html><body><header>${siteId} fixture header</header>{{{body}}}</body></html>\n`);
			writeFileSync(join(designDir, "site.css"), `/* ${siteId} */\n`);
			writeFileSync(join(designDir, "logo.svg"), '<svg viewBox="0 0 1 1"></svg>\n');
			writeFileSync(join(designDir, "mark.svg"), '<svg viewBox="0 0 1 1"></svg>\n');
			if (site.homeTemplate !== false) {
				writeFileSync(
					join(designDir, "templates", "home.html"),
					site.homeTemplate ?? "<main>{{page.title}}{{{display.lines}}}{{{body}}}</main>"
				);
			}
			if (site.planInputs !== 'absent') {
				const currentPaths = (site.sitemapPages ?? SITEMAP_PAGES).map((page) => page.url_path).sort();
				const record = site.planInputs === 'mismatch'
					? { site_name: 'Someone Else ' + siteId, page_paths: ['/elsewhere'] }
					: {
						site_name: site.planInputs?.site_name ?? site.personaName ?? null,
						page_paths: site.planInputs?.page_paths ?? currentPaths,
					};
				writeFileSync(join(designDir, 'plan-inputs.json'), JSON.stringify({
					_schema_version: '1.0.0',
					...record,
				}, null, 2));
			}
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
		if (site.displayCopyHandoff !== undefined) {
			mkdirSync(join(root, "00-network", "display-copy-handoffs"), { recursive: true });
			writeFileSync(join(root, "00-network", "display-copy-handoffs", siteId + ".json"), site.displayCopyHandoff);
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

const LOCKUP_VALUES = ["integrated", "separate"] as const;
const PINNING_VALUES = ["sticky", "static"] as const;
const ARRANGEMENT_VALUES = ["one-column", "two-column", "grid", "stepped", "split"] as const;

function arrangementMap(pages: typeof SITEMAP_PAGES, index: number): Record<string, string> {
	return Object.fromEntries(
		[...new Set(pages.map((p) => p.page_kind))].map((kind, kindIndex) => [
			kind,
			ARRANGEMENT_VALUES[(index + kindIndex) % ARRANGEMENT_VALUES.length],
		])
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
				arrangements: arrangementMap(site.sitemapPages ?? SITEMAP_PAGES, i),
				lockup: LOCKUP_VALUES[i % LOCKUP_VALUES.length],
				pinning: PINNING_VALUES[i % PINNING_VALUES.length],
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

	test("contact-forms-take-a-message criterion 4: the spec resolves a recorded no-message contact pair", () => {
		const recorded: ContactPair = { field_profile: "callback", layout: "stacked" };
		const profile = CONTACT_FIELD_PROFILES.find((entry) => entry.id === recorded.field_profile);
		expect(profile?.fields.some((field) => field.id === "message")).toBe(false);
		const sitemapPages = SITEMAP_PAGES.map((page) =>
			page.page_kind === "contact" ? { ...page, contact_pair: recorded } : page);
		const root = fixtureNetwork({ "site-1": { sitemapPages } });
		try {
			const result = run("test-network", root);
			expect(result.status, result.out).toBe(0);
			expect(spec(root, "site-1").contact_profile).toEqual({ ...recorded, fields: profile!.fields });
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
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

	test("an unadmitted packaged site below the current version is listed; at the current version it stays unlisted", async () => {
		// home-rebind-repair criterion 1: the package plus a below-current build
		// record selects the site without an emitted unit; a site at the current
		// version is never listed and its chrome stays untouched.
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, built: true, builtVersion: "1.15.0" },
			"site-2": { hasPackage: true, built: true, builtVersion: RENDERER_VERSION },
		});
		const chromeBefore = readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8");
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual(["site-1"]);
		expect(readFileSync(join(root, "site-1", "04-content", "chrome.json"), "utf8")).toBe(chromeBefore);
		expect(await resolveRendererVersion({ siteRoot: join(root, "site-1"), siteId: "site-1" })).toBe("1.15.0");
	});

	test("a built site with no package is never listed however far its pin trails", () => {
		// home-rebind-repair criterion 1: pooled sites (build pinned below the
		// package floor, no package) are excluded — admission needs the package,
		// not only an old build record.
		const root = fixtureNetwork({
			"site-1": { built: true, builtVersion: "1.11.3" },
			"site-2": { hasPackage: true, built: true, builtVersion: "1.11.3" },
		});
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual(["site-2"]);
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

	test("a zero-admission rerun keeps pending members and resolves them to the upgrade target", async () => {
		// rerun-state criterion 2 (issue #499): a prep rerun after repairs
		// rewrote renderer-upgrade.json with no sites, so build would render
		// nav_routes chrome on the old pinned renderer. Members with a build
		// record still below the target survive a run that admits nothing;
		// members no longer configured, with a missing record, or already at
		// the target drop out, in one reconcile.
		const seeded = {
			to_version: RENDERER_VERSION,
			site_ids: ["site-1", "site-5", "site-2", "site-3"],
			note: "extra fields tolerated",
		};
		const root = fixtureNetwork({
			// below target, still configured, not admitted: kept
			"site-1": { hasPackage: true, built: true, builtVersion: "1.11.3" },
			// already at the target: dropped
			"site-2": { hasPackage: true, built: true, builtVersion: RENDERER_VERSION },
			// configured but its build record vanished: dropped
			"site-3": { hasPackage: true },
			// state admission now derives the set: site-4's package plus
			// below-target build record lists it without a prior membership
			"site-4": { hasPackage: true, built: true, builtVersion: "1.12.1" },
			// (site-5 is seeded in the file but absent from config: dropped)
		}, { upgradeFile: JSON.stringify(seeded) });
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.to_version).toBe(RENDERER_VERSION);
		expect(pin.site_ids).toEqual(["site-1", "site-4"]);
		expect(await resolveRendererVersion({
			siteRoot: join(root, "site-1"),
			siteId: "site-1",
			upgrade: pin,
		})).toBe(RENDERER_VERSION);
	});

	test("a rerun derives pending members from state, not just the emitted units", () => {
		// rerun-state criterion 2 + home-rebind-repair criterion 1: site-2's
		// package plus below-target build record joins site-1's membership on
		// the first run; the operator admission changes nothing.
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, built: true, builtVersion: "1.11.3" },
			"site-2": { built: true, builtVersion: "1.12.1", hasPackage: true },
		}, {
			upgradeFile: JSON.stringify({ to_version: RENDERER_VERSION, site_ids: ["site-1"] }),
		});
		expect(run("test-network", root).status).toBe(0);
		let pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual(["site-1", "site-2"]);

		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: ["site-2"], operator_reasons: { "site-2": "operator reason for site-2" } })
		);
		expect(run("test-network", root).status).toBe(0);
		pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.site_ids).toEqual(["site-1", "site-2"]);
		expect(handoffs(root)).toContain("site-2.json");
	});

	test("a malformed renderer-upgrade.json halts prep naming its path", () => {
		// rerun-state criterion 2: the file is the only record that survives a
		// zero-unit rerun, so an unreadable or wrong-shape member list halts
		// instead of silently losing pending members. Shape is the consumer
		// rule: an object with string to_version and string-array site_ids.
		const bad = [
			"{not json",
			JSON.stringify(["site-1"]),
			JSON.stringify({ to_version: 1, site_ids: ["site-1"] }),
			JSON.stringify({ to_version: "1.12.0", site_ids: "site-1" }),
			JSON.stringify({ to_version: "1.12.0", site_ids: ["site-1", 2] }),
		];
		for (const bytes of bad) {
			const root = fixtureNetwork({ "site-1": {} }, { upgradeFile: bytes });
			const result = run("test-network", root);
			expect(result.status, JSON.stringify(bytes)).not.toBe(0);
			const upgradePath = join(root, "00-network", "renderer-upgrade.json");
			expect(result.out, JSON.stringify(bytes)).toContain(upgradePath);
			expect(readFileSync(upgradePath, "utf8")).toBe(bytes);
		}
	});
});

describe("design-prep directions revalidation", () => {
	test("a non-string direction produces collected violations and a repair handoff", () => {
		const root: string = fixtureNetwork({ "site-1": {} }, {
			directions: [{
				site_id: "site-1",
				direction: 42,
				kinds: ideaMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 0),
				arrangements: arrangementMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 0),
				lockup: "separate",
				pinning: "static",
			}],
		});
		try {
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root)).toEqual(["network-plan.json"]);
			const plan: Record<string, unknown> = readHandoff(root, "network-plan.json");
			const carried: string[] = (plan.inputs as { directions_violations: string[] }).directions_violations;
			// Three violations: the non-string direction, and the 'about' miss
			// produces both the missing-idea and missing-arrangement refusals.
			expect(carried).toHaveLength(3);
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
					{ site_id: "site-1", direction: "direction-0", kinds: { home: "idea-0", about: "about-idea-0" }, arrangements: { home: "grid", about: "stepped" }, lockup: "integrated", pinning: "sticky" },
					{ site_id: "site-2", direction: "direction-1", kinds: { home: "idea-1" }, arrangements: { home: "split" }, lockup: "separate", pinning: "static" },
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
		) as { site_id: string; direction: string; kinds: Record<string, string>; arrangements: Record<string, string> }[];
		for (const entry of file) {
			expect(handoffs(root)).toContain(entry.site_id + ".json");
			const emitted = spec(root, entry.site_id);
			expect(emitted.direction).toBe(entry.direction);
			expect(emitted.kinds).toEqual(entry.kinds);
			// kind-arrangement-spread criterion 4: design prep passes each
			// kind's declared arrangement into the site spec verbatim, beside
			// lockup and pinning and never as a layout token.
			expect(emitted.arrangements).toEqual(entry.arrangements);
			expect(emitted.layout).toBeUndefined();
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

	test("a stored file listing a site twice emits only the plan handoff carrying the repeat line, and a one-row repair proceeds", () => {
		// directions-repeat-refusal criterion 2: prep validates the stored
		// file on every run, so a repeat takes the same plan-repair route as
		// any directions violation, and the same line the gate prints appears
		// in directions_violations and the plan spec's violations. After the
		// repeat is cut to one row, the next run goes on to the site handoffs.
		const directions = [
			{ site_id: "site-1", direction: "direction-0", kinds: ideaMap(SITEMAP_PAGES, 0), arrangements: arrangementMap(SITEMAP_PAGES, 0), lockup: "integrated", pinning: "sticky" },
			{ site_id: "site-1", direction: "direction-1", kinds: ideaMap(SITEMAP_PAGES, 3), arrangements: arrangementMap(SITEMAP_PAGES, 3), lockup: "separate", pinning: "static" },
			{ site_id: "site-2", direction: "direction-2", kinds: ideaMap(SITEMAP_PAGES, 2), arrangements: arrangementMap(SITEMAP_PAGES, 2), lockup: "separate", pinning: "static" },
		];
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, { directions });
		try {
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root)).toEqual(["network-plan.json"]);
			const directionsPath = join(root, "00-network", "homepage-directions.json");
			const gate = spawnSync("bun", [GATE, directionsPath, join(root, "network.json"), root], { encoding: "utf8" });
			expect(gate.status).toBe(1);
			const repeatLine = String(gate.stderr ?? "").split("\n").find((line) => line.includes("site-1"));
			expect(repeatLine, String(gate.stderr)).toBeDefined();
			const bare = (repeatLine as string).slice(directionsPath.length + 2);
			expect(bare.toLowerCase()).toMatch(/one (complete )?row/);
			const plan = readHandoff(root, "network-plan.json");
			const carried = (plan.inputs as Record<string, unknown>).directions_violations as string[];
			expect(carried).toContain(bare);
			const planSpec = spec(root, "network-plan");
			expect(planSpec.violations).toEqual(carried);
			// Cutting the repeat to one row sends the next run on to the sites.
			writeDirections(root, { "site-1": {}, "site-2": {} });
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root)).toContain("site-1.json");
			expect(handoffs(root)).toContain("site-2.json");
		} finally {
			rmSync(root, { recursive: true });
		}
	});

	test("the gate CLI and design-prep report the same violations for the same file", () => {
		// C3/D1: two violations from different check stages pin the collected
		// list — a fail-fast refactor drops the second one.
		const directions = [
			{ site_id: "site-1", direction: "shared direction", kinds: ideaMap(SITEMAP_PAGES, 0), arrangements: arrangementMap(SITEMAP_PAGES, 0), lockup: "integrated", pinning: "sticky" },
			{ site_id: "site-2", direction: "shared direction", kinds: ideaMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 1), arrangements: arrangementMap(SITEMAP_PAGES.filter((p) => p.page_kind !== "about"), 1), lockup: "separate", pinning: "static" },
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
		// Three violations: the duplicate direction, and site-2's 'about' miss
		// produces both the missing-idea and missing-arrangement refusals.
		expect(carried.length).toBe(3);
		expect(reported).toEqual(carried);
	});
});

describe("design-prep repair bound", () => {
	test("the spec carries the site's declared lockup and pinning on a create unit", () => {
		const root = fixtureNetwork({ "site-1": {} });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const emitted = spec(root, "site-1");
		expect(emitted.lockup).toBe("integrated");
		expect(emitted.pinning).toBe("sticky");
	});

	test("the spec carries lockup and pinning on a repair unit", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 1, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		const emitted = spec(root, "site-1");
		expect((emitted.repair as { reasons?: string[] } | undefined)?.reasons).toEqual(["too similar to site-2"]);
		expect(emitted.lockup).toBe("integrated");
		expect(emitted.pinning).toBe("sticky");
	});

	test("directions without the fields send prep into plan repair, and a repaired file lets prep continue", () => {
		// kind-arrangement-spread criterion 3: a file whose only violation is
		// a missing arrangements map takes the same plan-repair route; repair
		// adds the values and keeps every direction and idea.
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, {
			directions: [
				{ site_id: "site-1", direction: "direction-0", kinds: ideaMap(SITEMAP_PAGES, 0) },
				{ site_id: "site-2", direction: "direction-1", kinds: ideaMap(SITEMAP_PAGES, 1) },
			],
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toEqual(["network-plan.json"]);
		const plan = readHandoff(root, "network-plan.json");
		const violations = (plan.inputs as Record<string, unknown>).directions_violations as string[];
		expect(violations.join("\n")).toContain("site-1");
		expect(violations.join("\n")).toContain("site-2");
		expect(violations.join("\n")).toContain("lockup");
		expect(violations.join("\n")).toContain("pinning");
		expect(violations.join("\n")).toContain("arrangements");
		// Repair adds only the fields; the next prep emits the site units.
		writeDirections(root, { "site-1": {}, "site-2": {} });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(handoffs(root)).toContain("site-2.json");
	});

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

// repair-allowance-per-walk: the one-design-repair allowance counts per walk
// (update cycle). A site whose repair was spent in an earlier cycle takes the
// repair in a new walk; the count binds only inside the walk that spent it.
describe("design-prep per-walk repair allowance", () => {
	const FIXTURE_CONTROL = join(REPO_ROOT, ".claude", "workspaces", "seo", "satellite-network", "test", "fixture-network");
	const SPEC_GATE = join(import.meta.dir, "..", "scripts", "check-design-instructions.ts");

	interface CycleSiteFixture {
		site_id: string;
		open: boolean;
	}

	// A ledger-shaped sandbox: the fixture artifact tree plus the control
	// ledger, built the way update-cycle.ts writes it — one cycle carrying
	// every site, each open or deployed. update_cycles: [] writes the
	// cycle-free ledger (no open cycle exists for any site).
	function ledgerSandbox(
		sites: Record<string, FixtureSite>,
		cycle: { cycle_id: string; sites: CycleSiteFixture[] } | null,
	): { sandbox: string; artifact: string } {
		const config: { network_id: string } = JSON.parse(readFileSync(join(FIXTURE_CONTROL, "control", "satellite-network-config.json"), "utf8"));
		const fixture: string = fixtureNetwork(sites);
		const sandbox: string = mkdtempSync(join(tmpdir(), "design-prep-perwalk-"));
		const artifact: string = join(sandbox, "seo", "satellite-network", config.network_id);
		const control: string = join(sandbox, ".spec", "workspaces", "seo", "satellite-network", config.network_id);
		mkdirSync(dirname(artifact), { recursive: true });
		renameSync(fixture, artifact);
		mkdirSync(control, { recursive: true });
		copyFileSync(join(FIXTURE_CONTROL, "control", "satellite-network-config.json"), join(control, "satellite-network-config.json"));
		writeFileSync(join(control, "ledger.json"), JSON.stringify({
			network_id: config.network_id,
			current_state: "building",
			sites: [],
			phase_log: [],
			update_cycles: cycle === null ? [] : [{
				cycle_id: cycle.cycle_id,
				opened_at: "2026-12-01T00:00:00Z",
				gate_intent: null,
				sites: cycle.sites.map((entry) => ({
					site_id: entry.site_id,
					state: entry.open ? "open" : "deployed",
					suggestions_sha256: "0".repeat(64),
					ideas: [],
					baseline_revision: "revision",
					baseline_dist_tree_hash: "0".repeat(64),
				})),
			}],
		}));
		return { sandbox, artifact };
	}

	function ledgerRun(sandbox: string, networkId: string): { status: number; out: string } {
		const result = spawnSync("bun", [SCRIPT, networkId], {
			cwd: sandbox,
			encoding: "utf8",
			env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, TAMDOMA_TEST_SPEC_ROOT: join(sandbox, ".spec") },
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	function ledgerNetworkId(): string {
		return (JSON.parse(readFileSync(join(FIXTURE_CONTROL, "control", "satellite-network-config.json"), "utf8")) as { network_id: string }).network_id;
	}

	const allOpen = (siteIds: string[]): CycleSiteFixture[] => siteIds.map((site_id) => ({ site_id, open: true }));
	const IDS = ["site-1", "site-2", "site-3", "site-4"];

	test("criterion 1: a repair spent before launch is re-served in a new walk, stamped with the open cycle id", () => {
		// #951: the manifest's repairs_used 1 was spent before launch, so no
		// repair_cycle_id exists; the open update cycle c2 re-serves the
		// repair instead of blocking the site.
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, repairsUsed: 1, reviewRequest: { reasons: ["same hero as site-2"] } },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			expect(handoffs(artifact)).toContain("site-1.json");
			const emitted = spec(artifact, "site-1") as { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown; repair?: { reasons?: string[] } };
			expect(emitted.repairs_used).toBe(1);
			expect(emitted.repair_cycle_id).toBe("c2");
			expect((emitted.repair as { reasons?: string[] } | undefined)?.reasons).toEqual(["same hero as site-2"]);
			const blocked = JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"));
			expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(false);
			const gate = spawnSync("bun", [SPEC_GATE, "--spec", join(artifact, "00-network", "homepage-design-specs", "site-1.yaml")], { encoding: "utf8" });
			expect(gate.status, (gate.stdout ?? "") + (gate.stderr ?? "")).toBe(0);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 1 variant: a manifest stamped in an earlier cycle is re-served the same way", () => {
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, repairsUsed: 1, repairCycleId: "c1", reviewRequest: { reasons: ["same hero as site-2"] } },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			expect(handoffs(artifact)).toContain("site-1.json");
			const emitted = spec(artifact, "site-1");
			expect(emitted.repairs_used).toBe(1);
			expect(emitted.repair_cycle_id).toBe("c2");
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 2: inside one walk the bound holds — a stamp naming the open cycle blocks", () => {
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, repairsUsed: 1, repairCycleId: "c2", reviewRequest: { reasons: ["same hero as site-2"] } },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			expect(handoffs(artifact)).not.toContain("site-1.json");
			const blocked = JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"));
			expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 2: with no ledger the count alone decides, whatever the stamp", () => {
		for (const stamp of [undefined, "c2"] as const) {
			const root = fixtureNetwork({
				"site-1": { hasPackage: true, built: true, repairsUsed: 1, repairCycleId: stamp, reviewRequest: { reasons: ["same hero as site-2"] } },
			});
			try {
				expect(run("test-network", root).status).toBe(0);
				expect(handoffs(root)).not.toContain("site-1.json");
				const blocked = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"));
				expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
			} finally {
				rmSync(root, { recursive: true, force: true });
			}
		}
	});

	test("criterion 2: a ledger with no update cycles means no open cycle, so the count blocks whatever the stamp", () => {
		for (const stamp of [undefined, "c2"] as const) {
			const { sandbox, artifact } = ledgerSandbox({
				"site-1": { hasPackage: true, built: true, repairsUsed: 1, repairCycleId: stamp, reviewRequest: { reasons: ["same hero as site-2"] } },
				"site-2": { hasPackage: true, built: true },
				"site-3": { hasPackage: true, built: true },
				"site-4": { hasPackage: true, built: true },
			}, null);
			try {
				const result = ledgerRun(sandbox, ledgerNetworkId());
				expect(result.status, result.out).toBe(0);
				expect(handoffs(artifact)).not.toContain("site-1.json");
				const blocked = JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"));
				expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
			} finally {
				rmSync(sandbox, { recursive: true, force: true });
			}
		}
	});

	test("criterion 3: a home-hero rebind in a new walk carries repairs_used and repair_cycle_id unchanged", () => {
		const LEGACY_HERO = "<main><h1>site-1 display headline</h1>{{{body}}}</main>";
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 1, repairCycleId: "c1", homeTemplate: LEGACY_HERO },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			expect(handoffs(artifact)).toContain("site-1.json");
			const emitted = spec(artifact, "site-1");
			expect(emitted.repairs_used).toBe(1);
			expect(emitted.repair_cycle_id).toBe("c1");
			expect((emitted.repair as { kind?: string } | undefined)?.kind).toBe("rebind");
			expect(emitted.repair as { repair_cycle_id?: unknown }).not.toHaveProperty("repair_cycle_id");
			expect(JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"))).toEqual([]);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("check.fix F2: a served repair drops the site's stale blocked row instead of carrying it", () => {
		// review-B check.review F2: the #951 network already carries a blocked
		// row at the design's current revision. Once the new walk serves the
		// repair, the file must stop advertising the site as blocked.
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, repairsUsed: 1, reviewRequest: { reasons: ["same hero as site-2"] } },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			writeFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), JSON.stringify([
				{ site: "site-1", revision: 1, reasons: ["same hero as site-2"], at: "2026-11-30T00:00:00Z" },
			]));
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			expect(handoffs(artifact)).toContain("site-1.json");
			const blocked = JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"));
			expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(false);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("check.fix round-2: a hero rebind keeps the site's unrelated blocked row", () => {
		// review-B re-check F4: a rebind serves the home hero only and leaves
		// the allowance spent, so the blocked row for the unresolved defect
		// must survive the write.
		const LEGACY_HERO = "<main><h1>site-1 display headline</h1>{{{body}}}</main>";
		const { sandbox, artifact } = ledgerSandbox({
			"site-1": { hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 1, repairCycleId: "c1", homeTemplate: LEGACY_HERO },
			"site-2": { hasPackage: true, built: true },
			"site-3": { hasPackage: true, built: true },
			"site-4": { hasPackage: true, built: true },
		}, { cycle_id: "c2", sites: allOpen(IDS) });
		try {
			writeFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), JSON.stringify([
				{ site: "site-1", revision: 3, reasons: ["same hero as site-2"], at: "2026-11-30T00:00:00Z" },
			]));
			const result = ledgerRun(sandbox, ledgerNetworkId());
			expect(result.status, result.out).toBe(0);
			const emitted = spec(artifact, "site-1");
			expect((emitted.repair as { kind?: string } | undefined)?.kind).toBe("rebind");
			const blocked = JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-blocked.json"), "utf8"));
			expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	});

	test("create and redesign specs carry repair_cycle_id: null when the site has no open cycle", () => {
		const root = fixtureNetwork(
			{
				"site-1": {},
				"site-2": { hasPackage: true, cycle: 2, revision: 3, repairsUsed: 1 },
			},
			{ operatorNamed: ["site-2"], operatorReasons: { "site-2": "operator redesign reason" } },
		);
		try {
			expect(run("test-network", root).status).toBe(0);
			const created = spec(root, "site-1");
			expect(created.repairs_used).toBe(0);
			expect(created).toHaveProperty("repair_cycle_id");
			expect(created.repair_cycle_id).toBeNull();
			const redesigned = spec(root, "site-2");
			expect(redesigned.repairs_used).toBe(0);
			expect(redesigned).toHaveProperty("repair_cycle_id");
			expect(redesigned.repair_cycle_id).toBeNull();
			const gate = spawnSync("bun", [SPEC_GATE, "--spec", join(root, "00-network", "homepage-design-specs", "site-1.yaml")], { encoding: "utf8" });
			expect(gate.status, (gate.stdout ?? "") + (gate.stderr ?? "")).toBe(0);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

// design-attempt-identity (Q2): plan, site and display-copy handoff ids carry
// a generation / cycle+revision / n counted past every DONE log so a new
// attempt never reuses a DONE log path, while identical outstanding work
// keeps its id. The DONE evidence a raised id must clear lives under the
// spec root (TAMDOMA_TEST_SPEC_ROOT), resolved through the same
// resolveRepoPathField pretool's log-collision guard uses.
const NETWORK = "attempt-network";

function designLogRel(networkId: string, handoffId: string): string {
	return join(
		"workspaces", "seo", "satellite-network", networkId, "design-logs", handoffId + ".md"
	);
}

function seedDoneLog(
	specRoot: string,
	networkId: string,
	handoffId: string,
	frontmatter = "result: DONE\n",
	skill = "design-satellite-homepage"
): void {
	const file = join(specRoot, designLogRel(networkId, handoffId));
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `---\nskill: ${skill}\n${frontmatter}---\n\n# log\n`);
}

function displayCopyHandoffPath(root: string, siteId: string): string {
	return join(root, "00-network", "display-copy-handoffs", siteId + ".json");
}

function readDisplayCopyHandoff(root: string, siteId: string): { id: string; outputs: { log_path: string } } {
	return JSON.parse(readFileSync(displayCopyHandoffPath(root, siteId), "utf8"));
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
	const fixtureSkill = (name: string, model: string, effort: string, outputType: string): void => {
		mkdirSync(join(root, ".claude", "skills", name), { recursive: true });
		writeFileSync(
			join(root, ".claude", "skills", name, "SKILL.md"),
			[
				"---",
				"name: " + name,
				"description: fixture skill",
				"argument-kind: handoff",
				"output-type: " + outputType,
				"context: fork",
				"model: " + model,
				"effort: " + effort,
				"---",
				"# t",
				""
			].join("\n")
		);
	};
	fixtureSkill("design-satellite-homepage", "claude-opus-5-5", "medium", "log");
	// The display-copy handoffs prep emits dispatch on write-satellite-content
	// in direct mode; admission needs the same registry pin surface.
	fixtureSkill("write-satellite-content", "claude-sonnet-5-5", "high", "artifact");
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
// `skill` is the invoked skill name; blueprint site/plan handoffs invoke
// design-satellite-homepage, display-copy handoffs invoke
// write-satellite-content.
function admitPretool(
	root: string,
	specRoot: string,
	emittedHandoffPath: string,
	skill = "design-satellite-homepage"
): { status: number; out: string } {
	const specHandoffRel = join("handoffs", emittedHandoffPath.replace(/\//g, "-"));
	const specHandoffAbs = join(specRoot, specHandoffRel);
	mkdirSync(dirname(specHandoffAbs), { recursive: true });
	copyFileSync(emittedHandoffPath, specHandoffAbs);
	const result = spawnSync("bun", [PRETOOL_SCRIPT], {
		cwd: root,
		input: JSON.stringify({
			tool_name: "Skill",
			tool_input: { skill, args: "/.spec/" + specHandoffRel.replace(/\\/g, "/") },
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

describe("design-prep site-design constraint (network-design-draw)", () => {
	test("the emitted site spec carries the site's resolved constraint", async () => {
		const root = fixtureNetwork({ "site-1": {} });
		expect(run("test-network", root).status).toBe(0);
		const emitted = spec(root, "site-1");
		const constraint = emitted.constraint as {
			rule_version: string;
			heading: { id: string; family: string }[];
			body: { id: string; family: string }[];
			accent: { hue_centre: number; hue_halfwidth: number; saturation_min: number };
		};
		expect(constraint.rule_version).toBe("1");
		expect(constraint.heading).toHaveLength(4);
		expect(constraint.body).toHaveLength(4);
		for (const entry of [...constraint.heading, ...constraint.body]) {
			expect(typeof entry.id).toBe("string");
			expect(typeof entry.family).toBe("string");
		}
		expect(constraint.accent.hue_halfwidth).toBe(15);
		expect(constraint.accent.saturation_min).toBe(35);
		// The spec's value equals the shared module's draw for this
		// (network_id, site_id) — the checker recomputes the same value.
		const { drawSiteConstraint } = await import("../../_shared/libraries/site-design-constraint");
		const drawn = drawSiteConstraint("test-network", "site-1");
		expect(constraint.heading.map((entry) => entry.id)).toEqual(drawn.heading);
		expect(constraint.body.map((entry) => entry.id)).toEqual(drawn.body);
		expect(constraint.accent.hue_centre).toBe(drawn.accent.hue_centre);
	});

	test("a repair unit's spec carries the same resolved constraint", async () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 1, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
		});
		expect(run("test-network", root).status).toBe(0);
		const emitted = spec(root, "site-1");
		expect((emitted.repair as { reasons?: string[] }).reasons).toEqual(["too similar to site-2"]);
		const constraint = emitted.constraint as { heading: { id: string }[] };
		const { drawSiteConstraint } = await import("../../_shared/libraries/site-design-constraint");
		expect(constraint.heading.map((entry) => entry.id)).toEqual(drawSiteConstraint("test-network", "site-1").heading);
	});

	test("the network-plan spec carries every config site's constraint", async () => {
		const root = fixtureNetwork({ "site-1": {}, "site-2": {} }, { directions: false });
		expect(run("test-network", root).status).toBe(0);
		const planSpec = loadYaml(
			readFileSync(join(root, "00-network", "homepage-design-specs", "network-plan.yaml"), "utf8")
		) as Record<string, unknown>;
		const constraints = planSpec.constraints as Record<string, { heading: { id: string }[]; accent: { hue_centre: number } }>;
		expect(Object.keys(constraints).sort()).toEqual(["site-1", "site-2"]);
		const { drawSiteConstraint } = await import("../../_shared/libraries/site-design-constraint");
		for (const siteId of ["site-1", "site-2"]) {
			const drawn = drawSiteConstraint("test-network", siteId);
			expect(constraints[siteId].heading.map((entry) => entry.id)).toEqual(drawn.heading);
			expect(constraints[siteId].accent.hue_centre).toBe(drawn.accent.hue_centre);
		}
	});

	test("a partial update's network-plan spec carries every config site's constraint", () => {
		const fixtureDir: string = join(REPO_ROOT, ".claude", "workspaces", "seo", "satellite-network", "test", "fixture-network");
		const config: { network_id: string; sites: { site_id: string }[] } = JSON.parse(readFileSync(join(fixtureDir, "control", "satellite-network-config.json"), "utf8"));
		const fixture: string = fixtureNetwork(Object.fromEntries(config.sites.map(({ site_id }) => [site_id, {}])), { directions: false });
		const sandbox: string = mkdtempSync(join(tmpdir(), "design-prep-plan-cycle-"));
		const artifact: string = join(sandbox, "seo", "satellite-network", config.network_id);
		const control: string = join(sandbox, ".spec", "workspaces", "seo", "satellite-network", config.network_id);
		try {
			mkdirSync(dirname(artifact), { recursive: true });
			renameSync(fixture, artifact);
			mkdirSync(control, { recursive: true });
			copyFileSync(join(fixtureDir, "control", "satellite-network-config.json"), join(control, "satellite-network-config.json"));
			writeFileSync(join(control, "ledger.json"), JSON.stringify({
				network_id: config.network_id,
				current_state: "building",
				sites: [],
				phase_log: [],
				update_cycles: [{
					cycle_id: "partial-update",
					opened_at: "2026-11-04T00:00:00Z",
					gate_intent: null,
					sites: [{ site_id: "site-1", state: "open", suggestions_sha256: "0".repeat(64), ideas: [], baseline_revision: "revision", baseline_dist_tree_hash: "0".repeat(64) }],
				}],
			}));
			const result = spawnSync("bun", [SCRIPT, config.network_id], {
				cwd: sandbox,
				encoding: "utf8",
				env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, TAMDOMA_TEST_SPEC_ROOT: join(sandbox, ".spec") },
			});
			expect(result.status, result.stdout + result.stderr).toBe(0);
			const emitted: Record<string, object> = loadYaml(readFileSync(join(artifact, "00-network", "homepage-design-specs", "network-plan.yaml"), "utf8")) as Record<string, object>;
			expect(emitted.site_ids).toEqual(["site-1"]);
			expect(handoffs(artifact)).toEqual(["network-plan.json"]);
			expect(Object.keys(emitted.constraints).sort()).toEqual(config.sites.map(({ site_id }) => site_id).sort());
		} finally {
			rmSync(sandbox, { recursive: true });
		}
	});

	test("network-plan specs emitted for absent or invalid directions pass the spec gate", () => {
		const specGate: string = join(dirname(SCRIPT), "check-design-instructions.ts");
		for (const invalidDirections of [false, true]) {
			const root: string = fixtureNetwork({ "site-1": {} }, { directions: invalidDirections ? [] : false });
			try {
				expect(run("test-network", root).status).toBe(0);
				const result = spawnSync("bun", [specGate, "--spec", join(root, "00-network", "homepage-design-specs", "network-plan.yaml")], { encoding: "utf8" });
				expect(result.status, result.stdout + result.stderr).toBe(0);
			} finally {
				rmSync(root, { recursive: true });
			}
		}
	});

	test("a built site outside the affected set gets no design handoff, however its package breaks the rule", () => {
		// Criterion 6: a package dir on disk that prep never classifies emits
		// no handoff and no spec — scoping, not the new rule, decides design.
		const root = fixtureNetwork({ "site-1": {} });
		const stray = join(root, "site-9");
		mkdirSync(join(stray, "05-design-system", "site-design"), { recursive: true });
		writeFileSync(
			join(stray, "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 3, repairs_used: 1, fonts: [] })
		);
		mkdirSync(join(stray, "07-build"), { recursive: true });
		writeFileSync(join(stray, "07-build", "build-record.json"), JSON.stringify(buildRecordDoc("site-9", "1.11.3")));
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).some((name) => name.startsWith("site-9"))).toBe(false);
		expect(existsSync(join(root, "00-network", "homepage-design-specs", "site-9.yaml"))).toBe(false);
	});
});

describe("design-prep attempt identities", () => {
	function handoff(root: string, name: string): { id: string; outputs: { log_path: string } } {
		return JSON.parse(
			readFileSync(join(root, "00-network", "homepage-design-handoffs", name), "utf8")
		);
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
			JSON.stringify({ operator_named_sites: ["site-1"], operator_reasons: { "site-1": "operator reason for site-1" } })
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

	test("a DONE display-copy log raises the id on both emit branches and pretool accepts the re-emitted dispatch", () => {
		// rerun-state criterion 1 (issue #496): a second design cycle could not
		// dispatch display copy because the handoff id stayed -1 and its DONE
		// log path collided. Both emit branches route through one emitter that
		// counts n past every DONE log: site-1 exercises the missing-copy
		// branch, site-2 the binding-repair branch (with a PARTIAL log).
		const root = fixtureNetwork({
			"site-1": { homeDisplay: false },
			"site-2": {
				homeDisplay: false,
				hasPackage: true,
				bindingRepair: { site: "site-2", missing: "copy", binding: "{{copy}}" },
			},
		});
		const specRoot = join(root, ".spec");
		seatPretoolFixture(root);
		seatWorkspaceState(specRoot);
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };

		// First cycle already ran: each site's -1 handoff finished.
		seedDoneLog(specRoot, NETWORK, "display-copy-" + NETWORK + "-site-1-1", "result: DONE\n", "write-satellite-content");
		seedDoneLog(specRoot, NETWORK, "display-copy-" + NETWORK + "-site-2-1", "status: partial\n", "write-satellite-content");

		expect(run(NETWORK, root, specEnv).status).toBe(0);
		for (const siteId of ["site-1", "site-2"]) {
			const emitted = readDisplayCopyHandoff(root, siteId);
			expect(emitted.id).toBe("display-copy-" + NETWORK + "-" + siteId + "-2");
			expect(emitted.outputs.log_path).toBe(
				".spec/" + designLogRel(NETWORK, "display-copy-" + NETWORK + "-" + siteId + "-2")
			);
			expect(existsSync(join(specRoot, designLogRel(NETWORK, emitted.id)))).toBe(false);
			const admission = admitPretool(root, specRoot, displayCopyHandoffPath(root, siteId), "write-satellite-content");
			expect(admission.status, siteId + ": " + admission.out).toBe(0);
		}
	});

	test("an outstanding display-copy handoff is byte-identical on rerun and a completed one is replaced counting past its log", () => {
		// rerun-state criterion 1: a rerun while the handoff's own log is not
		// done must not touch the file (the pretool-committed dispatch is still
		// outstanding); once its log is done, re-emission counts past it.
		const root = fixtureNetwork({
			"site-1": {
				homeDisplay: false,
				hasPackage: true,
				bindingRepair: { site: "site-1", missing: "copy", binding: "{{copy}}" },
				displayCopyHandoff: JSON.stringify({ planted: "site-1 handoff" }, null, 2) + "\n",
			},
			"site-2": {
				homeDisplay: false,
				displayCopyHandoff: JSON.stringify({
					id: "display-copy-" + NETWORK + "-site-2-1",
					outputs: { log_path: ".spec/" + designLogRel(NETWORK, "display-copy-" + NETWORK + "-site-2-1") },
				}, null, 2) + "\n",
			},
		});
		const specRoot = join(root, ".spec");
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };

		// Outstanding: site-1 declares no log path and site-2's log holds a
		// failed run, not a done one. Both files stay byte-identical.
		const failedLog = join(specRoot, designLogRel(NETWORK, "display-copy-" + NETWORK + "-site-2-1"));
		mkdirSync(dirname(failedLog), { recursive: true });
		writeFileSync(failedLog, "---\nskill: write-satellite-content\nresult: failed\n---\n\n# log\n");
		const before1 = readFileSync(displayCopyHandoffPath(root, "site-1"), "utf8");
		const before2 = readFileSync(displayCopyHandoffPath(root, "site-2"), "utf8");
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readFileSync(displayCopyHandoffPath(root, "site-1"), "utf8")).toBe(before1);
		expect(readFileSync(displayCopyHandoffPath(root, "site-2"), "utf8")).toBe(before2);

		// The site's own handoff log completed: the handoff is replaced with an
		// id counted past that done log, including when the file declares a
		// completed id that no longer matches the next free one.
		seedDoneLog(specRoot, NETWORK, "display-copy-" + NETWORK + "-site-1-1", "result: DONE\n", "write-satellite-content");
		writeFileSync(
			displayCopyHandoffPath(root, "site-1"),
			JSON.stringify({
				id: "display-copy-" + NETWORK + "-site-1-1",
				outputs: { log_path: ".spec/" + designLogRel(NETWORK, "display-copy-" + NETWORK + "-site-1-1") },
			}, null, 2) + "\n"
		);
		expect(run(NETWORK, root, specEnv).status).toBe(0);
		expect(readDisplayCopyHandoff(root, "site-1").id).toBe("display-copy-" + NETWORK + "-site-1-2");
		// site-2's planted handoff stays untouched: it declared no done log.
		expect(readFileSync(displayCopyHandoffPath(root, "site-2"), "utf8")).toBe(before2);
	});
});

describe("design-prep rerun sequence", () => {
	test("one two-cycle sequence: display-copy redispatch after a DONE log, pending upgrade members kept through repairs, at-target drop beside a later admission", async () => {
		// rerun-state criterion 3: the reports' two failure modes observed
		// through the real script and the real pretool admission. On the
		// pre-fix code this fails at the completed-log collision (leg 2/3)
		// and at the pending member lost on a zero-unit rerun (leg 5);
		// every leg collects its observations so both modes show.
		const failures: { leg: string; error: string }[] = [];
		const check = async (leg: string, body: () => void | Promise<void>): Promise<void> => {
			try {
				await body();
			} catch (error) {
				failures.push({ leg, error: error instanceof Error ? String(error.message ?? error) : String(error) });
			}
		};

		const root = fixtureNetwork({
			// site-1: create admission whose display copy completes, is removed,
			// and must be redispatchable on the rerun.
			"site-1": { homeDisplay: false },
			// site-2: pending upgrade member kept across zero-unit reruns, then
			// dropped once its build reaches the target.
			"site-2": { hasPackage: true, built: true, builtVersion: "1.11.3" },
			// site-3: later admission that lands beside the pending member.
			"site-3": { hasPackage: true, built: true, builtVersion: "1.12.1" },
		});
		const specRoot = join(root, ".spec");
		seatPretoolFixture(root);
		seatWorkspaceState(specRoot);
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };
		const upgradePin = (): { to_version: string; site_ids: string[] } =>
			JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));

		// Leg 1: cycle 1 — the missing-copy branch emits site-1's first
		// display-copy handoff; its dispatch is admitted and completes, then
		// the create admission emits the design handoff and the site design
		// lands (package manifest, revision 1).
		await check("leg1 emit", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			const emitted = readDisplayCopyHandoff(root, "site-1");
			expect(emitted.id).toBe("display-copy-" + NETWORK + "-site-1-1");
		});
		await check("leg1 admit", () => {
			const admission = admitPretool(root, specRoot, displayCopyHandoffPath(root, "site-1"), "write-satellite-content");
			expect(admission.status, admission.out).toBe(0);
		});
		seedDoneLog(specRoot, NETWORK, "display-copy-" + NETWORK + "-site-1-1", "result: DONE\n", "write-satellite-content");
		writeFileSync(join(root, "site-1", "04-content", "home-display.json"), "{}");
		await check("leg1 design emit", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(handoffs(root)).toContain("site-1.json");
		});
		mkdirSync(join(root, "site-1", "05-design-system", "site-design"), { recursive: true });
		writeFileSync(
			join(root, "site-1", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0 })
		);

		// Leg 2: the second design cycle finds copy missing through its
		// binding-repair record — the re-emitted handoff counts past the DONE
		// log, and pretool accepts its dispatch. This is the #496 failure:
		// on pre-fix code the id stays -1 and admission hits log-collision.
		rmSync(join(root, "site-1", "04-content", "home-display.json"));
		const site1Repair = join(root, "site-1", "05-design-system", "site-design", "binding-repair.json");
		writeFileSync(site1Repair, JSON.stringify({ site: "site-1", missing: "copy", binding: "{{copy}}" }));
		await check("leg2 emit", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(readDisplayCopyHandoff(root, "site-1").id).toBe("display-copy-" + NETWORK + "-site-1-2");
		});
		await check("leg2 admit", () => {
			const admission = admitPretool(root, specRoot, displayCopyHandoffPath(root, "site-1"), "write-satellite-content");
			expect(admission.status, admission.out).toBe(0);
		});
		writeFileSync(join(root, "site-1", "04-content", "home-display.json"), "{}");

		// Leg 3: the outstanding -2 handoff is byte-identical on the next
		// rerun — its log was never written — and no site is admitted.
		// The repair record is marked consumed so the lane is quiescent.
		writeFileSync(
			site1Repair,
			JSON.stringify({
				site: "site-1",
				missing: "copy",
				binding: "{{copy}}",
				consumed_at: "2026-10-29T00:00:00Z",
				design_revisions: { "site-1": 1 },
			})
		);
		const outstanding = readFileSync(displayCopyHandoffPath(root, "site-1"), "utf8");
		await check("leg3 keep", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(readFileSync(displayCopyHandoffPath(root, "site-1"), "utf8")).toBe(outstanding);
		});

		// Leg 4: site-2's recorded repair admits it; both packaged sites below
		// RENDERER_VERSION are listed under state admission.
		writeFileSync(
			join(root, "site-2", "05-design-system", "site-design", "binding-repair.json"),
			JSON.stringify({ site: "site-2", evidence: "headline binding drift" })
		);
		await check("leg4 admit site-2", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(handoffs(root)).toContain("site-2.json");
			expect(upgradePin().site_ids).toEqual(["site-2", "site-3"]);
		});
		// The repair lands: revision 2 spends the cycle's allowance.
		writeFileSync(
			join(root, "site-2", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 2, repairs_used: 1, templates: { home: "templates/home.html" } })
		);

		// Leg 5: a zero-unit rerun keeps the pending members — the build phase
		// still upgrades site-2 instead of rendering nav_routes chrome on the
		// old pinned renderer.
		await check("leg5 zero-unit keep", async () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			const pin = upgradePin();
			expect(pin.site_ids).toEqual(["site-2", "site-3"]);
			expect(await resolveRendererVersion({
				siteRoot: join(root, "site-2"),
				siteId: "site-2",
				upgrade: pin,
			})).toBe(RENDERER_VERSION);
		});

		// Leg 6: site-3's later admission lands beside the kept members.
		writeFileSync(
			join(root, "00-network", "homepage-design-request.json"),
			JSON.stringify({ operator_named_sites: ["site-3"], operator_reasons: { "site-3": "operator reason for site-3" } })
		);
		await check("leg6 admission beside member", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(handoffs(root)).toContain("site-3.json");
			expect(upgradePin().site_ids).toEqual(["site-2", "site-3"]);
		});

		// site-3's admitted design landed: revision 2 consumes the request so
		// later runs keep its pending membership without re-admitting it.
		writeFileSync(
			join(root, "site-3", "05-design-system", "site-design", "manifest.json"),
			JSON.stringify({ manifest_version: 2, cycle: 1, revision: 2, repairs_used: 0, templates: { home: "templates/home.html" } })
		);

		// Leg 7: site-2's build record reaches the target; the next prep
		// drops it while site-3's pending membership survives.
		writeFileSync(
			join(root, "site-2", "07-build", "build-record.json"),
			JSON.stringify(buildRecordDoc("site-2", RENDERER_VERSION), null, 2)
		);
		await check("leg7 at-target drop", () => {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(upgradePin().site_ids).toEqual(["site-3"]);
		});

		expect(failures).toEqual([]);
	});
});

describe("design-prep home rebind", () => {
	// A built package site whose home template carries the sidecar copy as
	// literal text (no {{{display.lines}}} binding) is the stale hero the
	// rebind trigger targets.
	const LEGACY_HERO = "<main><h1>site-1 display headline</h1>{{{body}}}</main>";
	const COMPLIANT_HERO = "<main>{{page.title}}{{{display.lines}}}{{{body}}}</main>";
	const boundManifest = (cycle: number, revision: number, repairsUsed: number): string =>
		JSON.stringify({ manifest_version: 2, cycle, revision, repairs_used: repairsUsed, templates: { home: "templates/home.html" } });
	const savePackage = (root: string, siteId: string, cycle: number, revision: number, repairsUsed: number, template: string): void => {
		const dir = join(root, siteId, "05-design-system", "site-design");
		writeFileSync(join(dir, "manifest.json"), boundManifest(cycle, revision, repairsUsed));
		writeFileSync(join(dir, "templates", "home.html"), template);
	};

	test("prep admits every built package site below RENDERER_VERSION and leaves pooled, unbuilt and at-version sites out", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, built: true, builtVersion: "1.11.3" },
			"site-2": { hasPackage: true, built: true, builtVersion: RENDERER_VERSION },
			"site-3": { built: true, builtVersion: "1.11.3" },
			"site-4": { hasPackage: true },
		});
		expect(run("test-network", root).status).toBe(0);
		const pin = JSON.parse(readFileSync(join(root, "00-network", "renderer-upgrade.json"), "utf8"));
		expect(pin.to_version).toBe(RENDERER_VERSION);
		expect(pin.site_ids).toEqual(["site-1"]);
	});

	test("a partial update rebinds qualifying sites outside the cycle without routing their ordinary requests", () => {
		const fixtureDir: string = join(REPO_ROOT, ".claude", "workspaces", "seo", "satellite-network", "test", "fixture-network");
		const config: { network_id: string } = JSON.parse(readFileSync(join(fixtureDir, "control", "satellite-network-config.json"), "utf8"));
		const fixture: string = fixtureNetwork({
			"site-1": { hasPackage: true, built: true },
			"site-2": { hasPackage: true, built: true, repairsUsed: 1, homeTemplate: LEGACY_HERO, reviewRequest: { reasons: ["shared literal sentence"] } },
			"site-3": { hasPackage: true, built: true, reviewRequest: { reasons: ["ordinary repair outside the cycle"] } },
			"site-4": { homeDisplay: false },
		}, { operatorNamed: ["site-3", "site-4"] });
		const sandbox: string = mkdtempSync(join(tmpdir(), "design-prep-cycle-"));
		const artifact: string = join(sandbox, "seo", "satellite-network", config.network_id);
		const control: string = join(sandbox, ".spec", "workspaces", "seo", "satellite-network", config.network_id);
		try {
			mkdirSync(dirname(artifact), { recursive: true });
			renameSync(fixture, artifact);
			mkdirSync(control, { recursive: true });
			copyFileSync(join(fixtureDir, "control", "satellite-network-config.json"), join(control, "satellite-network-config.json"));
			writeFileSync(join(control, "ledger.json"), JSON.stringify({
				network_id: config.network_id,
				current_state: "building",
				sites: [],
				phase_log: [],
				update_cycles: [{
					cycle_id: "partial-update",
					opened_at: "2026-11-04T00:00:00Z",
					gate_intent: null,
					sites: [{ site_id: "site-1", state: "open", suggestions_sha256: "0".repeat(64), ideas: [], baseline_revision: "revision", baseline_dist_tree_hash: "0".repeat(64) }],
				}],
			}));
			for (let attempt: number = 0; attempt < 2; attempt += 1) {
				const result = spawnSync("bun", [SCRIPT, config.network_id], {
					cwd: sandbox,
					encoding: "utf8",
					env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, TAMDOMA_TEST_SPEC_ROOT: join(sandbox, ".spec") },
				});
				expect(result.status, result.stdout + result.stderr).toBe(0);
				expect(handoffs(artifact)).toEqual(["site-2.json"]);
				expect(spec(artifact, "site-2")).toMatchObject({ cycle: 1, revision: 2, repairs_used: 1, repair: { kind: "rebind" } });
				for (const siteId of ["site-2", "site-3"]) {
					const requestPath: string = join(artifact, siteId, "05-design-system", "design-review-request.json");
					expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeUndefined();
				}
				expect(JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-request.json"), "utf8")).consumed_at).toBeUndefined();
				expect(JSON.parse(readFileSync(join(artifact, "00-network", "homepage-design-prep.json"), "utf8")).needs_display_copy).toEqual([]);
			}
		} finally {
			rmSync(sandbox, { recursive: true });
		}
	});

	test("a rebind emits one unit past the allowance with the pending review kept pending, the rerun reuses the unit, and the request routes after the save", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 1,
				homeTemplate: LEGACY_HERO,
				reviewRequest: { reasons: ["same hero as site-9"] },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect(spec(root, "site-1")).toMatchObject({
			cycle: 2,
			revision: 4,
			repairs_used: 1,
			repair: { kind: "rebind", revision: 4, repairs_used: 1 },
		});
		const handoff = readHandoff(root, "site-1.json");
		expect(handoff.id).toBe("homepage-design-test-network-site-1-c2-r4");
		expect((handoff.inputs as { repair: { kind: string } }).repair.kind).toBe("design");
		const reviewPath = join(root, "site-1", "05-design-system", "design-review-request.json");
		expect(JSON.parse(readFileSync(reviewPath, "utf8")).consumed_at).toBeUndefined();
		expect(JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"))).toEqual([]);

		const handoffBytes = readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8");
		expect(run("test-network", root).status).toBe(0);
		expect(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8")).toBe(handoffBytes);
		expect(JSON.parse(readFileSync(reviewPath, "utf8")).consumed_at).toBeUndefined();

		savePackage(root, "site-1", 2, 4, 1, COMPLIANT_HERO);
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).not.toContain("site-1.json");
		const blocked = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"));
		expect(blocked.some((row: { site: string }) => row.site === "site-1")).toBe(true);
		expect(JSON.parse(readFileSync(reviewPath, "utf8")).consumed_at).toBeUndefined();
	});

	test("the rebind spec carries cycle and repairs_used verbatim while revision advances once", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 0, homeTemplate: LEGACY_HERO },
		});
		expect(run("test-network", root).status).toBe(0);
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(2);
		expect(emitted.revision).toBe(4);
		expect(emitted.repairs_used).toBe(0);
		expect(emitted.repair).toMatchObject({ kind: "rebind", repairs_used: 0, revision: 4 });
	});

	test("a text node equal to the sidecar headline triggers the rebind even when the template binds display.lines", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true, built: true,
				homeTemplate: "<main>{{page.title}}{{{display.lines}}}<p>site-1 display headline</p>{{{body}}}</main>",
			},
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		expect((spec(root, "site-1").repair as { kind?: string } | undefined)?.kind).toBe("rebind");
	});

	test("a text node equal to one of the sidecar lines triggers the rebind", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true, built: true,
				homeDisplay: { lines: ["Trusted for forty years."] },
				homeTemplate: "<main>{{page.title}}{{{display.lines}}}<footer>Trusted for forty years.</footer>{{{body}}}</main>",
			},
		});
		expect(run("test-network", root).status).toBe(0);
		expect((spec(root, "site-1").repair as { kind?: string } | undefined)?.kind).toBe("rebind");
	});

	test("a compliant site with no literal sidecar copy emits no rebind", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, built: true } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
		expect(JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"))).toEqual([]);
	});

	test("a rebind output still failing the trigger is dispatched again", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 1, homeTemplate: LEGACY_HERO },
		});
		expect(run("test-network", root).status).toBe(0);
		expect(spec(root, "site-1").revision).toBe(4);
		// The rebound package saved but the designer left the literal hero.
		savePackage(root, "site-1", 2, 4, 1, LEGACY_HERO);
		expect(run("test-network", root).status).toBe(0);
		expect(spec(root, "site-1")).toMatchObject({ revision: 5, repair: { kind: "rebind", revision: 5, repairs_used: 1 } });
	});

	test("an operator request stays pending through the rebind and routes as a redesign after the save", () => {
		const root = fixtureNetwork(
			{ "site-1": { hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 1, homeTemplate: LEGACY_HERO } },
			{ operatorNamed: ["site-1"] },
		);
		expect(run("test-network", root).status).toBe(0);
		expect((spec(root, "site-1").repair as { kind?: string } | undefined)?.kind).toBe("rebind");
		const requestPath = join(root, "00-network", "homepage-design-request.json");
		expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeUndefined();
		savePackage(root, "site-1", 2, 4, 1, COMPLIANT_HERO);
		expect(run("test-network", root).status).toBe(0);
		const emitted = spec(root, "site-1");
		expect(emitted.cycle).toBe(3);
		expect(emitted.repairs_used).toBe(0);
		expect(emitted.repair).toBeUndefined();
		expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeDefined();
	});

	test("an operator redesign overrides pending review or binding repairs after the rebind saves", () => {
		const requests: FixtureSite[] = [
			{ reviewRequest: { reasons: ["shared literal sentence"] } },
			{ bindingRepair: { evidence: "headline binding drift" } },
		];
		for (const request of requests) {
			for (const repairsUsed of [0, 1]) {
				const root = fixtureNetwork({
					"site-1": {
						...request,
						hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed,
						homeTemplate: LEGACY_HERO,
					},
				}, { operatorNamed: ["site-1"] });
				try {
					expect(run("test-network", root).status).toBe(0);
					expect(spec(root, "site-1").repair).toMatchObject({ kind: "rebind" });
					const requestPath = request.reviewRequest === undefined
						? join(root, "site-1", "05-design-system", "site-design", "binding-repair.json")
						: join(root, "site-1", "05-design-system", "design-review-request.json");
					expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeUndefined();
					savePackage(root, "site-1", 2, 4, repairsUsed, COMPLIANT_HERO);
					expect(run("test-network", root).status).toBe(0);
					expect(handoffs(root)).toContain("site-1.json");
					expect(spec(root, "site-1")).toMatchObject({ cycle: 3, revision: 5, repairs_used: 0 });
					expect(spec(root, "site-1").repair).toBeUndefined();
					expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeDefined();
				} finally {
					rmSync(root, { recursive: true });
				}
			}
		}
	});

	test("an outstanding handoff and spec at the emitted revision are kept when the trigger flips", () => {
		// The review repair was emitted (and may be dispatched) at c2-r4 while
		// the home template still read compliant; the save then left it
		// non-compliant, so the trigger's rebind at the same revision must not
		// re-task the outstanding unit.
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true, built: true, cycle: 2, revision: 3, repairsUsed: 0,
				reviewRequest: { reasons: ["same hero as site-9"] },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		const handoffPath = join(root, "00-network", "homepage-design-handoffs", "site-1.json");
		const specPath = join(root, "00-network", "homepage-design-specs", "site-1.yaml");
		const handoffBytes = readFileSync(handoffPath, "utf8");
		const specBytes = readFileSync(specPath, "utf8");
		expect(loadYaml(specBytes)).toMatchObject({ revision: 4, repair: { reasons: ["same hero as site-9"] } });
		writeFileSync(join(root, "site-1", "05-design-system", "site-design", "templates", "home.html"), LEGACY_HERO);
		expect(run("test-network", root).status).toBe(0);
		expect(readFileSync(handoffPath, "utf8")).toBe(handoffBytes);
		expect(readFileSync(specPath, "utf8")).toBe(specBytes);
	});

	test("a built package site missing its sidecar halts INPUT_MISSING naming home-display.json", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, built: true, homeDisplay: false } });
		const result = run("test-network", root);
		expect(result.status).not.toBe(0);
		expect(result.out).toContain("INPUT_MISSING");
		expect(result.out).toContain("04-content/home-display.json");
	});

	test("an invalid sidecar surfaces HOME_DISPLAY_INVALID", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, built: true, homeDisplay: { headline: "" } } });
		const result = run("test-network", root);
		expect(result.status).not.toBe(0);
		expect(result.out).toContain("HOME_DISPLAY_INVALID");
	});

	test("an unbuilt package site without a sidecar skips trigger evaluation and emits nothing", () => {
		// The sidecar halt binds built package sites only; an unbuilt package
		// site is skipped like any unchanged package and never reads the sidecar.
		const root = fixtureNetwork({ "site-1": { hasPackage: true, homeDisplay: false } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	// network-text-gates criterion 5 (G7): a request reason the collector no
	// longer sees is dropped before the repair check; a request holding only
	// dead reasons emits no repair and is never consumed.
	test("a request holding only dead gate reasons emits no repair and is never consumed", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true,
				reviewRequest: {
					reasons: [
						'SITE_PACKAGE_TEXT_REPEAT: site-1/05-design-system/site-design/chrome.html: "Gone repeat." also on site-2',
						'SITE_PACKAGE_CSS_CONTENT: site-1/site.css: .a: content "Gone words"',
					],
					pairs: [["site-1", "site-2"]],
				},
			},
			"site-2": { hasPackage: true },
		});
		try {
			// Schema-valid photos keep the lazy gate read failure-free so dead
			// reasons can be dropped (the empty {} fixture emits input failures).
			for (const siteId of ["site-1", "site-2"]) {
				writeFileSync(join(root, siteId, "06-images", "photos.json"), JSON.stringify({
					_schema_version: "1.0.0", entries: [], _content_hashes: {}
				}));
			}
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
			const request = JSON.parse(readFileSync(join(root, "site-1", "05-design-system", "design-review-request.json"), "utf8"));
			expect(request.consumed_at).toBeUndefined();
			expect(request.reasons.length).toBe(2);
			expect(JSON.parse(readFileSync(join(root, "00-network", "homepage-design-blocked.json"), "utf8"))).toEqual([]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("an unreadable writable peer retains the pending repeat repair", () => {
		const shared: string = "Shared footer line every site.";
		const reason: string = `SITE_PACKAGE_TEXT_REPEAT: site-1/05-design-system/site-design/chrome.html: "${shared}" also on site-2`;
		const chrome: string = `<html><body><footer><p>${shared}</p></footer>{{{body}}}</body></html>`;
		const root: string = fixtureNetwork({
			"site-1": { hasPackage: true, packageChrome: chrome, reviewRequest: { reasons: [reason], pairs: [["site-1", "site-2"]] } },
			"site-2": { hasPackage: true, packageChrome: chrome },
		});
		try {
			for (const siteId of ["site-1", "site-2"]) {
				writeFileSync(join(root, siteId, "06-images", "photos.json"), JSON.stringify({
					_schema_version: "1.0.0", entries: [], _content_hashes: {}
				}));
			}
			rmSync(join(root, "site-2", "05-design-system", "site-design", "chrome.html"));
			expect(run("test-network", root).status).toBe(0);
			expect(handoffs(root)).toContain("site-1.json");
			const handoff: { inputs: { repair: { items: string[] } } } = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
			expect(handoff.inputs.repair.items).toContain(reason);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("a live gate reason still emits repair beside a kept non-gate reason", () => {
		const shared = "Shared template sentence every site holds.";
		// A template literal (not chrome) so the pair is a real carrier pair —
		// chrome-vs-chrome collisions pass B and produce no live reason.
		const homeTemplate = `<main><p>${shared}</p>{{{display.lines}}}{{{body}}}</main>`;
		const root: string = fixtureNetwork({
			"site-1": {
				hasPackage: true,
				homeTemplate,
				reviewRequest: {
					reasons: [
						`SITE_PACKAGE_TEXT_REPEAT: site-1/05-design-system/site-design/templates/home.html: "${shared}" also on site-2`,
						'SITE_PACKAGE_CSS_CONTENT: site-1/site.css: .a: content "Gone words"',
						"same composition as site-2",
					],
					pairs: [["site-1", "site-2"]],
				},
			},
			"site-2": { hasPackage: true, homeTemplate },
		});
		try {
			for (const siteId of ["site-1", "site-2"]) {
				writeFileSync(join(root, siteId, "06-images", "photos.json"), JSON.stringify({
					_schema_version: "1.0.0", entries: [], _content_hashes: {}
				}));
			}
			expect(run("test-network", root).status).toBe(0);
			const handoff = JSON.parse(readFileSync(join(root, "00-network", "homepage-design-handoffs", "site-1.json"), "utf8"));
			const items = handoff.inputs.repair.items as string[];
			expect(items.some((item: string) => item.startsWith("SITE_PACKAGE_TEXT_REPEAT"))).toBe(true);
			expect(items).toContain("same composition as site-2");
			// the dead CSS reason is dropped before the repair list is written
			expect(items.every((item: string) => !item.includes("Gone words"))).toBe(true);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe("walk c6: a saved package is not admitted when its recorded plan inputs moved", () => {
	test("a matching record keeps the saved design finished", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, personaName: "Fixture Business" } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root).filter((name) => name.startsWith("site-1"))).toEqual([]);
	});

	test("a changed recorded input emits a fresh design unit", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, personaName: "Fixture Business", planInputs: "mismatch" } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
		const emitted = spec(root, "site-1") as { revision?: number; repairs_used?: number };
		expect(emitted.revision).toBe(2);
		expect(emitted.repairs_used).toBe(0);
	});

	test("an absent record emits a fresh design unit: nothing recorded means nothing proven", () => {
		const root = fixtureNetwork({ "site-1": { hasPackage: true, personaName: "Fixture Business", planInputs: "absent" } });
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
	});

	test("a record that only drifts on the page list emits", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true,
				personaName: "Fixture Business",
				planInputs: { site_name: "Fixture Business", page_paths: ["/", "/elsewhere"] },
			},
		});
		expect(run("test-network", root).status).toBe(0);
		expect(handoffs(root)).toContain("site-1.json");
	});
});

// design-close-evidence: the phase close must hold once the last prep has
// pruned the handoff files its records were admitted on. Records admit
// through the real pretool-skill hook; the close runs the real
// advance-phase.ts over the sandbox repo layout chain-design-close uses
// (artifact root under <sandbox>/seo/satellite-network/<id>).
describe("design-phase close survives pruned handoffs", () => {
	const CLOSE_NETWORK = NETWORK;
	const ADVANCE = join(REPO_ROOT, ".claude", "workflow", "scripts", "advance-phase.ts");
	const OUTCOMES = join(REPO_ROOT, ".claude", "skills", "_shared", "scripts", "unit-outcomes.ts");
	const HOOK_STATE = join(REPO_ROOT, ".claude", "hooks", "infrastructure", "hook-state.ts");
	const PHASE = "network-homepage-design";
	const MANIFEST_REL = "seo/satellite-network/" + CLOSE_NETWORK + "/00-network/homepage-design-manifest.yaml";

	interface CloseFixture {
		sandbox: string;
		artifact: string;
		specRoot: string;
		env: Record<string, string>;
	}

	function closeFixture(sites: Record<string, FixtureSite>, opts: { directions?: boolean | unknown[] } = {}): CloseFixture {
		const stage = fixtureNetwork(sites, opts);
		const sandbox = mkdtempSync(join(tmpdir(), "design-close-"));
		const artifact = join(sandbox, "seo", "satellite-network", CLOSE_NETWORK);
		mkdirSync(dirname(artifact), { recursive: true });
		renameSync(stage, artifact);
		const specRoot = join(sandbox, ".spec");
		seatPretoolFixture(sandbox);
		seatWorkspaceState(specRoot);
		return {
			sandbox,
			artifact,
			specRoot,
			env: {
				CLAUDE_PROJECT_DIR: sandbox,
				TAMDOMA_TEST_SPEC_ROOT: specRoot,
				TAMDOMA_TEST_MODE: "true",
			},
		};
	}

	function prep(fx: CloseFixture): number {
		const result = spawnSync("bun", [SCRIPT, CLOSE_NETWORK, "--root", fx.artifact], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
		});
		expect(result.status, result.stdout + result.stderr).toBe(0);
		return result.status ?? 1;
	}

	function emittedHandoff(fx: CloseFixture, name: string): string {
		return join(fx.artifact, "00-network", "homepage-design-handoffs", name);
	}

	// Admit one emitted handoff through the real pretool admission and return
	// the .spec path the dispatch record names.
	function admit(fx: CloseFixture, handoffAbs: string, skill = "design-satellite-homepage"): string {
		const admission = admitPretool(fx.sandbox, fx.specRoot, handoffAbs, skill);
		expect(admission.status, admission.out).toBe(0);
		return join("handoffs", handoffAbs.replace(/\//g, "-"));
	}

	function recordKey(specRel: string): string {
		return ".spec/" + specRel;
	}

	function writeDesignPackage(fx: CloseFixture, siteId: string, cycle: number, revision: number, repairsUsed: number): void {
		const dir = join(fx.artifact, siteId, "05-design-system", "site-design");
		mkdirSync(join(dir, "templates"), { recursive: true });
		writeFileSync(join(dir, "manifest.json"), JSON.stringify({
			manifest_version: 2, cycle, revision, repairs_used: repairsUsed,
			templates: { home: "templates/home.html" },
		}));
		writeFileSync(join(dir, "plan-inputs.json"), JSON.stringify({
			_schema_version: "1.0.0",
			site_name: null,
			page_paths: SITEMAP_PAGES.map((page) => page.url_path).sort(),
		}));
		writeFileSync(join(dir, "templates", "home.html"), "<main>{{{display.lines}}}</main>\n");
	}

	function writeDoneLog(fx: CloseFixture, handoffId: string, unitId: string, outputs: string[], skill = "design-satellite-homepage"): string {
		const rel = designLogRel(CLOSE_NETWORK, handoffId);
		const abs = join(fx.specRoot, rel);
		mkdirSync(dirname(abs), { recursive: true });
		writeFileSync(abs, [
			"---",
			"skill: " + skill,
			"result: DONE",
			"coverage: complete",
			"units:",
			"  - unit_id: " + unitId,
			"    result: done",
			"    outputs:",
			...outputs.map((output) => "      - " + output),
			"    findings: []",
			"---",
			"",
			"# log",
		].join("\n"));
		return abs;
	}

	// Outcome evaluation must resolve declared paths against the sandbox, so
	// it runs in a subprocess rooted there (record-homepage-chain pattern).
	function evalAttempt(fx: CloseFixture, handoffAbs: string, logAbs: string): void {
		const code = "const m=require(" + JSON.stringify(OUTCOMES) + ");" +
			"m.evaluateAttempt(" + JSON.stringify(handoffAbs) + "," + JSON.stringify(logAbs) + ");";
		const result = spawnSync("bun", ["-e", code], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
		});
		expect(result.status, result.stdout + result.stderr).toBe(0);
	}

	// The completion hook evaluates only unit dispatches; this mirrors its
	// isUnitDispatch gate so a copy completion writes nothing post-change.
	function evalIfUnitDispatch(fx: CloseFixture, handoffAbs: string, logAbs: string): boolean {
		const code = "const m=require(" + JSON.stringify(OUTCOMES) + ");" +
			"const h=JSON.parse(require('fs').readFileSync(" + JSON.stringify(handoffAbs) + ",'utf8'));" +
			"process.stdout.write(String(m.isUnitDispatch(h)));";
		const probe = spawnSync("bun", ["-e", code], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
		});
		expect(probe.status, probe.stdout + probe.stderr).toBe(0);
		if (probe.stdout.trim() !== "true") return false;
		evalAttempt(fx, handoffAbs, logAbs);
		return true;
	}

	// The worker's return is outside the proof; the admitted record is stamped
	// completed the way a clean return leaves it.
	function stampComplete(fx: CloseFixture, windowKey: string): void {
		const code =
			"const m=require(" + JSON.stringify(HOOK_STATE) + ");" +
			"m.mutateHookStateStrict((s)=>{const r=s.skill_dispatches[" + JSON.stringify(windowKey) + "];" +
			"if(!r)throw new Error('no record for '+JSON.stringify(s.skill_dispatches));" +
			"r.completed_at=Date.now();r.completion_outcome='passed';});";
		const result = spawnSync("bun", ["-e", code], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
		});
		expect(result.status, result.stdout + result.stderr).toBe(0);
	}

	function close(fx: CloseFixture): { status: number; out: string } {
		const result = spawnSync("bun", [ADVANCE, "--from", PHASE, "--manifest", MANIFEST_REL], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
			timeout: 30000,
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	function manifestText(fx: CloseFixture): string {
		return readFileSync(join(fx.artifact, "00-network", "homepage-design-manifest.yaml"), "utf8");
	}

	function deleteRecordHandoffs(fx: CloseFixture): void {
		for (const name of readdirSync(join(fx.specRoot, "handoffs"))) {
			rmSync(join(fx.specRoot, "handoffs", name));
		}
	}

	// Admit + complete one site design handoff (real admission, fixture
	// package bytes, DONE log, outcome evaluation).
	function completeSiteDesign(fx: CloseFixture, siteId: string, cycle: number, revision: number, repairsUsed: number): void {
		const emitted = emittedHandoff(fx, siteId + ".json");
		const handoff = JSON.parse(readFileSync(emitted, "utf8")) as { id: string };
		const specRel = admit(fx, emitted);
		writeDesignPackage(fx, siteId, cycle, revision, repairsUsed);
		const logAbs = writeDoneLog(fx, handoff.id, siteId, [
			"/" + join("seo", "satellite-network", CLOSE_NETWORK, siteId, "05-design-system", "site-design", "manifest.json").replace(/\\/g, "/"),
		]);
		evalAttempt(fx, join(fx.specRoot, specRel), logAbs);
		stampComplete(fx, recordKey(specRel));
	}

	// homepage-zero-close helpers: the workspace state's live entry stamp,
	// the real rewind CLI, a seeded completed photo-gate record, and the bare
	// advance CLI. The photo-gate close reads only the presence of a completed
	// record opened after the entry (plain-phase branch), so the seeding is
	// faithful while every stamp the reproduction depends on is written by the
	// real transition machinery.
	function readEnteredAt(fx: CloseFixture): number {
		const stateMd = readFileSync(join(fx.specRoot, "workspaces", "seo", "orchestrator", "state.md"), "utf8");
		const stamp = Number((stateMd.match(/phase_entered_at:\s*(\d+)/) ?? [])[1]);
		expect(Number.isFinite(stamp), stateMd).toBe(true);
		return stamp;
	}

	function rewind(fx: CloseFixture, target: string): { status: number; out: string } {
		const result = spawnSync("bun", [
			join(REPO_ROOT, ".claude", "workflow", "scripts", "rewind-phase.ts"),
			"--to", target,
		], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
			timeout: 30000,
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	function seedCompletedPhotoGate(fx: CloseFixture): void {
		const code =
			"const m=require(" + JSON.stringify(HOOK_STATE) + ");" +
			"m.mutateHookStateStrict((s)=>{s.skill_dispatches=s.skill_dispatches||{};" +
			"s.skill_dispatches['.spec/handoffs/photo-gate-close-seed.json']={" +
			"session_id:'sess-photo-close-seed',skill:'dev-render-satellite'," +
			"handoff_path:'.spec/handoffs/photo-gate-close-seed.json'," +
			"log_path:'.spec/workspaces/seo/satellite-network/" + CLOSE_NETWORK + "/photo-gate-logs/close-seed.md'," +
			"window_key:'.spec/handoffs/photo-gate-close-seed.json',opened_at:Date.now(),completed_at:Date.now()," +
			"completion_outcome:'passed'," +
			"work_identity:{mode:'blueprint',skill:'dev-render-satellite',blueprint:'satellite-network-v2',phase:'network-photo-gate',units:[]}};});";
		const result = spawnSync("bun", ["-e", code], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
		});
		expect(result.status, result.stdout + result.stderr).toBe(0);
	}

	function advanceBare(fx: CloseFixture, phase: string): { status: number; out: string } {
		const result = spawnSync("bun", [ADVANCE, "--from", phase], {
			cwd: fx.sandbox,
			encoding: "utf8",
			env: { ...process.env, ...fx.env },
			timeout: 30000,
		});
		return { status: result.status ?? 1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
	}

	// #919 zero-close: the reported sequence. Homepage design completes
	// through the real close; the walk rewinds to the photo gate through the
	// real rewind CLI; a photo-only repair closes the gate; the re-entry owes
	// no design work. The re-entry prep must rewrite the manifest to the owed
	// set (empty) and the close must pass, because rewindChecked and
	// advanceFromChecked both stamp a fresh phase_entered_at, so the new
	// entry can never compare equal to the stamp the earlier entry wrote.
	// Deliberate break forcing sameEntry true in design-prep.ts keeps the
	// stale pending row and the close refuses with #919's exact text
	// "matches no admitted record's inputs.manifest_path".
	test("#919 zero-close: rewind past homepage design, re-entry with nothing owed rewrites the manifest empty and closes", () => {
		const fx = closeFixture({ "site-1": {} });
		try {
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["site-1.json"]);
			completeSiteDesign(fx, "site-1", 1, 1, 0);
			const e1 = readEnteredAt(fx);
			const originalClose = close(fx);
			expect(originalClose.status, originalClose.out).toBe(0);
			expect(originalClose.out).toContain(PHASE + " -> network-build");

			const rewound = rewind(fx, "network-photo-gate");
			expect(rewound.status, rewound.out).toBe(0);
			expect(rewound.out).toContain("network-build -> network-photo-gate");
			const e2 = readEnteredAt(fx);
			expect(e2).toBeGreaterThan(e1);

			seedCompletedPhotoGate(fx);
			const gateClose = advanceBare(fx, "network-photo-gate");
			expect(gateClose.status, gateClose.out).toBe(0);
			expect(gateClose.out).toContain("network-photo-gate -> " + PHASE);
			const e3 = readEnteredAt(fx);
			expect(e3).toBeGreaterThan(e1);

			prep(fx);
			expect(handoffs(fx.artifact)).toEqual([]);
			const manifest = loadYaml(manifestText(fx)) as { phase_entered_at: number; units: unknown[] };
			expect(Array.isArray(manifest.units) ? manifest.units.length : -1).toBe(0);
			expect(manifest.phase_entered_at).toBe(e3);

			const result = close(fx);
			expect(result.status, result.out).toBe(0);
			expect(result.out).toContain(PHASE + " -> network-build");
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 1: plan, site designs, a repair round and a zero-unit prep close on the frozen manifest", () => {
		const fx = closeFixture({ "site-1": {}, "site-2": {} }, { directions: false });
		try {
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["network-plan.json"]);
			const planEmitted = emittedHandoff(fx, "network-plan.json");
			const planHandoff = JSON.parse(readFileSync(planEmitted, "utf8")) as { id: string };
			const planSpec = admit(fx, planEmitted);
			writeDirections(fx.artifact, { "site-1": {}, "site-2": {} });
			const planLog = writeDoneLog(fx, planHandoff.id, "network-plan", [
				"/" + join("seo", "satellite-network", CLOSE_NETWORK, "00-network", "homepage-directions.json").replace(/\\/g, "/"),
			]);
			evalAttempt(fx, join(fx.specRoot, planSpec), planLog);
			stampComplete(fx, recordKey(planSpec));

			prep(fx);
			expect(handoffs(fx.artifact).sort()).toEqual(["site-1.json", "site-2.json"]);
			const frozen = manifestText(fx);
			completeSiteDesign(fx, "site-1", 1, 1, 0);
			completeSiteDesign(fx, "site-2", 1, 1, 0);

			writeFileSync(
				join(fx.artifact, "site-1", "05-design-system", "design-review-request.json"),
				JSON.stringify({ reasons: ["same hero as site-2"] })
			);
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["site-1.json"]);
			expect(manifestText(fx)).toBe(frozen);
			completeSiteDesign(fx, "site-1", 1, 2, 1);

			prep(fx);
			expect(handoffs(fx.artifact)).toEqual([]);
			expect(manifestText(fx)).toBe(frozen);

			// #702's terminal state: the record's handoff files are gone.
			deleteRecordHandoffs(fx);
			const result = close(fx);
			expect(result.status, result.out).toBe(0);
			expect(result.out).toContain(PHASE + " -> network-build");
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 2: a site-only entry on existing directions closes the same way", () => {
		const fx = closeFixture({ "site-1": {} });
		try {
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["site-1.json"]);
			const frozen = manifestText(fx);
			completeSiteDesign(fx, "site-1", 1, 1, 0);

			prep(fx);
			expect(handoffs(fx.artifact)).toEqual([]);
			expect(manifestText(fx)).toBe(frozen);

			deleteRecordHandoffs(fx);
			const result = close(fx);
			expect(result.status, result.out).toBe(0);
			expect(result.out).toContain(PHASE + " -> network-build");
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 3: an unfinished site design refuses the close naming the site, display copy completed or not", () => {
		const fx = closeFixture({ "site-1": { homeDisplay: false }, "site-2": {} });
		try {
			prep(fx);
			// site-1 owes a design but is deferred behind display copy; the
			// frozen manifest still names it, so the close refuses on coverage.
			expect(handoffs(fx.artifact)).toEqual(["site-2.json"]);
			const frozen = manifestText(fx);
			const frozenUnits = (loadYaml(frozen) as { units: { unit_id: string }[] }).units
				.map((unit) => unit.unit_id).sort();
			expect(frozenUnits).toEqual(["site-1", "site-2"]);
			completeSiteDesign(fx, "site-2", 1, 1, 0);

			const copyEmitted = join(fx.artifact, "00-network", "display-copy-handoffs", "site-1.json");
			expect(existsSync(copyEmitted)).toBe(true);
			const copyHandoff = JSON.parse(readFileSync(copyEmitted, "utf8")) as { id: string };
			const copySpec = admit(fx, copyEmitted, "write-satellite-content");
			writeFileSync(
				join(fx.artifact, "site-1", "04-content", "home-display.json"),
				JSON.stringify({ schema_version: 1, headline: { text: "h", claims: [] }, lines: [] })
			);
			const copyLog = writeDoneLog(
				fx, copyHandoff.id, "site-1",
				["/" + join("seo", "satellite-network", CLOSE_NETWORK, "site-1", "04-content", "home-display.json").replace(/\\/g, "/")],
				"write-satellite-content"
			);
			evalIfUnitDispatch(fx, join(fx.specRoot, copySpec), copyLog);
			stampComplete(fx, recordKey(copySpec));

			// The copy completion wrote no design outcome for site-1.
			const storePath = join(fx.artifact, "00-network", "unit-outcomes.json");
			if (existsSync(storePath)) {
				const store = JSON.parse(readFileSync(storePath, "utf8")) as {
					requests: Record<string, { units: Record<string, { disposition: string }> }>;
				};
				for (const request of Object.values(store.requests)) {
					expect(request.units["site-1"]?.disposition ?? "absent").not.toBe("complete");
				}
			}

			// Close before the design-emitting re-prep: site-1 owes a design, so
			// the frozen manifest refuses coverage naming it. Pre-change the
			// manifest held only site-2 and the close passed silently.
			const result = close(fx);
			expect(result.status, result.out).toBe(1);
			expect(result.out).toContain("site-1");

			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["site-1.json"]);
			expect(manifestText(fx)).toBe(frozen);
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("a later design entry closes after an unrelated site restores its prior package", () => {
		const fx: CloseFixture = closeFixture({
			"site-1": {},
			"site-2": { hasPackage: true, built: true, bindingRepair: { evidence: "headline binding drift" } },
		});
		try {
			const packagePath: string = join(fx.artifact, "site-2", "05-design-system", "site-design", "manifest.json");
			const baseline: string = readFileSync(packagePath, "utf8");
			prep(fx);
			const previous: { inventory_generation: number } = loadYaml(manifestText(fx)) as { inventory_generation: number };
			completeSiteDesign(fx, "site-1", 1, 1, 0);
			completeSiteDesign(fx, "site-2", 1, 2, 1);
			const first: { status: number; out: string } = close(fx);
			expect(first.status, first.out).toBe(0);

			// Discard restores the prior package and removes the later repair request.
			writeFileSync(packagePath, baseline);
			rmSync(join(fx.artifact, "site-2", "05-design-system", "site-design", "binding-repair.json"));
			const entry = spawnSync("bun", [
				join(REPO_ROOT, ".claude", "workflow", "scripts", "enter-blueprint.ts"),
				"satellite-network-v2", "--bind", "network_id=" + CLOSE_NETWORK, "--at", PHASE,
			], { cwd: fx.sandbox, encoding: "utf8", env: { ...process.env, ...fx.env } });
			expect(entry.status, entry.stdout + entry.stderr).toBe(0);
			writeFileSync(join(fx.artifact, "00-network", "homepage-design-request.json"), JSON.stringify({ operator_named_sites: ["site-1"], operator_reasons: { "site-1": "operator reason for site-1" } }));
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual(["site-1.json"]);
			const frozen: string = manifestText(fx);
			completeSiteDesign(fx, "site-1", 2, 2, 0);
			prep(fx);
			expect(handoffs(fx.artifact)).toEqual([]);
			expect(manifestText(fx)).toBe(frozen);
			const result: { status: number; out: string } = close(fx);
			expect(result.status, result.out).toBe(0);
			const manifest: { inventory_generation: number; units: { unit_id: string }[] } = loadYaml(frozen) as { inventory_generation: number; units: { unit_id: string }[] };
			expect(manifest.units.map((unit) => unit.unit_id)).toEqual(["site-1"]);
			expect(manifest.inventory_generation).toBe(previous.inventory_generation + 1);
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("legacy recovery without stored identity executes with the active network binding", () => {
		const fx: CloseFixture = closeFixture({ "site-1": {} });
		try {
			prep(fx);
			completeSiteDesign(fx, "site-1", 1, 1, 0);
			const code: string = "const m=require(" + JSON.stringify(HOOK_STATE) + ");" +
				"m.mutateHookStateStrict(s=>{for(const r of Object.values(s.skill_dispatches))delete r.work_identity;});";
			const legacy = spawnSync("bun", ["-e", code], {
				cwd: fx.sandbox, encoding: "utf8", env: { ...process.env, ...fx.env },
			});
			expect(legacy.status, legacy.stdout + legacy.stderr).toBe(0);
			deleteRecordHandoffs(fx);

			const result: { status: number; out: string } = close(fx);
			expect(result.status, result.out).toBe(1);
			expect(result.out).toContain("enter-blueprint.ts");
			const args: string[] = result.out.slice(result.out.indexOf("enter-blueprint.ts") + "enter-blueprint.ts".length).trim().split(/\s+/);
			const recovery = spawnSync("bun", [join(REPO_ROOT, ".claude", "workflow", "scripts", "enter-blueprint.ts"), ...args], {
				cwd: fx.sandbox, encoding: "utf8", env: { ...process.env, ...fx.env },
			});
			expect(recovery.status, recovery.stdout + recovery.stderr).toBe(0);
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});

	test("criterion 4: a pre-change record with a gone handoff file gets the named step-7 refusal; untied records do not block", () => {
		const fx = closeFixture({ "site-1": {} });
		try {
			prep(fx);
			completeSiteDesign(fx, "site-1", 1, 1, 0);

			// A record admitted before the change (old-shape work identity),
			// opened after this entry, whose handoff file never existed. The
			// untied record predates the entry and must not block.
			const stateMd = readFileSync(join(fx.specRoot, "workspaces", "seo", "orchestrator", "state.md"), "utf8");
			const enteredAt = Number((stateMd.match(/phase_entered_at:\s*(\d+)/) ?? [])[1]);
			expect(Number.isFinite(enteredAt), stateMd).toBe(true);
			const ghostIdentity = (key: string) => ({
				skill: "design-satellite-homepage",
				handoff_path: key,
				blueprint: "satellite-network-v2",
				bindings: { network_id: CLOSE_NETWORK },
				phase: PHASE,
				phase_entered_at: enteredAt,
				units: ["site-9"],
			});
			const ghost = {
				session_id: "s-ghost",
				skill: "design-satellite-homepage",
				handoff_path: ".spec/handoffs/gone-ghost.json",
				log_path: ".spec/workspaces/seo/satellite-network/" + CLOSE_NETWORK + "/design-logs/gone-ghost.md",
				window_key: ".spec/handoffs/gone-ghost.json",
				opened_at: enteredAt + 1,
				work_identity: ghostIdentity(".spec/handoffs/gone-ghost.json"),
			};
			// No stored fields at all: tied by skill + opened_at per the same rule.
			const noid = {
				session_id: "s-noid",
				skill: "design-satellite-homepage",
				handoff_path: ".spec/handoffs/gone-noid.json",
				log_path: ".spec/workspaces/seo/satellite-network/" + CLOSE_NETWORK + "/design-logs/gone-noid.md",
				window_key: ".spec/handoffs/gone-noid.json",
				opened_at: enteredAt + 1,
			};
			const untied = {
				session_id: "s-untied",
				skill: "design-satellite-homepage",
				handoff_path: ".spec/handoffs/gone-untied.json",
				log_path: ".spec/workspaces/seo/satellite-network/" + CLOSE_NETWORK + "/design-logs/gone-untied.md",
				window_key: ".spec/handoffs/gone-untied.json",
				opened_at: enteredAt - 100,
				work_identity: {
					...ghostIdentity(".spec/handoffs/gone-untied.json"),
					phase_entered_at: enteredAt - 100,
				},
			};
			// skill_dispatches is strict-owned state: only a mutation inside the
			// strict lock persists; writeHookState would restore the on-disk map.
			const code =
				"const m=require(" + JSON.stringify(HOOK_STATE) + ");" +
				"m.mutateHookStateStrict((s)=>{" +
				"s.skill_dispatches=s.skill_dispatches||{};" +
				"s.skill_dispatches['.spec/handoffs/gone-ghost.json']=" + JSON.stringify(ghost) + ";" +
				"s.skill_dispatches['.spec/handoffs/gone-noid.json']=" + JSON.stringify(noid) + ";" +
				"s.skill_dispatches['.spec/handoffs/gone-untied.json']=" + JSON.stringify(untied) + ";" +
				"});"
			const seed = spawnSync("bun", ["-e", code], {
				cwd: fx.sandbox, encoding: "utf8", env: { ...process.env, ...fx.env },
			});
			expect(seed.status, seed.stdout + seed.stderr).toBe(0);

			const result = close(fx);
			expect(result.status, result.out).toBe(1);
			expect(result.out).toContain("gone-ghost");
			expect(result.out).toContain("gone-noid");
			expect(result.out).toContain("enter-blueprint.ts satellite-network-v2");
			expect(result.out).toContain("network-build");
			expect(result.out).not.toContain("matches no admitted record");
			expect(result.out).not.toContain("gone-untied");
		} finally {
			rmSync(fx.sandbox, { recursive: true, force: true });
		}
	});
});

describe("redesign carries reason (redesign-carries-reason)", () => {
	const CHECK_INSTRUCTIONS = join(import.meta.dir, "..", "scripts", "check-design-instructions.ts");
	const DEAD_GATE_REASON = 'SITE_PACKAGE_TEXT_REPEAT: site-1/05-design-system/site-design/chrome.html: "Gone repeat." also on site-2';
	const OPERATOR_REASON = "Draw a new logo; the saved mark copies site-2's";

	function requestPath(root: string): string {
		return join(root, "00-network", "homepage-design-request.json");
	}

	function writeBlocked(root: string, rows: { site: string; revision: number; reasons: string[] }[]): void {
		writeFileSync(
			join(root, "00-network", "homepage-design-blocked.json"),
			JSON.stringify(rows.map((row) => ({ ...row, at: "2026-11-01T00:00:00.000Z" })))
		);
	}

	// Schema-valid photos keep the gate collection free of input failures,
	// so the dead-reason filter can drop a reason the collector no longer sees.
	function validPhotos(root: string, siteIds: string[]): void {
		for (const siteId of siteIds) {
			writeFileSync(join(root, siteId, "06-images", "photos.json"), JSON.stringify({
				_schema_version: "1.0.0", entries: [], _content_hashes: {}
			}));
		}
	}

	function specPath(root: string, siteId: string): string {
		return join(root, "00-network", "homepage-design-specs", siteId + ".yaml");
	}

	test("criterion 1: an operator redesign of a packaged site carries revision, operator text, live review reasons and current blocked rows", () => {
		const root = fixtureNetwork({
			"site-1": {
				hasPackage: true, cycle: 2, revision: 3, repairsUsed: 1,
				reviewRequest: { reasons: [DEAD_GATE_REASON, "logo mirrors site-2's mark"], pairs: [["site-1", "site-2"]] },
			},
			"site-2": { hasPackage: true },
		}, { operatorNamed: ["site-1"], operatorReasons: { "site-1": OPERATOR_REASON } });
		try {
			validPhotos(root, ["site-1", "site-2"]);
			writeBlocked(root, [
				{ site: "site-1", revision: 3, reasons: ["logo still mirrors site-2's mark"] },
				{ site: "site-2", revision: 3, reasons: ["another site's reason"] },
			]);
			const result = run("test-network", root);
			expect(result.status, result.out).toBe(0);
			const emitted = spec(root, "site-1");
			expect(emitted.repair).toBeUndefined();
			expect(emitted.redesign).toEqual({
				replaced_revision: 3,
				operator_reason: OPERATOR_REASON,
				gate_reasons: ["logo mirrors site-2's mark", "logo still mirrors site-2's mark"],
			});
			const handoff = readHandoff(root, "site-1.json");
			expect(String(handoff.objective)).toMatch(/redesign/i);
			expect(String(handoff.objective)).toContain("revision 3");
			expect(String(handoff.objective)).toContain("spec.redesign");
			const check = spawnSync("bun", [CHECK_INSTRUCTIONS, "--spec", specPath(root, "site-1")], { encoding: "utf8" });
			expect(check.status, (check.stdout ?? "") + (check.stderr ?? "")).toBe(0);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("criterion 2: a blocked row at an earlier revision is not carried", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 3, repairsUsed: 1 },
		}, { operatorNamed: ["site-1"], operatorReasons: { "site-1": OPERATOR_REASON } });
		try {
			writeBlocked(root, [
				{ site: "site-1", revision: 2, reasons: ["reason against revision 2"] },
				{ site: "site-1", revision: 3, reasons: ["reason against revision 3"] },
			]);
			const result = run("test-network", root);
			expect(result.status, result.out).toBe(0);
			expect((spec(root, "site-1").redesign as { gate_reasons?: string[] } | undefined)?.gate_reasons)
				.toEqual(["reason against revision 3"]);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("a repeated rendered-review block carries only the latest revision's reasons", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 4, repairsUsed: 1 },
		}, { operatorNamed: ["site-1"], operatorReasons: { "site-1": OPERATOR_REASON } });
		try {
			const earlier = { site: "site-1", revision: 2, reasons: ["mark repeats site-2"], at: "2026-11-01T00:00:00Z" };
			const current = { site: "site-1", revision: 4, reasons: ["header clips the menu"], at: "2026-11-19T00:00:00Z" };
			writeFileSync(
				join(root, "00-network", "homepage-design-blocked.json"),
				JSON.stringify(mergeBlockedVarietyRows([earlier], [current]))
			);
			const result = run("test-network", root);
			expect(result.status, result.out).toBe(0);
			expect(spec(root, "site-1").redesign).toMatchObject({
				replaced_revision: 4,
				gate_reasons: current.reasons,
			});
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	describe("criterion 3: a request naming a pending site refuses without a usable reason", () => {
		const refusals: { name: string; reasons: unknown; names: string }[] = [
			{ name: "no entry for the named site", reasons: {}, names: "site-1" },
			{ name: "no operator_reasons field", reasons: undefined, names: "site-1" },
			{ name: "a blank entry", reasons: { "site-1": "   " }, names: "site-1" },
			{ name: "a non-object operator_reasons (string)", reasons: "redo site-1", names: "operator_reasons" },
			{ name: "a non-object operator_reasons (array)", reasons: ["redo site-1"], names: "operator_reasons" },
			{ name: "a key outside operator_named_sites", reasons: { "site-1": OPERATOR_REASON, "site-9": "stray" }, names: "site-9" },
		];
		for (const refusal of refusals) {
			test(refusal.name + " refuses DESIGN_REQUEST_INVALID and emits no unit", () => {
				const root = fixtureNetwork(
					{ "site-1": { hasPackage: true, revision: 2 }, "site-2": {} },
					{ operatorNamed: ["site-1"], operatorReasons: refusal.reasons },
				);
				try {
					const before = readFileSync(requestPath(root), "utf8");
					const result = run("test-network", root);
					expect(result.status).not.toBe(0);
					expect(result.out).toContain("DESIGN_REQUEST_INVALID");
					expect(result.out).toContain(refusal.names);
					expect(handoffs(root)).toEqual([]);
					expect(existsSync(specPath(root, "site-1"))).toBe(false);
					expect(existsSync(specPath(root, "site-2"))).toBe(false);
					expect(readFileSync(requestPath(root), "utf8")).toBe(before);
				} finally {
					rmSync(root, { recursive: true, force: true });
				}
			});
		}

		test("a request already consumed for the site needs no reason for it", () => {
			const root = fixtureNetwork({ "site-1": { hasPackage: true, revision: 2 } });
			try {
				writeFileSync(requestPath(root), JSON.stringify({
					operator_named_sites: ["site-1"],
					consumed_at: "2026-11-01T00:00:00.000Z",
					design_revisions: { "site-1": 2 },
				}));
				const result = run("test-network", root);
				expect(result.status, result.out).toBe(0);
				expect(handoffs(root)).toEqual([]);
			} finally {
				rmSync(root, { recursive: true, force: true });
			}
		});
	});

	test("criterion 4: moved inputs carry the replaced revision only, a package-less operator unit carries the text only, create and repair carry none", () => {
		const roots: string[] = [];
		try {
			const moved = fixtureNetwork({ "site-1": { hasPackage: true, cycle: 1, revision: 2, planInputs: "mismatch" } });
			roots.push(moved);
			expect(run("test-network", moved).status).toBe(0);
			expect(spec(moved, "site-1").redesign).toEqual({ replaced_revision: 2, gate_reasons: [] });
			expect(String(readHandoff(moved, "site-1.json").objective)).toContain("revision 2");

			const fresh = fixtureNetwork({ "site-1": { built: true } }, { operatorNamed: ["site-1"], operatorReasons: { "site-1": OPERATOR_REASON } });
			roots.push(fresh);
			expect(run("test-network", fresh).status).toBe(0);
			expect(spec(fresh, "site-1").redesign).toEqual({ operator_reason: OPERATOR_REASON, gate_reasons: [] });
			expect(readHandoff(fresh, "site-1.json").objective).toBe("Design the homepage for site site-1 of network test-network.");

			const create = fixtureNetwork({ "site-1": {} });
			roots.push(create);
			expect(run("test-network", create).status).toBe(0);
			expect(spec(create, "site-1").redesign).toBeUndefined();

			const repair = fixtureNetwork({
				"site-1": { hasPackage: true, cycle: 2, revision: 1, repairsUsed: 0, reviewRequest: { reasons: ["too similar to site-2"] } },
			});
			roots.push(repair);
			expect(run("test-network", repair).status).toBe(0);
			expect(spec(repair, "site-1").repair).toBeDefined();
			expect(spec(repair, "site-1").redesign).toBeUndefined();
		} finally {
			for (const root of roots) rmSync(root, { recursive: true, force: true });
		}
	});

	test("criterion 5: an edited reason rewrites the outstanding spec only, an identical rerun writes nothing, a finished run is never re-tasked", () => {
		const root = fixtureNetwork({
			"site-1": { hasPackage: true, cycle: 2, revision: 3, repairsUsed: 0, reviewRequest: { reasons: ["hero repeats site-2's"] } },
		}, { operatorNamed: ["site-1"], operatorReasons: { "site-1": "first reason" } });
		const specRoot = join(root, ".spec");
		seatWorkspaceState(specRoot);
		const specEnv = { TAMDOMA_TEST_SPEC_ROOT: specRoot };
		const handoffFile = join(root, "00-network", "homepage-design-handoffs", "site-1.json");
		const editReason = (reason: string): void => {
			const request = JSON.parse(readFileSync(requestPath(root), "utf8")) as Record<string, unknown>;
			writeFileSync(requestPath(root), JSON.stringify({ ...request, operator_reasons: { "site-1": reason } }));
		};
		try {
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(spec(root, "site-1").redesign).toMatchObject({ operator_reason: "first reason", gate_reasons: ["hero repeats site-2's"] });
			const handoffBytes = readFileSync(handoffFile, "utf8");

			editReason("second reason");
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(spec(root, "site-1").redesign).toEqual({
				replaced_revision: 3, operator_reason: "second reason", gate_reasons: ["hero repeats site-2's"],
			});
			expect(readFileSync(handoffFile, "utf8")).toBe(handoffBytes);

			const past = new Date("2026-01-01T00:00:00.000Z");
			utimesSync(handoffFile, past, past);
			utimesSync(specPath(root, "site-1"), past, past);
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(statSync(handoffFile).mtimeMs).toBe(past.getTime());
			expect(statSync(specPath(root, "site-1")).mtimeMs).toBe(past.getTime());

			const handoffId = String(readHandoff(root, "site-1.json").id);
			seedDoneLog(specRoot, NETWORK, handoffId);
			const specBytes = readFileSync(specPath(root, "site-1"), "utf8");
			editReason("third reason after the run finished");
			expect(run(NETWORK, root, specEnv).status).toBe(0);
			expect(readFileSync(specPath(root, "site-1"), "utf8")).toBe(specBytes);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
