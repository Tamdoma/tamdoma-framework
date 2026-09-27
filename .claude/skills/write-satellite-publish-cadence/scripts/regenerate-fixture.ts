#!/usr/bin/env bun

import { createHash } from "crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";

type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

const fixtureRoot = ".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture";
const absoluteFixtureRoot = resolve(fixtureRoot);
const expectedRoot = resolve(".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network");

if (!absoluteFixtureRoot.startsWith(expectedRoot)) {
  throw new Error(`fixture root escaped expected directory: ${absoluteFixtureRoot}`);
}

const writeJson = (path: string, value: JsonValue): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
};

const writeText = (path: string, value: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
};

rmSync(absoluteFixtureRoot, { recursive: true, force: true });

const networkRoot = `${fixtureRoot}/network`;
const siteRootFor = (siteId: string): string => `${fixtureRoot}/seo/satellite-network/fixture-drip-2026-q2/${siteId}`;
const now = "2026-05-10T00:00:00Z";
const oldRun = "2026-01-01T00:00:00Z";
const recentRun = "2026-05-01T00:00:00Z";
const siteRows = [
  { site_id: "site-1", current_state: "live", drip_state: "pending", drip_last_run_ts: null, hosting_platform: "cloudflare_pages", cf_pages_project_name: "fixture-drip-2026-q2-site-1", cf_worker_name: null },
  { site_id: "site-2", current_state: "live", drip_state: "active", drip_last_run_ts: oldRun, hosting_platform: "cloudflare_workers", cf_pages_project_name: null, cf_worker_name: "fixture-drip-2026-q2-site-2" },
  { site_id: "site-3", current_state: "live", drip_state: "paused", drip_last_run_ts: recentRun },
  { site_id: "site-4", current_state: "live", drip_state: "archived", drip_last_run_ts: recentRun },
  { site_id: "site-5", current_state: "halted", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-6", current_state: "tearing_down", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-7", current_state: "archived", drip_state: "active", drip_last_run_ts: recentRun },
  { site_id: "site-8", current_state: "aborted", drip_state: "active", drip_last_run_ts: recentRun }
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
    page_inventory_freshness_threshold_days: 30,
    approved_authority_pool_path: `${networkRoot}/approved-authority-pool.json`,
    approved_dilutor_pool_path: `${networkRoot}/approved-dilutor-pool.json`,
    banned_outbound_domains_path: `${networkRoot}/banned-outbound-domains.json`,
    site_domain_list_path: `${networkRoot}/site-domains.json`,
    page_inventory_path_pattern: `${fixtureRoot}/seo/satellite-network/fixture-drip-2026-q2/<site_id>/09-maintenance/page-inventory.json`
  }
});

writeJson(`${networkRoot}/ledger.json`, {
  _schema_version: "0.3.0",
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
    ...(site.hosting_platform === undefined ? {} : {
      hosting_platform: site.hosting_platform,
      cf_pages_project_name: site.cf_pages_project_name,
      cf_worker_name: site.cf_worker_name
    })
  })),
  phase_log: [],
  drip_history: null,
  teardown: null,
  indexing: null,
  operator_intents: null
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
  writeJson(`${siteRootFor(siteId)}/01-persona/persona.json`, {
    _schema_version: "1.0.0",
    persona_id: `${siteId}-persona`,
    business_name: `Fixture ${siteId}`,
    voice: "practical local service guidance"
  });
  writeJson(`${siteRootFor(siteId)}/09-maintenance/page-inventory.json`, {
    _schema_version: "1.0.0",
    network_id: "fixture-drip-2026-q2",
    site_id: siteId,
    last_synced_at: now,
    pages: [
      {
        page_id: "home",
        slug: "home",
        title: "Home",
        url: `https://${siteId}.example/`,
        topic_tags: ["hvac", "home"]
      },
      {
        page_id: "maintenance",
        slug: "maintenance",
        title: "Maintenance",
        url: `https://${siteId}.example/maintenance`,
        topic_tags: ["hvac", "maintenance"]
      },
      {
        page_id: "repair",
        slug: "repair",
        title: "Repair",
        url: `https://${siteId}.example/repair`,
        topic_tags: ["hvac", "repair"]
      }
    ]
  });
  writeJson(`${siteRootFor(siteId)}/09-maintenance/drip-history.json`, {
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
      title: "Seasonal maintenance planning guide",
      topic_tags: ["hvac", "maintenance"],
      rationale: "Extends the site persona with a practical seasonal planning topic."
    },
    {
      idea_id: "fixture-new-2",
      title: "Repair warning signs checklist",
      topic_tags: ["hvac", "repair"],
      rationale: "Adds a diagnostic article idea for visitors comparing repair options."
    },
    {
      idea_id: "fixture-new-3",
      title: "Home comfort preparation guide",
      topic_tags: ["hvac", "home"],
      rationale: "Builds topical depth around common homeowner preparation questions."
    },
    {
      idea_id: "fixture-new-4",
      title: "Maintenance cost factors explainer",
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

writeText(`${fixtureRoot}/README.md`, "Fixture for write-satellite-publish-cadence smoke runs.\n");
console.log(`regenerated ${fixtureRoot}`);
