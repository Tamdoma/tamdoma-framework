/**
 * Frozen-bundle proof of the tight-list fix: builds the fixture network,
 * extends site-1 with one page whose body holds a tight list, renders it
 * through renderers/1.1.0/render.js, and asserts on the emitted dist HTML.
 * Pointed at renderers/1.0.0/render.js the same flow fails the assertion.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	buildFixtureSites,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	siteRootOf,
	writeJson,
} from "./fixture-ctx";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const RUN_ROOT = mkdtempSync(join(tmpdir(), "frozen-tight-list-"));
const VERSION_DIR = join(SKILL_DIR, "renderers", "1.1.0");
const SLUG = "leak-detection-basics";

const siteSeed = (siteRoot: string, siteId: string): string =>
	readJson<{ seed?: string }>(join(siteRoot, "03-ia", "sitemap.json")).seed ??
	siteId;

/**
 * Old frozen bundles validate personas against their own frozen schema; the
 * live generator emits newer persona versions (same mechanism as
 * record-expectations.ts stagePersonasFor). Stage a schema-shaped copy for
 * the render; the run root is deleted afterwards so no restore is needed.
 */
function stagePersonaFor(versionDir: string, siteRoot: string): void {
	const schema = readJson<{
		properties: Record<
			string,
			{
				type?: string;
				const?: string;
				additionalProperties?: boolean;
				properties?: Record<string, unknown>;
			}
		>;
	}>(
		join(
			versionDir,
			"assets",
			".claude/skills/arch-define-entity/data/persona.schema.json",
		),
	);
	const personaPath = join(siteRoot, "01-persona", "persona.json");
	const persona = readJson<Record<string, unknown>>(personaPath);
	const shaped = Object.fromEntries(
		Object.entries(persona).filter(([key]) => key in schema.properties),
	);
	// Same nested shaping as record-expectations stagePersonasFor: closed
	// object subschemas (editorial_identity) drop fields the frozen schema
	// predates — live personas now carry about_title.
	for (const [key, subschema] of Object.entries(schema.properties)) {
		if (subschema.type !== "object" || subschema.additionalProperties !== false) continue;
		const value = shaped[key];
		if (value === null || typeof value !== "object" || Array.isArray(value)) {
			delete shaped[key];
			continue;
		}
		shaped[key] = Object.fromEntries(
			Object.entries(value).filter(
				([nestedKey]) => nestedKey in (subschema.properties ?? {}),
			),
		);
	}
	shaped._schema_version = (
		schema.properties._schema_version as { const: string }
	).const;
	writeJson(personaPath, shaped);
}

function renderWithVersion(
	versionDir: string,
	siteRoot: string,
	siteId: string,
): string {
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	mkdirSync(dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: siteId,
			site_url: fixtureSiteUrl(siteId),
			seed: siteSeed(siteRoot, siteId),
		}),
	);
	const proc = spawnSync("bun", [join(versionDir, "render.js"), requestPath], {
		encoding: "utf8",
	});
	rmSync(requestPath, { force: true });
	if (proc.status !== 0)
		throw new Error(
			`render.js failed for ${siteId}: ${proc.stderr.slice(-800)}`,
		);
	const out = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as {
		renderer_version?: string;
	};
	return out.renderer_version ?? "";
}

