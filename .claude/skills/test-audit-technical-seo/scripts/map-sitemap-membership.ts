import fs from "node:fs";
import path from "node:path";
import { parseCsv } from "./lib/parse-csv";

// Sole producer of `sitemap-membership` findings and the `sitemap_membership`
// section in findings.json (leaf plan D1-D9). Membership comes from the
// link export's `Type` = `XML Sitemap` rows, never from `sitemaps_all.csv`.

const HANDLER = "sitemap-membership";
const LINK_PATTERNS = ["all_inlinks", "links_all_inlinks"];
const INTERNAL_PATTERN = "internal_all";
const LINK_REQUIRED_COLUMNS = ["Type", "Source", "Destination", "Status Code", "Crawlability"];
const INTERNAL_REQUIRED_COLUMNS = ["Address", "Status Code", "Content Type", "Indexability", "Inlinks"];

interface CrawlManifest {
  site: string;
  crawl_end: string;
  status: string;
  files?: Array<{ name: string }>;
}

interface FindingsDocument {
  findings: Array<Record<string, unknown>>;
  sitemap_membership?: SitemapMembership;
  [key: string]: unknown;
}

type OrphanCause = "no_inlinks" | "nofollow_only" | "unreachable";

interface MemberFinding {
  address: string;
  facts: string[];
  [key: string]: unknown;
}

interface SitemapMembership {
  crawl_root: string;
  site: string;
  crawl_date: string;
  manifest_status: string;
  source_file: string;
  members: string[];
  bad_members: MemberFinding[];
  missing: MemberFinding[];
  orphans: MemberFinding[];
  link_export_incomplete: MemberFinding[];
  source_robots?: "not_captured";
}

type MapperSummary =
  | { outcome: "merged"; findings_path: string; source_file: string; members: number }
  | { outcome: "data_not_available"; findings_path: string; source_file: string; missing: string[] };

const parseArgs = (argv: string[]): Map<string, string> => {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    args.set(key.slice(2), value);
  }
  return args;
};

const requireArg = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};

const normalizeExportName = (name: string): string =>
  path.basename(name).toLowerCase().replace(/\.[^.]*$/, "").replace(/[ \-_()]+/g, "_");

const resolveExport = (crawlRoot: string, manifest: CrawlManifest, patterns: string[]): string | null => {
  const declared = (manifest.files ?? [])
    .filter((file) => patterns.includes(normalizeExportName(file.name)))
    .sort((a, b) => patterns.indexOf(normalizeExportName(a.name)) - patterns.indexOf(normalizeExportName(b.name)));
  for (const file of declared) {
    const declaredPath = path.join(crawlRoot, "raw", file.name);
    if (fs.existsSync(declaredPath)) return declaredPath;
  }
  const rawRoot = path.join(crawlRoot, "raw");
  if (fs.existsSync(rawRoot)) {
    const scanned = fs.readdirSync(rawRoot)
      .filter((entry) => patterns.includes(normalizeExportName(entry)))
      .sort((a, b) => patterns.indexOf(normalizeExportName(a)) - patterns.indexOf(normalizeExportName(b)));
    if (scanned[0] !== undefined) return path.join(rawRoot, scanned[0]);
  }
  return null;
};

const readFindings = (findingsPath: string): FindingsDocument => {
  const findings = JSON.parse(fs.readFileSync(findingsPath, "utf8")) as FindingsDocument;
  if (typeof findings !== "object" || findings === null || !Array.isArray(findings.findings)) {
    throw new Error(`findings.json is not an object with a findings array: ${JSON.stringify({ findingsPath })}`);
  }
  return findings;
};

const writeFindings = (findingsPath: string, findings: FindingsDocument): void => {
  fs.writeFileSync(findingsPath, `${JSON.stringify(findings, null, 2)}\n`, "utf8");
};

