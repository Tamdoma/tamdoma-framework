import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";

type MetaRecord = {
  route: string;
  title: string;
  description: string;
  h1_count: number;
  h1_first_nonempty_text: string;
  robots_content: string;
};

type MetaMappingRecord = {
  route: string;
  title: string;
  description: string;
  primary_keyword: string;
};

type DiscoveryResult =
  | { status: "unresolved"; info: string }
  | { status: "ambiguous"; citation: string }
  | { status: "found"; path: string };

type CoverageResult = {
  verdict: "PASS" | "FAIL";
  citations: string[];
};

type FixturePage = {
  route: string;
  title: string;
  description: string;
  h1?: string;
  robots?: string;
};

const extractorPath = join(__dirname, "extract-meta-slice.js");

function html(page: FixturePage): string {
  const robots = page.robots ? `<meta name="robots" content="${page.robots}">` : "";
  const h1 = page.h1 === undefined ? "<h1>Heading</h1>" : page.h1;
  return `<!doctype html><html><head><title>${page.title}</title><meta name="description" content="${page.description}">${robots}</head><body>${h1}</body></html>`;
}

function pageFile(distPath: string, route: string): string {
  if (route === "/") return join(distPath, "index.html");
  if (route.endsWith(".html")) return join(distPath, route.slice(1));
  return join(distPath, route.slice(1), "index.html");
}

function writePage(distPath: string, page: FixturePage): void {
  const filePath = pageFile(distPath, page.route);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, html(page));
}

function metaMapping(rows: FixturePage[]): string {
  const tableRows = rows.map(row => `| ${row.route} | ${row.title} | ${row.description} |`).join("\n");
  const detailRows = rows.map(row => `### ${row.route}

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | ${row.route} | - |
| **Target Keyword** | ${row.title.toLowerCase()} keyword | - |
| **Title Tag** | ${row.title} | ${row.title.length} |
| **Meta Description** | ${row.description} | ${row.description.length} |
`).join("\n");
  return `# SEO Meta Mapping

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
${tableRows}

## Page-by-Page Mapping

${detailRows}
`;
}

function runExtractor(distPath: string): MetaRecord[] {
  const result = spawnSync("node", [extractorPath, distPath], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`extract-meta-slice failed: ${result.stderr}`);
  }
  return result.stdout.trim().split(/\r?\n/).filter(Boolean).map((line: string) => JSON.parse(line) as MetaRecord);
}

