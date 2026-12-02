/**
 * Shared run-root builder for dev-render-satellite tests. Materializes a
 * fixture network (real upstream producers), symlinks or selectively copies
 * .claude, and patches fixture schema authors for the unmodified audit.
 *
 * realRepo is the check-out root; runRoot may point at a sandboxed tree whose
 * .claude mixes symlinks (to realRepo) with copied skill dirs so tests can
 * inject renderer versions or mutate source without touching the checkout.
 */

import { createHash } from "node:crypto";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import MarkdownIt from "markdown-it";
import { resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import {
	sectionRoots,
} from "../../_shared/libraries/chrome-copy";
import { SATELLITE_MARKDOWN_OPTIONS } from "../../../shared/satellite-markdown/body-h1";
import type { SiteType } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";

export const NETWORK_ID = "fixture-network-2026-q1";
export const FROZEN = "2026-05-10T12:00:00.000Z";
export const FIXTURE_REL = join(
	".claude",
	"workspaces",
	"seo",
	"satellite-network",
	"test",
	"fixture-network",
);

export const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

export const walk = (root: string, base = ""): string[] =>
	!existsSync(root)
		? []
		: readdirSync(root, { withFileTypes: true }).flatMap((e) => {
				const p = join(root, e.name);
				return e.isDirectory()
					? walk(p, join(base, e.name))
					: statSync(p).isFile()
						? [join(base, e.name)]
						: [];
			});

export const copyTree = (src: string, dst: string) => {
	for (const rel of walk(src)) {
		mkdirSync(dirname(join(dst, rel)), { recursive: true });
		copyFileSync(join(src, rel), join(dst, rel));
	}
};

export const readJson = <T>(p: string): T =>
	JSON.parse(readFileSync(p, "utf8")) as T;
export const writeJson = (p: string, v: unknown): void => {
	mkdirSync(dirname(p), { recursive: true });
	writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
};

export interface RunRoot {
	runRoot: string;
	artifactRoot: string;
	controlRoot: string;
}

export const siteRootOf = (ctx: RunRoot, siteId: string) =>
	join(ctx.artifactRoot, siteId);

export function makeRunRoot(runRoot: string): RunRoot {
	const root = runRoot;
	return {
		runRoot: root,
		artifactRoot: join(root, "seo", "satellite-network", NETWORK_ID),
		controlRoot: join(
			root,
			".spec",
			"workspaces",
			"seo",
			"satellite-network",
			NETWORK_ID,
		),
	};
}

/**
 * Prepare runRoot: symlink .claude to realRepo, or when copiedSkills is given
 * build a hybrid .claude (symlinks for everything except the named skills and
 * their parents, which are real copies a test may mutate or inject into).
 */
export function linkOrSandboxClaude(
	ctx: RunRoot,
	realRepo: string,
	copiedSkills: string[] | null,
	copiedSharedDirs: string[] | null = null,
): void {
	const claudeTarget = join(realRepo, ".claude");
	const claudeLink = join(ctx.runRoot, ".claude");
	const hasCopies =
		(copiedSkills !== null && copiedSkills.length > 0) ||
		(copiedSharedDirs !== null && copiedSharedDirs.length > 0);
	if (!hasCopies) {
		if (!existsSync(claudeLink)) symlinkSync(claudeTarget, claudeLink, "dir");
	} else if (!existsSync(claudeLink)) {
		mkdirSync(claudeLink, { recursive: true });
		for (const entry of readdirSync(claudeTarget, { withFileTypes: true })) {
			const linkPath = join(claudeLink, entry.name);
			if (entry.name === "skills") {
				mkdirSync(linkPath, { recursive: true });
				const skillsSrc = join(claudeTarget, "skills");
				for (const skill of readdirSync(skillsSrc)) {
					const dst = join(linkPath, skill);
					if ((copiedSkills ?? []).includes(skill))
						copyTree(join(skillsSrc, skill), dst);
					else symlinkSync(join(skillsSrc, skill), dst, "dir");
				}
			} else if (
				entry.name === "shared" &&
				(copiedSharedDirs ?? []).length > 0
			) {
				mkdirSync(linkPath, { recursive: true });
				const sharedSrc = join(claudeTarget, "shared");
				for (const dir of readdirSync(sharedSrc)) {
					const dst = join(linkPath, dir);
					if ((copiedSharedDirs ?? []).includes(dir))
						copyTree(join(sharedSrc, dir), dst);
					else symlinkSync(join(sharedSrc, dir), dst, "dir");
				}
			} else {
				symlinkSync(
					join(claudeTarget, entry.name),
					linkPath,
					entry.isDirectory() ? "dir" : "file",
				);
			}
		}
	}
	for (const name of ["node_modules", "shared"] as const) {
		const linkPath = join(ctx.runRoot, name);
		if (!existsSync(linkPath))
			symlinkSync(join(realRepo, name), linkPath, "dir");
	}
}

/**
 * Pin repo-root resolution and the working directory to ctx.runRoot so every
 * relative lookup and deferred import lands inside this run's tree.
 */
export function activateRunRoot(ctx: RunRoot): void {
	process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
	process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, ".spec");
	resetRepoRootCache();
	process.chdir(ctx.runRoot);
}

