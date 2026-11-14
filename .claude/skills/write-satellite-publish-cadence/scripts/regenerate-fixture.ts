#!/usr/bin/env bun

import { createHash } from "crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, resolve } from "path";
import { spawnSync } from "bun";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { buildRecordFileHash, writeBuildRecord } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";

type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

// The target is removed and rebuilt: the committed path regenerates the
// checked-in fixture, an os.tmpdir() path builds a private copy for a test run.
// The retired replay-canned positional is still accepted and ignored.
const usage = "usage: regenerate-fixture.ts <fixture-root> [<retired-replay-dir>]";
const committedRoot = resolve(".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture");
const targetArgs = process.argv.slice(2);
if (targetArgs.length < 1 || targetArgs.length > 2) throw new Error(`${usage}; got ${JSON.stringify(targetArgs)}`);
const [fixtureRoot] = targetArgs;
if (resolve(fixtureRoot) !== committedRoot && !resolve(fixtureRoot).startsWith(`${tmpdir()}/`)) {
  throw new Error(`${usage}; target is neither the committed path nor under ${tmpdir()}: ${fixtureRoot}`);
}

// D15: workspace anchors (snapshot root via rootSpecDir, site roots via
// networkArtifactRoot) resolve under CLAUDE_PROJECT_DIR, so this script runs
// under the fixture root. Re-exec as a fresh child process with the env set
// when invoked without it; env is never switched in-process.
if (resolve(process.env.CLAUDE_PROJECT_DIR ?? ".") !== resolve(fixtureRoot)) {
  const child = spawnSync(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts", fixtureRoot], {
    cwd: process.cwd(),
    env: { ...process.env, CLAUDE_PROJECT_DIR: resolve(fixtureRoot) },
    stdout: "inherit",
    stderr: "inherit"
  });
  process.exit(child.exitCode ?? 1);
}

const writeJson = (path: string, value: JsonValue): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
};

const writeText = (path: string, value: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
};

rmSync(fixtureRoot, { recursive: true, force: true });

const networkId = "fixture-drip-2026-q2";
const controlRoot = `${fixtureRoot}/.spec/workspaces/seo/satellite-network/${networkId}`;
const artifactRoot = `${fixtureRoot}/seo/satellite-network/${networkId}`;
const siteRootFor = (siteId: string): string => `${fixtureRoot}/seo/satellite-network/${networkId}/${siteId}`;
const now = "2026-05-10T00:00:00Z";
const oldRun = "2026-01-01T00:00:00Z";
const recentRun = "2026-05-01T00:00:00Z";
const sitePagesSpec = [
  { slug: "home", url_path: "/", page_kind: "home", topic_slug: null, group: null, subject: null, parent_url_path: null, depth: 0 },
  { slug: "hvac-hub", url_path: "/hvac-hub", page_kind: "topic_hub", topic_slug: "hvac", group: "hvac maintenance", subject: "Fixture hub subject", parent_url_path: "/", depth: 1 },
  { slug: "maintenance", url_path: "/maintenance", page_kind: "article", topic_slug: "hvac", group: null, subject: null, parent_url_path: "/", depth: 1 },
  { slug: "repair", url_path: "/repair", page_kind: "article", topic_slug: "hvac", group: null, subject: null, parent_url_path: "/", depth: 1 }
] as const;
const siteRows = [
  { site_id: "site-1", current_state: "live", drip_state: "pending", drip_last_run_ts: null, hosting_platform: "cloudflare_pages", cf_pages_project_name: "fixture-drip-2026-q2-site-1", cf_worker_name: null },
  { site_id: "site-2", current_state: "live", drip_state: "active", drip_last_run_ts: oldRun, hosting_platform: "cloudflare_workers", cf_pages_project_name: null, cf_worker_name: "fixture-drip-2026-q2-site-2" },
  { site_id: "site-3", current_state: "live", drip_state: "paused", drip_last_run_ts: recentRun },
  { site_id: "site-4", current_state: "live", drip_state: "archived", drip_last_run_ts: recentRun },
  { site_id: "site-5", current_state: "halted", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-6", current_state: "tearing_down", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-7", current_state: "archived", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-8", current_state: "aborted", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-9", current_state: "handed_off", drip_state: "pending", drip_last_run_ts: null, handed_off: true }
] as const;

