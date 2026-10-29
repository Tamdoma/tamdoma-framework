/**
 * renderer-pair-release criterion proofs.
 *
 * Criteria 1 and 2 run the frozen render.js bundles: a site pinned to 1.11.1
 * carrying a homepage-design palette with a declared surface x role pair
 * below 4.5:1 renders pages and CSS, while the same inputs still halt on
 * 1.11.0 (SEMANTIC_CONTRAST) and the kept bad-input halts fire identically on
 * the new bundle. Criterion 3 loads the new frozen module table through the
 * real RENDERER_MODULES_MALFORMED path. Criterion 4 checks the recorded
 * expectations file, the new bundle keeps the real-halt strings, and every
 * earlier renderers/<v>/ file still matches its committed blob.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadVariantModuleTable } from "../scripts/variant-assignment";
import { parseTokensYaml, resolveHex, TokenHalt } from "../scripts/tokens-css";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const RENDERERS = join(SKILL_DIR, "renderers");
const NEW_VERSION = "1.11.1";
const PREVIOUS_VERSION = "1.11.0";

const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

// The low pairs are muted on base and card: #e8e8e8 on #ffffff/#fdfdfd is
// ~1.2:1. Every other declared pair stays >= 4.5:1, and surface_foreground
// still names a token reference, not a literal.
const paletteDoc = (mutate?: (scheme: Record<string, unknown>) => void): Record<string, unknown> => {
	const scheme = {
		surface: { base: "#ffffff", card: "#fdfdfd", elevated: "#eeeeee" },
		surface_foreground: {
			base: { body: "text.primary", heading: "text.primary", inverse: "text.inverse", link: "brand.accent", muted: "text.muted" },
			card: { body: "text.primary", heading: "text.primary", inverse: "text.inverse", link: "brand.accent", muted: "text.muted" },
			elevated: { body: "text.primary", heading: "text.primary", inverse: "text.inverse", link: "brand.accent", muted: "text.primary" },
		},
		text: { primary: "#1d1d1d", secondary: "#4a4a4a", muted: "#e8e8e8", inverse: "#2b2b2b" },
		border: { default: "#5a5a5a", subtle: "#767676" },
		brand: { accent: "#4a4a4a", accentHover: "#1d1d1d", onAccent: "#ffffff" },
	};
	mutate?.(scheme as unknown as Record<string, unknown>);
	return {
		meta: { name: "pair-release-fixture", theme_mode: "light" },
		primitive: {
			colors: {
				brand: {
					primary: { "500": "#4a4a4a" },
					secondary: { "500": "#767676" },
					accent: { "500": "#4a4a4a" },
				},
			},
		},
		semantic: { colors: { light: scheme } },
	};
};

const PAGE_FM = [
	"---",
	"_schema_version: 2.0.0",
	"kind: home",
	"meta_description: Fixture.",
	"schema_payload_path: 02-schema/schema.json",
	"slug: home",
	"title: Fixture Home",
	"url_path: /",
	"---",
	"",
	"Fixture opening copy for the pair release site.",
	"",
].join("\n");

const CONTACT_MD = [
	"---",
	"slug: contact",
	"kind: contact",
	"url_path: /contact",
	"title: Contact",
	"meta_description: Contact page.",
	"---",
	"",
	"Reach the fixture team.",
	"",
].join("\n");

const THANK_YOU_MD = [
	"---",
	"slug: thank-you",
	"kind: thank_you",
	"url_path: /contact/thank-you",
	"title: Thanks",
	"meta_description: Thank you.",
	"---",
	"",
	"Thanks.",
	"",
].join("\n");

const HOME_HTML = [
	'<div class="bg-surface-base text-role-body">',
	'  <h1 class="text-role-heading">{{display.headline}}</h1>',
	'  <p class="text-role-body">{{display.line.1}}</p>',
	'  <nav><a class="text-role-link" href="{{route.home}}">{{nav.home}}</a> <a class="text-role-link" href="{{contact}}">{{nav.contact}}</a></nav>',
	'  <section class="bg-surface-card">{{copy.opening}}</section>',
	"</div>",
].join("\n");

/** Minimal pinned site: a homepage-design manifest palette is the only
 * schema-valid path that hands the renderer a model-written palette. */
