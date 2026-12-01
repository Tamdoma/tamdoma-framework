import { describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseCsv } from "../scripts/lib/parse-csv";
import { normalizeExportName, parseIngestRegistry, patternMatches } from "../scripts/lib/ingest-registry";

// ingest-runner criteria 1, 2, 3, 5, 6, 7. The ingest CLI is the real
// boundary: expected findings are derived in this file from raw CSV cells
// and run artifacts, never from a recorded pack.

const SKILL_DIR = join(import.meta.dir, "..");
const SCRIPT = join(SKILL_DIR, "scripts", "ingest-spider-findings.ts");
const INGEST_MD = join(SKILL_DIR, "subroutines", "validation", "spider-findings-ingest.md");
const TRIAGE_MD = join(SKILL_DIR, "subroutines", "validation", "spider-findings-triage.md");
const G2B = join(SKILL_DIR, "kit", "fixtures", "modernmedicalfl-g2b-full");
const EDGES = join(SKILL_DIR, "kit", "fixtures", "triage-rule-edges");
const ROBERT = join(SKILL_DIR, "kit", "fixtures", "internal-all-robert");
const BUNDLES = [
  { name: "modernmedicalfl-g2b-full", src: G2B, host: "modernmedicalfl.com" },
  { name: "triage-rule-edges", src: EDGES, host: "triage-edges.ref.test" },
  { name: "internal-all-robert", src: ROBERT, host: "page-inventory.ref.test" },
];

const MAPPER_HANDLERS = new Set(["sitemap-membership", "page-inventory"]);
const CONDITIONAL = new Set(["structured-data", "content", "pagination", "hreflang", "javascript"]);
const NOOP_ROWS = new Set(["sitemaps", "schema-values-input"]);
const RUN_METADATA = new Set(["manifest.json", "provenance.json"]);
const RUN_ARTIFACT_FILES = new Set(["pagespeed-ranked.json", "pagespeed.json", "schema-values.json"]);
const MISSING_HEADER_COLUMNS = ["Missing HSTS Header", "Missing X-Content-Type-Options Header", "Missing X-Frame-Options Header", "Missing Content-Security-Policy Header", "Missing Secure Referrer-Policy Header"];

const tempRoots: string[] = [];
const tempRoot = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "ingest-runner-"));
  tempRoots.push(dir);
  return dir;
};
const cleanup = (): void => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
};

const copyBundle = (src: string): string => {
  const dir = tempRoot();
  const dest = join(dir, "crawl");
  cpSync(src, dest, { recursive: true });
  return dest;
};

interface CliResult { status: number; stdout: string; stderr: string }
const runIngest = (manifestPath: string, findingsPath: string, scriptPath = SCRIPT): CliResult => {
  const out = Bun.spawnSync(["bun", scriptPath, "--manifest-path", manifestPath, "--findings-path", findingsPath], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { status: out.exitCode, stdout: out.stdout.toString(), stderr: out.stderr.toString() };
};

const readPack = (findingsPath: string): { provenance: { target_host: string }; findings: Finding[] } =>
  JSON.parse(readFileSync(findingsPath, "utf8")) as { provenance: { target_host: string }; findings: Finding[] };

interface Finding {
  handler: string;
  category: string;
  shape: string;
  scope?: string;
  address?: string;
  source_address?: string;
  destination_address?: string;
  source_file: string;
  evidence: Record<string, unknown>;
  metrics?: Record<string, unknown>;
  [key: string]: unknown;
}

const snake = (column: string): string => column.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

type Row = { cells: Record<string, string>; raw: string[] };
interface Csv { headers: string[]; rows: Row[] }
const readCsv = (path: string): Csv => {
  const parsed = parseCsv(readFileSync(path, "utf8"));
  const headers = parsed[0] ?? [];
  return {
    headers,
    rows: parsed.slice(1).map((raw) => ({
      cells: Object.fromEntries(headers.map((h, i) => [h, raw[i] ?? ""])),
      raw,
    })),
  };
};

const num = (value: string): number | null => (value === "" || Number.isNaN(Number(value)) ? null : Number(value));

// Deep-equal by sorted keys: finding key order is not contracted, only key sets.
const canon = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canon);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canon(v)]),
    );
  }
  return value;
};
const isHtmlIndexable = (cells: Record<string, string>): boolean =>
  (cells["Content Type"] ?? "").split(";")[0].trim() === "text/html" && cells["Indexability"] === "Indexable";

const clean = (evidence: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(evidence).filter(([, v]) => v !== undefined && v !== ""));

const urlFinding = (handler: string, category: string, sourceFile: string, address: string, evidence: Record<string, unknown>, metrics?: Record<string, unknown>): Finding =>
  ({ handler, category, shape: "url", address, source_file: sourceFile, evidence: clean(evidence), ...(metrics ? { metrics: clean(metrics) } : {}) });
const relFinding = (handler: string, category: string, sourceFile: string, source: string, dest: string, evidence: Record<string, unknown>): Finding =>
  ({ handler, category, shape: "relationship", source_address: source, destination_address: dest, source_file: sourceFile, evidence: clean(evidence) });
const siteFinding = (handler: string, category: string, sourceFile: string, evidence: Record<string, unknown>): Finding =>
  ({ handler, category, shape: "site", scope: "site", source_file: sourceFile, evidence: clean(evidence) });
const gapFinding = (handler: string, sourceFile: string, evidence: Record<string, unknown>): Finding =>
  siteFinding(handler, "data_not_available", sourceFile, evidence);

const pick = (cells: Record<string, string>, columns: string[]): Record<string, unknown> =>
  Object.fromEntries(columns.filter((c) => cells[c] !== undefined && cells[c] !== "").map((c) => [snake(c), cells[c]]));

// Expected findings per the plan's emission contract.
interface Ctx {
  bundle: string;
  manifest: Record<string, unknown>;
  extraction: string;
  rows: ReturnType<typeof parseIngestRegistry>;
  internalAll: Csv | null;
}

const csvAt = (bundle: string, file: string): { name: string; csv: Csv } | null =>
  existsSync(join(bundle, "raw", file)) ? { name: file, csv: readCsv(join(bundle, "raw", file)) } : null;

const perRow = (
  ctx: Ctx,
  file: { name: string; csv: Csv } | null,
  handler: string,
  build: (cells: Record<string, string>) => Finding[],
): Finding[] => {
  if (file === null) return [];
  const row = ctx.rows.find((r) => r.handler === handler)!;
  const missing = row.requiredColumns.filter((c) => !file.csv.headers.includes(c));
  if (missing.length > 0) return [gapFinding(handler, file.name, { missing_columns: missing })];
  return file.csv.rows.flatMap((r) => build(r.cells));
};

const duplicateValues = (rows: Row[], column: string): Set<string> => {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const row of rows) {
    const v = row.cells[column] ?? "";
    if (v === "") continue;
    if (seen.has(v)) dupes.add(v);
    else seen.add(v);
  }
  return dupes;
};

