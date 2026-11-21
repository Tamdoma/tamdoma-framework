#!/usr/bin/env bun

// ingest-runner: the one ingest step for validation/spider-findings-ingest.
// Runs the completeness preflight, discovers exports under the subroutine's
// Discovery Rules, emits literal-cell findings for every registry row in
// order, writes {provenance, findings}, then merges page_inventory and
// sitemap_membership through the existing mappers. Handlers emit literal
// facts only; judgment stays in triage.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseCsv } from "./lib/parse-csv";
import { normalizeExportName, parseIngestRegistry, patternMatches, type HandlerRow } from "./lib/ingest-registry";
import { buildPageInventory } from "./build-page-inventory";
import { mapSitemapMembership } from "./map-sitemap-membership";

const INGEST_MD = join(import.meta.dir, "..", "subroutines", "validation", "spider-findings-ingest.md");
const COMPLETENESS = join(import.meta.dir, "check-ingest-input-completeness.ts");

const CONDITIONAL = new Set(["structured-data", "content", "pagination", "hreflang", "javascript"]);
const NOOP_ROWS = new Set(["sitemaps", "schema-values-input"]);
const RUN_METADATA = new Set(["manifest.json", "provenance.json"]);
const RUN_ARTIFACT_FILES = new Set(["pagespeed-ranked.json", "pagespeed.json", "schema-values.json"]);
const RUN_ARTIFACT_ROWS = new Set(["pagespeed", "schema-values"]);

// Selector name → normalized file name for the five missing-header filters;
// mirrors SECURITY_HEADER_FILES in check-ingest-input-completeness.ts.
const SECURITY_HEADER_FILES: Readonly<Record<string, string>> = {
  "Security:Missing HSTS Header": "security_missing_hsts_header",
  "Security:Missing X-Content-Type-Options Header": "security_missing_xcontenttypeoptions_header",
  "Security:Missing X-Frame-Options Header": "security_missing_xframeoptions_header",
  "Security:Missing Content-Security-Policy Header": "security_missing_contentsecuritypolicy_header",
  "Security:Missing Secure Referrer-Policy Header": "security_missing_secure_referrerpolicy_header",
};
const MISSING_HEADER_COLUMNS = [
  "Missing HSTS Header",
  "Missing X-Content-Type-Options Header",
  "Missing X-Frame-Options Header",
  "Missing Content-Security-Policy Header",
  "Missing Secure Referrer-Policy Header",
];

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
}

interface Csv {
  headers: string[];
  rows: Record<string, string>[];
}

const readCsv = (path: string): Csv => {
  const parsed = parseCsv(readFileSync(path, "utf8"));
  const headers = parsed[0] ?? [];
  return {
    headers,
    rows: parsed.slice(1).map((raw) => Object.fromEntries(headers.map((h, i) => [h, raw[i] ?? ""]))),
  };
};

const num = (value: string | undefined): number | null =>
  value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value);

// Drop empty cells: a declared column with an empty value omits the key.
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

const snake = (column: string): string => column.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

const pick = (cells: Record<string, string>, columns: string[]): Record<string, unknown> =>
  Object.fromEntries(columns.filter((c) => cells[c] !== undefined && cells[c] !== "").map((c) => [snake(c), cells[c]]));

const isHtmlIndexable = (c: Record<string, string>): boolean =>
  (c["Content Type"] ?? "").split(";")[0].trim() === "text/html" && c["Indexability"] === "Indexable";

const duplicateValues = (rows: Record<string, string>[], column: string): Set<string> => {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const row of rows) {
    const v = row[column] ?? "";
    if (v === "") continue;
    if (seen.has(v)) dupes.add(v);
    else seen.add(v);
  }
  return dupes;
};

interface Ctx {
  crawlRoot: string;
  manifest: Record<string, unknown>;
  extraction: "enabled" | "not_captured";
  rows: HandlerRow[];
  files: Map<string, string>; // row handler → resolved file name (basename), only rows with a present file
}

const csvAt = (ctx: Ctx, name: string): Csv | null =>
  existsSync(join(ctx.crawlRoot, "raw", name)) ? readCsv(join(ctx.crawlRoot, "raw", name)) : null;

const rowFile = (ctx: Ctx, handler: string): { name: string; csv: Csv } | null => {
  const name = ctx.files.get(handler);
  if (name === undefined) return null;
  const csv = csvAt(ctx, name);
  return csv === null ? null : { name, csv };
};

