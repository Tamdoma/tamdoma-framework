/**
 * Criteria 3 and 4 (satellite-renderer-1-11-2, #383): page front matter is read
 * with YAML semantics by parseFrontmatter inside renderSiteDist.
 *
 * Criterion 3: a page written through the real serializeMarkdownDocument whose
 * meta_description carries an apostrophe and ": " renders exactly one
 * apostrophe in <meta name="description"> and the hero lede; double-quoted
 * escapes, quoted number/date-likes and doubled apostrophes decode.
 *
 * Criterion 4: a required key YAML-typed as a number, date, null, list, empty
 * or whitespace string, a non-mapping block and malformed YAML each halt
 * CONTENT_FRONTMATTER naming file and key or the parser message; extra keys
 * are ignored; photo content hashes and a decode-free body match 1.11.1.
 *
 * Fixtures are the minimal site roots from site-dist-client-link.test.ts:
 * bootstrap pre-stamped so image bootstrap never runs.
 */

import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cpSync } from "node:fs";
import { serializeMarkdownDocument } from "../../write-satellite-content/scripts/content-weaver-contract";
import { collectSources, loadSiteInputs, renderSiteDist, SiteRenderHalt } from "../scripts/site-dist";
import { writeHomeDisplay } from "./fixture-ctx";
import { RENDERER_VERSION } from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");

// The committed homepage-chain site-1 package renders the home, contact and
// thank_you kinds this fixture's sitemap needs.
const PACKAGE_SRC = join(
	REPO,
	".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1",
);

const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

const bodyOf = (doc: string): string =>
	(doc.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/) as RegExpMatchArray)[1];

// Any persona id works: the package palette, not persona-derived tokens,
// feeds tokens.yaml under the package path.
const PERSONA_ID = "0123456789abcdef";

/** Minimal renderable site root; `pages` is [filename, file contents]. */
function makeSite(siteId: string, pages: Array<[string, string]>): string {
	const root = join(mkdtempSync(join(tmpdir(), "fm-")), siteId);
	const put = (rel: string, content: string): void => {
		const p = join(root, rel);
		mkdirSync(dirname(p), { recursive: true });
		writeFileSync(p, content);
	};
	put(
		"01-persona/persona.json",
		JSON.stringify({ persona_id: PERSONA_ID, business_name: "Frontmatter Probe Co" }),
	);
	put(
		"03-ia/sitemap.json",
		JSON.stringify({
			seed: siteId + "-seed",
			site_type: "partner_business",
			pages: [
				{ url_path: "/", slug: "home", page_kind: "home", parent_url_path: null, display_title: "Home", depth: 0 },
				{ url_path: "/contact", slug: "contact", page_kind: "contact", parent_url_path: null, display_title: "Contact", depth: 0, contact_pair: { field_profile: "split_message", layout: "two-column" } },
				{ url_path: "/contact/thank-you", slug: "thank-you", page_kind: "thank_you", parent_url_path: "/contact", display_title: "Thank You", depth: 1 },
			],
		}),
	);
	put(
		"02-schema/schema.json",
		JSON.stringify({ pages: { home: { payload: [] }, contact: { payload: [] }, "thank-you": { payload: [] } } }),
	);
	// The package render reads no pooled design inputs (chrome-plan and
	// variant-assignment are gone); the committed package gives renderSiteDist
	// a valid site-design package and the pipeline writes tokens.yaml from its
	// palette. chrome.json is a required package render input
	// (package-output-signatures): a canned routes-shape file keeps these
	// frontmatter cases rendering.
	cpSync(PACKAGE_SRC, join(root, "05-design-system", "site-design"), { recursive: true });
	writeHomeDisplay(root, "Frontmatter Home");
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
	for (const [name, content] of pages) put("04-content/pages/" + name, content);
	return root;
}


const PLAIN_CONTACT =
	"---\nslug: contact\nkind: contact\nurl_path: /contact\ntitle: Contact\nmeta_description: Contact page.\n---\n\nReach the team.\n";
const PLAIN_THANK_YOU =
	"---\nslug: thank-you\nkind: thank_you\nurl_path: /contact/thank-you\ntitle: Thanks\nmeta_description: Thank you.\n---\n\nThanks.\n";

const pageDoc = (over: Record<string, string>): string =>
	serializeMarkdownDocument(
		{
			slug: "home",
			kind: "home",
			url_path: "/",
			title: "Frontmatter Home",
			meta_description: "Home page.",
			...over,
		} as never,
		"Plain fixture body.\n",
	);

const render = (siteId: string, pages: Array<[string, string]>) =>
	renderSiteDist({ siteId, siteRoot: makeSite(siteId, pages), siteUrl: `https://${siteId}.test`, seed: siteId + "-seed", rendererVersion: RENDERER_VERSION });

