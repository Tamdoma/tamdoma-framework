#!/usr/bin/env bun

// cadence-inputs proof: the drip engine reads the canonical v2 inputs.
//
// The real case restores the committed pilot-trials snapshot (canonical
// control config, ledger, research outputs, no site artifacts), runs the real
// network-plan producer on it, then adds labelled synthetic content and
// deployment artifacts: weave manifests, page bodies, dist trees, deployed
// snapshots, the ledger's live/deploy mutations, the ban-policy config key and
// the recorded drip proposal bound to that config and ledger. Every added file
// is recorded in synthetic-inputs.json at the consumer root.
//
// Variations rebuild the consumer per case: a ledger-added sibling site, an
// empty/missing ban policy, a published page removed from the live inventory,
// and wrong-network inputs.

import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { execFileSync } from "child_process";
import { createHash } from "crypto";
import { restoreSnapshot } from "../../../workflow/scripts/lib/satellite-trial";
import { publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { assertValidSatelliteConfig } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { writeBuildRecord, buildRecordFileHash } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";

const NETWORK_ID = "fixture-network-2026-q1";
const FIXED_NOW = "2026-10-20T00:00:00.000Z";
const DEPLOYED_AT = "2026-10-19T00:00:00.000Z";

const worktreeRoot = process.cwd();
const snapshotDir = resolve(worktreeRoot, ".claude/workflow/scripts/fixtures/pilot-trials/snapshot");
const engineScript = resolve(worktreeRoot, ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts");
const planScript = resolve(worktreeRoot, ".claude/skills/arch-plan-satellite-network/scripts/network-plan.ts");
const runbookPath = resolve(worktreeRoot, ".claude/workspaces/seo/satellite-network/runbook.md");

const scratchRoot = mkdtempSync(join(tmpdir(), "cadence-real-inputs-"));
process.on("exit", () => rmSync(scratchRoot, { recursive: true, force: true }));

const assert: (condition: boolean, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new Error(message);
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};
const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

type Ledger = {
  _schema_version: string;
  network_id: string;
  config_hash: string;
  current_state: string;
  updated_at: string;
  sites: LedgerSite[];
  phase_log: Record<string, unknown>[];
  update_cycles?: unknown[] | null;
};
type LedgerSite = {
  site_id: string;
  site_type: string;
  current_state: string;
  artifact_root: string;
  domain: { mode: string; name: string; status: string } | null;
  drip_state: string;
  drip_last_run_ts: string | null;
  [key: string]: unknown;
};
type Sitemap = { site_id: string; pages: { slug: string; page_kind: string; display_title: string; [key: string]: unknown }[] };

const controlRootOf = (consumer: string): string => join(consumer, ".spec", "workspaces", "seo", "satellite-network", NETWORK_ID);
const artifactRootOf = (consumer: string): string => join(consumer, "seo", "satellite-network", NETWORK_ID);
const siteRootOf = (consumer: string, siteId: string): string => join(artifactRootOf(consumer), siteId);
const configPathOf = (consumer: string): string => join(controlRootOf(consumer), "satellite-network-config.json");
const ledgerPathOf = (consumer: string): string => join(controlRootOf(consumer), "ledger.json");
const proposalPathOf = (consumer: string): string => join(controlRootOf(consumer), "drip-proposal.json");

const envFor = (consumer: string): Record<string, string> => ({
  ...process.env,
  CLAUDE_PROJECT_DIR: consumer,
  TAMDOMA_TEST_SPEC_ROOT: join(consumer, ".spec"),
  DRIP_CADENCE_FIXTURE_NOW: FIXED_NOW
});

const runScript = (consumer: string, script: string, args: readonly string[]): string => {
  const result = Bun.spawnSync(["bun", script, ...args], {
    cwd: consumer,
    env: envFor(consumer),
    stdout: "pipe",
    stderr: "pipe"
  });
  if (result.exitCode !== 0) {
    throw new Error(`${script} ${args.join(" ")} failed\n${result.stdout.toString()}\n${result.stderr.toString()}`);
  }
  return result.stdout.toString();
};

const runEngine = (consumer: string, args: readonly string[] = []): { readonly exitCode: number; readonly output: string; readonly stdout: string } => {
  const result = Bun.spawnSync(["bun", engineScript, "--network-id", NETWORK_ID, ...args], {
    cwd: consumer,
    env: envFor(consumer),
    stdout: "pipe",
    stderr: "pipe"
  });
  return {
    exitCode: result.exitCode ?? 1,
    stdout: result.stdout.toString(),
    output: `${result.stdout.toString()}\n${result.stderr.toString()}`
  };
};

const treeBytes = (root: string): Map<string, string> => {
  const entries = new Map<string, string>();
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) entries.set(full, hashFile(full));
    }
  };
  walk(root);
  return entries;
};

