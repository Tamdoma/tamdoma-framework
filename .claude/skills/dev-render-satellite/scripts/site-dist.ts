/**
 * Frozen-surface render pipeline (production steps 1, 3, 4): persona -> tokens ->
 * image bootstrap -> variant assignment -> page HTML -> dist tree. This module is
 * the code freeze-renderer.ts bundles into renderers/<version>/render.js; it must
 * stay free of ledger, build-record and audit imports so the bundle is closed.
 */

import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { dump as dumpYaml, load as loadYaml, YAMLException } from "js-yaml";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import { findBodyH1s } from "../../../shared/satellite-markdown/body-h1";
import { hasHomepageDesign } from "../../_shared/libraries/homepage-design";
import { hasSitePackage } from "../../_shared/libraries/site-design";
import type {
	ContactPair,
	SiteType,
} from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import {
	type ChromeJson,
	SECTION_KINDS,
	parseChromeJson,
	sectionRoots,
} from "../../_shared/libraries/chrome-copy";
// Lazy import: the bootstrap subtree's module init eagerly reads pooled
// schemas (slot-plan.schema.json) that package-mode freezes don't ship.
// Bun inlines the dynamic import with deferred init, so bundled render.js
// keeps builtins-only specifiers while the pooled path still runs it.
type RunBootstrap = typeof import("../../design-bootstrap-image-slots/scripts/run-bootstrap.mjs").runBootstrap;
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import type {
	ChromePlan,
	PageContext,
	PlacedPhoto,
	RenderedPage,
} from "../templates/context";
import { tokensToStylesheet } from "../templates/styles";
import {
	PhotoHalt,
	type PhotoEntry,
	readImageDimensions,
	validatePhotoEntries,
} from "./photo-image";
import { renderSitePackage } from "./site-package-render";
import {
	DESIGN_MIN_RENDERER,
	DesignRenderHalt,
	designStylesheet,
	designVersionLt,
	loadDesignFacts,
	readDesignManifest,
	resolveHomepageDesign,
	verifyDesignFonts,
	type DesignFontPlan,
	type DesignSiteFacts,
} from "./homepage-design-render";
import { listPhotoTargets } from "./photo-targets";
import { type PageSource, render404, renderPage } from "./render-page";
import { parseTokensYaml } from "./tokens-css";
import {
	loadVariantModuleFile,
	ownModulesPath,
	resolveVariantAssignment,
} from "./variant-assignment";
import {
	type DesignProfile,
	fontFacesFor,
	fontsDirFor,
	type FontFaceSrc,
} from "./profiles";

/**
 * First renderer whose path requires a site-design package. Kept as a local
 * twin of PACKAGE_MIN_RENDERER in render-sites.ts because this file bundles
 * into renderers/<v>/render.js and render-sites.ts is host-side.
 */
const PACKAGE_MIN_RENDERER = "1.12.0";

const SELF_DIR = path.dirname(fileURLToPath(import.meta.url));

/**
 * The renderer version this pipeline actually emits: the caller's pin, the
 * adjacent modules.json, or the frozen dir name for the package-only bundle
 * that ships no modules.json.
 */
function ownRendererVersion(): string {
	try {
		return loadVariantModuleFile(ownModulesPath()).rendererVersion;
	} catch (error) {
		const dirName = path.basename(SELF_DIR);
		if (/^\d+\.\d+\.\d+$/.test(dirName)) return dirName;
		throw error;
	}
}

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

export interface SitemapPage {
	url_path: string;
	slug: string;
	page_kind: string;
	parent_url_path: string | null;
	display_title: string;
	depth: number;
	noindex?: boolean;
	contact_pair?: ContactPair;
}

