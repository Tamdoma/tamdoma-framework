#!/usr/bin/env bun
/**
 * Child runner for chrome-copy-e2e.test.ts. Builds a run root with the real
 * upstream producers (init, providers, pools, plan), materializes authored
 * 04-content itself, then runs the real content-verify gate, the real frozen
 * renderer pipeline, the audit comparison, the repair lane (emit -> batch-lane
 * -> inject-context) and the three negative cases. Writes result.json.
 *
 * Usage: bun chrome-copy-e2e-run.ts <runRoot>
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const NETWORK_ID = "fixture-network-2026-q1";
const FROZEN = "2026-05-10T12:00:00.000Z";
const FIXTURE_REL = join(
  ".claude", "workspaces", "seo", "satellite-network", "test", "fixture-network",
);
const SITES = ["site-1", "site-2", "site-3", "site-4", "site-5"];
const PEER = "site-5";
/** Running renderer version from the skill's modules.json (bump-proof literals). */
const CURRENT_RENDERER = (
  JSON.parse(
    readFileSync(
      join(REPO, ".claude", "skills", "dev-render-satellite", "modules.json"),
      "utf8",
    ),
  ) as { renderer_version: string }
).renderer_version;

const runRoot = resolve(process.argv[2] ?? mkdtempSync(join(tmpdir(), "chrome-copy-e2e-")));

interface Check { id: string; ok: boolean; detail: string }
const checks: Check[] = [];
const rec = (id: string, ok: boolean, detail: string): void => {
  checks.push({ id, ok, detail });
};
const check = (id: string, ok: boolean, detail: string): void => {
  rec(id, ok, detail);
  if (!ok) throw new Error("ASSERT " + id + ": " + detail);
};

const fctx = await import(join(REPO, ".claude", "skills", "dev-render-satellite", "test", "fixture-ctx.ts"));
const {
  makeRunRoot, linkOrSandboxClaude, siteRootOf,
  readJson, writeJson, sha256,
} = fctx as {
  makeRunRoot: (r: string) => Ctx;
  linkOrSandboxClaude: (ctx: Ctx, repo: string, copied: string[] | null) => void;
  siteRootOf: (ctx: Ctx, id: string) => string;
  readJson: <T>(p: string) => T;
  writeJson: (p: string, v: unknown) => void;
  sha256: (s: string | Uint8Array) => string;
};
interface Ctx { runRoot: string; artifactRoot: string; controlRoot: string }
const readFileCopy = (src: string, dst: string): void => {
  writeFileSync(dst, readFileSync(src));
};

// ---------- stage 1: upstream chain with a 5-site config ----------

mkdirSync(runRoot, { recursive: true });
spawnSync("git", ["init", "-q", "."], { cwd: runRoot });
const ctx = makeRunRoot(runRoot);
linkOrSandboxClaude(ctx, REPO, null);
// dilutor-liveness: the audit probes manifest dilutor URLs over real HTTP with
// their origin rebased onto this loopback stub (AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN).
(await import(join(REPO, ".claude", "skills", "test-audit-satellite-network", "test", "dilutor-liveness-stub.ts"))).ensureDilutorLivenessStub();

const fixtureDir = join(REPO, ".claude", "skills", "dev-render-satellite", "test", "fixtures", "chrome-copy-e2e");
const config = readJson<Record<string, unknown>>(join(REPO, FIXTURE_REL, "control", "satellite-network-config.json")) as {
  sites: Array<Record<string, unknown>>;
};
const peerEntry = readJson<Record<string, unknown>>(join(fixtureDir, "peer-site.json"));
const extraRecords = readJson<Array<Record<string, unknown>>>(join(fixtureDir, "extra-page-records.json"));
config.sites.push(peerEntry);

mkdirSync(ctx.controlRoot, { recursive: true });
mkdirSync(join(ctx.artifactRoot, "00-network"), { recursive: true });
writeJson(join(ctx.controlRoot, "satellite-network-config.json"), config);

const obs = readJson<Record<string, unknown>>(join(REPO, FIXTURE_REL, "00-network", "pool-observations.json")) as {
  page_records: Array<Record<string, unknown>>;
};
obs.page_records = [...obs.page_records, ...extraRecords];
const obsPath = join(ctx.artifactRoot, "00-network", "pool-observations.json");
writeJson(obsPath, obs);
for (const name of ["citations.json", "operator-ranking.json", "provider-observations.json"]) {
  const src = join(REPO, FIXTURE_REL, "00-network", name);
  readFileCopy(src, join(ctx.artifactRoot, "00-network", name));
}

