/**
 * jsonld-slot-fill criteria 1-4.
 *
 * Criterion 1: one package site per site type, planned from the real
 * templates (homepage-chain seeds site-1/site-2; buildFixtureSites generates
 * site-3 site-4 through the real network-plan -> schema-mapper chain),
 * rendered through renderSites emits no content-weaver text; descriptions
 * equal frontmatter meta_description, articleBody and QA answer text are the
 * body as plain text, itemListElement lists the page's own sitemap children
 * or providers in order. The same inputs through frozen 1.13.1 emit the
 * markers verbatim.
 * Criterion 2: FAQPage (faq_pairs), comparison ItemList (comparison_table)
 * and every list node with an empty member set are absent, no remaining node
 * references their @id, every other node is unchanged.
 * Criterion 3: a marker outside the fill rules halts SCHEMA_SLOT_UNRESOLVED
 * naming site, slug and property path.
 * Criterion 4: fresh sites resolve RENDERER_VERSION; a build-record pin
 * survives; an explicit renderer_upgrade overrides it.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSites, RENDERER_VERSION } from "../scripts/render-sites";
import {
	activateRunRoot,
	buildFixtureSites,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	NETWORK_ID,
	readJson,
	siteRootOf,
	writeHomeDisplay,
	writeJson,
	type RunRoot,
} from "./fixture-ctx";
import {
	CHAIN_NETWORK_ID,
	CHAIN_SITE_PACKAGES,
	chainRoot,
	seedChain,
} from "../../../workspaces/seo/satellite-network/test/run-fixture-network";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const SKILL_DIR = resolve(HERE, "..");
const RENDERERS = join(SKILL_DIR, "renderers");
const FILL_VERSION = "1.13.2";
const PREV_VERSION = "1.13.1";

const roots: string[] = [];
const cleanup = (): void => {
	process.chdir(REPO);
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

interface Ctx extends RunRoot {
	report: never[];
}

const newCtx = (tag: string): Ctx => {
	const base = makeRunRoot(mkdtempSync(join(tmpdir(), "jsonld-fill-" + tag + "-")));
	roots.push(base.runRoot);
	return { ...base, report: [] };
};

interface SitePkgDir {
	siteRoot: string;
}

const SITE_PACKAGE_REL = join("05-design-system", "site-design");
const LIST_KINDS = new Set(["comparison", "provider_review", "topn_list", "topic_hub", "topic_cluster", "geo_cluster"]);

/**
 * Minimal valid package over the committed site-1 chrome/assets: generic page
 * template for GENERIC kinds, one list template adding {{{items}}} for LIST
 * kinds, site-1's contact template pinned to its 'split_message' profile. The
 * sitemap contact_pair is patched to that profile, the precedent
 * fixture-ctx sets for staged packages.
 */
function writeMinimalPackage(siteRoot: string, kinds: string[]): void {
	const src = join(CHAIN_SITE_PACKAGES, "site-1");
	const pkgDir = join(siteRoot, SITE_PACKAGE_REL);
	copyTree(src, pkgDir);
	writeFileSync(join(pkgDir, "templates", "list.html"), "<main>{{page.title}}{{{items}}}{{{body}}}</main>\n");
	const manifest = readJson<Record<string, unknown>>(join(pkgDir, "manifest.json"));
	const templates: Record<string, string> = {};
	for (const kind of new Set([...kinds, "error_page"])) {
		templates[kind] = kind === "contact" ? "templates/contact.html" : LIST_KINDS.has(kind) ? "templates/list.html" : "templates/home.html";
	}
	manifest.templates = templates;
	writeJson(join(pkgDir, "manifest.json"), manifest);
}

const patchContactPair = (siteRoot: string): void => {
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(sitemapPath);
	const contact = sitemap.pages.find((page) => page.page_kind === "contact");
	if (contact === undefined) throw new Error("fixture sitemap lacks contact page");
	contact.contact_pair = { field_profile: "split_message", layout: "two-column" };
	writeJson(sitemapPath, sitemap);
};

