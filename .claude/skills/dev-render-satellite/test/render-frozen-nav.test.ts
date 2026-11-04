// site-nav-routes criterion 4 (render half): a site pinned to renderer
// 1.11.3 renders its header nav through the same section-roots-plus-About
// path as before the nav-selection leaf; the frozen bundle ignores
// nav_routes because the selection contract only applies on 1.12.0+.

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseHtml } from "node-html-parser";
import {
	buildFixtureSites,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	siteRootOf,
	writeJson,
} from "./fixture-ctx";
import { sectionRoots } from "../../_shared/libraries/chrome-copy";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const VERSION_DIR = join(SKILL_DIR, "renderers", "1.11.3");

interface SitemapPage {
	url_path: string;
	page_kind: string;
	parent_url_path: string | null;
	display_title: string;
	noindex?: boolean;
}

const roots: string[] = [];
const ctxFor = (tag: string) => {
	const ctx = makeRunRoot(mkdtempSync(join(tmpdir(), "frozen-nav-" + tag + "-")));
	roots.push(ctx.runRoot);
	return ctx;
};

const siteSeed = (siteRoot: string, siteId: string): string =>
	readJson<{ seed?: string }>(join(siteRoot, "03-ia", "sitemap.json")).seed ??
	siteId;

/** Old frozen bundles validate personas against their own frozen schema (same mechanism as render-frozen-titles). */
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

function renderFrozen(versionDir: string, siteRoot: string, siteId: string): void {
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
		throw new Error(`render.js failed for ${siteId}: ${proc.stderr.slice(-800)}`);
}

/** The nav the frozen pooled path emits: sectionRoots + About, labeled by chrome.json nav_labels. */
function expectedNav(siteRoot: string): Array<{ href: string; label: string }> {
	const sitemap = readJson<{ site_type: string; pages: SitemapPage[] }>(
		join(siteRoot, "03-ia", "sitemap.json"),
	);
	const chrome = readJson<{ nav_labels: Record<string, string> }>(
		join(siteRoot, "04-content", "chrome.json"),
	);
	return sectionRoots(sitemap.pages, sitemap.site_type).map((root) => ({
		href: root.route,
		label: chrome.nav_labels[root.route] ?? root.route,
	}));
}

function navLinks(html: string): Array<{ href: string; label: string }> {
	const root = parseHtml(html);
	const menu = root.querySelector("details.site-menu");
	expect(menu, "site-menu present in dist html").not.toBeNull();
	return (menu as NonNullable<typeof menu>)
		.querySelectorAll("a")
		.map((a) => ({
			href: a.getAttribute("href") ?? "",
			label: a.text.trim(),
		}));
}

describe("frozen 1.11.3 nav", () => {
	test("pinned site renders section-roots-plus-About nav unchanged", async () => {
		const ctx = ctxFor("roots");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			await buildFixtureSites(ctx, REPO, ["site-1"]);
			const siteRoot = siteRootOf(ctx, "site-1");
			stagePersonaFor(VERSION_DIR, siteRoot);
			renderFrozen(VERSION_DIR, siteRoot, "site-1");
			const html = readFileSync(
				join(siteRoot, "07-build", "dist", "index.html"),
				"utf8",
			);
			const links = navLinks(html);
			const expected = expectedNav(siteRoot);
			expect(links.map((link) => link.href)).toEqual(
				expected.map((link) => link.href),
			);
			expect(links.map((link) => link.label)).toEqual(
				expected.map((link) => link.label),
			);
			expect(links.length).toBeGreaterThan(1);
		} finally {
			for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
		}
	});
});