/**
 * Clone an immutable seed network into ctx.runRoot: the seed's seo/ and
 * .spec/ trees copy byte-identically. The caller owns .claude layout (link or
 * sandbox) and activation via activateRunRoot.
 */
export function cloneFixtureSites(ctx: RunRoot, seedDir: string): void {
	copyTree(join(seedDir, "seo"), join(ctx.runRoot, "seo"));
	copyTree(join(seedDir, ".spec"), join(ctx.runRoot, ".spec"));
}

interface SitemapPageEntry {
	url_path: string;
	slug: string;
	page_kind: string;
	display_title: string;
	contact_pair?: { field_profile: string; layout: string };
}

interface LinkPlanPageEntry {
	slug: string;
	client_link?: { position: string; url: string; anchor_text: string };
}

const yamlString = (value: string): string =>
	`"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** url_path scalar out of a page's frontmatter block. */
const fmUrlPath = (raw: string): string | undefined =>
	raw
		.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1]
		?.match(/^url_path:\s*(\S+)\s*$/m)?.[1];

/** In-body block carrying the planned client link for home/rank placements. */
const plannedLinkBlock = (
	placement: string,
	link: { url: string; anchor_text: string },
): string =>
	placement === "rank"
		? `## ranked-list\n\n1. [${link.anchor_text}](${link.url})\n`
		: `See [${link.anchor_text}](${link.url}).\n`;

/** Embed the planned client link into the client's own ranked item in a
 * body carrying a provider list: the numbered item whose bare text equals
 * the planned anchor becomes the linked item, so one `<ol>` keeps the
 * provider list instead of gaining a second client-only list. Bodies with
 * no matching numbered item return null; the caller appends the block. */
export const embedRankedClientLink = (
	body: string,
	link: { url: string; anchor_text: string },
): string | null => {
	const anchor = link.anchor_text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	// The item's text may continue past the provider name ("Name: blurb",
	// "Name — blurb"); it embeds when the anchor is followed by end-of-line
	// or a description separator, never another token of a longer name.
	const itemPattern = new RegExp(`^(\\d+)\\. ${anchor}(?=$|\\s*[:;,—–-])`, "m");
	if (!itemPattern.test(body)) return null;
	return body.replace(itemPattern, `$1. [${link.anchor_text}](${link.url})`);
};

const isClientHost = (hostname: string, clientHost: string): boolean =>
	hostname === clientHost || hostname.endsWith(`.${clientHost}`);

/**
 * Drop authored markup the renderer or audit rejects: trailing <footer>
 * blocks (raw HTML halts RAW_HTML_IN_PAGE) and markdown links to the client
 * host outside the planned route (check-link-payload counts them as
 * extra_link). The planned body link is re-added by the caller.
 */
