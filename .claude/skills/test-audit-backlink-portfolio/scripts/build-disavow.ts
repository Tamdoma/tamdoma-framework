import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import MarkdownIt, { type MarkdownIt as MarkdownItInstance } from "markdown-it";
import {
  RebuildRefusal,
  readJsonFile,
  rebuild,
  csvText,
  resolveClusterTaxonomy,
  stripFreeText,
  writeJsonAtomic,
  writeTextAtomic,
} from "./lib/pull-rebuild.ts";
import { PriorDisavowError, parseFlags, priorDisavowDir, readPriorPlace } from "./lib/prior-disavow.ts";
import type {
  BacklinkPull,
  BacklinkRow,
  ManifestRecord,
  TargetSiteTokens,
} from "./lib/pull-rebuild.ts";

// Deterministic disavow builder (issue brief item [11]). One builder owns the
// full toxic-tail + disavow pipeline: toxicity tiering, detector observation
// assembly, two-detector consensus, protected-host exclusion, prior-list
// carry, TLD review comments, legit-content marks, and the three disavow
// files. Inputs: the rebuilt BacklinkPull (via rebuild()), stage files under
// analysis/, the manifest, kit/disavow-rules/rules-adopted.yaml, and
// kit/toxicity-rules/ parameters. Kit values are data; no rule thresholds are
// hard-coded here.
//
// CLI:
//   bun scripts/build-disavow.ts --manifest <manifest_path> [--rules-path <path>] [--spam-signals-path <path>]
//
// The prior disavow list is read only from the fixed per-site place
// seo/<slug>/disavow/ (sibling of backlink-pulls/), derived from the manifest
// path; there is no caller-supplied prior path.
//
// Exit: 0 on success with one JSON summary line. On failure it prints
// `HALT: <code> - <detail>` and exits 2; callers propagate the line.

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RULES_DEFAULT = join(SKILL_ROOT, "kit", "disavow-rules", "rules-adopted.yaml");
const SPAM_SIGNALS_DIR = join(SKILL_ROOT, "kit", "spam-signals");
const TOXICITY_RULES_DIR = join(SKILL_ROOT, "kit", "toxicity-rules");

type Tier = "Tier 0" | "Tier 1" | "Tier 2" | "Tier 3";
const TIER_ORDER: Record<Tier, number> = { "Tier 1": 0, "Tier 2": 1, "Tier 3": 2, "Tier 0": 3 };

// Detector-family names as declared by two-detector-consensus-gate; labels
// are the report-facing detector numbers.
const DETECTOR_LABELS: Record<string, string> = {
  "toxicity-tiering": "16",
  "ahrefs-spam-signals": "15",
  "patent-source-topicality": "08",
};

function fail(code: string, detail: string): never {
  process.stderr.write(`HALT: ${code}${detail === "" ? "" : ` - ${detail}`}\n`);
  process.exit(2);
}

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

// ---------------------------------------------------------------------------
// kit loaders
// ---------------------------------------------------------------------------

interface TierParameters {
  long_form_anchor_min_chars: number;
  commercial_intent_tokens: string[];
}

const loadTierParameters = (): TierParameters => {
  const readParams = (file: string): Record<string, unknown> => {
    const path = join(TOXICITY_RULES_DIR, file);
    if (!existsSync(path)) throw new RebuildRefusal("KIT_RESOLUTION_MISS", path);
    const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(path, "utf8"));
    const section = /(^|\n)parameters:\n((?:  [^\n]*\n?)+)/.exec(match?.[1] ?? "");
    if (section === null) return {};
    return (
      (yaml.load(`parameters:\n${section[2]}`) as { parameters?: Record<string, unknown> }).parameters ?? {}
    );
  };
  const t3 = readParams("tier-3.md");
  const t2 = readParams("tier-2.md");
  if (typeof t3.long_form_anchor_min_chars !== "number" || !Array.isArray(t2.commercial_intent_tokens)) {
    throw new RebuildRefusal("KIT_RESOLUTION_MISS", "tier-2/tier-3 parameters");
  }
  return {
    long_form_anchor_min_chars: t3.long_form_anchor_min_chars,
    commercial_intent_tokens: asStringArray(t2.commercial_intent_tokens),
  };
};

interface SignalFamily {
  key: string;
  phrases: string[];
  tokens: Set<string>;
}

const detectionList = (md: MarkdownItInstance, text: string): string | null => {
  const parsed = md.parse(text, {});
  const heading = parsed.findIndex(
    (token, index) =>
      token.type === "heading_open" &&
      token.tag === "h2" &&
      parsed[index + 1]?.type === "inline" &&
      parsed[index + 1].content.trim() === "Detection list",
  );
  if (heading === -1) return null;
  const fence = parsed
    .slice(heading + 1)
    .find(
      (token) =>
        (token.type === "heading_open" && (token.tag === "h1" || token.tag === "h2")) ||
        (token.type === "fence" && token.info.trim() === "text"),
    );
  return fence !== undefined && fence.type === "fence" ? fence.content : null;
};

