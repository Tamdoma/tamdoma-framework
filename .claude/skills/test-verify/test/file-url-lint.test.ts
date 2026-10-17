// Proofs for the file-URL pathname lint rule (leaf file-url-paths, done
// criteria 3 and 4). The real .grit plugin and the real biome.json are run
// byte-for-byte inside a mirror layout because Biome's files.includes is
// resolved relative to the config directory: copying both files into a
// temp root reproduces the committed wiring exactly.
//
// Criterion 3: raw and decoded `new URL(..., import.meta.url).pathname`
// constructions fail with the plugin's message; `fileURLToPath` and an HTTP
// URL's `.pathname` pass.
// Criterion 4: no `import.meta.url).pathname` construction remains anywhere
// in Biome's scope (.claude, integrations, shared).

import { afterAll, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const BIOME_BIN = path.join(REPO_ROOT, "node_modules", "@biomejs", "biome", "bin", "biome");
const BIOME_CONFIG = path.join(REPO_ROOT, "biome.json");
const PLUGIN_PATH = path.join(REPO_ROOT, ".claude", "scripts", "file-url-pathname.grit");
const PLUGIN_MESSAGE = "Use fileURLToPath for filesystem paths";

const mirrorRoots: string[] = [];
afterAll(() => {
  for (const root of mirrorRoots) rmSync(root, { recursive: true, force: true });
});

interface LintRun {
  status: number;
  output: string;
}

// Copies the committed biome.json and the committed plugin, preserving their
// relative wiring (plugins: ./.claude/scripts/...), places the input under an
// included path, and runs the pinned Biome binary exactly like `bun run lint`.
const lintInput = (input: string): LintRun => {
  const root = mkdtempSync(path.join(tmpdir(), "file-url-lint-"));
  mirrorRoots.push(root);
  cpSync(BIOME_CONFIG, path.join(root, "biome.json"));
  mkdirSync(path.join(root, ".claude", "scripts"), { recursive: true });
  cpSync(PLUGIN_PATH, path.join(root, ".claude", "scripts", "file-url-pathname.grit"));
  const inputDir = path.join(root, ".claude", "hooks");
  mkdirSync(inputDir, { recursive: true });
  writeFileSync(path.join(inputDir, "probe.ts"), input);
  const result = spawnSync(BIOME_BIN, ["lint", ".claude"], { cwd: root, encoding: "utf8", timeout: 120000 });
  return {
    status: result.status === null ? 1 : result.status,
    output: String(result.stdout ?? "") + String(result.stderr ?? ""),
  };
};

const RAW = "const p = new URL(import.meta.url).pathname;\nexport { p };\n";
const DECODED = 'const p = decodeURIComponent(new URL("./x", import.meta.url).pathname);\nexport { p };\n';
const NATIVE = 'import { fileURLToPath } from "node:url";\nconst p = fileURLToPath(new URL(import.meta.url));\nexport { p };\n';
const HTTP = 'const p = new URL("https://example.com/a").pathname;\nexport { p };\n';

describe("file-url-pathname grit plugin", () => {
  test("registered plugin file exists at the path biome.json references", () => {
    const config = JSON.parse(readFileSync(BIOME_CONFIG, "utf8")) as { plugins?: string[] };
    expect(config.plugins).toEqual(["./.claude/scripts/file-url-pathname.grit"]);
    expect(existsSync(PLUGIN_PATH)).toBe(true);
  });

  test.each([
    ["raw pathname", RAW],
    ["decoded pathname", DECODED],
  ])("lint fails on %s with the plugin message", (_label, input) => {
    const run = lintInput(input);
    expect(run.status).toBe(1);
    expect(run.output).toContain(PLUGIN_MESSAGE);
  });

  test.each([
    ["fileURLToPath conversion", NATIVE],
    ["HTTP URL pathname", HTTP],
  ])("lint passes %s", (_label, input) => {
    const run = lintInput(input);
    expect(run.status).toBe(0);
  });
});

describe("biome scope is free of file-URL pathname", () => {
  // Minimal `**`/`*`/`?` segment matcher for biome files.includes patterns.
  const matches = (pattern: string, file: string): boolean => {
    const patSegs = pattern.split("/");
    const fileSegs = file.split("/");
    const rec = (pi: number, fi: number): boolean => {
      for (;;) {
        if (pi === patSegs.length) return fi === fileSegs.length;
        if (patSegs[pi] === "**") {
          for (let k = fi; k <= fileSegs.length; k++) {
            if (rec(pi + 1, k)) return true;
          }
          return false;
        }
        if (fi === fileSegs.length) return false;
        const segRe = new RegExp(
          "^" + patSegs[pi].replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "$",
        );
        if (!segRe.test(fileSegs[fi])) return false;
        pi++;
        fi++;
      }
    };
    return rec(0, 0);
  };

  test("no import.meta.url).pathname construction remains in files.includes scope", () => {
    const config = JSON.parse(readFileSync(BIOME_CONFIG, "utf8")) as { files: { includes: string[] } };
    const positive = config.files.includes.filter((p) => !p.startsWith("!"));
    const negative = config.files.includes.filter((p) => p.startsWith("!")).map((p) => p.slice(1));
    const allFiles = execFileSync("git", ["ls-files"], { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
      .split("\n")
      .filter((f) => f !== "");
    const inScope = allFiles.filter(
      (f) =>
        positive.some((p) => matches(p, f)) &&
        !negative.some((p) => matches(p, f) || matches(p + "/**", f)),
    );
    const hits: string[] = [];
    for (const rel of inScope) {
      // The two proof files hold the literal only inside synthetic lint
      // inputs and comments; executable constructions in them are still
      // linted by the plugin, so the text grep may skip them.
      if (rel.endsWith("file-url-lint.test.ts") || rel.endsWith("spaced-checkout.test.ts")) continue;
      const text = readFileSync(path.join(REPO_ROOT, rel), "utf8");
      text.split("\n").forEach((line, i) => {
        if (line.includes("import.meta.url).pathname")) hits.push(`${rel}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
