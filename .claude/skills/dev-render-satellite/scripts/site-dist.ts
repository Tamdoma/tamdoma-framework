/**
 * Frozen-surface render pipeline (production steps 1, 3, 4): persona -> tokens ->
 * image bootstrap -> variant assignment -> page HTML -> dist tree. This module is
 * the code freeze-renderer.ts bundles into renderers/<version>/render.js; it must
 * stay free of ledger, build-record and audit imports so the bundle is closed.
 */

import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import { runBootstrap } from "../../design-bootstrap-image-slots/scripts/run-bootstrap.mjs";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import type { PageContext, RenderedPage } from "../templates/context";
import { tokensToStylesheet } from "../templates/styles";
import { type PageSource, render404, renderPage } from "./render-page";
import { parseTokensYaml } from "./tokens-css";
import {
	loadVariantModuleFile,
	ownModulesPath,
	resolveVariantAssignment,
} from "./variant-assignment";

export class SiteRenderHalt extends Error {
	constructor(
		public readonly code: string,
		public readonly siteId: string,
		message: string,
	) {
		super(message);
		this.name = "SiteRenderHalt";
	}
}

interface PageFrontmatter {
	slug: string;
	kind: string;
	url_path: string;
	title: string;
	meta_description: string;
}

interface SitemapPage {
	url_path: string;
	slug: string;
	page_kind: string;
	parent_url_path: string | null;
	display_title: string;
	depth: number;
}

interface SiteInputs {
	siteRoot: string;
	distDir: string;
	buildDir: string;
	persona: Record<string, unknown>;
	siteUrl: string;
	seed: string;
	sitemapPages: SitemapPage[];
	pagesDir: string;
	schemaPages: Record<string, { payload: unknown[] }>;
	linkPlanClientLink: { url: string; text: string } | null;
}

