/**
 * Frozen-bundle proof of the sourced-title renderer rule (criterion 5):
 * builds the fixture network, sets site-1's home title to its persona
 * business_name, adds a provider page carrying a punctuated sourced name,
 * renders through renderers/1.10.0/render.js, and asserts the emitted HTML:
 * the home <title> holds the business name exactly once and its H1 is that
 * name; the provider page keeps "Name | Business" with the name's "&" and
 * accent escaped but byte-true after decoding.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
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
const RUN_ROOT = mkdtempSync(join(tmpdir(), "frozen-titles-"));
const VERSION_DIR = join(SKILL_DIR, "renderers", "1.10.0");
const SLUG = "aroe-health-wellness-co";
const PROVIDER_TITLE = "Arōe Health & Wellness Co.";

const siteSeed = (siteRoot: string, siteId: string): string =>
	readJson<{ seed?: string }>(join(siteRoot, "03-ia", "sitemap.json")).seed ??
	siteId;

/** Old frozen bundles validate personas against their own frozen schema (same mechanism as record-expectations stagePersonasFor). */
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
	shaped._schema_version = schema.properties._schema_version.const;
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

/** Point the recorded home page's frontmatter title at the sourced business_name the planner now emits. */
function titleHomePage(siteRoot: string, businessName: string): void {
	const sitemap = readJson<{
		pages: Array<{ slug: string; page_kind: string }>;
	}>(join(siteRoot, "03-ia", "sitemap.json"));
	const home = sitemap.pages.find((page) => page.page_kind === "home");
	if (home === undefined) throw new Error("fixture site has no home page");
	const pagePath = join(siteRoot, "04-content", "pages", `${home.slug}.md`);
	const raw = readFileSync(pagePath, "utf8");
	const next = raw.replace(/^title:.*$/m, `title: ${JSON.stringify(businessName)}`);
	if (next === raw) throw new Error("home page frontmatter has no title line");
	writeFileSync(pagePath, next);
}

/** Extend the site with one provider page whose title mixes "&", "." and an accent (same shape as render-frozen-tight-list). */
function extendSite(siteRoot: string): void {
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(
		sitemapPath,
	);
	sitemap.pages.push({
		url_path: "/aroe-health-wellness-co",
		slug: SLUG,
		page_kind: "provider_review",
		parent_url_path: "/",
		display_title: PROVIDER_TITLE,
		depth: 1,
		provider_name: PROVIDER_TITLE,
	});
	writeJson(sitemapPath, sitemap);
	writeFileSync(
		join(siteRoot, "04-content", "pages", `${SLUG}.md`),
		"---\nslug: " + SLUG + "\nkind: provider_review\nurl_path: /aroe-health-wellness-co\ntitle: \"Arōe Health & Wellness Co.\"\nmeta_description: How the provider compares on response and documented work.\n---\n\nLocal homeowners compare documented work and response patterns.\n",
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

const extractTitle = (html: string): string =>
	(html.match(/<title>([^<]*)<\/title>/) ?? ["", ""])[1] as string;

describe("frozen 1.10.0 sourced titles", () => {
	test("equal titles drop the suffix; punctuated provider title renders byte-true", async () => {
		try {
			const ctx = makeRunRoot(RUN_ROOT);
			linkOrSandboxClaude(ctx, REPO, null);
			await buildFixtureSites(ctx, REPO, ["site-1"]);
			const siteRoot = siteRootOf(ctx, "site-1");
			const businessName = readJson<{ business_name: string }>(
				join(siteRoot, "01-persona", "persona.json"),
			).business_name;
			titleHomePage(siteRoot, businessName);
			extendSite(siteRoot);
			stagePersonaFor(VERSION_DIR, siteRoot);
			const version = renderWithVersion(VERSION_DIR, siteRoot, "site-1");
			expect(version).toBe("1.10.0");

			const homeHtml = readFileSync(
				join(siteRoot, "07-build", "dist", "index.html"),
				"utf8",
			);
			expect(extractTitle(homeHtml)).toBe(businessName);
			expect(homeHtml).toContain(
				`<h1 class="text-role-heading">${businessName}</h1>`,
			);

			const pageHtml = readFileSync(
				join(siteRoot, "07-build", "dist", SLUG, "index.html"),
				"utf8",
			);
			const escaped = PROVIDER_TITLE.replace("&", "&amp;");
			expect(extractTitle(pageHtml)).toBe(
				`${escaped} | ${businessName}`,
			);
			expect(pageHtml).toContain(
				`<h1 class="text-role-heading">${escaped}</h1>`,
			);
		} finally {
			process.chdir(REPO);
			rmSync(RUN_ROOT, { recursive: true, force: true });
		}
	}, 300_000);
});