const stripAuthoredMarkup = (raw: string, clientHost: string): string => {
	let out = raw.replace(/\s*<footer>[\s\S]*?<\/footer>\s*$/, "");
	// Whole client-link lines produced by a prior reconcile pass go away
	// entirely: `## ranked-list` heading + li (the whole block), `See`
	// lines. Unlinking would leave a duplicate bare entry beside the
	// re-appended block.
	out = out.replace(
		/\n?## ranked-list\n\n\d+\. \[[^\]\n]*\]\((https?:\/\/[^)\s]+)[^)\n]*\)\n?(?!\s*\d)/g,
		(match: string, href: string) =>
			URL.canParse(href) && isClientHost(new URL(href).hostname, clientHost)
				? "\n"
				: match,
	);
	out = out.replace(
		/^\s*See \[[^\]\n]*\]\((https?:\/\/[^)\s]+)[^)\n]*\)\.?\s*$/gm,
		(match: string, href: string) =>
			URL.canParse(href) && isClientHost(new URL(href).hostname, clientHost)
				? ""
				: match,
	);
	out = out.replace(
		/\[([^\]\n]*)\]\((https?:\/\/[^)\s]+)[^)\n]*\)/g,
		(match: string, text: string, href: string) =>
			URL.canParse(href) && isClientHost(new URL(href).hostname, clientHost)
				? text
				: match,
	);
	return out.endsWith("\n") ? out : `${out}\n`;
};

const bodyH1Markdown = new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS);

/**
 * Delete every h1 token's mapped line range from a page file's
 * post-frontmatter body (frontmatter bytes kept verbatim): ATX and setext
 * blocks go whole so findBodyH1s stays empty on the renderer's input. The
 * loop is a fixpoint because dropping an ATX line can merge the lines
 * around it into a fresh setext h1. Non-h1 bytes are unchanged.
 */
const stripBodyH1s = (raw: string): string => {
	const match = raw.match(/^(---\r?\n[\s\S]*?\r?\n---\r?\n)?([\s\S]*)$/);
	const head = match?.[1] ?? "";
	let body = match?.[2] ?? raw;
	for (;;) {
		const lines = body.split("\n");
		const drop = new Set<number>();
		for (const token of bodyH1Markdown.parse(body, {})) {
			if (
				token.type !== "heading_open" ||
				token.tag !== "h1" ||
				token.map === null
			)
				continue;
			for (let line = token.map[0]; line < token.map[1]; line++)
				drop.add(line);
		}
		if (drop.size === 0) break;
		body = lines.filter((_, index) => !drop.has(index)).join("\n");
	}
	return head + body;
};

/** Minimal deterministic covering body: valid weave frontmatter + link-free prose. */
const synthesizePageBody = (
	siteId: string,
	page: SitemapPageEntry,
	placement: string,
	link: { url: string; anchor_text: string } | undefined,
): string =>
	[
		"---",
		"_schema_version: 2.0.0",
		`_weave_run_id: fixture-weave-${siteId}`,
		`_weaver_seed: ${sha256(`${siteId}|${page.slug}`).slice(0, 16)}`,
		"_weaver_skill_version: 1.0.0",
		`kind: ${page.page_kind}`,
		`meta_description: ${yamlString(`${page.display_title}.`)}`,
		"schema_payload_path: 02-schema/schema.json",
		`slug: ${page.slug}`,
		`title: ${yamlString(page.display_title)}`,
		`url_path: ${page.url_path}`,
		"---",
		"",
		`Fixture copy for ${page.display_title}.`,
		link === undefined ? "" : `\n${plannedLinkBlock(placement, link)}`,
		"",
	].join("\n");

/**
 * Reconcile copied weave bodies with the fresh sitemap and link plan so the
 * render inputs are consistent: every sitemap route gets a page, no page is
 * orphaned (CONTENT_ORPHANED), authored footers and stray client links are
 * stripped, and the plan's body-position client link is re-embedded on its
 * planned route so check-link-payload finds exactly one anchor there.
 */