function makePinnedSite(
	version: string,
	mutate?: (scheme: Record<string, unknown>) => void,
): { siteRoot: string; workDir: string } {
	const workDir = mkdtempSync(join(tmpdir(), "pair-release-"));
	const siteRoot = join(workDir, "site-1");
	const put = (rel: string, content: string): void => {
		const filePath = join(siteRoot, rel);
		mkdirSync(dirname(filePath), { recursive: true });
		writeFileSync(filePath, content);
	};
	// Persona and page-schema bytes must satisfy the frozen bundle's shipped
	// schemas: the bundle validates both before it touches tokens.
	put(
		"01-persona/persona.json",
		JSON.stringify({
			_schema_version: "1.1.0",
			persona_id: "0123456789abcdef",
			business_name: "Pair Release Fixture",
			brand_archetype: "pragmatic",
			temperament: "neutral",
			tone_of_voice: "Plain fixture voice for a fixture persona used by the renderer pair release tests.",
			writing_instructions: "Write fixture copy that names the service plainly and keeps every sentence short and declarative.",
			voice_seed: {
				sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 4 },
				formality: 2,
				signature_transitions: ["For example", "In practice", "By contrast", "As a result", "Even so"],
				banned_transitions: ["Moreover", "Furthermore", "Indeed", "Henceforth", "Notwithstanding"],
				sensory_preference: "visual",
				clause_depth_target: 1,
			},
			editorial_identity: {
				identity_id: "ed-01",
				site_reason: "fixture",
				topic_focus: "fixture plumbing",
				research_method: "fixture",
				voice: "fixture",
			},
		}),
	);
	put(
		"03-ia/sitemap.json",
		JSON.stringify({
			seed: "pair-release-seed",
			site_type: "partner_business",
			pages: [
				{ url_path: "/", slug: "home", page_kind: "home", parent_url_path: null, display_title: "Home", depth: 0 },
				{ url_path: "/contact", slug: "contact", page_kind: "contact", parent_url_path: null, display_title: "Contact", depth: 0 },
				{ url_path: "/contact/thank-you", slug: "thank-you", page_kind: "thank_you", parent_url_path: "/contact", display_title: "Thank You", depth: 1 },
			],
		}),
	);
	const pageEntry = (kind: string): Record<string, unknown> => ({
		page_kind: kind,
		template_id: "fixture",
		entities: ["WebPage"],
		payload: [{ "@type": "WebPage", "@id": "fixture-page" }],
	});
	put(
		"02-schema/schema.json",
		JSON.stringify({
			_schema_version: "0.1.0",
			_identity_binding_hash: "0".repeat(64),
			site_id: "site-1",
			site_type: "partner_business",
			pages: { home: pageEntry("home"), contact: pageEntry("contact"), "thank-you": pageEntry("thank_you") },
		}),
	);
	put("03-ia/chrome-plan.json", JSON.stringify({ _schema_version: "1.0.0", site_id: "site-1", header_behaviour: "static", mobile_menu: "drawer" }));
	put(
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: "site-1",
			nav_labels: {},
			menu_label: "Menu",
			not_found: { heading: "Not found", body: "Missing page.", return_link: "Home" },
			footer_line: "Fixture footer.",
		}),
	);
	put("04-content/briefs/contact.json", JSON.stringify({ slug: "contact", page_kind: "contact", contact_pair: { field_profile: "minimal", layout: "stacked" } }));
	put("04-content/pages/home.md", PAGE_FM);
	put("04-content/pages/contact.md", CONTACT_MD);
	put("04-content/pages/thank-you.md", THANK_YOU_MD);
	put(
		"04-content/home-display.json",
		JSON.stringify({
			schema_version: 1,
			headline: { text: "Fixture display headline", claims: [] },
			lines: [{ text: "Fixture display line", claims: [] }],
		}),
	);
	put("05-design-system/homepage-design/home.html", HOME_HTML);
	put("05-design-system/homepage-design/home.css", "h1 { font-family: inherit; }\n");
	put(
		"05-design-system/homepage-design/manifest.json",
		JSON.stringify({
			manifest_version: 1,
			revision: 1,
			direction: "fixture editorial",
			palette: paletteDoc(mutate),
			fonts: [],
			repairs_used: 0,
			acceptance: null,
		}),
	);
	put(
		"07-build/variant-assignment.json",
		JSON.stringify({
			_schema_version: "1.1.0",
			site_id: "site-1",
			renderer_version: version,
			source: "fixture",
			profile: "prof-editorial",
			slots: { header_nav: "brand-left", hero: "hero-plain", hierarchy: "standard", columns: "single", footer: "single-line" },
		}),
	);
	return { siteRoot, workDir };
}

interface BundleResult {
	status: number;
	stdout: Record<string, unknown>;
	code: string | null;
}

function runBundle(version: string, siteRoot: string): BundleResult {
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: "site-1",
			site_url: "https://site-1.fixture.test",
			seed: "pair-release-seed",
		}),
	);
	const proc = spawnSync("bun", [join(RENDERERS, version, "render.js"), requestPath], {
		encoding: "utf8",
		// #494: sibling test files chdir into run roots they delete; never
		// inherit the shared process cwd.
		cwd: SKILL_DIR,
	});
	rmSync(requestPath, { force: true });
	let code: string | null = null;
	let stdout: Record<string, unknown> = {};
	try {
		stdout = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as Record<string, unknown>;
	} catch {
		stdout = {};
	}
	const stderrLine = proc.stderr.trim().split("\n").pop() ?? "";
	try {
		code = (JSON.parse(stderrLine) as { code?: string }).code ?? null;
	} catch {
		code = null;
	}
	return { status: proc.status ?? -1, stdout, code };
}