// Replace the mapper's own output; findings from other handlers survive.
const resetMembership = (findings: FindingsDocument): void => {
  delete findings.sitemap_membership;
  findings.findings = findings.findings.filter((finding) => finding.handler !== HANDLER);
};

const appendGap = (findings: FindingsDocument, sourceFile: string, missing: string[], extra?: Record<string, string>): void => {
  findings.findings.push({
    category: "data_not_available",
    handler: HANDLER,
    source_file: sourceFile,
    shape: "site",
    scope: "site",
    evidence: { missing, ...extra },
  });
};

const resolveColumns = (headings: string[], required: string[]): { columns: Map<string, number>; missing: string[] } => {
  const columns = new Map<string, number>();
  const missing: string[] = [];
  for (const name of required) {
    const index = headings.indexOf(name);
    columns.set(name, index);
    if (index === -1) missing.push(name);
  }
  return { columns, missing };
};

const cell = (row: string[], index: number | undefined): string => (index === undefined || index === -1 ? "" : (row[index] ?? "").trim());

const toFinding = (member: MemberFinding, sourceFile: string): Record<string, unknown> => {
  const { address, facts, ...evidence } = member;
  return {
    handler: HANDLER,
    category: HANDLER,
    shape: "url",
    address,
    source_file: sourceFile,
    evidence: { facts, ...evidence },
  };
};

const stripFragment = (url: string): string => url.split("#")[0];

// A Source is internal when it parses to an HTTP(S) URL on the Destination's
// host; other schemes and unparseable values are not internal.
const isInternalSource = (source: string, destination: string): boolean => {
  try {
    const sourceUrl = new URL(source);
    if (sourceUrl.protocol !== "http:" && sourceUrl.protocol !== "https:") return false;
    return sourceUrl.host === new URL(destination).host;
  } catch {
    return false;
  }
};

