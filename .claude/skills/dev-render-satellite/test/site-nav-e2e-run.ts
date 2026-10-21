#!/usr/bin/env bun
/**
 * Child runner for site-nav-e2e.test.ts (brief U7 / plan D11). Builds a
 * ten-site fixture network (nine affected + one read-only peer) through the
 * real upstream producers, runs the real U1 planner twice (all-affected, then
 * nine-affected with the peer's recorded static+sheet plan reserving seats),
 * renders through the real frozen CURRENT_RENDERER bundle, captures through the real U4
 * capture on headless Chromium (blepsis), drives Playwright Chromium for
 * the interaction asserts (headless, trace on, video off), then runs the real
 * U5 rendered-review gate. Both named negatives close the run. Writes
 * result.json next to the run root.
 *
 * Usage: bun site-nav-e2e-run.ts <runRoot>
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  P1Result,
  P2Result,
  ReviewFinding,
  ReviewRegion,
  SiteReview,
} from "../../_shared/libraries/satellite-review-records";
import type { PageKind } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const NETWORK_ID = "fixture-network-2026-q1";
const FROZEN = "2026-05-10T12:00:00.000Z";
const FIXTURE_REL = join(
  ".claude", "workspaces", "seo", "satellite-network", "test", "fixture-network",
);
const FIXTURE_DIR = join(HERE, "fixtures", "site-nav");
const AFFECTED = ["site-1", "site-2", "site-3", "site-4", "site-5", "site-6", "site-8", "site-9", "site-10"];
const PEER = "site-7";
const ALL_SITES = [...AFFECTED, PEER];
/** Running renderer version from modules.json (bump-proof). */
const CURRENT_RENDERER = (
  JSON.parse(
    readFileSync(join(REPO, ".claude", "skills", "dev-render-satellite", "modules.json"), "utf8"),
  ) as { renderer_version: string }
).renderer_version;

const runRoot = resolve(process.argv[2] ?? mkdtempSync(join(tmpdir(), "site-nav-e2e-")));

interface Check { id: string; ok: boolean; detail: string }
const checks: Check[] = [];
const check = (id: string, ok: boolean, detail: string): void => {
  checks.push({ id, ok, detail });
  if (!ok) throw new Error("ASSERT " + id + ": " + detail);
};

const fctx = await import(join(REPO, ".claude", "skills", "dev-render-satellite", "test", "fixture-ctx.ts"));
const {
  makeRunRoot, linkOrSandboxClaude, siteRootOf,
  readJson, writeJson, sha256, patchLocalQaAuthors,
} = fctx as {
  makeRunRoot: (r: string) => Ctx;
  linkOrSandboxClaude: (ctx: Ctx, repo: string, copied: string[] | null) => void;
  siteRootOf: (ctx: Ctx, id: string) => string;
  readJson: <T>(p: string) => T;
  writeJson: (p: string, v: unknown) => void;
  sha256: (s: string | Uint8Array) => string;
  patchLocalQaAuthors: (ctx: Ctx, siteIds: string[], config: Record<string, unknown>) => void;
};
interface Ctx { runRoot: string; artifactRoot: string; controlRoot: string }

const { parseMarkdownDocument } = await import(join(REPO, ".claude", "skills", "write-satellite-content", "scripts", "content-weaver-contract.ts")) as {
  parseMarkdownDocument: (raw: string) => { body: string; frontmatter: Record<string, unknown> };
};

// ---------- stage 1: upstream chain, 10-site config ----------

mkdirSync(runRoot, { recursive: true });
const ctx = makeRunRoot(runRoot);
const siteRoot = (siteId: string) => siteRootOf(ctx, siteId);
linkOrSandboxClaude(ctx, REPO, null);
// dilutor-liveness: the audit probes manifest dilutor URLs over real HTTP with
// their origin rebased onto this loopback stub (AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN).
(await import(join(REPO, ".claude", "skills", "test-audit-satellite-network", "test", "dilutor-liveness-stub.ts"))).ensureDilutorLivenessStub();

const config = readJson<Record<string, unknown>>(join(REPO, FIXTURE_REL, "control", "satellite-network-config.json"));
const extraSites = readJson<Array<Record<string, unknown>>>(join(FIXTURE_DIR, "extra-sites.json"));
(config.sites as Array<Record<string, unknown>>).push(...extraSites);
// Real package size: the bundled config ships size 5; the ten-site network
// sets it explicitly. The schema binds site_type_distribution as a per-type
// cap, so it is rewritten to the actual ten-site counts.
(config.package as Record<string, unknown>).size = 10;
(config.strategy as Record<string, unknown>).site_type_distribution = {
  partner_business: 2, review_or_comparison: 2, info_or_blog: 4, local_qa: 2,
};
// Honest-header sizing (CURRENT_RENDERER): nav labels sit at the 22-char cap and
// items are nowrap + no-shrink, so a site whose section-root count exceeds its
// header row overflows for real. This key has no code path of its own; it only
// feeds configHash and thereby reseeds the seeded persona and sitemap draws.
// Offset 441 under the labeled-config hash gives every site a root count
// its row can hold: <=4 for the
// two shared-row variants (site-6 nav-minimal, site-7 brand-left) and <=6 for
// the own-row layouts (brand-center column and every pinned-bar nav row);
// site-8's wider persona font caps its brand-center row at 5 links.
// Drawn roots: site-1 4, site-4 6, site-6 4, site-7 4, site-8 5.
config.layout_variance_seed_offset = 441;

const obs = readJson<{ page_records: Array<Record<string, unknown>> }>(
  join(REPO, FIXTURE_REL, "00-network", "pool-observations.json"));
const extraA = readJson<Array<Record<string, unknown>>>(join(FIXTURE_DIR, "page-records-a.json"));
const extraB = readJson<Array<Record<string, unknown>>>(join(FIXTURE_DIR, "page-records-b.json"));
const extraC = readJson<Array<Record<string, unknown>>>(join(FIXTURE_DIR, "page-records-c.json"));
obs.page_records = [...obs.page_records, ...extraA, ...extraB, ...extraC];
const obsPath = join(ctx.artifactRoot, "00-network", "pool-observations.json");

mkdirSync(ctx.controlRoot, { recursive: true });
mkdirSync(join(ctx.artifactRoot, "00-network"), { recursive: true });
writeJson(join(ctx.controlRoot, "satellite-network-config.json"), config);
writeJson(obsPath, obs);
for (const name of ["citations.json", "operator-ranking.json", "provider-observations.json"]) {
  writeFileSync(join(ctx.artifactRoot, "00-network", name), readFileSync(join(REPO, FIXTURE_REL, "00-network", name)));
}

process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, ".spec");
process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = "12.4.0";
process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = "13.10";
process.chdir(ctx.runRoot);
const { resetRepoRootCache } = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "repo-paths", "index.ts")) as { resetRepoRootCache: () => void };
resetRepoRootCache();

const upstream = await import(join(REPO, ".claude", "workspaces", "seo", "satellite-network", "test", "run-fixture-network.ts"));
const upstreamCtx = { ...ctx, report: [] };
await upstream.execNetworkInit(upstreamCtx);
await upstream.execProviderBuild(upstreamCtx);
const pools = await import(join(REPO, ".claude", "skills", "arch-discover-providers", "scripts", "build-pools.ts"));
{
  const errs: string[] = [];
  const code = await pools.main(
    ["--network-config", join(ctx.controlRoot, "satellite-network-config.json"), "--observations", obsPath, "--output-dir", join(ctx.artifactRoot, "00-network")],
    () => {}, (c: string) => errs.push(c));
  check("pools", code === 0, errs.join(" ").slice(0, 300));
}