const loadSpamSignals = (dir: string = SPAM_SIGNALS_DIR): SignalFamily[] => {
  if (!existsSync(dir)) throw new RebuildRefusal("KIT_RESOLUTION_MISS", dir);
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".md") && name !== "INDEX.md" && name !== "README.md")
    .sort();
  if (files.length === 0) throw new RebuildRefusal("KIT_RESOLUTION_MISS", "spam-signals entries");
  const md = new MarkdownIt();
  return files.map((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    const key = /citation_key:\s*(\S+)/.exec(text)?.[1];
    if (key === undefined) throw new RebuildRefusal("KIT_RESOLUTION_MISS", file);
    const phrases = (detectionList(md, text) ?? "")
      .split(",")
      .map((phrase) => phrase.trim().toLowerCase())
      .filter((p) => p !== "");
    if (phrases.length === 0) throw new RebuildRefusal("KIT_RESOLUTION_MISS", file);
    const tokens = new Set<string>();
    for (const phrase of phrases) for (const token of phrase.split(/\s+/)) tokens.add(token);
    return { key, phrases, tokens };
  });
};

// ---------------------------------------------------------------------------
// rules-adopted.yaml
// ---------------------------------------------------------------------------

interface AnchorParams {
  min_anchor_chars: number;
  min_distinct_source_hosts: number;
  exclude_url_only: boolean;
}

interface AdoptedRules {
  ruleOrder: string[];
  renderLabels: Record<string, string>;
  domainPrefix: string;
  maxLinesTotal: number;
  maxBytesTotal: number;
  maxUrlChars: number;
  minDistinctDetectorFamilies: number;
  toxicTiers: Set<string>;
  linkGrades: Set<string>;
  anchorParams: AnchorParams;
  sponsoredRequires: string[];
  tldMinToxicCount: number;
  tldShareAtLeast: number;
  tldAdopted: boolean;
  tldCommentTemplate: string;
}