process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, ".spec");
process.chdir(ctx.runRoot);
process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = "12.4.0";
process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = "13.10";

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
// execNetworkPlan runs the real facts stage (freeze + --check): stage a
// seeded capture and judgments covering this runner's actual five-site draw
// through the producer's preview contract, like fit-helpers' seeded facts.
const factsMod = await import(join(REPO, ".claude", "skills", "arch-discover-providers", "scripts", "topic-facts.ts"));
const net00 = join(ctx.artifactRoot, "00-network");
const factsConfig = join(ctx.controlRoot, "satellite-network-config.json");
const factsInputPath = join(runRoot, "facts-input.json");
{
  const errs: string[] = [];
  const code = await factsMod.main(
    ["--preview", "--network-config", factsConfig, "--output-dir", net00, "--out", factsInputPath],
    () => {}, (c: string) => errs.push(c));
  check("facts.preview", code === 0, errs.join(" ").slice(0, 300));
}
const factsInput = readJson<{
  citations: Array<{ url: string }>;
  topic_pages: Array<{ site_id: string; slug: string }>;
}>(factsInputPath);
const factsCitation = factsInput.citations[0];
check("facts.citations", factsCitation !== undefined, "no citations to source facts from");
const SEEDED_EXCERPT = "Seeded fixture fact text.";
mkdirSync(join(net00, "captures"), { recursive: true });
writeJson(
  join(net00, "captures", factsMod.captureFileName(factsCitation.url)),
  factsMod.buildCaptureRecord({ url: factsCitation.url, final_url: factsCitation.url, status: 200, captured_at: FROZEN, text: (SEEDED_EXCERPT + " ").repeat(80) }),
);
writeJson(join(net00, "topic-facts-judgments.json"), {
  pages: factsInput.topic_pages.map((page) => ({
    site_id: page.site_id,
    slug: page.slug,
    facts: [{ excerpt: SEEDED_EXCERPT, source_url: factsCitation.url }],
  })),
});

await upstream.execNetworkPlan(upstreamCtx);

const ledgerPath = join(ctx.controlRoot, "ledger.json");
const artifactRoot = ctx.artifactRoot;
const siteRoot = (siteId: string) => join(artifactRoot, siteId);

// ---------- stage 2: authored content ----------

const contract = await import(join(REPO, ".claude", "skills", "write-satellite-content", "scripts", "content-weaver-contract.ts"));
const { parseMarkdownDocument } = contract as { parseMarkdownDocument: (raw: string) => { body: string; frontmatter: Record<string, unknown> } };

const SENTINEL: Record<string, string> = {
  "site-1": "Nimbar", "site-2": "Zellix", "site-3": "Quorva", "site-4": "Fennelbrook", "site-5": "Dorvale",
};
const ORDINAL = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const dossier = readJson<{ client: { name: string; website: string } }>(join(artifactRoot, "00-network", "providers.json"));
const clientUrl = new URL(dossier.client.website).href;

interface SitemapPage {
  url_path: string; slug: string; page_kind: string; parent_url_path: string | null;
  display_title?: string; depth: number; noindex?: boolean;
}
const sitemapOf = (siteId: string) =>
  readJson<{ site_type: string; pages: SitemapPage[] }>(join(siteRoot(siteId), "03-ia", "sitemap.json"));

const slugWords = (slug: string) => slug.split("-").filter((w) => /^[a-z]+$/.test(w));
const bodyWord = (slug: string, index: number) => slugWords(slug)[index] ?? "notes";

// Deterministic lowercase bodies. No digits (claim bindings need dossier
// numbers), no capitalized prose (proper-noun scans), no banned tokens. Every
// sentence carries a slug word so about pages never repeat across sites.
function pageBody(siteId: string, page: SitemapPage, withBodyCta: boolean, children: SitemapPage[]): string {
  const sent = SENTINEL[siteId]!.toLowerCase();
  const w0 = bodyWord(page.slug, 0);
  const w1 = bodyWord(page.slug, 1);
  const kindNote =
    page.page_kind === "topn_list" || page.page_kind === "comparison"
      ? "our methodology here scores entries on Google rating " + w0 + " fit for " + sent + " readers."
      : page.page_kind === "question_detail"
        ? "the " + sent + " crew answers this " + w0 + " question the same way on every call."
        : "this " + w0 + " page keeps " + sent + " guidance short and practical.";
  const paras = [
    "the " + w0 + " notes cover routine " + sent + " upkeep for homes that need a steady hand. " + kindNote,
    "every " + w0 + " visit ends with a " + w1 + " checklist and plain " + sent + " next steps. small " + sent + " fixes stay ahead of the bigger " + w1 + " repairs.",
    "the " + w1 + " reminders stay brief so " + sent + " readers can act fast.",
  ];
  // Hub kinds must link every sitemap child (hub_child_link_missing); each
  // sentence keeps the site's sentinel word so cross-site repeats stay clean.
  for (const child of children) {
    paras.push("the " + w0 + " hub keeps " + sent + " readers pointed at [" + child.slug.replace(/-/g, " ") + "](" + child.url_path + ").");
  }
  if (withBodyCta) {
    paras.splice(2, 0,
      "when the job needs a licensed crew we point readers to [" + dossier.client.name + "](" + clientUrl + ") for scheduling. the " + w0 + " page keeps that referral separate from the " + sent + " notes.");
  }
  return paras.join("\n\n") + "\n";
}

