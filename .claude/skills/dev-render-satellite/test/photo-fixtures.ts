/**
 * Photo byte builders and canned supplied sets for the photo gate e2e.
 *
 * jpegBytes/webpVp8Bytes emit minimal headers that parse under the landed
 * readImageDimensions; salt differs bytes without breaking the header. The
 * supplied spec drops one file per entry and drives runPhotoGate placements:
 * four kinds across site-1..site-3 pages, with injectSectionPage adding the
 * h2-led page a section-background target needs (no seed page has h2).
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PhotoEntry } from "../scripts/photo-image";
import { readJson, siteRootOf, writeJson, type RunRoot } from "./fixture-ctx";

export function jpegBytes(width: number, height: number, salt = ""): Uint8Array {
	const head = new Uint8Array([
		0xff, 0xd8,
		0xff, 0xe0, 0x00, 0x10,
		0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
		0xff, 0xc0, 0x00, 0x11,
		0x08, (height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff,
		0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
	]);
	if (salt.length === 0) return head;
	// Trailing bytes after the SOF segment never reach the dimension parser.
	const tail = new TextEncoder().encode(salt);
	const out = new Uint8Array(head.length + tail.length);
	out.set(head, 0);
	out.set(tail, head.length);
	return out;
}

export function webpVp8Bytes(width: number, height: number, salt = ""): Uint8Array {
	const frame = new Uint8Array(20);
	frame[3] = 0x9d; frame[4] = 0x01; frame[5] = 0x2a;
	frame[6] = width & 0xff; frame[7] = (width >> 8) & 0xff;
	frame[8] = height & 0xff; frame[9] = (height >> 8) & 0xff;
	const tail = new TextEncoder().encode(salt);
	const riffSize = 4 + 8 + frame.length + tail.length;
	const out = new Uint8Array(12 + 8 + frame.length + tail.length);
	out.set([0x52, 0x49, 0x46, 0x46, riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
	out.set([0x56, 0x50, 0x38, 0x20, frame.length & 0xff, (frame.length >> 8) & 0xff, 0, 0], 12);
	out.set(frame, 20);
	out.set(tail, 20 + frame.length);
	return out;
}

export interface PhotoFileSpec {
	site_id: string;
	page: string; // slug under 06-images/pages/<page>/
	file: string;
	kind: "jpeg" | "webp";
	width: number;
	height: number;
	salt?: string; // makes bytes unique per drop when the same key repeats
	bytes_key?: string; // files sharing a key + salt get identical bytes
}

export interface PhotoSpec {
	sites: string[]; // affected site ids (the rest are read-only peers)
	files: PhotoFileSpec[];
	placements: Array<{ site_id: string; entries: PhotoEntry[] }>;
	sectionPage?: { site_id: string; slug: string; heading: string }; // injected before the gate
}

/** Bytes for one drop: keyed bytes stay identical across sites, salt differs them. */
export function photoBytes(spec: PhotoFileSpec): Uint8Array {
	const salt = (spec.bytes_key ?? spec.file) + (spec.salt ?? "");
	return spec.kind === "jpeg"
		? jpegBytes(spec.width, spec.height, salt)
		: webpVp8Bytes(spec.width, spec.height, salt);
}

/** Write the dropped files under each site's 06-images/pages/<slug>/ folder. */
export function dropPhotoFiles(ctx: RunRoot, spec: PhotoSpec): string[] {
	const written: string[] = [];
	for (const file of spec.files) {
		const dir = join(siteRootOf(ctx, file.site_id), "06-images", "pages", file.page);
		mkdirSync(dir, { recursive: true });
		const filePath = join(dir, file.file);
		writeFileSync(filePath, photoBytes(file));
		written.push(filePath);
	}
	return written;
}

/** Recorded exiftool output for the dropped photos: SourceFile only = fully stripped. */
export function exiftoolRecorded(photoPaths: string[]): Array<{ SourceFile: string }> {
	return photoPaths.map((filePath) => ({ SourceFile: filePath }));
}

/**
 * One h2-led page the section-background placement can target: sitemap row,
 * content markdown (no raw tags; the footer anchor is authored markup the
 * renderer re-emits) and a schema entry cloned from an existing article page.
 * Returns the data-section id the renderer derives from the heading.
 */
