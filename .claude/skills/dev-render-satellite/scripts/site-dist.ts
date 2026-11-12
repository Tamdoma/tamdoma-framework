/**
 * Frozen-surface render pipeline (production steps 1, 3, 4): persona -> tokens ->
 * image bootstrap -> variant assignment -> page HTML -> dist tree. This module is
 * the code freeze-renderer.ts bundles into renderers/<version>/render.js; it must
 * stay free of ledger, build-record and audit imports so the bundle is closed.
 */

import {
	existsSync,
	readdirSync,
	readFileSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { load as loadYaml, YAMLException } from "js-yaml";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import { hasSitePackage } from "../../_shared/libraries/site-design";
import {
	parseHomeDisplay,
	type HomeDisplay,
} from "../../write-satellite-content/scripts/home-display-contract";
import {
	isLocalQaAnswerAuthorId,
	LOCAL_QA_ANSWER_STRIPPED_PROPS,
	schemaTypeNames,
} from "../../_shared/libraries/local-qa-attribution";
import type {
	ContactPair,
	SiteType,
} from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import type { LinkPlan } from "../../test-audit-satellite-network/scripts/link-payload-core";
import {
	ChromeCopyHalt,
	SECTION_KINDS,
	parseChromeJson,
	type ChromeJson,
} from "../../_shared/libraries/chrome-copy";
import type {
	PlacedPhoto,
	RenderedPage,
} from "../templates/context";
import {
	PhotoHalt,
	type PhotoEntry,
	readImageDimensions,
	validatePhotoEntries,
} from "./photo-image";
import { renderSitePackage } from "./site-package-render";
import {
	designVersionLt,
} from "./homepage-design-render";
import { listPhotoTargets } from "./photo-targets";
import { bodyPlainText, type PageSource } from "./render-page";
import {
	loadVariantModuleFile,
	ownModulesPath,
} from "./variant-assignment";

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
	providers?: string[];
	provider_name?: string;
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
	linkPlan: LinkPlan | null;
	linkPlanClientLink: { url: string; text: string } | null;
	siteType: SiteType;
	contactUrlPath: string;
	chrome: ChromeJson;
	/**
	 * The home-display sidecar when the site carries a package and its sitemap
	 * routes a home page; null on pooled/package-less roots and home-less
	 * sitemaps so the bundled renderer never requires it there.
	 */
	homeDisplay: HomeDisplay | null;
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
		? (readJsonFile(linkPlanPath, siteId, "INPUT_MISSING") as LinkPlan)
		: null;
	const pages = sitemapRaw.pages;
	if (!Array.isArray(pages) || pages.length === 0)
		halt(siteId, "INPUT_MISSING", "sitemap.json has no pages");
	const siteType = sitemapRaw.site_type;
	if (typeof siteType !== "string" || !(siteType in SECTION_KINDS))
		halt(siteId, "INPUT_MISSING", "sitemap.json has no valid site_type");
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
	// chrome.json carries the ordered nav_routes selection the package
	// renderer consumes; it is a required input of every render (plan D3).
	const chromePath = path.join(siteRoot, "04-content", "chrome.json");
	let chrome: ChromeJson;
	try {
		chrome = parseChromeJson(
			readJsonFile(chromePath, siteId, "INPUT_MISSING"),
			siteId,
			{ kind: "routes", sitemap: sitemapPages },
		);
	} catch (error) {
		if (error instanceof ChromeCopyHalt)
			throw new SiteRenderHalt(error.code, siteId, error.message);
		throw error;
	}
	const contactEntry = sitemapPages.find(
		(page) => page.page_kind === "contact",
	);
	if (contactEntry === undefined)
		halt(siteId, "CONTACT_PAGE_MISSING", "sitemap.json has no contact page");
	// home-display (plan D3): a packaged site with a home route must carry the
	// sidecar; HomeDisplayHalt (HOME_DISPLAY_INVALID) propagates unchanged.
	// Pooled and home-less sitemaps never read it.
	let homeDisplay: HomeDisplay | null = null;
	if (
		hasSitePackage(siteRoot) &&
		sitemapPages.some((page) => page.url_path === "/")
	) {
		const homeDisplayPath = path.join(
			siteRoot,
			"04-content",
			"home-display.json",
		);
		if (!existsSync(homeDisplayPath))
			halt(
				siteId,
				"INPUT_MISSING",
				`required input missing: ${homeDisplayPath}`,
			);
		homeDisplay = parseHomeDisplay(
			readJsonFile(homeDisplayPath, siteId, "INPUT_MISSING"),
			siteId,
		);
	}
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
		linkPlan,
		linkPlanClientLink: clientLink,
		siteType: siteType as SiteType,
		contactUrlPath: contactEntry.url_path,
		chrome,
		homeDisplay,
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

/** Marker object a page-schema template emits where the renderer owns the value. */
const isContentWeaverMarker = (value: unknown): value is { $ref: string } =>
	isRecord(value) &&
	typeof value.$ref === "string" &&
	value.$ref.startsWith("content-weaver:");

const MARKER_PREFIX = "content-weaver:";
const markerSlot = (marker: { $ref: string }): string =>
	marker.$ref.slice(MARKER_PREFIX.length);

/** Removal request not yet satisfied: walks up to the nearest @type object. */
const DROP: unique symbol = Symbol("schema-slot-drop");
/** This subtree is the removed object; its carrier deletes the reference. */
const DROPPED: unique symbol = Symbol("schema-slot-dropped");

type SlotResult = unknown | typeof DROP | typeof DROPPED;

/** True when `value`'s URL origin equals `origin` byte for byte: the
 * string is the bare origin or is followed by a path, fragment or query
 * separator — never a sibling host like `origin.evil.example`. */
const urlIsOnOrigin = (value: string, origin: string): boolean =>
	value === origin ||
	["#", "/", "?"].includes(value.charAt(origin.length));

const urlOrigin = (value: string): string | null => {
	try {
		return new URL(value).origin;
	} catch {
		return null;
	}
};

/**
 * Bind the site-owned positions of a stored schema payload to the site's
 * current address (renderer-address-binding): every emitted @id shares
 * site.base_url by template, so their origins must agree on one recorded
 * origin — a payload carrying no @id has nothing to bind and passes
 * through unbound, while an unparseable @id or two disagreeing origins
 * halt SCHEMA_SITE_ORIGIN_SPLIT instead of rebinding on corrupt evidence.
 * Rewrites are positional, never a host pattern: an @id on the recorded
 * origin moves to the current origin keeping path and fragment, and a url
 * moves only on a node with its own @id, when it matches that id without
 * its fragment or the site root URL. Client and provider nodes without a
 * site-owned @id keep their URLs even when they share the old origin.
 * An unchanged origin skips the pass entirely (no re-serialization).
 */
function bindSchemaSiteOrigin(
	siteId: string,
	slug: string,
	payload: unknown[],
	siteUrl: string,
): unknown[] {
	const origins = new Set<string>();
	const collectOrigins = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const item of value) collectOrigins(item);
			return;
		}
		if (!isRecord(value)) return;
		if (typeof value["@id"] === "string") {
			const origin = urlOrigin(value["@id"]);
			if (origin === null || !urlIsOnOrigin(value["@id"], origin))
				halt(
					siteId,
					"SCHEMA_SITE_ORIGIN_SPLIT",
					`${siteId} ${slug}: unparseable @id ${value["@id"]}`,
				);
			origins.add(origin);
		}
		for (const item of Object.values(value)) collectOrigins(item);
	};
	collectOrigins(payload);
	if (origins.size === 0) return payload;
	if (origins.size > 1)
		halt(
			siteId,
			"SCHEMA_SITE_ORIGIN_SPLIT",
			`${siteId} ${slug}: site-owned @ids carry ${origins.size} origins (${[...origins].join(", ")})`,
		);
	const ownOrigin = [...origins][0] as string;
	const newOrigin = urlOrigin(siteUrl);
	if (newOrigin === null || newOrigin === ownOrigin) return payload;
	const siteRoot = ownOrigin + "/";
	const rebase = (value: string): string =>
		urlIsOnOrigin(value, ownOrigin) ? newOrigin + value.slice(ownOrigin.length) : value;
	const rebaseValue = (value: unknown): unknown => {
		if (Array.isArray(value))
			return value.map(rebaseValue);
		if (!isRecord(value)) return value;
		const out: Record<string, unknown> = {};
		const idBase =
			typeof value["@id"] === "string"
				? value["@id"].split("#")[0]
				: null;
		for (const [key, item] of Object.entries(value)) {
			if (key === "@id" && typeof item === "string") {
				out[key] = rebase(item);
			} else if (
				key === "url" &&
				idBase !== null &&
				typeof item === "string" &&
				urlIsOnOrigin(item, ownOrigin) &&
				(item === idBase || item === siteRoot)
			) {
				out[key] = rebase(item);
			} else {
				out[key] = rebaseValue(item);
			}
		}
		return out;
	};
	return payload.map(rebaseValue);
}

