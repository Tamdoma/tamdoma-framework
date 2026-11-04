/**
 * Dist-level checks for the planned client link: the package render emits the
 * footer anchor through chrome's {{{client_link}}} binding only when the
 * 0.2.0 link plan's site_placement is "footer", using the planned url and
 * anchor_text verbatim. rank/home placements inject nothing (the writer owns
 * body links there). Uses hand-built minimal site roots plus the committed
 * homepage-chain site-1 package with a client_link-bearing chrome
 * (renderer-package-cutover: pooled chrome-plan/chrome.json reads are gone).
 */

import { describe, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSiteDist } from "../scripts/site-dist";
import { writeHomeDisplay } from "./fixture-ctx";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const PACKAGE_SRC = join(
	REPO,
	".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1",
);

const CLIENT_URL = "https://planned-client.example/";
const CLIENT_TEXT = "Planned Client Anchor";

interface PlacementSpec {
	sitePlacement: "footer" | "rank" | "home";
	linkPosition: "footer" | "body";
	extra?: Record<string, unknown>;
}

/** Minimal site root: persona, sitemap, schema, one page, pre-seeded images, 0.2.0 link plan. */
function makeSiteRoot(siteId: string, spec: PlacementSpec): string {
	const root = join(mkdtempSync(join(tmpdir(), "dist-link-")), siteId);
	const put = (rel: string, content: string): void => {
		const p = join(root, rel);
		mkdirSync(dirname(p), { recursive: true });
		writeFileSync(p, content);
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
			pages: [
				{
					url_path: "/",
					slug: "home",
					page_kind: "home",
					parent_url_path: null,
					display_title: "Home",
					depth: 0,
				},
				{
					url_path: "/contact",
					slug: "contact",
					page_kind: "contact",
					parent_url_path: null,
					display_title: "Contact",
					depth: 0,
					contact_pair: { field_profile: "split_message", layout: "two-column" },
				},
				{
					url_path: "/contact/thank-you",
					slug: "thank-you",
					page_kind: "thank_you",
					parent_url_path: "/contact",
					display_title: "Thank You",
					depth: 1,
				},
			],
		}),
	);
	put(
		"02-schema/schema.json",
		JSON.stringify({
			pages: { home: { payload: [] }, contact: { payload: [] }, "thank-you": { payload: [] } },
		}),
	);
	put(
		"04-content/pages/contact.md",
		[
			"---",
			"slug: contact",
			"kind: contact",
			"url_path: /contact",
			"title: Contact Probe Co",
			"meta_description: Contact page.",
			"---",
			"",
			"Reach the probe team.",
			"",
		].join("\n"),
	);
	put(
		"04-content/pages/thank-you.md",
		[
			"---",
			"slug: thank-you",
			"kind: thank_you",
			"url_path: /contact/thank-you",
			"title: Thank You",
			"meta_description: Thank you.",
			"---",
			"",
			"Thanks for reaching out.",
			"",
		].join("\n"),
	);
	put(
		"04-content/pages/home.md",
		[
			"---",
			"slug: home",
			"kind: home",
			"url_path: /",
			"title: Probe Home",
			"meta_description: Probe page.",
			"---",
			"",
			"Plain markdown body with no markup.",
			"",
		].join("\n"),
	);
	put(
		"04-content/link-plan.json",
		JSON.stringify({
			schema_version: "0.2.0",
			site_id: siteId,
			mode: "production",
			generated_at: "2026-05-10T12:00:00.000Z",
			client_url: CLIENT_URL,
			site_placement: spec.sitePlacement,
			...(spec.extra ?? {}),
			total_pages: 1,
			anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
			pages: [
				{
					slug: "home",
					page_kind: "home",
					client_link: {
						url: CLIENT_URL,
						anchor_type: "branded",
						anchor_text: CLIENT_TEXT,
						position: spec.linkPosition,
					},
					cross_links: [],
				},
			],
		}),
	);
	// The committed package gives renderSiteDist a valid site-design
	// package; the chrome override carries the {{{client_link}}} binding the
	// link-plan footer placement expands into.
	cpSync(PACKAGE_SRC, join(root, "05-design-system", "site-design"), { recursive: true });
	writeHomeDisplay(root, siteId + " Home");
	// chrome.json is a required package render input (package-output-signatures), canned here.
	put(
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_routes: ["/", "/contact"],
			nav_labels: { "/": "Home", "/contact": "Contact" },
			menu_label: "Menu",
			not_found: { heading: "Page not found", body: "That page is gone.", return_link: "Back home" },
			footer_line: "Probe footer.",
		}),
	);
	put(
		"05-design-system/site-design/chrome.html",
		'<html><body class="bg-surface-base text-role-body"><header>{{{logo}}}{{{nav}}}</header>{{{body}}}<footer>{{{client_link}}}</footer></body></html>',
	);
	return root;
}

const render = (siteId: string, spec: PlacementSpec) =>
	renderSiteDist({
		siteId,
		siteRoot: makeSiteRoot(siteId, spec),
		siteUrl: "https://" + siteId + ".test",
		seed: siteId + "-seed",
		rendererVersion: RENDERER_VERSION,
	});

const footerBlock = (html: string): string =>
	(html.match(/<footer[\s\S]*?<\/footer>/) ?? [""])[0];

describe("planned client link in dist", () => {
	test("footer placement emits the planned footer link on every route", async () => {
		const siteId = "site-footer";
		const out = await render(siteId, { sitePlacement: "footer", linkPosition: "footer" });
		const indexHtml = readFileSync(join(out.distDir, "index.html"), "utf8");
		const notFound = readFileSync(join(out.distDir, "404.html"), "utf8");
		for (const html of [indexHtml, notFound]) {
			const footer = footerBlock(html);
			expect(footer).toContain('href="' + CLIENT_URL + '"');
			expect(footer).toContain(">" + CLIENT_TEXT + "<");
		}
	});

	test("rank placement emits no client link in dist", async () => {
		const out = await render("site-rank", {
			sitePlacement: "rank",
			linkPosition: "body",
			extra: { rank_topn_slug: "home" },
		});
		const html = readFileSync(join(out.distDir, "index.html"), "utf8");
		expect(html).not.toContain(CLIENT_URL);
	});

	test("home placement emits no client link in dist", async () => {
		const out = await render("site-home", { sitePlacement: "home", linkPosition: "body" });
		const html = readFileSync(join(out.distDir, "index.html"), "utf8");
		expect(html).not.toContain(CLIENT_URL);
	});
});