function assertExtractorJsonlBaseline(): void {
  const root = mkdtempSync(join(tmpdir(), "meta-content-jsonl-"));
  try {
    const distPath = join(root, "dist");
    mkdirSync(distPath, { recursive: true });
    writePage(distPath, {
      route: "/",
      title: "Home",
      description: "Home description",
      h1: "<h1>Home&nbsp;Heading</h1>",
      robots: "index,follow"
    });
    writePage(distPath, {
      route: "/about/",
      title: "About",
      description: "About description",
      h1: "<h1>About</h1>"
    });

    const result = spawnSync("node", [extractorPath, distPath], { encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(`extractor JSONL baseline failed: ${result.stderr}`);
    }

    const expected = [
      '{"route":"/about/","title":"About","description":"About description","h1_count":1,"h1_first_nonempty_text":"About","robots_content":""}',
      '{"route":"/","title":"Home","description":"Home description","h1_count":1,"h1_first_nonempty_text":"Home Heading","robots_content":"index,follow"}'
    ].join("\n") + "\n";

    if (result.stdout !== expected) {
      throw new Error(`extractor JSONL baseline drift:\nexpected:\n${expected}\nactual:\n${result.stdout}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function normalizeRouteKey(route: string): string {
  const withoutFragment = route.split("#")[0];
  const withLeadingSlash = withoutFragment.startsWith("/") ? withoutFragment : `/${withoutFragment}`;
  const lower = withLeadingSlash.toLowerCase();
  return lower.length > 1 ? lower.replace(/\/+$/, "") : lower;
}

function splitMarkdownRow(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
}

function cleanFieldName(value: string): string {
  return value.replace(/\*/g, "").trim().toLowerCase();
}

function parseQuickReferenceTable(lines: string[], startIndex: number, records: Map<string, MetaMappingRecord>): void {
  for (let index = startIndex + 2; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim().startsWith("|")) return;
    const cells = splitMarkdownRow(line);
    if (cells.length < 3) continue;
    records.set(normalizeRouteKey(cells[0]), {
      route: cells[0],
      title: cells[1],
      description: cells[2],
      primary_keyword: ""
    });
  }
}

function parsePageMappingTables(lines: string[], records: Map<string, MetaMappingRecord>): void {
  let current: Partial<MetaMappingRecord> = {};
  const commit = (): void => {
    if (!current.route) return;
    const routeKey = normalizeRouteKey(current.route);
    const existing = records.get(routeKey);
    records.set(routeKey, {
      route: existing ? existing.route : current.route,
      title: existing && existing.title ? existing.title : current.title || "",
      description: existing && existing.description ? existing.description : current.description || "",
      primary_keyword: current.primary_keyword || (existing ? existing.primary_keyword : "") || ""
    });
    current = {};
  };

  for (const line of lines) {
    if (line.startsWith("### ")) commit();
    if (!line.trim().startsWith("|")) continue;
    const cells = splitMarkdownRow(line);
    if (cells.length < 2) continue;
    const field = cleanFieldName(cells[0]);
    if (field === "url") current.route = cells[1];
    if (field === "title tag") current.title = cells[1];
    if (field === "meta description") current.description = cells[1];
    if (field === "target keyword") current.primary_keyword = cells[1];
  }
  commit();
}

function parseMetaMappingMarkdown(markdown: string): Map<string, MetaMappingRecord> {
  const lines = markdown.split(/\r?\n/);
  const records = new Map<string, MetaMappingRecord>();
  const quickReferenceIndex = lines.findIndex(line => {
    const normalized = line.toLowerCase();
    return normalized.includes("| page url |") && normalized.includes("| title tag |") && normalized.includes("| meta description |");
  });

  if (quickReferenceIndex !== -1) parseQuickReferenceTable(lines, quickReferenceIndex, records);
  parsePageMappingTables(lines, records);

  return records;
}

function workspaceRootFromLogPath(logPath: string): string | null {
  const normalized = resolve(logPath);
  const parts = normalized.split(sep);
  const specIndex = parts.lastIndexOf(".spec");
  if (specIndex === -1 || parts[specIndex + 1] !== "workspaces" || !parts[specIndex + 2]) return null;
  return parts.slice(0, specIndex + 3).join(sep);
}

function findMetaMappings(inputPath: string): string[] {
  if (!existsSync(inputPath)) return [];

  const files: string[] = [];
  for (const entry of readdirSync(inputPath, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = join(inputPath, entry.name, "meta-mapping.md");
    if (existsSync(candidate) && statSync(candidate).isFile()) files.push(candidate);
  }
  return files;
}

function discoverMetaMappingPath(logPath: string): DiscoveryResult {
  const workspaceRoot = workspaceRootFromLogPath(logPath);
  if (!workspaceRoot) {
    return { status: "unresolved", info: "INFO: meta_mapping_path unresolved (workspace root not found)" };
  }

  const seoPlanningRoot = join(workspaceRoot, "deliverables", "testing", "seo-planning");
  const matches = findMetaMappings(seoPlanningRoot).sort();
  if (matches.length === 0) {
    return {
      status: "unresolved",
      info: "INFO: meta_mapping_path unresolved (no seo-planning meta-mapping.md in workspace deliverables)"
    };
  }
  if (matches.length > 1) {
    return { status: "ambiguous", citation: `META_PLAN_AMBIGUOUS:${matches.length}` };
  }
  return { status: "found", path: matches[0] };
}

function isIndexable(record: MetaRecord): boolean {
  return !record.robots_content.toLowerCase().includes("noindex");
}

function assertPresence(record: MetaRecord, citations: string[]): void {
  if (!record.title) citations.push(`META_TITLE_MISSING:${record.route}`);
  if (record.title.length > 60) citations.push(`META_TITLE_OVERCAP:${record.route}:${record.title.length}`);
  if (!record.description) citations.push(`META_DESCRIPTION_MISSING:${record.route}`);
  if (record.description.length > 160) citations.push(`META_DESCRIPTION_OVERCAP:${record.route}:${record.description.length}`);
  if (record.h1_count === 0) citations.push(`META_H1_EMPTY:${record.route}`);
  if (record.h1_count > 1) citations.push(`META_H1_DUPLICATE:${record.route}:${record.h1_count}`);
}

function assertUniqueness(
  records: MetaRecord[],
  readValue: (record: MetaRecord) => string,
  code: "META_TITLE_DUPLICATE" | "META_DESCRIPTION_DUPLICATE",
  citations: string[]
): void {
  const firstRouteByValue = new Map<string, string>();
  for (const record of records) {
    const value = readValue(record);
    if (!value) continue;
    const firstRoute = firstRouteByValue.get(value);
    if (firstRoute) citations.push(`${code}:${firstRoute},${record.route}`);
    else firstRouteByValue.set(value, record.route);
  }
}

function assertPlanCorrespondence(
  records: MetaRecord[],
  mapping: Map<string, MetaMappingRecord>,
  citations: string[]
): void {
  for (const record of records) {
    const planned = mapping.get(normalizeRouteKey(record.route));
    if (!planned) continue;
    if (planned.title && record.title !== planned.title) citations.push(`META_PLAN_MISMATCH:${record.route}:title`);
    if (planned.description && record.description !== planned.description) citations.push(`META_PLAN_MISMATCH:${record.route}:description`);
  }
}

function evaluateProcedure(records: MetaRecord[], mapping?: Map<string, MetaMappingRecord>): CoverageResult {
  const citations: string[] = [];
  const indexableRecords = records.filter(isIndexable);

  for (const record of indexableRecords) assertPresence(record, citations);
  assertUniqueness(indexableRecords, record => record.title, "META_TITLE_DUPLICATE", citations);
  assertUniqueness(indexableRecords, record => record.description, "META_DESCRIPTION_DUPLICATE", citations);
  if (mapping) assertPlanCorrespondence(indexableRecords, mapping, citations);

  for (const record of records) {
    if ((record.route === "/404.html" || record.route === "/404/") && isIndexable(record)) {
      citations.push(`META_ERROR_PAGE_INDEXABLE:${record.route}`);
    }
  }

  return {
    verdict: citations.length === 0 ? "PASS" : "FAIL",
    citations
  };
}

function runCase(name: string, pages: FixturePage[], expected: "PASS" | string, mappingRows = pages): void {
  const root = mkdtempSync(join(tmpdir(), "meta-content-coverage-"));
  try {
    const distPath = join(root, "dist");
    mkdirSync(distPath, { recursive: true });
    for (const page of pages) writePage(distPath, page);

    const mapping = parseMetaMappingMarkdown(metaMapping(mappingRows));
    const result = evaluateProcedure(runExtractor(distPath), mapping);

    if (expected === "PASS") {
      if (result.verdict !== "PASS") throw new Error(`${name}: expected PASS, got ${result.verdict} ${result.citations.join(", ")}`);
      return;
    }

    if (!result.citations.includes(expected)) {
      throw new Error(`${name}: expected ${expected}, got ${result.citations.join(", ")}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function assertMetaMappingOverlay(): void {
  const mapping = parseMetaMappingMarkdown(metaMapping([
    { route: "/about/", title: "About", description: "About description", h1: "<h1>About</h1>" }
  ]));
  const about = mapping.get("/about");
  if (!about) throw new Error("primary keyword overlay: expected /about mapping");
  if (about.primary_keyword !== "about keyword") {
    throw new Error(`primary keyword overlay: expected about keyword, got ${about.primary_keyword}`);
  }
}

function assertDiscoveryPaths(): void {
  const root = mkdtempSync(join(tmpdir(), "meta-content-discovery-"));
  try {
    const workspaceRoot = join(root, ".spec", "workspaces", "website");
    const logPath = join(workspaceRoot, "logs", "development-render-verify.md");

    const unresolved = discoverMetaMappingPath(logPath);
    if (
      unresolved.status !== "unresolved" ||
      unresolved.info !== "INFO: meta_mapping_path unresolved (no seo-planning meta-mapping.md in workspace deliverables)"
    ) {
      throw new Error(`discovery unresolved: got ${JSON.stringify(unresolved)}`);
    }

    const outsideWorkspace = discoverMetaMappingPath(join(root, "logs", "development-render-verify.md"));
    if (
      outsideWorkspace.status !== "unresolved" ||
      outsideWorkspace.info !== "INFO: meta_mapping_path unresolved (workspace root not found)"
    ) {
      throw new Error(`discovery workspace root not found: got ${JSON.stringify(outsideWorkspace)}`);
    }

    const mappingA = join(workspaceRoot, "deliverables", "testing", "seo-planning", "run-a", "meta-mapping.md");
    mkdirSync(dirname(mappingA), { recursive: true });
    writeFileSync(mappingA, metaMapping([{ route: "/", title: "Home", description: "Home description" }]));

    const found = discoverMetaMappingPath(logPath);
    if (found.status !== "found") throw new Error(`discovery found: got ${found.status}`);
    const content = readFileSync(found.path, "utf8");
    if (!content.includes("Home description")) throw new Error("discovery found: expected readable mapping path");

    const mappingB = join(workspaceRoot, "deliverables", "testing", "seo-planning", "run-b", "meta-mapping.md");
    mkdirSync(dirname(mappingB), { recursive: true });
    writeFileSync(mappingB, metaMapping([{ route: "/about/", title: "About", description: "About description" }]));

    const ambiguous = discoverMetaMappingPath(logPath);
    if (ambiguous.status !== "ambiguous" || ambiguous.citation !== "META_PLAN_AMBIGUOUS:2") {
      throw new Error(`discovery ambiguous: expected META_PLAN_AMBIGUOUS:2, got ${JSON.stringify(ambiguous)}`);
    }

    rmSync(dirname(mappingB), { recursive: true, force: true });
    const nestedMapping = join(workspaceRoot, "deliverables", "testing", "seo-planning", "run-a", "archive", "meta-mapping.md");
    mkdirSync(dirname(nestedMapping), { recursive: true });
    writeFileSync(nestedMapping, metaMapping([{ route: "/archived/", title: "Archived", description: "Archived description" }]));

    const nestedIgnored = discoverMetaMappingPath(logPath);
    if (nestedIgnored.status !== "found") {
      throw new Error(`discovery nested ignored: expected found, got ${JSON.stringify(nestedIgnored)}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

runCase(
  "duplicate description",
  [
    { route: "/page-a/", title: "Page A", description: "Shared description", h1: "<h1>Page A</h1>" },
    { route: "/page-b/", title: "Page B", description: "Shared description", h1: "<h1>Page B</h1>" }
  ],
  "META_DESCRIPTION_DUPLICATE:/page-a/,/page-b/"
);

runCase(
  "plan mismatch",
  [{ route: "/about/", title: "Actual About", description: "About description", h1: "<h1>About</h1>" }],
  "META_PLAN_MISMATCH:/about/:title",
  [{ route: "/about/", title: "Expected About", description: "About description", h1: "<h1>About</h1>" }]
);

runCase(
  "missing h1",
  [{ route: "/services/", title: "Services", description: "Services description", h1: "" }],
  "META_H1_EMPTY:/services/"
);

runCase(
  "over-cap title",
  [{ route: "/services/foo/", title: "A".repeat(84), description: "Foo service description", h1: "<h1>Foo</h1>" }],
  "META_TITLE_OVERCAP:/services/foo/:84"
);

runCase(
  "indexable 404",
  [{ route: "/404.html", title: "Not Found", description: "Not found description", h1: "<h1>Not Found</h1>" }],
  "META_ERROR_PAGE_INDEXABLE:/404.html"
);

runCase(
  "passing baseline",
  [
    { route: "/", title: "Home", description: "Home description", h1: "<h1>Home</h1>" },
    { route: "/about/", title: "About", description: "About description", h1: "<h1>About</h1>" },
    { route: "/services/", title: "Services", description: "Services description", h1: "<h1>Services</h1>" },
    { route: "/404.html", title: "Not Found", description: "Not found description", h1: "<h1>Not Found</h1>", robots: "noindex" }
  ],
  "PASS"
);

assertExtractorJsonlBaseline();
assertMetaMappingOverlay();
assertDiscoveryPaths();

console.log("PASS meta-content-coverage smoke");
