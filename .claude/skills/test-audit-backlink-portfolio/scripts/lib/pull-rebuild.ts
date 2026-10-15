import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

// Deterministic rebuild of the analysis inputs from raw CSVs on disk.
// Implements subroutines/data/csv-normalise.md, analysis/anchor-classification.md,
// analysis/anchor-cluster-keywords.md, libraries/free-text-stripping.md and the
// cluster identity rules in libraries/run-diff-contract.md. Standalone: no
// import from run-ahrefs.ts or ahrefs-pull.ts.

export class RebuildRefusal extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = "RebuildRefusal";
    this.code = code;
    this.detail = detail;
  }
}

export interface TargetSiteTokens {
  domain_tokens?: string[];
  brand_tokens?: string[];
  location_tokens?: string[];
  service_tokens?: string[];
  competitor_domain_tokens?: string[];
  body_scrape_sentinels?: string[];
  cluster_taxonomy?: Record<string, string[]>;
}

export interface PullManifest {
  run_id: string;
  site_slug: string;
  target_url: string;
  pulled_at: string;
  input_source: "ahrefs-api" | "user-csv";
  quota_cost: number | null;
  competitor_slug?: string;
  competitor_brands?: Record<string, { brands: string[]; source: string }>;
  target_site_tokens?: TargetSiteTokens;
  unknown_headers: {
    anchors: string[];
    referring_domains: string[];
    backlinks: string[];
  };
  pulls?: Array<{ endpoint: string; cost: number | null; cost_warning?: string }>;
  [key: string]: unknown;
}

export interface AnchorSummaryRow {
  anchor: string;
  links_to_target: number;
  refdomains: number;
  refpages: number;
  dofollow_links: number;
  top_domain_rating: number;
  first_seen: string;
  last_seen: string;
  is_spam: boolean | null;
  extra: Record<string, string>;
}

export interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  links_to_target: number;
  first_seen: string;
  last_seen: string;
  traffic_domain: number | null;
  is_spam: boolean | null;
  extra: Record<string, string>;
}

export interface BacklinkRow {
  link_id: string;
  url_from: string;
  url_from_domain: string;
  url_to: string;
  anchor: string;
  link_type: string;
  rel_attributes: { nofollow: boolean; ugc: boolean; sponsored: boolean };
  is_redirect: boolean;
  is_spam: boolean | null;
  spam_score_raw?: string;
  domain_rating_source: number;
  url_rating_source: number;
  traffic: number | null;
  first_seen_link: string;
  last_visited: string;
  last_seen: string;
  link_status: string;
  snippet_left?: string;
  snippet_right?: string;
  extra: Record<string, string>;
}

export interface BacklinkPull {
  manifest: PullManifest;
  anchors: AnchorSummaryRow[];
  referring_domains: ReferringDomainRow[];
  links: BacklinkRow[];
}

export interface ClassifiedAnchorSummaryRow extends AnchorSummaryRow {
  bucket: "branded" | "naked-url" | "exact-match" | "generic" | "other-spam";
  other_spam_kind?: "spam" | "other";
  confidence: "high" | "medium" | "low";
  evidence: string;
  free_text_residual: string;
  strip_evidence: StripEvidence[];
}

export interface ClusteredAnchorSummaryRow extends ClassifiedAnchorSummaryRow {
  cluster_id?: string;
}

export interface RebuiltPull extends BacklinkPull {
  classified_anchors: ClassifiedAnchorSummaryRow[];
  clustered_anchors: ClusteredAnchorSummaryRow[];
}

export interface RebuildResult {
  target: RebuiltPull;
  competitors: Record<string, RebuiltPull>;
}

export type ManifestRecord = Record<string, unknown>;
type CsvSource = "anchors" | "referring_domains" | "backlinks";

const REQUIRED_COLUMNS: Record<CsvSource, string[]> = {
  anchors: ["anchor", "links_to_target", "refdomains", "refpages"],
  referring_domains: ["domain", "domain_rating", "links_to_target", "first_seen", "last_seen"],
  backlinks: [
    "url_from",
    "url_to",
    "anchor",
    "link_type",
    "domain_rating_source",
    "url_rating_source",
    "first_seen_link",
    "last_visited",
    "is_dofollow",
  ],
};