const assertTreeUnchanged = (before: ReadonlyMap<string, string>, root: string, label: string): void => {
  const after = treeBytes(root);
  assert(after.size === before.size, `${label}: file count changed ${before.size} -> ${after.size}`);
  for (const [path, hash] of before) {
    assert(after.get(path) === hash, `${label}: ${path} changed`);
  }
};

// The committed snapshot predates the canonical cadence inputs: patch the
// config to the schema shape and refresh the ledger's config_hash before the
// real producer validates and hashes it. The pool path keys are retired, so
// they come off the restored copy, never off the snapshot bytes.
const patchConfig = (consumer: string): void => {
  const configPath = configPathOf(consumer);
  const config = readJson<Record<string, unknown> & { drip_cadence: Record<string, unknown>; network_id: string }>(configPath);
  const cadence = config.drip_cadence;
  delete cadence.banned_outbound_domains_path;
  delete cadence.site_domain_list_path;
  delete cadence.page_inventory_path_pattern;
  delete cadence.page_inventory_freshness_threshold_days;
  delete cadence.approved_authority_pool_path;
  delete cadence.approved_dilutor_pool_path;
  cadence.banned_outbound_domains = ["banned.example"];
  writeJson(configPath, config);
  const ledger = readJson<Ledger>(ledgerPathOf(consumer));
  ledger.config_hash = sha256(stableJsonForHash(config as never));
  writeJson(ledgerPathOf(consumer), ledger);
};