function writePage(siteId: string, page: SitemapPage, withBodyCta: boolean, children: SitemapPage[]): { bodyHash: string; judgments: unknown[]; links: unknown[] } {
  const title = page.display_title ?? page.slug.split("-").join(" ");
  const meta = (SENTINEL[siteId] + " guide to " + page.slug.replace(/-/g, " ") + ".").slice(0, 170);
  const body = pageBody(siteId, page, withBodyCta, children);
  const raw = "---\n" +
    "slug: " + page.slug + "\n" +
    "kind: " + page.page_kind + "\n" +
    "url_path: " + page.url_path + "\n" +
    "title: " + JSON.stringify(title) + "\n" +
    "meta_description: " + JSON.stringify(meta) + "\n" +
    "---\n\n" + body + "\n";
  const file = join(siteRoot(siteId), "04-content", "pages", page.slug + ".md");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, raw);
  const parsed = parseMarkdownDocument(raw);
  const bodyHash = sha256(parsed.body);
  // The session source this page was bound from: the authored body with the
  // emitted client link restored to the writer's sentinel on CTA pages.
  const sessionBody = withBodyCta
    ? body.replace(`[${dossier.client.name}](${clientUrl})`, "[[BODY_LINK_HOST]]") + "\n"
    : body + "\n";
  const bodyFile = join(siteRoot(siteId), "04-content", "bodies", page.slug + ".body.md");
  mkdirSync(dirname(bodyFile), { recursive: true });
  writeFileSync(bodyFile, sessionBody);
  const judgments = [
    ...(withBodyCta
      ? [{ anchor_text: dossier.client.name, target_url: clientUrl, verdict: "YES", rationale: "client link fits this page", session_id: "e2e-session", tool_use_id: "e2e-tool" }]
      : []),
    ...children.map((child) => ({ anchor_text: child.slug.replace(/-/g, " "), target_url: child.url_path, verdict: "YES", rationale: "sitemap child link fits this hub", session_id: "e2e-session", tool_use_id: "e2e-tool" })),
  ];
  const links = withBodyCta
    ? [{ kind: "client", anchor_text: dossier.client.name, anchor_type: "branded", target_url: clientUrl, position: "body" }]
    : [];
  const evidence = {
    slug: page.slug,
    meta_description: meta,
    generation: { source: "session", session_id: "e2e-session", tool_use_id: "e2e-tool", body_sha256: bodyHash },
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: judgments,
    claim_bindings: [],
    refusals: [],
  };
  const evPath = join(siteRoot(siteId), "04-content", "evidence", page.slug + ".json");
  mkdirSync(dirname(evPath), { recursive: true });
  writeJson(evPath, evidence);
  return { bodyHash, judgments, links };
}

const qaCtaCount = (pages: SitemapPage[]): number => {
  const q = pages.filter((p) => p.page_kind === "question_detail").length;
  const density = Number((config.link_payload_config as Record<string, unknown>)?.qa_client_cta_density ?? 0);
  return Math.round(density * q);
};