const plan = await import(join(REPO, ".claude", "skills", "arch-plan-satellite-network", "scripts", "network-plan.ts"));
// Fresh plans run fitted: seed the eligibility artifact bound to the staged
// inputs so the first plan draw succeeds.
const { writeAllEligible } = await import(join(REPO, ".claude", "skills", "arch-discover-providers", "test", "fit-helpers.ts"));
await writeAllEligible(join(ctx.controlRoot, "satellite-network-config.json"), join(ctx.artifactRoot, "00-network"), join(ctx.controlRoot, "ledger.json"), FROZEN);
const runPlan = () => plan.runPlan({
  config: join(ctx.controlRoot, "satellite-network-config.json"),
  controlRoot: ctx.controlRoot,
  artifactRoot: ctx.artifactRoot,
  now: FROZEN,
}) as Promise<unknown>;
await runPlan();
check("plan.upstream", true, "all-affected plan run completed");

const ledgerPath = join(ctx.controlRoot, "ledger.json");

// ---------- stage 2: peer-reservation plan run ----------

// Site-7 is the read-only peer: its recorded static+sheet chrome-plan (a
// fixture standing in for the deployed file) reserves one of the two N=10
// static seats and one sheet seat before the nine affected sites fill the rest.
writeJson(join(siteRoot(PEER), "03-ia", "chrome-plan.json"),
  readJson<Record<string, unknown>>(join(FIXTURE_DIR, "peer-chrome-plan.json")));

const openCycle = (siteIds: string[], cycleId: string): void => {
  const ledger = readJson<Record<string, unknown>>(ledgerPath) as { update_cycles?: unknown[] };
  ledger.update_cycles = [{
    cycle_id: cycleId,
    opened_at: FROZEN,
    sites: siteIds.map((site_id) => ({
      site_id,
      suggestions_sha256: sha256(cycleId + "|" + site_id),
      baseline_revision: sha256("rev|" + site_id),
      baseline_dist_tree_hash: sha256("dist|" + site_id),
      ideas: [],
      state: "open",
    })),
    gate_intent: null,
  }];
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
};
openCycle(AFFECTED, "cycle-u7");

await runPlan();
const EXPECTED_MIX: Record<string, { header_behaviour: string; mobile_menu: string }> = {
  "site-1": { header_behaviour: "static", mobile_menu: "drawer" },
  "site-2": { header_behaviour: "pinned", mobile_menu: "overlay" },
  "site-3": { header_behaviour: "pinned-bar", mobile_menu: "sheet" },
  "site-4": { header_behaviour: "pinned", mobile_menu: "drawer" },
  "site-5": { header_behaviour: "pinned-bar", mobile_menu: "overlay" },
  "site-6": { header_behaviour: "pinned", mobile_menu: "sheet" },
  "site-8": { header_behaviour: "pinned-bar", mobile_menu: "drawer" },
  "site-9": { header_behaviour: "pinned", mobile_menu: "overlay" },
  "site-10": { header_behaviour: "pinned-bar", mobile_menu: "drawer" },
  "site-7": { header_behaviour: "static", mobile_menu: "sheet" },
};
const chromePlanOf = (siteId: string) =>
  readJson<{ header_behaviour: string; mobile_menu: string }>(join(siteRoot(siteId), "03-ia", "chrome-plan.json"));
const mixes = { pinned: 0, "pinned-bar": 0, static: 0, drawer: 0, overlay: 0, sheet: 0 };
for (const siteId of ALL_SITES) {
  const got = chromePlanOf(siteId);
  const want = EXPECTED_MIX[siteId]!;
  check("plan.chrome:" + siteId,
    got.header_behaviour === want.header_behaviour && got.mobile_menu === want.mobile_menu,
    JSON.stringify(got) + " want " + JSON.stringify(want));
  mixes[got.header_behaviour as keyof typeof mixes] += 1;
  mixes[got.mobile_menu as keyof typeof mixes] += 1;
}
check("plan.mix", mixes.pinned === 4 && mixes["pinned-bar"] === 4 && mixes.static === 2
  && mixes.drawer === 4 && mixes.overlay === 3 && mixes.sheet === 3, JSON.stringify(mixes));

// ---------- stage 3: authored content, chrome.json, variants, tokens ----------

const SENTINEL: Record<string, string> = {
  "site-1": "Nimbar", "site-2": "Zellix", "site-3": "Quorva", "site-4": "Fennelbrook",
  "site-5": "Dorvale", "site-6": "Tarnwick", "site-8": "Solmere", "site-9": "Briskline",
  "site-10": "Cinderhold", "site-7": "Fernbrook",
};
const dossier = readJson<{ client: { name: string; website: string } }>(join(ctx.artifactRoot, "00-network", "providers.json"));
const clientUrl = new URL(dossier.client.website).href;

interface SitemapPage {
  url_path: string; slug: string; page_kind: string; parent_url_path: string | null;
  display_title?: string; depth: number; noindex?: boolean;
  contact_pair?: { field_profile: string; layout: string };
}
const sitemapOf = (siteId: string) =>
  readJson<{ site_type: string; pages: SitemapPage[] }>(join(siteRoot(siteId), "03-ia", "sitemap.json"));

// Post-plan allocation invariant: the real pair pool holds 16 entries, so all
// ten sites' contact pages draw a distinct field_profile:layout pair.
{
  const pairs = ALL_SITES.map((siteId) => {
    const contact = sitemapOf(siteId).pages.find((page) => page.page_kind === "contact")!;
    return siteId + "=" + contact.contact_pair!.field_profile + ":" + contact.contact_pair!.layout;
  });
  check("plan.contact_pairs_distinct", new Set(pairs.map((p) => p.split("=")[1])).size === ALL_SITES.length,
    JSON.stringify(pairs));
}

const slugWords = (slug: string) => slug.split("-").filter((w) => /^[a-z]+$/.test(w));
const bodyWord = (slug: string, index: number) => slugWords(slug)[index] ?? "notes";