// The recorded producer output the engine consumes: one idea per class per
// site, page ids taken from the produced sitemap, every emitted URL a citation
// on the restored network. Dilutor URLs respect the 3-site cap: the fit reuses
// URLs the site's own dilutors.json already carries, and refresh candidates are
// citation URLs the site does not carry on at most 2 sites (carriers counted
// across every planned dilutors.json), so no proposal newly admits a URL to a
// fourth site.
const dilutorUrlsOf = (siteRoot: string): string[] => {
  const file = join(siteRoot, "04-content", "dilutors.json");
  assert(existsSync(file), `network-plan must produce ${file}`);
  const pages = readJson<{ pages: { dilutors: { url: string }[] }[] }>(file).pages;
  return [...new Set(pages.flatMap((page) => page.dilutors.map((dilutor) => dilutor.url)))];
};
const recordedProposal = (consumer: string, sites: readonly { site_id: string }[]): Record<string, unknown> & { sites: Record<string, unknown>[] } => {
  const citations = readJson<{ citations: { url: string; title: string; source_url: string }[] }>(join(artifactRootOf(consumer), "00-network", "citations.json")).citations;
  assert(citations.length >= 4, "the restored network must carry at least four citations");
  const [authority] = citations;
  // Carrier counts merge saved dilutors.json files with URLs this proposal
  // already newly admitted to earlier sites in run order (K6 reservation).
  const carriers = new Map<string, Set<string>>();
  for (const site of sites) {
    for (const url of dilutorUrlsOf(siteRootOf(consumer, site.site_id))) {
      const set = carriers.get(url) ?? new Set<string>();
      set.add(site.site_id);
      carriers.set(url, set);
    }
  }
  const admit = (siteId: string, url: string): void => {
    const set = carriers.get(url) ?? new Set<string>();
    set.add(siteId);
    carriers.set(url, set);
  };
  const sourced = (citation: { url: string; title: string; source_url: string }) => ({
    url: citation.url,
    title: citation.title,
    source_url: citation.source_url,
    rationale: "Recorded citation for the synthetic proposal."
  });
  const sourceUrl = (url: string) => sourced(citations.find((citation) => citation.url === url)!);
  return {
    _schema_version: "1.0.0",
    network_id: NETWORK_ID,
    generated_at: FIXED_NOW,
    producer: { skill: "write-satellite-publish-cadence", skill_version: "0.1.0", model_used: "recorded-proposal-fixture" },
    sites: sites.map((site) => {
      const siteRoot = siteRootOf(consumer, site.site_id);
      const persona = readJson<{ persona_id: string; _schema_version: string }>(join(siteRoot, "01-persona", "persona.json"));
      const slugs = readJson<Sitemap>(join(siteRoot, "03-ia", "sitemap.json")).pages.map((page) => page.slug);
      const [source, target] = [slugs[0], slugs[1] ?? slugs[0]];
      const own = dilutorUrlsOf(siteRoot);
      assert(own.length >= 2, `${site.site_id} must carry at least two dilutor URLs for the recorded fit`);
      const admissible = citations.filter((citation) => !own.includes(citation.url) && !(carriers.get(citation.url)?.has(site.site_id)) && (carriers.get(citation.url)?.size ?? 0) < 3);
      assert(admissible.length >= 2, `${site.site_id} needs at least two under-cap citation URLs for refresh candidates`);
      const [firstCandidate, secondCandidate] = admissible.map((citation) => citation.url);
      admit(site.site_id, firstCandidate);
      admit(site.site_id, secondCandidate);
      return {
        site_id: site.site_id,
        output_mode: "full",
        persona_id: persona.persona_id,
        persona_schema_version: persona._schema_version,
        new_articles: [{
          idea_id: `${site.site_id}-new-1`,
          subject: `${site.site_id} seasonal coverage`,
          title: `${site.site_id} seasonal coverage guide`,
          slug: `${site.site_id}-seasonal-coverage`,
          page_kind: "blog_post",
          group: null,
          topic_tags: ["blog_post"],
          rationale: "Synthetic seasonal idea.",
          dilutor_fit: [sourceUrl(own[0]), sourceUrl(own[1])]
        }],
        refresh_without_rewrite: [{ idea_id: `${site.site_id}-refresh-1`, page_id: source, angle: "Add a current note.", rationale: "Synthetic refresh." }],
        internal_links: slugs.length < 2 ? [] : [{ idea_id: `${site.site_id}-internal-1`, source_page_id: source, target_page_id: target, anchor_text_options: ["related guide"], topical_authority_rationale: "Synthetic link." }],
        outbound_authority_links: [{ idea_id: `${site.site_id}-authority-1`, source_page_id: source, target_url: authority.url, anchor_text_options: [authority.title], authority_rationale: "Recorded authority citation.", source_url: authority.source_url }],
        dilutor_refreshes: [{ idea_id: `${site.site_id}-dilutor-1`, replace_url: "https://old-dilutor.example/resource", candidates: [sourceUrl(firstCandidate), sourceUrl(secondCandidate)], rationale: "Synthetic refresh." }]
      };
    })
  };
};
const writeProposal = (consumer: string, doc: Record<string, unknown>): void => {
  writeJson(proposalPathOf(consumer), {
    ...doc,
    input_binding: {
      config_hash: sha256(stableJsonForHash(readJson<Record<string, unknown>>(configPathOf(consumer)) as never)),
      ledger_updated_at: readJson<{ updated_at: string }>(ledgerPathOf(consumer)).updated_at
    }
  });
};
// Config or ledger edits invalidate the recorded binding; re-bind before the
// next engine run, never before the edit.
const rebind = (consumer: string): void => writeProposal(consumer, readJson<Record<string, unknown>>(proposalPathOf(consumer)));