for (const siteId of SITES) {
  const sm = sitemapOf(siteId);
  const qPages = sm.pages.filter((p) => p.page_kind === "question_detail").sort((a, b) => a.slug.localeCompare(b.slug));
  const ctaSlugs = new Set(qPages.slice(0, qaCtaCount(sm.pages)).map((p) => p.slug));
  const manifestPages: unknown[] = [];
  const planPages: unknown[] = [];
  for (const page of sm.pages) {
    const withCta = ctaSlugs.has(page.slug);
    const children = (page.page_kind === "topic_hub" || page.page_kind === "topic_cluster")
      ? sm.pages.filter((p) => p.parent_url_path === page.url_path)
      : [];
    const { bodyHash, judgments, links } = writePage(siteId, page, withCta, children);
    if (page.page_kind === 'contact') {
      const briefDir = join(siteRoot(siteId), '04-content', 'briefs');
      mkdirSync(briefDir, { recursive: true });
      writeJson(join(briefDir, page.slug + '.json'), {
        slug: page.slug,
        page_kind: 'contact',
        contact_pair: { field_profile: 'minimal', layout: 'stacked' },
      });
    }
    manifestPages.push({
      slug: page.slug,
      kind: page.page_kind,
      generation: { source: "session", session_id: "e2e-session", tool_use_id: "e2e-tool", body_sha256: bodyHash },
      links,
      anchor_judgments_body_sha256: bodyHash,
      anchor_judgments: judgments,
    });
    planPages.push({
      slug: page.slug,
      page_kind: page.page_kind,
      client_link: {
        url: clientUrl,
        anchor_type: "branded",
        anchor_text: dossier.client.name,
        position: withCta ? "body" : "footer",
      },
      cross_links: [],
      ...(withCta ? { qa_client_cta: true } : {}),
    });
  }
  const contentDir = join(siteRoot(siteId), "04-content");
  writeJson(join(contentDir, "weave-manifest.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: manifestPages,
  });
  const planPath = join(contentDir, "link-plan.json");
  const plan = readJson<Record<string, unknown>>(planPath);
  // Footer placement: the renderer owns the client link, so no authored
  // client-domain link may appear in any page body (D10 authored checks).
  plan.site_placement = "footer";
  plan.pages = planPages;
  writeJson(planPath, plan);
}

// ---------- chrome.json: one sentinel string set per site ----------

const chromeLib = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "chrome-copy.ts"));
const { sectionRoots } = chromeLib as {
  sectionRoots: (pages: SitemapPage[], siteType: never) => { route: string; kind: string }[];
};

const chromeFor = (siteId: string): Record<string, unknown> => {
  const sent = SENTINEL[siteId]!;
  const sm = sitemapOf(siteId);
  const roots = sectionRoots(sm.pages, sm.site_type as never);
  return {
    _schema_version: "1.0.0",
    site_id: siteId,
    nav_labels: Object.fromEntries(roots.map((root, index) => [root.route, sent + " " + ORDINAL[index]])),
    menu_label: sent + " menu",
    not_found: {
      heading: sent + " page missing",
      body: "the " + sent.toLowerCase() + " link you followed points nowhere on this site.",
      return_link: "back to the " + sent.toLowerCase() + " front page",
    },
    footer_line: sent + " keeps every visit short.",
    ...(siteId === "site-2" ? { strapline: sent + " notes for every visit" } : {}),
  };
};
for (const siteId of SITES) {
  writeJson(join(siteRoot(siteId), "04-content", "chrome.json"), chromeFor(siteId));
}

// 03-ia/chrome-plan.json per site (D1): the renderer halts without it once a
// chrome-plan-aware bundle ships; behaviours and menus rotate deterministically.
const CHROME_BEHAVIOURS = ["pinned", "pinned-bar", "static"] as const;
const CHROME_MENUS = ["drawer", "overlay", "sheet"] as const;
SITES.forEach((siteId, index) => {
  writeJson(join(siteRoot(siteId), "03-ia", "chrome-plan.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    header_behaviour: index === SITES.length - 1 ? "static" : CHROME_BEHAVIOURS[index % 2],
    mobile_menu: CHROME_MENUS[index % CHROME_MENUS.length],
  });
});

// ---------- stage 3: variant fixtures, tokens, evidence, cycle ----------

// Fixture assignments are protected (source "fixture"), so the pre-pass
// halts on any shared main or chrome pair. Five sites take five distinct
// pairs of each.
const FIXTURE_PAIRS = [
  { header_nav: "brand-left", footer: "single-line", hero: "hero-lede", columns: "single" },
  { header_nav: "brand-left", footer: "grid", hero: "hero-lede", columns: "two-col" },
  { header_nav: "brand-center", footer: "single-line", hero: "hero-split", columns: "single" },
  { header_nav: "brand-center", footer: "grid", hero: "hero-split", columns: "two-col" },
  { header_nav: "nav-minimal", footer: "single-line", hero: "hero-plain", columns: "single" },
] as const;
SITES.forEach((siteId, index) => {
  const pair = FIXTURE_PAIRS[index]!;
  writeJson(join(siteRoot(siteId), "07-build", "variant-assignment.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    renderer_version: CURRENT_RENDERER,
    source: "fixture",
    slots: { header_nav: pair.header_nav, hero: pair.hero, hierarchy: "standard", columns: pair.columns, footer: pair.footer },
  });
});

const tokenGen = await import(join(REPO, ".claude", "skills", "design-create-design-system", "scripts", "generate-satellite-tokens.ts"));
const auditCore = await import(join(REPO, ".claude", "skills", "test-audit-satellite-network", "scripts", "audit-core.ts"));
const cfg = readJson<Record<string, unknown>>(join(ctx.controlRoot, "satellite-network-config.json"));

