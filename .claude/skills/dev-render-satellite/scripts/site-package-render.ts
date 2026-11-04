/**
 * Site-design package render path (renderer-package-cutover D3-D6). One
 * module owns the whole package pipeline so the pooled render beside it
 * stays untouched: validate the package, stamp tokens.yaml from it, collect
 * the shared content inputs, expand chrome + per-kind templates around the
 * renderer-owned head, copy package assets (logo, fonts), and emit dist.
 *
 * This file bundles into renderers/1.12.x/render.js: builtins and in-repo
 * imports only, never sharp (the favicon commit is host-side in
 * favicon-assign.ts).
 */

import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import { findBodyH1s } from "../../../shared/satellite-markdown/body-h1";
import {
	checkPackageRender,
	parseSitePackage,
	SITE_PACKAGE_DIR,
	sitePackageToTokensYaml,
	SitePackageViolation,
	validateSitePackage,
	type SitePackage,
} from "../../_shared/libraries/site-design";
import {
	CONTACT_FIELD_PROFILES,
	pageRoute,
	type SiteType,
} from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import type {
	NavEntry,
	PlacedPhoto,
	RenderedPage,
} from "../templates/context";
import { esc, escAttr } from "../templates/context";
import {
	type StylesheetFontFace,
	tokensToStylesheet,
} from "../templates/styles";
import { validateStaticSemanticCarrier } from "../../test-audit-satellite-network/scripts/contrast-core";
import { HomeDisplayHalt } from "../../write-satellite-content/scripts/home-display-contract";
import {
	evaluateClientLinkPlan,
	evaluateSiteReachability,
	type ClientLinkViolation,
} from "../../test-audit-satellite-network/scripts/link-payload-core";
import { parseTokensYaml } from "./tokens-css";
import {
	assertNoRawHtml,
	bodyWithPhotos,
	canonicalUrl,
	jsonLdBlock,
	type PageSource,
	photoImg,
} from "./render-page";
import {
	canonicalLoc,
	collectSources,
	copyHashedAsset,
	copyPhotosToAssets,
	distRoutePath,
	escapeXml,
	loadPhotos,
	loadSiteInputs,
	SiteRenderHalt,
	type SiteInputs,
	type SitemapPage,
} from "./site-dist";

const PACKAGE_ASSETS = "assets";

function pkgHalt(siteId: string, code: string, message: string): never {
	throw new SiteRenderHalt(code, siteId, message);
}

const violationsToDetail = (violations: SitePackageViolation[]): string =>
	violations.map((violation) => violation.rule + ": " + violation.detail).join("; ");

// ---------- Chrome parse ----------

const TAG_ATTR_RE = (tag: string): RegExp =>
	new RegExp("<" + tag + "([^>]*)>([\\s\\S]*)<\\/" + tag + ">", "i");

/** The chrome file's own <html>/<body> attributes and <body> innerHTML, verbatim. */
function chromeParts(chrome: string, siteId: string): {
	htmlAttrs: string;
	bodyAttrs: string;
	inner: string;
} {
	const body = chrome.match(TAG_ATTR_RE("body"));
	if (body === null) {
		pkgHalt(siteId, "SITE_PACKAGE_RENDER", "chrome.html has no <body> element");
	}
	const html = chrome.match(/<html([^>]*)>/i);
	return {
		htmlAttrs: html === null ? "" : (html[1] as string),
		bodyAttrs: body === null ? "" : (body[1] as string),
		inner: body === null ? "" : (body[2] as string),
	};
}

// ---------- Bindings ----------

export interface PackageBindingContext {
	siteId: string;
	body: string; // html for {{{body}}}: markdown expansion in a template, page body in chrome
	items: string; // html for {{{items}}}
	nav: string; // html for {{{nav}}}
	navLinks: string; // html for {{{nav_links}}}
	logo: string; // html for {{{logo}}}
	clientLink: string; // html for {{{client_link}}}
	displayLines: string; // html for {{{display.lines}}}: home-only, empty elsewhere
	siteName: string;
	pageTitle: string;
	/** Template-side {{page.title}} prints the sole h1 (rule SITE_PACKAGE_H1); chrome-side stays text. */
	titleAsH1?: boolean;
}