// Graph identity: only valid http/https values form walk nodes, compared as
// WHATWG serializations with the fragment removed. Unparseable or non-http(s)
// values form no edge and never stop the mapper.
const canonicalKey = (value: string): string | null => {
  try {
    const url = new URL(stripFragment(value));
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
};

const ROBOTS_BLOCKED = new Set(["nofollow", "none"]);

// A source page blocks following when any Meta Robots * or X-Robots-Tag *
// column carries a nofollow or none token. A page with no internal_all.csv
// row is never blocked.
const isSourceBlocked = (sourceRow: string[] | undefined, robotsColumns: Map<string, number>): boolean => {
  if (sourceRow === undefined) return false;
  for (const index of robotsColumns.values()) {
    const tokens = (sourceRow[index] ?? "").split(",").map((token) => token.trim().toLowerCase());
    if (tokens.some((token) => ROBOTS_BLOCKED.has(token))) return true;
  }
  return false;
};

export const mapSitemapMembership = (manifestPath: string, findingsPath: string): MapperSummary => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as CrawlManifest;
  const findings = readFindings(findingsPath);
  const crawlRoot = path.dirname(path.resolve(manifestPath));

  const linkPath = resolveExport(crawlRoot, manifest, LINK_PATTERNS);
  const internalPath = resolveExport(crawlRoot, manifest, [INTERNAL_PATTERN]);
  const sourceFile = linkPath !== null ? path.basename(linkPath) : "all_inlinks.csv";
  const gap = (missing: string[], extra?: Record<string, string>): MapperSummary => {
    resetMembership(findings);
    appendGap(findings, sourceFile, missing, extra);
    writeFindings(findingsPath, findings);
    return { outcome: "data_not_available", findings_path: findingsPath, source_file: sourceFile, missing };
  };

  if (linkPath === null) return gap([...LINK_PATTERNS.map((p) => `${p}.csv`)]);
  if (internalPath === null) return gap([`${INTERNAL_PATTERN}.csv`]);

  const linkRows = parseCsv(fs.readFileSync(linkPath, "utf8"));
  const linkColumns = resolveColumns(linkRows[0] ?? [], LINK_REQUIRED_COLUMNS);
  if (linkColumns.missing.length > 0) return gap(linkColumns.missing);

  const internalRows = parseCsv(fs.readFileSync(internalPath, "utf8"));
  const internalColumns = resolveColumns(internalRows[0] ?? [], INTERNAL_REQUIRED_COLUMNS);
  if (internalColumns.missing.length > 0) return gap(internalColumns.missing.map((name) => `${path.basename(internalPath)}:${name}`));

  // `Follow` is deliberately not in LINK_REQUIRED_COLUMNS: its absence is a
  // partial outcome, not a reset — membership facts still write, orphans stay
  // empty and one data_not_available finding names the column and recovery.
  const followIndex = (linkRows[0] ?? []).indexOf("Follow");

  // Source-page robots columns (Meta Robots *, X-Robots-Tag *) are optional.
  // When none exists the section records source_robots: not_captured once and
  // every source counts as followable on Follow alone.
  const robotsColumns = new Map<string, number>();
  (internalRows[0] ?? []).forEach((heading, index) => {
    if (heading.startsWith("Meta Robots ") || heading.startsWith("X-Robots-Tag ")) robotsColumns.set(heading, index);
  });

  const lc = (row: string[], name: string): string => cell(row, linkColumns.columns.get(name));
  const ic = (row: string[], name: string): string => cell(row, internalColumns.columns.get(name));

  // Members first: distinct XML Sitemap destinations, first link row kept.
  const memberRows = new Map<string, string[]>();
  const sitemapSources = new Set<string>();
  for (const row of linkRows.slice(1)) {
    if (lc(row, "Type") !== "XML Sitemap") continue;
    const destination = lc(row, "Destination");
    if (destination !== "" && !memberRows.has(destination)) memberRows.set(destination, row);
    const source = lc(row, "Source");
    if (source !== "") sitemapSources.add(source);
  }
  if (memberRows.size === 0) return gap(["XML Sitemap rows"]);

  const internalByAddress = new Map<string, string[]>();
  for (const row of internalRows.slice(1)) {
    const address = ic(row, "Address");
    if (address !== "" && !internalByAddress.has(address)) internalByAddress.set(address, row);
  }

  // Sitemap files are not sitemap members. A member is dropped when it is
  // the Source of XML Sitemap rows (a listing sitemap, whatever its own
  // status) or when its Internal:All row is 200 with an XML media type.
  // sitemapFiles keeps the dropped set so the missing loop never reports
  // them as missing pages either.
  const sitemapFiles = new Set<string>();
  for (const address of [...memberRows.keys()]) {
    if (sitemapSources.has(address)) {
      memberRows.delete(address);
      sitemapFiles.add(address);
      continue;
    }
    const internal = internalByAddress.get(address);
    if (internal === undefined) continue;
    const mediaType = ic(internal, "Content Type").split(";")[0].trim().toLowerCase();
    if (Number(ic(internal, "Status Code")) === 200 && (mediaType === "application/xml" || mediaType === "text/xml")) {
      memberRows.delete(address);
      sitemapFiles.add(address);
    }
  }
  if (memberRows.size === 0) {
    return gap(["XML Sitemap page rows"], { recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages" });
  }

  const hyperlinkRowsByDestination = new Map<string, string[][]>();
  for (const row of linkRows.slice(1)) {
    if (lc(row, "Type") !== "Hyperlink") continue;
    const destination = stripFragment(lc(row, "Destination"));
    if (destination === "") continue;
    const existing = hyperlinkRowsByDestination.get(destination);
    if (existing === undefined) hyperlinkRowsByDestination.set(destination, [row]);
    else existing.push(row);
  }

  // Walk graph keyed by canonical URL. internalByKey doubles as the
  // source-page robots lookup; hyperlinksToDestination holds the raw
  // Hyperlink row count a destination owns (pre-follow-filter, the same count
  // link_export_incomplete uses) for the short-export seed; redirectsBySource
  // maps a reached redirect source straight to its target.
  const internalByKey = new Map<string, string[]>();
  for (const row of internalRows.slice(1)) {
    const key = canonicalKey(ic(row, "Address"));
    if (key !== null && !internalByKey.has(key)) internalByKey.set(key, row);
  }
  const hyperlinksToDestination = new Map<string, number>();
  const hyperlinkRowsBySource = new Map<string, string[][]>();
  const redirectsBySource = new Map<string, string>();
  for (const row of linkRows.slice(1)) {
    const sourceKey = canonicalKey(lc(row, "Source"));
    if (lc(row, "Type") === "Hyperlink") {
      const destinationKey = canonicalKey(lc(row, "Destination"));
      if (destinationKey !== null) hyperlinksToDestination.set(destinationKey, (hyperlinksToDestination.get(destinationKey) ?? 0) + 1);
      if (sourceKey === null) continue;
      const existing = hyperlinkRowsBySource.get(sourceKey);
      if (existing === undefined) hyperlinkRowsBySource.set(sourceKey, [row]);
      else existing.push(row);
    } else if (lc(row, "Type") === "HTTP Redirect") {
      if (sourceKey === null) continue;
      const destinationKey = canonicalKey(lc(row, "Destination"));
      if (destinationKey !== null) redirectsBySource.set(sourceKey, destinationKey);
    }
  }

  // A Hyperlink row is followable when Follow is true (case-insensitive) and
  // the source page's robots columns carry no nofollow or none token.
  // Self-links never count; unparseable or non-http(s) endpoints form no edge.
  const followableHyperlink = (row: string[]): boolean => {
    const sourceKey = canonicalKey(lc(row, "Source"));
    const destinationKey = canonicalKey(lc(row, "Destination"));
    if (sourceKey === null || destinationKey === null || sourceKey === destinationKey) return false;
    if (followIndex === -1 || cell(row, followIndex).toLowerCase() !== "true") return false;
    return !isSourceBlocked(internalByKey.get(sourceKey), robotsColumns);
  };

  // The walk starts at the crawl start and at every internal page whose raw
  // Hyperlink row count as Destination is below its Inlinks (a short export
  // means its inbound set is unknown, so it counts as reached), then follows
  // redirects and followable Hyperlink rows.
  const startKey = canonicalKey(manifest.site);
  const startMatched = startKey !== null && (internalByKey.has(startKey) || redirectsBySource.has(startKey));
  const assessOrphans = followIndex !== -1 && startMatched;
  const reached = new Set<string>();
  if (assessOrphans) {
    const queue: string[] = [];
    const seed = (key: string): void => {
      if (reached.has(key)) return;
      reached.add(key);
      queue.push(key);
    };
    seed(startKey!);
    for (const [key, row] of internalByKey) {
      const inlinks = Number(ic(row, "Inlinks"));
      if ((hyperlinksToDestination.get(key) ?? 0) < inlinks) seed(key);
    }
    while (queue.length > 0) {
      const key = queue.shift()!;
      const redirect = redirectsBySource.get(key);
      if (redirect !== undefined) seed(redirect);
      for (const row of hyperlinkRowsBySource.get(key) ?? []) {
        if (!followableHyperlink(row)) continue;
        seed(canonicalKey(lc(row, "Destination"))!);
      }
    }
  }

  const members = [...memberRows.keys()].sort();
  const badMembers: MemberFinding[] = [];
  const orphans: MemberFinding[] = [];
  const linkExportIncomplete: MemberFinding[] = [];
  for (const address of members) {
    const internal = internalByAddress.get(address);
    if (internal === undefined) {
      const linkRow = memberRows.get(address)!;
      badMembers.push({
        address,
        facts: ["member_without_internal_row"],
        link_status_code: lc(linkRow, "Status Code"),
        link_crawlability: lc(linkRow, "Crawlability"),
      });
      continue;
    }
    const statusCode = Number(ic(internal, "Status Code"));
    const indexability = ic(internal, "Indexability");
    const facts: string[] = [];
    if (indexability !== "Indexable") facts.push("non_indexable_member");
    if (statusCode !== 200) facts.push("non_200_member");
    if (facts.length > 0) {
      badMembers.push({
        address,
        facts,
        indexability: indexability === "" ? null : indexability,
        status_code: Number.isNaN(statusCode) ? ic(internal, "Status Code") : statusCode,
        content_type: ic(internal, "Content Type") || null,
      });
      continue;
    }
    const inlinks = Number(ic(internal, "Inlinks"));
    const hyperlinkRows = hyperlinkRowsByDestination.get(address) ?? [];
    if (hyperlinkRows.length < inlinks) {
      linkExportIncomplete.push({
        address,
        facts: ["link_export_incomplete"],
        hyperlink_rows: hyperlinkRows.length,
        internal_all_inlinks: inlinks,
      });
      continue;
    }
    if (!assessOrphans) continue;
    const destinationKey = canonicalKey(address);
    if (destinationKey !== null && reached.has(destinationKey)) continue;
    const nonSelfInternal = hyperlinkRows.filter((row) => {
      const source = stripFragment(lc(row, "Source"));
      const sourceKey = canonicalKey(source);
      return sourceKey !== null && sourceKey !== destinationKey && isInternalSource(source, lc(row, "Destination"));
    });
    const cause: OrphanCause = nonSelfInternal.length === 0
      ? "no_inlinks"
      : nonSelfInternal.some(followableHyperlink)
        ? "unreachable"
        : "nofollow_only";
    orphans.push({
      address,
      facts: ["sitemap_only_orphan"],
      cause,
      in_sitemap: true,
      indexability,
      status_code: statusCode,
      internal_all_inlinks: inlinks,
    });
  }

  const missing: MemberFinding[] = [];
  for (const row of internalRows.slice(1)) {
    const address = ic(row, "Address");
    if (address === "" || memberRows.has(address) || sitemapFiles.has(address)) continue;
    const contentType = ic(row, "Content Type");
    if (contentType.split(";")[0].trim() !== "text/html") continue;
    if (ic(row, "Indexability") !== "Indexable") continue;
    const statusRaw = ic(row, "Status Code");
    const statusCode = Number(statusRaw);
    missing.push({
      address,
      facts: ["missing_from_sitemap"],
      indexability: "Indexable",
      content_type: contentType,
      status_code: Number.isNaN(statusCode) ? statusRaw : statusCode,
      internal_all_inlinks: ic(row, "Inlinks"),
    });
  }

  const section: SitemapMembership = {
    crawl_root: crawlRoot,
    site: manifest.site,
    crawl_date: manifest.crawl_end,
    manifest_status: manifest.status,
    source_file: sourceFile,
    members,
    bad_members: badMembers,
    missing,
    orphans,
    link_export_incomplete: linkExportIncomplete,
  };
  if (robotsColumns.size === 0) section.source_robots = "not_captured";
  resetMembership(findings);
  findings.sitemap_membership = section;
  findings.findings.push(
    ...badMembers.map((m) => toFinding(m, sourceFile)),
    ...missing.map((m) => toFinding(m, sourceFile)),
    ...orphans.map((m) => toFinding(m, sourceFile)),
  );
  if (followIndex === -1) {
    appendGap(findings, sourceFile, ["Follow"], { recovery: "re-export `Links:All Inlinks`" });
  } else if (!startMatched) {
    appendGap(findings, sourceFile, [`crawl start ${manifest.site}`], { recovery: "verify the crawl start or internal_all.csv" });
  }
  writeFindings(findingsPath, findings);
  return { outcome: "merged", findings_path: findingsPath, source_file: sourceFile, members: members.length };
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const summary = mapSitemapMembership(requireArg(args, "manifest-path"), requireArg(args, "findings-path"));
  console.log(JSON.stringify(summary));
}