const slugForFile = (dist: string, filePath: string): string => {
  const rel = filePath.slice(dist.length + 1).replace(/\\/g, "/").replace(/\/index\.html$/, "").replace(/\.html$/, "");
  return rel === "index" || rel.length === 0 ? "index" : rel;
};
// Audit-internal sampling, replicated (same as render-fixture-run): dist does
// not exist yet, so the sample is predicted from the sitemap.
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
  const sampled = predictedSampleFiles(root, Number(cfg.lighthouse_sample_size_per_site ?? 6));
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
for (const siteId of SITES) {
  const persona = readJson<Record<string, unknown>>(join(siteRoot(siteId), "01-persona", "persona.json"));
  const tokensDir = join(siteRoot(siteId), "05-design-system");
  mkdirSync(tokensDir, { recursive: true });
  writeFileSync(join(tokensDir, "tokens.yaml"), tokenGen.generateSatelliteTokens(persona));
  writeToolEvidence(siteId);
}

// Open a cycle on sites 1-4 so verify treats site-5 as a read-only peer.
{
  const ledger = readJson<Record<string, unknown>>(ledgerPath) as { update_cycles?: unknown[] };
  ledger.update_cycles = [{
    cycle_id: "cycle-u9",
    opened_at: FROZEN,
    sites: ["site-1", "site-2", "site-3", "site-4"].map((siteId) => ({
      site_id: siteId,
      suggestions_sha256: sha256("cycle-u9|" + siteId),
      baseline_revision: sha256("rev|" + siteId),
      baseline_dist_tree_hash: sha256("dist|" + siteId),
      ideas: [],
      state: "open",
    })),
    gate_intent: null,
  }];
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
}

// ---------- verify gate ----------

const runDir = join(runRoot, ".spec", "e2e");
mkdirSync(join(runDir, "logs"), { recursive: true });
const gateHandoffPath = join(runDir, "gate-handoff.json");
writeJson(gateHandoffPath, {
  $schema: "handoff-v1",
  id: "u9-verify-gate",
  outputs: {
    run_dir: runDir,
    log_path: ".spec/writing/logs/write-satellite-content/2026-09-28-u9-verify-gate.md",
  },
});

const VERIFY = join(REPO, ".claude", "skills", "write-satellite-content", "scripts", "verify-network.ts");
const spawnEnv = { ...process.env, CLAUDE_PROJECT_DIR: runRoot, TAMDOMA_TEST_SPEC_ROOT: join(runRoot, ".spec") };
const runVerifyOnce = () => {
  const proc = spawnSync(process.execPath, [VERIFY, NETWORK_ID, gateHandoffPath], {
    cwd: runRoot, env: spawnEnv, encoding: "utf8",
  });
  const findings = existsSync(join(runDir, "findings.json"))
    ? readJson<{ verdict: string; findings: Array<{ unit_id: string; kind: string; items: string[]; spec_path: string }> }>(join(runDir, "findings.json"))
    : null;
  const repairs = existsSync(join(runDir, "repairs.json"))
    ? readJson<{ gate_handoff_id: string; repairs: Array<Record<string, unknown>> }>(join(runDir, "repairs.json"))
    : null;
  return { exit: proc.status ?? -1, stdout: proc.stdout, stderr: proc.stderr, findings, repairs };
};
// The gate accepts only behind a bound copy verdict: a MISSING/STALE exit
// gets one hand-written pass verdict bound to the collected evidence hash
// (kept under the fixture's network root) and one rerun.
const runVerify = () => {
  const first = runVerifyOnce();
  if (first.exit !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(first.stderr)) {
    const evidence = readJson<{ evidence_sha256: string }>(join(ctx.artifactRoot, "00-network", "copy-evidence.json"));
    writeJson(join(ctx.artifactRoot, "00-network", "copy-verdict.json"), {
      _schema_version: "1.0.0",
      verdict: "pass",
      bound_evidence_sha256: evidence.evidence_sha256,
      provenance: "hand-written",
      findings: [],
    });
    return runVerifyOnce();
  }
  return first;
};

const firstVerify = runVerify();
check("verify.pass", firstVerify.exit === 0 && firstVerify.findings?.verdict === "pass",
  "exit=" + firstVerify.exit + " verdict=" + firstVerify.findings?.verdict + " " + firstVerify.stderr.slice(0, 400));
check("verify.repairs_empty", Array.isArray(firstVerify.repairs?.repairs) && firstVerify.repairs!.repairs.length === 0,
  JSON.stringify(firstVerify.repairs?.repairs));

// ---------- render ----------