// Required-column gate shared by per-row emitters.
const perRow = (ctx: Ctx, handler: string, build: (c: Record<string, string>) => Finding[]): Finding[] => {
  const file = rowFile(ctx, handler);
  if (file === null) return [];
  const row = ctx.rows.find((r) => r.handler === handler)!;
  const missing = row.requiredColumns.filter((c) => !file.csv.headers.includes(c));
  if (missing.length > 0) return [gapFinding(handler, file.name, { missing_columns: missing })];
  return file.csv.rows.flatMap((c) => build(c));
};

const emitInternalAll = (ctx: Ctx): Finding[] => {
  const file = rowFile(ctx, "internal-all");
  if (file === null) return [];
  const { name, csv } = file;
  const out: Finding[] = [];
  const pagesByDepth = new Map<number, number>();
  let maxDepth = -1;
  const deepest: string[] = [];
  for (const c of csv.rows) {
    if ((c["Content Type"] ?? "").split(";")[0].trim() === "text/html") {
      const depth = num(c["Crawl Depth"]);
      if (depth !== null) {
        pagesByDepth.set(depth, (pagesByDepth.get(depth) ?? 0) + 1);
        if (depth > maxDepth) { maxDepth = depth; deepest.length = 0; deepest.push(c["Address"]!); }
        else if (depth === maxDepth) deepest.push(c["Address"]!);
      }
    }
    if (num(c["Status Code"]) !== 200) {
      out.push(urlFinding("internal-all", "http-status", name, c["Address"]!, {
        status_code: num(c["Status Code"]) ?? c["Status Code"], status: c["Status"], content_type: c["Content Type"],
        indexability_status: c["Indexability Status"], inlinks: num(c["Inlinks"]), unique_inlinks: num(c["Unique Inlinks"]),
        redirect_url: c["Redirect URL"], redirect_type: c["Redirect Type"], crawl_depth: num(c["Crawl Depth"]),
      }, { status_code: num(c["Status Code"]) ?? 0 }));
    }
    if ((c["Redirect URL"] ?? "") !== "") {
      out.push(relFinding("internal-all", "redirect", name, c["Address"]!, c["Redirect URL"]!, {
        status_code: num(c["Status Code"]) ?? c["Status Code"], redirect_type: c["Redirect Type"], crawl_depth: num(c["Crawl Depth"]),
      }));
    }
    if ((c["Indexability"] ?? "") !== "" && c["Indexability"] !== "Indexable") {
      out.push(urlFinding("internal-all", "indexability", name, c["Address"]!, {
        facts: ["non_indexable"], indexability: c["Indexability"], indexability_status: c["Indexability Status"],
        meta_robots_1: c["Meta Robots 1"], x_robots_tag_1: c["X-Robots-Tag 1"],
        canonical_link_element_1: c["Canonical Link Element 1"], status_code: num(c["Status Code"]), inlinks: num(c["Inlinks"]), crawl_depth: num(c["Crawl Depth"]),
      }));
    }
    const inlinks = num(c["Inlinks"]);
    const unique = num(c["Unique Inlinks"]);
    if (isHtmlIndexable(c) && (inlinks === 0 || (unique !== null && unique <= 2))) {
      const facts: string[] = [];
      if (inlinks === 0) facts.push("zero_inlinks");
      if (unique !== null && unique <= 2 && inlinks !== 0) facts.push("low_unique_inlinks");
      out.push(urlFinding("internal-all", "inlinks", name, c["Address"]!, {
        facts, inlinks, unique_inlinks: unique, indexability: c["Indexability"], status_code: num(c["Status Code"]), crawl_depth: num(c["Crawl Depth"]),
      }, { inlinks: inlinks ?? 0, unique_inlinks: unique ?? 0 }));
    }
  }
  out.push(siteFinding("internal-all", "crawl-depth", name, {
    html_pages_by_crawl_depth: Object.fromEntries([...pagesByDepth.entries()].sort((a, b) => a[0] - b[0]).map(([d, n]) => [String(d), n])),
    max_crawl_depth: maxDepth,
    pages_at_max_depth: deepest,
  }));
  return out;
};

const textHandler = (ctx: Ctx, handler: string, category: string, valueColumn: string, lengthColumn: string | null, extraKeys: (c: Record<string, string>) => Record<string, unknown>): Finding[] => {
  const file = rowFile(ctx, handler);
  if (file === null) return [];
  const dupes = duplicateValues(file.csv.rows, valueColumn);
  return perRow(ctx, handler, (c) => {
    const facts: string[] = [];
    if ((c[valueColumn] ?? "") === "") facts.push("empty");
    if (dupes.has(c[valueColumn] ?? "")) facts.push("duplicate");
    if ((num(c["Occurrences"]) ?? 0) > 1) facts.push("multiple");
    return [urlFinding(handler, category, file.name, c["Address"]!, {
      facts,
      [snake(valueColumn)]: c[valueColumn],
      ...(lengthColumn === null ? {} : { [snake(lengthColumn)]: num(c[lengthColumn]) }),
      occurrences: num(c["Occurrences"]), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      ...extraKeys(c),
    }, lengthColumn === null ? undefined : { [snake(lengthColumn)]: num(c[lengthColumn]) ?? 0 })];
  });
};