/**
 * Resolve a page's schema.json payload before render: the stored graph's
 * site-owned URLs bind to the current site address, then every
 * {"$ref":"content-weaver:<slot>"} marker is filled from page data, removed
 * with the nearest enclosing @type object (itemListElement fills that come up
 * empty, comparison_table under itemListElement, faq_pairs under mainEntity),
 * or halts SCHEMA_SLOT_UNRESOLVED naming site, slug and JSON path. Removed
 * nodes' @ids are stripped from {"@id": ref} values elsewhere in the payload.
 * Untouched values keep their object identity; nothing mutates the input.
 */
function fillSchemaPayload(
	siteId: string,
	slug: string,
	payload: unknown[],
	sitemapPages: SitemapPage[],
	metaDescription: string,
	bodyMarkdown: string,
	siteUrl: string,
	siteType: SiteType,
): unknown[] {
	payload = bindSchemaSiteOrigin(siteId, slug, payload, siteUrl);
	const removedIds = new Set<string>();
	const collectIds = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const item of value) collectIds(item);
			return;
		}
		if (!isRecord(value)) return;
		if (typeof value["@id"] === "string") removedIds.add(value["@id"]);
		for (const item of Object.values(value)) collectIds(item);
	};
	const page = sitemapPages.find((entry) => entry.slug === slug);
	const childrenOfKind = (kind: string): Record<string, unknown>[] =>
		sitemapPages
			.filter(
				(entry) =>
					entry.parent_url_path === page?.url_path &&
					entry.page_kind === kind,
			)
			.map((child) => ({
				"@type": "ListItem",
				position: 0,
				name: child.display_title,
				url: siteUrl + child.url_path,
			}));
	const providerReviewUrls = new Map(
		sitemapPages
			.filter(
				(entry) =>
					entry.page_kind === "provider_review" &&
					typeof entry.provider_name === "string",
			)
			.map((entry) => [
				entry.provider_name as string,
				siteUrl + entry.url_path,
			]),
	);
	let bodyText: string | null = null;
	const bodyAsText = (): string => {
		if (bodyText === null) bodyText = bodyPlainText(bodyMarkdown);
		return bodyText;
	};
	/** Members for an itemListElement marker; [] removes the enclosing node. */
	const listMembers = (slot: string): Record<string, unknown>[] | null => {
		switch (slot) {
			case "topic_hub_articles":
				return childrenOfKind("article");
			case "topic_question_list":
			case "geo_question_list":
				return childrenOfKind("question_detail");
			case "topn_list_items": {
				if (!Array.isArray(page?.providers)) return [];
				return page.providers.map((name) => {
					const url = providerReviewUrls.get(name);
					return {
						"@type": "ListItem",
						position: 0,
						name,
						...(url === undefined ? {} : { url }),
					};
				});
			}
			default:
				return null;
		}
	};
	/** Filled value or DROP for one marker keyed by its parent property. */
	const resolveMarker = (
		slot: string,
		prop: string,
		path: string,
	): SlotResult => {
		switch (prop) {
			case "description":
				switch (slot) {
					case "page_description":
					case "about_body":
					case "contact_body":
					case "service_description":
					case "service_city_description":
					case "expert_bio":
						return metaDescription;
				}
				break;
			case "articleBody":
				if (slot === "article_body" || slot === "blog_post_body")
					return bodyAsText();
				break;
			case "text":
				if (slot === "answer_body") return bodyAsText();
				break;
			case "itemListElement": {
				if (slot === "comparison_table") return DROP;
				const members = listMembers(slot);
				if (members !== null)
					return members.length === 0
						? DROP
						: members.map((member, index) => ({
							...member,
							position: index + 1,
						}));
				break;
			}
			case "mainEntity":
				if (slot === "faq_pairs") return DROP;
				break;
		}
		halt(
			siteId,
			"SCHEMA_SLOT_UNRESOLVED",
			`${siteId} ${slug}: marker content-weaver:${slot} at ${path} has no fill rule`,
		);
	};
	const resolveValue = (value: unknown, prop: string, path: string): SlotResult => {
		if (isContentWeaverMarker(value))
			return resolveMarker(markerSlot(value), prop, path);
		if (Array.isArray(value)) {
			const items: unknown[] = [];
			let drop = false;
			for (const [itemIndex, item] of value.entries()) {
				const resolved = resolveValue(item, prop, `${path}[${itemIndex}]`);
				if (resolved === DROP) {
					drop = true;
					continue;
				}
				if (resolved !== DROPPED) items.push(resolved);
			}
			if (drop) {
				collectIds(items);
				return DROP;
			}
			return items;
		}
		if (!isRecord(value)) return value;
		const out: Record<string, unknown> = {};
		let drop = false;
		for (const [key, item] of Object.entries(value)) {
			const resolved = resolveValue(item, key, `${path}.${key}`);
			if (resolved === DROP) {
				drop = true;
				continue;
			}
			if (resolved !== DROPPED) out[key] = resolved;
		}
		if (drop) {
			collectIds(out);
			if (out["@type"] !== undefined) {
				if (typeof out["@id"] === "string")
					removedIds.add(out["@id"]);
				return DROPPED;
			}
			return DROP;
		}
		return out;
	};
	const resolved: unknown[] = [];
	for (const [nodeIndex, node] of payload.entries()) {
		const value = resolveValue(node, "", `payload[${nodeIndex}]`);
		if (value === DROP || value === DROPPED) {
			collectIds(node);
			continue;
		}
		resolved.push(value);
	}
	// Second pass: drop {"@id": <removed node @id>} reference values anywhere.
	const stripRefs = (value: unknown): unknown => {
		if (Array.isArray(value)) {
			return value
				.map(stripRefs)
				.filter(
					(item) =>
						!(
							isRecord(item) &&
							typeof item["@id"] === "string" &&
							(removedIds.has(item["@id"]) ||
								(siteType === "local_qa" &&
									isLocalQaAnswerAuthorId(item["@id"])))
						),
				);
		}
		if (!isRecord(value)) return value;
		const out: Record<string, unknown> = {};
		for (const [key, item] of Object.entries(value)) {
			if (
				isRecord(item) &&
				typeof item["@id"] === "string" &&
				(removedIds.has(item["@id"]) ||
					(siteType === "local_qa" &&
						isLocalQaAnswerAuthorId(item["@id"])))
			)
				continue;
			out[key] = stripRefs(item);
		}
		return out;
	};
	// local_qa package output carries no answer attribution: the stored schema
	// binds every Answer to the client expert and repeats the expert as the
	// answer-author node, so a package render deletes author and url from
	// every Answer record and removes every node or {"@id"} reference whose
	// @id fragment is answer-author, on the fragment alone so a render URL
	// foreign to the planned domain still matches.
	if (siteType === "local_qa") {
		const stripAttribution = (value: unknown): SlotResult => {
			if (Array.isArray(value)) {
				const items: unknown[] = [];
				for (const item of value) {
					const stripped = stripAttribution(item);
					if (stripped !== DROPPED) items.push(stripped);
				}
				return items;
			}
			if (!isRecord(value)) return value;
			if (
				typeof value["@id"] === "string" &&
				isLocalQaAnswerAuthorId(value["@id"])
			) {
				removedIds.add(value["@id"]);
				return DROPPED;
			}
			const out: Record<string, unknown> = {};
			for (const [key, item] of Object.entries(value)) {
				const stripped = stripAttribution(item);
				if (stripped !== DROPPED) out[key] = stripped;
			}
			if (schemaTypeNames(out["@type"]).includes("Answer")) {
				for (const prop of LOCAL_QA_ANSWER_STRIPPED_PROPS)
					delete out[prop];
			}
			return out;
		};
		const stripped: unknown[] = [];
		for (const node of resolved) {
			const value = stripAttribution(node);
			if (value !== DROPPED) stripped.push(value);
		}
		return stripped.map(stripRefs);
	}
	return resolved.map(stripRefs);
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
			title:
				route.url_path === "/" && inputs.homeDisplay !== null
					? inputs.homeDisplay.headline.text
					: page.fm.title,
			metaDescription: page.fm.meta_description,
			pageKind: page.fm.kind,
			depth: route.depth,
			parentUrlPath: route.parent_url_path,
			noindex: route.noindex === true,
			bodyMarkdown: page.body,
			schemaGraph: fillSchemaPayload(
				siteId,
				page.fm.slug,
				schemaEntry.payload,
				inputs.sitemapPages,
				page.fm.meta_description,
				page.body,
				inputs.siteUrl,
				inputs.siteType,
			),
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