const TEXT_BINDING_RE = /\{\{\s*(site\.name|page\.title)\s*\}\}/g;
const HTML_BINDING_RE = /\{\{\{\s*(body|items|nav|nav_links|logo|client_link|display\.lines)\s*\}\}\}/g;
const ANY_BINDING_RE = /\{\{+[^\{\}]*\}+/g;

/** Expand the binding grammar in one template/chrome fragment. */
export function expandPackageBindings(template: string, ctx: PackageBindingContext): string {
	const html = { body: ctx.body, items: ctx.items, nav: ctx.nav, nav_links: ctx.navLinks, logo: ctx.logo, client_link: ctx.clientLink, "display.lines": ctx.displayLines };
	const text = { "site.name": ctx.siteName, "page.title": ctx.pageTitle };
	const expanded = template
		.replace(HTML_BINDING_RE, (match, name: string) => html[name as keyof typeof html])
		.replace(TEXT_BINDING_RE, (match, name: string) =>
			name === "page.title" && ctx.titleAsH1 === true
				? "<h1>" + esc(text[name as keyof typeof text]) + "</h1>"
				: esc(text[name as keyof typeof text]),
		);
	for (const match of expanded.matchAll(ANY_BINDING_RE)) {
		pkgHalt(ctx.siteId, "SITE_PACKAGE_RENDER", "unexpanded binding " + match[0]);
	}
	return expanded;
}

// ---------- Menu (plan D6) ----------

/** The one <li><a> string a nav entry emits in any list. */
function navLinkHtml(entry: NavEntry): string {
	return (
		'<li><a class="text-role-link" href="' +
		escAttr(entry.urlPath) +
		'">' +
		esc(entry.title) +
		"</a></li>"
	);
}

/** {{{nav}}}: the tree as plain nested lists, never a nested disclosure. */
function packageMenuItemsHtml(nav: NavEntry[]): string {
	return nav
		.map((entry) => {
			const link = navLinkHtml(entry);
			if (entry.children.length === 0) return link;
			const items = entry.children.map((child) => navLinkHtml(child)).join("");
			return link.slice(0, -"</li>".length) + "<ul>" + items + "</ul></li>";
		})
		.join("");
}

/** {{{nav_links}}}: one details.site-nav-group per entry with children, else a plain link. */
function packageNavLinksItemsHtml(nav: NavEntry[]): string {
	return nav
		.map((entry) => {
			if (entry.children.length === 0) return navLinkHtml(entry);
			const items = [entry, ...entry.children]
				.map(
					(child) =>
						'<li><a class="text-role-link" href="' +
						escAttr(child.urlPath) +
						'">' +
						esc(child.title) +
						"</a></li>",
				)
				.join("");
			return (
				'<li><details class="site-nav-group"><summary>' +
				esc(entry.title) +
				"</summary><ul>" +
				items +
				"</ul></details></li>"
			);
		})
		.join("");
}

/**
 * The optional chrome-only desktop nav: the grouped selection as disclosure
 * groups plus, iff at least one group exists, the self-locating script that
 * keeps groups exclusive and closes them on Escape or focus leaving the nav.
 */
export function packageNavLinksHtml(nav: NavEntry[]): string {
	const items = packageNavLinksItemsHtml(nav);
	const script = nav.some((entry) => entry.children.length > 0)
		? "<script>(function () {" +
			"var nav = document.currentScript.parentElement;" +
			"if (!nav) return;" +
			'nav.addEventListener("toggle", function (event) {' +
			"var group = event.target;" +
			'if (!group.open) return;' +
			'var others = nav.querySelectorAll("details.site-nav-group[open]");' +
			"for (var index = 0; index < others.length; index += 1) {" +
			"var other = others[index];" +
			"if (other !== group) other.open = false;" +
			"}" +
			"}, true);" +
			'document.addEventListener("keydown", function (event) {' +
			'if (event.key !== "Escape") return;' +
			'var open = nav.querySelectorAll("details.site-nav-group[open]");' +
			"if (open.length === 0) return;" +
			"var closedBy = null;" +
			"for (var index = 0; index < open.length; index += 1) {" +
			"var group = open[index];" +
			"group.open = false;" +
			"if (closedBy === null || group.contains(event.target)) closedBy = group;" +
			"}" +
			'var button = closedBy.querySelector("summary");' +
			"if (button) button.focus();" +
			"});" +
			'nav.addEventListener("focusout", function (event) {' +
			"var next = event.relatedTarget;" +
			"if (next !== null && nav.contains(next)) return;" +
			'var open = nav.querySelectorAll("details.site-nav-group[open]");' +
			"for (var index = 0; index < open.length; index += 1) open[index].open = false;" +
			"});" +
			"})();</script>"
		: "";
	return '<nav class="site-nav"><ul>' + items + "</ul>" + script + "</nav>";
}

/**
 * The one labelled site menu under model chrome: native <details> so opening
 * needs no JS, plus the sanctioned self-locating script — Escape closes and
 * refocuses the summary, focus leaving closes without moving focus. Layout
 * is model-owned; the renderer keeps only this markup and behaviour.
 */
export function packageMenuHtml(nav: NavEntry[], menuLabel: string): string {
	const items = packageMenuItemsHtml(nav);
	return (
		'<details class="site-menu"><summary><span class="menu-icon"></span><span class="menu-label">' +
		esc(menuLabel) +
		"</span></summary>" +
		"<ul>" +
		items +
		"</ul></details><script>(function () {" +
		"var menu = document.currentScript.previousElementSibling;" +
		"if (!menu) return;" +
		'document.addEventListener("keydown", function (event) {' +
		'if (event.key !== "Escape" || !menu.open) return;' +
		"menu.open = false;" +
		'var button = menu.querySelector("summary");' +
		"if (button) button.focus();" +
		"});" +
		'menu.addEventListener("focusout", function (event) {' +
		"if (!menu.open) return;" +
		"var next = event.relatedTarget;" +
		"if (next === null || !menu.contains(next)) menu.open = false;" +
		"});" +
		"})();</script>"
	);
}

// ---------- Small emitters ----------

function packageBreadcrumbs(
	urlPath: string,
	depth: number,
	titleByPath: Map<string, string>,
): string {
	if (depth === 0) return "";
	const crumbs: { href: string; label: string }[] = [{ href: "/", label: "Home" }];
	const segments = urlPath.split("/").filter((segment) => segment.length > 0);
	for (let index = 1; index <= segments.length; index += 1) {
		const route = "/" + segments.slice(0, index).join("/");
		const isLast = index === segments.length;
		const label = titleByPath.get(route) ?? (segments[index - 1] as string);
		crumbs.push({ href: isLast ? "" : route, label });
	}
	const items = crumbs
		.map((crumb) =>
			crumb.href === ""
				? '<li class="text-role-muted">' + esc(crumb.label) + "</li>"
				: '<li><a class="text-role-link" href="' + escAttr(crumb.href) + '">' + esc(crumb.label) + "</a></li>",
		)
		.join("");
	return '<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>' + items + "</ol></nav>";
}

/** <ul> of the sitemap's children of urlPath: title + link only (sitemap carries no more). */
function packageItemsHtml(loaded: Pick<SiteInputs, "sitemapPages">, urlPath: string): string {
	const items = loaded.sitemapPages
		.filter((page) => page.parent_url_path === urlPath)
		.map(
			(page) =>
				'<li><a class="text-role-link" href="' +
				escAttr(page.url_path) +
				'">' +
				esc(page.display_title) +
				"</a></li>",
		)
		.join("");
	return "<ul>" + items + "</ul>";
}

function packageClientLinkHtml(loaded: SiteInputs): string {
	const link = loaded.linkPlanClientLink;
	if (link === null) return "";
	return (
		'<a class="text-role-link" href="' +
		escAttr(link.url) +
		'">' +
		esc(link.text.length > 0 ? link.text : link.url) +
		"</a>"
	);
}

// ---------- Logo ----------

/** Width/height from the package logo's viewBox; non-numeric is a render halt. */
function logoDimensions(logoSvg: string, siteId: string): { width: string; height: string } {
	const viewBox = logoSvg.match(/viewBox\s*=\s*"([^"]*)"/i)?.[1] ?? logoSvg.match(/viewBox\s*=\s*'([^']*)'/i)?.[1];
	const parts = (viewBox ?? "").trim().split(/\s+/);
	if (parts.length !== 4) {
		pkgHalt(siteId, "SITE_PACKAGE_RENDER", "logo.svg viewBox must be 'min-x min-y width height', got " + JSON.stringify(viewBox));
	}
	const [width, height] = parts.slice(2) as [string, string];
	if (!/^\d+(\.\d+)?$/.test(width) || !/^\d+(\.\d+)?$/.test(height)) {
		pkgHalt(siteId, "SITE_PACKAGE_RENDER", "logo.svg viewBox width/height must be unitless numbers, got " + JSON.stringify(viewBox));
	}
	return { width, height };
}