function halt(siteId: string, code: string, message: string): never {
	throw new SiteRenderHalt(code, siteId, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readJsonFile(filePath: string, siteId: string, code: string): unknown {
	if (!existsSync(filePath))
		halt(siteId, code, `required input missing: ${filePath}`);
	try {
		return JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		halt(
			siteId,
			code,
			`unparseable JSON at ${filePath}: ${(error as Error).message}`,
		);
	}
}

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

function parseFrontmatter(
	raw: string,
	file: string,
	siteId: string,
): { fm: PageFrontmatter; body: string } {
	const match = raw.match(FM_RE);
	if (!match)
		halt(siteId, "CONTENT_FRONTMATTER", `missing frontmatter block in ${file}`);
	const fm: Record<string, string> = {};
	for (const line of (match[1] as string).split(/\r?\n/)) {
		const idx = line.indexOf(":");
		if (idx < 0) continue;
		const key = line.slice(0, idx).trim();
		let value = line.slice(idx + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		fm[key] = value;
	}
	for (const key of [
		"slug",
		"kind",
		"url_path",
		"title",
		"meta_description",
	] as const) {
		if (typeof fm[key] !== "string" || (fm[key] as string).length === 0) {
			halt(
				siteId,
				"CONTENT_FRONTMATTER",
				`frontmatter key ${key} missing or empty in ${file}`,
			);
		}
	}
	return { fm: fm as unknown as PageFrontmatter, body: match[2] as string };
}

function loadSiteInputs(
	siteRoot: string,
	siteId: string,
	siteUrl: string,
	seed: string,
): SiteInputs {
	const personaPath = path.join(siteRoot, "01-persona", "persona.json");
	const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
	const pagesDir = path.join(siteRoot, "04-content", "pages");
	const schemaPath = path.join(siteRoot, "02-schema", "schema.json");
	const linkPlanPath = path.join(siteRoot, "04-content", "link-plan.json");
	const persona = readJsonFile(personaPath, siteId, "INPUT_MISSING") as Record<
		string,
		unknown
	>;
	const sitemapRaw = readJsonFile(
		sitemapPath,
		siteId,
		"INPUT_MISSING",
	) as Record<string, unknown>;
	const schema = readJsonFile(schemaPath, siteId, "INPUT_MISSING") as Record<
		string,
		unknown
	>;
	const linkPlan = existsSync(linkPlanPath)
		? (readJsonFile(linkPlanPath, siteId, "INPUT_MISSING") as Record<
				string,
				unknown
			>)
		: null;
	const pages = sitemapRaw.pages;
	if (!Array.isArray(pages) || pages.length === 0)
		halt(siteId, "INPUT_MISSING", "sitemap.json has no pages");
	const schemaPages = schema.pages;
	if (!isRecord(schemaPages))
		halt(siteId, "INPUT_MISSING", "schema.json has no pages map");
	// 0.2.0: the renderer emits a footer client link only on footer
	// placement; rank/home placements are authored body links the writer owns.
	let clientLink: { url: string; text: string } | null = null;
	if (
		isRecord(linkPlan) &&
		linkPlan.site_placement === "footer" &&
		Array.isArray(linkPlan.pages)
	) {
		for (const entry of linkPlan.pages) {
			const cl = isRecord(entry)
				? (entry as Record<string, unknown>).client_link
				: null;
			if (
				isRecord(cl) &&
				cl.position === "footer" &&
				typeof cl.url === "string" &&
				typeof cl.anchor_text === "string"
			) {
				clientLink = { url: cl.url, text: cl.anchor_text };
				break;
			}
		}
	}
	const sitemapPages = pages.map((page) => {
		if (
			!isRecord(page) ||
			typeof page.url_path !== "string" ||
			typeof page.depth !== "number"
		) {
			halt(siteId, "INPUT_MISSING", "sitemap page entry lacks url_path/depth");
		}
		return page as unknown as SitemapPage;
	});
	return {
		siteRoot,
		distDir: path.join(siteRoot, "07-build", "dist"),
		buildDir: path.join(siteRoot, "07-build"),
		persona,
		siteUrl,
		seed,
		sitemapPages,
		pagesDir,
		schemaPages: schemaPages as Record<string, { payload: unknown[] }>,
		linkPlanClientLink: clientLink,
	};
}

function distRoutePath(urlPath: string): string {
	return urlPath === "/" ? "index.html" : `${urlPath.slice(1)}/index.html`;
}

function canonicalLoc(siteUrl: string, urlPath: string): string {
	return siteUrl + urlPath;
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function collectSources(inputs: SiteInputs, siteId: string): PageSource[] {
	const byPath = new Map<string, { fm: PageFrontmatter; body: string }>();
	for (const file of readdirSync(inputs.pagesDir)
		.filter((name) => name.endsWith(".md"))
		.sort()) {
		const parsed = parseFrontmatter(
			readFileSync(path.join(inputs.pagesDir, file), "utf8"),
			file,
			siteId,
		);
		byPath.set(parsed.fm.url_path, parsed);
	}
	const sources: PageSource[] = [];
	const seen = new Set<string>();
	for (const route of inputs.sitemapPages) {
		const page = byPath.get(route.url_path);
		if (!page)
			halt(
				siteId,
				"INPUT_MISSING",
				`sitemap route ${route.url_path} has no markdown page`,
			);
		seen.add(route.url_path);
		const schemaEntry = inputs.schemaPages[page.fm.slug];
		if (!schemaEntry || !Array.isArray(schemaEntry.payload)) {
			halt(
				siteId,
				"SCHEMA_PAYLOAD_MISSING",
				`schema.json pages[${page.fm.slug}] lacks a payload`,
			);
		}
		sources.push({
			urlPath: route.url_path,
			title: page.fm.title,
			metaDescription: page.fm.meta_description,
			pageKind: page.fm.kind,
			depth: route.depth,
			parentUrlPath: route.parent_url_path,
			bodyMarkdown: page.body,
			schemaGraph: schemaEntry.payload,
		});
	}
	for (const urlPath of byPath.keys()) {
		if (!seen.has(urlPath))
			halt(
				siteId,
				"CONTENT_ORPHANED",
				`markdown page ${urlPath} is not in the sitemap`,
			);
	}
	return sources;
}

function copyHashedAsset(
	src: string,
	destAssets: string,
	baseName: string,
	siteId: string,
): string {
	if (!existsSync(src))
		halt(siteId, "INPUT_MISSING", `expected generated asset missing: ${src}`);
	const bytes = readFileSync(src);
	const hash = sha256Hex(bytes).slice(0, 16);
	const name = `${baseName}.${hash}.svg`;
	writeFileSync(path.join(destAssets, name), bytes);
	return `/assets/${name}`;
}

export interface SiteDistResult {
	distDir: string;
	pages: RenderedPage[];
	written: string[];
	rendererVersion: string;
}

/**
 * Steps 1, 3 and 4 of the production sequence against one site root. Writes
 * tokens.yaml, 06-images outputs, variant-assignment.json (when absent) and
 * 07-build/dist. Writes no build record, ledger entry or audit artifact.
 * The modules.json of the renderer version actually emitting is located from
 * this file's own layout (frozen dir in a bundle, skill root in source).
 */
export async function renderSiteDist(input: {
	siteId: string;
	siteRoot: string;
	siteUrl: string;
	seed: string;
}): Promise<SiteDistResult> {
	const siteId = input.siteId;
	const loaded = loadSiteInputs(
		input.siteRoot,
		siteId,
		input.siteUrl,
		input.seed,
	);
	const written: string[] = [];
	const tokensYaml = generateSatelliteTokens(loaded.persona as never);
	const tokensDir = path.join(loaded.siteRoot, "05-design-system");
	mkdirSync(tokensDir, { recursive: true });
	const tokensPath = path.join(tokensDir, "tokens.yaml");
	writeFileSync(tokensPath, tokensYaml);
	written.push("05-design-system/tokens.yaml");
	try {
		stampTokensFile(tokensPath);
	} catch (error) {
		halt(
			siteId,
			"TOKEN_VERIFY_FAILED",
			`token contrast stamp failed: ${(error as Error).message}`,
		);
	}
	const stampedYaml = readFileSync(tokensPath, "utf8");
	const tokens = parseTokensYaml(stampedYaml);

	const imagesDir = path.join(loaded.siteRoot, "06-images");
	mkdirSync(imagesDir, { recursive: true });
	const manifestPath = path.join(imagesDir, "image-manifest.json");
	const slotPlanPath = path.join(imagesDir, "slot-plan.json");
	const stale =
		!existsSync(manifestPath) ||
		(existsSync(slotPlanPath) &&
			statSync(manifestPath).mtimeMs < statSync(slotPlanPath).mtimeMs);
	if (stale) {
		try {
			await runBootstrap({
				persona_path: path.join(loaded.siteRoot, "01-persona", "persona.json"),
				page_schema_path: path.join(
					loaded.siteRoot,
					"02-schema",
					"schema.json",
				),
				design_tokens_path: tokensPath,
				geography: "fixture",
				output_path: loaded.siteRoot,
			});
		} catch (error) {
			halt(
				siteId,
				"BOOTSTRAP_FAILED",
				`image bootstrap failed: ${(error as Error).message}`,
			);
		}
		written.push("06-images/");
	}

	const { rendererVersion } = loadVariantModuleFile(ownModulesPath());
	const { assignment, wroteAssignment } = await resolveVariantAssignment({
		siteId,
		siteRoot: input.siteRoot,
		seed: loaded.seed,
	});
	if (wroteAssignment) written.push("07-build/variant-assignment.json");

	const distDir = loaded.distDir;
	rmSync(distDir, { recursive: true, force: true });
	const assetsDir = path.join(distDir, "assets");
	mkdirSync(assetsDir, { recursive: true });
	const stylesheet = tokensToStylesheet(tokens);
	const cssName = `site.${sha256Hex(stylesheet).slice(0, 16)}.css`;
	writeFileSync(path.join(assetsDir, cssName), stylesheet);
	const ctx: PageContext = {
		siteId,
		siteUrl: loaded.siteUrl,
		businessName: String(loaded.persona.business_name ?? siteId),
		clientLink: loaded.linkPlanClientLink,
		nav: loaded.sitemapPages
			.filter((page) => page.depth === 0)
			.map((page) => ({
				urlPath: page.url_path,
				title: page.display_title,
				depth: page.depth,
			})),
		assignment,
		assets: {
			stylesheet: `/assets/${cssName}`,
			logo: copyHashedAsset(
				path.join(imagesDir, "logo.svg"),
				assetsDir,
				"logo",
				siteId,
			),
			background: copyHashedAsset(
				path.join(imagesDir, "background.svg"),
				assetsDir,
				"background",
				siteId,
			),
			ogCard: copyHashedAsset(
				path.join(imagesDir, "og-card-template.svg"),
				assetsDir,
				"og-card",
				siteId,
			),
		},
		rendererVersion,
	};

	const sources = collectSources(loaded, siteId);
	const titleByPath = new Map(
		loaded.sitemapPages.map((page) => [page.url_path, page.display_title]),
	);
	const rendered: RenderedPage[] = [];
	for (const source of sources) {
		const { page } = renderPage(ctx, source, titleByPath);
		const outPath = path.join(distDir, distRoutePath(source.urlPath));
		mkdirSync(path.dirname(outPath), { recursive: true });
		writeFileSync(outPath, page.html);
		rendered.push(page);
	}
	const notFound = render404(ctx);
	writeFileSync(path.join(distDir, "404.html"), notFound.html);
	rendered.push(notFound);

	const urls = loaded.sitemapPages.map(
		(page) =>
			`  <url><loc>${escapeXml(canonicalLoc(loaded.siteUrl, page.url_path))}</loc></url>`,
	);
	writeFileSync(
		path.join(distDir, "sitemap.xml"),
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
	);
	writeFileSync(
		path.join(distDir, "robots.txt"),
		`User-agent: *\nAllow: /\nSitemap: ${loaded.siteUrl}/sitemap.xml\n`,
	);
	written.push("07-build/dist/");
	return { distDir, pages: rendered, written, rendererVersion };
}
