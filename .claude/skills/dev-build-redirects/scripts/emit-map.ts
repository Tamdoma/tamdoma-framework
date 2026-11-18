import fs from "node:fs";
import path from "node:path";
import {
  assertUniqueSources,
  collectAstroRoutes,
  normalizeTarget,
  parseCliArgs,
  readSchemaValidated,
  type RedirectEntry,
  type RedirectMap,
  requiredArg,
} from "./redirect-contract";

const approvedSchema = path.resolve(import.meta.dir, "../schemas/approved-redirect-map.schema.json");

export interface RenderedRedirects {
  content: string;
  attribution: Record<string, string[]>;
  lineCount: number;
}

export const REGION_BEGIN = "# tamdoma:redirects:begin";
export const REGION_END = "# tamdoma:redirects:end";

interface RegionSpan {
  begin: number;
  end: number;
}

const findRegionSpan = (lines: string[]): RegionSpan | null => {
  let span: RegionSpan | null = null;
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const current = span;
    if (trimmed === REGION_BEGIN) {
      if (current !== null) throw new Error(`Repeated region marker ${JSON.stringify(REGION_BEGIN)} at line ${index + 1}`);
      span = { begin: index, end: -1 };
    } else if (trimmed === REGION_END) {
      if (current === null) throw new Error(`Stray region marker ${JSON.stringify(REGION_END)} at line ${index + 1}`);
      if (current.end !== -1) throw new Error(`Repeated region marker ${JSON.stringify(REGION_END)} at line ${index + 1}`);
      current.end = index;
    }
  });
  if (span !== null && span.end === -1) {
    throw new Error(`Unclosed region marker ${JSON.stringify(REGION_BEGIN)} at line ${span.begin + 1}`);
  }
  return span;
};

const assertNoForeignConflicts = (lines: string[], span: RegionSpan | null, content: string): void => {
  const emittedBySource = new Map<string, string>();
  for (const rule of content.split("\n")) {
    if (rule !== "") emittedBySource.set(rule.split(/\s+/, 1)[0], rule);
  }
  lines.forEach((line, index) => {
    if (span !== null && index >= span.begin && index <= span.end) return;
    const trimmed = line.trim();
    const fields = trimmed === "" ? [] : trimmed.split(/\s+/);
    if (fields.length !== 3) return;
    const emitted = emittedBySource.get(fields[0]);
    if (emitted !== undefined && emitted !== trimmed) {
      throw new Error(`Foreign rule shares a source with an emitted rule at line ${index + 1}: ${JSON.stringify({ foreign: trimmed, emitted })} — reconcile in redirect-map-review`);
    }
  });
};

const mergeRegion = (existing: string, content: string): string => {
  const lines = existing.split("\n");
  const span = findRegionSpan(lines);
  assertNoForeignConflicts(lines, span, content);
  const block = `${REGION_BEGIN}\n${content}${REGION_END}\n`;
  if (span !== null) {
    return [...lines.slice(0, span.begin), block.slice(0, -1), ...lines.slice(span.end + 1)].join("\n");
  }
  if (existing === "") return block;
  const insertion = lines.findIndex((line) => line.trim() !== "" && !line.trim().startsWith("#"));
  if (insertion === -1) return existing.endsWith("\n") ? existing + block : `${existing}\n${block}`;
  const head = `${lines.slice(0, insertion).join("\n")}${insertion === 0 ? "" : "\n"}`;
  return `${head}${block}${lines.slice(insertion).join("\n")}`;
};

const isPathLike = (source: string): boolean => {
  const segment = source.split("/").filter(Boolean).at(-1) ?? "";
  return source !== "/" && !segment.includes(".");
};

const sourceVariants = (source: string, entry: RedirectEntry, routes: Set<string>): string[] => {
  if (!isPathLike(source)) return [entry.source];
  const withoutSlash = source.replace(/\/$/, "");
  const targetPath = (entry.target as string).split("?", 1)[0];
  return [withoutSlash, `${withoutSlash}/`].filter((variant) =>
    entry.disposition === "external" || (variant !== targetPath && (variant === entry.source || !routes.has(variant))));
};

export const renderRedirects = (map: RedirectMap, routes: Set<string> = new Set()): RenderedRedirects => {
  const normalized = map.entries.map(normalizeTarget);
  assertUniqueSources(normalized, "approved redirect map");
  const bySource = new Map<string, string>();
  const attribution: Record<string, string[]> = {};
  for (const entry of normalized) {
    if (entry.disposition === "live-route" || entry.disposition === "excluded") continue;
    const target = entry.target as string;
    const rendered = sourceVariants(entry.source, entry, routes);
    attribution[entry.source] = rendered;
    for (const source of rendered) {
      const line = `${source} ${target} 301`;
      const existing = bySource.get(source);
      if (existing !== undefined && existing !== line) {
        throw new Error(`Redirect source collision after slash expansion: ${JSON.stringify({ source, existing, line })}`);
      }
      bySource.set(source, line);
    }
  }
  const lines = [...new Set(bySource.values())].sort((left, right) => left.localeCompare(right));
  if (lines.length > 2_000) {
    throw new Error(`Redirect rule budget exceeded: ${JSON.stringify({ lineCount: lines.length, limit: 2000 })}`);
  }
  return { content: lines.length === 0 ? "" : `${lines.join("\n")}\n`, attribution, lineCount: lines.length };
};

export const emitRedirects = (approvedPath: string, outputPath: string, pagesRoot: string): RenderedRedirects => {
  const map = readSchemaValidated<RedirectMap>(approvedPath, approvedSchema);
  const { routes } = collectAstroRoutes(pagesRoot);
  const rendered = renderRedirects(map, routes);
  const existing = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, "utf8") : "";
  const merged = mergeRegion(existing, rendered.content);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const tempPath = `${outputPath}.tmp`;
  fs.writeFileSync(tempPath, merged, "utf8");
  fs.renameSync(tempPath, outputPath);
  return rendered;
};

if (import.meta.main) {
  const args = parseCliArgs(Bun.argv.slice(2));
  const outputPath = requiredArg(args, "output");
  const rendered = emitRedirects(requiredArg(args, "approved"), outputPath, requiredArg(args, "pages-root"));
  console.log(JSON.stringify({ outputPath, lineCount: rendered.lineCount, attribution: rendered.attribution }));
}