export interface SiteInputs {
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
	siteType: SiteType;
	// Pooled-sidecar reads; null in package mode, which never reads
	// chrome.json or chrome-plan.json (plan D3/D9).
	chrome: ChromeJson | null;
	contactUrlPath: string;
	chromePlan: ChromePlan | null;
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

const HEADER_BEHAVIOURS = ["pinned", "pinned-bar", "static"] as const;
const MOBILE_MENUS = ["drawer", "overlay", "sheet"] as const;

/**
 * 03-ia/chrome-plan.json (plan D1/D3): the only renderer source for header
 * behaviour and mobile menu. Never read from variant-assignment.json.
 */
function parseChromePlan(value: unknown, siteId: string): ChromePlan {
	const invalid = (detail: string): never =>
		halt(siteId, "CHROME_PLAN_INVALID", siteId + ": " + detail);
	if (!isRecord(value))
		halt(siteId, "CHROME_PLAN_INVALID", siteId + ": chrome-plan.json is not an object");
	if (value._schema_version !== "1.0.0")
		invalid(
			"chrome-plan.json _schema_version expected 1.0.0, got " +
				JSON.stringify(value._schema_version),
		);
	if (value.site_id !== siteId)
		invalid(
			"chrome-plan.json site_id " +
				JSON.stringify(value.site_id) +
				" does not match " + siteId,
		);
	const headerBehaviour = value.header_behaviour;
	if (
		typeof headerBehaviour !== "string" ||
		!(HEADER_BEHAVIOURS as readonly string[]).includes(headerBehaviour)
	)
		invalid(
			"chrome-plan.json header_behaviour " +
				JSON.stringify(headerBehaviour) +
				" is not one of " + HEADER_BEHAVIOURS.join("|"),
		);
	const mobileMenu = value.mobile_menu;
	if (
		typeof mobileMenu !== "string" ||
		!(MOBILE_MENUS as readonly string[]).includes(mobileMenu)
	)
		invalid(
			"chrome-plan.json mobile_menu " +
				JSON.stringify(mobileMenu) +
				" is not one of " + MOBILE_MENUS.join("|"),
		);
	return {
		headerBehaviour: headerBehaviour as ChromePlan["headerBehaviour"],
		mobileMenu: mobileMenu as ChromePlan["mobileMenu"],
	};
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
	let fm: unknown;
	try {
		fm = loadYaml(match[1] as string);
	} catch (error) {
		if (error instanceof YAMLException)
			halt(
				siteId,
				"CONTENT_FRONTMATTER",
				`frontmatter parse failed in ${file}: ${(error as Error).message}`,
			);
		throw error;
	}
	if (!isRecord(fm))
		halt(
			siteId,
			"CONTENT_FRONTMATTER",
			`frontmatter block in ${file} must be a mapping`,
		);
	for (const key of [
		"slug",
		"kind",
		"url_path",
		"title",
		"meta_description",
	] as const) {
		const value = fm[key];
		if (typeof value !== "string" || value.trim().length === 0) {
			halt(
				siteId,
				"CONTENT_FRONTMATTER",
				`frontmatter key ${key} missing or empty in ${file}`,
			);
		}
	}
	return { fm: fm as unknown as PageFrontmatter, body: match[2] as string };
}

export function loadSiteInputs(
	siteRoot: string,
	siteId: string,
	siteUrl: string,
	seed: string | null,
	packageMode = false,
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
	const siteType = sitemapRaw.site_type;
	if (typeof siteType !== "string" || !(siteType in SECTION_KINDS))
		halt(siteId, "INPUT_MISSING", "sitemap.json has no valid site_type");
	const chromePath = path.join(siteRoot, "04-content", "chrome.json");
	const chromePlanPath = path.join(siteRoot, "03-ia", "chrome-plan.json");
	if (!packageMode) {
		if (!existsSync(chromePath))
			halt(
				siteId,
				"CHROME_COPY_MISSING",
				siteId + ": required input missing: " + chromePath,
			);
		if (!existsSync(chromePlanPath))
			halt(
				siteId,
				"CHROME_PLAN_MISSING",
				siteId + ": required input missing: " + chromePlanPath,
			);
	}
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
	const sitemapSeed =
		typeof sitemapRaw.seed === "string" && sitemapRaw.seed.length > 0
			? sitemapRaw.seed
			: null;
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
	const chrome = packageMode
		? null
		: parseChromeJson(
				readJsonFile(chromePath, siteId, "CHROME_COPY_INVALID"),
				siteId,
				sectionRoots(sitemapPages, siteType as SiteType).map(
					(root) => root.route,
				),
			);
	const contactEntry = sitemapPages.find(
		(page) => page.page_kind === "contact",
	);
	if (contactEntry === undefined)
		halt(siteId, "CONTACT_PAGE_MISSING", "sitemap.json has no contact page");
	// The renderer emits the form action as <contact url>/thank-you (fixed
	// slug per plan D3), so the gate accepts exactly the route it will post to.
	const thankYouEntry = sitemapPages.find(
		(page) =>
			page.page_kind === "thank_you" &&
			page.parent_url_path === contactEntry.url_path &&
			page.url_path === contactEntry.url_path + "/thank-you",
	);
	if (thankYouEntry === undefined)
		halt(
			siteId,
			"THANK_YOU_ROUTE_MISSING",
			"sitemap.json has no thank_you route under " + contactEntry.url_path,
		);
	const chromePlan = packageMode
		? null
		: parseChromePlan(
				readJsonFile(chromePlanPath, siteId, "CHROME_PLAN_INVALID"),
				siteId,
			);
	return {
		siteRoot,
		distDir: path.join(siteRoot, "07-build", "dist"),
		buildDir: path.join(siteRoot, "07-build"),
		persona,
		siteUrl,
		seed: seed ?? sitemapSeed ?? siteId,
		sitemapPages,
		pagesDir,
		schemaPages: schemaPages as Record<string, { payload: unknown[] }>,
		linkPlanClientLink: clientLink,
		siteType: siteType as SiteType,
		chrome,
		contactUrlPath: contactEntry.url_path,
		chromePlan,
	};
}

export function distRoutePath(urlPath: string): string {
	return urlPath === "/" ? "index.html" : `${urlPath.slice(1)}/index.html`;
}

export function canonicalLoc(siteUrl: string, urlPath: string): string {
	return siteUrl + urlPath;
}

export function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

export function collectSources(inputs: SiteInputs, siteId: string): PageSource[] {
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
			noindex: route.noindex === true,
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

export function copyHashedAsset(
	src: string,
	destAssets: string,
	baseName: string,
	siteId: string,
	ext = "svg",
): string {
	if (!existsSync(src))
		halt(siteId, "INPUT_MISSING", `expected generated asset missing: ${src}`);
	const bytes = readFileSync(src);
	const hash = sha256Hex(bytes).slice(0, 16);
	const name = `${baseName}.${hash}.${ext}`;
	writeFileSync(path.join(destAssets, name), bytes);
	return `/assets/${name}`;
}

const BOOTSTRAP_SVGS = ["logo.svg", "background.svg", "og-card-template.svg"];

/** #371: WebP srcset widths emitted for hero-background photos (source stays last). */
const HERO_SRCSET_WIDTHS = [640, 1024] as const;
const BOOTSTRAP_LIBRARY_FILES = [
	".claude/skills/design-bootstrap-image-slots/data/prompt-components.json",
	".claude/shared/logo-templates/version.json",
	".claude/shared/background-patterns/version.json",
] as const;

function fileSha256(filePath: string): string {
	return existsSync(filePath) ? sha256Hex(readFileSync(filePath)) : "";
}

export function bootstrapStamp(
	siteRoot: string,
	tokensPath: string,
	photosPath: string,
): Record<string, unknown> {
	return {
		_schema_version: "1.0.0",
		svg_only: true,
		inputs: {
			tokens_sha256: fileSha256(tokensPath),
			persona_sha256: fileSha256(
				path.join(siteRoot, "01-persona", "persona.json"),
			),
			library_sha256: sha256Hex(
				BOOTSTRAP_LIBRARY_FILES.map((rel) => fileSha256(rel)).join("|"),
			),
			photos_sha256: fileSha256(photosPath),
		},
	};
}

function stampMatches(
	stampPath: string,
	expected: Record<string, unknown>,
	imagesDir: string,
): boolean {
	if (
		!existsSync(stampPath) ||
		!BOOTSTRAP_SVGS.every((name) => existsSync(path.join(imagesDir, name)))
	)
		return false;
	try {
		return (
			JSON.stringify(JSON.parse(readFileSync(stampPath, "utf8"))) ===
			JSON.stringify(expected)
		);
	} catch {
		return false;
	}
}

const photosValidators = new Map<
	string,
	{ mtimeMs: number; size: number; validate: ValidateFunction }
>();

function photosValidator(schemaPath: string): ValidateFunction {
	const key = path.resolve(schemaPath);
	const schemaStat = statSync(schemaPath);
	let entry = photosValidators.get(key);
	if (
		!entry ||
		entry.mtimeMs !== schemaStat.mtimeMs ||
		entry.size !== schemaStat.size
	) {
		const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
		// Fresh instance per schema version: photos.schema.json carries $id,
		// so recompiling a mutated file on a shared instance throws
		// "schema id already exists".
		const compiler = new Ajv2020({ allErrors: true, strict: false });
		entry = {
			mtimeMs: schemaStat.mtimeMs,
			size: schemaStat.size,
			validate: compiler.compile(schema),
		};
		photosValidators.set(key, entry);
	}
	return entry.validate;
}

function loadPhotosFile(
	siteRoot: string,
	siteId: string,
): { entries: PhotoEntry[]; contentHashes: Record<string, string> } {
	const photosPath = path.join(siteRoot, "06-images", "photos.json");
	if (!existsSync(photosPath)) return { entries: [], contentHashes: {} };
	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(photosPath, "utf8"));
	} catch (error) {
		halt(
			siteId,
			"PHOTOS_SCHEMA_DRIFT",
			`site ${siteId}: unparseable photos.json: ${(error as Error).message}`,
		);
	}
	// Schema ships inside the frozen bundle assets; cwd is the asset root there
	// and the repo root in source, matching the bootstrap loader's layout.
	const schemaPath =
		".claude/skills/dev-render-satellite/schemas/photos.schema.json";
	const validate = photosValidator(schemaPath);
	if (!validate(raw)) {
		const findings = (validate.errors ?? [])
			.map((error) => `${error.instancePath || "/"} ${error.message}`)
			.join(", ");
		halt(
			siteId,
			"PHOTOS_SCHEMA_DRIFT",
			`site ${siteId} photos.json: ${findings}`,
		);
	}
	const doc = raw as {
		entries: PhotoEntry[];
		_content_hashes: Record<string, string>;
	};
	return { entries: doc.entries, contentHashes: doc._content_hashes };
}