// Labelled synthetic additions after the real producer run: content bodies,
// the weave manifest, dist plus deployed snapshot, the ledger's live/deploy
// mutations, the ban-policy config key and the bound recorded proposal.
// synthetic-inputs.json is the label.
const seedSynthetic = async (consumer: string): Promise<void> => {
  const config = readJson<Record<string, unknown> & { drip_cadence: Record<string, unknown>; network_id: string }>(configPathOf(consumer));

  const ledgerPath = ledgerPathOf(consumer);
  const ledger = readJson<Ledger>(ledgerPath);
  ledger.config_hash = sha256(stableJsonForHash(config as never));
  ledger.updated_at = FIXED_NOW;

  const labelled: { path: string; reason: string }[] = [
    { path: `.spec/workspaces/seo/satellite-network/${NETWORK_ID}/satellite-network-config.json`, reason: "ban-policy key added; obsolete input-path keys removed; canonical shape kept" },
    { path: `.spec/workspaces/seo/satellite-network/${NETWORK_ID}/ledger.json`, reason: "config_hash refreshed; sites live with pending drip; 09-deploy phase-log entries" }
  ];

  for (const site of ledger.sites) {
    const siteId = site.site_id;
    const siteRoot = siteRootOf(consumer, siteId);
    const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
    assert(existsSync(sitemapPath), `network-plan must produce ${sitemapPath}`);
    const sitemap = readJson<Sitemap>(sitemapPath);
    for (const page of sitemap.pages) {
      const pagePath = join(siteRoot, "04-content", "pages", `${page.slug}.md`);
      mkdirSync(dirname(pagePath), { recursive: true });
      writeFileSync(pagePath, [
        "---",
        "_schema_version: 2.0.0",
        `kind: ${page.page_kind}`,
        `slug: ${page.slug}`,
        `title: ${page.display_title}`,
        "---",
        "",
        `Synthetic body for ${siteId} ${page.slug}.`,
        ""
      ].join("\n"));
      labelled.push({ path: `seo/satellite-network/${NETWORK_ID}/${siteId}/04-content/pages/${page.slug}.md`, reason: "synthetic content body" });
    }
    writeJson(join(siteRoot, "04-content", "weave-manifest.json"), {
      _schema_version: "1.0.0",
      site_id: siteId,
      placed_dilutor_urls: [],
      pages: sitemap.pages.map((page) => {
        const bodyHash = pageBodySha256(join(siteRoot, "04-content", "pages", `${page.slug}.md`));
        return {
          slug: page.slug,
          kind: page.page_kind,
          generation: { source: "session", session_id: `synthetic-${siteId}`, tool_use_id: `toolu-synthetic-${siteId}-${page.slug}`, body_sha256: bodyHash },
          links: [],
          anchor_judgments_body_sha256: bodyHash,
          anchor_judgments: []
        };
      })
    });
    labelled.push({ path: `seo/satellite-network/${NETWORK_ID}/${siteId}/04-content/weave-manifest.json`, reason: "synthetic weave manifest" });

    const dist = join(siteRoot, "07-build", "dist");
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, "index.html"), `<html><body><h1>Synthetic ${siteId}</h1></body></html>\n`);
    for (const page of sitemap.pages.filter((candidate) => candidate.slug !== "home")) {
      const pageDist = join(dist, page.slug);
      mkdirSync(pageDist, { recursive: true });
      writeFileSync(join(pageDist, "index.html"), `<html><body><h1>Synthetic ${siteId} ${page.slug}</h1></body></html>\n`);
    }
    labelled.push({ path: `seo/satellite-network/${NETWORK_ID}/${siteId}/07-build/dist`, reason: "synthetic build output" });

    const distHash = await treeHash(dist, []);
    const personaPath = join(siteRoot, "01-persona", "persona.json");
    assert(existsSync(personaPath), `network-plan must produce ${personaPath}`);
    const buildRecordHash = await writeBuildRecord(siteRoot, {
      _schema_version: "1.0.0",
      site_id: siteId,
      renderer_version: "synthetic-renderer-0.1.0",
      site_url: `https://${site.domain?.name ?? siteId}/`,
      dist_tree_hash: distHash,
      input_hashes: {
        persona: hashFile(personaPath),
        sitemap: hashFile(sitemapPath),
        page_schema: "",
        link_plan: "",
        dilutors: "",
        content: "",
        weave_manifest: hashFile(join(siteRoot, "04-content", "weave-manifest.json")),
        tokens: "",
        images: "",
        variant_assignment: ""
      },
      built_at: DEPLOYED_AT
    });
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(consumer, ".spec");
    await publishSnapshot(NETWORK_ID, siteId, siteRoot, {
      revision: await buildRecordFileHash(siteRoot),
      dist_tree_hash: distHash,
      version_id: null,
      deployed_at: DEPLOYED_AT
    });
    labelled.push({ path: `.spec/workspaces/seo/satellite-network/${NETWORK_ID}/deployed/${siteId}`, reason: "synthetic deployed snapshot" });

    site.current_state = "live";
    site.drip_state = "pending";
    site.drip_last_run_ts = null;
    if (site.domain !== null) site.domain.status = "configured";
    ledger.phase_log.push({
      phase: "09-deploy",
      site_id: siteId,
      started_at: DEPLOYED_AT,
      completed_at: DEPLOYED_AT,
      status: "completed",
      input_hash: buildRecordHash,
      output_hash: distHash,
      deliverables: [],
      error: null
    });
  }

  writeJson(ledgerPath, ledger);
  writeProposal(consumer, recordedProposal(consumer, ledger.sites));
  labelled.push({ path: `.spec/workspaces/seo/satellite-network/${NETWORK_ID}/drip-proposal.json`, reason: "recorded producer output bound to the synthetic config and ledger" });
  writeJson(join(consumer, "synthetic-inputs.json"), { label: "synthetic", files: labelled });
};