// Deterministic lowercase bodies (same discipline as chrome-copy e2e: no
// digits, no capitals, no banned tokens). The last sitemap page is the
// capture's longest page: it gets three h2 sections so the anchor job finds
// an h2[id] target, plus extra paragraphs so the page scrolls.
function pageBody(siteId: string, page: SitemapPage, longest: boolean): string {
  const sent = SENTINEL[siteId]!.toLowerCase();
  const w0 = bodyWord(page.slug, 0);
  const w1 = bodyWord(page.slug, 1);
  const paras = [
    "the " + w0 + " notes cover routine " + sent + " upkeep for homes that need a steady hand. this " + w0 + " page keeps " + sent + " guidance short and practical.",
    "every " + w0 + " visit ends with a " + w1 + " checklist and plain " + sent + " next steps. small " + sent + " fixes stay ahead of the bigger " + w1 + " repairs.",
    "the " + w1 + " reminders stay brief so " + sent + " readers can act fast.",
  ];
  if (longest) {
    // The capture scrolls 1.5 viewports (1200px) and flags any h2 centre
    // under the pinned header band. Enough lead-in paragraphs place every
    // h2 below that band on a page tall enough that the scroll is not
    // clamped; the first h2 stays the anchor target.
    const lead = [];
    for (let i = 0; i < 28; i += 1) {
      lead.push("the " + w0 + " notes for " + sent + " visits cover plain checks, quiet fittings and steady upkeep that keep small " + w1 + " issues from becoming larger repairs. each note stays brief so the " + sent + " reader can act on it without digging.");
    }
    return [
      ...lead,
      "## " + sent + " " + w0 + " routines",
      "the " + sent + " " + w0 + " routine starts with a slow look at shutoff points and supply lines. " + paras[1],
      "a second pass covers " + w1 + " wear, quiet valves and the fittings most " + sent + " visits forget. each finding lands in the visit notes.",
      "## " + sent + " " + w1 + " checklist",
      "the checklist stays short: inspect, note, photograph, then decide. " + paras[2],
      "every " + w1 + " step repeats until the whole run reads clean.",
      "## " + sent + " seasonal review",
      "once a season the " + sent + " notes get a full re-read and the " + w0 + " plan shifts to match the weather.",
      "that is the whole " + w0 + " loop for " + sent + " homes.",
    ].join("\n\n") + "\n";
  }
  return paras.join("\n\n") + "\n";
}

function writePage(siteId: string, page: SitemapPage, longest: boolean): { bodyHash: string } {
  const title = page.display_title ?? page.slug.split("-").join(" ");
  const meta = (SENTINEL[siteId] + " guide to " + page.slug.replace(/-/g, " ") + ".").slice(0, 170);
  const body = pageBody(siteId, page, longest);
  const raw = "---\n" +
    "_schema_version: 2.0.0\n" +
    "_weave_run_id: fixture-weave-" + siteId + "\n" +
    "_weaver_seed: " + sha256(siteId + "|" + page.slug).slice(0, 16) + "\n" +
    "_weaver_skill_version: 1.0.0\n" +
    "slug: " + page.slug + "\n" +
    "kind: " + page.page_kind + "\n" +
    "url_path: " + page.url_path + "\n" +
    "title: " + JSON.stringify(title) + "\n" +
    "meta_description: " + JSON.stringify(meta) + "\n" +
    "schema_payload_path: 02-schema/schema.json\n" +
    "---\n\n" + body + "\n";
  const file = join(siteRoot(siteId), "04-content", "pages", page.slug + ".md");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, raw);
  // The session source the page was bound from (no client link in bodies).
  const bodyFile = join(siteRoot(siteId), "04-content", "bodies", page.slug + ".body.md");
  mkdirSync(dirname(bodyFile), { recursive: true });
  writeFileSync(bodyFile, body + "\n");
  return { bodyHash: sha256(parseMarkdownDocument(raw).body) };
}

for (const siteId of ALL_SITES) {
  const sm = sitemapOf(siteId);
  const longestSlug = sm.pages[sm.pages.length - 1]!.slug;
  const manifestPages: unknown[] = [];
  for (const page of sm.pages) {
    const { bodyHash } = writePage(siteId, page, page.slug === longestSlug);
    // The renderer joins a contact page's form pair from its brief; the brief
    // carries the planner-allocated pair from the sitemap entry.
    if (page.page_kind === "contact") {
      writeJson(join(siteRoot(siteId), "04-content", "briefs", page.slug + ".json"), {
        slug: page.slug,
        page_kind: "contact",
        contact_pair: page.contact_pair,
      });
    }
    manifestPages.push({
      slug: page.slug,
      kind: page.page_kind,
      generation: { source: "session", session_id: "e2e-session", tool_use_id: "e2e-tool", body_sha256: bodyHash },
      links: [],
      anchor_judgments_body_sha256: bodyHash,
    });
  }
  const contentDir = join(siteRoot(siteId), "04-content");
  writeJson(join(contentDir, "weave-manifest.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: manifestPages,
  });
  // Footer placement: the renderer owns the client link, so no authored
  // client-domain link appears in any page body.
  const planPath = join(contentDir, "link-plan.json");
  const planFile = readJson<Record<string, unknown>>(planPath);
  planFile.site_placement = "footer";
  planFile.pages = sm.pages.map((page) => ({
    slug: page.slug,
    page_kind: page.page_kind,
    client_link: {
      url: clientUrl,
      anchor_type: "branded",
      anchor_text: dossier.client.name,
      position: "footer",
    },
    cross_links: [],
  }));
  writeJson(planPath, planFile);
}

// chrome.json per site: nav labels are exactly 22 chars (the parse cap) so
// the desktop nav row stresses the one-row header; menu label, footer line
// and 404 copy embed the sentinel so cross-site chrome comparison stays clean.
const chromeLib = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "chrome-copy.ts"));
const { sectionRoots } = chromeLib as {
  sectionRoots: (pages: SitemapPage[], siteType: never) => { route: string; kind: string }[];
};
const ORDINAL = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const label22 = (sent: string, ord: string): string => {
  const base = sent + " " + ord;
  return base + " " + "x".repeat(Math.max(1, 22 - base.length - 1));
};
for (const siteId of ALL_SITES) {
  const sent = SENTINEL[siteId]!;
  const sm = sitemapOf(siteId);
  const roots = sectionRoots(sm.pages, sm.site_type as never);
  writeJson(join(siteRoot(siteId), "04-content", "chrome.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    nav_labels: Object.fromEntries(roots.map((root, index) => [root.route, label22(sent, ORDINAL[index]!)])),
    menu_label: sent + " Menu",
    not_found: {
      heading: sent + " page missing",
      body: "the " + sent.toLowerCase() + " link you followed points nowhere on this site.",
      return_link: "back to the " + sent.toLowerCase() + " front page",
    },
    footer_line: sent + " keeps every visit short.",
  });
}