// ---------- Page emission ----------

interface PackagePageAssets {
	stylesheetHref: string;
	faviconHref: string;
	logoHref: string;
	fontHrefPrefix: string;
	fontPreloads: string[];
}

function packageHead(
	ctx: {
		siteId: string;
		siteUrl: string;
		businessName: string;
	},
	source: PageSource,
	assets: PackagePageAssets,
	pagePhotos: PlacedPhoto[],
): string {
	const isNotFound = source.pageKind === "not_found";
	const hero = pagePhotos.find(
		(photo) => photo.placement === "hero-image" || photo.placement === "hero-background",
	);
	return (
		'<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
		(source.title === ctx.businessName
			? "<title>" + esc(source.title) + "</title>"
			: "<title>" + esc(source.title) + " | " + esc(ctx.businessName) + "</title>") +
		'<meta name="description" content="' + escAttr(source.metaDescription) + '">' +
		(source.noindex || isNotFound ? '<meta name="robots" content="noindex">' : "") +
		'<link rel="stylesheet" href="' + escAttr(assets.stylesheetHref) + '">' +
		assets.fontPreloads
			.map(
				(href) =>
					'<link rel="preload" as="font" type="font/woff2" crossorigin href="' + escAttr(href) + '">',
			)
			.join("") +
		'<link rel="icon" type="image/png" sizes="96x96" href="' + escAttr(assets.faviconHref) + '">' +
		(isNotFound
			? ""
			: '<link rel="canonical" href="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">') +
		'<meta property="og:title" content="' + escAttr(source.title) + '">' +
		'<meta property="og:description" content="' + escAttr(source.metaDescription) + '">' +
		'<meta property="og:url" content="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">' +
		'<meta property="og:type" content="website">' +
		'<meta property="og:site_name" content="' + escAttr(ctx.businessName) + '">' +
		(hero === undefined
			? ""
			: '<meta property="og:image" content="' + escAttr(ctx.siteUrl + hero.href) + '">' +
				'<meta property="og:image:width" content="' + String(hero.width) + '">' +
				'<meta property="og:image:height" content="' + String(hero.height) + '">' +
				(hero.decorative
					? ""
					: '<meta property="og:image:alt" content="' + escAttr(hero.alt) + '">')) +
		jsonLdBlock(source.schemaGraph)
	);
}

interface PackageRenderContext {
	siteId: string;
	siteUrl: string;
	businessName: string;
	packageDir: string;
	pkg: SitePackage;
	loaded: Pick<SiteInputs, "sitemapPages" | "homeDisplay">;
	photos: PlacedPhoto[];
	titleByPath: Map<string, string>;
	chrome: { htmlAttrs: string; bodyAttrs: string; inner: string };
	menuHtml: string;
	navLinksHtml: string;
	itemsHtmlByPath: Map<string, string>;
	clientLinkHtml: string;
	logoHtml: string;
}

