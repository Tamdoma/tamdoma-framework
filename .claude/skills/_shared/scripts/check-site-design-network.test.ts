// Network check for repeated package/design text across a satellite
// network's site folders (check-site-design.ts --network): package repeat
// findings print SITE_PACKAGE_TEXT_REPEAT lines, emit a merged
// design-review-request.json per carrier site, and exit 1; plan-title and
// non-package peers join the comparison through the collector; read-only
// sites are compared but never receive a request; input failures exit 1
// naming the source.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { satelliteConfigFixture } from "../../../hooks/tests/harness/satellite-config-fixture";

const CHECK = join(
	dirname(fileURLToPath(import.meta.url)),
	"check-site-design.ts"
);
const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

// The check resolves control files through CLAUDE_PROJECT_DIR +
// TAMDOMA_TEST_SPEC_ROOT, so each case stages a throwaway repo root holding
// only .claude links and the network's spec dir.
interface RunRoot { root: string; specRoot: string; claudeLinked: boolean }

const runRoots: RunRoot[] = [];

const newRunRoot = (): RunRoot => {
	const root = mkdtempSync(join(tmpdir(), "check-site-design-network-"));
	const specRoot = join(root, ".spec");
	mkdirSync(join(root, ".claude"), { recursive: true });
	for (const entry of readdirSync(join(REPO, ".claude"), { withFileTypes: true })) {
		symlinkSync(join(REPO, ".claude", entry.name), join(root, ".claude", entry.name), entry.isDirectory() ? "dir" : "file");
	}
	mkdirSync(specRoot, { recursive: true });
	const run: RunRoot = { root, specRoot, claudeLinked: true };
	runRoots.push(run);
	return run;
};

const writeJson = (path: string, value: unknown): void => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
};

const writeText = (path: string, value: string): void => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, value);
};

// Control files for one network id under the run root's spec dir, in the
// layout networkControlRoot/networkArtifactRoot resolve: config + ledger
// under .spec/workspaces/.../networks/<id>, sites under seo/satellite-network/<id>.
const stageNetworkControl = (
	run: RunRoot,
	networkId: string,
	sites: Array<{ siteId: string; state: string }>
): void => {
	const control = join(run.specRoot, "workspaces", "seo", "satellite-network", networkId);
	writeJson(join(control, "satellite-network-config.json"), satelliteConfigFixture({
		network_id: networkId,
		sites: sites.map((site, index) => ({
			site_id: site.siteId,
			site_type: "info_or_blog",
			working_title: site.siteId + " Fixture",
			persona_angle: "Fixture publisher",
			target_city: "Tucson",
			region: "AZ",
			target_keywords: ["fixture " + site.siteId],
			domain: { mode: "new", preferred_name: site.siteId + "-" + index + ".example" }
		}) as never)
	}));
	writeJson(join(control, "ledger.json"), {
		_schema_version: "0.4.0",
		network_id: networkId,
		config_hash: "hash",
		current_state: "building",
		created_at: "2026-05-10T00:00:00.000Z",
		updated_at: "2026-05-10T00:00:00.000Z",
		sites: sites.map((site, index) => ({
			site_id: site.siteId,
			site_type: "info_or_blog",
			current_state: site.state,
			artifact_root: "seo/satellite-network/" + networkId + "/" + site.siteId,
			domain: { mode: "new", name: site.siteId + "-" + index + ".example", status: "planned" },
			drip_state: "pending",
			drip_last_run_ts: null,
			last_updated_at: "2026-05-10T00:00:00.000Z"
		})),
		phase_log: [],
		drip_history: [],
		teardown: null,
		indexing: [],
		operator_intents: [],
		update_cycles: []
	});
};