// Per-file canonical column order. Alias collisions (a shared alias on two
// canonical names) resolve to the earliest canonical name listed here, which
// follows the alias-map declaration order.
const FILE_COLUMNS: Record<CsvSource, string[]> = {
  anchors: [
    "anchor",
    "links_to_target",
    "refdomains",
    "refpages",
    "dofollow_links",
    "top_domain_rating",
    "first_seen",
    "last_seen",
    "is_spam",
  ],
  referring_domains: [
    "domain",
    "domain_rating",
    "links_to_target",
    "first_seen",
    "last_seen",
    "traffic_domain",
    "is_spam",
  ],
  backlinks: [
    "url_from",
    "url_from_domain",
    "url_to",
    "anchor",
    "link_type",
    "domain_rating_source",
    "url_rating_source",
    "first_seen_link",
    "last_seen",
    "last_visited",
    "is_nofollow",
    "is_ugc",
    "is_sponsored",
    "is_redirect",
    "is_dofollow",
    "is_spam",
    "traffic",
    "link_status",
    "snippet_left",
    "snippet_right",
    "spam_score_raw",
  ],
};

// Alias map verbatim from subroutines/data/csv-normalise.md.
const CANONICAL_TO_ALIASES: Record<string, string[]> = {
  anchor: ["Anchor", "Anchor Text"],
  links_to_target: ["Backlinks", "Links to target"],
  refdomains: ["Referring Domains", "Ref. domains"],
  refpages: ["Referring Pages", "Ref. pages"],
  dofollow_links: ["Dofollow Backlinks", "Dofollow links"],
  top_domain_rating: ["Top DR", "Top Domain Rating"],
  first_seen: ["First Seen"],
  last_seen: ["Last Seen", "Last Check"],
  is_spam: ["Is Spam", "Spam"],
  domain: ["Domain", "Referring Domain"],
  domain_rating: ["DR", "Domain Rating"],
  traffic_domain: ["Domain Traffic", "Domain organic traffic"],
  url_from: ["Backlink URL", "Referring Page URL", "Source URL", "URL"],
  url_from_domain: ["Source Domain", "Referring Domain", "Domain"],
  url_to: ["Target URL", "Target"],
  link_type: ["Link Type", "Type", "Type Of Link"],
  is_nofollow: ["Nofollow", "Is Nofollow"],
  is_ugc: ["UGC", "Is UGC"],
  is_sponsored: ["Sponsored", "Is Sponsored"],
  is_redirect: ["Redirect", "Is Redirect"],
  is_dofollow: ["Dofollow", "Is Dofollow"],
  domain_rating_source: ["Source DR", "Referring DR"],
  url_rating_source: ["UR", "URL Rating", "Source UR"],
  traffic: ["Page Traffic", "Traffic", "Source Traffic"],
  first_seen_link: ["First Seen", "First Seen Link"],
  last_visited: ["Last Check", "Last Visited"],
  link_status: ["Status", "Link Status"],
  snippet_left: ["Anchor Surrounding (left)", "Snippet Left"],
  snippet_right: ["Anchor Surrounding (right)", "Snippet Right"],
  spam_score_raw: ["Spam Score", "SS", "Spam Score (0-100)"],
};

// Closed generic phrase set: the phrases anchor-classification.md names plus
// the brief-extended entries, compared after punctuation normalization.
const GENERIC_PHRASES = [
  "click here",
  "read more",
  "this article",
  "website",
  "schedule service",
  "schedule now!",
  "homepage",
  "careers",
  "locations",
  "financing",
];

// Day-1 explicit spam phrases from anchor-classification.md; the row's is_spam
// flag is the second signal in the same set.
const SPAM_PHRASES = [
  "buy backlinks",
  "rank fast",
  "seo links",
  "casino",
  "crypto trading signals",
  "essay writing",
  "spam directory",
];

// Default fallback taxonomy verbatim from anchor-cluster-keywords.md.
export const DEFAULT_CLUSTER_TAXONOMY: Record<string, string[]> = {
  Repair: ["repair"],
  "Installation Service": ["installation service", "installation", "install service"],
  Inspection: ["inspection service", "inspection provider", "inspections", "inspection"],
  Maintenance: ["maintenance", "maintenance service", "recurring service"],
  Support: ["support"],
  Consulting: ["consulting"],
  Assessment: ["assessment"],
  Scheduling: ["scheduling"],
  Planning: ["planning"],
  "Follow-up": ["follow-up", "follow-up service"],
  "Urgent Service": ["urgent service", "urgent services"],
  "Service Provider (general)": ["service provider", "service work"],
  "Core Service (general)": ["core service"],
};