/**
 * Parse and validate 06-images/photos.json (U1 contract): entry files resolve
 * under 06-images/pages/<slug>/<file>, targets resolve against the page's
 * catalog, and _content_hashes must equal each page's post-frontmatter body
 * hash. Returns PlacedPhoto rows with dist hrefs still unset.
 */
export function loadPhotos(
	loaded: SiteInputs,
	siteId: string,
): Array<Omit<PlacedPhoto, "href"> & { filePath: string; ext: string }> {
	const { entries, contentHashes } = loadPhotosFile(loaded.siteRoot, siteId);
	if (entries.length === 0) return [];
	const bodyBySlug = new Map(
		readdirSync(loaded.pagesDir)
			.filter((name) => name.endsWith(".md"))
			.map((name) => {
				const parsed = parseFrontmatter(
					readFileSync(path.join(loaded.pagesDir, name), "utf8"),
					name,
					siteId,
				);
				return [parsed.fm.slug, parsed.body] as const;
			}),
	);
	for (const [slug, hash] of Object.entries(contentHashes)) {
		const body = bodyBySlug.get(slug);
		if (body === undefined)
			halt(
				siteId,
				"PHOTO_TARGET_UNRESOLVED",
				`site ${siteId} page ${slug}: photos.json content hash names no page file`,
			);
		if (sha256Hex(body) !== hash)
			halt(
				siteId,
				"PHOTO_PLACEMENT_STALE",
				`site ${siteId} page ${slug}: content changed since placement`,
			);
	}
	return entries.map((entry) => {
		const urlPath = loaded.sitemapPages.find(
			(page) => page.slug === entry.page,
		)?.url_path;
		if (urlPath === undefined)
			throw new SiteRenderHalt(
				"PHOTO_TARGET_UNRESOLVED",
				siteId,
				`site ${siteId} page ${entry.page} photo ${entry.file}: slug is not in the sitemap`,
			);
		const body = bodyBySlug.get(entry.page);
		const expectedHash = contentHashes[entry.page];
		if (
			body === undefined ||
			expectedHash === undefined ||
			sha256Hex(body) !== expectedHash
		)
			throw new SiteRenderHalt(
				"PHOTO_PLACEMENT_STALE",
				siteId,
				`site ${siteId} page ${urlPath} photo ${entry.file}: content changed since placement`,
			);
		const photoDir = path.join(
			loaded.siteRoot,
			"06-images",
			"pages",
			entry.page,
		);
		const filePath = path.join(photoDir, entry.file);
		const relative = path.relative(photoDir, filePath);
		const fileBytes = (): Uint8Array | null => {
			if (
				relative.startsWith("..") ||
				path.isAbsolute(relative) ||
				!existsSync(filePath)
			)
				return null;
			return readFileSync(filePath);
		};
		let bytes: Uint8Array;
		try {
			validatePhotoEntries([entry], listPhotoTargets(loaded.siteRoot, entry.page), {
				siteId,
				page: urlPath,
				file: fileBytes,
			});
			const read = fileBytes();
			if (read === null)
				throw new PhotoHalt("PHOTO_ENTRY_INVALID", "file not found");
			bytes = read;
		} catch (error) {
			if (error instanceof PhotoHalt)
				throw new SiteRenderHalt(error.code, siteId, error.message);
			throw error;
		}
		const dims = readImageDimensions(bytes, path.extname(entry.file));
		return {
			page: urlPath,
			placement: entry.placement,
			target: entry.target,
			filePath,
			ext: path.extname(entry.file).slice(1).toLowerCase(),
			width: dims.width,
			height: dims.height,
			loading:
				entry.placement === "hero-background" ||
				entry.placement === "hero-image"
					? ("eager" as const)
					: ("lazy" as const),
			alt: entry.alt ?? "",
			decorative: entry.decorative,
		};
	});
}