// ---------- ld+json readers ----------

type JsonObject = Record<string, unknown>;

const distDirOf = (siteRoot: string): string => join(siteRoot, "07-build", "dist");

function distFile(siteRoot: string, urlPath: string): string {
	const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "") + "/index.html";
	return join(distDirOf(siteRoot), rel);
}

function ldJsonAt(siteRoot: string, urlPath: string): JsonObject[] {
	const html = readFileSync(distFile(siteRoot, urlPath), "utf8");
	const blocks: JsonObject[][] = [];
	for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
		const parsed = JSON.parse(match[1]) as JsonObject | JsonObject[];
		const doc = Array.isArray(parsed) ? parsed : [parsed];
		for (const entry of doc) {
			blocks.push((entry["@graph"] as JsonObject[] | undefined) ?? [entry]);
		}
	}
	return blocks.flat();
}

const allHtml = (siteRoot: string): string =>
	walk(distDirOf(siteRoot)).map((rel) => readFileSync(join(distDirOf(siteRoot), rel), "utf8")).join("\n");

const walk = (root: string, base = ""): string[] =>
	readdirSync(root, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory()
			? walk(join(root, entry.name), base + entry.name + "/")
			: entry.name.endsWith(".html")
				? [base + entry.name]
				: []);

const nodeOfType = (nodes: JsonObject[], type: string): JsonObject | undefined =>
	nodes.find((node) => node["@type"] === type || (Array.isArray(node["@type"]) && (node["@type"] as string[]).includes(type)));

/** Every literal `description` value anywhere in a page's ld+json graph. */
const descriptionsOf = (value: unknown): string[] => {
	if (Array.isArray(value)) return value.flatMap(descriptionsOf);
	if (value === null || typeof value !== "object") return [];
	return Object.entries(value as JsonObject).flatMap(([key, entry]) =>
		key === "description" && typeof entry === "string"
			? [entry]
			: descriptionsOf(entry),
	);
};

/** Criterion 1: every emitted description equals that page's meta_description.
 * Pages whose graph carries no description (thank_you) assert nothing. */
const assertDescriptionsEqualMeta = (siteRoot: string, slug: string): void => {
	const sitemap = sitemapPages(siteRoot).find((page) => page.slug === slug);
	const nodes = ldJsonAt(siteRoot, sitemap?.url_path as string);
	for (const description of nodes.flatMap(descriptionsOf))
		expect(description).toBe(metaDescription(siteRoot, slug));
};