const CSV_FILES: Array<{ source: CsvSource; file: string; missingCode: string; competitorMissingCode: string }> = [
  { source: "anchors", file: "anchors.csv", missingCode: "MISSING_ANCHORS_CSV", competitorMissingCode: "MISSING_COMPETITOR_ANCHORS_CSV" },
  { source: "referring_domains", file: "referring-domains.csv", missingCode: "MISSING_REFERRING_DOMAINS_CSV", competitorMissingCode: "MISSING_COMPETITOR_REFERRING_DOMAINS_CSV" },
  { source: "backlinks", file: "backlinks.csv", missingCode: "MISSING_BACKLINKS_CSV", competitorMissingCode: "MISSING_COMPETITOR_BACKLINKS_CSV" },
];

const sha1 = (value: string): string => createHash("sha1").update(value).digest("hex");

const escapeRegExp = (value: string): string => value.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");

// run-diff-contract.md normalization: lowercase, punctuation to space,
// whitespace collapsed.
export const normalizeLabel = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

export const readJsonFile = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export const writeJsonAtomic = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(tempPath, path);
};

export const writeTextAtomic = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, content, "utf8");
  renameSync(tempPath, path);
};

const csvEscape = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

export const csvText = (header: string, rows: string[][]): string =>
  `${[header, ...rows.map((row) => row.map(csvEscape).join(","))].join("\n")}\n`;

// Quoted-cell CSV parser: "" escapes, quoted embedded commas/newlines, CRLF.
export const parseCsvRows = (text: string, path: string): string[][] => {
  const rows: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  const pushField = (): void => {
    record.push(field);
    field = "";
  };
  const pushRow = (): void => {
    pushField();
    rows.push(record);
    record = [];
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      pushField();
    } else if (ch === "\n") {
      pushRow();
    } else if (ch === "\r") {
      if (text[i + 1] !== "\n") pushRow();
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new RebuildRefusal("MALFORMED_CSV", `${path}: unterminated quoted field`);
  if (field !== "" || record.length > 0) pushRow();
  return rows.filter((row) => !(row.length === 1 && row[0] === ""));
};

interface ResolvedTable {
  rows: Array<{ canonical: Record<string, string>; extra: Record<string, string> }>;
  unknownHeaders: string[];
}

const parseCsvFile = (source: CsvSource, path: string, headerRefusalCode: string): ResolvedTable => {
  const grid = parseCsvRows(readFileSync(path, "utf8"), path);
  if (grid.length === 0) {
    throw new RebuildRefusal(headerRefusalCode, `${path}: ${REQUIRED_COLUMNS[source].join(",")}`);
  }
  const header = [...grid[0]];
  if (header.length > 0) header[0] = header[0].replace(/^\uFEFF/, "");
  const known = FILE_COLUMNS[source];
  const indexByCanonical = new Map<string, number>();
  const unknownHeaders: string[] = [];
  header.forEach((name, index) => {
    const canonical = known.find((candidate) =>
      candidate === name || (CANONICAL_TO_ALIASES[candidate] ?? []).includes(name));
    if (canonical === undefined) {
      unknownHeaders.push(name);
      return;
    }
    if (!indexByCanonical.has(canonical)) indexByCanonical.set(canonical, index);
  });
  const missing = REQUIRED_COLUMNS[source].filter((column) => !indexByCanonical.has(column));
  if (missing.length > 0) {
    throw new RebuildRefusal(headerRefusalCode, `${path}: ${missing.join(",")}`);
  }
  const unknownIndexes = header
    .map((name, index) => ({ name, index }))
    .filter(({ name, index }) => {
      const canonical = known.find((candidate) =>
        candidate === name || (CANONICAL_TO_ALIASES[candidate] ?? []).includes(name));
      return canonical === undefined || indexByCanonical.get(canonical) !== index;
    });
  const rows = grid.slice(1).map((cells) => {
    const canonical: Record<string, string> = {};
    for (const [column, index] of indexByCanonical) {
      canonical[column] = cells[index] ?? "";
    }
    const extra: Record<string, string> = {};
    for (const { name, index } of unknownIndexes) {
      extra[name] = cells[index] ?? "";
    }
    return { canonical, extra };
  });
  return { rows, unknownHeaders };
};

const toNumber = (cell: string): number => {
  const value = Number(cell);
  return Number.isNaN(value) ? 0 : value;
};

const toNumberOrNull = (cell: string): number | null => {
  if (cell === "") return null;
  const value = Number(cell);
  return Number.isNaN(value) ? null : value;
};

const toBool = (cell: string | undefined): boolean =>
  cell !== undefined && ["true", "1", "yes"].includes(cell.trim().toLowerCase());

const toBoolOrNull = (cell: string): boolean | null =>
  cell.trim() === "" ? null : toBool(cell);

const buildAnchorRows = (table: ResolvedTable): AnchorSummaryRow[] =>
  table.rows.map(({ canonical, extra }) => ({
    anchor: canonical.anchor ?? "",
    links_to_target: toNumber(canonical.links_to_target ?? ""),
    refdomains: toNumber(canonical.refdomains ?? ""),
    refpages: toNumber(canonical.refpages ?? ""),
    dofollow_links: toNumber(canonical.dofollow_links ?? ""),
    top_domain_rating: toNumber(canonical.top_domain_rating ?? ""),
    first_seen: canonical.first_seen ?? "",
    last_seen: canonical.last_seen ?? "",
    is_spam: toBoolOrNull(canonical.is_spam ?? ""),
    extra,
  }));

const buildReferringDomainRows = (table: ResolvedTable): ReferringDomainRow[] =>
  table.rows.map(({ canonical, extra }) => ({
    domain: canonical.domain ?? "",
    domain_rating: toNumber(canonical.domain_rating ?? ""),
    links_to_target: toNumber(canonical.links_to_target ?? ""),
    first_seen: canonical.first_seen ?? "",
    last_seen: canonical.last_seen ?? "",
    traffic_domain: toNumberOrNull(canonical.traffic_domain ?? ""),
    is_spam: toBoolOrNull(canonical.is_spam ?? ""),
    extra,
  }));

const hostFromUrl = (value: string): string => {
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value) ? value : `https://${value}`;
  return new URL(candidate).hostname.toLowerCase().replace(/^www\./, "").replace(/\.+$/, "");
};