/** Inject id="main" onto the template expansion's first <main> when absent. */
function injectMainId(html: string, rel: string, siteId: string): string {
	const match = html.match(/<main([^>]*)>/i);
	if (match === null) {
		pkgHalt(siteId, "SITE_PACKAGE_RENDER", rel + " produced no <main> element");
	}
	if (/\bid\s*=/.test(match[1] as string)) return html;
	return html.slice(0, match.index) + '<main id="main"' + (match[1] as string) + ">" + html.slice((match.index ?? 0) + match[0].length);
}

/** Hero placements render as leading figures: the pooled hero slot is gone. */
function heroFigures(photos: PlacedPhoto[]): string {
	return photos
		.filter((photo) => photo.placement === "hero-image" || photo.placement === "hero-background")
		.map((photo) => '<figure class="photo-hero">' + photoImg(photo, "") + "</figure>")
		.join("");
}

function renderPackagePage(
	ctx: PackageRenderContext,
	source: PageSource,
	assets: PackagePageAssets,
): RenderedPage {
	const kind = source.pageKind === "not_found" ? "error_page" : source.pageKind;
	const homeKind = ctx.loaded.sitemapPages.find((page) => page.url_path === "/")?.page_kind;
	const rel =
		ctx.pkg.templates[kind] ??
		ctx.pkg.templates.error_page ??
		(homeKind === undefined ? undefined : ctx.pkg.templates[homeKind]) ??
		Object.values(ctx.pkg.templates)[0];
	if (rel === undefined) {
		pkgHalt(ctx.siteId, "SITE_PACKAGE_RENDER", "no template for kind " + kind + " and no fallback declared");
	}
	const templatePath = path.join(ctx.packageDir, rel);
	if (!existsSync(templatePath)) {
		pkgHalt(ctx.siteId, "SITE_PACKAGE_RENDER", "template " + rel + " declared but missing on disk");
	}
	const template = readFileSync(templatePath, "utf8");
	const photos = ctx.photos.filter((photo) => photo.page === source.urlPath);
	const innerBody = heroFigures(photos) + bodyWithPhotos(source.bodyMarkdown, photos, source.urlPath);
	// {{{display.lines}}}: home-only collection; the 404 fallback and every
	// other kind render it empty so a fallback never leaks home copy.
	const displayLines =
		source.pageKind === "home" && ctx.loaded.homeDisplay !== null
			? ctx.loaded.homeDisplay.lines
					.map((line) => '<p class="display-line">' + esc(line.text) + "</p>")
					.join("")
			: "";
	const templateExpanded = injectMainId(
		expandPackageBindings(template, {
			siteId: ctx.siteId,
			body: innerBody,
			items: ctx.itemsHtmlByPath.get(source.urlPath) ?? "<ul></ul>",
			nav: ctx.menuHtml,
			navLinks: ctx.navLinksHtml,
			logo: ctx.logoHtml,
			clientLink: ctx.clientLinkHtml,
			displayLines,
			siteName: ctx.businessName,
			pageTitle: source.title,
			titleAsH1: true,
		}),
		rel,
		ctx.siteId,
	);
	const chromeExpanded = expandPackageBindings(ctx.chrome.inner, {
		siteId: ctx.siteId,
		body: packageBreadcrumbs(source.urlPath, source.depth, ctx.titleByPath) + templateExpanded,
		items: ctx.itemsHtmlByPath.get(source.urlPath) ?? "<ul></ul>",
		nav: ctx.menuHtml,
		navLinks: ctx.navLinksHtml,
		logo: ctx.logoHtml,
		clientLink: ctx.clientLinkHtml,
		displayLines: "",
		siteName: ctx.businessName,
		pageTitle: source.title,
	});
	const html =
		"<!doctype html><html" +
		ctx.chrome.htmlAttrs +
		"><head>" +
		packageHead(ctx, source, assets, photos) +
		"</head><body" +
		ctx.chrome.bodyAttrs +
		'>' +
		'<a class="skip-link text-role-link" href="#main">Skip to content</a>' +
		chromeExpanded +
		"</body></html>";
	return {
		urlPath: source.urlPath,
		title: source.title,
		metaDescription: source.metaDescription,
		pageKind: source.pageKind,
		html,
	};
}

// ---------- Shared chrome-copy 404 (plan D4) ----------

/**
 * Entities decode after Markdown structure is parsed, so punctuation and
 * whitespace remain text even at block boundaries or inside a link label.
 */