const buildConsumer = async (): Promise<string> => {
  const consumer = mkdtempSync(join(scratchRoot, "consumer-"));
  execFileSync("git", ["init", "-q", consumer]);
  restoreSnapshot(consumer, snapshotDir);
  // cwd-relative repo reads the plan and engine scripts need in the consumer.
  for (const rel of [
    ".claude/skills/design-bootstrap-image-slots/data",
    ".claude/skills/arch-discover-page-schema/schema.schema.json"
  ]) {
    cpSync(join(worktreeRoot, rel), join(consumer, rel), { recursive: true });
  }
  patchConfig(consumer);
  // Fresh plans run fitted: seed the eligibility artifact bound to the
  // restored inputs so the planner gate passes. specBaseDir reads
  // TAMDOMA_TEST_SPEC_ROOT live, so scope it to this seeding call.
  const savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(consumer, ".spec");
  try {
    const { writeAllEligible } = await import(join(worktreeRoot, ".claude/skills/arch-discover-providers/test/fit-helpers.ts"));
    // patchConfig moved the config hash: rebind the snapshot's whole-kind ownership to it.
    const { writeBoundOwnership } = await import(join(worktreeRoot, ".claude/skills/arch-discover-providers/test/ownership-helpers.ts"));
    const { seedDrawnAboutTitles } = await import(join(worktreeRoot, ".claude/skills/arch-discover-providers/test/about-titles-helpers.ts"));
    writeBoundOwnership(configPathOf(consumer), join(artifactRootOf(consumer), "00-network"));
    await seedDrawnAboutTitles(configPathOf(consumer), join(artifactRootOf(consumer), "00-network"));
    await writeAllEligible(configPathOf(consumer), join(artifactRootOf(consumer), "00-network"), ledgerPathOf(consumer), FIXED_NOW);
  } finally {
    if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
  }
  runScript(consumer, planScript, [
    "--config", configPathOf(consumer),
    "--control-root", controlRootOf(consumer),
    "--artifact-root", artifactRootOf(consumer),
    "--now", FIXED_NOW
  ]);
  await seedSynthetic(consumer);
  return consumer;
};

// --- C1 + C6: canonical inputs on the real produced tree -------------------

const baseConsumer = await buildConsumer();
const baseLedger = readJson<Ledger>(ledgerPathOf(baseConsumer));
const siteIds = baseLedger.sites.map((site) => site.site_id);

// C1: dry run gets past config, ledger, domain, ban and page resolution on
// the restored snapshot plus labelled synthetic additions.
const dryRun = runEngine(baseConsumer, ["--dry-run"]);
assert(dryRun.exitCode === 0, `dry run failed\n${dryRun.output}`);
const proposalRun = JSON.parse(dryRun.stdout) as { sites: { site_id: string; output_mode: string }[] };
assert(proposalRun.sites.length === siteIds.length, `dry run should project one site per ledger site: ${proposalRun.sites.length} != ${siteIds.length}`);
for (const siteId of siteIds) {
  assert(!existsSync(join(siteRootOf(baseConsumer, siteId), "09-maintenance")), "dry run must not write maintenance artifacts");
}
assert(!existsSync(join(controlRootOf(baseConsumer), "drip-cadence.log.jsonl")), "dry run must not append the audit log");

