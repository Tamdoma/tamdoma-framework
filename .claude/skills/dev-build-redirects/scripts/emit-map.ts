import fs from "node:fs";
import path from "node:path";
import {
  assertUniqueSources,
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

const isPathLike = (source: string): boolean => {
  const pathname = source.split("?", 1)[0];
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "";
  return pathname !== "/" && !segment.includes(".");
};

const sourceVariants = (source: string): string[] => {
  if (!isPathLike(source)) return [source];
  const queryIndex = source.indexOf("?");
  const pathname = queryIndex === -1 ? source : source.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : source.slice(queryIndex);
  const withoutSlash = pathname.replace(/\/$/, "");
  return [`${withoutSlash}${query}`, `${withoutSlash}/${query}`];
};

export const renderRedirects = (map: RedirectMap): RenderedRedirects => {
  const normalized = map.entries.map(normalizeTarget);
  assertUniqueSources(normalized, "approved redirect map");
  const bySource = new Map<string, string>();
  const attribution: Record<string, string[]> = {};
  for (const entry of normalized) {
    if (entry.disposition === "live-route" || entry.disposition === "excluded") continue;
    const target = entry.target as string;
    const rendered = sourceVariants(entry.source);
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

export const emitRedirects = (approvedPath: string, outputPath: string): RenderedRedirects => {
  const map = readSchemaValidated<RedirectMap>(approvedPath, approvedSchema);
  const rendered = renderRedirects(map);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, rendered.content, "utf8");
  return rendered;
};

if (import.meta.main) {
  const args = parseCliArgs(Bun.argv.slice(2));
  const outputPath = requiredArg(args, "output");
  const rendered = emitRedirects(requiredArg(args, "approved"), outputPath);
  console.log(JSON.stringify({ outputPath, lineCount: rendered.lineCount, attribution: rendered.attribution }));
}