describe("criterion 1: a below-4.5 declared pair no longer halts the new version", () => {
	test(`pinned to ${NEW_VERSION} the site renders pages and CSS`, () => {
		const { siteRoot, workDir } = makePinnedSite(NEW_VERSION);
		try {
			const result = runBundle(NEW_VERSION, siteRoot);
			expect(result.status, `render.js ${NEW_VERSION} exit (stderr code ${result.code})`).toBe(0);
			expect(result.stdout.renderer_version).toBe(NEW_VERSION);
			expect(existsSync(join(siteRoot, "07-build", "dist", "index.html"))).toBe(true);
			const homeHtml = readFileSync(join(siteRoot, "07-build", "dist", "index.html"), "utf8");
			expect(homeHtml).toContain("Fixture display headline");
			const stylesheets = readdirSync(join(siteRoot, "07-build", "dist", "assets")).filter((name) => name.endsWith(".css"));
			expect(stylesheets.length).toBeGreaterThan(0);
			const css = stylesheets.map((name) => readFileSync(join(siteRoot, "07-build", "dist", "assets", name), "utf8")).join("\n");
			// the low pair lands in the emitted declarations instead of halting
			expect(css).toContain("--fg-light-base-muted: #e8e8e8;");
			expect(css).toContain("--bg-light-base: #ffffff;");
		} finally {
			rmSync(workDir, { recursive: true, force: true });
		}
	});

	test(`the same site on ${PREVIOUS_VERSION} still halts SEMANTIC_CONTRAST`, () => {
		const { siteRoot, workDir } = makePinnedSite(PREVIOUS_VERSION);
		try {
			const result = runBundle(PREVIOUS_VERSION, siteRoot);
			expect(result.status).toBe(1);
			expect(result.code).toBe("SEMANTIC_CONTRAST");
		} finally {
			rmSync(workDir, { recursive: true, force: true });
		}
	});
});

describe("criterion 2: bad token input still halts on the new version", () => {
	test("a non-#rrggbb palette value halts exactly as it does on the previous version", () => {
		const nonHex = (scheme: Record<string, unknown>): void => {
			(scheme.surface as Record<string, string>).base = "#fff";
		};
		const prev = makePinnedSite(PREVIOUS_VERSION, nonHex);
		const next = makePinnedSite(NEW_VERSION, nonHex);
		try {
			const prevResult = runBundle(PREVIOUS_VERSION, prev.siteRoot);
			const nextResult = runBundle(NEW_VERSION, next.siteRoot);
			expect(nextResult.status).toBe(1);
			expect(nextResult.code, `new bundle halt vs old ${prevResult.code}`).toBe(prevResult.code);
			expect(nextResult.code).not.toBeNull();
		} finally {
			rmSync(prev.workDir, { recursive: true, force: true });
			rmSync(next.workDir, { recursive: true, force: true });
		}
	});

	test("an unresolved token reference halts exactly as it does on the previous version", () => {
		const unresolved = (scheme: Record<string, unknown>): void => {
			(scheme.surface_foreground as Record<string, Record<string, string>>).base.muted = "text.missing";
		};
		const prev = makePinnedSite(PREVIOUS_VERSION, unresolved);
		const next = makePinnedSite(NEW_VERSION, unresolved);
		try {
			const prevResult = runBundle(PREVIOUS_VERSION, prev.siteRoot);
			const nextResult = runBundle(NEW_VERSION, next.siteRoot);
			expect(nextResult.status).toBe(1);
			expect(nextResult.code, `new bundle halt vs old ${prevResult.code}`).toBe(prevResult.code);
			expect(nextResult.code).not.toBeNull();
		} finally {
			rmSync(prev.workDir, { recursive: true, force: true });
			rmSync(next.workDir, { recursive: true, force: true });
		}
	});

	test("source tokens-css keeps the same named halts at its boundary", () => {
		const tokens = parseTokensYaml(
			"meta:\n  name: t\n  theme_mode: light\nsemantic:\n  colors:\n    light:\n" +
				"      surface: { base: \"#ffffff\", card: \"#fdfdfd\", elevated: \"#eeeeee\" }\n" +
				"      surface_foreground: { base: { body: \"text.primary\", heading: \"text.primary\", inverse: \"text.inverse\", link: \"brand.accent\", muted: \"text.muted\" }, card: { body: \"text.primary\", heading: \"text.primary\", inverse: \"text.inverse\", link: \"brand.accent\", muted: \"text.muted\" }, elevated: { body: \"text.primary\", heading: \"text.primary\", inverse: \"text.inverse\", link: \"brand.accent\", muted: \"text.muted\" } }\n" +
				"      text: { primary: \"#1d1d1d\", secondary: \"#4a4a4a\", muted: \"#e8e8e8\", inverse: \"#2b2b2b\" }\n" +
				"      border: { default: \"#5a5a5a\", subtle: \"#767676\" }\n" +
				"      brand: { accent: \"#4a4a4a\", accentHover: \"#1d1d1d\", onAccent: \"#ffffff\" }\n",
		);
		let haltCode: string | null = null;
		try {
			resolveHex(tokens.schemes.light, "text.missing", "light/base/muted");
		} catch (error) {
			haltCode = error instanceof TokenHalt ? error.code : "not-a-token-halt";
		}
		expect(haltCode).toBe("TOKEN_REF_UNRESOLVED");
	});
});