const EMITTERS: Record<string, (ctx: Ctx) => Finding[]> = {
  "internal-all": emitInternalAll,
  "response-codes-4xx": (ctx) => perRow(ctx, "response-codes-4xx", (c) => [
    urlFinding("response-codes-4xx", "http-status", ctx.files.get("response-codes-4xx")!, c["Address"]!,
      { status_code: num(c["Status Code"]) ?? c["Status Code"], status: c["Status"], inlinks: num(c["Inlinks"]) },
      { status_code: num(c["Status Code"]) ?? 0 }),
  ]),
  "response-codes-5xx": (ctx) => perRow(ctx, "response-codes-5xx", (c) => [
    urlFinding("response-codes-5xx", "http-status", ctx.files.get("response-codes-5xx")!, c["Address"]!,
      { status_code: num(c["Status Code"]) ?? c["Status Code"], status: c["Status"] },
      { status_code: num(c["Status Code"]) ?? 0 }),
  ]),
  "page-titles": (ctx) => textHandler(ctx, "page-titles", "page-title", "Title 1", "Title 1 Length",
    (c) => ({ title_1_pixel_width: num(c["Title 1 Pixel Width"]) })),
  "meta-description": (ctx) => textHandler(ctx, "meta-description", "meta-description", "Meta Description 1", "Meta Description 1 Length",
    (c) => ({ meta_description_1_pixel_width: num(c["Meta Description 1 Pixel Width"]) })),
  h1: (ctx) => {
    const file = rowFile(ctx, "h1");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "H1-1");
    return perRow(ctx, "h1", (c) => {
      const facts: string[] = [];
      if ((c["H1-1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["H1-1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"]) ?? 0) > 1) facts.push("multiple");
      return [urlFinding("h1", "h1", file.name, c["Address"]!, {
        facts, h1_1: c["H1-1"], h1_1_length: num(c["H1-1 Length"]), occurrences: num(c["Occurrences"]),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
  },
  h2: (ctx) => {
    const file = rowFile(ctx, "h2");
    if (file === null) return [];
    const dupes = duplicateValues(file.csv.rows, "H2-1");
    return perRow(ctx, "h2", (c) => {
      const facts: string[] = [];
      if ((c["H2-1"] ?? "") === "") facts.push("empty");
      if (dupes.has(c["H2-1"] ?? "")) facts.push("duplicate");
      if ((num(c["Occurrences"]) ?? 0) > 1) facts.push("multiple");
      return [urlFinding("h2", "h2", file.name, c["Address"]!, {
        facts, h2_1: c["H2-1"], h2_1_length: num(c["H2-1 Length"]), h2_2: c["H2-2"], h2_2_length: num(c["H2-2 Length"]),
        occurrences: num(c["Occurrences"]), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
  },
  canonicals: (ctx) => {
    const file = rowFile(ctx, "canonicals");
    const out = file === null ? [] : perRow(ctx, "canonicals", (c) => {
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
        x_robots_tag_1: c["X-Robots-Tag 1"], occurrences: num(c["Occurrences"]),
        indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      })];
    });
    const internalAll = rowFile(ctx, "internal-all");
    if (internalAll !== null) {
      for (const row of internalAll.csv.rows) {
        const amp = row["amphtml Link Element"] ?? "";
        if (amp !== "") {
          out.push(siteFinding("canonicals", "amp", internalAll.name, { address: row["Address"], amphtml_link_element: amp, facts: ["amp_relationship"] }));
        }
      }
    }
    return out;
  },
  directives: (ctx) => perRow(ctx, "directives", (c) => {
    const file = ctx.files.get("directives")!;
    const meta = c["Meta Robots 1"] ?? "";
    const xrobots = c["X-Robots-Tag 1"] ?? "";
    if (meta === "" && xrobots === "") return [];
    const facts = [...meta.split(","), ...xrobots.split(",")].map((t) => t.trim().toLowerCase()).filter((t) => t !== "");
    if (meta !== "" && xrobots !== "" && meta !== xrobots) facts.push("conflicting");
    return [urlFinding("directives", "directives", file, c["Address"]!, {
      facts, meta_robots_1: meta, x_robots_tag_1: xrobots, indexability: c["Indexability"], indexability_status: c["Indexability Status"],
    })];
  }),
  "images-missing-alt": (ctx) => perRow(ctx, "images-missing-alt", (c) => [
    urlFinding("images-missing-alt", "image-alt", ctx.files.get("images-missing-alt")!, c["Address"]!, {
      facts: ["missing_alt_text"], content_type: c["Content Type"], size_bytes: num(c["Size (Bytes)"]),
      img_inlinks: num(c["IMG Inlinks"]), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      dimensions: c["Dimensions"],
    }, { size_bytes: num(c["Size (Bytes)"]) ?? 0 }),
  ]),
  "images-all": (ctx) => perRow(ctx, "images-all", (c) => [
    urlFinding("images-all", "image-asset", ctx.files.get("images-all")!, c["Address"]!, {
      facts: (c["Dimensions"] ?? "") === "" ? ["dimensions_not_reported"] : [],
      content_type: c["Content Type"], size_bytes: num(c["Size (Bytes)"]),
      img_inlinks: num(c["IMG Inlinks"]), indexability: c["Indexability"], indexability_status: c["Indexability Status"],
      dimensions: c["Dimensions"],
    }, { size_bytes: num(c["Size (Bytes)"]) ?? 0 }),
  ]),
  "structured-data": (ctx) => {
    const file = rowFile(ctx, "structured-data");
    if (ctx.extraction === "not_captured") {
      return file === null ? [] : [gapFinding("structured-data", file.name, { reason: "structured-data extraction not captured" })];
    }
    if (file === null) return [];
    if (file.csv.rows.length === 0) {
      return [siteFinding("structured-data", "structured-data-summary", file.name, { facts: ["confirmed_zero_rows"], rows: 0 })];
    }
    return perRow(ctx, "structured-data", (c) => {
      const errors = num(c["Errors"]) ?? 0;
      const warnings = num(c["Warnings"]) ?? 0;
      const rre = num(c["Rich Result Errors"]) ?? 0;
      const rrw = num(c["Rich Result Warnings"]) ?? 0;
      const facts: string[] = [];
      if (errors > 0) facts.push("errors");
      if (warnings > 0) facts.push("warnings");
      if (rre > 0) facts.push("rich_result_errors");
      if (rrw > 0) facts.push("rich_result_warnings");
      const features = [1, 2, 3, 4, 5].map((n) => c[`Feature-${n}`] ?? "").filter((v) => v !== "");
      const types = Array.from({ length: 19 }, (_, i) => c[`Type-${i + 1}`] ?? "").filter((v) => v !== "");
      return [urlFinding("structured-data", "structured-data-summary", file.name, c["Address"]!, {
        facts, errors, warnings, rich_result_errors: rre, rich_result_warnings: rrw,
        rich_result_features: features, total_types: num(c["Total Types"]), unique_types: num(c["Unique Types"]),
        types, indexability: c["Indexability"],
      }, { errors, warnings, rich_result_errors: rre, rich_result_warnings: rrw })];
    });
  },
  security: (ctx) => {
    const file = rowFile(ctx, "security");
    if (file === null) return [];
    const present = MISSING_HEADER_COLUMNS.filter((c) => file.csv.headers.includes(c));
    if (present.length < MISSING_HEADER_COLUMNS.length) {
      return [gapFinding("security", file.name, {
        missing_columns: MISSING_HEADER_COLUMNS.filter((c) => !present.includes(c)),
        columns_present: file.csv.headers,
      })];
    }
    return file.csv.rows.map((c) => urlFinding("security", "security-header", file.name, c["Address"]!, pick(c, file.csv.headers)));
  },
  "security-missing-header": (ctx) => {
    const out: Finding[] = [];
    const row = ctx.rows.find((r) => r.handler === "security-missing-header")!;
    for (const selector of row.selectors ?? []) {
      const normalized = SECURITY_HEADER_FILES[selector.name];
      if (normalized === undefined) continue;
      for (const entry of readdirSync(join(ctx.crawlRoot, "raw")).sort()) {
        if (normalizeExportName(entry) !== normalized) continue;
        const header = selector.name.replace(/^Security:Missing /, "").replace(/ Header$/, "");
        for (const c of readCsv(join(ctx.crawlRoot, "raw", entry)).rows) {
          out.push(urlFinding("security-missing-header", "security-header", entry, c["Address"]!, {
            selector: selector.name, missing_header: header,
            content_type: c["Content Type"], status_code: num(c["Status Code"]), status: c["Status"],
            indexability: c["Indexability"], https: (c["Address"] ?? "").startsWith("https://"),
          }));
        }
      }
    }
    return out;
  },
  url: (ctx) => perRow(ctx, "url", (c) => {
    const address = c["Address"] ?? "";
    const facts: string[] = [];
    if (/[A-Z]/.test(address)) facts.push("uppercase");
    if (address.includes("_")) facts.push("underscores");
    if ([...address].some((ch) => (ch.codePointAt(0) ?? 0) > 0x7f)) facts.push("non_ascii");
    if (address.includes("?")) facts.push("parameters");
    if ((num(c["Length"]) ?? address.length) > 100) facts.push("over_100_chars");
    if (facts.length === 0) return [];
    return [urlFinding("url", "url-hygiene", ctx.files.get("url")!, address, {
      facts, length: num(c["Length"]), content_type: c["Content Type"], status_code: num(c["Status Code"]),
      indexability: c["Indexability"], url_encoded_address: c["URL Encoded Address"],
    }, { length: num(c["Length"]) ?? 0 })];
  }),
  content: (ctx) => {
    const file = rowFile(ctx, "content");
    if (file === null) return [];
    const postAnalysis = ["Closest Near Duplicate Match", "No. Near Duplicates", "Closest Semantically Similar Address", "Semantic Similarity Score", "No. Semantically Similar", "Semantic Relevance Score", "Total Language Errors", "Spelling Errors", "Grammar Errors"];
    return perRow(ctx, "content", (c) => {
      const unavailable = postAnalysis.filter((col) => file.csv.headers.includes(col) && (c[col] ?? "") === "");
      const facts: string[] = [];
      if ((num(c["No. Near Duplicates"]) ?? 0) > 0) facts.push("near_duplicates");
      if ((num(c["No. Semantically Similar"]) ?? 0) > 0) facts.push("semantically_similar");
      if ((num(c["Total Language Errors"]) ?? 0) > 0) facts.push("language_errors");
      const evidence: Record<string, unknown> = {
        facts,
        word_count: num(c["Word Count"]), sentence_count: num(c["Sentence Count"]),
        average_words_per_sentence: num(c["Average Words Per Sentence"]),
        flesch_reading_ease: num(c["Flesch Reading Ease Score"]), readability: c["Readability"],
        closest_near_duplicate_match: c["Closest Near Duplicate Match"], no_near_duplicates: num(c["No. Near Duplicates"]),
        total_language_errors: num(c["Total Language Errors"]), spelling_errors: num(c["Spelling Errors"]),
        grammar_errors: num(c["Grammar Errors"]), language: c["Language"], indexability: c["Indexability"],
      };
      if (unavailable.length > 0) evidence.unavailable_columns = unavailable;
      return [urlFinding("content", "content-quality", file.name, c["Address"]!, evidence, { word_count: num(c["Word Count"]) ?? 0 })];
    });
  },
  pagination: (ctx) => perRow(ctx, "pagination", (c) => [
    urlFinding("pagination", "pagination", ctx.files.get("pagination")!, c["Address"]!, {
      rel_next_1: c["rel=\"next\" 1"], http_rel_next_1: c["HTTP rel=\"next\" 1"],
      rel_prev_1: c["rel=\"prev\" 1"], http_rel_prev_1: c["HTTP rel=\"prev\" 1"],
      canonical_link_element_1: c["Canonical Link Element 1"], indexability: c["Indexability"],
    }),
  ]),
  hreflang: (ctx) => perRow(ctx, "hreflang", (c) => {
    const channels = ["HTML hreflang 1", "HTTP hreflang 1", "Sitemap hreflang 1"];
    const facts = channels.some((ch) => (c[ch] ?? "") !== "") ? ["declared"] : [];
    return [urlFinding("hreflang", "hreflang", ctx.files.get("hreflang")!, c["Address"]!, {
      facts, html_hreflang_1: c["HTML hreflang 1"], html_hreflang_1_url: c["HTML hreflang 1 URL"],
      http_hreflang_1: c["HTTP hreflang 1"], http_hreflang_1_url: c["HTTP hreflang 1 URL"],
      sitemap_hreflang_1: c["Sitemap hreflang 1"], sitemap_hreflang_1_url: c["Sitemap hreflang 1 URL"],
      indexability: c["Indexability"], indexability_status: c["Indexability Status"],
    })];
  }),
  javascript: (ctx) => perRow(ctx, "javascript", (c) => {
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
    if ((c["Word Count Change"] ?? "") !== "" && num(c["Word Count Change"]) !== 0) facts.push("word_count_change");
    // Screaming Frog writes 0 for a page without a JS error; only a positive count emits the fact.
    if ((num(c["JS Error"]) ?? 0) > 0) facts.push("js_error_present");
    return [urlFinding("javascript", "javascript-rendering", ctx.files.get("javascript")!, c["Address"]!, {
      facts,
      status_code: num(c["Status Code"]), status: c["Status"],
      html_title: c["HTML Title"], rendered_html_title: c["Rendered HTML Title"],
      html_h1: c["HTML H1"], rendered_html_h1: c["Rendered HTML H1"],
      html_meta_description: c["HTML Meta Description"], rendered_html_meta_description: c["Rendered HTML Meta Description"],
      html_canonical: c["HTML Canonical"], rendered_html_canonical: c["Rendered HTML Canonical"],
      html_meta_robots_1: c["HTML Meta Robots 1"], rendered_html_meta_robots_1: c["Rendered HTML Meta Robots 1"],
      html_word_count: num(c["HTML Word Count"]), rendered_html_word_count: num(c["Rendered HTML Word Count"]),
      word_count_change: num(c["Word Count Change"]),
      unique_inlinks: num(c["Unique Inlinks"]), unique_js_inlinks: num(c["Unique JS Inlinks"]),
      js_error: c["JS Error"], js_warning: c["JS Warning"], js_info: c["JS Info"], js_debug: c["JS Debug"], js_issue: c["JS Issue"],
    })];
  }),
  "links-inlinks": (ctx) => perRow(ctx, "links-inlinks", (c) => [
    relFinding("links-inlinks", "internal-link", ctx.files.get("links-inlinks")!, c["Source"]!, c["Destination"]!,
      pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"])),
  ]),
  "links-outlinks": (ctx) => perRow(ctx, "links-outlinks", (c) => {
    let host: string | null = null;
    try { host = new URL(c["Destination"] ?? "").host; } catch { host = null; }
    return [relFinding("links-outlinks", "external-link", ctx.files.get("links-outlinks")!, c["Source"]!, c["Destination"]!, {
      ...pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"]),
      destination_host: host,
    })];
  }),
  "redirects-3xx-inlinks": (ctx) => perRow(ctx, "redirects-3xx-inlinks", (c) => [
    relFinding("redirects-3xx-inlinks", "redirected-inlink", ctx.files.get("redirects-3xx-inlinks")!, c["Source"]!, c["Destination"]!,
      pick(c, ["Anchor", "Type", "Status Code", "Status", "Follow", "Target", "Link Position", "Link Origin", "Crawlability", "Rel", "Alt Text", "Path Type", "Link Path"])),
  ]),
  "crawl-overview": (ctx) => {
    const file = rowFile(ctx, "crawl-overview");
    if (file === null) return [];
    const parsed = parseCsv(readFileSync(join(ctx.crawlRoot, "raw", file.name), "utf8"));
    const rows = parsed.slice(1).map((r) => ({ key: r[0] ?? "", value: r[1] ?? "" }));
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.key, (counts.get(r.key) ?? 0) + 1);
    return [siteFinding("crawl-overview", "site-overview", file.name, {
      rows, repeated_keys: [...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k),
    })];
  },
  "redirect-all": (ctx) => perRow(ctx, "redirect-all", (c) => [
    relFinding("redirect-all", "redirect", ctx.files.get("redirect-all")!, c["Source"] ?? "", c["Final Address"] ?? "",
      pick(c, ["Chain Type", "Number of Redirects", "Loop", "Temp Redirect in Chain", "Final Address", "Final Status Code", "Final Indexability", "Final Indexability Status", "Address"])),
  ]),
  "redirect-chains": (ctx) => perRow(ctx, "redirect-chains", (c) => {
    const hops: Record<string, unknown>[] = [];
    for (let n = 1; n <= 5; n += 1) {
      if ((c[`Status Code ${n}`] ?? "") === "") continue;
      hops.push({
        address: c[`Content ${n}`] ?? "",
        status_code: num(c[`Status Code ${n}`]) ?? c[`Status Code ${n}`],
        status: c[`Status ${n}`] ?? "", redirect_type: c[`Redirect Type ${n}`] ?? "", redirect_url: c[`Redirect URL ${n}`] ?? "",
      });
    }
    return [relFinding("redirect-chains", "redirect-chain", ctx.files.get("redirect-chains")!, c["Source"] ?? "", c["Final Address"] ?? "", {
      ...pick(c, ["Chain Type", "Number of Redirects", "Loop", "Temp Redirect in Chain", "Final Address", "Final Status Code", "Final Indexability", "Final Indexability Status"]),
      hops,
    })];
  }),
  "structured-data-detail": (ctx) => {
    const file = rowFile(ctx, "structured-data-detail");
    if (ctx.extraction === "not_captured") {
      return file === null ? [] : [gapFinding("structured-data-detail", file.name, { reason: "structured-data extraction not captured" })];
    }
    if (file === null) return [];
    return perRow(ctx, "structured-data-detail", (c) => [
      urlFinding("structured-data-detail", "structured-data-detail", file.name, c["Address"]!, {
        issue_severity: c["Issue Severity"], issue_message: c["Issue Message"],
        name: c["Name"], format: c["Format"], validation_type: c["Validation Type"],
      }),
    ]);
  },
  pagespeed: (ctx) => {
    const path = join(ctx.crawlRoot, "pagespeed-ranked.json");
    if (!existsSync(path)) {
      return [gapFinding("pagespeed", "pagespeed-ranked.json", { reason: "run artifact pagespeed-ranked.json absent from crawl root" })];
    }
    const ranked = JSON.parse(readFileSync(path, "utf8")) as {
      urls?: { url?: string; address?: string; lab?: Record<string, unknown>; field?: Record<string, unknown> }[];
      origin_field?: Record<string, Record<string, unknown>>;
    };
    const out: Finding[] = [];
    const coverage: Record<string, Record<string, number>> = { lab: {}, field: {}, origin_field: {} };
    const tally = (group: string, status: string): void => {
      coverage[group][status] = (coverage[group][status] ?? 0) + 1;
    };
    // metrics.value: the slot's headline measurement — lab score, else the
    // first field metric's p75. Non-measured slots carry none.
    const slotValue = (slot: unknown): number | null => {
      const s = slot as { status?: string; score?: unknown; metrics?: Record<string, { p75?: unknown }> };
      if (s.status !== "measured") return null;
      if (typeof s.score === "number") return s.score;
      const p75 = Object.values(s.metrics ?? {})[0]?.p75;
      return typeof p75 === "number" ? p75 : null;
    };
    for (const url of ranked.urls ?? []) {
      const address = url.url ?? url.address ?? "";
      for (const [group, slots] of [["lab", url.lab ?? {}], ["field", url.field ?? {}]] as const) {
        for (const [name, slot] of Object.entries(slots)) {
          tally(group, (slot as { status?: string }).status ?? "unknown");
          const value = slotValue(slot);
          out.push(urlFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", address, { slot: group, strategy_or_form: name, result: slot }, value === null ? undefined : { value }));
        }
      }
    }
    for (const [origin, forms] of Object.entries(ranked.origin_field ?? {})) {
      for (const [form, slot] of Object.entries(forms)) {
        tally("origin_field", (slot as { status?: string }).status ?? "unknown");
        out.push(siteFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", { slot: "origin_field", origin, strategy_or_form: form, result: slot, value: slotValue(slot) }));
      }
    }
    out.push(siteFinding("pagespeed", "pagespeed", "pagespeed-ranked.json", { slot: "coverage", coverage }));
    return out;
  },
  "schema-values": (ctx) => {
    const path = join(ctx.crawlRoot, "schema-values.json");
    if (!existsSync(path)) {
      return ctx.extraction === "enabled"
        ? [gapFinding("schema-values", "schema-values.json", { reason: "schema-values.json absent while structured_data_extraction is enabled" })]
        : [];
    }
    const data = JSON.parse(readFileSync(path, "utf8")) as {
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

const fail = (code: number, message: string): never => {
  process.stderr.write(`ingest-spider-findings: ${message}\n`);
  process.exit(code);
};

const main = (): void => {
  const args = new Map<string, string>();
  const argv = Bun.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key?.startsWith("--") || value === undefined) {
      fail(2, `usage: ingest-spider-findings.ts --manifest-path <path> --findings-path <path>; got ${JSON.stringify(argv)}`);
    }
    args.set(key.slice(2), value);
  }
  const manifestPath = args.get("manifest-path") ?? fail(2, "usage: ingest-spider-findings.ts --manifest-path <path> --findings-path <path>");
  const findingsPath = args.get("findings-path") ?? fail(2, "usage: ingest-spider-findings.ts --manifest-path <path> --findings-path <path>");
  if (!existsSync(manifestPath)) fail(2, `manifest not found: ${manifestPath}`);
  const manifest = ((path: string): Record<string, unknown> => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
      return fail(2, `manifest is not a JSON object: ${(error as Error).message}`);
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail(2, "manifest is not a JSON object: not a JSON object");
    }
    return parsed as Record<string, unknown>;
  })(manifestPath);
  if (manifest.status !== "complete") fail(1, `manifest.status is ${JSON.stringify(manifest.status)}, expected "complete"`);
  const extraction = manifest.structured_data_extraction === "enabled" ? "enabled" : "not_captured";

  // Completeness preflight first; its output is relayed verbatim on exit 1.
  const preflight = Bun.spawnSync(["bun", COMPLETENESS, "--manifest-path", manifestPath], { stdout: "pipe", stderr: "pipe" });
  if (preflight.exitCode === 1) {
    // Incomplete input: relay the named-missing report verbatim; a crash
    // (empty stdout) relays stderr instead.
    const text = preflight.stdout.toString();
    if (text === "") process.stderr.write(preflight.stderr.toString());
    else process.stdout.write(text);
    process.exit(1);
  }
  if (preflight.exitCode === 2) {
    process.stdout.write(preflight.stdout.toString());
    process.stderr.write(preflight.stderr.toString());
    process.exit(2);
  }
  if (preflight.exitCode !== 0) {
    fail(1, `completeness preflight exited ${preflight.exitCode}: ${preflight.stderr.toString()}`);
  }

  const crawlRoot = dirname(manifestPath);
  const rows = parseIngestRegistry(INGEST_MD);

  // Drift check: every registry row maps to an emitter or a recognized no-op
  // row, and every row-keyed emitter has a registry row. The two mappers and
  // the discovery/gap emitters are not row-keyed.
  for (const row of rows) {
    if (!NOOP_ROWS.has(row.handler) && EMITTERS[row.handler] === undefined) {
      fail(1, `registry drift: row ${row.handler} has no emitter or recognized no-op`);
    }
  }
  for (const name of Object.keys(EMITTERS)) {
    if (!rows.some((r) => r.handler === name)) {
      fail(1, `registry drift: emitter ${name} has no registry row`);
    }
  }

  // Discovery: manifest-declared names then raw/, claimed by registry order.
  const declared = ((manifest.files as { name?: string }[] | undefined) ?? [])
    .map((f) => basename(f.name ?? ""))
    .filter((n) => n !== "");
  const rawFiles = existsSync(join(crawlRoot, "raw")) ? readdirSync(join(crawlRoot, "raw")).sort() : [];
  const candidates = [...new Set([...declared, ...rawFiles])].filter(
    (name) => !RUN_METADATA.has(name.toLowerCase()) && !RUN_ARTIFACT_FILES.has(name.toLowerCase()),
  );
  const claimed = new Map<string, string>();
  const files = new Map<string, string>();
  for (const row of rows) {
    if (NOOP_ROWS.has(row.handler) || RUN_ARTIFACT_ROWS.has(row.handler)) {
      for (const name of candidates) {
        if (!claimed.has(name) && row.patterns.some((p) => patternMatches(p, normalizeExportName(name)))) claimed.set(name, row.handler);
      }
      continue;
    }
    for (const name of candidates) {
      if (claimed.has(name)) continue;
      if (row.patterns.some((p) => patternMatches(p, normalizeExportName(name)))) {
        claimed.set(name, row.handler);
        if (existsSync(join(crawlRoot, "raw", name)) && !files.has(row.handler)) files.set(row.handler, name);
      }
    }
  }

  const ctx: Ctx = {
    crawlRoot, manifest, extraction, rows, files,
  };
  const findings: Finding[] = [];
  for (const row of rows) {
    if (NOOP_ROWS.has(row.handler)) continue;
    const emitted = EMITTERS[row.handler](ctx);
    findings.push(...emitted);
    const present = [...claimed.entries()].some(([name, h]) => h === row.handler && existsSync(join(crawlRoot, "raw", name)));
    if (CONDITIONAL.has(row.handler) && !present && emitted.length === 0) {
      findings.push(gapFinding(row.handler, `${row.patterns[0] ?? row.handler}.csv`, { missing: [row.handler] }));
    }
  }
  for (const name of [...candidates].sort((a, b) => normalizeExportName(a).localeCompare(normalizeExportName(b)))) {
    if (!claimed.has(name)) {
      const reason = declared.includes(name) && !existsSync(join(crawlRoot, "raw", name))
        ? "listed in manifest.files but absent from raw/ and matches no handler pattern family"
        : "matches no handler pattern family";
      findings.push(siteFinding("discovery", "unrecognized-export", name, { filename: name, reason }));
    }
  }

  const host = new URL(String(manifest.site)).host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  const doc = { provenance: { target_host: host }, findings };
  writeFileSync(findingsPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");

  buildPageInventory(manifestPath, findingsPath);
  mapSitemapMembership(manifestPath, findingsPath);
};

main();