// Canonical control root: the ban policy is the inline list the engine reads and
// the approved-pool envelopes are retired, so the config carries no pool keys.
const config = {
  _schema_version: "0.4.0",
  network_id: networkId,
  dilutor_count_range: { min: 1, max: 4 },
  drip_cadence: {
    quarter_length_days: 90,
    new_article_count_per_quarter: [4, 8],
    refresh_cap_per_page_days: 30,
    internal_link_count_per_quarter: [10, 30],
    internal_link_recency_window_days: 180,
    outbound_authority_count_per_quarter: [4, 10],
    dilutor_refresh_quarter_days: 90,
    banned_outbound_domains: ["banned.example"]
  }
} as const;
writeJson(`${controlRoot}/satellite-network-config.json`, config);


for (const site of siteRows) {
  const siteId = site.site_id;
  const siteRoot = siteRootFor(siteId);
  writeJson(`${siteRoot}/01-persona/persona.json`, {
    _schema_version: "1.0.0",
    persona_id: `${siteId}-persona`,
    business_name: `Fixture ${siteId}`,
    voice: "practical local service guidance"
  });
  const pages = sitePagesSpec.map((page) => ({
    url_path: page.url_path,
    slug: page.slug,
    page_kind: page.page_kind,
    parent_url_path: page.parent_url_path,
    display_title: `Fixture ${siteId} ${page.slug}`,
    depth: page.depth,
    ...(page.topic_slug === null ? {} : { topic_slug: page.topic_slug }),
    ...(page.group === null ? {} : { group: page.group }),
    ...(page.subject === null ? {} : { subject: page.subject })
  }));
  writeJson(`${siteRoot}/03-ia/sitemap.json`, {
    _schema_version: "0.1.0",
    site_id: siteId,
    site_type: siteRows.indexOf(site) % 2 === 0 ? "partner_business" : "info_or_blog",
    niche: "hvac",
    geography: { city: "Fixture City", region: "FC", country: "US" },
    seed: "0x01",
    pages
  });
  for (const page of sitePagesSpec) {
    writeText(`${siteRoot}/04-content/pages/${page.slug}.md`, [
      "---",
      "_schema_version: 2.0.0",
      `kind: ${page.page_kind}`,
      `slug: ${page.slug}`,
      `title: Fixture ${siteId} ${page.slug}`,
      `url_path: ${page.url_path}`,
      "---",
      "",
      `Fixture body for ${siteId} ${page.slug}.`,
      ""
    ].join("\n"));
  }
  writeJson(`${siteRoot}/04-content/weave-manifest.json`, {
    _schema_version: "1.0.0",
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: sitePagesSpec.map((page) => {
      const bodyHash = pageBodySha256(`${siteRoot}/04-content/pages/${page.slug}.md`);
      return {
        slug: page.slug,
        kind: page.page_kind,
        generation: {
          source: "session",
          session_id: `fixture-session-${siteId}`,
          tool_use_id: `toolu-fixture-${siteId}-${page.slug}`,
          body_sha256: bodyHash
        },
        links: [],
        anchor_judgments_body_sha256: bodyHash,
        anchor_judgments: []
      };
    })
  });
}

// D5: the frozen citation set every proposal URL must resolve into. Recency is
// the ledger's alone (D7), so the fixture carries no per-site drip-history.
writeJson(`${artifactRoot}/00-network/citations.json`, {
  _schema_version: "1.0.0",
  citations: [
    { url: "https://energy.gov/example", title: "Home energy guidance", source_url: "https://energy.gov/example", observed_at: "2026-05-01", publisher: "Energy" },
    { url: "https://weather.gov/example", title: "Weather guidance", source_url: "https://research.example/weather", observed_at: "2026-05-01", publisher: "Weather" },
    { url: "https://epa.gov/example", title: "Indoor air quality", source_url: "https://research.example/epa", observed_at: "2026-05-01", publisher: "EPA" },
    { url: "https://energy.gov/other", title: "Energy savings", source_url: "https://research.example/energy-savings", observed_at: "2026-05-01", publisher: "Energy" }
  ]
});