function mdLiteral(text: string): string {
	return text.replace(/[!-/:-@[-`{-~\s]/g, (character: string): string => "&#" + character.charCodeAt(0) + ";");
}

/**
 * The one PageSource for /404 built from chrome.json not_found, shared by the
 * dist write and the save-check render pass so the two cannot drift. The body
 * is escaped copy plus exactly one real link: the ](/) anchor whose label is
 * the literal return_link text.
 */
export function packageNotFoundSource(loaded: SiteInputs): PageSource {
	const notFound = loaded.chrome.not_found;
	return {
		urlPath: "/404",
		title: notFound.heading,
		metaDescription: notFound.body,
		pageKind: "not_found",
		depth: 0,
		parentUrlPath: null,
		noindex: true,
		bodyMarkdown: mdLiteral(notFound.body) + "\n\n[" + mdLiteral(notFound.return_link) + "](/)",
		schemaGraph: [],
	};
}

// ---------- Nav ----------

/**
 * The nav tree the nav_routes selection carries: each selected route whose
 * farthest selected non-home ancestor exists attaches under that ancestor
 * at depth 1, keeping nav_routes order at both levels. "/" is skipped when
 * collecting ancestors, so home never groups and never anchors; a depth-0
 * sitemap route parented under another page is home-equivalent and anchors
 * nothing either.
 */
export function packageNav(loaded: SiteInputs): NavEntry[] {
	const routes = loaded.chrome.nav_routes!;
	const selected = new Set(routes);
	const pageByPath = new Map(loaded.sitemapPages.map((page) => [page.url_path, page]));
	const anchorOf = (route: string): string | null => {
		const chain: SitemapPage[] = [];
		let cursor = pageByPath.get(route)?.parent_url_path ?? null;
		while (cursor !== null) {
			const page = pageByPath.get(cursor);
			if (page === undefined) break;
			chain.push(page);
			cursor = page.parent_url_path;
		}
		const candidates = chain.filter(
			(page) =>
				page.url_path !== "/" &&
				selected.has(page.url_path) &&
				(page.depth > 0 || page.parent_url_path === null),
		);
		return candidates.length === 0 ? null : candidates[candidates.length - 1]!.url_path;
	};
	const topLevel: NavEntry[] = [];
	const topByPath = new Map<string, NavEntry>();
	const pendingChildren: { anchor: string; entry: NavEntry }[] = [];
	for (const route of routes) {
		const anchor = anchorOf(route);
		const entry: NavEntry = {
			urlPath: route,
			title: loaded.chrome.nav_labels[route],
			depth: anchor === null ? 0 : 1,
			children: [],
		};
		if (anchor === null) {
			topLevel.push(entry);
			topByPath.set(route, entry);
		} else {
				pendingChildren.push({ anchor, entry });
		}
	}
	for (const pending of pendingChildren) {
		topByPath.get(pending.anchor)!.children.push(pending.entry);
	}
	return topLevel;
}

// ---------- Fonts ----------

interface PackageFontCopy {
	faces: StylesheetFontFace[];
	preloads: string[];
}

/**
 * Copy package fonts to <out>/fonts/<basename> with each family's licence
 * beside them; face sha drift halts SITE_PACKAGE_FONT.
 */
function copyPackageFonts(
	packageDir: string,
	pkg: SitePackage,
	outDir: string,
	hrefPrefix: string,
	siteId: string,
): PackageFontCopy {
	const fontsDir = path.join(outDir, "fonts");
	const faces: StylesheetFontFace[] = [];
	const preloads: string[] = [];
	const copied = new Set<string>();
	for (const font of pkg.fonts) {
		for (const file of font.files) {
			const src = path.join(packageDir, file.path);
			if (!existsSync(src)) {
				pkgHalt(siteId, "SITE_PACKAGE_FONT", "font file " + file.path + " declared but missing");
			}
			const bytes = readFileSync(src);
			if (sha256Hex(bytes) !== file.sha256.toLowerCase()) {
				pkgHalt(siteId, "SITE_PACKAGE_FONT", "font file " + file.path + " sha256 drifted from the manifest");
			}
			const name = path.basename(file.path);
			if (!copied.has(file.path)) {
				mkdirSync(fontsDir, { recursive: true });
				writeFileSync(path.join(fontsDir, name), bytes);
				copied.add(file.path);
			}
			const href = hrefPrefix + "fonts/" + name;
			faces.push({ family: font.family, weight: file.weight, style: file.style, href });
			if (file.first_screen) preloads.push(href);
		}
	}
	const licencesCopied = new Set<string>();
	for (const font of pkg.fonts) {
		const src = path.join(packageDir, font.licence_path);
		if (!existsSync(src)) {
			pkgHalt(siteId, "SITE_PACKAGE_FONT", "font licence " + font.licence_path + " declared but missing");
		}
		if (licencesCopied.has(font.licence_path)) continue;
		licencesCopied.add(font.licence_path);
		const dest = path.join(outDir, font.licence_path);
		mkdirSync(path.dirname(dest), { recursive: true });
		copyFileSync(src, dest);
	}
	return { faces, preloads };
}

// ---------- Pipeline ----------

/**
 * Render every sitemap page through the site-design package: its chrome and
 * per-kind templates, the renderer-owned head and skip link, package fonts
 * and logo, sitemap.xml/robots.txt and a 404 page. prepare mode writes the
 * same pages photo-free under 06-images/preview/ for the photo gate.
 */
export async function renderSitePackage(input: {
	siteId: string;
	siteRoot: string;
	siteUrl: string;
	seed: string | null;
	rendererVersion: string;
	prepare: boolean;
}): Promise<{ pages: RenderedPage[]; written: string[]; rendererVersion: string }> {
	const siteId = input.siteId;
	const packageDir = path.join(input.siteRoot, SITE_PACKAGE_DIR);
	const written: string[] = [];

	const loaded = loadSiteInputs(input.siteRoot, siteId, input.siteUrl, input.seed);
	const requiredKinds = [...new Set(loaded.sitemapPages.map((page) => page.page_kind))];
	// The contact template is checked against the field profile the site's
	// sitemap contact page drew; an absent or unresolvable profile passes
	// undefined and the validator emits the rule violation.
	const profileId = loaded.sitemapPages.find((page) => page.page_kind === "contact")?.contact_pair?.field_profile;
	const contactProfile = CONTACT_FIELD_PROFILES.find((entry) => entry.id === profileId);
	const invalid = validateSitePackage(packageDir, requiredKinds, contactProfile);
	if (invalid.length > 0) {
		pkgHalt(siteId, "SITE_PACKAGE_INVALID", "site " + siteId + " package: " + violationsToDetail(invalid));
	}
	let pkg: SitePackage;
	try {
		pkg = parseSitePackage(readFileSync(path.join(packageDir, "manifest.json"), "utf8"));
	} catch (error) {
		if (error instanceof SitePackageViolation) {
			pkgHalt(siteId, "SITE_PACKAGE_INVALID", "site " + siteId + " package: " + error.rule + ": " + error.detail);
		}
		throw error;
	}
	const renderViolations = checkPackageRender(packageDir, pkg);
	if (renderViolations.length > 0) {
		pkgHalt(siteId, "SITE_PACKAGE_RENDER", "site " + siteId + " package: " + violationsToDetail(renderViolations));
	}

	// tokens.yaml from the package palette, stamped by the same contrast
	// gate the pooled path uses, then parsed into the shared token shape.
	const tokensDir = path.join(input.siteRoot, "05-design-system");
	mkdirSync(tokensDir, { recursive: true });
	const tokensPath = path.join(tokensDir, "tokens.yaml");
	writeFileSync(tokensPath, sitePackageToTokensYaml(pkg));
	written.push("05-design-system/tokens.yaml");
	try {
		stampTokensFile(tokensPath);
	} catch (error) {
		pkgHalt(siteId, "TOKEN_VERIFY_FAILED", "token contrast stamp failed: " + (error as Error).message);
	}
	const tokens = parseTokensYaml(readFileSync(tokensPath, "utf8"));

	const sources = collectSources(loaded, siteId);
	const bodyH1s = sources.flatMap((source) =>
		findBodyH1s(source.bodyMarkdown).map(
			(h1) => source.urlPath + " body line " + h1.line + ": " + h1.text,
		),
	);
	if (bodyH1s.length > 0) {
		pkgHalt(
			siteId,
			"BODY_H1_PRESENT",
			"site " + siteId + ": page bodies contain an h1, but the package template prints the only h1 from the page title.\n" + bodyH1s.join("\n"),
		);
	}
	for (const source of sources) {
		assertNoRawHtml(source.bodyMarkdown, source.urlPath);
	}

	const packageStylesheet = readFileSync(path.join(packageDir, pkg.stylesheet), "utf8");
	const businessName = String(loaded.persona.business_name ?? siteId);
	const titleByPath = new Map(
		loaded.sitemapPages.map((page) => [page.url_path, page.display_title]),
	);
	const itemsHtmlByPath = new Map(
		sources.map((source) => [source.urlPath, packageItemsHtml(loaded, source.urlPath)]),
	);
	const clientLinkHtml = packageClientLinkHtml(loaded);
	const nav = packageNav(loaded);
	const menuHtml = packageMenuHtml(nav, loaded.chrome.menu_label);
	const navLinksHtml = packageNavLinksHtml(nav);
	const chromeSource = readFileSync(path.join(packageDir, pkg.chrome), "utf8");

	const photos = input.prepare ? [] : loadPhotos(loaded, siteId);
	const imagesDir = path.join(input.siteRoot, "06-images");

	if (input.prepare) {
		const previewDir = path.join(imagesDir, "preview");
		rmSync(previewDir, { recursive: true, force: true });
		mkdirSync(previewDir, { recursive: true });
		const { faces } = copyPackageFonts(packageDir, pkg, previewDir, "", siteId);
		const stylesheet = tokensToStylesheet(tokens, faces, packageStylesheet);
		writeFileSync(path.join(previewDir, "preview.css"), stylesheet);
		const logoName = path.basename(pkg.logo);
		const logoSvg = readFileSync(path.join(packageDir, pkg.logo), "utf8");
		writeFileSync(path.join(previewDir, logoName), logoSvg);
		const { width, height } = logoDimensions(logoSvg, siteId);
		const logoHtml =
			'<img class="site-logo" src="' + escAttr(logoName) + '" width="' + width + '" height="' + height + '" alt="">';
		const ctx: PackageRenderContext = {
			siteId,
			siteUrl: loaded.siteUrl,
			businessName,
			packageDir,
			pkg,
			loaded,
			photos: [],
			titleByPath,
			chrome: chromeParts(chromeSource, siteId),
			menuHtml,
			navLinksHtml,
			itemsHtmlByPath,
			clientLinkHtml,
			logoHtml,
		};
		for (const source of sources) {
			const slug =
				loaded.sitemapPages.find((page) => page.url_path === source.urlPath)?.slug ??
				source.urlPath.replaceAll("/", "");
			const page = renderPackagePage(ctx, source, {
				stylesheetHref: "preview.css",
				faviconHref: "../favicon.png",
				logoHref: logoName,
				fontHrefPrefix: "",
				fontPreloads: faces.map((face) => face.href),
			});
			writeFileSync(path.join(previewDir, slug + ".html"), page.html);
		}
		written.push("06-images/preview/");
		return { pages: [], written, rendererVersion: input.rendererVersion };
	}

	const distDir = loaded.distDir;
	rmSync(distDir, { recursive: true, force: true });
	const assetsDir = path.join(distDir, PACKAGE_ASSETS);
	mkdirSync(assetsDir, { recursive: true });
	const { faces, preloads } = copyPackageFonts(packageDir, pkg, assetsDir, "/assets/", siteId);
	const stylesheet = tokensToStylesheet(tokens, faces, packageStylesheet);
	const cssName = "site." + sha256Hex(stylesheet).slice(0, 16) + ".css";
	writeFileSync(path.join(assetsDir, cssName), stylesheet);
	const logoSvg = readFileSync(path.join(packageDir, pkg.logo), "utf8");
	const { width, height } = logoDimensions(logoSvg, siteId);
	const logoHref = copyHashedAsset(path.join(packageDir, pkg.logo), assetsDir, "logo", siteId);
	const logoHtml =
		'<img class="site-logo" src="' + escAttr(logoHref) + '" width="' + width + '" height="' + height + '" alt="">';
	const placedPhotos = await copyPhotosToAssets(photos, assetsDir, siteId);

	const ctx: PackageRenderContext = {
		siteId,
		siteUrl: loaded.siteUrl,
		businessName,
		packageDir,
		pkg,
		loaded,
		photos: placedPhotos,
		titleByPath,
		chrome: chromeParts(chromeSource, siteId),
		menuHtml,
		navLinksHtml,
		itemsHtmlByPath,
		clientLinkHtml,
		logoHtml,
	};
	const assets: PackagePageAssets = {
		stylesheetHref: "/assets/" + cssName,
		faviconHref: "/favicon.png",
		logoHref,
		fontHrefPrefix: "/assets/",
		fontPreloads: preloads,
	};
	const rendered: RenderedPage[] = [];
	for (const source of sources) {
		const page = renderPackagePage(ctx, source, assets);
		const outPath = path.join(distDir, distRoutePath(source.urlPath));
		mkdirSync(path.dirname(outPath), { recursive: true });
		writeFileSync(outPath, page.html);
		rendered.push(page);
	}
	const notFound = renderPackagePage(ctx, packageNotFoundSource(loaded), assets);
	writeFileSync(path.join(distDir, "404.html"), notFound.html);
	rendered.push(notFound);

	const urls = loaded.sitemapPages
		.filter((page) => page.noindex !== true)
		.map(
			(page) =>
				"  <url><loc>" + escapeXml(canonicalLoc(loaded.siteUrl, page.url_path)) + "</loc></url>",
		);
	writeFileSync(
		path.join(distDir, "sitemap.xml"),
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
			urls.join("\n") +
			"\n</urlset>\n",
	);
	writeFileSync(
		path.join(distDir, "robots.txt"),
		"User-agent: *\nAllow: /\nSitemap: " + loaded.siteUrl + "/sitemap.xml\n",
	);
	written.push("07-build/dist/");

	// 07-build/preview/ mirrors the route tree photo-free with the un-hashed
	// stylesheet name: review tooling opens preview/index.html directly.
	const previewDir = path.join(input.siteRoot, "07-build", "preview");
	rmSync(previewDir, { recursive: true, force: true });
	const { faces: previewFaces } = copyPackageFonts(packageDir, pkg, previewDir, "", siteId);
	writeFileSync(
		path.join(previewDir, "tokens.css"),
		tokensToStylesheet(tokens, previewFaces, packageStylesheet),
	);
	const previewLogoName = path.basename(pkg.logo);
	writeFileSync(path.join(previewDir, previewLogoName), logoSvg);
	const previewCtx: PackageRenderContext = {
		...ctx,
		photos: [],
		logoHtml:
			'<img class="site-logo" src="' +
			escAttr(previewLogoName) +
			'" width="' +
			width +
			'" height="' +
			height +
			'" alt="">',
	};
	const previewAssets: PackagePageAssets = {
		stylesheetHref: "tokens.css",
		faviconHref: "favicon.png",
		logoHref: previewLogoName,
		fontHrefPrefix: "",
		fontPreloads: previewFaces.map((face) => face.href),
	};
	for (const source of sources) {
		const page = renderPackagePage(previewCtx, source, previewAssets);
		const outPath = path.join(previewDir, distRoutePath(source.urlPath));
		mkdirSync(path.dirname(outPath), { recursive: true });
		writeFileSync(outPath, page.html);
	}
	if (existsSync(path.join(distDir, "favicon.png"))) {
		copyFileSync(path.join(distDir, "favicon.png"), path.join(previewDir, "favicon.png"));
	}
	written.push("07-build/preview/");
	return { pages: rendered, written, rendererVersion: input.rendererVersion };
}

// ---------- Save-check render pass (check.review F1 + review-A carrier finding) ----------

/**
 * Render every sitemap page plus the emitted 404 through the same
 * renderPackagePage the build uses, loading the actual content, persona,
 * schema and client link through the build's input loader. Render
 * halts surface as SITE_PACKAGE_RENDER violations; the emitted HTML then runs
 * through the audit's own semantic-carrier check so a page the build's
 * contrast leg would refuse fails the save check too (SITE_PACKAGE_CARRIER).
 * Returns violations; the caller still runs validateSitePackage and
 * checkPackageRender first.
 */
export function checkPackagePagesRender(input: {
	siteId: string;
	siteRoot: string;
	packageDir: string;
	pkg: SitePackage;
}): SitePackageViolation[] {
	const siteId = input.siteId;
	const violations: SitePackageViolation[] = [];
	let loaded: SiteInputs;
	try {
		loaded = loadSiteInputs(input.siteRoot, siteId, "https://" + siteId + ".check", null);
	} catch (error) {
		// A missing or invalid home-display sidecar refuses as a rule line
		// carrying its own code (INPUT_MISSING / HOME_DISPLAY_INVALID) rather
		// than crashing the save check — the rebind repair owns the fix.
		if (error instanceof SiteRenderHalt || error instanceof HomeDisplayHalt) {
			violations.push(new SitePackageViolation(error.code, error.message));
			return violations;
		}
		throw error;
	}
	let chrome: { htmlAttrs: string; bodyAttrs: string; inner: string };
	let width = "0";
	let height = "0";
	let logoHtml = "";
	try {
		chrome = chromeParts(
			readFileSync(path.join(input.packageDir, input.pkg.chrome), "utf8"),
			siteId,
		);
		const logoPath = path.join(input.packageDir, input.pkg.logo);
		if (existsSync(logoPath)) {
			const dims = logoDimensions(readFileSync(logoPath, "utf8"), siteId);
			width = dims.width;
			height = dims.height;
			logoHtml =
				'<img class="site-logo" src="' +
				escAttr(path.basename(input.pkg.logo)) +
				'" width="' + width +
				'" height="' + height +
				'" alt="">';
		}
	} catch (error) {
		if (error instanceof SiteRenderHalt) {
			violations.push(new SitePackageViolation("SITE_PACKAGE_RENDER", error.message));
			return violations;
		}
		throw error;
	}
	const nav = packageNav(loaded);
	const ctx: PackageRenderContext = {
		siteId,
		siteUrl: loaded.siteUrl,
		businessName: String(loaded.persona.business_name ?? siteId),
		packageDir: input.packageDir,
		pkg: input.pkg,
		loaded,
		photos: [],
		titleByPath: new Map(
			loaded.sitemapPages.map((page) => [page.url_path, page.display_title]),
		),
		chrome,
		menuHtml: packageMenuHtml(nav, loaded.chrome.menu_label),
		navLinksHtml: packageNavLinksHtml(nav),
		itemsHtmlByPath: new Map(
			loaded.sitemapPages.map((page) => [page.url_path, packageItemsHtml(loaded, page.url_path)]),
		),
		clientLinkHtml: packageClientLinkHtml(loaded),
		logoHtml,
	};
	const checkAssets: PackagePageAssets = {
		stylesheetHref: "tokens.css",
		faviconHref: "favicon.png",
		logoHref: path.basename(input.pkg.logo),
		fontHrefPrefix: "",
		fontPreloads: [],
	};
	const sources: PageSource[] = [
		...collectSources(loaded, siteId),
		packageNotFoundSource(loaded),
	];
	// The in-memory pages double as the audit's dist html: the save check
	// runs the same client-link payload rule on the pages it just rendered
	// (client-link-save-rule), keyed by the route dist would emit.
	const htmlByRoute = new Map<string, string>();
	for (const source of sources) {
		let page: RenderedPage;
		try {
			page = renderPackagePage(ctx, source, checkAssets);
		} catch (error) {
			if (error instanceof SiteRenderHalt) {
				violations.push(new SitePackageViolation("SITE_PACKAGE_RENDER", source.urlPath + ": " + error.message));
				continue;
			}
			throw error;
		}
		htmlByRoute.set(pageRoute({ url_path: page.urlPath }), page.html);
		for (const finding of validateStaticSemanticCarrier(page.html)) {
			violations.push(
				new SitePackageViolation(
					"SITE_PACKAGE_CARRIER",
					source.urlPath + " " + finding.selector + ": " + finding.excerpt + " — " + finding.unresolvedReason,
				),
			);
		}
	}
	if (loaded.linkPlan !== null) {
		for (const violation of evaluateClientLinkPlan({
			plan: loaded.linkPlan,
			sitemap: { pages: loaded.sitemapPages },
			htmlByRoute,
		}).violations) {
			violations.push(
				new SitePackageViolation(
					"SITE_PACKAGE_CLIENT_LINK",
					clientLinkViolationDetail(violation),
				),
			);
		}
	}
	for (const route of evaluateSiteReachability({
		baseUrl: loaded.siteUrl,
		sitemap: { pages: loaded.sitemapPages },
		htmlByRoute,
	}).unreached) {
		violations.push(new SitePackageViolation("SITE_PACKAGE_REACHABILITY", route + " unreached"));
	}
	return violations;
}

/** One `rule: detail` line's detail side for a client-link violation. */
function clientLinkViolationDetail(violation: ClientLinkViolation): string {
	return (
		violation.slug +
		" " +
		(violation.route ?? "<unrouted>") +
		" " +
		violation.reason +
		(violation.rendered === undefined ? "" : " rendered=" + violation.rendered) +
		(violation.expected === undefined ? "" : " expected=" + JSON.stringify(violation.expected) + " actual=" + JSON.stringify(violation.actual))
	);
}