// variant-assignment.json fixtures (source "fixture"): every affected
// variant appears at least once. The explicit per-site map puts the two
// shared-row variants on the lightest sites (offset 50 gives each <=4 roots);
// local_qa sites carry 5-6 structural roots and must sit on own-row layouts
// (brand-center column or a pinned-bar nav row).
const HEADER_VARIANTS = ["brand-left", "brand-center", "nav-minimal"] as const;
const HEADER_VARIANT_MAP: Record<string, (typeof HEADER_VARIANTS)[number]> = {
  "site-1": "brand-center",
  "site-2": "brand-center",
  "site-3": "nav-minimal",
  "site-4": "brand-center",
  "site-5": "nav-minimal",
  "site-6": "nav-minimal",
  "site-8": "brand-left",
  "site-9": "brand-center",
  "site-10": "nav-minimal",
  "site-7": "brand-left",
};
// Fixture assignments are protected (source "fixture"), so the pre-pass
// halts on any shared main or chrome pair inside one renderer version.
// Ten protected targets exceed one version's six-pair pools, so the
// fixture splits the fleet: sites 4, 6-10 carry planted build records on
// renderer 1.8.4 and resolve there, keeping every header_nav assignment
// verbatim; sites 1-3 and 5 stay on the current renderer. Each group
// holds distinct hero|columns and header_nav|footer pairs.
const OLDER_RENDERER = "1.8.4";
const OLDER_SITES = ["site-4", "site-6", "site-7", "site-8", "site-9", "site-10"];
const MAIN_PAIRS: Array<[string, string]> = [
  ["hero-lede", "single"],
  ["hero-lede", "two-col"],
  ["hero-split", "single"],
  ["hero-split", "two-col"],
  ["hero-plain", "single"],
  ["hero-plain", "two-col"],
];
// Chrome keys must differ per group: brand-left, brand-center and nav-minimal
// each pair with single-line and grid.
const CHROME_FOOTER_MAP: Record<string, "single-line" | "grid"> = {
  "site-1": "single-line",
  "site-2": "grid",
  "site-3": "single-line",
  "site-4": "single-line",
  "site-5": "grid",
  "site-6": "single-line",
  "site-7": "single-line",
  "site-8": "grid",
  "site-9": "grid",
  "site-10": "grid",
};
const writeRecord = (siteId: string, version: string): void => {
  writeJson(join(siteRoot(siteId), "07-build", "build-record.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    renderer_version: version,
    site_url: `https://${siteId}.fixture.test`,
    dist_tree_hash: sha256(siteId + "-dist"),
    input_hashes: Object.fromEntries(
      [
        "persona", "sitemap", "page_schema", "link_plan", "dilutors",
        "content", "weave_manifest", "tokens", "images", "variant_assignment",
        "chrome", "chrome_plan",
      ].map((key) => [key, sha256(siteId + "|" + key)]),
    ),
    built_at: FROZEN,
  });
};
OLDER_SITES.forEach((siteId) => {
  writeRecord(siteId, OLDER_RENDERER);
});
// Old-renderer sites need the favicon audit to ignore them at the
// comparison level only: archive their ledger rows like
// archiveUnrenderedHeldSites does for unrendered config sites. They still
// render and review; only the comparison held set narrows.
{
  const ledger = readJson<{ sites: Array<{ site_id: string; current_state: string }> }>(ledgerPath);
  for (const row of ledger.sites) {
    if (OLDER_SITES.includes(row.site_id)) row.current_state = "archived";
  }
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
}

// pinned-favicon-record: the 1.8.4 bundle emits a /favicon.png link, and the
// render rebuilds a pinned site's favicon only from a record. Seed one per
// old-renderer site so the rebuilt PNG satisfies the per-site icon-link
// audit; marks draw from SHAPES/ACCENTS in fixture order off the site's own
// brand letter.
{
  const catalog = await import(join(REPO, ".claude", "shared", "favicon-marks", "catalog.ts"));
  const draw = await import(join(REPO, ".claude", "shared", "favicon-marks", "draw.ts"));
  const ACCENTS = ["ring", "dot", "bar", "tick"] as const;
  for (const [index, siteId] of OLDER_SITES.entries()) {
    const shape = catalog.SHAPES[index % catalog.SHAPES.length]!;
    const accent = ACCENTS[index % ACCENTS.length]!;
    const letter = SENTINEL[siteId]!.slice(0, 1);
    const recipe = {
      catalog_version: "1.0.0",
      library_version: "1.0.0",
      size: 96,
      colors: { bg: "#f4f6f8", ink: "#36414c", accent: "#376103" },
      font_file: ".claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf",
      font_sha256: draw.faviconFontSha256(),
      sharp_version: draw.faviconToolVersions().sharp,
      libvips_version: draw.faviconToolVersions().libvips,
    };
    const svg = draw.drawFaviconSvg({ shape, accent, letter, recipe });
    const png = await draw.drawFaviconPng({ shape, accent, letter, recipe });
    writeJson(join(siteRoot(siteId), "07-build", "favicon-assignment.json"), {
      schema_version: "1.0.0",
      site_id: siteId,
      shape,
      accent,
      letter,
      mark_id: catalog.markId(shape, accent, letter),
      recipe,
      svg_sha256: sha256(svg),
      png_href: "/favicon.png",
      png_sha256: sha256(png),
      png_size: 96,
    });
  }
}
ALL_SITES.forEach((siteId) => {
  const onOlder = OLDER_SITES.includes(siteId);
  const groupIndex = ALL_SITES.filter(
    (id) => OLDER_SITES.includes(id) === onOlder,
  ).indexOf(siteId);
  const [hero, columns] = MAIN_PAIRS[groupIndex]!;
  writeJson(join(siteRoot(siteId), "07-build", "variant-assignment.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    renderer_version: onOlder ? OLDER_RENDERER : CURRENT_RENDERER,
    source: "fixture",
    slots: {
      header_nav: HEADER_VARIANT_MAP[siteId]!,
      hero,
      hierarchy: "standard",
      columns,
      footer: CHROME_FOOTER_MAP[siteId]!,
    },
  });
});

patchLocalQaAuthors(ctx, ALL_SITES, config);

const tokenGen = await import(join(REPO, ".claude", "skills", "design-create-design-system", "scripts", "generate-satellite-tokens.ts"));
for (const siteId of ALL_SITES) {
  const persona = readJson<Record<string, unknown>>(join(siteRoot(siteId), "01-persona", "persona.json"));
  const tokensDir = join(siteRoot(siteId), "05-design-system");
  mkdirSync(tokensDir, { recursive: true });
  writeFileSync(join(tokensDir, "tokens.yaml"), tokenGen.generateSatelliteTokens(persona));
}

// Recorded audit evidence (same replication as the render fixture runner):
// the sample is predicted from the sitemap because dist does not exist yet.
const slugForFile = (dist: string, filePath: string): string => {
  const rel = filePath.slice(dist.length + 1).replace(/\\/g, "/").replace(/\/index\.html$/, "").replace(/\.html$/, "");
  return rel === "index" || rel.length === 0 ? "index" : rel;
};
const predictedSampleFiles = (siteRootPath: string, sampleSize: number): string[] => {
  const dist = join(siteRootPath, "07-build", "dist");
  const sitemap = readJson<{ pages: Array<{ slug: string; url_path?: string; page_kind?: string }> }>(
    join(siteRootPath, "03-ia", "sitemap.json"));
  const entries = (sitemap.pages || [])
    .filter((page) => page.url_path !== undefined)
    .map((page) => {
      const route = page.url_path as string;
      const rel = route === "/" ? "index.html" : route.slice(1) + "/index.html";
      return { slug: page.slug, page_kind: page.page_kind ?? page.slug, route, file_path: join(dist, rel) };
    });
  const byKind = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
  }
  const home = entries.find((entry) => entry.route === "/" || entry.slug === "index" || entry.page_kind === "home");
  const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
    .filter((entry): entry is (typeof entries)[number] => entry !== undefined);
  const remaining = entries
    .filter((entry) => !required.some((r) => r.file_path === entry.file_path))
    .sort((left, right) => sha256(left.file_path).localeCompare(sha256(right.file_path)));
  return [...required, ...remaining].slice(0, sampleSize).map((entry) => entry.file_path);
};
const writeToolEvidence = (siteId: string): void => {
  const root = siteRoot(siteId);
  const dist = join(root, "07-build", "dist");
  const sampled = predictedSampleFiles(root, Number(config.lighthouse_sample_size_per_site ?? 6));
  const tokens = readFileSync(join(root, "05-design-system", "tokens.yaml"), "utf8");
  const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? "light";
  const schemes = themeMode === "both" ? ["light", "dark"] : [themeMode];
  const dir = join(runRoot, ".fixture-evidence", siteId);
  mkdirSync(dir, { recursive: true });
  writeJson(join(dir, "lighthouse.json"), {
    pages: sampled.map((f: string) => ({
      path: slugForFile(dist, f),
      scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 },
    })),
  });
  writeJson(join(dir, "contrast.json"), {
    pages: sampled.flatMap((f: string) => schemes.map((scheme) => ({
      path: slugForFile(dist, f), scheme,
      records: [{
        selector: ".text-role-body", excerpt: "sample text", foreground: "#1F2937",
        fontSizePx: 16, fontWeight: 400, opacity: 1,
        backgrounds: [{ selector: "body", color: "#FAF6EF", image: "none", opacity: 1 }],
      }],
    }))),
  });
  writeJson(join(dir, "exiftool.json"), { images: [] });
};
for (const siteId of ALL_SITES) writeToolEvidence(siteId);