const render = await import(join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "render-sites.ts"));
const renderOpts = {
  audit_evidence_dir: join(runRoot, ".fixture-evidence"),
  frozen_time_iso: FROZEN,
};
const summary1 = await render.renderSites(NETWORK_ID, SITES, renderOpts);
check("render.all", summary1.sites.length === 5 && summary1.comparisonStatus === "pass",
  JSON.stringify({ sites: summary1.sites.map((s: { siteId: string }) => s.siteId), comparison: summary1.comparisonStatus }));

const treeHashMod = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "tree-hash.ts"));
const distHash = async (siteId: string) => treeHashMod.treeHash(join(siteRoot(siteId), "07-build", "dist"), []);
const pageHash = (siteId: string, slug: string) => sha256(parseMarkdownDocument(readFileSync(join(siteRoot(siteId), "04-content", "pages", slug + ".md"), "utf8")).body);
const firstHashes: Record<string, string> = {};
for (const siteId of SITES) firstHashes[siteId] = await distHash(siteId);
const peerLedgerBefore = JSON.stringify(readJson<{ phase_log: unknown[] }>(ledgerPath).phase_log.filter((e) => (e as Record<string, unknown>).site_id === PEER));

// Dist assertions: nav labels on index + every section root; footer_line in
// each html; 404 contract.
const { normalizeChromeString } = chromeLib as { normalizeChromeString: (s: string) => string };
for (const siteId of SITES) {
  const chrome = chromeFor(siteId) as {
    nav_labels: Record<string, string>; menu_label: string;
    not_found: { heading: string; body: string; return_link: string }; footer_line: string;
  };
  const dist = join(siteRoot(siteId), "07-build", "dist");
  const navTargets: string[][] = [["index.html", "/"], ...Object.keys(chrome.nav_labels).map((r) => [r === "/" ? "index.html" : r.slice(1) + "/index.html", r])];
  for (const [file, route] of navTargets) {
    const html = readFileSync(join(dist, file as string), "utf8");
    const label = chrome.nav_labels[route as string] ?? null;
    check("nav.label:" + siteId + ":" + route, label === null || html.includes(">" + label + "<"), "label " + JSON.stringify(label) + " absent from " + file);
    check("nav.footer:" + siteId + ":" + route, html.includes(chrome.footer_line), "footer_line absent from " + file);
  }
  const notFound = readFileSync(join(dist, "404.html"), "utf8");
  check("nf.noindex:" + siteId, notFound.includes("<meta name=\"robots\" content=\"noindex\">"), "404 missing noindex");
  check("nf.canonical:" + siteId, !notFound.includes("rel=\"canonical\""), "404 carries canonical");
  check("nf.copy:" + siteId, notFound.includes(chrome.not_found.heading) && notFound.includes(chrome.not_found.body) && notFound.includes(chrome.not_found.return_link), "404 copy not from chrome.json");
  const sitemapXml = readFileSync(join(dist, "sitemap.xml"), "utf8");
  check("nf.sitemap:" + siteId, !sitemapXml.includes("404"), "404 in sitemap.xml");
}

// Chrome strings appear nowhere else in the checkout outside this test family.
const chromeStrings = (chromeLib as { chromeStrings: (c: unknown) => { field: string; value: string }[] }).chromeStrings;
for (const siteId of SITES) {
  const chrome = chromeFor(siteId);
  for (const { value } of chromeStrings(chrome)) {
    const hits = spawnSync("grep", ["-rnF", "--", value, join(REPO, ".claude")], { encoding: "utf8" });
    const lines = hits.stdout.split("\n").filter((l) => l.length > 0 && !l.includes("chrome-copy-e2e"));
    check("chrome.only:" + siteId + ":" + normalizeChromeString(value), lines.length === 0, lines.slice(0, 3).join(" | "));
  }
}

// ---------- rerun determinism + peer read-only ----------

const summary2 = await render.renderSites(NETWORK_ID, ["site-1"], renderOpts);
check("rerender.targets", summary2.sites.map((s: { siteId: string }) => s.siteId).join(",") === "site-1",
  "affected sites " + JSON.stringify(summary2.sites.map((s: { siteId: string }) => s.siteId)));
const peerLedgerAfter = JSON.stringify(readJson<{ phase_log: unknown[] }>(ledgerPath).phase_log.filter((e) => (e as Record<string, unknown>).site_id === PEER));
check("peer.readonly", (await distHash(PEER)) === firstHashes[PEER] && peerLedgerBefore === peerLedgerAfter, "site-5 touched");
check("rerender.hash:site-1", (await distHash("site-1")) === firstHashes["site-1"], "dist hash drifted");

// ---------- stale-after-chrome-edit ----------