export function injectSectionPage(
	ctx: RunRoot,
	siteId: string,
	slug: string,
	heading: string,
): string {
	const siteRoot = siteRootOf(ctx, siteId);
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(sitemapPath);
	sitemap.pages.push({
		url_path: "/" + slug,
		slug,
		page_kind: "article",
		parent_url_path: "/",
		display_title: heading,
		depth: 1,
	});
	writeJson(sitemapPath, sitemap);
	writeFileSync(
		join(siteRoot, "04-content", "pages", slug + ".md"),
		[
			"---",
			"_schema_version: 2.0.0",
			"kind: article",
			'meta_description: "Seasonal checks keep small plumbing faults from becoming repairs."',
			"schema_payload_path: 02-schema/schema.json",
			"slug: " + slug,
			"title: " + heading,
			"url_path: /" + slug,
			"---",
			"",
			"A seasonal walkthrough catches slow drains and weeping valves early.",
			"",
			"## " + heading,
			"",
			"Check supply lines, test shutoffs, and flush the water heater tank.",
			"",
			"## Booking a visit",
			"",
			"Technicians photograph readings so homeowners see the same numbers.",
			"",
		].join("\n"),
	);
	// 0.2.0 link plans: every route carries a client_link row on footer
	// placement, so the injected page needs one too or the audit reports
	// planned_link_missing.
	const linkPlanPath = join(siteRoot, "04-content", "link-plan.json");
	const linkPlan = readJson<{
		site_placement?: string;
		client_url?: string;
		pages: Array<Record<string, unknown>>;
	}>(linkPlanPath);
	const existing = linkPlan.pages.find((entry) => entry.client_link != null);
	const clientLink =
		linkPlan.site_placement === "footer" && existing !== undefined
			? existing.client_link
			: null;
	linkPlan.pages.push({
		slug,
		page_kind: "article",
		client_link: clientLink,
		cross_links: [],
	});
	writeJson(linkPlanPath, linkPlan);
	const schemaPath = join(siteRoot, "02-schema", "schema.json");
	const schema = readJson<{ pages: Record<string, Record<string, unknown>> }>(schemaPath);
	const templateSlug =
		Object.keys(schema.pages).find((key) => schema.pages[key]?.page_kind === "article") ??
		Object.keys(schema.pages)[0];
	schema.pages[slug] = JSON.parse(JSON.stringify(schema.pages[templateSlug as string])) as Record<
		string,
		unknown
	>;
	writeJson(schemaPath, schema);
	const base = heading.toLowerCase().match(/[a-z0-9]+/g)?.join("-") ?? "section";
	return base;
}

/** Criterion 2 supplied set: one placement of each kind across three sites. */
export function suppliedPhotoSpec(sectionSlug: string, sectionId: string): PhotoSpec {
	return {
		sites: ["site-1", "site-2", "site-3"],
		sectionPage: { site_id: "site-3", slug: sectionSlug, heading: "Seasonal Maintenance Checklist" },
		files: [
			{ site_id: "site-1", page: "home", file: "shop-front.jpg", kind: "jpeg", width: 1600, height: 900 },
			{ site_id: "site-2", page: "licensed-bonded-and-insured", file: "team.webp", kind: "webp", width: 800, height: 600 },
			{ site_id: "site-2", page: "licensed-bonded-and-insured", file: "crew.jpg", kind: "jpeg", width: 1024, height: 768 },
			{ site_id: "site-3", page: sectionSlug, file: "tools.webp", kind: "webp", width: 1200, height: 800 },
		],
		placements: [
			{
				site_id: "site-1",
				entries: [
					{ file: "shop-front.jpg", page: "home", placement: "hero-background", target: "hero", decorative: true },
				],
			},
			{
				site_id: "site-2",
				entries: [
					{
						file: "team.webp",
						page: "licensed-bonded-and-insured",
						placement: "hero-image",
						target: "hero",
						decorative: false,
						alt: "The founding crew in front of the first shop.",
					},
					{ file: "crew.jpg", page: "licensed-bonded-and-insured", placement: "inline", target: "0:after", decorative: true },
				],
			},
			{
				site_id: "site-3",
				entries: [
					{ file: "tools.webp", page: sectionSlug, placement: "section-background", target: sectionId, decorative: true },
				],
			},
		],
	};
}

/** Criterion 6: the same photo bytes land on two sites. */
export function sharedPhotoSpec(): PhotoSpec {
	return {
		sites: ["site-1", "site-2", "site-3"],
		files: [
			{ site_id: "site-1", page: "home", file: "van.jpg", kind: "jpeg", width: 1200, height: 800, bytes_key: "shared-van" },
			{ site_id: "site-2", page: "licensed-bonded-and-insured", file: "van.jpg", kind: "jpeg", width: 1200, height: 800, bytes_key: "shared-van" },
		],
		placements: [
			{
				site_id: "site-1",
				entries: [
					{ file: "van.jpg", page: "home", placement: "hero-image", target: "hero", decorative: false, alt: "The service van." },
				],
			},
			{
				site_id: "site-2",
				entries: [
					{ file: "van.jpg", page: "licensed-bonded-and-insured", placement: "hero-image", target: "hero", decorative: false, alt: "The service van." },
				],
			},
		],
	};
}

/** Criterion 3: a section-background target that no page section declares. */
export function badTargetSpec(): PhotoSpec {
	return {
		sites: ["site-1", "site-2", "site-3"],
		files: [
			{ site_id: "site-2", page: "licensed-bonded-and-insured", file: "hall.jpg", kind: "jpeg", width: 800, height: 600 },
		],
		placements: [
			{
				site_id: "site-2",
				entries: [
					{
						file: "hall.jpg",
						page: "licensed-bonded-and-insured",
						placement: "section-background",
						target: "no-such-section",
						decorative: false,
						alt: "The shop hallway.",
					},
				],
			},
		],
	};
}