/**
 * Copy validated photos into the assets dir with hashed names; hero
 * backgrounds also emit their WebP srcset derivatives. Shared by the pooled
 * dist write and the package render (plan D5: hero placements become
 * leading figures through the same hrefs).
 */
export async function copyPhotosToAssets(
	photos: Array<Omit<PlacedPhoto, "href"> & { filePath: string; ext: string }>,
	assetsDir: string,
	siteId: string,
): Promise<PlacedPhoto[]> {
	return Promise.all(
		photos.map(async ({ filePath, ext, ...photo }) => {
			const href = copyHashedAsset(
				filePath,
				assetsDir,
				path.basename(filePath, `.${ext}`),
				siteId,
				ext,
			);
			if (photo.placement !== "hero-background") return { ...photo, href };
			Bun.Image.backend = "bun";
			// Hero backgrounds emit WebP derivatives at the fixed widths below
			// the source; the copied source stays the largest candidate. A
			// file the dimension parser accepts but the decoder rejects keeps
			// only the copied source, matching the small-photo path.
			const srcset: { width: number; href: string }[] = [];
			for (const w of HERO_SRCSET_WIDTHS.filter((w) => w < photo.width)) {
				let bytes: Uint8Array;
				try {
					bytes = new Uint8Array(
						await new Bun.Image(readFileSync(filePath))
							.resize(w, 0, { fit: "inside", withoutEnlargement: true })
							.webp({ quality: 80 })
							.buffer(),
					);
				} catch (error) {
					if (srcset.length === 0) {
						console.warn(
							`render: ${siteId} ${path.basename(filePath)}: derivative decode failed (${error instanceof Error ? error.message : String(error)}); emitting source only`,
						);
					}
					break;
				}
				const name = `${path.basename(filePath, `.${ext}`)}-${w}w.${sha256Hex(Buffer.from(bytes)).slice(0, 16)}.webp`;
				writeFileSync(path.join(assetsDir, name), bytes);
				srcset.push({ width: w, href: `/assets/${name}` });
			}
			srcset.push({ width: photo.width, href });
			return { ...photo, href, srcset };
		}),
	);
}