function reconcileSiteContent(
	ctx: RunRoot,
	siteIds: string[],
	repairBodyH1s = true,
): void {
	for (const siteId of siteIds) {
		const siteRoot = siteRootOf(ctx, siteId);
		const pagesDir = join(siteRoot, "04-content", "pages");
		mkdirSync(pagesDir, { recursive: true });
		const sitemap = readJson<{ pages: SitemapPageEntry[] }>(
			join(siteRoot, "03-ia", "sitemap.json"),
		);
		const linkPlanPath = join(siteRoot, "04-content", "link-plan.json");
		const plan = existsSync(linkPlanPath)
			? readJson<{
					site_placement?: string;
					client_url?: string;
					pages?: LinkPlanPageEntry[];
				}>(linkPlanPath)
			: {};
		const placement = plan.site_placement ?? "";
		const clientHost =
			typeof plan.client_url === "string" && URL.canParse(plan.client_url)
				? new URL(plan.client_url).hostname
				: "";
		const plannedBody = new Map(
			(plan.pages ?? [])
				.filter(
					(
						page,
					): page is LinkPlanPageEntry & {
						client_link: NonNullable<LinkPlanPageEntry["client_link"]>;
					} => page.client_link?.position === "body",
				)
				.map((page) => [page.slug, page.client_link] as const),
		);
		const covered = new Set(sitemap.pages.map((page) => page.url_path));
		const kept = new Map<string, string>();
		for (const name of readdirSync(pagesDir)
			.filter((entry) => entry.endsWith(".md"))
			.sort()) {
			const file = join(pagesDir, name);
			const raw = readFileSync(file, "utf8");
			const urlPath = fmUrlPath(raw);
			if (urlPath === undefined || !covered.has(urlPath)) {
				rmSync(file);
				continue;
			}
			kept.set(urlPath, name);
			const stripped = stripAuthoredMarkup(raw, clientHost);
			const repaired = repairBodyH1s ? stripBodyH1s(stripped) : stripped;
			if (repaired !== raw) writeFileSync(file, repaired);
		}
		for (const page of sitemap.pages) {
			const link = plannedBody.get(page.slug);
			const name = kept.get(page.url_path);
			if (page.page_kind === "contact") {
				const briefsDir = join(siteRoot, "04-content", "briefs");
				const briefPath = join(briefsDir, `${page.slug}.json`);
				if (!existsSync(briefPath)) {
					mkdirSync(briefsDir, { recursive: true });
					writeFileSync(
						briefPath,
						JSON.stringify(
							{
								slug: page.slug,
								page_kind: "contact",
								contact_pair: page.contact_pair ?? { field_profile: "minimal", layout: "stacked" },
							},
							null,
							2,
						) + "\n",
					);
				}
			}
			if (name === undefined) {
				writeFileSync(
					join(pagesDir, `${page.slug}.md`),
					synthesizePageBody(siteId, page, placement, link),
				);
				continue;
			}
			if (link !== undefined) {
				const file = join(pagesDir, name);
				const current = readFileSync(file, "utf8");
				const embedded =
					placement === "rank" ? embedRankedClientLink(current, link) : null;
				writeFileSync(
					file,
					embedded === null
						? `${current}\n${plannedLinkBlock(placement, link)}`
						: embedded,
				);
			}
		}
	}
}

/**
 * Pooled renderers (<1.12.0) ignore nav_routes and emit nav = depth-0 +
 * sectionRoots only, so a site audited by check-reachability needs its home
 * page to link every sitemap route the chrome nav would otherwise leave
 * unreached. Applies appendSitePagesCoverage to each site's home page.
 * Opt-in per build: frozen renderer-expectation reproduction needs the
 * recorded inputs untouched (merge F4).
 */
export function coverSiteLinkGraph(ctx: RunRoot, siteIds: string[]): void {
	for (const siteId of siteIds) {
		const siteRoot = siteRootOf(ctx, siteId);
		const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
		if (!existsSync(sitemapPath)) continue;
		const sitemap = readJson<{ pages: SitemapPageEntry[] }>(sitemapPath);
		const pagesDir = join(siteRoot, "04-content", "pages");
		const homeName =
			readdirSync(pagesDir)
				.filter((entry) => entry.endsWith(".md"))
				.sort()
				.find(
					(entry) => fmUrlPath(readFileSync(join(pagesDir, entry), "utf8")) === "/",
				) ??
			`${sitemap.pages.find((page) => page.url_path === "/")?.slug ?? "home"}.md`;
		appendSitePagesCoverage(join(pagesDir, homeName), sitemap.pages, siteId);
	}
}

/**
 * Extend a home page file's trailing "## Site pages" list so every sitemap
 * url_path except home and not_found is linked once; routes already linked
 * anywhere in the file are skipped. Idempotent, safe to re-run after a
 * fixture step grafts or injects sitemap pages (check-reachability walks
 * rendered links). The heading and anchor text carry the site id so two
 * sites with the same display titles never repeat a unit (network-text
 * gate).
 */