// The collector's required surface for a required site (a writable --network
// site or one with build history): the accepted page set record plus the
// renderer-required files, with per-site text so nothing repeats by accident.
const stageSiteScaffold = (
	networkRoot: string,
	siteId: string,
	opts: { packaged?: boolean; display?: boolean } = {}
): void => {
	const siteRoot = join(networkRoot, siteId);
	writeJson(join(siteRoot, "01-persona", "persona.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		business_name: "Biz " + siteId,
		tone: "plain",
		archetype: "guide"
	});
	writeJson(join(siteRoot, "02-schema", "schema.json"), { _schema_version: "1.0.0", site_id: siteId, pages: [] });
	writeJson(join(siteRoot, "03-ia", "sitemap.json"), sitemapPage(siteId, siteId + " title"));
	writeJson(join(siteRoot, "04-content", "weave-manifest.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		placed_dilutor_urls: [],
		pages: [{ slug: "home", kind: "home", source: "generated", url: "/" }]
	});
	writeText(join(siteRoot, "04-content", "pages", "home.md"),
		"---\ntitle: Home of " + siteId + "\nmeta_description: Home of " + siteId + " meta.\n---\n\nBody copy for " + siteId + " only.\n");
	writeJson(join(siteRoot, "04-content", "chrome.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		nav_labels: {},
		menu_label: "Menu " + siteId,
		not_found: { heading: "Not found " + siteId, body: "Missing page copy for " + siteId + ".", return_link: "Home " + siteId },
		footer_line: "Footer line for " + siteId + " only."
	});
	if (opts.packaged === true && opts.display !== false) {
		writeJson(join(siteRoot, "04-content", "home-display.json"), {
			schema_version: 1,
			headline: { text: "Headline for " + siteId + ".", claims: [] },
			lines: []
		});
	}
};

const packageDir = (networkRoot: string, siteId: string): string =>
	join(networkRoot, siteId, "05-design-system", "site-design");

// A valid-enough saved package for the check: manifest declares the chrome
// and stylesheet files the comparison reads.
const writePackage = (networkRoot: string, siteId: string, opts: { chrome?: string; stylesheet?: string } = {}): void => {
	const dir = packageDir(networkRoot, siteId);
	writeJson(join(dir, "manifest.json"), {
		manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0,
		theme_mode: "light", direction: "fixture direction",
		palette: {}, fonts: [], acceptance: null,
		templates: { home: "templates/home.html" },
		chrome: "chrome.html", stylesheet: "site.css", logo: "logo.svg", mark: "mark.svg"
	});
	writeText(join(dir, "chrome.html"), opts.chrome ?? "<html><body>{{{body}}}</body></html>\n");
	writeText(join(dir, "site.css"), opts.stylesheet ?? "/* " + siteId + " */\n");
	writeText(join(dir, "templates", "home.html"), "<main><h1>" + siteId + "</h1></main>\n");
	writeText(join(dir, "logo.svg"), "<svg viewBox=\"0 0 1 1\"></svg>\n");
	writeText(join(dir, "mark.svg"), "<svg viewBox=\"0 0 1 1\"></svg>\n");
};

const sitemapPage = (siteId: string, title: string): Record<string, unknown> => ({
	_schema_version: "0.1.0",
	site_id: siteId,
	site_type: "info_or_blog",
	niche: "fixture niche",
	geography: { city: "Tucson", region: "AZ", country: "US" },
	seed: "seed-" + siteId,
	pages: [{ url_path: "/", slug: "home", page_kind: "home", parent_url_path: null, display_title: title, depth: 0 }]
});