const buildRecord = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "build-record.ts"));
const chromePath2 = join(siteRoot("site-2"), "04-content", "chrome.json");
const chrome2Raw = readFileSync(chromePath2, "utf8");
const record2 = await buildRecord.parseBuildRecord(siteRoot("site-2"));
const site2Url = record2.site_url;
writeFileSync(chromePath2, chrome2Raw.replace("Zellix keeps every visit short.", "Zellix keeps every visit brief."));
let stale = await buildRecord.staleBuildInputs(siteRoot("site-2"), record2, site2Url);
check("stale.chrome", stale.length === 1 && stale[0] === "chrome", JSON.stringify(stale));
writeFileSync(chromePath2, chrome2Raw);
stale = await buildRecord.staleBuildInputs(siteRoot("site-2"), record2, site2Url);
check("stale.clean", stale.length === 0, JSON.stringify(stale));

// ---------- repair loop ----------

const firstSlug = sitemapOf("site-2").pages[0]!.slug;
const pageHashesBefore = pageHash("site-2", firstSlug);
const chrome2 = readJson<{ nav_labels: Record<string, string> }>(chromePath2);
const droppedRoot = Object.keys(chrome2.nav_labels)[0]!;
const broken2 = JSON.parse(chrome2Raw) as { nav_labels: Record<string, string> };
delete broken2.nav_labels[droppedRoot];
writeFileSync(chromePath2, JSON.stringify(broken2, null, 2) + "\n");

const failVerify = runVerify();
check("repair.verify_exit", failVerify.exit === 0 && failVerify.findings?.verdict === "fail",
  "exit=" + failVerify.exit + " verdict=" + failVerify.findings?.verdict + " " + failVerify.stderr.slice(0, 300));
const chromeFinding = (failVerify.findings?.findings ?? []).find((f) => f.unit_id === "site-2/chrome");
check("repair.finding", chromeFinding !== undefined && chromeFinding.kind === "chrome" && chromeFinding.items.some((i) => i.startsWith("chrome_copy_invalid")),
  JSON.stringify(failVerify.findings?.findings));
const repairsJson = failVerify.repairs;
check("repair.envelope", repairsJson !== null && repairsJson.gate_handoff_id === "u9-verify-gate"
  && repairsJson.repairs.some((u) => u.unit_id === "site-2/chrome" && u.kind === "chrome"
    && (u.spec_path as string).endsWith("briefs/repairs/chrome.json")),
  JSON.stringify(repairsJson));