// D15/D9: only live full sites (site-1, site-2) get a deploy baseline: dist
// files, build record, deployed snapshot, and a completed 09-deploy phase-log
// entry whose output_hash equals the dist tree hash.
const baselineSites = siteRows
  .filter((site) => site.current_state === "live" && (site.drip_state === "pending" || site.drip_state === "active"))
  .map((site) => site.site_id);
const deployPhaseLog: JsonValue[] = [];
for (const siteId of baselineSites) {
  const siteRoot = siteRootFor(siteId);
  const dist = `${siteRoot}/07-build/dist`;
  writeText(`${dist}/index.html`, `<html><body><h1>Fixture ${siteId}</h1></body></html>\n`);
  for (const page of sitePagesSpec.filter((page) => page.slug !== "home")) {
    writeText(`${dist}/${page.slug}/index.html`, `<html><body><h1>Fixture ${siteId} ${page.slug}</h1></body></html>\n`);
  }
  const distHash = await treeHash(dist, []);
  const buildRecordHash = await writeBuildRecord(siteRoot, {
    _schema_version: "1.0.0",
    site_id: siteId,
    renderer_version: "fixture-renderer-0.1.0",
    site_url: `https://${siteId}.example/`,
    dist_tree_hash: distHash,
    input_hashes: {
      persona: createHash("sha256").update(readFileSync(`${siteRoot}/01-persona/persona.json`)).digest("hex"),
      sitemap: createHash("sha256").update(readFileSync(`${siteRoot}/03-ia/sitemap.json`)).digest("hex"),
      page_schema: "",
      link_plan: "",
      dilutors: "",
      content: "",
      weave_manifest: createHash("sha256").update(readFileSync(`${siteRoot}/04-content/weave-manifest.json`)).digest("hex"),
      tokens: "",
      images: "",
      variant_assignment: "",
      chrome: "",
      chrome_plan: "",
      design: ""
    },
    built_at: now
  });
  await publishSnapshot(networkId, siteId, siteRoot, {
    revision: await buildRecordFileHash(siteRoot),
    dist_tree_hash: distHash,
    version_id: null,
    deployed_at: now
  });
  deployPhaseLog.push({
    phase: "09-deploy",
    site_id: siteId,
    started_at: now,
    completed_at: now,
    status: "completed",
    input_hash: buildRecordHash,
    output_hash: distHash,
    deliverables: [],
    error: null
  });
}

writeJson(`${controlRoot}/ledger.json`, {
  _schema_version: "0.4.0",
  network_id: networkId,
  config_hash: sha256(stableJsonForHash(config as never)),
  current_state: "live",
  created_at: "2026-05-01T00:00:00Z",
  updated_at: now,
  sites: siteRows.map((site, index) => ({
    site_id: site.site_id,
    site_type: index % 2 === 0 ? "partner_business" : "info_or_blog",
    current_state: site.current_state,
    artifact_root: `seo/satellite-network/${networkId}/${site.site_id}`,
    domain: { mode: "new", name: `${site.site_id}.example`, status: "configured" },
    drip_state: site.drip_state,
    drip_last_run_ts: site.drip_last_run_ts,
    last_updated_at: now,
    ...("hosting_platform" in site ? {
      hosting_platform: site.hosting_platform,
      cf_pages_project_name: site.cf_pages_project_name,
      cf_worker_name: site.cf_worker_name
    } : {}),
    ...("handed_off" in site ? { handed_off: site.handed_off } : {})
  })),
  phase_log: deployPhaseLog,
  update_cycles: [],
  drip_history: null,
  teardown: null,
  indexing: null,
  operator_intents: null
});

writeText(`${fixtureRoot}/README.md`, "Fixture for write-satellite-publish-cadence smoke runs.\n");
console.log(`regenerated ${fixtureRoot}`);