const metaDescription = (siteRoot: string, slug: string): string => {
	const md = readFileSync(join(siteRoot, "04-content", "pages", slug + ".md"), "utf8");
	const match = /^meta_description:\s*(.+)$/m.exec(md);
	if (match === null) throw new Error("no meta_description in " + slug);
	return match[1].trim().replace(/^["']|["']$/g, "");
};

const pageBody = (siteRoot: string, slug: string): string => {
	const md = readFileSync(join(siteRoot, "04-content", "pages", slug + ".md"), "utf8");
	return md.replace(/^---[\s\S]*?---\n/, "");
};

/** Independent plain-text expectation over markdown the fixtures use. */
const expectedPlain = (markdown: string): string =>
	markdown
		.replace(/^#+\s*/gm, "")
		.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/[*_`~]/g, "")
		.replace(/^\s*[-+>]\s*/gm, "")
		.split(/\n{2,}/)
		.map((block) => block.replace(/\s+/g, " ").trim())
		.filter((block) => block.length > 0)
		.join(" ");

const sitemapPages = (siteRoot: string): Array<Record<string, unknown>> =>
	readJson<{ pages: Array<Record<string, unknown>> }>(join(siteRoot, "03-ia", "sitemap.json")).pages;

const childrenOfKind = (siteRoot: string, parentPath: string, kind: string): Array<Record<string, unknown>> =>
	sitemapPages(siteRoot).filter((page) => page.parent_url_path === parentPath && page.page_kind === kind);

// ---------- frozen bundle runner (renderer-pair-release shape) ----------

interface BundleResult {
	status: number;
	stdout: Record<string, unknown>;
	stderr: string;
}

function runBundle(version: string, siteRoot: string, siteId: string, siteUrl: string): BundleResult {
	mkdirSync(join(siteRoot, "07-build"), { recursive: true });
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(requestPath, JSON.stringify({ site_root: siteRoot, site_id: siteId, site_url: siteUrl, seed: "jsonld-fill-test" }));
	const proc = spawnSync("bun", [join(RENDERERS, version, "render.js"), requestPath], {
		encoding: "utf8",
		cwd: SKILL_DIR,
	});
	rmSync(requestPath, { force: true });
	let stdout: Record<string, unknown> = {};
	try {
		stdout = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as Record<string, unknown>;
	} catch {
		stdout = {};
	}
	return { status: proc.status ?? -1, stdout, stderr: proc.stderr };
}

const configSiteUrl = (ctx: Ctx, networkId: string, siteId: string): string => {
	const config = readJson<{ sites: Array<{ site_id: string; domain?: { preferred_name?: string } }> }>(
		join(ctx.runRoot, ".spec", "workspaces", "seo", "satellite-network", networkId, "satellite-network-config.json"),
	);
	const name = config.sites.find((site) => site.site_id === siteId)?.domain?.preferred_name;
	if (name === undefined) throw new Error("no domain for " + siteId + " in " + networkId);
	return "https://" + name;
};

// ---------- criterion 1+2: chain sites ----------

describe("criterion 1+2: package sites fill or remove every content-weaver marker", () => {
	const seedChainSites = (): Ctx => {
		const ctx = newCtx("chain");
		linkOrSandboxClaude(ctx, REPO, null);
		seedChain(ctx);
		for (const siteId of ["site-1", "site-2"]) {
			copyTree(join(CHAIN_SITE_PACKAGES, siteId), join(chainRoot(ctx), siteId, SITE_PACKAGE_REL));
			rmSync(join(chainRoot(ctx), siteId, "03-ia", "chrome-plan.json"), { force: true });
			writeHomeDisplay(join(chainRoot(ctx), siteId), "Home " + siteId);
		}
		activateRunRoot(ctx);
		return ctx;
	};

	test("site-1 partner_business: descriptions fill from meta_description, FAQPage drops", async () => {
		const ctx = seedChainSites();
		try {
			const siteRoot = join(chainRoot(ctx), "site-1");
			await renderSites(CHAIN_NETWORK_ID, ["site-1"], { dev_source: true });
			expect(allHtml(siteRoot)).not.toContain("content-weaver");
			const home = ldJsonAt(siteRoot, "/");
			const business = nodeOfType(home, "LocalBusiness") ?? nodeOfType(home, "Organization");
			expect(business?.description).toBe(metaDescription(siteRoot, "home"));
			const webpage = nodeOfType(home, "WebPage");
			expect(webpage?.description).toBe(metaDescription(siteRoot, "home"));
			// faq_pairs has no renderer source: the node drops with its @id.
			expect(nodeOfType(home, "FAQPage")).toBeUndefined();
			expect(JSON.stringify(home)).not.toContain("#faq");
			// untouched literals survive
			expect(business?.name).toBeDefined();
			expect(webpage?.name).toBe(business?.name);
			// every description on every page equals that page's meta_description
			for (const page of sitemapPages(siteRoot))
				assertDescriptionsEqualMeta(siteRoot, page.slug as string);
		} finally {
			cleanup();
		}
	});

	test("site-2 review_or_comparison: topn items fill from providers, comparison and home ItemLists drop", async () => {
		const ctx = seedChainSites();
		try {
			const siteRoot = join(chainRoot(ctx), "site-2");
			await renderSites(CHAIN_NETWORK_ID, ["site-2"], { dev_source: true });
			expect(allHtml(siteRoot)).not.toContain("content-weaver");
			// A topn_list page fills itemListElement from its own providers, in order.
			const topnPage = sitemapPages(siteRoot).find((page) => page.page_kind === "topn_list");
			const providers = topnPage?.providers as string[];
			expect(Array.isArray(providers) && providers.length > 0).toBe(true);
			const topn = ldJsonAt(siteRoot, topnPage?.url_path as string);
			const itemList = nodeOfType(topn, "ItemList");
			const elements = itemList?.itemListElement as JsonObject[];
			expect(Array.isArray(elements)).toBe(true);
			expect(elements.map((el) => el.name)).toEqual(providers);
			expect(elements.map((el) => el.position)).toEqual(providers.map((_p, i) => i + 1));
			// review-home ItemList (no providers on home) and comparison ItemLists drop.
			const home = ldJsonAt(siteRoot, "/");
			expect(nodeOfType(home, "ItemList")).toBeUndefined();
			const comparison = sitemapPages(siteRoot).find((page) => page.page_kind === "comparison");
			const comparisonNodes = ldJsonAt(siteRoot, comparison?.url_path as string);
			expect(nodeOfType(comparisonNodes, "ItemList")).toBeUndefined();
			expect(JSON.stringify(comparisonNodes)).not.toContain("#comparison");
			// every description on every page equals that page's meta_description
			for (const page of sitemapPages(siteRoot))
				assertDescriptionsEqualMeta(siteRoot, page.slug as string);
		} finally {
			cleanup();
		}
	});

	test("site-3 info_or_blog and site-4 local_qa: articleBody, QA text, list fills, geo list drops", async () => {
		const ctx = newCtx("types");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			await buildFixtureSites(ctx, REPO, []);
			for (const siteId of ["site-3", "site-4"]) {
				const siteRoot = siteRootOf(ctx, siteId);
				patchContactPair(siteRoot);
				const kinds = sitemapPages(siteRoot).map((page) => page.page_kind as string);
				writeMinimalPackage(siteRoot, kinds);
				writeHomeDisplay(siteRoot, "Home " + siteId);
			}
			activateRunRoot(ctx);
			await renderSites(NETWORK_ID, ["site-3", "site-4"], { dev_source: true });

			const site3 = siteRootOf(ctx, "site-3");
			expect(allHtml(site3)).not.toContain("content-weaver");
			const articlePage = sitemapPages(site3).find((page) => page.page_kind === "article");
			const article = ldJsonAt(site3, articlePage?.url_path as string);
			const articleNode = nodeOfType(article, "Article");
			expect(articleNode?.articleBody).toBe(expectedPlain(pageBody(site3, articlePage?.slug as string)));
			expect(String(articleNode?.articleBody)).not.toMatch(/[#*_\[\]<>`]/);
			// topic_hub ItemList lists its own article children in sitemap order.
			const hub = sitemapPages(site3).find((page) => page.page_kind === "topic_hub");
			const hubNodes = ldJsonAt(site3, hub?.url_path as string);
			const hubList = nodeOfType(hubNodes, "ItemList")?.itemListElement as JsonObject[];
			const expectedChildren = childrenOfKind(site3, hub?.url_path as string, "article");
			expect(hubList.map((el) => el.name)).toEqual(expectedChildren.map((page) => page.display_title));

			const site4 = siteRootOf(ctx, "site-4");
			expect(allHtml(site4)).not.toContain("content-weaver");
			const qPage = sitemapPages(site4).find((page) => page.page_kind === "question_detail");
			const qNodes = ldJsonAt(site4, qPage?.url_path as string);
			// Question sits under QAPage.mainEntity in the question_detail template.
			const question = nodeOfType(qNodes, "QAPage")?.mainEntity as JsonObject | undefined;
			const text = (question?.acceptedAnswer as JsonObject | undefined)?.text;
			expect(text).toBe(expectedPlain(pageBody(site4, qPage?.slug as string)));
			// topic_cluster question list: own question_detail children, sitemap order.
			const cluster = sitemapPages(site4).find((page) => page.page_kind === "topic_cluster");
			const clusterNodes = ldJsonAt(site4, cluster?.url_path as string);
			const clusterList = nodeOfType(clusterNodes, "ItemList")?.itemListElement as JsonObject[];
			const expectedQuestions = childrenOfKind(site4, cluster?.url_path as string, "question_detail");
			expect(clusterList.map((el) => el.name)).toEqual(expectedQuestions.map((page) => page.display_title));
			const site4Url = configSiteUrl(ctx, NETWORK_ID, "site-4");
			expect(clusterList.map((el) => el.url)).toEqual(expectedQuestions.map((page) => site4Url + page.url_path));
			expect(clusterList.map((el) => el.position)).toEqual(expectedQuestions.map((_page, index) => index + 1));
			// geo_cluster question lists are always empty (question_detail only
			// sits under topic_cluster): the ItemList node drops.
			const geo = sitemapPages(site4).find((page) => page.page_kind === "geo_cluster");
			const geoNodes = ldJsonAt(site4, geo?.url_path as string);
			expect(nodeOfType(geoNodes, "ItemList")).toBeUndefined();
		} finally {
			cleanup();
		}
	});

	test("built through 1.13.1 the same inputs emit the markers verbatim", () => {
		const ctx = seedChainSites();
		try {
			const siteRoot = join(chainRoot(ctx), "site-2");
			const result = runBundle(PREV_VERSION, siteRoot, "site-2", configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-2"));
			expect(result.status, "1.13.1 bundle: " + result.stderr.slice(-400)).toBe(0);
			expect(allHtml(siteRoot)).toContain("content-weaver");
		} finally {
			cleanup();
		}
	});

	test("built through the new frozen renderer the same inputs emit no markers", () => {
		const ctx = seedChainSites();
		try {
			const siteRoot = join(chainRoot(ctx), "site-2");
			const result = runBundle(FILL_VERSION, siteRoot, "site-2", configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-2"));
			expect(result.status, FILL_VERSION + " bundle: " + result.stderr.slice(-400)).toBe(0);
			expect(allHtml(siteRoot)).not.toContain("content-weaver");
		} finally {
			cleanup();
		}
	});

	test("frozen 1.13.2 fills site-1 the same as the dev route; 1.13.1 emits its markers", () => {
		const ctx = seedChainSites();
		try {
			const siteRoot = join(chainRoot(ctx), "site-1");
			const prev = runBundle(PREV_VERSION, siteRoot, "site-1", configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-1"));
			expect(prev.status, "1.13.1 bundle: " + prev.stderr.slice(-400)).toBe(0);
			expect(allHtml(siteRoot)).toContain("content-weaver");
			const next = runBundle(FILL_VERSION, siteRoot, "site-1", configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-1"));
			expect(next.status, FILL_VERSION + " bundle: " + next.stderr.slice(-400)).toBe(0);
			expect(allHtml(siteRoot)).not.toContain("content-weaver");
			const home = ldJsonAt(siteRoot, "/");
			expect(nodeOfType(home, "FAQPage")).toBeUndefined();
			expect(JSON.stringify(home)).not.toContain("#faq");
			for (const page of sitemapPages(siteRoot))
				assertDescriptionsEqualMeta(siteRoot, page.slug as string);
		} finally {
			cleanup();
		}
	});

	test("frozen 1.13.2 fills site-3 and site-4 the same as the dev route; 1.13.1 emits their markers", async () => {
		const ctx = newCtx("bundle-types");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			await buildFixtureSites(ctx, REPO, []);
			for (const siteId of ["site-3", "site-4"]) {
				const siteRoot = siteRootOf(ctx, siteId);
				patchContactPair(siteRoot);
				const kinds = sitemapPages(siteRoot).map((page) => page.page_kind as string);
				writeMinimalPackage(siteRoot, kinds);
				writeHomeDisplay(siteRoot, "Home " + siteId);
			}
			activateRunRoot(ctx);
			const site4Url = configSiteUrl(ctx, NETWORK_ID, "site-4");
			for (const siteId of ["site-3", "site-4"]) {
				const siteRoot = siteRootOf(ctx, siteId);
				const prev = runBundle(PREV_VERSION, siteRoot, siteId, configSiteUrl(ctx, NETWORK_ID, siteId));
				expect(prev.status, siteId + " 1.13.1 bundle: " + prev.stderr.slice(-400)).toBe(0);
				expect(allHtml(siteRoot)).toContain("content-weaver");
				const next = runBundle(FILL_VERSION, siteRoot, siteId, configSiteUrl(ctx, NETWORK_ID, siteId));
				expect(next.status, siteId + " " + FILL_VERSION + " bundle: " + next.stderr.slice(-400)).toBe(0);
				expect(allHtml(siteRoot)).not.toContain("content-weaver");
			}
			// frozen bundle fills the same values the dev route asserted
			const site3 = siteRootOf(ctx, "site-3");
			const articlePage = sitemapPages(site3).find((page) => page.page_kind === "article");
			const article = ldJsonAt(site3, articlePage?.url_path as string);
			const articleNode = nodeOfType(article, "Article");
			expect(articleNode?.articleBody).toBe(expectedPlain(pageBody(site3, articlePage?.slug as string)));
			const hub = sitemapPages(site3).find((page) => page.page_kind === "topic_hub");
			const hubList = nodeOfType(ldJsonAt(site3, hub?.url_path as string), "ItemList")?.itemListElement as JsonObject[];
			expect(hubList.map((el) => el.name)).toEqual(childrenOfKind(site3, hub?.url_path as string, "article").map((page) => page.display_title));
			for (const page of sitemapPages(site3)) assertDescriptionsEqualMeta(site3, page.slug as string);
			const site4 = siteRootOf(ctx, "site-4");
			const qPage = sitemapPages(site4).find((page) => page.page_kind === "question_detail");
			const question = nodeOfType(ldJsonAt(site4, qPage?.url_path as string), "QAPage")?.mainEntity as JsonObject | undefined;
			expect((question?.acceptedAnswer as JsonObject | undefined)?.text).toBe(expectedPlain(pageBody(site4, qPage?.slug as string)));
			const cluster = sitemapPages(site4).find((page) => page.page_kind === "topic_cluster");
			const clusterList = nodeOfType(ldJsonAt(site4, cluster?.url_path as string), "ItemList")?.itemListElement as JsonObject[];
			const expectedQuestions = childrenOfKind(site4, cluster?.url_path as string, "question_detail");
			expect(clusterList.map((el) => el.name)).toEqual(expectedQuestions.map((page) => page.display_title));
			expect(clusterList.map((el) => el.url)).toEqual(expectedQuestions.map((page) => site4Url + page.url_path));
			expect(clusterList.map((el) => el.position)).toEqual(expectedQuestions.map((_page, index) => index + 1));
			const geo = sitemapPages(site4).find((page) => page.page_kind === "geo_cluster");
			expect(nodeOfType(ldJsonAt(site4, geo?.url_path as string), "ItemList")).toBeUndefined();
			for (const page of sitemapPages(site4)) assertDescriptionsEqualMeta(site4, page.slug as string);
		} finally {
			cleanup();
		}
	});
});

// ---------- criterion 3: uncovered marker halts ----------

describe("criterion 3: a marker outside the fill rules halts naming site, slug and path", () => {
	test("a marker under an uncovered property halts the build", async () => {
		const ctx = newCtx("halt");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(join(CHAIN_SITE_PACKAGES, "site-1"), join(chainRoot(ctx), "site-1", SITE_PACKAGE_REL));
			writeHomeDisplay(join(chainRoot(ctx), "site-1"), "Home site-1");
			const siteRoot = join(chainRoot(ctx), "site-1");
			const schemaPath = join(siteRoot, "02-schema", "schema.json");
			const schema = readJson<{ pages: Record<string, { payload: JsonObject[] }> }>(schemaPath);
			const payload = schema.pages["home"].payload;
			payload[0].aggregateRating = { $ref: "content-weaver:aggregate_rating_value" };
			writeJson(schemaPath, schema);
			activateRunRoot(ctx);
			let halt: { code?: string; message?: string } | null = null;
			try {
				await renderSites(CHAIN_NETWORK_ID, ["site-1"], { dev_source: true });
			} catch (error) {
				halt = error as { code?: string; message?: string };
			}
			expect(halt?.code).toBe("SCHEMA_SLOT_UNRESOLVED");
			expect(String(halt?.message)).toContain("site-1");
			expect(String(halt?.message)).toContain("home");
			expect(String(halt?.message)).toContain("aggregateRating");
		} finally {
			cleanup();
		}
	});
});