// ---------- stage 4: render via the frozen bundle + audits ----------

const render = await import(join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "render-sites.ts"));
const renderOpts = {
  audit_evidence_dir: join(runRoot, ".fixture-evidence"),
  frozen_time_iso: FROZEN,
};
const summary1 = await render.renderSites(NETWORK_ID, ALL_SITES, renderOpts);
check("render.all", summary1.sites.length === 10 && summary1.comparisonStatus === "pass",
  JSON.stringify({ sites: summary1.sites.map((s: { siteId: string }) => s.siteId), comparison: summary1.comparisonStatus }));

const treeHashMod = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "tree-hash.ts"));
const distHash = (siteId: string) => treeHashMod.treeHash(join(siteRoot(siteId), "07-build", "dist"), []) as Promise<string>;
const firstHashes: Record<string, string> = {};
for (const siteId of ALL_SITES) firstHashes[siteId] = await distHash(siteId);
const peerLedgerBefore = JSON.stringify(readJson<{ phase_log: unknown[] }>(ledgerPath).phase_log.filter((e) => (e as Record<string, unknown>).site_id === PEER));

// Static dist asserts: every nav label present, the about route last in the
// first nav list, on the home page and every section-root page.
const aboutRouteOf = (siteId: string): string | null => {
  const page = sitemapOf(siteId).pages.find((p) => p.page_kind === "about" && p.parent_url_path === "/" && !p.noindex);
  return page ? page.url_path : null;
};
for (const siteId of ALL_SITES) {
  const sm = sitemapOf(siteId);
  const roots = sectionRoots(sm.pages, sm.site_type as never);
  const chrome = readJson<{ nav_labels: Record<string, string> }>(join(siteRoot(siteId), "04-content", "chrome.json"));
  const dist = join(siteRoot(siteId), "07-build", "dist");
  const files = ["index.html", ...roots.map((r) => r.route === "/" ? "index.html" : r.route.slice(1) + "/index.html")];
  for (const file of [...new Set(files)]) {
    const html = readFileSync(join(dist, file), "utf8");
    for (const root of roots) {
      const label = chrome.nav_labels[root.route];
      check("nav.label:" + siteId + ":" + file + ":" + root.route,
        label !== undefined && label.length === 22 && html.includes(">" + label + "<"),
        "label " + JSON.stringify(label) + " absent from " + file);
    }
    const navLists = [...html.matchAll(/<nav class="bg-surface-card"[^>]*><ul>([\s\S]*?)<\/ul><\/nav>/g)];
    const hrefs = navLists.length > 0
      ? [...navLists[0]![1]!.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
      : [];
    const about = aboutRouteOf(siteId);
    check("nav.about_last:" + siteId + ":" + file,
      about !== null && hrefs.length === roots.length && hrefs[hrefs.length - 1] === about,
      "about=" + String(about) + " hrefs=" + JSON.stringify(hrefs));
  }
}
{
  const assigned = AFFECTED.map((siteId) =>
    (readJson<{ slots: { header_nav: string } }>(join(siteRoot(siteId), "07-build", "variant-assignment.json"))).slots.header_nav);
  check("nav.variants", HEADER_VARIANTS.every((v) => assigned.includes(v)), assigned.join(","));
}

// ---------- stage 5: rerun determinism + peer read-only + stale ----------

// Bounded rerender (site-nav D4): determinism is proven on one site and the
// peer stays read-only; no whole-network renderSites run remains here.
const summary2 = await render.renderSites(NETWORK_ID, ["site-1"], renderOpts);
check("rerender.targets", summary2.sites.map((s: { siteId: string }) => s.siteId).join(",") === "site-1",
  "rerendered sites " + JSON.stringify(summary2.sites.map((s: { siteId: string }) => s.siteId)));
check("rerender.hash:site-1", (await distHash("site-1")) === firstHashes["site-1"], "site-1 dist hash drifted");
const peerLedgerAfter = JSON.stringify(readJson<{ phase_log: unknown[] }>(ledgerPath).phase_log.filter((e) => (e as Record<string, unknown>).site_id === PEER));
check("peer.readonly", (await distHash(PEER)) === firstHashes[PEER] && peerLedgerBefore === peerLedgerAfter, "site-7 touched");

const buildRecord = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "build-record.ts"));
const planPath2 = join(siteRoot("site-2"), "03-ia", "chrome-plan.json");
const plan2Raw = readFileSync(planPath2, "utf8");
const record2 = await buildRecord.parseBuildRecord(siteRoot("site-2"));
writeFileSync(planPath2, plan2Raw.replace('"mobile_menu": "overlay"', '"mobile_menu": "sheet"'));
let stale = await buildRecord.staleBuildInputs(siteRoot("site-2"), record2, record2.site_url) as string[];
check("stale.chrome_plan", stale.length === 1 && stale[0] === "chrome_plan", JSON.stringify(stale));
writeFileSync(planPath2, plan2Raw);
stale = await buildRecord.staleBuildInputs(siteRoot("site-2"), record2, record2.site_url) as string[];
check("stale.clean", stale.length === 0, JSON.stringify(stale));

// ---------- stage 6: focused nav capture over the network ----------

const pageMeasure = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "page-measure.mjs"));
const staticHttp = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "static-http.mjs"));