/** Extend the site with one page (sitemap + markdown + schema + slot-plan); the markdown body holds a tight list. */
function extendSite(siteRoot: string): void {
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(
		sitemapPath,
	);
	sitemap.pages.push({
		url_path: "/leak-detection-basics",
		slug: SLUG,
		page_kind: "service_city",
		parent_url_path: "/",
		display_title: "Leak Detection Basics",
		depth: 1,
	});
	writeJson(sitemapPath, sitemap);
	writeFileSync(
		join(siteRoot, "04-content", "pages", `${SLUG}.md`),
		"---\nslug: leak-detection-basics\nkind: service_city\nurl_path: /leak-detection-basics\ntitle: Leak Detection Basics\nmeta_description: How technicians locate hidden leaks without tearing up walls.\n---\n\nModern acoustic sensors and thermal cameras find pressurized-line leaks quickly.\n\n## What a visit covers\n\n- **A** b c.\n- **D** e f.\n",
	);
	const schemaPath = join(siteRoot, "02-schema", "schema.json");
	const schema = readJson<{ pages: Record<string, Record<string, unknown>> }>(
		schemaPath,
	);
	const templateSlug = Object.keys(schema.pages)[0] as string;
	schema.pages[SLUG] = JSON.parse(
		JSON.stringify(schema.pages[templateSlug]),
	) as Record<string, unknown>;
	writeJson(schemaPath, schema);
	const planPath = join(siteRoot, "06-images", "slot-plan.json");
	const plan = readJson<{ pages: Array<Record<string, unknown>> }>(planPath);
	const templatePage = plan.pages[0] as Record<string, unknown>;
	plan.pages.push({
		...JSON.parse(JSON.stringify(templatePage)),
		slug: SLUG,
	});
	writeJson(planPath, plan);
}

describe("frozen 1.1.0 tight list", () => {
	test("dist HTML emits no <p> inside <li> and stays balanced", async () => {
		let personaOriginal: string | null = null;
		try {
			const ctx = makeRunRoot(RUN_ROOT);
			linkOrSandboxClaude(ctx, REPO, null);
			await buildFixtureSites(ctx, REPO, ["site-1"]);
			const siteRoot = siteRootOf(ctx, "site-1");
			// The frozen 1.0.1 persona schema predates editorial_identity; shape the
			// generated persona down to what the bundle validates, then restore.
			const frozenPersonaSchema = readJson<{
				properties: Record<string, unknown>;
			}>(
				join(
					VERSION_DIR,
					"assets",
					".claude/skills/arch-define-entity/data/persona.schema.json",
				),
			);
			const personaPath = join(siteRoot, "01-persona", "persona.json");
			personaOriginal = readFileSync(personaPath, "utf8");
			const personaDoc = readJson<Record<string, unknown>>(personaPath);
			const shaped = Object.fromEntries(
				Object.entries(personaDoc).filter(
					([key]) => key in frozenPersonaSchema.properties,
				),
			);
			shaped._schema_version = (
				frozenPersonaSchema.properties._schema_version as { const: string }
			).const;
			writeJson(personaPath, shaped);
			extendSite(siteRoot);
			stagePersonaFor(VERSION_DIR, siteRoot);
			const version = renderWithVersion(VERSION_DIR, siteRoot, "site-1");
			expect(version).toBe("1.1.0");
			const html = readFileSync(
				join(siteRoot, "07-build", "dist", SLUG, "index.html"),
				"utf8",
			);
			expect(html).toContain("<strong>A</strong> b c.");
			expect(html).toContain("<strong>D</strong> e f.");
			// <li(?=[\s>]) so the pattern cannot eat <link> tags; the old /\s>/
			// prefix form silently matched <link>...<\/li> spans whenever a page
			// rendered no nav <li> before its first <p>.
			for (const match of html.matchAll(/<li(?=[\s>])[^>]*>[\s\S]*?<\/li>/g)) {
				expect(match[0]).not.toMatch(/<p[\s>]/);
			}
			const opens = (html.match(/<p[\s>]/g) ?? []).length;
			const closes = (html.match(/<\/p>/g) ?? []).length;
			expect(opens).toBe(closes);
		} finally {
			const personaPath = join(
				siteRootOf(makeRunRoot(RUN_ROOT), "site-1"),
				"01-persona",
				"persona.json",
			);
			if (personaOriginal !== null && existsSync(personaPath)) writeFileSync(personaPath, personaOriginal);
			process.chdir(REPO);
			rmSync(RUN_ROOT, { recursive: true, force: true });
		}
	}, 300_000);
});