// C6a: the canonical config validates against the live schema with no
// page-inventory fields, banned_outbound_domains_path or site_domain_list_path.
const configText = readFileSync(configPathOf(baseConsumer), "utf8");
assert(!configText.includes("page_inventory"), "config must not carry page-inventory fields");
assert(!configText.includes("banned_outbound_domains_path"), "config must not carry the banned-domains path key");
assert(!configText.includes("site_domain_list_path"), "config must not carry the site-domain-list path key");
assert(!configText.includes("approved_"), "config must not carry approved-pool path keys");
assertValidSatelliteConfig(JSON.parse(configText), configPathOf(baseConsumer));

// C6b: the runbook names the canonical files and no stale input paths.
const runbook = readFileSync(runbookPath, "utf8");
assert(runbook.includes("satellite-network-config.json"), "runbook must name the canonical config file");
assert(!/banned-outbound-domains\.json|site-domains\.json|page-inventory\.json/.test(runbook), "runbook must not name stale cadence input files");

console.log("c1/c6: canonical-inputs dry run ok");

// --- C2: derived site domains equal the ledger's ----------------------------

const siblingConsumer = await buildConsumer();
const siblingLedgerPath = ledgerPathOf(siblingConsumer);
const siblingLedger = readJson<Ledger>(siblingLedgerPath);
const addedSite = {
  ...JSON.parse(JSON.stringify(siblingLedger.sites[0])) as LedgerSite,
  site_id: "site-added",
  current_state: "planned",
  domain: { mode: "new", name: "added-sibling.example", status: "planned" },
  drip_state: "pending",
  drip_last_run_ts: null
};
siblingLedger.sites.push(addedSite);
writeJson(siblingLedgerPath, siblingLedger);
// The recorded proposal never knew this site; its emitted domain still collides.
const siblingProposalPath = proposalPathOf(siblingConsumer);
const siblingProposal = readJson<Record<string, unknown> & { sites: Record<string, unknown>[] }>(siblingProposalPath);
const retargetAuthority = (doc: Record<string, unknown> & { sites: Record<string, unknown>[] }, url: string): Record<string, unknown> & { sites: Record<string, unknown>[] } => ({
  ...doc,
  sites: doc.sites.map((site) => ({
    ...site,
    outbound_authority_links: (site.outbound_authority_links as Record<string, unknown>[]).map((idea) => ({ ...idea, target_url: url }))
  }))
});
writeJson(siblingProposalPath, retargetAuthority(siblingProposal, "https://added-sibling.example/resource"));
const siblingFail = runEngine(siblingConsumer, ["--dry-run"]);
assert(siblingFail.exitCode !== 0, "sibling-domain proposal entry must fail");
assert(siblingFail.output.includes("SATELLITE_SIBLING_TARGET"), `expected SATELLITE_SIBLING_TARGET\n${siblingFail.output}`);
assert(siblingFail.output.includes("added-sibling.example"), "failure must name the ledger-added domain");
// With the colliding target withdrawn the added ledger site costs nothing.
writeJson(siblingProposalPath, siblingProposal);
const siblingPass = runEngine(siblingConsumer, ["--dry-run"]);
assert(siblingPass.exitCode === 0, `dry run with ledger-added sibling failed\n${siblingPass.output}`);
console.log("c2: ledger-derived sibling domains ok");

// --- C3: ban policy from the control config --------------------------------

// Config mutations leave the recorded ledger hash stale on a cycled ledger;
// the refresh keeps this fixture ledger equal to what a plan-time write would
// hold, and the rebind covers the proposal binding the engine still checks.
const refreshConfigHash = (consumer: string): void => {
  const ledger = readJson<Ledger>(ledgerPathOf(consumer));
  ledger.config_hash = sha256(stableJsonForHash(readJson<Record<string, unknown>>(configPathOf(consumer)) as never));
  writeJson(ledgerPathOf(consumer), ledger);
  rebind(consumer);
};