// Manifest conventions mirror satellite-site-capture without importing it
// (D1-D3): <slug>-<width>-<state>.json measured files under
// 08-review/capture, one manifest.json hash-bound by the review, no PNGs and
// no default page-set captures.
type CaptureState = "default" | "menu-open" | "scrolled" | "anchor" | "header";
interface ManifestCapture {
  width: number; height: number; state: CaptureState; measured_json: string;
}
interface Manifest { pages: Array<{ url_path: string; page_kind: string; captures: ManifestCapture[] }> }
interface NavJob {
  url_path: string; width: number; height: number; state: CaptureState; anchor_id: string | null;
}
const captureSlug = (urlPath: string): string =>
  urlPath === "/" ? "home" : urlPath === "/404" ? "404" : urlPath.slice(1).replace(/\//g, "-");
const pageDistFile = (urlPath: string): string =>
  urlPath === "/" ? "index.html" : urlPath === "/404" ? "404.html" : urlPath.slice(1) + "/index.html";

// Longest page = most post-frontmatter markdown bytes among sitemap pages;
// a page whose url_path is absent from the sitemap cannot have a dist route.
const FM_SPLIT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const longestSitemapPage = (siteId: string): SitemapPage | null => {
  const sitemap = sitemapOf(siteId);
  const inSitemap = new Set(sitemap.pages.map((page) => page.url_path));
  const pagesDir = join(siteRoot(siteId), "04-content", "pages");
  let best: SitemapPage | null = null;
  let bestBytes = -1;
  for (const name of readdirSync(pagesDir).filter((n) => n.endsWith(".md")).sort()) {
    const match = readFileSync(join(pagesDir, name), "utf8").match(FM_SPLIT);
    if (match === null) continue;
    const urlPath = /^url_path:\s*["']?([^"'\s]+)["']?\s*$/m.exec(match[1]!)?.[1];
    if (urlPath === undefined || !inSitemap.has(urlPath)) continue;
    const bytes = Buffer.byteLength(match[2]!);
    if (bytes > bestBytes) {
      best = sitemap.pages.find((page) => page.url_path === urlPath) ?? null;
      bestBytes = bytes;
    }
  }
  return best;
};

const manifests: Record<string, Manifest> = {};
const manifestPaths: Record<string, string> = {};
const measured = new Map<string, Record<string, unknown>>();
const measuredAt = (siteId: string, state: CaptureState, width: number): Record<string, unknown> =>
  measured.get(siteId + "|" + state + "|" + String(width))!;

// One isolated browser for all ten sites, one CDP browser context per site
// (site-nav D6): captures stay parallel because each blepsis op is a spawned
// subprocess, and contexts keep cookies, storage and service workers private
// per site.
let captureContexts = 0;
const captureBrowser = await pageMeasure.launchIsolatedBrowser();
try {
  await Promise.all(ALL_SITES.map(async (siteId) => {
    const root = siteRoot(siteId);
    const dist = join(root, "07-build", "dist");
    const captureDir = join(root, "08-review", "capture");
    mkdirSync(captureDir, { recursive: true });
    const caseBrowser = await pageMeasure.openCaseBrowser(captureBrowser);
    captureContexts += 1;
    const server = await staticHttp.serveStatic(dist, null);
    try {
      const sitemap = sitemapOf(siteId);
      const kindOf = (urlPath: string): string =>
        sitemap.pages.find((page) => page.url_path === urlPath)?.page_kind ?? "";
      const longest = longestSitemapPage(siteId);
      const jobs: NavJob[] = [
        { url_path: "/", width: 390, height: 844, state: "menu-open", anchor_id: null },
        { url_path: "/", width: 360, height: 800, state: "header", anchor_id: null },
        { url_path: "/", width: 390, height: 800, state: "header", anchor_id: null },
        { url_path: "/", width: 1440, height: 800, state: "header", anchor_id: null },
        { url_path: "/", width: 1024, height: 800, state: "header", anchor_id: null },
      ];
      if (longest !== null) {
        jobs.push({ url_path: longest.url_path, width: 1440, height: 800, state: "scrolled", anchor_id: null });
        const longestFile = join(dist, pageDistFile(longest.url_path));
        const anchorId = /<h2[^>]*\sid="([^"]+)"/.exec(readFileSync(longestFile, "utf8"))?.[1];
        if (anchorId !== undefined && anchorId !== null) {
          jobs.push({ url_path: longest.url_path, width: 1440, height: 800, state: "anchor", anchor_id: anchorId });
        }
      }
      const manifestPages: Manifest["pages"] = [];
      for (const job of jobs) {
        const stem = captureSlug(job.url_path) + "-" + String(job.width) + "-" + job.state;
        const measuredJson = stem + ".json";
        const requestsBefore = server.requests.length;
        const failedDelta = (): string[] =>
          server.requests.slice(requestsBefore)
            .filter((request: { status: number; path: string }) => request.status >= 400 && request.path !== job.url_path)
            .map((request: { path: string }) => request.path)
            .sort();
        const record: Record<string, unknown> = {
          url_path: job.url_path, width: job.width, height: job.height, state: job.state,
        };
        if (job.state === "menu-open") {
          record.menu_open = await pageMeasure.captureMenuOpen(caseBrowser, server.origin + job.url_path, job.width, job.height, null);
        } else if (job.state === "scrolled") {
          record.scrolled = await pageMeasure.captureScrolled(caseBrowser, server.origin + job.url_path, job.width, job.height, null);
        } else if (job.state === "anchor") {
          record.anchor = await pageMeasure.captureAnchor(caseBrowser, server.origin + job.url_path, job.anchor_id ?? "", job.width, job.height, null);
        } else {
          record.header_fit = job.width < 1024
            ? await pageMeasure.measurePhoneHeader(caseBrowser, server.origin + job.url_path, job.width, job.height, null)
            : await pageMeasure.measureHeaderFit(caseBrowser, server.origin + job.url_path, job.width, job.height, null);
          if (job.width === 1440) {
            // Page-level horizontal overflow on a fresh tab at the same
            // viewport: scrollWidth - clientWidth is what an over-wide
            // header actually trips; header_fit.overflow_px only compares
            // link rects to the header container.
            const tab = await pageMeasure.openPage(caseBrowser, server.origin + job.url_path);
            try {
              await pageMeasure.setViewport(caseBrowser, tab, 1440);
              record.overflow_x_px = await pageMeasure.evalOnPage(caseBrowser, tab,
                "JSON.stringify(document.documentElement.scrollWidth - document.documentElement.clientWidth)");
            } finally {
              await pageMeasure.closePage(caseBrowser, tab);
            }
          }
        }
        record.failed_requests = failedDelta();
        writeFileSync(join(captureDir, measuredJson), JSON.stringify(record, null, 2) + "\n");
        measured.set(siteId + "|" + job.state + "|" + String(job.width), record);
        const entry = manifestPages.find((page) => page.url_path === job.url_path);
        const captureEntry = { width: job.width, height: job.height, state: job.state, measured_json: measuredJson };
        if (entry === undefined) {
          manifestPages.push({ url_path: job.url_path, page_kind: kindOf(job.url_path), captures: [captureEntry] });
        } else {
          entry.captures.push(captureEntry);
        }
      }
      const manifest = {
        _schema_version: "1.0.0",
        site_id: siteId,
        build_record_hash: sha256(readFileSync(join(root, "07-build", "build-record.json"))),
        dist_tree_hash: await treeHashMod.treeHash(dist, []),
        pages: manifestPages,
      };
      const manifestPath = join(captureDir, "manifest.json");
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
      manifests[siteId] = manifest;
      manifestPaths[siteId] = manifestPath;
    } finally {
      try {
        await server.close();
      } finally {
        await pageMeasure.closeCaseBrowser(caseBrowser);
      }
    }
  }));
} finally {
  await pageMeasure.closeBrowser(captureBrowser);
}
check("browser.capture_launches", pageMeasure.launchStats.launches === 1,
  "launches=" + String(pageMeasure.launchStats.launches));
check("browser.capture_contexts", captureContexts === ALL_SITES.length,
  "contexts=" + String(captureContexts));
const manifestHash = (siteId: string) => sha256(readFileSync(manifestPaths[siteId]!));