// The dist href an asset's bytes ship under; the photo verdict key
// (satellite-review-records photoInputKey) names a photo by the same rule.
export function hashedAssetHref(baseName: string, bytes: Buffer, ext: string): string {
	return `/assets/${baseName}.${sha256Hex(bytes).slice(0, 16)}.${ext}`;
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
	const href = hashedAssetHref(baseName, bytes, ext);
	writeFileSync(path.join(destAssets, href.slice("/assets/".length)), bytes);
	return href;
}


/** WebP srcset widths emitted for every placed photo (source stays last). */
const SRCSET_WIDTHS = [640, 1024] as const;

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

export function loadPhotosFile(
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
): Array<Omit<PlacedPhoto, "href"> & { filePath: string; ext: string; slug: string }> {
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
			slug: entry.page,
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
 * Copy validated photos into the assets dir with hashed names; every placed
 * photo also emits its WebP srcset derivatives at the widths below its
 * source. Shared by the pooled dist write and the package render (plan D5:
 * hero placements become leading figures through the same hrefs).
 */
export async function copyPhotosToAssets(
	photos: Array<Omit<PlacedPhoto, "href"> & { filePath: string; ext: string; slug: string }>,
	assetsDir: string,
	siteId: string,
): Promise<PlacedPhoto[]> {
	return Promise.all(
		photos.map(async ({ filePath, ext, slug, ...photo }) => {
			const href = copyHashedAsset(
				filePath,
				assetsDir,
				slug,
				siteId,
				ext,
			);
			Bun.Image.backend = "bun";
			// Every placed photo emits WebP derivatives at the fixed widths below
			// the source; the copied source stays the largest candidate. A
			// file the dimension parser accepts but the decoder rejects keeps
			// only the copied source, matching the small-photo path.
			const srcset: { width: number; href: string }[] = [];
			for (const w of SRCSET_WIDTHS.filter((w) => w < photo.width)) {
				let bytes: Uint8Array;
				try {
					// Passing the proportional height makes the candidate exactly w
					// px wide; resize(w, 0) undersizes the width by rounding.
					bytes = new Uint8Array(
						await new Bun.Image(readFileSync(filePath))
							.resize(w, Math.max(1, Math.ceil((w / photo.width) * photo.height)), { fit: "inside", withoutEnlargement: true })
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
				const name = `${slug}-${w}w.${sha256Hex(Buffer.from(bytes)).slice(0, 16)}.webp`;
				writeFileSync(path.join(assetsDir, name), bytes);
				srcset.push({ width: w, href: `/assets/${name}` });
			}
			// A photo narrower than every candidate width (or whose decode
			// failed) keeps only the source and no srcset.
			srcset.push({ width: photo.width, href });
			return {
				...photo,
				href,
				srcset: srcset.length > 1 ? srcset : undefined,
			};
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
	if (!pkgSite) {
		halt(
			siteId,
			"SITE_PACKAGE_MISSING",
			`site ${siteId} resolved renderer ${resolvedVersion} which requires a site-design package (05-design-system/site-design)`,
		);
	}
	return renderSitePackage({
		siteId,
		siteRoot: input.siteRoot,
		siteUrl: input.siteUrl,
		seed: input.seed,
		rendererVersion: resolvedVersion,
		prepare: input.prepare,
	});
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