const banConsumer = await buildConsumer();
const banConfigPath = configPathOf(banConsumer);
const banConfig = readJson<Record<string, unknown> & { drip_cadence: Record<string, unknown> }>(banConfigPath);

// [] is valid.
banConfig.drip_cadence.banned_outbound_domains = [];
writeJson(banConfigPath, banConfig);
refreshConfigHash(banConsumer);
const emptyBan = runEngine(banConsumer, ["--dry-run"]);
assert(emptyBan.exitCode === 0, `empty ban policy must pass\n${emptyBan.output}`);

// A missing key fails by name.
delete banConfig.drip_cadence.banned_outbound_domains;
writeJson(banConfigPath, banConfig);
refreshConfigHash(banConsumer);
const missingBan = runEngine(banConsumer, ["--dry-run"]);
assert(missingBan.exitCode !== 0, "missing ban policy must fail");
assert(missingBan.output.includes("MISSING_INPUT") && missingBan.output.includes("banned_outbound_domains"), `missing ban policy must fail by name\n${missingBan.output}`);

// The inline list is what the engine reads: a publisher the recorded proposal
// cites is refused as a target.
banConfig.drip_cadence.banned_outbound_domains = ["en.wikipedia.org"];
writeJson(banConfigPath, banConfig);
refreshConfigHash(banConsumer);
const bannedEntry = runEngine(banConsumer, ["--dry-run"]);
assert(bannedEntry.exitCode !== 0 && bannedEntry.output.includes("BANNED_DOMAIN_TARGET"), `config ban policy must ban cited publishers\n${bannedEntry.output}`);
console.log("c3: control-config ban policy ok");

// --- C4: published-set completeness and valid empty work --------------------

const pageConsumer = await buildConsumer();
const pageLedger = readJson<Ledger>(ledgerPathOf(pageConsumer));
const victim = pageLedger.sites[0].site_id;
const victimSitemapPath = join(siteRootOf(pageConsumer, victim), "03-ia", "sitemap.json");
const victimSitemap = readJson<Sitemap>(victimSitemapPath);
const removedSlug = victimSitemap.pages[victimSitemap.pages.length - 1].slug;
writeJson(victimSitemapPath, { ...victimSitemap, pages: victimSitemap.pages.slice(0, -1) });
const missingPage = runEngine(pageConsumer, ["--dry-run"]);
assert(missingPage.exitCode !== 0, "a published page missing from the live sitemap must fail");
assert(missingPage.output.includes(removedSlug), `failure must name the published page\n${missingPage.output}`);
assert(missingPage.output.includes(victim), "failure must name the site");

// A network whose last run is fresh and whose proposal records no ideas
// projects empty work: due-ness is advisory, the proposal decides.
writeJson(victimSitemapPath, victimSitemap);
for (const site of pageLedger.sites) {
  site.drip_state = "active";
  site.drip_last_run_ts = FIXED_NOW;
}
writeJson(ledgerPathOf(pageConsumer), pageLedger);
const quietDoc = readJson<Record<string, unknown> & { sites: Record<string, unknown>[] }>(proposalPathOf(pageConsumer));
writeProposal(pageConsumer, {
  ...quietDoc,
  sites: quietDoc.sites.map((site) => ({ ...site, new_articles: [], refresh_without_rewrite: [], internal_links: [], outbound_authority_links: [], dilutor_refreshes: [] }))
});
const quiet = runEngine(pageConsumer, ["--dry-run"]);
assert(quiet.exitCode === 0, `empty-proposal run must pass\n${quiet.output}`);
const quietProposal = JSON.parse(quiet.stdout) as { sites: { new_articles: unknown[]; refresh_without_rewrite: unknown[]; internal_links: unknown[]; outbound_authority_links: unknown[]; dilutor_refreshes: unknown[] }[]; log_entry: { cycle_id: string | null; trigger_reason: string } };
assert(quietProposal.sites.length === pageLedger.sites.length, "every live site stays in the projected set");
assert(quietProposal.sites.every((site) => [site.new_articles, site.refresh_without_rewrite, site.internal_links, site.outbound_authority_links, site.dilutor_refreshes].every((list) => list.length === 0)), "a proposal with no ideas projects empty lists");
assert(quietProposal.log_entry.cycle_id === null, "a run with no cycle members commits no cycle");
assert(quietProposal.log_entry.trigger_reason === "manual_invocation", "a freshly stamped ledger labels the run manual_invocation");
console.log("c4: published-page completeness and empty work ok");