for (const siteId of ALL_SITES) {
  const planEntry = chromePlanOf(siteId);
  // Sites pinned to the frozen 1.8.4 renderer cannot satisfy the new chrome
  // contract (their summary has no close affordance and the brand still
  // ellipsises). The capture contract still applies: the new fields must be
  // present so the staged review can judge the failure, which is exactly
  // what a real review cycle does to a published old-renderer site.
  const newChrome = !OLDER_SITES.includes(siteId);
  const menu = measuredAt(siteId, "menu-open", 390).menu_open as {
    open: boolean; controls: number; last_link_visible: boolean;
    closes?: { tap: { closed: boolean; focus_on_toggle: boolean } };
    js_off?: { opens: boolean; closes: boolean };
  };
  check("cap.menu_open:" + siteId, menu.open === true && menu.controls > 0 && menu.last_link_visible === true,
    JSON.stringify(menu));
  check("cap.menu_close:" + siteId,
    newChrome
      ? menu.closes?.tap.closed === true && menu.closes.tap.focus_on_toggle === true &&
        menu.js_off?.opens === true && menu.js_off.closes === true
      : menu.closes !== undefined && menu.js_off !== undefined,
    JSON.stringify({ closes: menu.closes, js_off: menu.js_off }));
  for (const width of [360, 390] as const) {
    const phoneFit = measuredAt(siteId, "header", width).header_fit as {
      brand_clipped: boolean; overflow_x_px: number; toggle_visible: boolean;
    };
    check("cap.header_" + String(width) + ":" + siteId,
      newChrome
        ? phoneFit.brand_clipped === false && phoneFit.overflow_x_px === 0 && phoneFit.toggle_visible === true
        : phoneFit.brand_clipped !== undefined && phoneFit.overflow_x_px !== undefined && phoneFit.toggle_visible !== undefined,
      JSON.stringify(phoneFit));
  }
  const fit1440 = measuredAt(siteId, "header", 1440).header_fit as { rows: number; overflow_px: number };
  check("cap.header_1440:" + siteId, fit1440.rows === 1 && fit1440.overflow_px === 0, JSON.stringify(fit1440));
  check("cap.overflow_x:" + siteId, measuredAt(siteId, "header", 1440).overflow_x_px === 0,
    "overflow_x_px=" + String(measuredAt(siteId, "header", 1440).overflow_x_px));
  const fit1024 = measuredAt(siteId, "header", 1024).header_fit as { rows: number; overflow_px: number };
  check("cap.header_1024:" + siteId, fit1024.rows === 0, JSON.stringify(fit1024));
  const scrolled = measuredAt(siteId, "scrolled", 1440).scrolled as { pinned_visible: boolean };
  const pinnedExpected = planEntry.header_behaviour !== "static";
  check("cap.scrolled:" + siteId, scrolled.pinned_visible === pinnedExpected,
    planEntry.header_behaviour + " " + JSON.stringify(scrolled));
  const anchorRecord = measured.get(siteId + "|anchor|1440");
  if (anchorRecord !== undefined) {
    const anchor = anchorRecord.anchor as { target_visible: boolean; covered_by_pinned: boolean };
    check("cap.anchor:" + siteId, anchor.target_visible === true && anchor.covered_by_pinned === false,
      JSON.stringify(anchor));
  }
}

// ---------- stage 7: Playwright interaction asserts ----------

const { chromium: playwrightChromium } = await import("@playwright/test") as { chromium: { launch: (o?: Record<string, unknown>) => Promise<ChromiumBrowser> } };
const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
interface ChromiumBrowser {
  newContext(o?: Record<string, unknown>): Promise<ChromiumContext>;
  close(): Promise<void>;
}
interface ChromiumContext {
  newPage(): Promise<ChromiumPage>;
  tracing: { start(o: Record<string, unknown>): Promise<void>; stop(o: Record<string, unknown>): Promise<void> };
  close(): Promise<void>;
}
interface ChromiumPage {
  goto(url: string): Promise<unknown>;
  click(sel: string): Promise<void>;
  keyboard: { press(key: string): Promise<void> };
  evaluate<T>(fn: () => T): Promise<T>;
  isVisible(sel: string): Promise<boolean>;
  getAttribute(sel: string, attr: string): Promise<string | null>;
  close(): Promise<void>;
}

// Playwright-managed Chromium (headless shell): no desktop binary, no
// desktop extensions, no user cache path named in test code. launchTestBrowser
// adds the browser-owner tags so a killed run leaves no browser behind.
// Every Playwright launch in this file goes through this chromium, so the
// check after the stage counts real launches, not call sites.
let pwLaunches = 0;
const chromium = {
  launch: (o?: Record<string, unknown>): Promise<ChromiumBrowser> => {
    pwLaunches += 1;
    return playwrightChromium.launch(o);
  },
};
const pw: ChromiumBrowser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
// Interaction traces are diagnostic: only a TAMDOMA_DIAGNOSTIC_RERUN=1 run records them.
const traceDir: string | null = process.env.TAMDOMA_DIAGNOSTIC_RERUN === "1" ? join(runRoot, "traces") : null;
if (traceDir !== null) mkdirSync(traceDir, { recursive: true });
try {
  // Per-site contexts and servers are independent, so the interaction passes
  // run in parallel on the one shared browser (same motive as the capture
  // pool: per-op process overhead dominates wall time).
  await Promise.all(ALL_SITES.map(async (siteId) => {
    const dist = join(siteRoot(siteId), "07-build", "dist");
    const server = await staticHttp.serveStatic(dist, null) as { origin: string; close(): Promise<void> };
    try {
      // Menu presentation at 1024 + open-menu Tab-walk + Escape refocus (JS on).
      const context = await pw.newContext({ viewport: { width: 1024, height: 800 } });
      if (traceDir !== null) await context.tracing.start({ screenshots: true, snapshots: true });
      try {
        const page = await context.newPage();
        await page.goto(server.origin + "/");
        const summaryVisible = await page.isVisible("details.site-menu > summary");
        await page.click("details.site-menu > summary");
        const openAttr = await page.getAttribute("details.site-menu", "open");
        check("ix.menu_open1024:" + siteId, summaryVisible && openAttr !== null,
          "summary=" + String(summaryVisible) + " open=" + String(openAttr));
        let reached = false;
        for (let i = 0; i < 40 && !reached; i += 1) {
          await page.keyboard.press("Tab");
          reached = await page.evaluate(() => {
            const links = document.querySelectorAll("details.site-menu nav a[href]");
            const last = links[links.length - 1];
            return !!last && document.activeElement === last;
          });
        }
        check("ix.tab_walk:" + siteId, reached, "last nav link not reached by Tab");
        await page.keyboard.press("Escape");
        const closed = await page.evaluate(() => {
          const menu = document.querySelector("details.site-menu");
          return menu !== null && menu.hasAttribute("open") === false
            && document.activeElement === menu.querySelector("summary");
        });
        check("ix.escape:" + siteId, closed, "menu did not close/refocus on Escape");
        await page.close();
      } finally {
        if (traceDir !== null) await context.tracing.stop({ path: join(traceDir, siteId + "-menu.zip") });
        await context.close();
      }
      // Menu opens with JS disabled (native details toggle).
      const noJs = await pw.newContext({ viewport: { width: 1024, height: 800 }, javaScriptEnabled: false });
      if (traceDir !== null) await noJs.tracing.start({ screenshots: true, snapshots: true });
      try {
        const page = await noJs.newPage();
        await page.goto(server.origin + "/");
        await page.click("details.site-menu > summary");
        const openAttr = await page.getAttribute("details.site-menu", "open");
        check("ix.jsoff:" + siteId, openAttr !== null, "menu failed to open without JS");
        await page.close();
      } finally {
        if (traceDir !== null) await noJs.tracing.stop({ path: join(traceDir, siteId + "-jsoff.zip") });
        await noJs.close();
      }
    } finally {
      await server.close();
    }
  }));
} finally {
  await pw.close();
}
check("browser.pw_launches", pwLaunches === 1, "launches=" + String(pwLaunches));