export function appendSitePagesCoverage(
	homeFile: string,
	pages: { url_path: string; page_kind: string; display_title: string }[],
	siteId: string,
): void {
	const homeBody = readFileSync(homeFile, "utf8");
	const linked = new Set(
		[...homeBody.matchAll(/\]\((\/[^)\s]*)\)/g)].map(
			(match) => match[1].replace(/\/$/, "") || "/",
		),
	);
	const unlinked = pages.filter(
		(page) =>
			page.url_path !== "/" &&
			page.page_kind !== "not_found" &&
			!linked.has(page.url_path),
	);
	if (unlinked.length === 0) return;
	const heading = `## Site pages ${siteId}`;
	writeFileSync(
		homeFile,
		homeBody.replace(/\s+$/, "") +
			(homeBody.includes(heading) ? "\n" : `\n\n${heading}\n\n`) +
			unlinked
				.map((page) => `- [${page.display_title} ${siteId}](${page.url_path})`)
				.join("\n") +
			"\n",
	);
}

/** Build the fixture site inputs under ctx (init, providers, pools, plan, weave). */
export async function buildFixtureSites(
	ctx: RunRoot,
	realRepo: string,
	siteIds: string[],
	repairBodyH1s = true,
	coverReachability = true,
	cannedChrome = true,
): Promise<void> {
	mkdirSync(ctx.controlRoot, { recursive: true });
	mkdirSync(ctx.artifactRoot, { recursive: true });
	copyFileSync(
		join(realRepo, FIXTURE_REL, "control", "satellite-network-config.json"),
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	copyTree(
		join(realRepo, FIXTURE_REL, "00-network"),
		join(ctx.artifactRoot, "00-network"),
	);
	activateRunRoot(ctx);
	const upstream = await import(
		join(
			realRepo,
			".claude",
			"workspaces",
			"seo",
			"satellite-network",
			"test",
			"run-fixture-network.ts",
		)
	);
	const runCtx = {
		runRoot: ctx.runRoot,
		artifactRoot: ctx.artifactRoot,
		controlRoot: ctx.controlRoot,
		report: [],
	};
	await upstream.execNetworkInit(runCtx);
	await upstream.execProviderBuild(runCtx);
	await upstream.execPoolBuild(runCtx);
	await upstream.execNetworkPlan(runCtx);
	await upstream.execWeaveCopy(runCtx);
	// Chrome inputs are per-site renderer requirements, so cover every built
	// site (affected or not): prepare/render halt without them.
	const builtSites = readdirSync(ctx.artifactRoot)
		.filter(
			(name) =>
				name !== "00-network" &&
				existsSync(join(ctx.artifactRoot, name, "03-ia", "sitemap.json")),
		)
		.sort();
	// A committed package pins the contact profile it was authored against;
	// a fresh draw can land on another profile, so sites with a staged
	// package keep their seed sitemap's recorded pair exactly as an update
	// cycle would replay it. Runs before reconcileSiteContent so the
	// synthesized contact brief inherits the same pair.
	for (const siteId of builtSites) {
		const seedSitemapPath = join(
			realRepo,
			FIXTURE_REL,
			"homepage-chain",
			"seed",
			"sites",
			siteId,
			"03-ia",
			"sitemap.json",
		);
		if (!existsSync(seedSitemapPath)) continue;
		if (!existsSync(join(realRepo, FIXTURE_REL, "homepage-chain", "site-packages", siteId))) continue;
		const liveSitemapPath = join(siteRootOf(ctx, siteId), "03-ia", "sitemap.json");
		const live = readJson<{
			pages: { page_kind?: string; contact_pair?: { field_profile: string; layout: string } }[];
		}>(liveSitemapPath);
		const recorded = readJson<typeof live>(seedSitemapPath).pages.find(
			(page) => page.page_kind === "contact",
		)?.contact_pair;
		const page = live.pages.find((entry) => entry.page_kind === "contact");
		if (page === undefined || recorded === undefined) continue;
		page.contact_pair = recorded;
		writeFileSync(liveSitemapPath, `${JSON.stringify(live, null, 2)}\n`);
	}
	// Fresh sitemaps re-seed with the frozen hosting labels, so reconcile the
	// copied weave bodies against every built sitemap, not just affected sites.
	reconcileSiteContent(ctx, builtSites, repairBodyH1s);
	// Reachability coverage mutates rendered inputs, so callers reproducing
	// frozen output pass coverReachability=false (merge F4).
	if (coverReachability) coverSiteLinkGraph(ctx, builtSites);
	synthesizeBodyBindings(ctx, builtSites);
	// Canned chrome overwrites the recorded 04-content/chrome.json; a rerun
	// reproducing the recorded build's real inputs passes cannedChrome=false
	// (B-F5). The chrome plan is producer-synthesized, so it always lands.
	if (cannedChrome) canChrome(ctx, builtSites);
	canChromePlan(ctx, builtSites);
	// photo-gate-holds-reply: the fixture's normal post-gate state is a
	// schema-valid empty photos.json per built site — the photo gate answered
	// with no placements. Cases proving absence strip the file themselves.
	for (const siteId of builtSites) {
		const photosPath = join(siteRootOf(ctx, siteId), "06-images", "photos.json");
		if (existsSync(photosPath)) continue;
		mkdirSync(dirname(photosPath), { recursive: true });
		writeJson(photosPath, { _schema_version: "1.0.0", entries: [], _content_hashes: {} });
	}
}

const BODY_LINK_SENTINEL = "[[BODY_LINK_HOST]]";

interface WeaveManifestPage {
	slug: string;
	kind: string;
	generation?: { body_sha256?: string };
	links: { kind: string; anchor_text?: string; anchor_type?: string; target_url: string; position?: string }[];
	anchor_judgments_body_sha256?: string;
}

/**
 * Rebuild the review binding the real weave left: one bodies/<slug>.body.md
 * session body and one evidence generation hash per manifest page, with the
 * manifest's body_sha256 fields restamped over the reconciled page bytes.
 * The recorded manifest hash predates reconcile (fresh sitemap + link plan),
 * so stamping here is what makes the fixture a bound network; a client link
 * recorded in the manifest re-enters the body file as the sentinel, covering
 * the same transform path a real writer body took.
 */
export function synthesizeBodyBindings(ctx: RunRoot, siteIds: string[]): void {
	for (const siteId of siteIds) {
		const contentDir = join(siteRootOf(ctx, siteId), "04-content");
		const manifestPath = join(contentDir, "weave-manifest.json");
		if (!existsSync(manifestPath)) continue;
		const manifest = readJson<{ pages?: WeaveManifestPage[] }>(manifestPath);
		const pages = Array.isArray(manifest.pages) ? manifest.pages : [];
		for (const entry of pages) {
			const pagePath = join(contentDir, "pages", entry.slug + ".md");
			if (!existsSync(pagePath)) continue;
			const docBody = pageDocBody(pagePath);
			const clientLink = entry.links.find((link) => link.kind === "client");
			let sessionBody = docBody;
			if (clientLink !== undefined) {
				const emitted = `[${clientLink.anchor_text}](${clientLink.target_url})`;
				sessionBody = sessionBody.replace(emitted, BODY_LINK_SENTINEL);
			}
			mkdirSync(join(contentDir, "bodies"), { recursive: true });
			writeFileSync(
				join(contentDir, "bodies", `${entry.slug}.body.md`),
				sessionBody,
			);
			const hash = sha256("\n" + docBody.trimStart());
			entry.generation = {
				...(entry.generation ?? {}),
				body_sha256: hash,
			};
			entry.anchor_judgments_body_sha256 = hash;
			writeJson(join(contentDir, "evidence", `${entry.slug}.json`), {
				_schema_version: "1.0.0",
				slug: entry.slug,
				generation: {
					source: "session",
					session_id: "fixture-weave",
					tool_use_id: entry.slug,
					body_sha256: hash,
				},
			});
		}
		if (pages.length > 0) writeJson(manifestPath, manifest);
	}
}

// Body text of an assembled page file: frontmatter block through to EOF.
// Mirrors parseMarkdownDocument's slice; kept local so fixture synthesis needs
// no skill import.
function pageDocBody(pagePath: string): string {
	const raw = readFileSync(pagePath, "utf8").replace(/\r\n/g, "\n");
	const lines = raw.split("\n");
	if (lines[0] !== "---") return raw;
	const closeIndex = lines.findIndex((line, index) => index > 0 && line === "---");
	if (closeIndex < 0) return raw;
	return lines.slice(closeIndex + 1).join("\n");
}

/**
 * Can a minimal valid 04-content/chrome.json per fixture site so the renderer
 * and its freeze recording run green. nav_labels keys are the sitemap's U1
 * sectionRoots; labels are the root segment title-cased, fit to 22 chars so
 * frozen bundles that still parse the retired cap accept every fixture
 * (satellite-spread-copy: labelOf feeds old renderers, so it keeps their
 * legacy cap inlined). Every string embeds the site id so the canned chromes
 * never trip the audit's cross-site CHROME_COPY_REPEAT check.
 */
/** Write a minimal valid 04-content/home-display.json sidecar into a staged
 * site root (home-display-render D10): package renders since 1.16.0 require
 * it, so every test that stages a package site calls this. */
export function writeHomeDisplay(siteRoot: string, headline = "Staged home headline"): void {
	writeJson(join(siteRoot, "04-content", "home-display.json"), {
		schema_version: 1,
		headline: { text: headline, claims: [] },
		lines: [],
	});
}

export function canChrome(
	ctx: { artifactRoot: string },
	siteIds: string[],
): void {
	for (const siteId of siteIds) {
		const siteRoot = join(ctx.artifactRoot, siteId);
		const sitemap = readJson<{
			site_type: SiteType;
			pages: {
				url_path: string;
				page_kind: string;
				parent_url_path: string | null;
				noindex?: boolean;
			}[];
		}>(join(siteRoot, "03-ia", "sitemap.json"));
		const nav_routes = sectionRoots(sitemap.pages, sitemap.site_type).map(
			(root) => root.route,
		);
		const nav_labels = Object.fromEntries(
			nav_routes.map((route) => [route, labelOf(route, siteId)]),
		);
		writeJson(join(siteRoot, "04-content", "chrome.json"), {
			_schema_version: "1.0.0",
			site_id: siteId,
			nav_routes,
			nav_labels,
			menu_label: "Menu " + siteId,
			not_found: {
				heading: "Not found " + siteId,
				body: "Missing page copy for " + siteId + ".",
				return_link: "Return " + siteId,
			},
			footer_line: "Footer line for " + siteId + ".",
		});
	}
}

/**
 * Can a deterministic 03-ia/chrome-plan.json per fixture site: behaviours and
 * menus cycle pinned/pinned-bar/static and drawer/overlay/sheet by config
 * order so a fixture network exercises every combination. Affected or not,
 * every site gets one because the renderer reads it unconditionally.
 */
export function canChromePlan(
	ctx: { artifactRoot: string },
	siteIds: string[],
): void {
	const behaviours = ["pinned", "pinned-bar", "static"] as const;
	const menus = ["drawer", "overlay", "sheet"] as const;
	siteIds.forEach((siteId, index) => {
		writeJson(join(ctx.artifactRoot, siteId, "03-ia", "chrome-plan.json"), {
			_schema_version: "1.0.0",
			site_id: siteId,
			header_behaviour: behaviours[index % behaviours.length],
			mobile_menu: menus[index % menus.length],
		});
	});
}

/**
 * Nav label for a section-root route: the last segment title-cased, capped at
 * two words plus the site-id suffix so a fixture chrome never repeats a
 * sibling's label and stays under the old frozen bundles' 22-char parse cap
 * (the cap is retired in live validation; labelOf output still renders
 * through every frozen bundle).
 */
export function labelOf(route: string, siteId: string): string {
	const segment = route.split("/").filter(Boolean).pop() ?? route;
	const words = segment
		.split("-")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1));
	const legacyCap = 22;
	const budget = legacyCap - (siteId.length + 1);
	let label = "";
	for (const word of words) {
		const next = label === "" ? word : label + " " + word;
		if (next.length > budget || label.split(" ").length >= 2) break;
		label = next;
	}
	if (label === "") label = words.join(" ").slice(0, Math.max(budget, 0));
	return label === ""
		? siteId.slice(0, legacyCap)
		: label + " " + siteId;
}

/** Deterministic site_url for expectation renders (no ledger lookup needed). */
export function fixtureSiteUrl(siteId: string): string {
	return `https://${siteId}.fixture.test`;
}