const loadRules = (path: string): AdoptedRules => {
  if (!existsSync(path)) fail("rules-not-found", path);
  let doc: Record<string, unknown>;
  try {
    const parsed = yaml.load(readFileSync(path, "utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("mapping");
    doc = parsed as Record<string, unknown>;
  } catch {
    fail("rules-yaml-malformed", path);
  }
  const rules = doc.rules;
  if (!Array.isArray(rules)) fail("rules-yaml-malformed", `${path}: rules`);
  const records = rules.filter(
    (r): r is Record<string, unknown> => typeof r === "object" && r !== null && r.adopted === true,
  );
  const byId = (id: string): Record<string, unknown> => {
    const found = records.find((r) => r.rule_id === id);
    if (found === undefined) fail("rules-yaml-malformed", `${path}: missing adopted rule ${id}`);
    return found;
  };
  const anchor = byId("anchor-content-mass-spam");
  const toxicTail = byId("tier-primary-toxic-tail");
  const linkGrade = byId("link-grade-target-scope-consensus");
  const gate = byId("two-detector-consensus-gate");
  const tld = byId("tld-collapse-reviewer-only");
  const limits = (doc.gsc_limits ?? {}) as Record<string, unknown>;
  const conditional = ((doc.conditional_rules ?? {}) as Record<string, unknown>).tld_collapse as
    | Record<string, unknown>
    | undefined;
  const anchorParams = (anchor.parameters ?? {}) as Record<string, unknown>;
  const gateConditions = (gate.conditions ?? {}) as Record<string, unknown>;
  const tldConditions = (tld.conditions ?? {}) as Record<string, unknown>;
  const renderLabels: Record<string, string> = {};
  for (const r of records) {
    if (typeof r.rule_id === "string" && typeof r.render_label === "string") {
      renderLabels[r.rule_id] = r.render_label;
    }
  }
  const sponsored = ((linkGrade.conditions ?? {}) as Record<string, unknown>).sponsored_ugc as
    | Record<string, unknown>
    | undefined;
  return {
    ruleOrder: records.map((r) => String(r.rule_id)),
    renderLabels,
    domainPrefix: String(limits.domain_prefix ?? "domain:"),
    maxLinesTotal: Number(limits.max_lines_total ?? 100_000),
    maxBytesTotal: Number(limits.max_bytes_total ?? 2_097_152),
    maxUrlChars: Number(limits.max_url_chars ?? 2_048),
    minDistinctDetectorFamilies: Number(gateConditions.minimum_distinct_detector_families ?? 2),
    toxicTiers: new Set(asStringArray(((toxicTail.applies_to ?? {}) as Record<string, unknown>).tiers)),
    linkGrades: new Set(asStringArray(((linkGrade.applies_to ?? {}) as Record<string, unknown>).grades)),
    anchorParams: {
      min_anchor_chars: Number(anchorParams.min_anchor_chars ?? 0),
      min_distinct_source_hosts: Number(anchorParams.min_distinct_source_hosts ?? 0),
      exclude_url_only: anchorParams.exclude_url_only === true,
    },
    sponsoredRequires: asStringArray(
      ((sponsored?.if_is_spam_not_true ?? {}) as Record<string, unknown>).requires_one_of,
    ),
    tldMinToxicCount: Number(tldConditions.toxic_candidate_minimum ?? 0),
    tldShareAtLeast: Number(tldConditions.toxic_share_minimum ?? 0),
    tldAdopted: conditional?.adopted === true,
    tldCommentTemplate: String(
      conditional?.comment_template ?? "# tld: {tld} - {toxic_count} corroborated candidates, toxic share {share}",
    ),
  };
};

// ---------------------------------------------------------------------------
// toxicity tiering (kit/toxicity-rules EVALUATION-ORDER, parameters as data)
// ---------------------------------------------------------------------------

interface ToxicRow {
  tier: Tier;
  reason: string;
  cluster: string;
  row: BacklinkRow;
}

const URL_ONLY = /^(?:(?:https?:\/\/|www\.)\S+|[a-z0-9.-]+\.[a-z]{2,}\/?)$/i;

interface TierContext {
  tokens: TargetSiteTokens;
  signals: SignalFamily[];
  params: TierParameters;
  taxonomy: Record<string, string[]> | null;
  anchorParams: AnchorParams;
}

const classifyRow = (link: BacklinkRow, ctx: TierContext): { tier: Tier; reason: string } => {
  const tokens = ctx.tokens;
  const anchor = link.anchor;
  const anchorLower = anchor.toLowerCase();
  const anchorTokens = new Set(anchorLower.split(/[^a-z0-9]+/).filter((t) => t !== ""));
  const combined = `${anchor} ${link.snippet_left ?? ""} ${link.snippet_right ?? ""}`.toLowerCase();

  // Tier 3 direct spam-signal hit: a detection-list phrase appears verbatim,
  // or the anchor shares at least two distinct tokens with the family's
  // phrase vocabulary.
  const signalHit = ctx.signals.find(
    (family) =>
      family.phrases.some((phrase) => anchorLower.includes(phrase)) ||
      [...family.tokens].filter((token) => anchorTokens.has(token)).length >= 2,
  );
  if (signalHit !== undefined) return { tier: "Tier 3", reason: `spam-signal:${signalHit.key}` };

  const stripped = stripFreeText(anchor, tokens.domain_tokens ?? [], tokens.brand_tokens ?? []);
  const sentinel = (tokens.body_scrape_sentinels ?? []).find((s) => combined.includes(s.toLowerCase()));
  if (anchor.length > ctx.params.long_form_anchor_min_chars && stripped.evidence.length === 0 && sentinel !== undefined) {
    return { tier: "Tier 3", reason: `body-scrape-sentinel:${sentinel}` };
  }

  const competitorToken = (tokens.competitor_domain_tokens ?? []).find(
    (token) => token !== "" && anchorLower.includes(token.toLowerCase()),
  );
  if (competitorToken !== undefined) {
    return { tier: "Tier 3", reason: `competitor-domain-token:${competitorToken}` };
  }

  const residual = stripped.residual;
  const hits = (list: string[]): string[] =>
    list.filter((token) => token !== "" && residual.includes(token.toLowerCase()));
  const serviceHits = hits(tokens.service_tokens ?? []);
  const categories = [
    serviceHits.length > 0,
    hits(tokens.location_tokens ?? []).length > 0,
    ctx.params.commercial_intent_tokens.some((token) => residual.includes(token)),
  ].filter(Boolean).length;
  if (categories >= 2) return { tier: "Tier 2", reason: "programmatic-concatenation" };
  if (serviceHits.length > 0) return { tier: "Tier 1", reason: `service-token:${serviceHits[0]}` };
  return { tier: "Tier 0", reason: "clean-residual" };
};

const assignCluster = (anchor: string, taxonomy: Record<string, string[]> | null): string => {
  if (taxonomy === null) return "";
  const lower = anchor.toLowerCase();
  for (const [cluster, keywords] of Object.entries(taxonomy)) {
    const sorted = [...keywords].sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length);
    if (sorted.some((keyword) => keyword !== "" && lower.includes(keyword.toLowerCase()))) return cluster;
  }
  return "";
};

const hostFromUrl = (rawUrl: string): string => {
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  return new URL(candidate).hostname.toLowerCase().replace(/\.+$/, "");
};

const hostOf = (link: BacklinkRow): string => hostFromUrl(link.url_from);

const tierize = (pull: BacklinkPull, windowDays: number, ctx: TierContext): ToxicRow[] => {
  const windowStart = new Date(String(pull.manifest.pulled_at)).getTime() - windowDays * 86_400_000;
  const rows = pull.links
    .filter((link) => new Date(link.first_seen_link).getTime() >= windowStart)
    .map((link) => ({ ...classifyRow(link, ctx), cluster: "", row: link }));

  // anchor-content-mass-spam escalation (post-tier pass, exact hosts).
  const normalize = (anchor: string): string => anchor.toLowerCase().replace(/\s+/g, " ").trim();
  const hostsByAnchor = new Map<string, Set<string>>();
  for (const { row } of rows) {
    const norm = normalize(row.anchor);
    if (norm === "") continue;
    if (ctx.anchorParams.exclude_url_only && URL_ONLY.test(norm)) continue;
    if (norm.length < ctx.anchorParams.min_anchor_chars) continue;
    const hosts = hostsByAnchor.get(norm) ?? new Set<string>();
    hosts.add(hostOf(row));
    hostsByAnchor.set(norm, hosts);
  }
  const qualifying = new Set(
    [...hostsByAnchor.entries()]
      .filter(([, hosts]) => hosts.size >= ctx.anchorParams.min_distinct_source_hosts)
      .map(([anchor]) => anchor),
  );
  for (const toxicRow of rows) {
    if (toxicRow.tier !== "Tier 3" && qualifying.has(normalize(toxicRow.row.anchor))) {
      toxicRow.tier = "Tier 3";
      toxicRow.reason = "anchor-mass-spam";
    }
  }
  for (const toxicRow of rows) toxicRow.cluster = assignCluster(toxicRow.row.anchor, ctx.taxonomy);
  return rows.sort(
    (a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.row.first_seen_link.localeCompare(b.row.first_seen_link),
  );
};

// ---------------------------------------------------------------------------
// disavow pipeline
// ---------------------------------------------------------------------------

// Prior-line forms per gsc-line-forms: `domain:<host>`, a bare URL, or a bare
// host. Case is preserved in the carried line; matching lowercases.
const extractHost = (line: string): string | null => {
  const value = line.startsWith("domain:") ? line.slice(7) : line;
  if (/^https?:\/\//i.test(value)) {
    try {
      const host = new URL(value).hostname.toLowerCase().replace(/\.+$/, "");
      return host === "" ? null : host;
    } catch {
      return null;
    }
  }
  return /^[a-z0-9.-]+$/i.test(value) && value.includes(".") ? value.toLowerCase() : null;
};

const isBareUrlLine = (line: string): boolean => /^https?:\/\//i.test(line);

const hostIsProtected = (host: string, protectedDomains: Array<{ host: string; scope: string }>): boolean =>
  protectedDomains.some(
    (p) =>
      (p.scope === "host-and-subdomains" && (host === p.host || host.endsWith(`.${p.host}`))) ||
      (p.scope === "host" && host === p.host),
  );

const tldOf = (host: string): string => host.split(".").pop() ?? host;

interface Observations {
  families: Set<string>;
  rules: string[];
  sponsoredOrUgcUnflagged: boolean;
  anchorMass: boolean;
}

const buildObservations = (
  toxicRows: ToxicRow[],
  linkGrades: ManifestRecord[],
  topicality: ManifestRecord[],
  rules: AdoptedRules,
  grades: Set<string>,
): Map<string, Observations> => {
  const byHost = new Map<string, Observations>();
  const obs = (host: string): Observations => {
    const existing = byHost.get(host);
    if (existing !== undefined) return existing;
    const created: Observations = { families: new Set(), rules: [], sponsoredOrUgcUnflagged: false, anchorMass: false };
    byHost.set(host, created);
    return created;
  };
  const pushRule = (o: Observations, id: string): void => {
    if (!o.rules.includes(id)) o.rules.push(id);
  };
  for (const { row, tier, reason } of toxicRows) {
    if (!rules.toxicTiers.has(tier)) continue;
    const o = obs(hostOf(row));
    o.families.add("toxicity-tiering");
    pushRule(o, "tier-primary-toxic-tail");
    if (reason === "anchor-mass-spam") {
      o.anchorMass = true;
      pushRule(o, "anchor-content-mass-spam");
    }
    if ((row.rel_attributes.sponsored || row.rel_attributes.ugc) && row.is_spam !== true) {
      o.sponsoredOrUgcUnflagged = true;
    }
  }
  for (const finding of linkGrades) {
    const scope = String(finding.scope ?? "");
    const grade = String(finding.grade ?? "").toLowerCase();
    if (scope !== "target" || !grades.has(grade)) continue;
    let host = String(finding.host ?? "").toLowerCase();
    if (host === "") {
      const sourceUrl = String((finding.link_summary as Record<string, unknown> | undefined)?.source_url ?? "");
      if (sourceUrl === "") continue;
      try {
        host = new URL(sourceUrl).hostname.toLowerCase().replace(/\.+$/, "");
      } catch {
        continue;
      }
    }
    const o = obs(host);
    o.families.add("ahrefs-spam-signals");
    pushRule(o, "link-grade-target-scope-consensus");
    const linkType = String((finding.link_summary as Record<string, unknown> | undefined)?.link_type ?? "");
    const isSpam = finding.rule_hits !== undefined
      ? (finding.rule_hits as Array<Record<string, unknown>>).some(
          (hit) => ((hit.matched_signals ?? {}) as Record<string, unknown>).is_spam === true,
        )
      : false;
    if ((linkType === "sponsored" || linkType === "ugc") && !isSpam) o.sponsoredOrUgcUnflagged = true;
  }
  for (const finding of topicality) {
    if (String(finding.detector_id ?? "") !== "patent-source-topicality" || String(finding.scope ?? "") !== "target") {
      continue;
    }
    const evidence = finding.evidence as Record<string, unknown> | undefined;
    const hosts = new Set<string>();
    const backlinkRows = Array.isArray(evidence?.backlink_rows) ? (evidence?.backlink_rows as unknown[]) : [];
    for (const row of backlinkRows) {
      if (typeof row !== "object" || row === null) continue;
      const urlFrom = (row as Record<string, unknown>).url_from;
      if (typeof urlFrom !== "string" || urlFrom === "") continue;
      try {
        hosts.add(hostFromUrl(urlFrom));
      } catch {
        continue;
      }
    }
    const domainRows = Array.isArray(evidence?.referring_domain_rows) ? (evidence?.referring_domain_rows as unknown[]) : [];
    for (const row of domainRows) {
      if (typeof row !== "object" || row === null) continue;
      const domain = (row as Record<string, unknown>).domain;
      if (typeof domain !== "string") continue;
      const host = domain.toLowerCase().replace(/\.+$/, "");
      if (host !== "") hosts.add(host);
    }
    for (const host of hosts) {
      const o = obs(host);
      o.families.add("patent-source-topicality");
      pushRule(o, "topicality-corroborated");
    }
  }
  return byHost;
};

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

const main = (): void => {
  const flags = parseFlags(process.argv.slice(2), ["--manifest", "--rules-path", "--spam-signals-path"]);
  const manifestArg = flags.get("--manifest");
  if (manifestArg === undefined) fail("missing-manifest-arg", "--manifest <path> required");
  const manifestPath: string = manifestArg;
  const rules = loadRules(flags.get("--rules-path") ?? RULES_DEFAULT);

  const result = (() => {
    try {
      return rebuild(manifestPath, { recordPulledAt: false });
    } catch (error) {
      if (error instanceof RebuildRefusal) fail(error.code.toLowerCase(), error.detail);
      throw error;
    }
  })();
  const pull = result.target;
  const manifest = pull.manifest as ManifestRecord;
  const runRoot = dirname(manifestPath);

  const tokens = manifest.target_site_tokens as TargetSiteTokens | undefined;
  if (tokens === undefined) fail("missing-target-site-tokens", manifestPath);
  const windowDays = Number(manifest.toxicity_window_days);
  if (!Number.isFinite(windowDays)) fail("missing-toxicity-window", manifestPath);

  const linkGradesPath = join(runRoot, "analysis", "link-grades.json");
  const linkGradesRaw = existsSync(linkGradesPath)
    ? readJsonFile<ManifestRecord[] | { findings?: ManifestRecord[] }>(linkGradesPath)
    : [];
  const linkGrades = Array.isArray(linkGradesRaw) ? linkGradesRaw : (linkGradesRaw.findings ?? []);
  const topicalityPath = join(runRoot, "analysis", "source-topicality-findings.json");
  const topicality = existsSync(topicalityPath)
    ? (readJsonFile<ManifestRecord[]>(topicalityPath) as ManifestRecord[])
    : [];

  const marksPath = join(runRoot, "analysis", "disavow-legit-marks.json");
  let marks: Array<{ host: string; content_class: string; reason: string }> = [];
  if (existsSync(marksPath)) {
    try {
      const parsed = readJsonFile<{ marks?: unknown }>(marksPath);
      if (!Array.isArray(parsed.marks)) throw new Error("marks");
      marks = (parsed.marks as Array<Record<string, unknown>>).map((m) => {
        if (typeof m.host !== "string" || typeof m.content_class !== "string" || typeof m.reason !== "string") {
          throw new Error("mark fields");
        }
        return { host: m.host.toLowerCase(), content_class: m.content_class, reason: m.reason };
      });
    } catch {
      fail("legit-marks-malformed", marksPath);
    }
  }

  const justification = (manifest.disavow_justification ?? {}) as Record<string, unknown>;
  if (justification.status === "justified" && justification.evidence === "coordinated-negative-seo-surge") {
    fail("surge-justification-invalid", "surge evidence cannot justify a disavow");
  }
  const uploadAdvice =
    justification.status === "justified" &&
    (justification.evidence === "manual-action" || justification.evidence === "known-pbn-history")
      ? "recommended"
      : "optional";

  const targetHost = (() => {
    try {
      return new URL(String(manifest.target_url ?? "")).hostname.toLowerCase().replace(/\.+$/, "");
    } catch {
      return "";
    }
  })();
  const protectedDomains = (Array.isArray(manifest.protected_domains) ? manifest.protected_domains : [])
    .map((p) => {
      const record = p as Record<string, unknown>;
      return { host: String(record.host ?? "").toLowerCase(), scope: String(record.scope ?? "host"), reason: String(record.reason ?? "") };
    })
    .filter((p) => p.host !== "");
  // The target host is protected by construction even when the gate did not write it.
  if (targetHost !== "" && !protectedDomains.some((p) => p.host === targetHost)) {
    protectedDomains.push({ host: targetHost, scope: "host-and-subdomains", reason: "target site" });
  }
  const protectedDomainsForManifest = protectedDomains;

  const ctx: TierContext = {
    tokens,
    signals: loadSpamSignals(flags.get("--spam-signals-path") ?? SPAM_SIGNALS_DIR),
    params: loadTierParameters(),
    taxonomy: resolveClusterTaxonomy(tokens),
    anchorParams: rules.anchorParams,
  };
  const toxicRows = tierize(pull, windowDays, ctx);

  const observations = buildObservations(toxicRows, linkGrades, topicality, rules, rules.linkGrades);
  const protectedExclusions: Array<{ host: string; reason: string }> = [];
  for (const host of [...observations.keys()].sort()) {
    if (hostIsProtected(host, protectedDomains)) {
      observations.delete(host);
      const match = protectedDomains.find(
        (p) =>
          (p.scope === "host-and-subdomains" && (host === p.host || host.endsWith(`.${p.host}`))) || host === p.host,
      );
      protectedExclusions.push({ host, reason: match?.reason ?? "protected" });
    }
  }

  interface RenderedCandidate {
    host: string;
    entry: string;
    detector_ids: string[];
    rule_ids: string[];
    source_ids: string[];
    reason_label: string;
    review_comment: string | null;
  }

  const rendered: RenderedCandidate[] = [];
  const singleDetector: Array<{ host: string; detector_ids: string[]; rule_ids: string[] }> = [];
  const qualifyingMarkHosts = new Set<string>();

  for (const [host, obs] of [...observations.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const detectorIds = [...obs.families].map((f) => DETECTOR_LABELS[f] ?? f).sort();
    const consensus = obs.families.size >= rules.minDistinctDetectorFamilies;
    const sponsoredOk = !obs.sponsoredOrUgcUnflagged ||
      rules.sponsoredRequires.some((req) => {
        if (req === "patent-source-topicality") return obs.families.has("patent-source-topicality");
        if (req === "toxicity-tiering:tier_2" || req === "toxicity-tiering:tier_3") {
          const tier: Tier = req.endsWith("tier_2") ? "Tier 2" : "Tier 3";
          return toxicRows.some((r) => hostOf(r.row) === host && r.tier === tier);
        }
        return false;
      });
    if (!consensus || !sponsoredOk) {
      singleDetector.push({ host, detector_ids: detectorIds, rule_ids: obs.rules });
      continue;
    }
    qualifyingMarkHosts.add(host);
    const mark = marks.find((m) => m.host === host);
    const reasonLabel =
      rules.ruleOrder.find((id) => obs.rules.includes(id) && rules.renderLabels[id] !== undefined) !== undefined
        ? rules.renderLabels[
            rules.ruleOrder.find((id) => obs.rules.includes(id) && rules.renderLabels[id] !== undefined) as string
          ]
        : "corroborated toxic candidate";
    rendered.push({
      host,
      entry: `${rules.domainPrefix}${host}`,
      detector_ids: detectorIds,
      rule_ids: obs.rules,
      source_ids: [host],
      reason_label: reasonLabel,
      review_comment: mark !== undefined ? `# review: ${host} - ${mark.content_class} - ${mark.reason}` : null,
    });
  }
  const marksIgnored = marks.filter((m) => !qualifyingMarkHosts.has(m.host)).map((m) => m.host);

  // TLD review uses exact source hosts across the full backlink export.
  const allObservedHosts: string[] = [...new Set(pull.links.map(hostOf))];
  const tldComments: string[] = [];
  const tldReview: Array<{ tld: string; hosts: string[]; toxic_count: number; share: number }> = [];
  if (rules.tldAdopted) {
    for (const tld of [...new Set(rendered.map((r) => tldOf(r.host)))].sort()) {
      const under = rendered.filter((r) => tldOf(r.host) === tld);
      const observedUnder = allObservedHosts.filter((h) => tldOf(h) === tld);
      const share = observedUnder.length === 0 ? 0 : under.length / observedUnder.length;
      if (under.length >= rules.tldMinToxicCount && share >= rules.tldShareAtLeast) {
        tldComments.push(
          rules.tldCommentTemplate
            .replace("{tld}", tld)
            .replace("{toxic_count}", String(under.length))
            .replace("{share}", share.toFixed(2)),
        );
        tldReview.push({ tld, hosts: under.map((r) => r.host).sort(), toxic_count: under.length, share });
      }
    }
  }

  // Prior list: read only from the derived fixed place seo/<slug>/disavow/.
  // Validated entries and comment lines carry verbatim into the cumulative
  // list; a prior line covering a protected host halts. A txt-only place (no
  // prior.yaml) is malformed; absent place or recorded status:none both render
  // an explicit baseline.
  const priorPlace = readPriorPlace(priorDisavowDir(manifestPath));
  const priorMeta =
    priorPlace.state === "absent" ? null
    : priorPlace.meta === null ? fail("prior-meta-malformed", `${priorPlace.dir}: prior.txt without prior.yaml`)
    : priorPlace.meta;
  const priorStatus = priorMeta === null ? "absent" : priorMeta.status;
  const priorSource = priorMeta === null ? "none recorded" : priorMeta.source;
  const priorPath = priorPlace.state === "present" ? priorPlace.priorFile : null;
  const priorLines: string[] = [];
  const priorComments: string[] = [];
  if (priorPath !== null) {
    for (const rawLine of readFileSync(priorPath, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (line === "") continue;
      if (line.startsWith("#")) {
        priorComments.push(line);
        continue;
      }
      if (isBareUrlLine(line) && line.length > rules.maxUrlChars) {
        fail("per-url-line-length-exceeded", `${priorPath}: '${line.slice(0, 60)}...'`);
      }
      const host = extractHost(line);
      if (host === null) fail("prior-disavow-malformed", `${priorPath}: malformed line '${line}'`);
      const coversProtectedSubdomain: boolean = !isBareUrlLine(line) && protectedDomains.some(
        (protectedDomain) => protectedDomain.host.endsWith(`.${host}`),
      );
      if (hostIsProtected(host, protectedDomains) || coversProtectedSubdomain) {
        fail("protected-prior-conflict", `${priorPath}: '${line}' covers a protected host`);
      }
      priorLines.push(line);
    }
  }

  const banner =
    "# CAUTION: disavow justification not established for this run; these lines are review suggestions - confirm with the site owner before upload";
  const headerOf = (file: string): string[] => [
    `# ${file}`,
    `# Site: ${String(manifest.target_url ?? "")}`,
    `# Run: ${String(manifest.run_id ?? "")} (${String(manifest.pulled_at ?? "")})`,
    "# Scope: exact source hosts only; review every line before upload",
  ];

  const uploadable = rendered.filter((r) => r.review_comment === null);
  const reviewComments = rendered.map((r) => r.review_comment).filter((c): c is string => c !== null);

  const disavowLines = [...headerOf("disavow.txt")];
  if (justification.status !== "justified") disavowLines.push(banner);
  for (const candidate of [...uploadable].sort((a, b) => a.entry.localeCompare(b.entry))) {
    disavowLines.push(`# reason: ${candidate.reason_label}`);
    disavowLines.push(candidate.entry);
  }
  disavowLines.push(...reviewComments);
  const disavowText = `${disavowLines.join("\n")}\n`;

  const tldText = `${[...headerOf("disavow-tld-aggressive.txt"), ...tldComments].join("\n")}\n`;

  const entriesByIdentity: Map<string, string> = new Map();
  for (const entry of [...priorLines, ...uploadable.map((r) => r.entry)]) {
    const identity: string = isBareUrlLine(entry)
      ? `url:${new URL(entry).href}`
      : `domain:${extractHost(entry)}`;
    if (!entriesByIdentity.has(identity)) entriesByIdentity.set(identity, entry);
  }
  const mergedEntries: string[] = [...entriesByIdentity.values()].sort((a, b) => a.localeCompare(b));
  const cumulativeLines = [
    ...headerOf("disavow-cumulative.txt"),
    `# prior status: ${priorStatus}`,
    `# prior source: ${priorSource}`,
    `# prior count: ${priorLines.length}`,
    `# new count: ${uploadable.length}`,
    `# final count: ${mergedEntries.length}`,
    ...(justification.status !== "justified" ? [banner] : []),
    ...priorComments,
    ...mergedEntries,
  ];
  const cumulativeText = `${cumulativeLines.join("\n")}\n`;

  const dataLines = cumulativeLines.length;
  if (dataLines > rules.maxLinesTotal) fail("cumulative-line-limit-exceeded", `${dataLines} lines`);
  const byteCount = Buffer.byteLength(cumulativeText, "utf8");
  if (byteCount > rules.maxBytesTotal) fail("cumulative-file-size-exceeded", `${byteCount} bytes`);

  const csvHeader =
    "Tier,Reason,Cluster,Anchor,Referring domain,Referring page URL,Target URL,First seen,Last seen,DR,Type,Nofollow,Ahrefs Is spam,Platform,Page type";
  const csvRows = toxicRows.map(({ tier, reason, cluster, row }) => [
    tier,
    reason,
    cluster,
    row.anchor,
    hostOf(row),
    row.url_from,
    row.url_to,
    row.first_seen_link,
    row.last_seen,
    String(row.domain_rating_source),
    row.link_type,
    String(row.rel_attributes.nofollow),
    row.is_spam === null ? "" : String(row.is_spam),
    String(row.extra.platform ?? row.extra.Platform ?? ""),
    String(row.extra.page_type ?? row.extra["Page type"] ?? ""),
  ]);
  writeTextAtomic(join(runRoot, "raw", "toxic-links.csv"), csvText(csvHeader, csvRows));

  const generatedAt = String(manifest.pulled_at ?? "");
  const tierCounts: Record<string, number> = { "Tier 0": 0, "Tier 1": 0, "Tier 2": 0, "Tier 3": 0 };
  const byCluster: Record<string, number> = {};
  const byReason: Record<string, number> = {};
  for (const { tier, reason, cluster } of toxicRows) {
    tierCounts[tier] += 1;
    byReason[reason] = (byReason[reason] ?? 0) + 1;
    if (cluster !== "") byCluster[cluster] = (byCluster[cluster] ?? 0) + 1;
  }
  const flaggedHosts = [...new Set(toxicRows.filter((r) => r.tier !== "Tier 0").map((r) => hostOf(r.row)))].sort();
  const toxicitySummary = {
    generated_at: generatedAt,
    toxicity_window_days: windowDays,
    total_in_window: toxicRows.length,
    by_tier: tierCounts,
    by_cluster: byCluster,
    by_reason: byReason,
    flagged_hosts: flaggedHosts,
  };
  writeJsonAtomic(join(runRoot, "raw", "toxic-links-summary.json"), toxicitySummary);

  const disavowSummary = {
    generated_at: generatedAt,
    upload_advice: uploadAdvice,
    per_domain_count: uploadable.length,
    rendered_candidates: rendered,
    single_detector_candidates: singleDetector,
    tld_review: tldReview,
    prior_status: priorStatus,
    prior_source: priorSource,
    prior_file: priorPath === null ? null : basename(priorPath),
    prior_lines: priorLines.length,
    cumulative_count: mergedEntries.length,
    marks_ignored: marksIgnored.sort(),
    protected_exclusions: protectedExclusions,
  };
  writeJsonAtomic(manifestPath, {
    ...manifest,
    protected_domains: protectedDomainsForManifest,
    toxicity_summary: toxicitySummary,
    disavow_summary: disavowSummary,
  });

  writeTextAtomic(join(runRoot, "disavow.txt"), disavowText);
  writeTextAtomic(join(runRoot, "disavow-tld-aggressive.txt"), tldText);
  writeTextAtomic(join(runRoot, "disavow-cumulative.txt"), cumulativeText);

  process.stdout.write(
    `${JSON.stringify({ status: "ok", per_domain_count: uploadable.length, flagged_hosts: flaggedHosts.length })}\n`,
  );
};

try {
  main();
} catch (error) {
  if (error instanceof PriorDisavowError) fail(error.code, error.detail);
  if (error instanceof RebuildRefusal) fail(error.code.toLowerCase(), error.detail);
  throw error;
}
