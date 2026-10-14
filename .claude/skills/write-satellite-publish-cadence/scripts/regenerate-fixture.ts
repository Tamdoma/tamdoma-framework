#!/usr/bin/env bun

import { createHash } from "crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, resolve } from "path";
import { spawnSync } from "bun";
import { publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { buildRecordFileHash, writeBuildRecord } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";

type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

// Both targets are removed and rebuilt: the committed paths regenerate the
// checked-in fixture, an os.tmpdir() path builds a private copy for a test run.
const usage = "usage: regenerate-fixture.ts <fixture-root> <replay-canned-dir>";
const committedTargets = [
  resolve(".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture"),
  resolve(".claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output")
];
const targetArgs = process.argv.slice(2);
if (targetArgs.length !== 2) throw new Error(`${usage}; got ${JSON.stringify(targetArgs)}`);
const [fixtureRoot, replayCannedDir] = targetArgs;
targetArgs.forEach((target, index) => {
  if (resolve(target) !== committedTargets[index] && !resolve(target).startsWith(`${tmpdir()}/`)) {
    throw new Error(`${usage}; target is neither the committed path nor under ${tmpdir()}: ${target}`);
  }
});

// D15: workspace anchors (snapshot root via rootSpecDir, site roots via
// networkArtifactRoot) resolve under CLAUDE_PROJECT_DIR, so this script runs
// under the fixture root. Re-exec as a fresh child process with the env set
// when invoked without it; env is never switched in-process.
if (resolve(process.env.CLAUDE_PROJECT_DIR ?? ".") !== resolve(fixtureRoot)) {
  const child = spawnSync(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts", fixtureRoot, replayCannedDir], {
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

const networkRoot = `${fixtureRoot}/network`;
const siteRootFor = (siteId: string): string => `${fixtureRoot}/seo/satellite-network/fixture-drip-2026-q2/${siteId}`;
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

writeJson(`${networkRoot}/network-config.json`, {
  _schema_version: "0.4.0",
  network_id: "fixture-drip-2026-q2",
  drip_cadence: {
    quarter_length_days: 90,
    new_article_count_per_quarter: [4, 8],
    refresh_cap_per_page_days: 30,
    internal_link_count_per_quarter: [10, 30],
    internal_link_recency_window_days: 180,
    outbound_authority_count_per_quarter: [4, 10],
    dilutor_refresh_quarter_days: 90,
    approved_authority_pool_path: `${networkRoot}/approved-authority-pool.json`,
    approved_dilutor_pool_path: `${networkRoot}/approved-dilutor-pool.json`,
    banned_outbound_domains_path: `${networkRoot}/banned-outbound-domains.json`,
    site_domain_list_path: `${networkRoot}/site-domains.json`
  }
});

writeJson(`${networkRoot}/approved-authority-pool.json`, {
  _schema_version: "1.0.0",
  network_id: "fixture-drip-2026-q2",
  last_curated_at: now,
  banned_domains: ["banned.example"],
  site_domains: [
    ...siteRows.map((site) => ({ site_id: site.site_id, domain: `${site.site_id}.example` }))
  ],
  entries: [
    {
      url: "https://energy.gov/example",
      domain: "energy.gov",
      title: "Home energy guidance",
      source_url: "https://energy.gov/example",
      topic_category: "energy",
      authority_rationale: "Government energy efficiency reference",
      last_curated_at: now
    }
  ]
});

writeJson(`${networkRoot}/approved-dilutor-pool.json`, {
  _schema_version: "1.0.0",
  network_id: "fixture-drip-2026-q2",
  last_curated_at: now,
  candidates: [
    { url: "https://weather.gov/example", title: "Weather guidance", topic_category: "weather" },
    { url: "https://epa.gov/example", title: "Indoor air quality", topic_category: "air quality" },
    { url: "https://energy.gov/other", title: "Energy savings", topic_category: "energy" }
  ]
});

writeJson(`${networkRoot}/banned-outbound-domains.json`, {
  _schema_version: "1.0.0",
  network_id: "fixture-drip-2026-q2",
  domains: ["banned.example"]
});

writeJson(`${networkRoot}/site-domains.json`, {
  _schema_version: "1.0.0",
  network_id: "fixture-drip-2026-q2",
  generated_at: now,
  domains: [
    ...siteRows.map((site) => ({ site_id: site.site_id, domain: `${site.site_id}.example` }))
  ]
});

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
  writeJson(`${siteRoot}/09-maintenance/drip-history.json`, {
    _schema_version: "1.0.0",
    refreshes: [
      { page_id: "home", last_suggested_at: oldRun }
    ],
    internal_links: [
      { source_page_id: "home", target_page_id: "maintenance", last_suggested_at: oldRun }
    ],
    dilutor_refreshes: [
      { replace_url: "https://old-dilutor.example/resource", last_suggested_at: oldRun }
    ]
  });
}

const cannedSuggestions = {
  "new-article": [
    {
      idea_id: "fixture-new-1",
      subject: "Seasonal maintenance planning",
      title: "Seasonal maintenance planning guide",
      slug: "seasonal-maintenance-planning-guide",
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac", "maintenance"],
      rationale: "Extends the site persona with a practical seasonal planning topic."
    },
    {
      idea_id: "fixture-new-2",
      subject: "Repair warning signs",
      title: "Repair warning signs checklist",
      slug: "repair-warning-signs-checklist",
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac", "repair"],
      rationale: "Adds a diagnostic article idea for visitors comparing repair options."
    },
    {
      idea_id: "fixture-new-3",
      subject: "Home comfort preparation",
      title: "Home comfort preparation guide",
      slug: "home-comfort-preparation-guide",
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac", "home"],
      rationale: "Builds topical depth around common homeowner preparation questions."
    },
    {
      idea_id: "fixture-new-4",
      subject: "Maintenance cost factors",
      title: "Maintenance cost factors explainer",
      slug: "maintenance-cost-factors-explainer",
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac", "cost"],
      rationale: "Covers pricing intent without drafting the article itself."
    }
  ],
  "refresh-without-rewrite": [
    {
      idea_id: "fixture-refresh-1",
      page_id: "home",
      angle: "Add a current seasonal maintenance note.",
      rationale: "Keeps the page useful without changing its core structure."
    },
    {
      idea_id: "fixture-refresh-2",
      page_id: "maintenance",
      angle: "Add a brief troubleshooting callout.",
      rationale: "Improves freshness while preserving the existing page."
    },
    {
      idea_id: "fixture-refresh-3",
      page_id: "repair",
      angle: "Add a quick comparison section.",
      rationale: "Makes the page more useful without a rewrite."
    }
  ],
  "internal-linking": [
    {
      idea_id: "fixture-internal-1",
      source_page_id: "home",
      target_page_id: "maintenance",
      anchor_text_options: ["maintenance tips", "seasonal maintenance"],
      topical_authority_rationale: "Connects related pages inside the same site."
    }
  ],
  "outbound-authority-linking": [
    {
      idea_id: "fixture-authority-1",
      source_page_id: "home",
      target_url: "https://energy.gov/example",
      target_domain: "energy.gov",
      anchor_text_options: ["home energy guidance"],
      authority_rationale: "Uses a curated external authority source."
    }
  ],
  "dilutor-refresh": [
    {
      idea_id: "fixture-dilutor-1",
      replace_url: "https://old-dilutor.example/resource",
      candidates: [
        { url: "https://weather.gov/example", title: "Weather guidance", verified: false },
        { url: "https://epa.gov/example", title: "Indoor air quality", verified: false },
        { url: "https://energy.gov/other", title: "Energy savings", verified: false }
      ],
      rationale: "Refreshes an older neutral citation with curated alternatives."
    }
  ]
} as const;

const replayCannedSuggestions = {
  "new-article": [
    {
      idea_id: "site-1-new-1",
      subject: "Monsoon season plumbing preparation",
      title: "Monsoon Season Plumbing Prep for Tucson Homes",
      slug: "monsoon-season-plumbing-prep",
      page_kind: "blog_post",
      group: null,
      topic_tags: ["blog_post"],
      rationale: "Extends the site persona with a practical seasonal topic."
    }
  ],
  "refresh-without-rewrite": [
    {
      idea_id: "site-1-refresh-1",
      page_id: "products-we-use",
      angle: "Add a current-season maintenance note.",
      rationale: "Keeps the page useful without rewriting the core content."
    }
  ],
  "internal-linking": [
    {
      idea_id: "site-1-internal-1",
      source_page_id: "home",
      target_page_id: "products-we-use",
      anchor_text_options: ["the products we use", "fixture recommendations"],
      topical_authority_rationale: "Connects the home page to a closely related service page."
    }
  ],
  "outbound-authority-linking": [
    {
      idea_id: "site-1-authority-1",
      source_page_id: "home",
      target_url: "https://www.epa.gov/watersense/about-watersense",
      target_domain: "epa.gov",
      anchor_text_options: ["EPA WaterSense program"],
      authority_rationale: "Curated authority source on water-efficient fixtures."
    }
  ],
  "dilutor-refresh": [
    {
      idea_id: "site-1-dilutor-1",
      replace_url: "https://cottonwood-plumbing.example/",
      candidates: [
        { url: "https://www.epa.gov/watersense/showerheads", title: "Showerheads | US EPA", verified: false },
        { url: "https://www.epa.gov/watersense/statistics-and-facts", title: "WaterSense Statistics and Facts", verified: false },
        { url: "https://www.energy.gov/energysaver/articles/which-water-heater-right-you", title: "Which Water Heater Is Right for You?", verified: false }
      ],
      rationale: "Refreshes a stale neutral citation with curated replacements."
    },
    {
      idea_id: "site-1-dilutor-2",
      replace_url: "https://old-dilutor.example/resource",
      candidates: [
        { url: "https://www.energystar.gov/products/heat_pump_water_heaters", title: "Heat Pump Water Heaters | ENERGY STAR", verified: false },
        { url: "https://www.pima.gov/1141/Online-Building-Permits", title: "Online Building Permits | Pima County", verified: false },
        { url: "https://www.epa.gov/ground-water-and-drinking-water", title: "Ground Water and Drinking Water | US EPA", verified: false }
      ],
      rationale: "Refreshes an older neutral citation with curated alternatives."
    }
  ]
} as const;

for (const template of ["new-article", "refresh-without-rewrite", "internal-linking", "outbound-authority-linking", "dilutor-refresh"] as const) {
  const templateText = readFileSync(`.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/${template}.md`, "utf8");
  const promptHash = createHash("sha256").update(templateText).digest("hex");
  writeJson(`${fixtureRoot}/canned-llm-output/${promptHash}.json`, {
    _schema_version: "1.0.0",
    prompt_template: template,
    prompt_hash: promptHash,
    model_used: "fixture-replay",
    suggestions: cannedSuggestions[template]
  });
}

rmSync(replayCannedDir, { recursive: true, force: true });
for (const template of ["new-article", "refresh-without-rewrite", "internal-linking", "outbound-authority-linking", "dilutor-refresh"] as const) {
  const templateText = readFileSync(`.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/${template}.md`, "utf8");
  const promptHash = createHash("sha256").update(templateText).digest("hex");
  writeJson(`${replayCannedDir}/${promptHash}.json`, {
    _schema_version: "1.0.0",
    prompt_template: template,
    prompt_hash: promptHash,
    model_used: "fixture-replay",
    suggestions: replayCannedSuggestions[template]
  });
}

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
      variant_assignment: ""
    },
    built_at: now
  });
  await publishSnapshot("fixture-drip-2026-q2", siteId, siteRoot, {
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

writeJson(`${networkRoot}/ledger.json`, {
  _schema_version: "0.4.0",
  network_id: "fixture-drip-2026-q2",
  config_hash: "fixture",
  current_state: "live",
  created_at: "2026-05-01T00:00:00Z",
  updated_at: now,
  sites: siteRows.map((site, index) => ({
    site_id: site.site_id,
    site_type: index % 2 === 0 ? "partner_business" : "info_or_blog",
    current_state: site.current_state,
    artifact_root: `seo/satellite-network/fixture-drip-2026-q2/${site.site_id}`,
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