// Runs check-site-design.ts --network against a staged network dir. Sites
// are ledger rows in the control staging; the artifact root resolves to
// <root>/seo/satellite-network/<networkId>.
const runNetwork = (
	run: RunRoot,
	networkId: string,
): { status: number; stdout: string; stderr: string } => {
	const networkRoot = join(run.root, "seo", "satellite-network", networkId);
	const r = spawnSync("bun", [CHECK, "--network", networkRoot], {
		cwd: run.root,
		env: { ...process.env, CLAUDE_PROJECT_DIR: run.root, TAMDOMA_TEST_SPEC_ROOT: run.specRoot },
		encoding: "utf8",
	});
	return { status: r.status ?? 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
};

const requestPath = (run: RunRoot, networkId: string, siteId: string): string =>
	join(run.root, "seo", "satellite-network", networkId, siteId, "05-design-system", "design-review-request.json");

afterAll(() => {
	for (const run of runRoots) rmSync(run.root, { recursive: true, force: true });
});

const REPEAT = "Same footer claim every site.";

describe("network check repeats", () => {
	test("refuses a repeated package sentence across two sites, requests the carrier only", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-a", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-a");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		stageSiteScaffold(networkRoot, "site-2", { packaged: true });
		writePackage(networkRoot, "site-1", { chrome: `<html><body><footer>${REPEAT}</footer>{{{body}}}</body></html>\n` });
		writePackage(networkRoot, "site-2", { chrome: `<html><body><footer>${REPEAT}</footer>{{{body}}}</body></html>\n` });
		const r = runNetwork(run, "net-a");
		expect(r.status).toBe(1);
		expect(r.stdout).toContain("SITE_PACKAGE_TEXT_REPEAT");
		expect(r.stdout).toContain("site-1");
		expect(r.stdout).toContain("site-2");
		expect(r.stdout).toContain(REPEAT);
		expect(existsSync(requestPath(run, "net-a", "site-1"))).toBe(true);
		expect(existsSync(requestPath(run, "net-a", "site-2"))).toBe(true);
	});

	test("exits 0 silently when no package repeats exist", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-b", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-b");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		stageSiteScaffold(networkRoot, "site-2", { packaged: true });
		writePackage(networkRoot, "site-1", { chrome: "<html><body><footer>Unique footer one.</footer>{{{body}}}</body></html>\n" });
		writePackage(networkRoot, "site-2", { chrome: "<html><body><footer>Unique footer two.</footer>{{{body}}}</body></html>\n" });
		const r = runNetwork(run, "net-b");
		expect(r.status).toBe(0);
		expect(r.stdout.trim()).toBe("");
		expect(existsSync(requestPath(run, "net-b", "site-1"))).toBe(false);
	});

	test("a package heading that equals another site's plan-made display title repeats", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-c", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-c");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		stageSiteScaffold(networkRoot, "site-2", { packaged: true });
		writeJson(join(networkRoot, "site-1", "03-ia", "sitemap.json"), sitemapPage("site-1", "Desert Drain Service"));
		writeJson(join(networkRoot, "site-2", "03-ia", "sitemap.json"), sitemapPage("site-2", "Desert Drain Service"));
		writePackage(networkRoot, "site-1", { chrome: "<html><body><h1>Desert Drain Service</h1>{{{body}}}</body></html>\n" });
		writePackage(networkRoot, "site-2", { chrome: "<html><body><h1>Different Title</h1>{{{body}}}</body></html>\n" });
		const r = runNetwork(run, "net-c");
		expect(r.status).toBe(1);
		expect(r.stdout).toContain("SITE_PACKAGE_TEXT_REPEAT");
		expect(r.stdout).toContain("site-1");
		expect(r.stdout).toContain("site-2");
		expect(existsSync(requestPath(run, "net-c", "site-1"))).toBe(true);
		expect(existsSync(requestPath(run, "net-c", "site-2"))).toBe(false);
	});

	test("a read-only site is compared but never receives a request", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-d", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "live" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-d");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		stageSiteScaffold(networkRoot, "site-2", { packaged: true });
		writeJson(join(networkRoot, "site-2", "04-content", "chrome.json"), {
			_schema_version: "1.0.0",
			site_id: "site-2",
			nav_labels: {},
			menu_label: "Menu site-2",
			not_found: { heading: "Not found site-2", body: "Missing copy for site-2.", return_link: "Home site-2" },
			footer_line: REPEAT
		});
		writePackage(networkRoot, "site-1", { chrome: `<html><body><footer>${REPEAT}</footer>{{{body}}}</body></html>\n` });
		writePackage(networkRoot, "site-2");
		const r = runNetwork(run, "net-d");
		expect(r.status).toBe(1);
		expect(r.stdout).toContain("SITE_PACKAGE_TEXT_REPEAT");
		expect(existsSync(requestPath(run, "net-d", "site-1"))).toBe(true);
		expect(existsSync(requestPath(run, "net-d", "site-2"))).toBe(false);
	});

	test("an input failure exits 1 naming site and file, with no request", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-e", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-e");
		// Non-packaged sites pin a renderer below the package floor, so the
		// required surface is the collector's own set (weave-manifest and on).
		for (const siteId of ["site-1", "site-2"]) {
			writeJson(join(networkRoot, siteId, "07-build", "build-record.json"), {
				_schema_version: "1.0.0",
				site_id: siteId,
				renderer_version: "1.11.0",
				site_url: "https://" + siteId + ".fixture.test",
				dist_tree_hash: "sha256:fixture",
				input_hashes: {
					persona: "sha256:a", sitemap: "sha256:a", page_schema: "sha256:a",
					link_plan: "sha256:a", dilutors: "sha256:a", content: "sha256:a",
					weave_manifest: "sha256:a", tokens: "sha256:a", images: "sha256:a",
					variant_assignment: "sha256:a", chrome: "sha256:a", chrome_plan: "sha256:a",
					design: "sha256:a", home_display: "sha256:a"
				},
				built_at: "2026-05-10T00:00:00.000Z"
			});
		}
		stageSiteScaffold(networkRoot, "site-1");
		// site-2 lacks weave-manifest.json entirely.
		const r = runNetwork(run, "net-e");
		expect(r.status).toBe(1);
		expect(r.stdout + r.stderr).toContain("site-2");
		expect(r.stdout + r.stderr).toContain("weave-manifest.json");
		expect(existsSync(requestPath(run, "net-e", "site-2"))).toBe(false);
	});

	test("a pending request merges new reasons beside its own; a consumed one is replaced", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-g", [{ siteId: "site-1", state: "building" }, { siteId: "site-2", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-g");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		stageSiteScaffold(networkRoot, "site-2", { packaged: true });
		writePackage(networkRoot, "site-1", { chrome: `<html><body><footer>${REPEAT}</footer>{{{body}}}</body></html>\n` });
		writePackage(networkRoot, "site-2", { chrome: `<html><body><footer>${REPEAT}</footer>{{{body}}}</body></html>\n` });
		// Pending request on site-1: the gate adds its reasons, keeps the
		// operator reason and preserves the file's source. Consumed request on
		// site-2: the gate replaces it outright.
		writeJson(requestPath(run, "net-g", "site-1"), {
			reasons: ["operator asks for a new hero"], pairs: [], source: "operator-note"
		});
		writeJson(requestPath(run, "net-g", "site-2"), {
			reasons: ["stale reason"], pairs: [], source: "package-text-repeat",
			consumed_at: "2026-05-10T00:00:00.000Z"
		});
		const r = runNetwork(run, "net-g");
		expect(r.status).toBe(1);
		const merged = JSON.parse(readFileSync(requestPath(run, "net-g", "site-1"), "utf8")) as {
			reasons: string[]; pairs: string[][]; source: string; consumed_at?: string;
		};
		expect(merged.consumed_at).toBeUndefined();
		expect(merged.source).toBe("operator-note");
		expect(merged.reasons).toContain("operator asks for a new hero");
		expect(merged.reasons.some((reason) => reason.startsWith("SITE_PACKAGE_TEXT_REPEAT"))).toBe(true);
		const replaced = JSON.parse(readFileSync(requestPath(run, "net-g", "site-2"), "utf8")) as {
			reasons: string[]; consumed_at?: string;
		};
		expect(replaced.consumed_at).toBeUndefined();
		expect(replaced.reasons).not.toContain("stale reason");
		expect(replaced.reasons.some((reason) => reason.startsWith("SITE_PACKAGE_TEXT_REPEAT"))).toBe(true);
	});

	test("a package content value that produces words refuses naming site, file and rule", () => {
		const run = newRunRoot();
		stageNetworkControl(run, "net-f", [{ siteId: "site-1", state: "building" }]);
		const networkRoot = join(run.root, "seo", "satellite-network", "net-f");
		stageSiteScaffold(networkRoot, "site-1", { packaged: true });
		writePackage(networkRoot, "site-1", { stylesheet: 'a::before { content: "Read more now"; }\n' });
		const r = runNetwork(run, "net-f");
		expect(r.status).toBe(1);
		expect(r.stdout).toContain("SITE_PACKAGE_CSS_CONTENT");
		expect(r.stdout).toContain("site-1");
	});
});