const specPath = join(runRoot, (chromeFinding!.spec_path).replace(/^\//, ""));
check("repair.brief", existsSync(specPath) && existsSync(join(siteRoot("site-2"), "04-content", "briefs", "repairs", "chrome.json")), specPath);
const brief = readJson<{ section_roots?: unknown[] }>(join(siteRoot("site-2"), "04-content", "briefs", "repairs", "chrome.json"));
check("repair.brief_roots", (brief.section_roots ?? []).length > 0, JSON.stringify(brief));

// batch-lane repair -> handoff -> inject-context shows the chrome subroutine.
const BATCH_LANE = join(REPO, ".claude", "skills", "_shared", "scripts", "batch-lane.ts");
const handoffDir = join(runRoot, "handoffs");
mkdirSync(handoffDir, { recursive: true });
const objectiveFile = join(runDir, "objective.txt");
writeFileSync(objectiveFile, "Repair chrome copy findings for " + NETWORK_ID + "\n");
const laneLogDir = join(runRoot, ".spec", "writing", "logs", "write-satellite-batch");
mkdirSync(laneLogDir, { recursive: true });
const lane = spawnSync(process.execPath, [
  BATCH_LANE, "repair", join(runDir, "repairs.json"), handoffDir, "u9repair", "1", objectiveFile,
  laneLogDir, "content-writing", "write-satellite-batch", gateHandoffPath,
], { cwd: runRoot, env: spawnEnv, encoding: "utf8" });
check("lane.exit", lane.status === 0, (lane.stdout + lane.stderr).slice(0, 500));
const handoffFile = join(handoffDir, "u9repair-r1-b1.json");
check("lane.handoff", existsSync(handoffFile), lane.stdout);
const handoff = readJson<{ work: { items: Array<Record<string, unknown>> } }>(handoffFile);
const chromeUnit = handoff.work.items.find((item) => item.unit_id === "site-2/chrome");
check("lane.unit", chromeUnit !== undefined && (chromeUnit.repair as { kind?: string })?.kind === "chrome"
  && chromeUnit.path === "/seo/satellite-network/" + NETWORK_ID + "/site-2/04-content/chrome.json",
  JSON.stringify(chromeUnit));

const INJECT = join(REPO, ".claude", "skills", "_shared", "scripts", "inject-context.ts");
const injected = spawnSync(process.execPath, [INJECT, "write-satellite-batch", handoffFile], {
  cwd: runRoot, env: spawnEnv, encoding: "utf8",
});
check("inject.exit", injected.status === 0, (injected.stdout + injected.stderr).slice(0, 500));
check("inject.subroutine", injected.stdout.includes("## Subroutine: targeted/repair-chrome"), injected.stdout.slice(0, 300));

// Canned fix restores chrome.json; verify reruns clean with bodies unchanged.
writeFileSync(chromePath2, chrome2Raw);
const secondVerify = runVerify();
check("repair.clean", secondVerify.exit === 0 && secondVerify.findings?.verdict === "pass",
  "exit=" + secondVerify.exit + " verdict=" + secondVerify.findings?.verdict + " " + secondVerify.stderr.slice(0, 300));
check("repair.bodies", pageHash("site-2", firstSlug) === pageHashesBefore, "page body changed");

// ---------- negatives ----------

// 1. missing nav label -> chrome_copy_invalid finding names the route.
const chrome1Path = join(siteRoot("site-1"), "04-content", "chrome.json");
const chrome1Raw = readFileSync(chrome1Path, "utf8");
{
  const broken1 = JSON.parse(chrome1Raw) as { nav_labels: Record<string, string> };
  const dropped = Object.keys(broken1.nav_labels)[0]!;
  delete broken1.nav_labels[dropped];
  writeFileSync(chrome1Path, JSON.stringify(broken1, null, 2) + "\n");
  const run = runVerify();
  const finding = (run.findings?.findings ?? []).find((f) => f.unit_id === "site-1/chrome");
  check("neg.missing_label", run.exit === 0 && run.findings?.verdict === "fail"
    && finding !== undefined && finding.kind === "chrome"
    && finding.items.some((i) => i.includes("chrome_copy_invalid") && i.includes(dropped) && i.includes("nav_labels")),
    "exit=" + run.exit + " " + JSON.stringify(finding?.items));
  writeFileSync(chrome1Path, chrome1Raw);
}

// 2. label over 22 chars -> chrome_copy_invalid on the over-long label.
{
  const c1 = JSON.parse(chrome1Raw) as { nav_labels: Record<string, string> };
  const root0 = Object.keys(c1.nav_labels)[0]!;
  c1.nav_labels[root0] = "Nimbar extra long label"; // 23 chars
  writeFileSync(chrome1Path, JSON.stringify(c1, null, 2) + "\n");
  const run = runVerify();
  const finding = (run.findings?.findings ?? []).find((f) => f.unit_id === "site-1/chrome");
  check("neg.long_label", run.exit === 0 && run.findings?.verdict === "fail"
    && finding !== undefined && finding.items.some((i) => i.includes("chrome_copy_invalid") && i.includes("23")),
    "exit=" + run.exit + " " + JSON.stringify(finding?.items));
  writeFileSync(chrome1Path, chrome1Raw);
}

// 3. footer_line equal to the peer's -> CHROME_COPY_REPEAT names both sites.
{
  const c1 = JSON.parse(chrome1Raw) as { footer_line: string };
  const c5 = chromeFor(PEER) as { footer_line: string };
  c1.footer_line = c5.footer_line;
  writeFileSync(chrome1Path, JSON.stringify(c1, null, 2) + "\n");
  let repeatCode = "";
  let repeatMessage = "";
  try {
    await auditCore.runNetworkComparison({
      $schema: "handoff-v1",
      inputs: {
        mode: "network-comparison",
        network_id: NETWORK_ID,
        network_root: artifactRoot,
        network_config_path: join(ctx.controlRoot, "satellite-network-config.json"),
        ledger_path: ledgerPath,
        payload_paths: SITES.map((s) => join(siteRoot(s), "08-audit", "per-site-comparison-payload.json")),
        frozen_time_iso: FROZEN,
      },
      outputs: {
        network_dir: join(artifactRoot, "09-network"),
        log_path: join(artifactRoot, "09-network", "network-audit.log.json"),
      },
    });
    repeatCode = "NO_HALT";
  } catch (error) {
    repeatCode = (error as { code?: string }).code ?? "UNKNOWN";
    repeatMessage = (error as Error).message;
  }
  check("neg.peer_repeat", repeatCode === "CHROME_COPY_REPEAT" && repeatMessage.includes("site-1") && repeatMessage.includes("site-5") && repeatMessage.includes("footer_line"),
    repeatCode + " " + repeatMessage.slice(0, 300));
  writeFileSync(chrome1Path, chrome1Raw);
}

writeJson(join(runRoot, "result.json"), { ok: checks.every((c) => c.ok), checks, runRoot });
console.log("RUNROOT " + runRoot);
console.log("checks " + checks.length + " all_pass=" + checks.every((c) => c.ok));
