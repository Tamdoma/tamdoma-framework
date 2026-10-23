/**
 * Homepage-design render path (design-render-path plan D4-D13): the binding
 * resolver every consumer shares. site-dist.ts calls it before any write
 * (validation pass) and again after photo placement (final hrefs); the
 * orchestrator and the fixture runner reuse the same facts collector so a
 * broken binding surfaces before the build writes anything.
 *
 * A design lives in 05-design-system/homepage-design/: manifest.json (the
 * wave-1 module owns its parse), home.html (the bound body fragment) and
 * home.css (verbatim design styles). Bindings are {{ kind.id }} markers with
 * optional inner whitespace; the published rule text lives in BINDING_RULE.
 */

import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { basename, join } from "node:path";
import * as parse5 from "parse5";
import {
	HOMEPAGE_DESIGN_DIR,
	HomepageDesignHalt,
	parseHomepageDesignManifest,
} from "../../_shared/libraries/homepage-design";
import { sectionRoots } from "../../_shared/libraries/chrome-copy";
import type { SiteType } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import { parseBodyBlocks } from "./render-page";
import { listPhotoTargets } from "./photo-targets";

export class DesignRenderHalt extends Error {
	readonly code: string;

	constructor(code: string, message: string) {
		super(message);
		this.name = "DesignRenderHalt";
		this.code = code;
	}
}

/**
 * The published binding rule homepage-design-route authors against. Keep the
 * text and the resolver in lockstep; both are the contract.
 */
export const BINDING_RULE = [
	'Bindings are {{ kind.id }} markers in home.html with optional inner whitespace.',
	'copy.<sectionId> or copy.opening: the element\'s sole text child; the element receives that section\'s rendered markdown as innerHTML. Every copy group must be bound exactly once.',
	'display.headline and display.line.<n> (1-based): text position; the h1 must be exactly one element whose sole text child is {{display.headline}}.',
	'nav.<id>: text position; id is a nav url_path minus the leading slash ("/" becomes "home").',
	'route.<slug>: href only; any sitemap slug resolves to its url_path. contact: href only; resolves to the contact url_path.',
	'photo.<slot>: src or href only, resolving to the placed photo href. photo.<slot>.alt: alt only (decorative photos resolve empty).',
	'A binding in the wrong position, an unknown id, an unbound copy section, or a missing h1 halts the build and writes binding-repair.json {site, binding, evidence, missing}.',
	'home.html carries no <script>, no on* attribute and no javascript: attribute value.',
].join("\n");

export interface DesignSiteFacts {
	siteId: string;
	/** Unique copy group ids from parseBodyBlocks; null is the pre-h2 opening group. */
	copySections: (string | null)[];
	/** "opening" or the section id -> concatenated rendered block html. */
	copySectionHtml: Record<string, string>;
	headline: string;
	lines: string[];
	/** false when 04-content/home-display.json is absent; display.* bindings then report missing copy. */
	hasDisplay?: boolean;
	/** id = url_path minus the leading "/" ("/" becomes "home"). */
	navEntries: { id: string; label: string; urlPath: string }[];
	/** sitemap slug -> url_path. */
	routePaths: Record<string, string>;
	contactUrlPath: string;
	photoSlots: Record<string, { href: string; alt: string; decorative: boolean }>;
}

/** The oldest renderer that can render a saved design (plan D13). */
export const DESIGN_MIN_RENDERER = "1.11.0";

const versionTuple = (version: string): number[] =>
	version.split(".").map((part) => Number.parseInt(part, 10));

/** a < b by numeric dotted-segment comparison, missing segments zero. */
export function designVersionLt(a: string, b: string): boolean {
	const left = versionTuple(a);
	const right = versionTuple(b);
	for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
		const diff = (left[index] ?? 0) - (right[index] ?? 0);
		if (diff !== 0) return diff < 0;
	}
	return false;
}

const OPENING = "opening";
const BINDING_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const WHOLE_BINDING_RE = /^\{\{\s*([^{}]+?)\s*\}\}$/;
const SCRIPT_OPEN_RE = /<script/i;
const HANDLER_ATTR_RE = /^on/i;
const JS_URL_RE = /^\s*javascript\s*:/i;
const H1_HEADLINE_RE = /^\s*\{\{\s*display\.headline\s*\}\}\s*$/;