export interface SiteDistResult {
	distDir: string;
	pages: RenderedPage[];
	written: string[];
	rendererVersion: string;
}

interface PipelineResult {
	pages: RenderedPage[];
	written: string[];
	rendererVersion: string;
}

/** #372: the one preloaded face is the body family's 400 weight. */
function fontPreload(
	faces: FontFaceSrc[],
	profile: DesignProfile | null,
): string[] | undefined {
	const href = faces.find(
		(face) => face.family === profile?.fonts.body.family && face.weight === 400,
	)?.href;
	return href === undefined ? undefined : [href];
}

function copyProfileFonts(siteId: string, rendererVersion: string, profileFaces: readonly FontFaceSrc[], outFonts: string): void {
	const fontsDir = fontsDirFor(rendererVersion);
	if (fontsDir === null) {
		halt(siteId, "FONT_MANIFEST_MISSING", `renderer ${rendererVersion} has no fonts/ payload`);
	}
	mkdirSync(outFonts, { recursive: true });
	for (const face of profileFaces) {
		const bytes = readFileSync(path.join(fontsDir, face.file));
		if (sha256Hex(bytes) !== face.sha256) {
			halt(siteId, "FONT_MANIFEST_MISSING", `fonts/${face.file} sha256 drifted from the manifest for ${face.family} ${face.weight}`);
		}
		writeFileSync(path.join(outFonts, face.file), bytes);
	}
	const licenseRecords: Record<string, { family: string; weight: number; license: string; licenseFile: string; sha256: string }> = {};
	for (const face of profileFaces) {
		licenseRecords[face.file] = {
			family: face.family,
			weight: face.weight,
			license: face.license,
			licenseFile: face.licenseFile,
			sha256: face.sha256,
		};
	}
	writeFileSync(
		path.join(outFonts, "licenses.json"),
		`${JSON.stringify(licenseRecords, null, 2)}\n`,
	);
	// License texts copy verbatim beside the manifest that references them.
	const outLicenses = path.join(outFonts, "licenses");
	mkdirSync(outLicenses, { recursive: true });
	for (const face of profileFaces) {
		copyFileSync(path.join(fontsDir, face.licenseFile), path.join(outFonts, face.licenseFile));
	}
}

