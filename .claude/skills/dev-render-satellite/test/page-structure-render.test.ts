/**
 * renderer-page-structure proofs at the renderSiteDist boundary:
 * - criterion 1: a body h1 (ATX or setext) halts the render once, naming the
 *   site, every offending page with its body line and heading text, and the
 *   write-satellite-content repair route, before any dist or preview file is
 *   written; the same site with those headings removed renders and every
 *   page's <body> carries exactly the hero <h1>.
 * - criterion 2: the 404 hero prints no lede on any of the four hero variants,
 *   so the not-found message appears once inside <body> ahead of the return
 *   link, while the description and og:description tags keep carrying it.
 * - criterion 4: the frozen renderers/<RENDERER_VERSION>/ bundle is
 *   self-contained — builtin-only imports, tested runtimes — and inlines the
 *   detector: spawning it on an h1-carrying site halts BODY_H1_PRESENT.
 *
 * Sites are hand-built minimal roots (site-dist-client-link recipe): 06-images
 * pre-seeded so image bootstrap never runs; a seeded variant-assignment picks
 * each hero module for the 404 renders.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { builtinModules } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import { bootstrapStamp, renderSiteDist, SiteRenderHalt } from "../scripts/site-dist";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = join(HERE, "..");
const REPO = join(SKILL_DIR, "..", "..", "..");
const SITE_ID = "site-h1";

interface PageSpec {
	slug: string;
	kind: string;
	urlPath: string;
	parentUrlPath: string | null;
	title: string;
	body: string;
}

const PAGES: PageSpec[] = [
	{
		slug: "home",
		kind: "home",
		urlPath: "/",
		parentUrlPath: null,
		title: "Probe Home",
		body: "# A Second Title In The Body\n\nPlain markdown body with no markup.\n",
	},
	{
		slug: "contact",
		kind: "contact",
		urlPath: "/contact",
		parentUrlPath: null,
		title: "Contact Probe Co",
		body: "A Setext Second Title\n======================\n\nReach the probe team.\n",
	},
	{
		slug: "thank-you",
		kind: "thank_you",
		urlPath: "/contact/thank-you",
		parentUrlPath: "/contact",
		title: "Thank You",
		body: "Thanks for reaching out.\n",
	},
];

const NOT_FOUND_BODY = "Missing page copy for " + SITE_ID + ".";
const NOT_FOUND_LINK = "Return " + SITE_ID;

/** Minimal site root: persona, sitemap, schema, chrome, pages, seeded images and stamped tokens. */
function makeSiteRoot(
	siteId: string,
	options: { hero?: string; stripH1?: boolean } = {},
): string {
	const root = join(mkdtempSync(join(tmpdir(), "page-structure-")), siteId);
	const put = (rel: string, content: string): void => {
		const file = join(root, rel);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	};
	put(
		"01-persona/persona.json",
		JSON.stringify({ persona_id: siteId + "-persona", business_name: "Probe Co" }),
	);
	put(
		"03-ia/sitemap.json",
		JSON.stringify({
			seed: siteId + "-seed",
			site_type: "partner_business",
			pages: PAGES.map((page) => ({
				url_path: page.urlPath,
				slug: page.slug,
				page_kind: page.kind,
				parent_url_path: page.parentUrlPath,
				display_title: page.title,
				depth: page.parentUrlPath === null ? 0 : 1,
			})),
		}),
	);
	put(
		"02-schema/schema.json",
		JSON.stringify({
			pages: Object.fromEntries(PAGES.map((page) => [page.slug, { payload: [] }])),
		}),
	);
	put(
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_labels: {},
			menu_label: "Menu " + siteId,
			not_found: {
				heading: "Not found " + siteId,
				body: NOT_FOUND_BODY,
				return_link: NOT_FOUND_LINK,
			},
			footer_line: "Footer line for " + siteId + ".",
		}),
	);
	put(
		"04-content/briefs/contact.json",
		JSON.stringify({
			slug: "contact",
			page_kind: "contact",
			contact_pair: { field_profile: "minimal", layout: "stacked" },
		}),
	);
	put(
		"03-ia/chrome-plan.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			header_behaviour: "static",
			mobile_menu: "drawer",
		}),
	);
	for (const page of PAGES) {
		let body = page.body;
		if (options.stripH1 === true) {
			if (page.slug === "home") body = body.replace(/^# .+\n\n/, "");
			if (page.slug === "contact") body = body.replace(/^=+\n/m, "");
		}
		put(
			`04-content/pages/${page.slug}.md`,
			[
				"---",
				`slug: ${page.slug}`,
				`kind: ${page.kind}`,
				`url_path: ${page.urlPath}`,
				`title: ${page.title}`,
				`meta_description: ${page.title} meta.`,
				"---",
				"",
				body,
			].join("\n"),
		);
	}
	for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
		put(
			"06-images/" + svg,
			'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
		);
	}
	// Stamp-gated bootstrap (site-dist-client-link recipe): pre-seed stamped
	// tokens and the matching stamp so bootstrap never runs on the stub.
	const tokensPath = join(root, "05-design-system", "tokens.yaml");
	mkdirSync(dirname(tokensPath), { recursive: true });
	writeFileSync(
		tokensPath,
		generateSatelliteTokens({ persona_id: siteId + "-persona", business_name: "Probe Co" } as never),
	);
	stampTokensFile(tokensPath);
	put(
		"06-images/.bootstrap-stamp.json",
		JSON.stringify(
			bootstrapStamp(root, tokensPath, join(root, "06-images", "photos.json")),
			null,
			2,
		) + "\n",
	);
	if (options.hero !== undefined) {
		put(
			"07-build/variant-assignment.json",
			JSON.stringify(
				{
					_schema_version: "1.0.0",
					site_id: siteId,
					renderer_version: RENDERER_VERSION,
					source: "fixture",
					slots: {
						header_nav: "brand-left",
						hero: options.hero,
						hierarchy: "standard",
						columns: "single",
						footer: "single-line",
					},
				},
				null,
				2,
			) + "\n",
		);
	}
	return root;
}