interface DesignBinding {
	kind: string;
	id: string | null;
	alt: boolean;
	token: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function designFilePath(siteRoot: string, rel: string): string {
	return join(siteRoot, HOMEPAGE_DESIGN_DIR, rel);
}

function readDesignFile(siteRoot: string, rel: string, siteId: string): string {
	const filePath = designFilePath(siteRoot, rel);
	if (!existsSync(filePath)) {
		throw new DesignRenderHalt(
			"DESIGN_INPUT_MISSING",
			siteId + ": design file missing: " + filePath,
		);
	}
	return readFileSync(filePath, "utf8");
}

export function readDesignManifest(
	siteRoot: string,
	siteId: string,
): ReturnType<typeof parseHomepageDesignManifest> {
	const jsonText = readDesignFile(siteRoot, "manifest.json", siteId);
	try {
		return parseHomepageDesignManifest(jsonText);
	} catch (error) {
		if (error instanceof HomepageDesignHalt) {
			throw new DesignRenderHalt(error.code, siteId + ": " + error.message);
		}
		throw error;
	}
}

function writeBindingRepair(
	siteRoot: string,
	siteId: string,
	binding: string,
	evidence: string,
	missing: "copy" | "photo" | "design",
): void {
	const dir = join(siteRoot, HOMEPAGE_DESIGN_DIR);
	mkdirSync(dir, { recursive: true });
	writeFileSync(
		join(dir, "binding-repair.json"),
		JSON.stringify({ site: siteId, binding, evidence, missing }, null, 2) + "\n",
	);
}

function bindingHalt(
	siteRoot: string,
	siteId: string,
	code: string,
	binding: string,
	evidence: string,
	missing: "copy" | "photo" | "design",
): never {
	writeBindingRepair(siteRoot, siteId, binding, evidence, missing);
	throw new DesignRenderHalt(
		code,
		siteId + ": " + binding + ": " + evidence,
	);
}

function parseBinding(token: string): DesignBinding {
	const trimmed = token.trim();
	if (trimmed === "contact") return { kind: "contact", id: null, alt: false, token: trimmed };
	const dot = trimmed.indexOf(".");
	if (dot < 0) return { kind: trimmed, id: null, alt: false, token: trimmed };
	const kind = trimmed.slice(0, dot);
	const rest = trimmed.slice(dot + 1);
	const alt = rest.endsWith(".alt");
	return {
		kind,
		id: alt ? rest.slice(0, -".alt".length) : rest,
		alt,
		token: trimmed,
	};
}

function soleTextContent(el: parse5.DefaultTreeAdapterTypes.Element): string {
	return (el.childNodes ?? [])
		.filter(
			(node): node is parse5.DefaultTreeAdapterTypes.TextNode =>
				node.nodeName === "#text",
		)
		.map((node) => node.value)
		.join("");
}

function hasElementChildren(el: parse5.DefaultTreeAdapterTypes.Element): boolean {
	return (el.childNodes ?? []).some(
		(node) => node.nodeName !== "#text" && node.nodeName !== "#comment",
	);
}

function textValue(facts: DesignSiteFacts, binding: DesignBinding): string | null {
	if (binding.kind === "display") {
		if (binding.id === "headline") return facts.headline;
		const lineMatch = /^line\.(\d+)$/.exec(binding.id ?? "");
		if (lineMatch !== null) {
			const index = Number.parseInt(lineMatch[1] as string, 10);
			if (index >= 1 && index <= facts.lines.length) {
				return facts.lines[index - 1] as string;
			}
		}
		return null;
	}
	if (binding.kind === "nav") {
		return (
			facts.navEntries.find((entry) => entry.id === binding.id)?.label ?? null
		);
	}
	return null;
}

interface Resolution {
	ok: boolean;
	missing: "copy" | "photo" | "design";
	evidence: string;
	value?: string;
}

function resolveAttr(
	facts: DesignSiteFacts,
	binding: DesignBinding,
	attrName: string,
): Resolution {
	if (binding.kind === "route") {
		const urlPath = facts.routePaths[binding.id ?? ""];
		if (urlPath === undefined) {
			return { ok: false, missing: "design", evidence: "no sitemap slug " + JSON.stringify(binding.id) };
		}
		if (attrName !== "href") {
			return { ok: false, missing: "design", evidence: "route." + binding.id + " binds href only, not " + attrName };
		}
		return { ok: true, missing: "design", evidence: "", value: urlPath };
	}
	if (binding.kind === "contact") {
		if (attrName !== "href") {
			return { ok: false, missing: "design", evidence: "contact binds href only, not " + attrName };
		}
		return { ok: true, missing: "design", evidence: "", value: facts.contactUrlPath };
	}
	if (binding.kind === "photo") {
		const slot = facts.photoSlots[binding.id ?? ""];
		if (slot === undefined) {
			return {
				ok: false,
				missing: "photo",
				evidence: "no photo placed on the home page target " + JSON.stringify(binding.id),
			};
		}
		if (binding.alt) {
			if (attrName !== "alt") {
				return { ok: false, missing: "design", evidence: "photo." + binding.id + ".alt binds alt only, not " + attrName };
			}
			return { ok: true, missing: "design", evidence: "", value: slot.decorative ? "" : slot.alt };
		}
		if (attrName !== "src" && attrName !== "href") {
			return { ok: false, missing: "design", evidence: "photo." + binding.id + " binds src or href only, not " + attrName };
		}
		return { ok: true, missing: "design", evidence: "", value: slot.href };
	}
	return { ok: false, missing: "design", evidence: binding.token + " binds text position only, not attribute " + attrName };
}

/**
 * Resolve home.html against site facts: parse5 walk that substitutes every
 * binding and validates position, coverage and the h1 rule. Returns the
 * bound body fragment. Throws DesignRenderHalt; binding halts write
 * binding-repair.json first.
 */
export function resolveHomepageDesign(input: {
	siteRoot: string;
	facts: DesignSiteFacts;
}): { bodyHtml: string } {
	const { siteRoot, facts } = input;
	const siteId = facts.siteId;
	readDesignManifest(siteRoot, siteId);
	const homeHtml = readDesignFile(siteRoot, "home.html", siteId);
	if (SCRIPT_OPEN_RE.test(homeHtml)) {
		throw new DesignRenderHalt(
			"DESIGN_SCRIPT_FORBIDDEN",
			siteId + ": home.html carries a <script> element",
		);
	}
	const document = parse5.parseFragment(homeHtml);
	const hasDisplay =
		facts.hasDisplay ?? (facts.headline !== "" || facts.lines.length > 0);
	const copyKey = (id: string | null): string => (id === null ? OPENING : id);
	const requiredCopy = new Set(facts.copySections.map(copyKey));
	const boundCopy = new Map<string, number>();
	for (const id of requiredCopy) boundCopy.set(id, 0);

	const fail = (
		code: string,
		binding: string,
		evidence: string,
		missing: "copy" | "photo" | "design",
	): never => bindingHalt(siteRoot, siteId, code, binding, evidence, missing);

	const elChildren = (el: parse5.DefaultTreeAdapterTypes.Element | parse5.DefaultTreeAdapterTypes.DocumentFragment) =>
		(el as { childNodes?: parse5.DefaultTreeAdapterTypes.ChildNode[] }).childNodes ?? [];

	function checkAttrs(el: parse5.DefaultTreeAdapterTypes.Element): void {
		for (const attr of el.attrs) {
			if (HANDLER_ATTR_RE.test(attr.name)) {
				throw new DesignRenderHalt(
					"DESIGN_SCRIPT_FORBIDDEN",
					siteId + ": home.html attribute " + attr.name + " is an inline handler",
				);
			}
			if (JS_URL_RE.test(attr.value)) {
				throw new DesignRenderHalt(
					"DESIGN_SCRIPT_FORBIDDEN",
					siteId + ": home.html attribute " + attr.name + " carries a javascript: url",
				);
			}
			BINDING_RE.lastIndex = 0;
			const whole = WHOLE_BINDING_RE.exec(attr.value);
			if (whole !== null) {
				const binding = parseBinding(whole[1] as string);
				const resolved = resolveAttr(facts, binding, attr.name);
				if (!resolved.ok) {
					const wrongPosition =
						resolved.evidence.includes(" binds ") ||
						resolved.evidence.includes("position");
					fail(
						wrongPosition ? "DESIGN_BINDING_INVALID" : "DESIGN_BINDING_UNRESOLVED",
						binding.token,
						resolved.evidence,
						resolved.missing,
					);
				}
				attr.value = resolved.value as string;
				continue;
			}
			const partial = BINDING_RE.exec(attr.value);
			BINDING_RE.lastIndex = 0;
			if (partial !== null) {
				fail(
					"DESIGN_BINDING_INVALID",
					partial[0],
					"attribute " + attr.name + " carries a binding inside a larger value",
					"design",
				);
			}
		}
	}

	function resolveTextToken(binding: DesignBinding): string {
		const value = textValue(facts, binding);
		if (value === null) {
			const detail =
				binding.kind === "display" && !hasDisplay
					? "04-content/home-display.json is missing"
					: binding.kind === "display"
						? "display binding " + binding.token + " has no line for this site"
						: "no nav entry " + JSON.stringify(binding.id);
			return fail(
				"DESIGN_BINDING_UNRESOLVED",
				binding.token,
				detail,
				binding.kind === "display" ? "copy" : "design",
			);
		}
		return value;
	}

	function graftCopy(el: parse5.DefaultTreeAdapterTypes.Element, id: string): void {
		const html = facts.copySectionHtml[id];
		if (html === undefined) {
			fail(
				"DESIGN_BINDING_UNRESOLVED",
				"copy." + id,
				"no copy group " + JSON.stringify(id) + " in the home body",
				"design",
			);
		}
		const count = boundCopy.get(id) ?? 0;
		if (count > 0 || !requiredCopy.has(id)) {
			fail(
				"DESIGN_BINDING_UNRESOLVED",
				"copy." + id,
				requiredCopy.has(id)
					? "copy." + id + " is bound more than once"
					: "no copy group " + JSON.stringify(id) + " in the home body",
				"design",
			);
		}
		boundCopy.set(id, 1);
		el.childNodes = parse5.parseFragment(html).childNodes;
	}

	function visit(el: parse5.DefaultTreeAdapterTypes.Element): void {
		checkAttrs(el);
		const children = elChildren(el);
		const soleText = soleTextContent(el).trim();
		const soleBinding = WHOLE_BINDING_RE.exec(soleText);
		if (
			soleBinding !== null &&
			children.every(
				(node) => node.nodeName === "#text" || node.nodeName === "#comment",
			)
		) {
			const binding = parseBinding(soleBinding[1] as string);
			if (binding.kind === "copy") {
				graftCopy(el, copyKey(binding.id));
				return;
			}
		}
		const nextChildren: parse5.DefaultTreeAdapterTypes.ChildNode[] = [];
		for (const node of children) {
			if (node.nodeName === "#text") {
				const text = (node as parse5.DefaultTreeAdapterTypes.TextNode).value;
				const textNode = (value: string): parse5.DefaultTreeAdapterTypes.TextNode =>
					({
						nodeName: "#text",
						value,
						parentNode: el,
					}) as parse5.DefaultTreeAdapterTypes.TextNode;
				let cursor = 0;
				BINDING_RE.lastIndex = 0;
				let match = BINDING_RE.exec(text);
				while (match !== null) {
					const binding = parseBinding(match[1] as string);
					const prefix = text.slice(cursor, match.index);
					if (prefix.length > 0) nextChildren.push(textNode(prefix));
					if (binding.kind === "display" || binding.kind === "nav") {
						nextChildren.push(textNode(resolveTextToken(binding)));
					} else if (binding.kind === "copy") {
						fail(
							"DESIGN_BINDING_INVALID",
							binding.token,
							"copy bindings must be an element's sole text child",
							"design",
						);
					} else {
						fail(
							"DESIGN_BINDING_INVALID",
							binding.token,
							binding.token + " binds attribute position only, not text",
							"design",
						);
					}
					cursor = match.index + match[0].length;
					match = BINDING_RE.exec(text);
				}
				const suffix = text.slice(cursor);
				if (suffix.length > 0 || nextChildren.length === 0) {
					nextChildren.push(textNode(suffix));
				}
				continue;
			}
			if (node.nodeName !== "#comment") {
				visit(node as parse5.DefaultTreeAdapterTypes.Element);
			}
			nextChildren.push(node);
		}
		el.childNodes = nextChildren;
	}

	// h1 rule first: exactly one h1, its sole text child {{display.headline}}.
	const h1s: parse5.DefaultTreeAdapterTypes.Element[] = [];
	const collectH1 = (el: parse5.DefaultTreeAdapterTypes.Element): void => {
		if (el.tagName === "h1") h1s.push(el);
		for (const node of elChildren(el)) {
			if (node.nodeName !== "#text" && node.nodeName !== "#comment") {
				collectH1(node as parse5.DefaultTreeAdapterTypes.Element);
			}
		}
	};
	for (const node of elChildren(document)) {
		if (node.nodeName !== "#text" && node.nodeName !== "#comment") {
			collectH1(node as parse5.DefaultTreeAdapterTypes.Element);
		}
	}
	const h1ShapeOk =
		h1s.length === 1 &&
		H1_HEADLINE_RE.test(soleTextContent(h1s[0] as parse5.DefaultTreeAdapterTypes.Element)) &&
		(h1s[0] as parse5.DefaultTreeAdapterTypes.Element).childNodes.every(
			(node) => node.nodeName === "#text",
		);
	if (!h1ShapeOk) {
		fail(
			"DESIGN_BINDING_UNRESOLVED",
			"display.headline",
			h1s.length === 0
				? "home.html has no <h1>"
				: h1s.length > 1
					? "home.html has " + String(h1s.length) + " <h1> elements"
					: "the <h1> must have {{display.headline}} as its sole text child",
			hasDisplay ? "design" : "copy",
		);
	}
	if (!hasDisplay) {
		fail(
			"DESIGN_BINDING_UNRESOLVED",
			"display.headline",
			"04-content/home-display.json is missing",
			"copy",
		);
	}

	for (const node of elChildren(document)) {
		if (node.nodeName !== "#text" && node.nodeName !== "#comment") {
			visit(node as parse5.DefaultTreeAdapterTypes.Element);
		}
	}
	for (const id of requiredCopy) {
		if ((boundCopy.get(id) ?? 0) === 0) {
			fail(
				"DESIGN_BINDING_UNBOUND",
				"copy." + id,
				"copy group " + JSON.stringify(id) + " is not bound in home.html",
				"design",
			);
		}
	}
	rmSync(designFilePath(siteRoot, "binding-repair.json"), { force: true });
	return { bodyHtml: parse5.serialize(document) };
}

// ---------- fact collection (shared by the pipeline and the orchestrator) ---

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const SLUG_RE = /^slug:\s*"?([^"\n]+?)"?\s*$/m;