// --- C5: wrong-network inputs and refusal byte-safety ------------------------

const wrongConsumer = await buildConsumer();
const wrongConfig = readJson<{ network_id: string; [key: string]: unknown }>(configPathOf(wrongConsumer));

// Wrong-network config: network_id does not name the resolved network.
writeJson(configPathOf(wrongConsumer), { ...wrongConfig, network_id: "other-network-2026-q1" });
const wrongBefore = treeBytes(wrongConsumer);
const wrongNet = runEngine(wrongConsumer, ["--dry-run"]);
assert(wrongNet.exitCode !== 0, "wrong-network config must fail");
assert(wrongNet.output.includes("NETWORK_ID_MISMATCH") || wrongNet.output.includes("MISSING_INPUT"), `wrong-network config must fail by name\n${wrongNet.output}`);
assertTreeUnchanged(wrongBefore, wrongConsumer, "wrong-network config refusal");
writeJson(configPathOf(wrongConsumer), wrongConfig);

// Wrong-network proposal: config and ledger intact, only the recorded
// proposal names another network. The proposal/config ID comparison refuses.
const wrongProposalPath = proposalPathOf(wrongConsumer);
const wrongProposal = readJson<Record<string, unknown>>(wrongProposalPath);
writeJson(wrongProposalPath, { ...wrongProposal, network_id: "other-network-2026-q1" });
const wrongProposalBefore = treeBytes(wrongConsumer);
const wrongProposalRun = runEngine(wrongConsumer, ["--dry-run"]);
assert(wrongProposalRun.exitCode !== 0, "wrong-network proposal must fail");
assert(wrongProposalRun.output.includes("NETWORK_ID_MISMATCH"), `wrong-network proposal must fail naming NETWORK_ID_MISMATCH\n${wrongProposalRun.output}`);
assertTreeUnchanged(wrongProposalBefore, wrongConsumer, "wrong-network proposal refusal");
writeJson(wrongProposalPath, wrongProposal);

// Stale recorded hash: update-cycle-seed drops the ledger-vs-live config_hash
// refusal once cycle history exists, so the dry run proceeds; the tree stays
// byte-identical because a dry run writes nothing.
const wrongLedger = readJson<Ledger>(ledgerPathOf(wrongConsumer));
wrongLedger.config_hash = "stale";
const wrongLedgerPath = ledgerPathOf(wrongConsumer);
writeJson(wrongLedgerPath, wrongLedger);
const staleBefore = treeBytes(wrongConsumer);
const stale = runEngine(wrongConsumer, ["--dry-run"]);
assert(stale.exitCode === 0, `dry run over a cycled ledger ignores the stale config_hash\n${stale.output}`);
assertTreeUnchanged(staleBefore, wrongConsumer, "stale-hash dry run");
wrongLedger.config_hash = sha256(stableJsonForHash(wrongConfig as never));
writeJson(wrongLedgerPath, wrongLedger);

// A refused rerun after a committed apply leaves every file unchanged.
const clean = runEngine(wrongConsumer, ["--apply"]);
assert(clean.exitCode === 0, `apply failed\n${clean.output}`);
const refusedBefore = treeBytes(wrongConsumer);
const refused = runEngine(wrongConsumer, ["--apply"]);
assert(refused.exitCode !== 0, "apply over an open cycle must refuse");
assert(refused.output.includes("UPDATE_CYCLE_OPEN"), `expected UPDATE_CYCLE_OPEN\n${refused.output}`);
assertTreeUnchanged(refusedBefore, wrongConsumer, "refused --apply");
console.log("c5: wrong-network and refusal byte-safety ok");

console.log("real-inputs: ok");
