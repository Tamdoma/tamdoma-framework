/**
 * Design fact collection (design-render-path): the read-only site facts a
 * homepage design binds against, shared by the render pipeline and the
 * orchestrator. DesignRenderHalt lives here so the halter's instanceof
 * identity is single across both modules.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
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

export const OPENING = "opening";

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const SLUG_RE = /^slug:\s*"?([^"\n]+?)"?\s*$/m;

export interface DesignSitemapPage {
	url_path: string;
	slug: string;
	page_kind: string;
	parent_url_path: string | null;
	display_title: string;
	depth: number;
	noindex?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function loadJson(filePath: string): unknown {
	return JSON.parse(readFileSync(filePath, "utf8"));
}

export function homePageBody(siteRoot: string, slug: string): string {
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