interface DesignSitemapPage {
	url_path: string;
	slug: string;
	page_kind: string;
	parent_url_path: string | null;
	display_title: string;
	depth: number;
	noindex?: boolean;
}

function loadJson(filePath: string): unknown {
	return JSON.parse(readFileSync(filePath, "utf8"));
}

function homePageBody(siteRoot: string, slug: string): string {
	const pagesDir = join(siteRoot, "04-content", "pages");
	for (const file of readdirSync(pagesDir).filter((name) => name.endsWith(".md")).sort()) {
		const match = readFileSync(join(pagesDir, file), "utf8").match(FM_RE);
		if (match === null) continue;
		if ((match[1].match(SLUG_RE)?.[1]) === slug) return match[2] as string;
	}
	throw new DesignRenderHalt(
		"CONTENT_FRONTMATTER",
		"no home page markdown for slug " + JSON.stringify(slug) + " under " + pagesDir,
	);
}

interface DisplaySidecar {
	headline: string;
	lines: string[];
}

function loadDisplaySidecar(siteRoot: string, siteId: string): DisplaySidecar | null {
	const filePath = join(siteRoot, "04-content", "home-display.json");
	if (!existsSync(filePath)) return null;
	let parsed: unknown;
	try {
		parsed = loadJson(filePath);
	} catch (error) {
		throw new DesignRenderHalt(
			"DESIGN_DISPLAY_INVALID",
			siteId + ": unparseable home-display.json: " + (error as Error).message,
		);
	}
	const value = parsed as Record<string, unknown>;
	const textOf = (field: unknown, name: string): string => {
		if (!isRecord(field) || typeof field.text !== "string") {
			throw new DesignRenderHalt(
				"DESIGN_DISPLAY_INVALID",
				siteId + ": home-display.json " + name + ".text must be a string",
			);
		}
		return field.text;
	};
	const lines = Array.isArray(value.lines) ? value.lines : [];
	return {
		headline: textOf(value.headline, "headline"),
		lines: lines.map((line, index) => textOf(line, "lines[" + String(index) + "]")),
	};
}

