import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

// Before-merge check for the backlink promotion map: every map source must be
// a writer-declared `outputs_written` path, and every declared run-folder file
// output must be mapped or explicitly excluded. PROMOTION_MAP is the single
// home of the nine-artifact map; promote-deliverable.ts imports it, so a map
// drift fails here before merge instead of silently leaking at run time.

export const PROMOTION_MAP: ReadonlyArray<{ dest: string; source: string }> = [
  { dest: "report-team.md", source: "report-team.md" },
  { dest: "report-client.md", source: "report-client.md" },
  { dest: "findings.json", source: "findings.json" },
  { dest: "competitor-benchmark.csv", source: "competitor-benchmark.csv" },
  { dest: "classification.csv", source: "classification.csv" },
  { dest: "cluster.csv", source: "cluster.csv" },
  { dest: "diff.json", source: "analysis/diff.json" },
  { dest: "link-grades.json", source: "analysis/link-grades.json" },
  { dest: "toxic-links-summary.json", source: "raw/toxic-links-summary.json" },
];

const EXCLUDED: readonly string[] = [
  "manifest.json",
  "disavow.txt",
  "disavow-tld-aggressive.txt",
  "disavow-cumulative.txt",
  "pass-2-note-team.md",
  "pass-2-note-client.md",
];
const EXCLUDED_PREFIXES: readonly string[] = ["raw/", "analysis/"];

const RUN_PREFIX = "seo/[site_slug]/backlink-pulls/[run_id]";

const failures: string[] = [];
const fail = (kind: string, rel: string): void => {
  failures.push(`FAIL ${kind}: ${rel}`);
};

// Normalize an outputs_written path to run-folder-relative, or return
// undefined for entries outside the run folder or naming the run root itself.
const declaredRunPath = (declared: string): string | undefined => {
  const trimmed = declared.replace(/\/$/, "");
  if (trimmed === "[manifest_path]") return "manifest.json";
  if (trimmed === RUN_PREFIX || trimmed === `${RUN_PREFIX}/`) return undefined;
  const relative = trimmed.startsWith(`${RUN_PREFIX}/`)
    ? trimmed.slice(RUN_PREFIX.length + 1)
    : trimmed.startsWith("[run_root]/")
      ? trimmed.slice("[run_root]/".length)
      : undefined;
  if (relative === undefined) return undefined;
  return relative === "" ? undefined : relative;
};

const listSubroutines = (root: string, into: string[]): string[] => {
  if (!existsSync(root)) return into;
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const abs = join(root, entry.name);
    if (entry.isDirectory()) listSubroutines(abs, into);
    else if (entry.isFile() && entry.name.endsWith(".md")) into.push(abs);
  }
  return into;
};

const declaredPaths = (file: string): string[] => {
  const text = readFileSync(file, "utf8");
  const outputs = /^outputs_written:(\s*\[\])?\s*\n((?:[ \t].*\n)*)/m.exec(text);
  if (outputs === null) return [];
  const paths: string[] = [];
  for (const match of outputs[2].matchAll(/path:\s*"([^"]+)"/g)) {
    paths.push(match[1]);
  }
  return paths;
};

const isExcluded = (rel: string): boolean =>
  EXCLUDED.includes(rel) || EXCLUDED_PREFIXES.some((prefix) => rel.startsWith(prefix));

const main = (): number => {
  const args = process.argv.slice(2);
  let skillRoot = resolve(import.meta.dir, "..");
  if (args.length === 2 && args[0] === "--skill-root") {
    skillRoot = resolve(args[1]);
  } else if (args.length !== 0) {
    process.stderr.write("usage: verify-promotion-map.ts [--skill-root <dir>]\n");
    return 2;
  }

  const declared = new Set<string>();
  for (const file of listSubroutines(join(skillRoot, "subroutines"), [])) {
    for (const declaredPath of declaredPaths(file)) {
      const rel = declaredRunPath(declaredPath);
      if (rel !== undefined) declared.add(rel);
    }
  }

  const mapped = new Set(PROMOTION_MAP.map((entry) => entry.source));
  for (const source of mapped) {
    if (!declared.has(source)) fail("map-source-undeclared", source);
  }
  for (const rel of [...declared].sort()) {
    if (!mapped.has(rel) && !isExcluded(rel)) fail("declared-output-unmapped", rel);
  }

  if (failures.length > 0) {
    process.stderr.write(`${failures.join("\n")}\n`);
    return 1;
  }
  process.stdout.write(
    `promotion map verified: ${mapped.size} mapped sources, ${declared.size} declared run-folder outputs checked under ${basename(skillRoot)}\n`,
  );
  return 0;
};

if (import.meta.main) {
  process.exit(main());
}