const buildBacklinkRows = (table: ResolvedTable): BacklinkRow[] =>
  table.rows.map(({ canonical, extra }) => {
    const urlFrom = canonical.url_from ?? "";
    const urlTo = canonical.url_to ?? "";
    const anchor = canonical.anchor ?? "";
    const hasNofollow = canonical.is_nofollow !== undefined;
    const row: BacklinkRow = {
      link_id: sha1(`${urlFrom}|${urlTo}|${anchor}`),
      url_from: urlFrom,
      url_from_domain: canonical.url_from_domain?.trim() ? canonical.url_from_domain : hostFromUrl(urlFrom),
      url_to: urlTo,
      anchor,
      link_type: canonical.link_type ?? "",
      rel_attributes: {
        nofollow: hasNofollow ? toBool(canonical.is_nofollow) : !toBool(canonical.is_dofollow),
        ugc: toBool(canonical.is_ugc),
        sponsored: toBool(canonical.is_sponsored),
      },
      is_redirect: toBool(canonical.is_redirect),
      is_spam: toBoolOrNull(canonical.is_spam ?? ""),
      domain_rating_source: toNumber(canonical.domain_rating_source ?? ""),
      url_rating_source: toNumber(canonical.url_rating_source ?? ""),
      traffic: toNumberOrNull(canonical.traffic ?? ""),
      first_seen_link: canonical.first_seen_link ?? "",
      last_visited: canonical.last_visited ?? "",
      last_seen: canonical.last_seen ?? "",
      link_status: canonical.link_status ?? "",
      extra: { ...extra, ...(canonical.is_dofollow !== undefined ? { is_dofollow: canonical.is_dofollow } : {}) },
    };
    if (canonical.spam_score_raw !== undefined && canonical.spam_score_raw !== "") {
      row.spam_score_raw = canonical.spam_score_raw;
    }
    if (canonical.snippet_left !== undefined && canonical.snippet_left !== "") {
      row.snippet_left = canonical.snippet_left;
    }
    if (canonical.snippet_right !== undefined && canonical.snippet_right !== "") {
      row.snippet_right = canonical.snippet_right;
    }
    return row;
  });