const render = (siteRoot: string) =>
	renderSiteDist({
		siteId: SITE_ID,
		siteRoot,
		siteUrl: "https://" + SITE_ID + ".test",
		seed: SITE_ID + "-seed",
	});

const h1CountInBody = (html: string): number => {
	const body = html.slice(html.indexOf("<body"), html.indexOf("</body>"));
	return (body.match(/<h1[\s>]/g) ?? []).length;
};

describe("body h1 halt", () => {
	test("ATX and setext h1s halt once, naming site, pages, lines, text and repair route, before any dist or preview write", async () => {
		const siteRoot = makeSiteRoot(SITE_ID);
		try {
			let halt: SiteRenderHalt | null = null;
			try {
				await render(siteRoot);
			} catch (error) {
				expect(error).toBeInstanceOf(SiteRenderHalt);
				halt = error as SiteRenderHalt;
			}
			expect(halt).not.toBeNull();
			expect(halt?.code).toBe("BODY_H1_PRESENT");
			const message = halt?.message ?? "";
			expect(message).toContain(SITE_ID);
			expect(message).toContain("/ body line 1: A Second Title In The Body");
			expect(message).toContain("/contact body line 1: A Setext Second Title");
			expect(message).toContain("write-satellite-content");
			expect(message).toContain("assemble-page.ts");
			expect(existsSync(join(siteRoot, "07-build", "dist"))).toBe(false);
			expect(existsSync(join(siteRoot, "06-images", "preview"))).toBe(false);
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("with the h1 lines removed the site renders and every page carries exactly the hero h1", async () => {
		const siteRoot = makeSiteRoot(SITE_ID, { stripH1: true });
		try {
			const out = await render(siteRoot);
			for (const page of [...PAGES.map((p) => p.urlPath), "/404"]) {
				const rel =
					page === "/" ? "index.html" : page === "/404" ? "404.html" : page.slice(1) + "/index.html";
				const html = readFileSync(join(out.distDir, rel), "utf8");
				expect(h1CountInBody(html)).toBe(1);
			}
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});

describe("404 lede", () => {
	for (const hero of ["hero-lede", "hero-split", "hero-plain", "hero-band"]) {
		test(`${hero}: the not-found message appears once inside <body> ahead of the return link, and still fills the meta tags`, async () => {
			const siteRoot = makeSiteRoot(SITE_ID, { hero, stripH1: true });
			try {
				const out = await render(siteRoot);
				const html = readFileSync(join(out.distDir, "404.html"), "utf8");
				const head = html.slice(0, html.indexOf("<body"));
				const body = html.slice(html.indexOf("<body"));
				expect(head).toContain(
					'<meta name="description" content="' + NOT_FOUND_BODY + '"',
				);
				expect(head).toContain(
					'<meta property="og:description" content="' + NOT_FOUND_BODY + '"',
				);
				expect(body.split(NOT_FOUND_BODY).length - 1).toBe(1);
				expect(body.indexOf(NOT_FOUND_BODY)).toBeLessThan(
					body.indexOf(NOT_FOUND_LINK),
				);
			} finally {
				rmSync(dirname(siteRoot), { recursive: true, force: true });
			}
		});
	}
});

describe("frozen bundle", () => {
	test(`renderers/${RENDERER_VERSION} imports builtins only, is tested on this Bun, and halts BODY_H1_PRESENT on an h1 body`, () => {
		const versionDir = join(SKILL_DIR, "renderers", RENDERER_VERSION);
		const bundlePath = join(versionDir, "render.js");
		expect(existsSync(bundlePath)).toBe(true);
		const src = readFileSync(bundlePath, "utf8");
		const babel = require("@babel/parser") as typeof import("@babel/parser");
		const traverse = (require("@babel/traverse") as { default: unknown })
			.default as (
			ast: unknown,
			visitors: Record<string, (path: { node: Record<string, unknown> }) => void>,
		) => void;
		const ast = babel.parse(src, { sourceType: "unambiguous" });
		const specifiers = new Set<string>();
		traverse(ast, {
			ImportDeclaration(path) {
				const value = (path.node.source as { value?: unknown }).value;
				if (typeof value === "string") specifiers.add(value);
			},
			CallExpression(path) {
				const callee = path.node.callee as { type?: string; name?: string };
				const args = path.node.arguments as Array<{ type?: string; value?: unknown }>;
				if (callee.name === "require" && typeof args[0]?.value === "string")
					specifiers.add(String(args[0].value));
			},
			ImportExpression(path) {
				const source = path.node.source as { value?: unknown };
				if (typeof source.value === "string") specifiers.add(source.value);
			},
		});
		const builtins = new Set([
			...builtinModules,
			...builtinModules.map((name) => `node:${name}`),
		]);
		const bad = [...specifiers].filter((spec) => !builtins.has(spec));
		expect(bad).toEqual([]);
		const runtimes = JSON.parse(
			readFileSync(join(versionDir, "runtimes.json"), "utf8"),
		) as { bun?: string[] };
		expect(runtimes.bun).toContain(Bun.version);
		const modules = JSON.parse(
			readFileSync(join(versionDir, "modules.json"), "utf8"),
		) as { renderer_version?: string };
		expect(modules.renderer_version).toBe(RENDERER_VERSION);

		const siteRoot = makeSiteRoot(SITE_ID);
		try {
			const requestPath = join(siteRoot, "07-build", ".render-request.json");
			mkdirSync(dirname(requestPath), { recursive: true });
			writeFileSync(
				requestPath,
				JSON.stringify({
					site_root: siteRoot,
					site_id: SITE_ID,
					site_url: "https://" + SITE_ID + ".test",
					seed: SITE_ID + "-seed",
				}),
			);
			const proc = spawnSync("bun", [bundlePath, requestPath], {
				encoding: "utf8",
			});
			rmSync(requestPath, { force: true });
			expect(proc.status).toBe(1);
			const lastLine = proc.stderr.trim().split("\n").pop() ?? "";
			const parsed = JSON.parse(lastLine) as { code?: string; message?: string };
			expect(parsed.code).toBe("BODY_H1_PRESENT");
			expect(parsed.message ?? "").toContain(SITE_ID);
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});