/**
 * Read-only collection of the site facts a design binds against: copy groups
 * from the home markdown, nav entries (depth-0 pages plus section roots),
 * route and contact paths, the display sidecar and placed home photo slots.
 * Every file read is a pure input; no write happens here.
 */
export function loadDesignFacts(siteRoot: string, siteId: string): DesignSiteFacts {
	const sitemap = loadJson(join(siteRoot, "03-ia", "sitemap.json")) as {
		site_type: string;
		pages: DesignSitemapPage[];
	};
	const pages = sitemap.pages;
	const home = pages.find((page) => page.url_path === "/");
	if (home === undefined) {
		throw new DesignRenderHalt(
			"INPUT_MISSING",
			siteId + ": sitemap.json has no home page",
		);
	}
	const chrome = loadJson(join(siteRoot, "04-content", "chrome.json")) as {
		nav_labels?: Record<string, string>;
	};
	const contact = pages.find((page) => page.page_kind === "contact");
	if (contact === undefined) {
		throw new DesignRenderHalt(
			"CONTACT_PAGE_MISSING",
			siteId + ": sitemap.json has no contact page",
		);
	}
	const body = homePageBody(siteRoot, home.slug);
	const blocks = parseBodyBlocks(body);
	const copySections = [...new Set(blocks.map((block) => block.sectionId))];
	const copySectionHtml: Record<string, string> = {};
	for (const block of blocks) {
		const key = block.sectionId === null ? OPENING : block.sectionId;
		copySectionHtml[key] = (copySectionHtml[key] ?? "") + block.html;
	}
	const navEntries: { id: string; label: string; urlPath: string }[] = [];
	const seenNav = new Set<string>();
	const pushNav = (urlPath: string, label: string): void => {
		const id = urlPath.replace(/^\//, "") || "home";
		if (seenNav.has(id)) return;
		seenNav.add(id);
		navEntries.push({ id, label, urlPath });
	};
	for (const page of pages.filter((entry) => entry.depth === 0)) {
		pushNav(page.url_path, page.display_title);
	}
	for (const root of sectionRoots(pages, sitemap.site_type as SiteType)) {
		pushNav(root.route, chrome.nav_labels?.[root.route] ?? root.route);
	}
	const routePaths = Object.fromEntries(
		pages.map((page) => [page.slug, page.url_path]),
	);
	const display = loadDisplaySidecar(siteRoot, siteId);

	const photoSlots: DesignSiteFacts["photoSlots"] = {};
	const photosPath = join(siteRoot, "06-images", "photos.json");
	if (existsSync(photosPath)) {
		// Loose read: photos.json's strict schema check is loadPhotosFile's; the
		// pipeline runs it right after token stamping, so malformed entries still
		// halt before dist writes. Entries that never parse as placements simply
		// expose no slots here.
		const entries = (() => {
			try {
				const parsed = loadJson(photosPath) as { entries?: unknown };
				return Array.isArray(parsed.entries) ? parsed.entries : [];
			} catch {
				return [];
			}
		})();
		const catalog = listPhotoTargets(siteRoot, home.slug);
		const legalTargets = new Set<string>([
			"hero",
			...catalog.sections.map((section) => section.id),
			...catalog.blocks.map((block) => block.index + ":before"),
			...catalog.blocks.map((block) => block.index + ":after"),
		]);
		for (const entry of entries) {
			if (!isRecord(entry)) continue;
			const target = entry.target;
			if (entry.page !== home.slug || typeof target !== "string") continue;
			if (!legalTargets.has(target) || photoSlots[target] !== undefined) continue;
			photoSlots[target] = {
				href: "/assets/" + String(entry.file),
				alt: typeof entry.alt === "string" ? entry.alt : "",
				decorative: entry.decorative === true,
			};
		}
	}
	return {
		siteId,
		copySections,
		copySectionHtml,
		headline: display?.headline ?? "",
		lines: display?.lines ?? [],
		hasDisplay: display !== null,
		navEntries,
		routePaths,
		contactUrlPath: contact.url_path,
		photoSlots,
	};
}

// ---------- font + stylesheet assembly (site-dist only) --------------------

const SLUG_SAFE_RE = /[^a-z0-9]+/g;

export function designFontSlug(family: string): string {
	return family.toLowerCase().replace(SLUG_SAFE_RE, "-").replace(/^-+|-+$/g, "");
}

export interface DesignFontPlan {
	family: string;
	role: "heading" | "body";
	fallback: string;
	slug: string;
	files: { src: string; name: string }[];
	licence: { src: string; name: string };
}

/**
 * Verify every font file and licence the manifest names against the design
 * dir (pure reads; drift halts DESIGN_FONT_MISSING before any write). Returns
 * the copy plan for the dist asset step.
 */
export function verifyDesignFonts(
	siteRoot: string,
	siteId: string,
	manifest: ReturnType<typeof readDesignManifest>,
): DesignFontPlan[] {
	const plan: DesignFontPlan[] = [];
	for (const font of manifest.fonts) {
		const slug = designFontSlug(font.family);
		const files = font.files.map((file) => {
			const src = designFilePath(siteRoot, file.path);
			if (!existsSync(src)) {
				throw new DesignRenderHalt(
					"DESIGN_FONT_MISSING",
					siteId + ": design font file missing: " + file.path,
				);
			}
			const digest = createHash("sha256").update(readFileSync(src)).digest("hex");
			if (digest !== file.sha256) {
				throw new DesignRenderHalt(
					"DESIGN_FONT_MISSING",
					siteId + ": design font file drifted from the manifest: " + file.path,
				);
			}
			return { src, name: basename(file.path) };
		});
		const licenceSrc = designFilePath(siteRoot, font.licence_path);
		if (!existsSync(licenceSrc)) {
			throw new DesignRenderHalt(
				"DESIGN_FONT_MISSING",
				siteId + ": design font licence missing: " + font.licence_path,
			);
		}
		plan.push({
			family: font.family,
			role: font.role,
			fallback: font.fallback,
			slug,
			files,
			licence: { src: licenceSrc, name: basename(font.licence_path) },
		});
	}
	return plan;
}

/**
 * Build the design stylesheet: one @font-face per manifest file, a :root
 * block declaring --design-font-<role> only for roles the manifest carries,
 * then verbatim home.css.
 */
export function designStylesheet(
	siteRoot: string,
	siteId: string,
	fontPlan: DesignFontPlan[],
): string {
	const lines: string[] = [];
	for (const font of fontPlan) {
		for (const file of font.files) {
			lines.push(
				"@font-face { font-family: '" + font.family + "'; font-display: swap; src: url(\"/assets/fonts/" + font.slug + "/" + file.name + "\") format(\"woff2\"); }",
			);
		}
	}
	const vars = fontPlan.map(
		(font) =>
			"  --design-font-" + font.role + ": '" + font.family + "', " + font.fallback + ";",
	);
	if (vars.length > 0) {
		lines.push(":root {", ...vars, "}");
	}
	lines.push(readDesignFile(siteRoot, "home.css", siteId).trimEnd());
	return lines.join("\n") + "\n";
}