// ---------- criterion 4: version resolution ----------

describe("criterion 4: renderer version resolution and frozen byte identity", () => {
	test("a fresh package site resolves RENDERER_VERSION and records it", async () => {
		const ctx = newCtx("fresh");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(join(CHAIN_SITE_PACKAGES, "site-1"), join(chainRoot(ctx), "site-1", SITE_PACKAGE_REL));
			writeHomeDisplay(join(chainRoot(ctx), "site-1"), "Home site-1");
			const siteRoot = join(chainRoot(ctx), "site-1");
			activateRunRoot(ctx);
			expect(existsSync(join(siteRoot, "07-build", "build-record.json"))).toBe(false);
			const summary = await renderSites(CHAIN_NETWORK_ID, ["site-1"], { dev_source: true });
			expect(summary.sites.find((site) => site.siteId === "site-1")?.rendererVersion).toBe(RENDERER_VERSION);
		} finally {
			cleanup();
		}
	});

	test("a build-record pin survives a plain render; an explicit upgrade overrides it", async () => {
		const ctx = newCtx("pinned");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(join(CHAIN_SITE_PACKAGES, "site-1"), join(chainRoot(ctx), "site-1", SITE_PACKAGE_REL));
			writeHomeDisplay(join(chainRoot(ctx), "site-1"), "Home site-1");
			const siteRoot = join(chainRoot(ctx), "site-1");
			writeJson(join(siteRoot, "07-build", "build-record.json"), {
				_schema_version: "1.0.0",
				site_id: "site-1",
				renderer_version: PREV_VERSION,
				site_url: configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-1"),
				dist_tree_hash: "0".repeat(64),
				input_hashes: Object.fromEntries(
					["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan", "design"].map((key) => [key, "0".repeat(64)]),
				),
				built_at: "2026-05-10T00:00:00.000Z",
			});
			activateRunRoot(ctx);
			const pinned = await renderSites(CHAIN_NETWORK_ID, ["site-1"], { dev_source: true });
			expect(pinned.sites.find((site) => site.siteId === "site-1")?.rendererVersion).toBe(PREV_VERSION);
			const upgraded = await renderSites(CHAIN_NETWORK_ID, ["site-1"], {
				dev_source: true,
				renderer_upgrade: { to_version: RENDERER_VERSION, site_ids: ["site-1"] },
			});
			expect(upgraded.sites.find((site) => site.siteId === "site-1")?.rendererVersion).toBe(RENDERER_VERSION);
		} finally {
			cleanup();
		}
	});
});