async function runPipeline(input: {
	siteId: string;
	siteRoot: string;
	siteUrl: string;
	seed: string | null;
	prepare: boolean;
	// The caller-resolved renderer version. Dev-source renders of pinned
	// sites (renderer_upgrade below the running version) must load the
	// pinned version's module table and fonts; absent means the running
	// modules.json decides, matching the frozen entry path.
	rendererVersion?: string;
}): Promise<PipelineResult> {
	const siteId = input.siteId;
	const pkgSite = hasSitePackage(input.siteRoot);
	const resolvedVersion = input.rendererVersion ?? ownRendererVersion();
	if (pkgSite && designVersionLt(resolvedVersion, PACKAGE_MIN_RENDERER)) {
		halt(
			siteId,
			"SITE_PACKAGE_VERSION_UNSUPPORTED",
			`site ${siteId} carries a site-design package but renderer ${resolvedVersion} is below ${PACKAGE_MIN_RENDERER}`,
		);
	}
	if (!pkgSite && !designVersionLt(resolvedVersion, PACKAGE_MIN_RENDERER)) {
		halt(
			siteId,
			"SITE_PACKAGE_MISSING",
			`site ${siteId} resolved renderer ${resolvedVersion} which requires a site-design package (05-design-system/site-design)`,
		);
	}
	if (pkgSite) {
		return renderSitePackage({
			siteId,
			siteRoot: input.siteRoot,
			siteUrl: input.siteUrl,
			seed: input.seed,
			rendererVersion: resolvedVersion,
			prepare: input.prepare,
		});
	}
	const loaded = loadSiteInputs(
		input.siteRoot,
		siteId,
		input.siteUrl,
		input.seed,
	);
	const written: string[] = [];

	// Homepage design (plan D10-D13): every design check is a pure read and
	// must precede tokens.yaml and rmSync(distDir), so a design halt leaves
	// the site tree byte-identical. Prepare mode skips the design path (D18).
	const rendererVersion = resolvedVersion;
	let designManifest: ReturnType<typeof readDesignManifest> | null = null;
	let designFacts: DesignSiteFacts | null = null;
	let designFonts: DesignFontPlan[] = [];
	if (!input.prepare && hasHomepageDesign(input.siteRoot)) {
		if (designVersionLt(rendererVersion, DESIGN_MIN_RENDERER)) {
			throw new SiteRenderHalt(
				"DESIGN_VERSION_UNSUPPORTED",
				siteId,
				`site ${siteId} carries a homepage design but renderer ${rendererVersion} is below ${DESIGN_MIN_RENDERER}`,
			);
		}
		try {
			designManifest = readDesignManifest(input.siteRoot, siteId);
			designFacts = loadDesignFacts(input.siteRoot, siteId);
			designFonts = verifyDesignFonts(input.siteRoot, siteId, designManifest);
			resolveHomepageDesign({ siteRoot: input.siteRoot, facts: designFacts });
		} catch (error) {
			if (error instanceof DesignRenderHalt) {
				throw new SiteRenderHalt(error.code, siteId, error.message);
			}
			throw error;
		}
	}

	const tokensYaml =
		designManifest === null
			? generateSatelliteTokens(loaded.persona as never)
			: dumpYaml(designManifest.palette, { sortKeys: true, noRefs: true });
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

	// Photos validate before SVG regeneration so a bad entry halts before the
	// stamp flips. Prepare mode skips them: the gate previews without photos.
	const photos = input.prepare ? [] : loadPhotos(loaded, siteId);
	const imagesDir = path.join(loaded.siteRoot, "06-images");
	mkdirSync(imagesDir, { recursive: true });
	const stampPath = path.join(imagesDir, ".bootstrap-stamp.json");
	const stamp = bootstrapStamp(loaded.siteRoot, tokensPath, path.join(imagesDir, "photos.json"));
	if (!stampMatches(stampPath, stamp, imagesDir)) {
		try {
			const runBootstrap: RunBootstrap = (
				await import(
					"../../design-bootstrap-image-slots/scripts/run-bootstrap.mjs"
				)
			).runBootstrap;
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
				svg_only: true,
			});
		} catch (error) {
			halt(
				siteId,
				"BOOTSTRAP_FAILED",
				`image bootstrap failed: ${(error as Error).message}`,
			);
		}
		writeFileSync(stampPath, `${JSON.stringify(stamp, null, 2)}\n`);
		written.push("06-images/");
	}

	const chrome = loaded.chrome as ChromeJson;
	const chromePlan = loaded.chromePlan as ChromePlan;
	const { assignment, profile, wroteAssignment } = await resolveVariantAssignment({
		siteId,
		siteRoot: input.siteRoot,
		seed: loaded.seed,
		rendererVersion,
	});
	if (wroteAssignment) written.push("07-build/variant-assignment.json");

	// Drawn profile: faces resolve against the record's own renderer version
	// so a site pinned on an old line never borrows the running pool's files.
	const profileFaces =
		profile === null
			? []
			: fontFacesFor(profile, rendererVersion).map(
				(face): FontFaceSrc => ({ ...face, href: (input.prepare ? "fonts/" : "/assets/fonts/") + face.file }),
			);
	const stylesheet = tokensToStylesheet(tokens, profile ?? undefined, profileFaces);
	const ctx: PageContext = {
		siteId,
		siteUrl: loaded.siteUrl,
		businessName: String(loaded.persona.business_name ?? siteId),
		clientLink: loaded.linkPlanClientLink,
		nav: sectionRoots(loaded.sitemapPages, loaded.siteType).map(
			(root) => ({
				urlPath: root.route,
				title: chrome.nav_labels[root.route] as string,
				depth: 0,
			}),
		),
		chromePlan,
		chrome: {
			menuLabel: chrome.menu_label,
			footerLine: chrome.footer_line,
			strapline: chrome.strapline ?? null,
			notFound: {
				heading: chrome.not_found.heading,
				body: chrome.not_found.body,
				returnLink: chrome.not_found.return_link,
			},
		},
		contactUrlPath: loaded.contactUrlPath,
		assignment,
		fonts: profileFaces,
		assets: input.prepare
			? {
					stylesheet: "preview.css",
					fontPreload: fontPreload(profileFaces, profile),
					background: "../background.svg",
					ogCard: "../og-card-template.svg",
					favicon: "../favicon.png",
				}
			: {
					stylesheet: "",
					background: "",
					ogCard: "",
					favicon: "/favicon.png",
				},
		rendererVersion,
	};

	const sources = collectSources(loaded, siteId);
	const bodyH1s = sources.flatMap((source) =>
		findBodyH1s(source.bodyMarkdown).map(
			(h1) => `${source.urlPath} body line ${h1.line}: ${h1.text}`,
		),
	);
	if (bodyH1s.length > 0)
		halt(
			siteId,
			"BODY_H1_PRESENT",
			`site ${siteId}: page bodies contain an h1, but the hero prints the only h1 from the planned title.\n${bodyH1s.join("\n")}\nRepair those bodies through write-satellite-content: assemble-page.ts refuses a body h1.`,
		);
	const titleByPath = new Map(
		loaded.sitemapPages.map((page) => [page.url_path, page.display_title]),
	);

	if (input.prepare) {
		const previewDir = path.join(imagesDir, "preview");
		rmSync(previewDir, { recursive: true, force: true });
		mkdirSync(previewDir, { recursive: true });
		if (profileFaces.length > 0) {
			copyProfileFonts(siteId, rendererVersion, profileFaces, path.join(previewDir, "fonts"));
		}
		writeFileSync(path.join(previewDir, "preview.css"), stylesheet);
		for (const source of sources) {
			const slug =
				loaded.sitemapPages.find((page) => page.url_path === source.urlPath)
					?.slug ?? source.urlPath.replaceAll("/", "");
			const { page: rendered } = renderPage(ctx, source, titleByPath);
			writeFileSync(path.join(previewDir, `${slug}.html`), rendered.html);
		}
		written.push("06-images/preview/");
		return { pages: [], written, rendererVersion };
	}

	const distDir = loaded.distDir;
	rmSync(distDir, { recursive: true, force: true });
	const assetsDir = path.join(distDir, "assets");
	mkdirSync(assetsDir, { recursive: true });
	const cssName = `site.${sha256Hex(stylesheet).slice(0, 16)}.css`;
	writeFileSync(path.join(assetsDir, cssName), stylesheet);
	ctx.assets = {
		stylesheet: `/assets/${cssName}`,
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
		favicon: "/favicon.png",
		fontPreload: fontPreload(profileFaces, profile),
	};
	if (profileFaces.length > 0) {
		copyProfileFonts(siteId, rendererVersion, profileFaces, path.join(assetsDir, "fonts"));
	}
	ctx.photos = await copyPhotosToAssets(photos, assetsDir, siteId);

	// Design assets: the bound home body resolves again with the placed photo
	// hrefs, fonts copy under dist/assets/fonts/<family-slug>/, and home.<hash>.css
	// carries the faces, the --design-font-* vars and verbatim home.css.
	if (designManifest !== null && designFacts !== null) {
		const realSlots = Object.fromEntries(
			Object.entries(designFacts.photoSlots).map(([target, slot]) => {
				const placed = (ctx.photos ?? []).find(
					(photo) => photo.page === "/" && photo.target === target,
				);
				return [target, { ...slot, href: placed?.href ?? slot.href }];
			}),
		);
		const resolved = resolveHomepageDesign({
			siteRoot: input.siteRoot,
			facts: { ...designFacts, photoSlots: realSlots },
		});
		const fontsOut = path.join(assetsDir, "fonts");
		for (const font of designFonts) {
			const familyDir = path.join(fontsOut, font.slug);
			mkdirSync(familyDir, { recursive: true });
			for (const file of font.files) copyFileSync(file.src, path.join(familyDir, file.name));
			copyFileSync(font.licence.src, path.join(familyDir, font.licence.name));
		}
		const homeCss = designStylesheet(input.siteRoot, siteId, designFonts);
		const homeCssName = `home.${sha256Hex(homeCss).slice(0, 16)}.css`;
		writeFileSync(path.join(assetsDir, homeCssName), homeCss);
		const bodyFont = designFonts.find((font) => font.role === "body");
		const firstBodyFile = bodyFont?.files[0];
		ctx.design = {
			bodyHtml: resolved.bodyHtml,
			stylesheet: `/assets/${homeCssName}`,
			fontPreloads:
				bodyFont !== undefined && firstBodyFile !== undefined
					? [`/assets/fonts/${bodyFont.slug}/${firstBodyFile.name}`]
					: [],
		};
	}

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

	const urls = loaded.sitemapPages
		.filter((page) => page.noindex !== true)
		.map(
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
	return { pages: rendered, written, rendererVersion };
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
	seed?: string;
	rendererVersion?: string;
}): Promise<SiteDistResult> {
	const out = await runPipeline({ ...input, seed: input.seed ?? null, prepare: false });
	return {
		distDir: path.join(input.siteRoot, "07-build", "dist"),
		pages: out.pages,
		written: out.written,
		rendererVersion: out.rendererVersion,
	};
}

/**
 * Gate-prep half of the pipeline (plan D4): writes tokens.yaml, SVG bootstrap
 * outputs, variant-assignment.json and a no-photo preview page per sitemap slug
 * under 06-images/preview/. The final build reuses these design inputs.
 */
export async function prepareSiteDist(input: {
	siteId: string;
	siteRoot: string;
	// The resolved renderer version: package sites gate on it (a package on a
	// sub-floor pin halts instead of preparing through the wrong surface).
	rendererVersion?: string;
}): Promise<Omit<SiteDistResult, "pages">> {
	const out = await runPipeline({
		siteId: input.siteId,
		siteRoot: input.siteRoot,
		siteUrl: `https://${input.siteId}.preview.invalid`,
		seed: null,
		prepare: true,
		rendererVersion: input.rendererVersion,
	});
	return {
		distDir: path.join(input.siteRoot, "06-images", "preview"),
		written: out.written,
		rendererVersion: out.rendererVersion,
	};
}