// ---------- stage 8: fixture reviews + real U5 gate ----------

const records = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "satellite-review-records.ts"));
const gate = await import(join(REPO, ".claude", "skills", "test-audit-satellite-network", "scripts", "verify-rendered-review.ts"));
const REGIONS: ReviewRegion[] = ["chrome", "main"];
const sitemapKinds: Record<string, string[]> = {};
for (const siteId of ALL_SITES) {
  sitemapKinds[siteId] = [...new Set(sitemapOf(siteId).pages.map((page) => page.page_kind))];
}
const failedSites = new Set<string>();
const writeReview = async (siteId: string, dropMenuOpen: boolean): Promise<void> => {
  const root = siteRoot(siteId);
  const manifest = manifests[siteId]!;
  const peers = ALL_SITES.filter((id) => id !== siteId);
  const findings: ReviewFinding[] = [];
  // Judge each measured tuple the way a reviewer would: every failure the
  // gate's own cross-check derives is a fail entry, so old-renderer sites
  // (whose published chrome cannot close from the toggle or keep the brand
  // whole) land honest chrome findings instead of a fabricated pass.
  const p1: P1Result[] = manifest.pages.flatMap((page) =>
    page.captures
      .filter((entry) => !(dropMenuOpen && entry.state === "menu-open"))
      .map((entry) => {
        // Peers are never judged: the gate exempts them from the measured
        // cross-check and halts on a failed peer review, so the peer's P1
        // is the same all-pass shape it always was.
        const measured = siteId === PEER ? {} : measuredAt(siteId, entry.state, entry.width) as Record<string, unknown>;
        const failures = siteId === PEER ? [] : gate.measuredStateFailures(entry.state, measured);
        if (failures.length > 0) {
          findings.push({
            kind: "chrome",
            field: entry.state === "menu-open" ? "menu_open" : "header_fit",
            failure: `${page.url_path}|${entry.width}|${entry.state}: ${failures.join("; ")}`,
          });
        }
        return {
          url_path: page.url_path,
          width: entry.width as P1Result["width"],
          state: entry.state,
          result: (failures.length === 0 ? "pass" : "fail") as "pass" | "fail",
          evidence: [{ capture_path: "08-review/capture/" + entry.measured_json, selector: null, note: "fixture capture" }],
        };
      }));
  if (findings.length > 0) failedSites.add(siteId);
  const p2: P2Result[] = peers.flatMap((peer) => sitemapKinds[siteId]!
    .filter((kind) => sitemapKinds[peer]!.includes(kind))
    .flatMap((kind) => REGIONS.map((region) => ({
      page_kind: kind as PageKind,
      region,
      result: "pass" as const,
      compared_with: [{ site_id: peer, capture_manifest_hash: manifestHash(peer) }],
      evidence: [{
        capture_path: "08-review/capture/" + manifest.pages[0]!.captures[0]!.measured_json,
        selector: null,
        note: "shared kind " + kind,
      }],
    }))));
  const review: SiteReview = {
    _schema_version: "1.0.0",
    site_id: siteId,
    build_record_hash: sha256(readFileSync(join(root, "07-build", "build-record.json"))),
    dist_tree_hash: await treeHashMod.treeHash(join(root, "07-build", "dist"), []),
    capture_manifest_hash: manifestHash(siteId),
    review_session_id: "site-nav-e2e-" + siteId,
    p1,
    p2,
    result: findings.length === 0 ? "pass" : "fail",
    findings,
  };
  await records.writeSiteReview(root, review);
};
for (const siteId of ALL_SITES) await writeReview(siteId, false);

const gateHandoffPath = join(runRoot, ".spec", "site-nav-e2e", "gate-handoff.json");
writeJson(gateHandoffPath, {
  $schema: "handoff-v1",
  id: "site-nav-e2e-gate",
  outputs: {
    report_dir: `seo/satellite-network/${NETWORK_ID}/08-review`,
    log_path: ".spec/site-nav-e2e/gate.log.json",
  },
});
const envelope = await gate.verifyRenderedReview(NETWORK_ID, gateHandoffPath) as {
  repairs: Array<{ unit_id: string; kind: string }>;
  review_results: unknown[];
};
// Measured failures on old-renderer sites must surface as chrome repairs,
// one per failed site, judged by the same cross-check that wrote them.
const expectedRepairs = [...failedSites].map((siteId) => siteId + "/chrome").sort();
const gotRepairs = envelope.repairs.map((repair) => repair.unit_id).sort();
check("gate.pass", envelope.review_results.length === 10 &&
  JSON.stringify(gotRepairs) === JSON.stringify(expectedRepairs) &&
  envelope.repairs.every((repair) => repair.kind === "chrome"),
  JSON.stringify({ repairs: gotRepairs, expected: expectedRepairs, reviews: envelope.review_results.length }));
check("gate.envelope", existsSync(join(ctx.artifactRoot, "08-review", "repairs.json")), "repairs.json missing");

// Negative 2: a review without a menu-open P1 entry halts the gate.
const reviewPath1 = join(siteRoot("site-1"), "08-review", "site-review.json");
const review1Raw = readFileSync(reviewPath1, "utf8");
await writeReview("site-1", true);
let gateCode = "";
let gateMessage = "";
try {
  await gate.verifyRenderedReview(NETWORK_ID, gateHandoffPath);
  gateCode = "NO_HALT";
} catch (error) {
  gateCode = /REVIEW_MENU_EVIDENCE_MISSING/.test((error as Error).message) ? "REVIEW_MENU_EVIDENCE_MISSING" : "OTHER";
  gateMessage = (error as Error).message;
}
writeFileSync(reviewPath1, review1Raw);
check("neg.menu_evidence", gateCode === "REVIEW_MENU_EVIDENCE_MISSING" && gateMessage.includes("site-1"),
  gateCode + " " + gateMessage.slice(0, 200));

// Negative 1: peer set exceeding a quota halts planChrome. The cycle narrows
// to sites 1-3; sites 4, 5, 6, 7, 8, 9 and 10 become peers whose recorded
// plans all hold sheet (the N=10 sheet quota is 3). Header reservations stay
// inside their quotas.
openCycle(["site-1", "site-2", "site-3"], "cycle-u7-neg");
for (const siteId of ["site-4", "site-5", "site-6", "site-7", "site-8", "site-9", "site-10"]) {
  const p = chromePlanOf(siteId);
  writeJson(join(siteRoot(siteId), "03-ia", "chrome-plan.json"), {
    _schema_version: "1.0.0", site_id: siteId,
    header_behaviour: p.header_behaviour, mobile_menu: "sheet",
  });
}
let mixCode = "";
let mixMessage = "";
try {
  await runPlan();
  mixCode = "NO_HALT";
} catch (error) {
  const err = error as { code?: string; message?: string };
  mixCode = err.code ?? "OTHER";
  mixMessage = String(err.message ?? error);
}
check("neg.chrome_mix", mixCode === "CHROME_MIX_IMPOSSIBLE" && mixMessage.includes("sheet") && mixMessage.includes("site-4"),
  mixCode + " " + mixMessage.slice(0, 300));

writeJson(join(runRoot, "result.json"), { ok: checks.every((c) => c.ok), checks, runRoot });
console.log("RUNROOT " + runRoot);
console.log("checks " + checks.length + " all_pass=" + checks.every((c) => c.ok));