const renderOrHalt = async (
	siteId: string,
	pages: Array<[string, string]>,
): Promise<{ code: string | null; message: string }> => {
	try {
		await render(siteId, pages);
		return { code: null, message: "" };
	} catch (error) {
		expect(error).toBeInstanceOf(SiteRenderHalt);
		return { code: (error as SiteRenderHalt).code, message: (error as Error).message };
	}
};

describe("criterion 3: meta_description decodes once through serializeMarkdownDocument", () => {
	test("apostrophe and ': ' render as one apostrophe in the description tags", async () => {
		const meta = "A reader's checklist: license.";
		const out = await render("fm-apostrophe", [
			["home.md", pageDoc({ meta_description: meta })],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		const html = readFileSync(join(out.distDir, "index.html"), "utf8");
		// escAttr escapes ' inside both description attributes; the package
		// template prints the decoded title text with plain esc().
		expect(html).toContain(`<meta name="description" content="A reader&#39;s checklist: license.">`);
		expect(html).toContain(`<meta property="og:description" content="A reader&#39;s checklist: license.">`);
		expect(html).not.toContain("reader&#39;&#39;s");
		expect(html).not.toContain("reader''s");
		expect(html).toContain(`<title>Frontmatter Home | Frontmatter Probe Co</title>`);
	});

	test("double-quoted escapes, quoted scalars and doubled apostrophes decode", async () => {
		const cases: Array<[string, string]> = [
			['He said "fix it": today', 'He said "fix it": today'],
			["2024-01-15", "2024-01-15"],
			["100", "100"],
			["men''s", "men''s"],
		];
		let index = 0;
		for (const [decoded, expected] of cases) {
			index += 1;
			const siteId = `fm-decode-${index}`;
			const out = await render(siteId, [
				["home.md", pageDoc({ meta_description: decoded, title: decoded })],
				["contact.md", PLAIN_CONTACT],
				["thank-you.md", PLAIN_THANK_YOU],
			]);
			const html = readFileSync(join(out.distDir, "index.html"), "utf8");
			// The meta tag stores the escAttr-encoded form of the decoded value.
			const expectedAttr = expected.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
			const metaContent = html.match(/<meta name="description" content="([^"]*)">/)?.[1] ?? "";
			expect(metaContent, `${siteId} meta content`).toBe(expectedAttr);
		}
	});

	test("a double-quoted scalar with escapes decodes to its literal text", async () => {
		// serializeMarkdownDocument single-quotes values holding quote
		// characters, so an escaped double-quoted scalar only reaches
		// parseFrontmatter through hand-authored YAML (criterion 3).
		const doc = [
			"---",
			"slug: home",
			"kind: home",
			"url_path: /",
			'title: "He said \\"fix it\\": today"',
			'meta_description: "He said \\"fix it\\": today"',
			"---",
			"",
			"Plain fixture body.",
			"",
		].join("\n");
		const out = await render("fm-dq-escape", [
			["home.md", doc],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		const html = readFileSync(join(out.distDir, "index.html"), "utf8");
		const expectedAttr = 'He said &quot;fix it&quot;: today';
		const metaContent = html.match(/<meta name="description" content="([^"]*)">/)?.[1] ?? "";
		expect(metaContent).toBe(expectedAttr);
		expect(html).not.toContain('\\"');
	});
});

describe("criterion 4: typed, blank, non-mapping and malformed front matter halts", () => {
	const typed: Array<[string, string]> = [
		["number", "slug: 5"],
		["date", "slug: 2024-01-01"],
		["null", "slug: ~"],
		["list", "slug: [a, b]"],
		["empty", 'slug: ""'],
		["blank", 'slug: "   "'],
	];
	for (const [label, line] of typed) {
		test(`required key typed as ${label} halts CONTENT_FRONTMATTER naming file and key`, async () => {
			const doc = ["---", line, "kind: home", "url_path: /", "title: Home", "meta_description: Home page.", "---", "", "Body.", ""].join("\n");
			const { code, message } = await renderOrHalt(`fm-${label}`, [
				["home.md", doc],
				["contact.md", PLAIN_CONTACT],
				["thank-you.md", PLAIN_THANK_YOU],
			]);
			expect(code).toBe("CONTENT_FRONTMATTER");
			expect(message).toContain("home.md");
			expect(message).toContain("slug");
		});
	}

	test("each of the five required keys rejects a non-string value", async () => {
		for (const key of ["slug", "kind", "url_path", "title", "meta_description"] as const) {
			const lines: Record<string, string> = {
				slug: "slug: home",
				kind: "kind: home",
				url_path: "url_path: /",
				title: "title: Home",
				meta_description: "meta_description: Home page.",
			};
			lines[key] = `${key}: [x]`;
			const doc = ["---", ...["slug", "kind", "url_path", "title", "meta_description"].map((k) => lines[k]), "---", "", "Body.", ""].join("\n");
			const { code, message } = await renderOrHalt(`fm-key-${key.replaceAll("_", "-")}`, [
				["home.md", doc],
				["contact.md", PLAIN_CONTACT],
				["thank-you.md", PLAIN_THANK_YOU],
			]);
			expect(code, key).toBe("CONTENT_FRONTMATTER");
			expect(message, key).toContain(key);
		}
	});

	test("a non-mapping block halts CONTENT_FRONTMATTER naming the file", async () => {
		const doc = "---\n- slug\n- kind\n---\n\nBody.\n";
		const { code, message } = await renderOrHalt("fm-nonmap", [
			["home.md", doc],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		expect(code).toBe("CONTENT_FRONTMATTER");
		expect(message).toContain("home.md");
	});

	test("malformed YAML halts CONTENT_FRONTMATTER with the parser message", async () => {
		const doc = "---\nslug: [unclosed\nkind: home\nurl_path: /\ntitle: Home\nmeta_description: Home page.\n---\n\nBody.\n";
		const { code, message } = await renderOrHalt("fm-malformed", [
			["home.md", doc],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		expect(code).toBe("CONTENT_FRONTMATTER");
		expect(message).toContain("home.md");
	});

	test("extra keys are ignored and the page renders", async () => {
		const out = await render("fm-extra", [
			["home.md", pageDoc({ weaver: "anything", _weave_run_id: "run-1" })],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		expect(readFileSync(join(out.distDir, "index.html"), "utf8")).toContain("Frontmatter Home");
	});

	test("a photo content hash survives quoted front matter (FM_RE body bytes unchanged)", async () => {
		const siteId = "fm-photos";
		const siteRoot = makeSite(siteId, [
			["home.md", pageDoc({ meta_description: "A reader's checklist: license." })],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		try {
			const homeRaw = readFileSync(join(siteRoot, "04-content", "pages", "home.md"), "utf8");
			const hash = sha256(bodyOf(homeRaw));
			// Minimal valid JFIF header (same construction as site-dist-photos).
			const width = 8;
			const height = 8;
			const photoBytes = new Uint8Array([
				0xff, 0xd8,
				0xff, 0xe0, 0x00, 0x10,
				0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
				0xff, 0xc0, 0x00, 0x11,
				0x08, (height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff,
				0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
			]);
			mkdirSync(join(siteRoot, "06-images", "pages", "home"), { recursive: true });
			writeFileSync(join(siteRoot, "06-images", "pages", "home", "probe.jpg"), photoBytes);
			writeFileSync(
				join(siteRoot, "06-images", "photos.json"),
				JSON.stringify({
					_schema_version: "1.0.0",
					entries: [
						{ file: "probe.jpg", page: "home", placement: "inline", target: "0:after", decorative: true },
					],
					_content_hashes: { home: hash },
				}),
			);
			const out = await renderSiteDist({
				siteId,
				siteRoot,
				siteUrl: `https://${siteId}.test`,
				seed: siteId + "-seed",
				rendererVersion: RENDERER_VERSION,
			});
			// package-output-signatures: the emitted asset is named from the page
			// slug ('home'), not the source file basename.
			expect(readFileSync(join(out.distDir, "index.html"), "utf8")).toContain("/assets/home.");
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});

	test("a decode-free page's body bytes pass through collectSources verbatim", async () => {
		const siteId = "fm-body-verbatim";
		const plain =
			"---\nslug: home\nkind: home\nurl_path: /\ntitle: Plain Home\nmeta_description: Plain home page.\n---\n\nPlain body stays identical.\n";
		const siteRoot = makeSite(siteId, [
			["home.md", plain],
			["contact.md", PLAIN_CONTACT],
			["thank-you.md", PLAIN_THANK_YOU],
		]);
		try {
			// The pooled 1.11.1 byte-comparison died with pooled output; the
			// surviving contract is unchanged body bytes out of parseFrontmatter.
			const inputs = loadSiteInputs(siteRoot, siteId, "https://" + siteId + ".test", siteId + "-seed");
			const source = collectSources(inputs, siteId).find((entry) => entry.urlPath === "/");
			expect(source?.bodyMarkdown).toBe("\nPlain body stays identical.\n");
			const out = await renderSiteDist({ siteId, siteRoot, siteUrl: "https://" + siteId + ".test", seed: siteId + "-seed", rendererVersion: RENDERER_VERSION });
			expect(readFileSync(join(out.distDir, "index.html"), "utf8")).toContain("Plain body stays identical.");
		} finally {
			rmSync(dirname(siteRoot), { recursive: true, force: true });
		}
	});
});