const SPECS: Record<string, (ctx: Ctx) => Finding[]> = {
  "internal-all": (ctx) => {
    const file = ctx.internalAll;
    if (file === null) return [];
    const out: Finding[] = [];
    const pagesByDepth = new Map<number, number>();
    let maxDepth = -1;
    const deepest: string[] = [];
    for (const row of file.csv.rows) {
      const c = row.cells;
      if (isHtmlIndexable(c) || (c["Content Type"] ?? "").split(";")[0].trim() === "text/html") {
        const depth = num(c["Crawl Depth"] ?? "");
        if (depth !== null) {
          pagesByDepth.set(depth, (pagesByDepth.get(depth) ?? 0) + 1);
          if (depth > maxDepth) { maxDepth = depth; deepest.length = 0; deepest.push(c["Address"]!); }
          else if (depth === maxDepth) deepest.push(c["Address"]!);
        }
      }
      if (num(c["Status Code"] ?? "0") !== 200) {
        out.push(urlFinding("internal-all", "http-status", file.name, c["Address"]!, {
          status_code: num(c["Status Code"] ?? "") ?? c["Status Code"],
          status: c["Status"], content_type: c["Content Type"], indexability_status: c["Indexability Status"],
          inlinks: num(c["Inlinks"] ?? ""), unique_inlinks: num(c["Unique Inlinks"] ?? ""),
          redirect_url: c["Redirect URL"], redirect_type: c["Redirect Type"], crawl_depth: num(c["Crawl Depth"] ?? ""),
        }, { status_code: num(c["Status Code"] ?? "") ?? 0 }));
      }
      if ((c["Redirect URL"] ?? "") !== "") {
        out.push(relFinding("internal-all", "redirect", file.name, c["Address"]!, c["Redirect URL"]!, {
          status_code: num(c["Status Code"] ?? "") ?? c["Status Code"], redirect_type: c["Redirect Type"], crawl_depth: num(c["Crawl Depth"] ?? ""),
        }));
      }
      if ((c["Indexability"] ?? "") !== "" && c["Indexability"] !== "Indexable") {
        out.push(urlFinding("internal-all", "indexability", file.name, c["Address"]!, {
          facts: ["non_indexable"], indexability: c["Indexability"], indexability_status: c["Indexability Status"],
          meta_robots_1: c["Meta Robots 1"], x_robots_tag_1: c["X-Robots-Tag 1"],
          canonical_link_element_1: c["Canonical Link Element 1"], status_code: num(c["Status Code"] ?? ""), inlinks: num(c["Inlinks"] ?? ""), crawl_depth: num(c["Crawl Depth"] ?? ""),
        }));
      }
      const inlinks = num(c["Inlinks"] ?? "");
      const unique = num(c["Unique Inlinks"] ?? "");
      if (isHtmlIndexable(c) && (inlinks === 0 || (unique !== null && unique <= 2))) {
        const facts: string[] = [];
        if (inlinks === 0) facts.push("zero_inlinks");
        if (unique !== null && unique <= 2 && inlinks !== 0) facts.push("low_unique_inlinks");
        out.push(urlFinding("internal-all", "inlinks", file.name, c["Address"]!, {
          facts, inlinks, unique_inlinks: unique, indexability: c["Indexability"], status_code: num(c["Status Code"] ?? ""), crawl_depth: num(c["Crawl Depth"] ?? ""),
        }, { inlinks: inlinks ?? 0, unique_inlinks: unique ?? 0 }));
      }
    }
    out.push(siteFinding("internal-all", "crawl-depth", file.name, {
      html_pages_by_crawl_depth: Object.fromEntries([...pagesByDepth.entries()].sort((a, b) => a[0] - b[0]).map(([d, n]) => [String(d), n])),
      max_crawl_depth: maxDepth,
      pages_at_max_depth: deepest,
    }));
    return out;
  },
  "response-codes-4xx": (ctx) => perRow(ctx, csvAt(ctx.bundle, "response_codes_client_error_(4xx).csv"), "response-codes-4xx", (c) => [
    urlFinding("response-codes-4xx", "http-status", "response_codes_client_error_(4xx).csv", c["Address"]!,
      { status_code: num(c["Status Code"] ?? "") ?? c["Status Code"], status: c["Status"], inlinks: num(c["Inlinks"] ?? "") },
      { status_code: num(c["Status Code"] ?? "") ?? 0 }),
  ]),
  "response-codes-5xx": (ctx) => perRow(ctx, csvAt(ctx.bundle, "response_codes_server_error_(5xx).csv"), "response-codes-5xx", (c) => [
    urlFinding("response-codes-5xx", "http-status", "response_codes_server_error_(5xx).csv", c["Address"]!,
      { status_code: num(c["Status Code"] ?? "") ?? c["Status Code"], status: c["Status"] },
      { status_code: num(c["Status Code"] ?? "") ?? 0 }),
  ]),
  "page-titles": (ctx) => {
    const file = csvAt(ctx.bundle, "page_titles_all.csv");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "Title 1");
    return perRow(ctx, file, "page-titles", (c) => {
      const facts: string[] = [];
      if ((c["Title 1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["Title 1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"] ?? "") ?? 0) > 1) facts.push("multiple");
      return [urlFinding("page-titles", "page-title", file.name, c["Address"]!, {
        facts, title_1: c["Title 1"], title_1_length: num(c["Title 1 Length"] ?? ""),
        title_1_pixel_width: num(c["Title 1 Pixel Width"] ?? ""), occurrences: num(c["Occurrences"] ?? ""),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      }, { title_1_length: num(c["Title 1 Length"] ?? "") ?? 0 })];
    });
  },
  "meta-description": (ctx) => {
    const file = csvAt(ctx.bundle, "meta_description_all.csv");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "Meta Description 1");
    return perRow(ctx, file, "meta-description", (c) => {
      const facts: string[] = [];
      if ((c["Meta Description 1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["Meta Description 1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"] ?? "") ?? 0) > 1) facts.push("multiple");
      return [urlFinding("meta-description", "meta-description", file.name, c["Address"]!, {
        facts, meta_description_1: c["Meta Description 1"], meta_description_1_length: num(c["Meta Description 1 Length"] ?? ""),
        meta_description_1_pixel_width: num(c["Meta Description 1 Pixel Width"] ?? ""), occurrences: num(c["Occurrences"] ?? ""),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      }, { meta_description_1_length: num(c["Meta Description 1 Length"] ?? "") ?? 0 })];
    });
  },
  h1: (ctx) => {
    const file = csvAt(ctx.bundle, "h1_all.csv");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "H1-1");
    return perRow(ctx, file, "h1", (c) => {
      const facts: string[] = [];
      if ((c["H1-1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["H1-1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"] ?? "") ?? 0) > 1) facts.push("multiple");
      return [urlFinding("h1", "h1", file.name, c["Address"]!, {
        facts, h1_1: c["H1-1"], h1_1_length: num(c["H1-1 Length"] ?? ""), occurrences: num(c["Occurrences"] ?? ""),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
  },
  h2: (ctx) => {
    const file = csvAt(ctx.bundle, "h2_all.csv");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "H2-1");
    return perRow(ctx, file, "h2", (c) => {
      const facts: string[] = [];
      if ((c["H2-1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["H2-1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"] ?? "") ?? 0) > 1) facts.push("multiple");
      return [urlFinding("h2", "h2", file.name, c["Address"]!, {
        facts, h2_1: c["H2-1"], h2_1_length: num(c["H2-1 Length"] ?? ""), h2_2: c["H2-2"], h2_2_length: num(c["H2-2 Length"] ?? ""),
        occurrences: num(c["Occurrences"] ?? ""), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
  },
  canonicals: (ctx) => {
    const file = csvAt(ctx.bundle, "canonicals_all.csv");
    const out = file === null ? [] : perRow(ctx, file, "canonicals", (c) => {
      const el1 = c["Canonical Link Element 1"] ?? "";
      const httpC = c["HTTP Canonical"] ?? "";
      const facts: string[] = [];
      if (el1 === "" && httpC === "") facts.push("absent");
      else if (el1 === c["Address"]) facts.push("self");
      else if (el1 !== "") facts.push("other");
      if (el1 !== "" && httpC !== "" && el1 !== httpC) facts.push("conflicting");
      if ((c["rel=\"next\" 1"] ?? "") !== "" || (c["rel=\"prev\" 1"] ?? "") !== "") facts.push("pagination_member");
      return [urlFinding("canonicals", "canonical", file.name, c["Address"]!, {
        facts, canonical_link_element_1: el1, http_canonical: httpC, meta_robots_1: c["Meta Robots 1"],
        x_robots_tag_1: c["X-Robots-Tag 1"], occurrences: num(c["Occurrences"] ?? ""),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
    if (ctx.internalAll !== null) {
      for (const row of ctx.internalAll.csv.rows) {
        const amp = row.cells["amphtml Link Element"] ?? "";
        if (amp !== "") {
          out.push(siteFinding("canonicals", "amp", ctx.internalAll!.name, { address: row.cells["Address"], amphtml_link_element: amp, facts: ["amp_relationship"] }));
        }
      }
    }
    return out;
  },
  directives: (ctx) => {
    const file = csvAt(ctx.bundle, "directives_all.csv");
    return perRow(ctx, file, "directives", (c) => {
      const meta = c["Meta Robots 1"] ?? "";
      const xrobots = c["X-Robots-Tag 1"] ?? "";
      if (meta === "" && xrobots === "") return [];
      const facts = [...meta.split(","), ...xrobots.split(",")].map((t) => t.trim().toLowerCase()).filter((t) => t !== "");
      if (meta !== "" && xrobots !== "" && meta !== xrobots) facts.push("conflicting");
      return [urlFinding("directives", "directives", file.name, c["Address"]!, {
        facts, meta_robots_1: meta, x_robots_tag_1: xrobots, indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
  },
  "images-missing-alt": (ctx) => perRow(ctx, csvAt(ctx.bundle, "images_missing_alt_text.csv"), "images-missing-alt", (c) => [
    urlFinding("images-missing-alt", "image-alt", "images_missing_alt_text.csv", c["Address"]!, {
      facts: ["missing_alt_text"], content_type: c["Content Type"], size_bytes: num(c["Size (Bytes)"] ?? ""),
      img_inlinks: num(c["IMG Inlinks"] ?? ""), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      dimensions: c["Dimensions"],
    }, { size_bytes: num(c["Size (Bytes)"] ?? "") ?? 0 }),
  ]),
  "images-all": (ctx) => perRow(ctx, csvAt(ctx.bundle, "images_all.csv"), "images-all", (c) => [
    urlFinding("images-all", "image-asset", "images_all.csv", c["Address"]!, {
      facts: (c["Dimensions"] ?? "") === "" ? ["dimensions_not_reported"] : [],
      content_type: c["Content Type"], size_bytes: num(c["Size (Bytes)"] ?? ""),
      img_inlinks: num(c["IMG Inlinks"] ?? ""), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      dimensions: c["Dimensions"],
    }, { size_bytes: num(c["Size (Bytes)"] ?? "") ?? 0 }),
  ]),
  "structured-data": (ctx) => {
    const file = csvAt(ctx.bundle, "structured_data_all.csv");
    if (ctx.extraction === "not_captured") {
      return file === null ? [] : [gapFinding("structured-data", file.name, { reason: "structured-data extraction not captured" })];
    }
    if (file === null) return [];
    if (file.csv.rows.length === 0) {
      return [siteFinding("structured-data", "structured-data-summary", file.name, { facts: ["confirmed_zero_rows"], rows: 0 })];
    }
    return perRow(ctx, file, "structured-data", (c) => {
      const errors = num(c["Errors"] ?? "") ?? 0;
      const warnings = num(c["Warnings"] ?? "") ?? 0;
      const rre = num(c["Rich Result Errors"] ?? "") ?? 0;
      const rrw = num(c["Rich Result Warnings"] ?? "") ?? 0;
      const facts: string[] = [];
      if (errors > 0) facts.push("errors");
      if (warnings > 0) facts.push("warnings");
      if (rre > 0) facts.push("rich_result_errors");
      if (rrw > 0) facts.push("rich_result_warnings");
      const features = [1, 2, 3, 4, 5].map((n) => c[`Feature-${n}`] ?? "").filter((v) => v !== "");
      const types = Array.from({ length: 19 }, (_, i) => c[`Type-${i + 1}`] ?? "").filter((v) => v !== "");
      return [urlFinding("structured-data", "structured-data-summary", file.name, c["Address"]!, {
        facts, errors, warnings, rich_result_errors: rre, rich_result_warnings: rrw,
        rich_result_features: features, total_types: num(c["Total Types"] ?? ""), unique_types: num(c["Unique Types"] ?? ""),
        types, indexability: c["Indexability"],
      }, { errors, warnings, rich_result_errors: rre, rich_result_warnings: rrw })];
    });
  },
  sitemaps: () => [],
  security: (ctx) => {
    const file = csvAt(ctx.bundle, "security_all.csv");
    if (file === null) return [];
    const present = MISSING_HEADER_COLUMNS.filter((c) => file.csv.headers.includes(c));
    if (present.length < MISSING_HEADER_COLUMNS.length) {
      return [gapFinding("security", file.name, {
        missing_columns: MISSING_HEADER_COLUMNS.filter((c) => !present.includes(c)),
        columns_present: file.csv.headers,
      })];
    }
    return file.csv.rows.map((row) => urlFinding("security", "security-header", file.name, row.cells["Address"]!, pick(row.cells, file.csv.headers)));
  },
  "security-missing-header": (ctx) => {
    const out: Finding[] = [];
    const files = [
      "security_missing_contentsecuritypolicy_header.csv", "security_missing_hsts_header.csv",
      "security_missing_secure_referrerpolicy_header.csv", "security_missing_xcontenttypeoptions_header.csv",
      "security_missing_xframeoptions_header.csv",
    ];
    const selectorFor = (file: string): string => {
      const base = normalizeExportName(file).replace(/^security_missing_/, "").replace(/_header$/, "");
      const header = base.split("_").map((w) => (w === "xcontenttypeoptions" ? "X-Content-Type-Options" : w === "xframeoptions" ? "X-Frame-Options" : w === "contentsecuritypolicy" ? "Content-Security-Policy" : w === "hsts" ? "HSTS" : "Secure Referrer-Policy")).join(" ");
      return `Security:Missing ${header} Header`;
    };
    for (const name of files) {
      const file = csvAt(ctx.bundle, name);
      if (file === null) continue;
      for (const row of file.csv.rows) {
        const c = row.cells;
        out.push(urlFinding("security-missing-header", "security-header", name, c["Address"]!, {
          selector: selectorFor(name), missing_header: selectorFor(name).replace(/^Security:Missing | Header$/g, ""),
          content_type: c["Content Type"], status_code: num(c["Status Code"] ?? ""), status: c["Status"],
          indexability: c["Indexability"], https: (c["Address"] ?? "").startsWith("https://"),
        }));
      }
    }
    return out;
  },
  url: (ctx) => perRow(ctx, csvAt(ctx.bundle, "url_all.csv"), "url", (c) => {
    const address = c["Address"] ?? "";
    const facts: string[] = [];
    if (/[A-Z]/.test(address)) facts.push("uppercase");
    if (address.includes("_")) facts.push("underscores");
    if ([...address].some((ch) => (ch.codePointAt(0) ?? 0) > 0x7f)) facts.push("non_ascii");
    if (address.includes("?")) facts.push("parameters");
    if ((num(c["Length"] ?? "") ?? address.length) > 100) facts.push("over_100_chars");
    if (facts.length === 0) return [];
    return [urlFinding("url", "url-hygiene", "url_all.csv", address, {
      facts, length: num(c["Length"] ?? ""), content_type: c["Content Type"], status_code: num(c["Status Code"] ?? ""),
      indexability: c["Indexability"], url_encoded_address: c["URL Encoded Address"],
    }, { length: num(c["Length"] ?? "") ?? 0 })];
  }),
  content: (ctx) => {
    const file = csvAt(ctx.bundle, "content_all.csv");
    if (file === null) return [];
    const postAnalysis = ["Closest Near Duplicate Match", "No. Near Duplicates", "Closest Semantically Similar Address", "Semantic Similarity Score", "No. Semantically Similar", "Semantic Relevance Score", "Total Language Errors", "Spelling Errors", "Grammar Errors"];
    return perRow(ctx, file, "content", (c) => {
      const unavailable = postAnalysis.filter((col) => file.csv.headers.includes(col) && (c[col] ?? "") === "");
      const facts: string[] = [];
      if ((num(c["No. Near Duplicates"] ?? "") ?? 0) > 0) facts.push("near_duplicates");
      if ((num(c["No. Semantically Similar"] ?? "") ?? 0) > 0) facts.push("semantically_similar");
      if ((num(c["Total Language Errors"] ?? "") ?? 0) > 0) facts.push("language_errors");
      const evidence: Record<string, unknown> = {
        facts,
        word_count: num(c["Word Count"] ?? ""), sentence_count: num(c["Sentence Count"] ?? ""),
        average_words_per_sentence: num(c["Average Words Per Sentence"] ?? ""),
        flesch_reading_ease: num(c["Flesch Reading Ease Score"] ?? ""), readability: c["Readability"],
        closest_near_duplicate_match: c["Closest Near Duplicate Match"], no_near_duplicates: num(c["No. Near Duplicates"] ?? ""),
        total_language_errors: num(c["Total Language Errors"] ?? ""), spelling_errors: num(c["Spelling Errors"] ?? ""),
        grammar_errors: num(c["Grammar Errors"] ?? ""), language: c["Language"], indexability: c["Indexability"],
      };
      if (unavailable.length > 0) evidence.unavailable_columns = unavailable;
      return [urlFinding("content", "content-quality", file.name, c["Address"]!, evidence, { word_count: num(c["Word Count"] ?? "") ?? 0 })];
    });
  },
  pagination: (ctx) => perRow(ctx, csvAt(ctx.bundle, "pagination_all.csv"), "pagination", (c) => [
    urlFinding("pagination", "pagination", "pagination_all.csv", c["Address"]!, {
      rel_next_1: c["rel=\"next\" 1"], http_rel_next_1: c["HTTP rel=\"next\" 1"],
      rel_prev_1: c["rel=\"prev\" 1"], http_rel_prev_1: c["HTTP rel=\"prev\" 1"],
      canonical_link_element_1: c["Canonical Link Element 1"], indexability: c["Indexability"],
    }),
  ]),
  hreflang: (ctx) => perRow(ctx, csvAt(ctx.bundle, "hreflang_all.csv"), "hreflang", (c) => {
    const channels = ["HTML hreflang 1", "HTTP hreflang 1", "Sitemap hreflang 1"];
    const facts = channels.some((ch) => (c[ch] ?? "") !== "") ? ["declared"] : [];
    return [urlFinding("hreflang", "hreflang", "hreflang_all.csv", c["Address"]!, {
      facts, html_hreflang_1: c["HTML hreflang 1"], html_hreflang_1_url: c["HTML hreflang 1 URL"],
      http_hreflang_1: c["HTTP hreflang 1"], http_hreflang_1_url: c["HTTP hreflang 1 URL"],
      sitemap_hreflang_1: c["Sitemap hreflang 1"], sitemap_hreflang_1_url: c["Sitemap hreflang 1 URL"],
      indexability: c["Indexability"], indexability_status: c["Indexability Status"],
    })];
  }),
  javascript: (ctx) => perRow(ctx, csvAt(ctx.bundle, "javascript_all.csv"), "javascript", (c) => {
    const facts: string[] = [];
    for (const [fact, a, b] of [
      ["title_mismatch", "HTML Title", "Rendered HTML Title"],
      ["h1_mismatch", "HTML H1", "Rendered HTML H1"],
      ["meta_description_mismatch", "HTML Meta Description", "Rendered HTML Meta Description"],
      ["canonical_mismatch", "HTML Canonical", "Rendered HTML Canonical"],
      ["meta_robots_mismatch", "HTML Meta Robots 1", "Rendered HTML Meta Robots 1"],
    ] as const) {
      if ((c[a] ?? "") !== (c[b] ?? "")) facts.push(fact);
    }
    if ((c["Word Count Change"] ?? "") !== "" && num(c["Word Count Change"] ?? "") !== 0) facts.push("word_count_change");
    // Screaming Frog writes 0 for a page without a JS error; only a positive count emits the fact.
    if ((num(c["JS Error"] ?? "") ?? 0) > 0) facts.push("js_error_present");
    return [urlFinding("javascript", "javascript-rendering", "javascript_all.csv", c["Address"]!, {
      facts,
      status_code: num(c["Status Code"] ?? ""), status: c["Status"],
      html_title: c["HTML Title"], rendered_html_title: c["Rendered HTML Title"],
      html_h1: c["HTML H1"], rendered_html_h1: c["Rendered HTML H1"],
      html_meta_description: c["HTML Meta Description"], rendered_html_meta_description: c["Rendered HTML Meta Description"],
      html_canonical: c["HTML Canonical"], rendered_html_canonical: c["Rendered HTML Canonical"],
      html_meta_robots_1: c["HTML Meta Robots 1"], rendered_html_meta_robots_1: c["Rendered HTML Meta Robots 1"],
      html_word_count: num(c["HTML Word Count"] ?? ""), rendered_html_word_count: num(c["Rendered HTML Word Count"] ?? ""),
      word_count_change: num(c["Word Count Change"] ?? ""),
      unique_inlinks: num(c["Unique Inlinks"] ?? ""), unique_js_inlinks: num(c["Unique JS Inlinks"] ?? ""),
      js_error: c["JS Error"], js_warning: c["JS Warning"], js_info: c["JS Info"], js_debug: c["JS Debug"], js_issue: c["JS Issue"],
    })];
  }),
  "links-inlinks": (ctx) => perRow(ctx, csvAt(ctx.bundle, "all_inlinks.csv"), "links-inlinks", (c) => [
    relFinding("links-inlinks", "internal-link", "all_inlinks.csv", c["Source"]!, c["Destination"]!, pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"])),
  ]),
  "links-outlinks": (ctx) => perRow(ctx, csvAt(ctx.bundle, "all_outlinks.csv"), "links-outlinks", (c) => {
    let host: string | null = null;
    try { host = new URL(c["Destination"] ?? "").host; } catch { host = null; }
    return [relFinding("links-outlinks", "external-link", "all_outlinks.csv", c["Source"]!, c["Destination"]!, {
      ...pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"]),
      destination_host: host,
    })];
  }),
  "redirects-3xx-inlinks": (ctx) => perRow(ctx, csvAt(ctx.bundle, "redirection_(3xx)_inlinks.csv"), "redirects-3xx-inlinks", (c) => [
    relFinding("redirects-3xx-inlinks", "redirected-inlink", "redirection_(3xx)_inlinks.csv", c["Source"]!, c["Destination"]!, pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"])),
  ]),
  "schema-values-input": () => [],
  "crawl-overview": (ctx) => {
    const file = csvAt(ctx.bundle, "crawl_overview.csv");
    if (file === null) return [];
    const rows = file.csv.rows.map((r) => ({ key: r.raw[0] ?? "", value: r.raw[1] ?? "" }));
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.key, (counts.get(r.key) ?? 0) + 1);
    return [siteFinding("crawl-overview", "site-overview", file.name, {
      rows, repeated_keys: [...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k),
    })];
  },
  "redirect-all": (ctx) => perRow(ctx, csvAt(ctx.bundle, "redirects.csv"), "redirect-all", (c) => [
    relFinding("redirect-all", "redirect", "redirects.csv", c["Source"] ?? "", c["Final Address"] ?? "", pick(c, ["Chain Type", "Number of Redirects", "Loop", "Temp Redirect in Chain", "Final Address", "Final Status Code", "Final Indexability", "Final Indexability Status", "Address"])),
  ]),
  "redirect-chains": (ctx) => perRow(ctx, csvAt(ctx.bundle, "redirect_chains.csv"), "redirect-chains", (c) => {
    const hops: Record<string, unknown>[] = [];
    for (let n = 1; n <= 5; n += 1) {
      if ((c[`Status Code ${n}`] ?? "") === "") continue;
      hops.push({
        address: c[`Content ${n}`] ?? "",
        status_code: num(c[`Status Code ${n}`] ?? "") ?? c[`Status Code ${n}`],
        status: c[`Status ${n}`] ?? "", redirect_type: c[`Redirect Type ${n}`] ?? "", redirect_url: c[`Redirect URL ${n}`] ?? "",
      });
    }
    return [relFinding("redirect-chains", "redirect-chain", "redirect_chains.csv", c["Source"]!, c["Final Address"] ?? "", {
      ...pick(c, ["Chain Type", "Number of Redirects", "Loop", "Temp Redirect in Chain", "Final Address", "Final Status Code", "Final Indexability", "Final Indexability Status"]),
      hops,
    })];
  }),
  "structured-data-detail": (ctx) => {
    const file = csvAt(ctx.bundle, "structured_data_error_report.csv");
    if (ctx.extraction === "not_captured") {
      return file === null ? [] : [gapFinding("structured-data-detail", file.name, { reason: "structured-data extraction not captured" })];
    }
    return perRow(ctx, file, "structured-data-detail", (c) => [
      urlFinding("structured-data-detail", "structured-data-detail", file.name, c["Address"]!, {
        issue_severity: c["Issue Severity"], issue_message: c["Issue Message"],
        name: c["Name"], format: c["Format"], validation_type: c["Validation Type"],
      }),
    ]);
  },
  pagespeed: (ctx) => {
    if (!existsSync(join(ctx.bundle, "pagespeed-ranked.json"))) {
      return [gapFinding("pagespeed", "pagespeed-ranked.json", { reason: "run artifact pagespeed-ranked.json absent from crawl root" })];
    }
    const ranked = JSON.parse(readFileSync(join(ctx.bundle, "pagespeed-ranked.json"), "utf8")) as {
      urls?: { address?: string; url?: string; lab?: Record<string, unknown>; field?: Record<string, unknown> }[];
      origin_field?: Record<string, Record<string, unknown>>;
    };
    const out: Finding[] = [];
    const coverage: Record<string, Record<string, number>> = { lab: {}, field: {}, origin_field: {} };
    const tally = (group: string, status: string): void => {
      coverage[group][status] = (coverage[group][status] ?? 0) + 1;
    };
    const slotValue = (slot: unknown): number | null => {
      const s = slot as { status?: string; score?: unknown; metrics?: Record<string, { p75?: unknown }> };
      if (s.status !== "measured") return null;
      if (typeof s.score === "number") return s.score;
      const p75 = Object.values(s.metrics ?? {})[0]?.p75;
      return typeof p75 === "number" ? p75 : null;
    };
    for (const url of ranked.urls ?? []) {
      const address = url.address ?? url.url ?? "";
      for (const [group, slots] of [["lab", url.lab ?? {}], ["field", url.field ?? {}]] as const) {
        for (const [name, slot] of Object.entries(slots)) {
          const s = slot as { status?: string };
          tally(group, s.status ?? "unknown");
          const value = slotValue(slot);
          out.push(urlFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", address, { slot: group, strategy_or_form: name, result: slot }, value === null ? undefined : { value }));
        }
      }
    }
    for (const [origin, forms] of Object.entries(ranked.origin_field ?? {})) {
      for (const [form, slot] of Object.entries(forms)) {
        const s = slot as { status?: string };
        tally("origin_field", s.status ?? "unknown");
        out.push(siteFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", { slot: "origin_field", origin, strategy_or_form: form, result: slot, value: slotValue(slot) }));
      }
    }
    out.push(siteFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", { slot: "coverage", coverage }));
    return out;
  },
  "schema-values": (ctx) => {
    const exists = existsSync(join(ctx.bundle, "schema-values.json"));
    if (!exists) {
      return ctx.extraction === "enabled"
        ? [gapFinding("schema-values", "schema-values.json", { reason: "schema-values.json absent while structured_data_extraction is enabled" })]
        : [];
    }
    const data = JSON.parse(readFileSync(join(ctx.bundle, "schema-values.json"), "utf8")) as {
      flags?: { rule: string; pages: string[]; evidence: Record<string, unknown> }[];
      unplaced?: { url: string; subject: string }[];
    };
    const out: Finding[] = (data.flags ?? []).map((flag) =>
      siteFinding("schema-values", "schema-review", "schema-values.json", { rule: flag.rule, pages: flag.pages, ...flag.evidence }),
    );
    if ((data.unplaced ?? []).length > 0) {
      out.push(siteFinding("schema-values", "schema-review", "schema-values.json", { unplaced: data.unplaced }));
    }
    return out;
  },
};

const RUN_ARTIFACT_ROWS = new Set(["pagespeed", "schema-values"]);

const expectedFindings = (bundle: string): Finding[] => {
  const manifest = JSON.parse(readFileSync(join(bundle, "manifest.json"), "utf8")) as Record<string, unknown>;
  const extraction = manifest.structured_data_extraction === "enabled" ? "enabled" : "not_captured";
  const rows = parseIngestRegistry(INGEST_MD);
  const ctx: Ctx = { bundle, manifest, extraction, rows, internalAll: csvAt(bundle, "internal_all.csv") };
  const declared = ((manifest.files as { name: string }[] | undefined) ?? []).map((f) => f.name);
  const rawFiles = existsSync(join(bundle, "raw")) ? readdirSync(join(bundle, "raw")).sort() : [];
  const candidates = [...new Set([...declared, ...rawFiles])].filter(
    (name) => !RUN_METADATA.has(name.toLowerCase()) && !RUN_ARTIFACT_FILES.has(name.toLowerCase()),
  );

  // Claim files to rows: registry order, declared before raw-scan, sorted.
  const claimed = new Map<string, string>();
  for (const row of rows) {
    if (NOOP_ROWS.has(row.handler)) {
      for (const name of candidates) {
        if (!claimed.has(name) && row.patterns.some((p) => patternMatches(p, normalizeExportName(name)))) claimed.set(name, row.handler);
      }
      continue;
    }
    if (RUN_ARTIFACT_ROWS.has(row.handler) || row.patterns.length === 0) continue;
    for (const name of candidates) {
      if (claimed.has(name)) continue;
      if (row.patterns.some((p) => patternMatches(p, normalizeExportName(name)))) {
        claimed.set(name, row.handler);
      }
    }
  }

  const out: Finding[] = [];
  for (const row of rows) {
    if (NOOP_ROWS.has(row.handler)) continue;
    const spec = SPECS[row.handler];
    if (spec === undefined) throw new Error(`expected builder has no spec for row ${row.handler}`);
    out.push(...spec(ctx));
    // Conditional gap when a promised conditional export is absent (below full).
    if (CONDITIONAL.has(row.handler)) {
      const filePresent = [...claimed.entries()].some(
        ([name, h]) => h === row.handler && existsSync(join(bundle, "raw", name)),
      );
      const emitted = out.some((f) => f.handler === row.handler);
      if (!filePresent && !emitted) {
        out.push(gapFinding(row.handler, `${row.patterns[0] ?? row.handler}.csv`, { missing: [row.handler] }));
      }
    }
  }
  for (const name of candidates) {
    if (!claimed.has(name)) {
      const reason = declared.includes(name) && !existsSync(join(bundle, "raw", name))
        ? "listed in manifest.files but absent from raw/ and matches no handler pattern family"
        : "matches no handler pattern family";
      out.push(siteFinding("discovery", "unrecognized-export", name, { filename: name, reason }));
    }
  }
  return out.sort((a, b) => {
    const order = new Map<string, number>();
    rows.forEach((r, i) => { order.set(r.handler, i); });
    const ha = RUN_ARTIFACT_ROWS.has(a.handler) ? rows.findIndex((r) => r.handler === a.handler) : (order.get(a.handler) ?? Number.MAX_SAFE_INTEGER);
    const hb = RUN_ARTIFACT_ROWS.has(b.handler) ? rows.findIndex((r) => r.handler === b.handler) : (order.get(b.handler) ?? Number.MAX_SAFE_INTEGER);
    if (ha !== hb) return ha - hb;
    return a.source_file.localeCompare(b.source_file);
  });
};

const keyOf = (f: Finding): string => JSON.stringify(canon(f));
const diff = (expected: Finding[], actual: Finding[]): { missing: Finding[]; extra: Finding[] } => {
  const remaining = actual.map(keyOf);
  const missing: Finding[] = [];
  for (const e of expected) {
    const i = remaining.indexOf(keyOf(e));
    if (i === -1) missing.push(e);
    else remaining.splice(i, 1);
  }
  return { missing, extra: remaining.map((k) => JSON.parse(k) as Finding) };
};

describe("ingest-spider-findings CLI", () => {
  test("criterion 1: each committed bundle emits the contracted findings and is byte-identical on rerun", () => {
    try {
      for (const bundle of BUNDLES) {
        const crawl = copyBundle(bundle.src);
        const findingsA = join(tempRoot(), "a", "findings.json");
        const findingsB = join(tempRoot(), "b", "findings.json");
        mkdirSync(dirname(findingsA), { recursive: true });
        mkdirSync(dirname(findingsB), { recursive: true });
        const runA = runIngest(join(crawl, "manifest.json"), findingsA);
        expect(`${runA.status} ${runA.stderr}`, bundle.name).toBe("0 ");
        const runB = runIngest(join(crawl, "manifest.json"), findingsB);
        expect(runB.status, bundle.name).toBe(0);
        const pack = readPack(findingsA);
        expect(pack.provenance.target_host, bundle.name).toBe(bundle.host);
        const rootKeys = Object.keys(JSON.parse(readFileSync(findingsA, "utf8")) as object).sort();
        for (const key of rootKeys) {
          expect(["provenance", "findings", "page_inventory", "sitemap_membership"]).toContain(key);
        }
        const actual = pack.findings.filter((f) => !MAPPER_HANDLERS.has(f.handler));
        const expected = expectedFindings(crawl).filter((f) => !MAPPER_HANDLERS.has(f.handler));
        const { missing, extra } = diff(expected, actual);
        expect(
          missing.map((f) => `${f.handler}:${f.category}:${f.address ?? f.source_address ?? f.source_file}`).slice(0, 20),
          `${bundle.name} missing findings`,
        ).toEqual([]);
        expect(
          extra.map((f) => `${f.handler}:${f.category}:${f.address ?? f.source_address ?? f.source_file}`).slice(0, 20),
          `${bundle.name} extra findings`,
        ).toEqual([]);
        expect(readFileSync(findingsA)).toEqual(readFileSync(findingsB));
      }
    } finally {
      cleanup();
    }
  });

  test("js_error_present follows the JS Error cell: 0 and empty emit none, a positive count emits it", () => {
    const jsFindings = (crawl: string): Finding[] => {
      const findingsPath = join(tempRoot(), "findings.json");
      const run = runIngest(join(crawl, "manifest.json"), findingsPath);
      expect(run.status, run.stderr).toBe(0);
      return readPack(findingsPath).findings.filter((f) => f.handler === "javascript");
    };
    try {
      const crawl = copyBundle(G2B);
      const jsPath = join(crawl, "raw", "javascript_all.csv");
      const csv = parseCsv(readFileSync(jsPath, "utf8"));
      const jsErrorIdx = csv[0]!.indexOf("JS Error");
      expect(jsErrorIdx).toBeGreaterThan(-1);
      const zeroAddr = csv[1]![0]!;
      const twoAddr = csv[2]![0]!;
      const emptyAddr = csv[3]![0]!;
      csv[1]![jsErrorIdx] = "0";
      csv[2]![jsErrorIdx] = "2";
      csv[3]![jsErrorIdx] = "";
      writeFileSync(jsPath, `${csv.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n")}\n`);
      const findings = jsFindings(crawl);
      expect(findings).toHaveLength(57);
      expect(
        findings.filter((f) => (f.evidence.facts as string[]).includes("js_error_present")).map((f) => f.address),
      ).toEqual([twoAddr]);
      expect(findings.find((f) => f.address === zeroAddr)!.evidence.facts as string[]).not.toContain("js_error_present");
      expect(findings.find((f) => f.address === twoAddr)!.evidence.facts as string[]).toContain("js_error_present");
      expect(findings.find((f) => f.address === emptyAddr)!.evidence.facts as string[]).not.toContain("js_error_present");

      const fresh = copyBundle(G2B);
      const freshFindings = jsFindings(fresh);
      expect(freshFindings).toHaveLength(57);
      expect(freshFindings.filter((f) => (f.evidence.facts as string[]).includes("js_error_present"))).toEqual([]);
    } finally {
      cleanup();
    }
  });

  test("internal-all and AMP findings cite the discovered export basename", () => {
    const observed: { file: string; internal_sources: string[]; amp_sources: string[] }[] = [];
    const filenames: string[] = ["internal_all.csv", "Internal-All.csv"];
    try {
      for (const filename of filenames) {
        const crawl: string = copyBundle(G2B);
        const raw: string = join(crawl, "raw");
        const rows: string[][] = parseCsv(readFileSync(join(raw, "internal_all.csv"), "utf8"));
        const address: string = rows[1]![rows[0]!.indexOf("Address")]!;
        rows[1]![rows[0]!.indexOf("amphtml Link Element")] = "https://modernmedicalfl.com/amp/";
        writeFileSync(join(raw, filename), rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n") + "\n");
        if (filename !== "internal_all.csv") rmSync(join(raw, "internal_all.csv"));
        const manifestPath: string = join(crawl, "manifest.json");
        const manifest: { files: { name: string }[] } = JSON.parse(readFileSync(manifestPath, "utf8"));
        writeFileSync(manifestPath, JSON.stringify({
          ...manifest,
          files: manifest.files.map((file) => file.name === "internal_all.csv" ? { ...file, name: filename } : file),
        }));
        const findingsPath: string = join(tempRoot(), "findings.json");
        const result: CliResult = runIngest(manifestPath, findingsPath);
        expect(result.status, result.stderr).toBe(0);
        const findings: Finding[] = readPack(findingsPath).findings;
        observed.push({
          file: filename,
          internal_sources: [...new Set(findings.filter((finding) => finding.handler === "internal-all").map((finding) => finding.source_file))],
          amp_sources: findings.filter((finding) => finding.category === "amp" && finding.evidence.address === address).map((finding) => finding.source_file),
          amp_facts: findings.filter((finding) => finding.category === "amp" && finding.evidence.address === address).map((finding) => finding.evidence.facts),
        });
      }
      expect(observed).toEqual(filenames.map((file) => ({ file, internal_sources: [file], amp_sources: [file], amp_facts: [["amp_relationship"]] })));
    } finally {
      cleanup();
    }
  });

  test("criterion 2: the run exits non-zero naming a row or emitter when table and code drift", () => {
    // Mirror the skills tree: lib/parse-csv.ts resolves ../../../_shared.
    const skillCopy = join(tempRoot(), ".claude", "skills", "test-audit-technical-seo");
    mkdirSync(skillCopy, { recursive: true });
    cpSync(join(SKILL_DIR, "scripts"), join(skillCopy, "scripts"), { recursive: true });
    mkdirSync(join(skillCopy, "subroutines", "validation"), { recursive: true });
    cpSync(INGEST_MD, join(skillCopy, "subroutines", "validation", "spider-findings-ingest.md"));
    cpSync(join(SKILL_DIR, "..", "_shared"), join(skillCopy, "..", "_shared"), { recursive: true });
    // rank-pagespeed.ts (imported by the preflight) resolves integrations/;
    // symlink integrations and node_modules so its transitive imports
    // resolve against the repo install, not the bun cache.
    symlinkSync(
      join(SKILL_DIR, "..", "..", "..", "integrations"),
      join(skillCopy, "..", "..", "..", "integrations"),
    );
    symlinkSync(
      join(SKILL_DIR, "..", "..", "..", "node_modules"),
      join(skillCopy, "..", "..", "..", "node_modules"),
    );
    const scriptCopy = join(skillCopy, "scripts", "ingest-spider-findings.ts");
    try {
      const md = readFileSync(join(skillCopy, "subroutines", "validation", "spider-findings-ingest.md"), "utf8");
      writeFileSync(
        join(skillCopy, "subroutines", "validation", "spider-findings-ingest.md"),
        md.replace("`page-titles`", "`renamed-titles`"),
      );
      const crawl = copyBundle(EDGES);
      const findingsPath = join(tempRoot(), "findings.json");
      const run = runIngest(join(crawl, "manifest.json"), findingsPath, scriptCopy);
      expect(run.status, "row without emitter must fail").not.toBe(0);
      expect(`${run.stdout}${run.stderr}`).toContain("renamed-titles");
      expect(existsSync(findingsPath)).toBe(false);

      // Reverse direction: remove the `page-titles` registry row while its
      // emitter stays. Without the reverse check the run writes a pack, so
      // prove the guard first by patching the copy's EMITTERS loop out.
      writeFileSync(
        join(skillCopy, "subroutines", "validation", "spider-findings-ingest.md"),
        md.split("\n").filter((line) => !line.startsWith("| `page-titles`")).join("\n"),
      );
      const broken = join(skillCopy, "scripts", "ingest-spider-findings-unguarded.ts");
      writeFileSync(broken, readFileSync(scriptCopy, "utf8").replace("Object.keys(EMITTERS)", "Object.keys({})"));
      const crawl2 = copyBundle(EDGES);
      const out2 = join(tempRoot(), "findings.json");
      const unguarded = runIngest(join(crawl2, "manifest.json"), out2, broken);
      expect(unguarded.status, "deleting the reverse check must turn this case green").toBe(0);
      const out3 = join(tempRoot(), "findings.json");
      const run2 = runIngest(join(crawl2, "manifest.json"), out3, scriptCopy);
      expect(run2.status, "emitter without registry row must fail").not.toBe(0);
      expect(`${run2.stdout}${run2.stderr}`).toContain("page-titles");
      expect(existsSync(out3)).toBe(false);
    } finally {
      cleanup();
    }
  });

  test("redirect-chains hops carry the contract's address key", () => {
    const crawl = copyBundle(EDGES);
    const csvPath = join(crawl, "raw", "redirect_chains.csv");
    const header = parseCsv(readFileSync(csvPath, "utf8"))[0]!;
    const row = header.map((name) => {
      if (name === "Chain Type") return "Internal Redirect Chain";
      if (name === "Number of Redirects") return "1";
      if (name === "Source") return "https://triage-edges.ref.test/old/";
      if (name === "Address") return "https://triage-edges.ref.test/old/";
      if (name === "Final Address") return "https://triage-edges.ref.test/new/";
      if (name === "Final Status Code") return "200";
      if (name === "Final Indexability") return "Indexable";
      if (name === "Content 1") return "https://triage-edges.ref.test/new/";
      if (name === "Status Code 1") return "301";
      if (name === "Status 1") return "Moved Permanently";
      if (name === "Redirect Type 1") return "HTTP Redirect";
      if (name === "Redirect URL 1") return "https://triage-edges.ref.test/new/";
      return "";
    });
    writeFileSync(csvPath, `${header.map((c) => `"${c}"`).join(",")}\n${row.map((c) => `"${c}"`).join(",")}\n`);
    const findingsPath = join(tempRoot(), "findings.json");
    const run = runIngest(join(crawl, "manifest.json"), findingsPath);
    expect(run.status, run.stderr).toBe(0);
    const chain = readPack(findingsPath).findings.find((f) => f.category === "redirect-chain");
    expect(chain, "one redirect-chain finding").toBeDefined();
    const hops = chain!.evidence.hops as Record<string, unknown>[];
    expect(hops).toHaveLength(1);
    expect(hops[0]).toEqual({
      address: "https://triage-edges.ref.test/new/",
      status_code: 301,
      status: "Moved Permanently",
      redirect_type: "HTTP Redirect",
      redirect_url: "https://triage-edges.ref.test/new/",
    });
  });

  test("pagespeed findings carry metrics.value from the slot's headline measurement", () => {
    const crawl = copyBundle(EDGES);
    writeFileSync(join(crawl, "pagespeed-ranked.json"), JSON.stringify({
      urls: [{
        url: "https://triage-edges.ref.test/",
        lab: { mobile: { status: "measured", score: 0.42, metrics: { "largest-contentful-paint": { value: 3100, unit: "millisecond" } } } },
        field: { PHONE: { status: "measured", metrics: { LARGEST_CONTENTFUL_PAINT_MS: { p75: 2400, histogram: { good: 0.5, needs_improvement: 0.3, poor: 0.2 } } }, collection_period: {} } },
      }],
      origin_field: { "https://triage-edges.ref.test": { PHONE: { status: "measured", metrics: { CUMULATIVE_LAYOUT_SHIFT_SCORE: { p75: 0.05, histogram: { good: 0.9, needs_improvement: 0.05, poor: 0.05 } } }, collection_period: {} } } },
    }, null, 2));
    const findingsPath = join(tempRoot(), "findings.json");
    const run = runIngest(join(crawl, "manifest.json"), findingsPath);
    expect(run.status, run.stderr).toBe(0);
    const pagespeed = readPack(findingsPath).findings.filter((f) => f.category === "pagespeed");
    const lab = pagespeed.find((f) => f.evidence.slot === "lab");
    const field = pagespeed.find((f) => f.evidence.slot === "field");
    const origin = pagespeed.find((f) => f.evidence.slot === "origin_field");
    expect(lab?.metrics).toEqual({ value: 0.42 });
    expect(field?.metrics).toEqual({ value: 2400 });
    expect(origin?.evidence.value).toBe(0.05);
  });

  test("pagespeed finding evidence carries lcp_spread and slowest_sample_opportunities verbatim", () => {
    const crawl = copyBundle(EDGES);
    const lcpSpread = { low: 2400, low_band: "good", high: 4800, high_band: "poor" };
    const slowestOpportunities = [
      { id: "render-blocking-insight", savings_ms: 1500 },
      {
        id: "cache-insight",
        savings_ms: 1050,
        urls: ["https://www.googletagmanager.com/gtm.js", "https://connect.facebook.net/en_US/fbevents.js"],
      },
    ];
    writeFileSync(join(crawl, "pagespeed-ranked.json"), JSON.stringify({
      urls: [{
        url: "https://triage-edges.ref.test/",
        lab: {
          mobile: {
            status: "measured",
            score: 0.31,
            metrics: { "largest-contentful-paint": { value: 4200, unit: "millisecond", band: "poor", source: "lab" } },
            opportunities: [{ id: "cache-insight", savings_ms: 300, urls: ["https://www.googletagmanager.com/gtm.js"] }],
            run_warnings: [],
            lighthouse_version: "13.5.0",
            lcp_spread: lcpSpread,
            slowest_sample_opportunities: slowestOpportunities,
          },
        },
        field: { PHONE: { status: "no_data" } },
      }],
      origin_field: {},
    }, null, 2));
    const findingsPath = join(tempRoot(), "findings.json");
    const run = runIngest(join(crawl, "manifest.json"), findingsPath);
    expect(run.status, run.stderr).toBe(0);
    const lab = readPack(findingsPath).findings.find((f) => f.category === "pagespeed" && f.evidence.slot === "lab");
    expect(lab).toBeDefined();
    const result = lab!.evidence.result as Record<string, unknown>;
    expect(result.lcp_spread).toEqual(lcpSpread);
    expect(result.slowest_sample_opportunities).toEqual(slowestOpportunities);
    expect((result.opportunities as { urls?: string[] }[])[0]!.urls).toEqual(["https://www.googletagmanager.com/gtm.js"]);
  });

  test("criterion 3: full-tier incompleteness stops the run; core tier emits a named gap", () => {
    try {
      const full = copyBundle(G2B);
      rmSync(join(full, "raw", "content_all.csv"));
      const fullOut = join(tempRoot(), "findings.json");
      const fullRun = runIngest(join(full, "manifest.json"), fullOut);
      expect(fullRun.status).toBe(1);
      expect(JSON.parse(fullRun.stdout).incomplete.flatMap((e: { missing_files: string[] }) => e.missing_files)).toContain("content_all.csv");
      expect(existsSync(fullOut)).toBe(false);

      const core = copyBundle(G2B);
      rmSync(join(core, "raw", "content_all.csv"));
      const manifestPath = join(core, "manifest.json");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
      writeFileSync(manifestPath, JSON.stringify({ ...manifest, export_tier: "core" }));
      const coreOut = join(tempRoot(), "findings.json");
      const coreRun = runIngest(manifestPath, coreOut);
      expect(coreRun.status, coreRun.stderr).toBe(0);
      const gaps = readPack(coreOut).findings.filter(
        (f) => f.category === "data_not_available" && f.handler === "content",
      );
      expect(gaps.length).toBe(1);
    } finally {
      cleanup();
    }
  });

  test("criterion 5: no judgment verdicts and no ids; a planted placeholder title stays literal", () => {
    try {
      const crawl = copyBundle(G2B);
      const titlesPath = join(crawl, "raw", "page_titles_all.csv");
      const rows = parseCsv(readFileSync(titlesPath, "utf8"));
      const titleIdx = rows[0]!.indexOf("Title 1");
      const plant = "Lorem ipsum dolor sit amet";
      const target = rows[1]!;
      target[titleIdx] = plant;
      writeFileSync(titlesPath, rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n") + "\n");
      const plantedAddress = target[0]!.replace(/^\uFEFF/, "");

      const findingsPath = join(tempRoot(), "findings.json");
      const run = runIngest(join(crawl, "manifest.json"), findingsPath);
      expect(run.status, run.stderr).toBe(0);
      const pack = readPack(findingsPath);
      const banned = /placeholder|thin|dead.?end|verdict|too long|too short|lorem/i;
      const allowedKeys = new Set(["handler", "category", "shape", "scope", "address", "source_address", "destination_address", "source_file", "evidence", "metrics"]);
      for (const f of pack.findings) {
        expect("id" in f, `finding ${f.handler} carries an id`).toBe(false);
        for (const key of Object.keys(f)) {
          expect(allowedKeys, `finding ${f.handler} carries non-contract key ${key}`).toContain(key);
        }
        expect(f.category).not.toMatch(banned);
        for (const [key, value] of Object.entries(f.evidence ?? {})) {
          if (key === "title_1" || key === "meta_description_1") continue;
          expect(banned.test(key), `${f.handler} evidence key ${key}`).toBe(false);
          if (key === "facts") {
            for (const fact of value as string[]) expect(fact).not.toMatch(banned);
          }
        }
      }
      const planted = pack.findings.filter((f) => f.handler === "page-titles" && f.address === plantedAddress);
      expect(planted.length).toBe(1);
      expect(planted[0]!.evidence.title_1).toBe(plant);
      expect((planted[0]!.evidence.facts as string[]).filter((x) => /placeholder|lorem/i.test(x))).toEqual([]);
    } finally {
      cleanup();
    }
  });

  test("criterion 6: structured-data-detail required and optional columns parse after Extraction Notes is cut", () => {
    const rows = parseIngestRegistry(INGEST_MD);
    const detail = rows.find((r) => r.handler === "structured-data-detail");
    expect(detail).toBeDefined();
    expect(detail!.requiredColumns).toEqual(["Address", "Issue Severity", "Issue Message"]);
    expect(detail!.optionalColumns).toEqual(["Name", "Format", "Validation Type"]);
    const ingest = readFileSync(INGEST_MD, "utf8");
    expect(ingest).not.toContain("Extraction Notes");
  });

  test("criterion 7: the subroutine names the script as the one ingest step and states no orphan rule", () => {
    const ingest = readFileSync(INGEST_MD, "utf8");
    const triage = readFileSync(TRIAGE_MD, "utf8");
    const processSection = ingest.match(/## Process[\s\S]*?(\n## )/)?.[0] ?? "";
    expect(processSection).toContain("ingest-spider-findings.ts");
    expect(processSection).toContain("--manifest-path");
    expect(processSection).toContain("--findings-path");
    for (const doc of [ingest, triage]) {
      expect(doc).not.toMatch(/`Internal:All` `Inlinks` is 0/);
      expect(doc).not.toMatch(/indexable sitemap member whose/i);
    }
    expect(triage).toContain("sitemap_only_orphan");
  });

  // schema-host-placeholder-flags criteria 1, 2: a core-tier crawl bundle
  // hand-written at the smallest real boundary — the contains export plus
  // manifest — runs extract-schema-values.ts and then the real ingest CLI;
  // every schema-values.json flag is one schema-review finding.
  test("extract then ingest emits one schema-review finding per foreign-host and placeholder-value flag", () => {
    try {
      const crawl = tempRoot();
      mkdirSync(join(crawl, "raw"), { recursive: true });
      const schema = (name: string): string => `http://schema.org/${name}`;
      const type = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
      const home = "https://example.test/";
      const line = (subject: string, predicate: string, object: string): string =>
        `"${home}","${subject}","${predicate}","${object}","0","0"`;
      const csv = [
        "URL,Subject,Predicate,Object,Errors,Warnings",
        line("subject0", "JSON-LD", "subject1"),
        line("subject1", type, schema("WebSite")),
        line("subject1", schema("identifier"), "https://cdn.example.net/#site"),
        line("subject1", schema("email"), "[Email]"),
        line("subject1", schema("sameAs"), "[Facebook_URL]"),
      ].join("\n");
      writeFileSync(join(crawl, "raw", "contains_structured_data_detailed_report.csv"), `${csv}\n`);
      writeFileSync(join(crawl, "manifest.json"), `${JSON.stringify({
        run_id: "chain-test",
        site: home,
        status: "complete",
        export_tier: "core",
        structured_data_extraction: "enabled",
        files: [{ name: "contains_structured_data_detailed_report.csv", type: "bulk-export", source: "structured data contains structured data" }],
      }, null, 2)}\n`);
      const extract = Bun.spawnSync(["bun", join(SKILL_DIR, "scripts", "extract-schema-values.ts"), crawl], {
        stdout: "pipe", stderr: "pipe",
      });
      expect(extract.exitCode, extract.stderr.toString()).toBe(0);
      const findingsPath = join(tempRoot(), "findings.json");
      const run = runIngest(join(crawl, "manifest.json"), findingsPath);
      expect(run.status, run.stderr).toBe(0);
      const reviews = readPack(findingsPath).findings.filter((f) => f.category === "schema-review");
      expect(
        reviews.map((f) => f.evidence.rule).sort(),
        `one schema-review finding per flag, got ${JSON.stringify(reviews)}`,
      ).toEqual(["foreign-host", "placeholder-value", "placeholder-value"]);
      const foreign = reviews.find((f) => f.evidence.rule === "foreign-host");
      expect(foreign?.evidence.host).toBe("cdn.example.net");
      expect(foreign?.evidence.pages).toEqual([home]);
      const tokens = reviews.filter((f) => f.evidence.rule === "placeholder-value").map((f) => f.evidence.token).sort();
      expect(tokens).toEqual(["[Email]", "[Facebook_URL]"]);
    } finally {
      cleanup();
    }
  });

  // csp-report-only-wording criterion 1: the missing-CSP row exists and
  // keeps its warning/review-needed class; the guidance's Report-Only
  // meaning is read by the reviewing seat, not keyword-matched.
  test("missing-CSP row keeps warning/review-needed class", () => {
    const triage = readFileSync(TRIAGE_MD, "utf8");
    const cells = (line: string): string[] =>
      line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const row = triage
      .split("\n")
      .filter((line) => line.includes("`security-header`"))
      .map(cells)
      .find((c) => c[1]?.includes("missing CSP"));
    expect(row, "a security-header row naming missing CSP exists").toBeDefined();
    expect(row![2]).toBe("`warning`");
    expect(row![3]).toBe("`review-needed`");
  });
});
