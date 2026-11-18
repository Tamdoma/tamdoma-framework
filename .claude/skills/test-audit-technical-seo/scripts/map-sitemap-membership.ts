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

const appendGap = (findings: FindingsDocument, sourceFile: string, missing: string[]): void => {
  findings.findings.push({
    category: "data_not_available",
    handler: HANDLER,
    source_file: sourceFile,
    shape: "site",
    scope: "site",
    evidence: { missing },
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

export const mapSitemapMembership = (manifestPath: string, findingsPath: string): MapperSummary => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as CrawlManifest;
  const findings = readFindings(findingsPath);
  const crawlRoot = path.dirname(path.resolve(manifestPath));

  const linkPath = resolveExport(crawlRoot, manifest, LINK_PATTERNS);
  const internalPath = resolveExport(crawlRoot, manifest, [INTERNAL_PATTERN]);
  const sourceFile = linkPath !== null ? path.basename(linkPath) : "all_inlinks.csv";
  const gap = (missing: string[]): MapperSummary => {
    resetMembership(findings);
    appendGap(findings, sourceFile, missing);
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

  const lc = (row: string[], name: string): string => cell(row, linkColumns.columns.get(name));
  const ic = (row: string[], name: string): string => cell(row, internalColumns.columns.get(name));

  // Members first: distinct XML Sitemap destinations, first link row kept.
  const memberRows = new Map<string, string[]>();
  for (const row of linkRows.slice(1)) {
    if (lc(row, "Type") !== "XML Sitemap") continue;
    const destination = lc(row, "Destination");
    if (destination === "" || memberRows.has(destination)) continue;
    memberRows.set(destination, row);
  }
  if (memberRows.size === 0) return gap(["XML Sitemap rows"]);

  const internalByAddress = new Map<string, string[]>();
  for (const row of internalRows.slice(1)) {
    const address = ic(row, "Address");
    if (address !== "" && !internalByAddress.has(address)) internalByAddress.set(address, row);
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
    const destination = stripFragment(address);
    const linkedInternally = hyperlinkRows.some((row) => {
      const source = stripFragment(lc(row, "Source"));
      return source !== destination && isInternalSource(source, destination);
    });
    if (!linkedInternally) {
      orphans.push({
        address,
        facts: ["sitemap_only_orphan"],
        in_sitemap: true,
        indexability,
        status_code: statusCode,
        internal_all_inlinks: inlinks,
      });
    }
  }

  const missing: MemberFinding[] = [];
  for (const row of internalRows.slice(1)) {
    const address = ic(row, "Address");
    if (address === "" || memberRows.has(address)) continue;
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
  resetMembership(findings);
  findings.sitemap_membership = section;
  findings.findings.push(
    ...badMembers.map((m) => toFinding(m, sourceFile)),
    ...missing.map((m) => toFinding(m, sourceFile)),
    ...orphans.map((m) => toFinding(m, sourceFile)),
  );
  writeFindings(findingsPath, findings);
  return { outcome: "merged", findings_path: findingsPath, source_file: sourceFile, members: members.length };
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const summary = mapSitemapMembership(requireArg(args, "manifest-path"), requireArg(args, "findings-path"));
  console.log(JSON.stringify(summary));
}