describe("criterion 3: the new version's module table loads", () => {
	test(`loadVariantModuleTable(${NEW_VERSION}) resolves through modules.json`, () => {
		const table = loadVariantModuleTable(NEW_VERSION);
		expect(table.hero?.length).toBeGreaterThan(0);
	});
});

describe("criterion 4: freeze artifacts and earlier-version byte identity", () => {
	test(`${NEW_VERSION} expectations file records all four fixture sites`, () => {
		const path = join(SKILL_DIR, "test", "fixtures", "renderer-expectations", `${NEW_VERSION}.json`);
		expect(existsSync(path)).toBe(true);
		const expectations = JSON.parse(readFileSync(path, "utf8")) as {
			renderer_version: string;
			sites: Record<string, unknown>;
		};
		expect(expectations.renderer_version).toBe(NEW_VERSION);
		expect(Object.keys(expectations.sites).sort()).toEqual(["site-1", "site-2", "site-3", "site-4"]);
	});

	test(`${NEW_VERSION} bundle drops SEMANTIC_CONTRAST and keeps the real halts`, () => {
		const bundle = readFileSync(join(RENDERERS, NEW_VERSION, "render.js"), "utf8");
		expect(bundle).not.toContain("SEMANTIC_CONTRAST");
		expect(bundle).toContain("TOKEN_REF_UNRESOLVED");
		expect(bundle).toContain("TOKEN_SEMANTIC_MISSING");
	});

	test("closure.json matches the new version's bytes and runtimes.json records this Bun", () => {
		const versionDir = join(RENDERERS, NEW_VERSION);
		const closure = JSON.parse(readFileSync(join(versionDir, "closure.json"), "utf8")) as {
			renderer_version: string;
			files: Record<string, string>;
		};
		expect(closure.renderer_version).toBe(NEW_VERSION);
		const onDisk: string[] = [];
		const walk = (root: string, base = ""): void => {
			for (const entry of readdirSync(root, { withFileTypes: true })) {
				const rel = base === "" ? entry.name : `${base}/${entry.name}`;
				const full = join(root, entry.name);
				if (entry.isDirectory()) walk(full, rel);
				else if (entry.isFile() && statSync(full).isFile()) onDisk.push(rel);
			}
		};
		walk(versionDir);
		const listed = Object.keys(closure.files).sort();
		expect(onDisk.filter((name) => name !== "closure.json" && name !== "runtimes.json").sort()).toEqual(listed);
		for (const rel of listed) {
			expect(sha256(readFileSync(join(versionDir, rel))), `closure hash for ${rel}`).toBe(closure.files[rel]);
		}
		const runtimes = JSON.parse(readFileSync(join(versionDir, "runtimes.json"), "utf8")) as { bun: string[] };
		expect(runtimes.bun).toContain(Bun.version);
	});

	test("every earlier frozen renderer directory matches its committed bytes", () => {
		const ls = spawnSync("git", ["ls-files", "-s", "--", "renderers/"], {
			encoding: "utf8",
			cwd: SKILL_DIR,
		});
		expect(ls.status).toBe(0);
		const changed: string[] = [];
		for (const line of ls.stdout.split("\n")) {
			const match = /^\d+ ([0-9a-f]{40}) \d+\t(.+)$/.exec(line);
			if (match === null) continue;
			const rel = match[2] as string;
			const version = rel.split("/")[1] as string;
			if (version === NEW_VERSION) continue;
			const hashed = spawnSync("git", ["hash-object", "--", join(SKILL_DIR, rel)], {
				encoding: "utf8",
				// #494: hash-object fails outright under a deleted process cwd.
				cwd: SKILL_DIR,
			});
			if (hashed.status !== 0 || hashed.stdout.trim() !== match[1]) changed.push(rel);
		}
		expect(changed).toEqual([]);
	});
});