// libraries/free-text-stripping.md: URL forms first, then bare domain tokens,
// then brand tokens, whitespace collapse, lowercase.
const URL_FORM = /(?:https?:\/\/|\/\/)[^\s"'<>]+|www\.[^\s"'<>]+/gi;

// "&" reads as "and": normalized on anchor text after URL forms strip (so a
// foreign URL's query ampersands never reach token matching) and on token
// patterns before regex construction.
const normalizeAmpersand = (value: string): string => value.replace(/\s*&\s*/g, " and ");

export interface StripEvidence {
  kind: "url" | "domain" | "brand";
  token: string;
  matched_text: string;
}

export interface StrippedText {
  residual: string;
  evidence: StripEvidence[];
}


export const stripFreeText = (anchor: string, domainTokens: string[], brandTokens: string[]): StrippedText => {
  const evidence: StripEvidence[] = [];
  const apexes = new Map<string, string>();
  for (const token of domainTokens) {
    const apex = token.toLowerCase().replace(/^www\./, "");
    if (!apexes.has(apex)) apexes.set(apex, token);
  }
  let text = anchor.replace(URL_FORM, (match) => {
    const host = match
      .replace(/^https?:\/\//i, "")
      .replace(/^\/\//, "")
      .split(/[/?#]/)[0]
      .split(":")[0]
      .toLowerCase()
      .replace(/\.+$/, "");
    const apex = host.replace(/^www\./, "");
    const owner = apexes.get(host) ?? apexes.get(apex);
    if (owner === undefined) return match;
    evidence.push({ kind: "url", token: owner, matched_text: match });
    return " ";
  });
  text = normalizeAmpersand(text);
  const stripTokens = (tokens: string[], kind: "domain" | "brand"): void => {
    const boundary = kind === "domain" ? "(?<![a-z0-9])" : "(?<![a-z0-9.])";
    for (const token of [...tokens].sort((a, b) => b.length - a.length)) {
      const patternText = normalizeAmpersand(token);
      if (patternText === "") continue;
      const pattern = new RegExp(`${boundary}${escapeRegExp(patternText)}(?![a-z0-9.])`, "gi");
      text = text.replace(pattern, (match) => {
        evidence.push({ kind, token, matched_text: match });
        return " ";
      });
    }
  };
  stripTokens(domainTokens, "domain");
  stripTokens(brandTokens, "brand");
  const residual = text.replace(/\s+/g, " ").trim().toLowerCase();
  return { residual, evidence };
};

const GENERIC_SET = new Set(GENERIC_PHRASES.map(normalizeLabel));

const evidenceString = (bucket: string, rule: string, matched: string, residual: string): string =>
  `bucket=${bucket};rule=${rule};matched=${matched};residual=${residual}`;

const classifyAnchors = (
  rows: AnchorSummaryRow[],
  tokens: TargetSiteTokens | undefined,
): ClassifiedAnchorSummaryRow[] => {
  if (tokens === undefined) throw new RebuildRefusal("MISSING_TARGET_SITE_TOKENS", "");
  const domainTokens = tokens.domain_tokens ?? [];
  const brandTokens = tokens.brand_tokens ?? [];
  const serviceTokens = tokens.service_tokens ?? [];
  return rows.map((row) => {
    const { residual, evidence } = stripFreeText(row.anchor, domainTokens, brandTokens);
    const base: ClassifiedAnchorSummaryRow = {
      ...row,
      bucket: "other-spam",
      confidence: "low",
      evidence: "",
      free_text_residual: residual,
      strip_evidence: evidence,
    };
    const urlOrDomain = evidence.find((item) => item.kind === "url") ?? evidence.find((item) => item.kind === "domain");
    if (residual === "" && urlOrDomain !== undefined) {
      base.bucket = "naked-url";
      base.confidence = "high";
      base.evidence = evidenceString("naked-url", "naked-url", urlOrDomain.matched_text, residual);
      return base;
    }
    const brandHit = evidence.find((item) => item.kind === "brand");
    if (brandHit !== undefined) {
      base.bucket = "branded";
      base.confidence = "high";
      base.evidence = evidenceString("branded", "brand-token", brandHit.token, residual);
      return base;
    }
    if (GENERIC_SET.has(normalizeLabel(residual))) {
      base.bucket = "generic";
      base.confidence = "high";
      base.evidence = evidenceString("generic", "generic-phrase", residual, residual);
      return base;
    }
    const serviceHit = serviceTokens
      .filter((token) => token !== "" && residual.includes(token.toLowerCase()))
      .sort((a, b) => b.length - a.length || serviceTokens.indexOf(a) - serviceTokens.indexOf(b))[0];
    if (serviceHit !== undefined) {
      base.bucket = "exact-match";
      base.confidence = evidence.length > 0 ? "medium" : "high";
      base.evidence = evidenceString("exact-match", "service-token", serviceHit, residual);
      return base;
    }
    const spamPhrase = SPAM_PHRASES.find((phrase) => residual.includes(phrase));
    if (row.is_spam === true || spamPhrase !== undefined) {
      base.bucket = "other-spam";
      base.other_spam_kind = "spam";
      base.confidence = "high";
      base.evidence = evidenceString("other-spam", "spam-signal", row.is_spam === true ? "is_spam" : (spamPhrase as string), residual);
      return base;
    }
    base.other_spam_kind = "other";
    base.evidence = evidenceString("other-spam", "fallthrough-other", "", residual);
    return base;
  });
};

// anchor-cluster-keywords.md precedence: non-empty declared taxonomy (casing
// kept) > omitted/non-object > default > present empty object = no clusters.
export const resolveClusterTaxonomy = (tokens: TargetSiteTokens | undefined): Record<string, string[]> | null => {
  const taxonomy = tokens?.cluster_taxonomy;
  if (taxonomy === undefined || taxonomy === null || typeof taxonomy !== "object" || Array.isArray(taxonomy)) {
    return DEFAULT_CLUSTER_TAXONOMY;
  }
  if (Object.keys(taxonomy).length === 0) return null;
  return taxonomy;
};

const clusterAnchors = (
  rows: ClassifiedAnchorSummaryRow[],
  taxonomy: Record<string, string[]> | null,
): ClusteredAnchorSummaryRow[] =>
  rows.map((row) => {
    if (row.bucket !== "exact-match" || taxonomy === null) return { ...row };
    const anchorLower = row.anchor.toLowerCase();
    for (const [clusterId, keywords] of Object.entries(taxonomy)) {
      const ordered = keywords
        .map((keyword, index) => ({ keyword: keyword.toLowerCase(), index }))
        .sort((a, b) => b.keyword.split(/\s+/).length - a.keyword.split(/\s+/).length || a.index - b.index);
      const hit = ordered.find(({ keyword }) =>
        keyword !== "" && (row.free_text_residual.includes(keyword) || anchorLower.includes(keyword)));
      if (hit !== undefined) return { ...row, cluster_id: clusterId };
    }
    return { ...row };
  });

const loadCsvs = (
  dir: string,
  slug: string | undefined,
): { tables: Record<CsvSource, ResolvedTable>; unknownHeaders: PullManifest["unknown_headers"] } => {
  const tables = {} as Record<CsvSource, ResolvedTable>;
  const unknownHeaders = { anchors: [], referring_domains: [], backlinks: [] } as PullManifest["unknown_headers"];
  for (const { source, file, missingCode, competitorMissingCode } of CSV_FILES) {
    const path = join(dir, file);
    if (!existsSync(path)) {
      throw new RebuildRefusal(
        slug === undefined ? missingCode : competitorMissingCode,
        slug === undefined ? path : `${slug}: ${path}`,
      );
    }
    const headerCode = slug === undefined
      ? "HEADER_REQUIRED_COLUMN_MISSING"
      : "COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING";
    const detailPrefix = slug === undefined ? "" : `${slug}: `;
    try {
      tables[source] = parseCsvFile(source, path, headerCode);
    } catch (error) {
      if (error instanceof RebuildRefusal && error.code === headerCode) {
        throw new RebuildRefusal(headerCode, `${detailPrefix}${error.detail}`);
      }
      throw error;
    }
    unknownHeaders[source] = tables[source].unknownHeaders;
  }
  return { tables, unknownHeaders };
};

const baseManifest = (
  manifest: ManifestRecord,
  unknownHeaders: PullManifest["unknown_headers"],
  tokens: TargetSiteTokens | undefined,
): PullManifest => ({
  ...manifest,
  run_id: String(manifest.run_id ?? ""),
  site_slug: String(manifest.site_slug ?? ""),
  target_url: String(manifest.target_url ?? ""),
  pulled_at: String(manifest.pulled_at ?? ""),
  input_source: manifest.input_source === "user-csv" ? "user-csv" : "ahrefs-api",
  quota_cost: typeof manifest.quota_cost === "number" ? manifest.quota_cost : null,
  target_site_tokens: tokens,
  unknown_headers: unknownHeaders,
}) as PullManifest;

// tokensFor resolves after the three CSVs validate so a competitor with
// missing files refuses on the CSV, not on host/token resolution.
const buildPull = (
  manifest: ManifestRecord,
  dir: string,
  tokensFor: () => TargetSiteTokens | undefined,
  slug?: string,
): RebuiltPull => {
  const { tables, unknownHeaders } = loadCsvs(dir, slug);
  const tokens = tokensFor();
  const anchors = buildAnchorRows(tables.anchors);
  const taxonomy = resolveClusterTaxonomy(tokens);
  const classified = classifyAnchors(anchors, tokens);
  const clustered = clusterAnchors(classified, taxonomy);
  const pullManifest = baseManifest(manifest, unknownHeaders, tokens);
  if (slug !== undefined) pullManifest.competitor_slug = slug;
  return {
    manifest: pullManifest,
    anchors,
    referring_domains: buildReferringDomainRows(tables.referring_domains),
    links: buildBacklinkRows(tables.backlinks),
    classified_anchors: classified,
    clustered_anchors: clustered,
  };
};

// plan D5: host comes from manifest.competitors[].host keyed by slug, else the
// side manifest.json target_url, else refusal. The folder slug is never split
// into a host.
const resolveCompetitorHost = (slug: string, dir: string, manifest: ManifestRecord): string => {
  const records = Array.isArray(manifest.competitors) ? manifest.competitors : [];
  const record = records.find(
    (entry): entry is { competitor_slug?: unknown; host?: unknown } =>
      typeof entry === "object" && entry !== null && (entry as ManifestRecord).competitor_slug === slug,
  );
  if (typeof record?.host === "string" && record.host !== "") return hostFromUrl(record.host);
  const sideManifestPath = join(dir, "manifest.json");
  if (existsSync(sideManifestPath)) {
    const side = readJsonFile<ManifestRecord>(sideManifestPath);
    if (typeof side.target_url === "string" && side.target_url !== "") return hostFromUrl(side.target_url);
  }
  throw new RebuildRefusal("MISSING_COMPETITOR_HOST", slug);
};

// plan D3: competitor brand tokens come only from manifest.competitor_brands
// (imported from the site vocabulary by prep/target-resolution); the
// second-level domain label never substitutes for a real brand name.
const competitorTokens = (
  slug: string,
  dir: string,
  manifest: ManifestRecord,
  targetTokens: TargetSiteTokens | undefined,
): TargetSiteTokens => {
  const host = resolveCompetitorHost(slug, dir, manifest);
  const apex = host.replace(/^www\./, "");
  const imported = (manifest.competitor_brands as Record<string, { brands?: unknown }> | undefined)?.[apex];
  const brands = Array.isArray(imported?.brands)
    ? imported.brands.filter((token): token is string => typeof token === "string" && token !== "")
    : [];
  return {
    domain_tokens: [apex, `www.${apex}`],
    brand_tokens: brands,
    location_tokens: [...(targetTokens?.location_tokens ?? [])],
    service_tokens: [...(targetTokens?.service_tokens ?? [])],
    competitor_domain_tokens: [],
    body_scrape_sentinels: [...(targetTokens?.body_scrape_sentinels ?? [])],
    cluster_taxonomy: targetTokens?.cluster_taxonomy === undefined
      ? undefined
      : { ...(targetTokens?.cluster_taxonomy ?? {}) },
  };
};

export function rebuild(manifestPath: string, opts: { recordPulledAt?: boolean }): RebuildResult {
  if (!existsSync(manifestPath)) throw new RebuildRefusal("MISSING_INPUT", manifestPath);
  let manifest: ManifestRecord;
  try {
    manifest = readJsonFile<ManifestRecord>(manifestPath);
  } catch {
    throw new RebuildRefusal("MANIFEST_UNPARSEABLE", manifestPath);
  }
  const runRoot = dirname(manifestPath);
  const rawDir = join(runRoot, "raw");
  const targetTokens = manifest.target_site_tokens as TargetSiteTokens | undefined;
  const target = buildPull(manifest, rawDir, () => targetTokens);

  const competitors: Record<string, RebuiltPull> = {};
  const competitorsDir = join(rawDir, "competitors");
  if (existsSync(competitorsDir)) {
    const slugs = readdirSync(competitorsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    for (const slug of slugs) {
      const dir = join(competitorsDir, slug);
      competitors[slug] = buildPull(
        manifest,
        dir,
        () => competitorTokens(slug, dir, manifest, targetTokens),
        slug,
      );
    }
  }

  // plan N3: the only clock use, stamped after every input validated.
  if (opts.recordPulledAt === true) {
    const stamped = { ...manifest, pulled_at: new Date().toISOString() };
    writeJsonAtomic(manifestPath, stamped);
    target.manifest.pulled_at = stamped.pulled_at as string;
  }
  return { target, competitors };
}

const BUCKETS = ["branded", "naked-url", "exact-match", "generic", "other-spam"] as const;

interface ClusterAggregate {
  signature: string;
  normalizedLabel: string;
  members: string[];
  linkCount: number;
}

const aggregateClusters = (rows: ClusteredAnchorSummaryRow[]): ClusterAggregate[] => {
  const groups = new Map<string, { members: Set<string>; linkCount: number }>();
  for (const row of rows) {
    if (row.cluster_id === undefined) continue;
    const group = groups.get(row.cluster_id) ?? { members: new Set<string>(), linkCount: 0 };
    const member = normalizeLabel(row.anchor);
    if (member !== "") group.members.add(member);
    group.linkCount += row.refdomains;
    groups.set(row.cluster_id, group);
  }
  return [...groups.entries()]
    .map(([clusterId, group]) => {
      const normalizedLabel = normalizeLabel(clusterId);
      const members = [...group.members].sort();
      return {
        signature: sha1(`${normalizedLabel}|${members.join(",")}`),
        normalizedLabel,
        members,
        linkCount: group.linkCount,
      };
    })
    .sort((a, b) => a.normalizedLabel.localeCompare(b.normalizedLabel) || a.signature.localeCompare(b.signature));
};

export function writeTargetOutputs(runRoot: string, rebuilt: RebuildResult): void {
  const rows = rebuilt.target.clustered_anchors;
  const refdomainsByBucket = new Map<string, number>();
  for (const bucket of BUCKETS) refdomainsByBucket.set(bucket, 0);
  for (const row of rows) {
    refdomainsByBucket.set(row.bucket, (refdomainsByBucket.get(row.bucket) ?? 0) + row.refdomains);
  }
  const refdomainsTotal = rows.reduce((sum, row) => sum + row.refdomains, 0);
  const share = (count: number): number => (refdomainsTotal === 0 ? 0 : count / refdomainsTotal);

  const classificationRows = [...refdomainsByBucket.entries()]
    .map(([bucket, count]) => [bucket.replaceAll("-", "_"), String(count)])
    .sort((a, b) => a[0].localeCompare(b[0]));
  writeTextAtomic(join(runRoot, "classification.csv"), csvText("bucket,count", classificationRows));

  const clusters = aggregateClusters(rows);
  writeTextAtomic(
    join(runRoot, "cluster.csv"),
    csvText(
      "cluster_signature,normalized_label,member_anchor_set,link_count",
      clusters.map((cluster) => [
        cluster.signature,
        cluster.normalizedLabel,
        cluster.members.join("|"),
        String(cluster.linkCount),
      ]),
    ),
  );

  const bucketShares = Object.fromEntries(
    [...refdomainsByBucket.entries()].map(([bucket, count]) => [bucket.replaceAll("-", "_"), share(count)]),
  );
  const shares = {
    schema_version: 1,
    refdomains_total: refdomainsTotal,
    bucket_shares: {
      branded: bucketShares.branded ?? 0,
      naked_url: bucketShares.naked_url ?? 0,
      exact_match: bucketShares.exact_match ?? 0,
      generic: bucketShares.generic ?? 0,
      other_spam: bucketShares.other_spam ?? 0,
    },
    cluster_shares: Object.fromEntries(clusters.map((cluster) => [cluster.signature, share(cluster.linkCount)])),
    brand_share: share(refdomainsByBucket.get("branded") ?? 0),
  };
  writeJsonAtomic(join(runRoot, "analysis", "shares.json"), shares);
  writeJsonAtomic(join(runRoot, "analysis", "clustered-anchors.json"), rows);
}
