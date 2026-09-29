/**
 * Dist-level checks for the planned client link: renderSiteDist emits the
 * footer anchor only when the 0.2.0 link plan's site_placement is "footer",
 * using the planned url and anchor_text verbatim. rank/home placements inject
 * nothing (the writer owns body links there). Uses hand-built minimal site
 * roots: 06-images is pre-seeded so image bootstrap never runs.
 */

import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { stampTokensFile } from "../../design-create-design-system/scripts/verify-token-contrast";
import { bootstrapStamp, renderSiteDist, SiteRenderHalt } from "../scripts/site-dist";

const HERE = dirname(fileURLToPath(import.meta.url));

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
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_labels: {},
			menu_label: "Menu " + siteId,
			not_found: {
				heading: "Not found " + siteId,
				body: "Missing page copy for " + siteId + ".",
				return_link: "Return " + siteId,
			},
			footer_line: "Footer line for " + siteId + ".",
		}),
	);
	put(
		"02-schema/schema.json",
		JSON.stringify({
			pages: { home: { payload: [] }, contact: { payload: [] }, "thank-you": { payload: [] } },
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
		"03-ia/chrome-plan.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			header_behaviour: "static",
			mobile_menu: "drawer",
		}),
	);
	put(
		"04-content/chrome.json",
		JSON.stringify({
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_labels: {},
			menu_label: "Menu",
			not_found: {
				heading: "Not found",
				body: "Missing page.",
				return_link: "Home",
			},
			footer_line: "Probe footer line.",
		}),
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
	for (const svg of ["logo.svg", "background.svg", "og-card-template.svg"]) {
		put(
			"06-images/" + svg,
			'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
		);
	}
	// v2 bootstrap is stamp-gated on the stamped tokens the pipeline will
	// generate; pre-seed it so bootstrap never runs against the stub persona.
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
	return root;
}

const render = (siteId: string, spec: PlacementSpec) =>
	renderSiteDist({
		siteId,
		siteRoot: makeSiteRoot(siteId, spec),
		siteUrl: "https://" + siteId + ".test",
		seed: siteId + "-seed",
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

describe("chrome-plan.json input", () => {
	const renderWithPlan = async (
		siteId: string,
		mutate: (planPath: string) => void,
	): Promise<{ code: string | null; message: string }> => {
		const siteRoot = makeSiteRoot(siteId, {
			sitePlacement: "footer",
			linkPosition: "footer",
		});
		mutate(join(siteRoot, "03-ia", "chrome-plan.json"));
		try {
			await renderSiteDist({
				siteId,
				siteRoot,
				siteUrl: "https://" + siteId + ".test",
				seed: siteId + "-seed",
			});
			return { code: null, message: "" };
		} catch (error) {
			expect(error).toBeInstanceOf(SiteRenderHalt);
			return {
				code: (error as SiteRenderHalt).code,
				message: (error as Error).message,
			};
		}
	};

	test("absent chrome-plan halts CHROME_PLAN_MISSING naming the site", async () => {
		const { code, message } = await renderWithPlan("site-noplan", (planPath) => {
			rmSync(planPath, { force: true });
		});
		expect(code).toBe("CHROME_PLAN_MISSING");
		expect(message).toContain("site-noplan");
	});

	test("unparseable chrome-plan halts CHROME_PLAN_INVALID", async () => {
		const { code } = await renderWithPlan("site-badplan", (planPath) => {
			writeFileSync(planPath, "{not json");
		});
		expect(code).toBe("CHROME_PLAN_INVALID");
	});

	test("shape-wrong and site_id mismatch halt CHROME_PLAN_INVALID naming the site", async () => {
		for (const [siteId, plan] of [
			["site-shape", { _schema_version: "1.0.0", site_id: "site-shape", header_behaviour: "floating", mobile_menu: "drawer" }],
			["site-mismatch", { _schema_version: "1.0.0", site_id: "other-site", header_behaviour: "pinned", mobile_menu: "drawer" }],
		] as const) {
			const { code, message } = await renderWithPlan(siteId, (planPath) => {
				writeFileSync(planPath, JSON.stringify(plan));
			});
			expect(code).toBe("CHROME_PLAN_INVALID");
			expect(message).toContain(siteId);
		}
	});
});
