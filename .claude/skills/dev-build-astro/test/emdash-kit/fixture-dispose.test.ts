import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// The afterAll-based removal of fixture folders ran under bun's 5 s hook
// deadline and timed out (the unnamed hook flakes of 2026-10-29/2026-11-03).
// Each test now removes its own folder. Children here are real child
// processes run as plain `bun <script>` (the no-test-respawn guard bans a
// suite file spawning `bun test`). Under `bun test` the library's
// process.on("exit") dispose never runs (probe B-P2), so each child
// de-registers that hook on entry, reproducing the runner's suppression;
// the only remover left is the creating test's own finally — exactly what
// the brief's criterion 1 pins at process exit.

const DIR = import.meta.dir;
const SITE = path.join(DIR, "site");
const LIB = path.join(DIR, "..", "..", "..", "_shared", "libraries", "fixture-install", "index.mjs");
const KIT = path.join(DIR, "..", "..", "kit", "emdash", "local-dev.ts");

const LOCAL_DEV = path.join(DIR, "local-dev.test.ts");

type ChildCase = {
  name: string;
  kind: "simple" | "block";
  dispose?: boolean;
  run?: string;
  exit: number;
  leftovers: number;
  stderrContains?: string;
};

// c drives the real rejection path: with bunx absent from PATH the
// `bunx astro dev` launcher cannot start, so startLocalEmDash rejects
// before any server exists. Deterministic and install-free; no daemon
// can leak because nothing ever listens. The child catches the rejection
// and passes, while its finally still disposes.

const CHILDREN: ChildCase[] = [
  {
    name: "a-pass",
    kind: "simple",
    dispose: true,
    exit: 0,
    leftovers: 0,
    run: 'expect(1).toBe(1);',
  },
  {
    name: "b-body-fail",
    kind: "simple",
    dispose: true,
    exit: 1,
    leftovers: 0,
    run: 'expect(1).toBe(2);',
  },
  {
    name: "c-start-rejects",
    kind: "simple",
    dispose: true,
    exit: 0,
    leftovers: 0,
    run: `process.env.PATH = "/nonexistent";
      const localDev = await import(${JSON.stringify(KIT)});
      await expect(localDev.startLocalEmDash({ projectPath: f.fixtureDir, port: 49991, localId: "kfd-c" })).rejects.toThrow();`,
  },
  {
    // Replays local-dev.test.ts's existing-server block verbatim (body
    // extracted at runtime) with the start rejected by the stripped PATH:
    // the first start must be inside the fixture's try so its rejection
    // still reaches dispose. On the pre-F1 shape (first start outside try)
    // the child exits leaving its root, which the leftover check reports.
    name: "e-first-start-rejects",
    kind: "block",
    exit: 1,
    leftovers: 0,
    stderrContains: "bunx",
  },
  {
    name: "d-no-dispose",
    kind: "simple",
    dispose: false,
    exit: 0,
    leftovers: 1,
    run: 'expect(1).toBe(1);',
  },
];

// Extract a `test("...", async () => { ... }, 300000);` body: everything
// between `=> {` and the trailing `}, <timeout>);`.
function testBody(block: string): string {
  const open = block.indexOf("=> {");
  const close = block.search(/\}\s*,\s*300000\s*\)\s*;?\s*$/);
  return block.slice(open + "=> {".length, close);
}

function childSource(spec: ChildCase): string {
  if (spec.kind === "block") {
    return `import { expect } from "bun:test";
import { createFixtureRoot } from ${JSON.stringify(LIB)};
import { startLocalEmDash, type LocalEmDash } from ${JSON.stringify(KIT)};
const fixture = () => {
  const f = createFixtureRoot(${JSON.stringify(SITE)}, { installs: [] });
  process.off("exit", f.dispose);
  return f;
};
const freePort = async (): Promise<number> => 49991;
process.env.PATH = "/nonexistent";
await (async () => {
${spec.run}
})();
`;
  }
  const create = `const f = createFixtureRoot(${JSON.stringify(SITE)}, { installs: [] });
    process.off("exit", f.dispose);`;
  const body = spec.dispose
    ? `${create}\n    try {\n      ${spec.run}\n    } finally {\n      f.dispose();\n    }`
    : `${create}\n    ${spec.run}`;
  return `import { expect } from "bun:test";
import { createFixtureRoot } from ${JSON.stringify(LIB)};
await (async () => {
    ${body}
})();
`;
}

test("each creating test's own dispose leaves no fixture folder", async () => {
  const scratch = mkdtempSync(path.join(tmpdir(), "fixture-dispose-"));
  try {
    const tmp = path.join(scratch, "tmp");
    mkdirSync(tmp);
    const blockBody = testBody(
      testBlocks(readFileSync(LOCAL_DEV, "utf8")).find((entry) =>
        entry.includes('"startLocalEmDash listens on the requested origin when the project already has a server"'),
      )!,
    );
    const results: Array<{ name: string; exit: number | null; leftovers: string[]; stderr: string }> = [];
    const seen = new Set<string>();
    for (const spec of CHILDREN) {
      const file = path.join(scratch, `${spec.name}.ts`);
      writeFileSync(file, childSource(spec.kind === "block" ? { ...spec, run: blockBody } : spec));
      const res = Bun.spawnSync({
        cmd: ["bun", file],
        cwd: scratch,
        env: { ...process.env, TMPDIR: tmp },
        stdout: "pipe",
        stderr: "pipe",
      });
      // Each child is credited only with roots it left itself; d's
      // deliberate leftover stays in tmp until the outer finally cleans
      // the scratch, and must not be reported against later children.
      const leftovers = readdirSync(tmp).filter(
        (entry) => entry.startsWith(`${path.basename(SITE)}-`) && !seen.has(entry),
      );
      for (const entry of leftovers) seen.add(entry);
      results.push({ name: spec.name, exit: res.exitCode, leftovers, stderr: new TextDecoder().decode(res.stderr) });
    }
    for (const spec of CHILDREN) {
      const result = results.find((entry) => entry.name === spec.name);
      expect(result?.exit, `${spec.name}: child exit; stderr: ${result?.stderr.slice(0, 400)}`).toBe(spec.exit);
      if (spec.stderrContains !== undefined) {
        expect(result?.stderr, `${spec.name}: stderr names the rejection path`).toContain(spec.stderrContains);
      }
      expect(
        result?.leftovers.length,
        `${spec.name}: fixture folders left in tmp after child exited: ${result?.leftovers.join(", ") || "none"}`,
      ).toBe(spec.leftovers);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);

// The witness owns its scratch: after the per-child observations (including
// the deliberate leftover it reports) the whole scratch dir goes away in
// finally, on success and on failure.
test("the dispose witness removes its scratch after observations", () => {
  const block = testBlocks(readFileSync(import.meta.path, "utf8")).find((entry) =>
    entry.includes('"each creating test\'s own dispose leaves no fixture folder"'),
  );
  const fin = block?.search(/\bfinally\s*\{/) ?? -1;
  expect(
    fin === -1 ? -1 : block!.indexOf("rmSync(scratch", fin),
    "witness test without rmSync(scratch) in its finally",
  ).toBeGreaterThan(-1);
});

// Slice between `test(` call sites; a brace count cannot be used because
// string literals inside tests hold unbalanced braces.
function testBlocks(src: string): string[] {
  const starts = [...src.matchAll(/\btest\(/g)].map((m) => m.index as number);
  return starts.map((start, i) => src.slice(start, i + 1 < starts.length ? starts[i + 1] : src.length));
}

test("no fixture folder is removed in a hook", () => {
  const src = readFileSync(LOCAL_DEV, "utf8");
  expect(src).not.toContain("afterAll(");
  expect(src).not.toContain("afterEach(");
  const allocating = testBlocks(src).filter((block) => block.includes("fixture()"));
  expect(allocating.length, "local-dev.test.ts must hold the three fixture-allocating tests").toBe(3);
  for (const block of allocating) {
    const fin = block.lastIndexOf("finally");
    expect(fin === -1 ? -1 : block.indexOf("dispose(", fin), "fixture() test without dispose in its own finally").toBeGreaterThan(
      -1,
    );
  }
});

test("servers stop before the fixture folder is removed", () => {
  const src = readFileSync(LOCAL_DEV, "utf8");
  const allocating = testBlocks(src).filter((block) => block.includes("fixture()"));
  expect(allocating.length).toBe(3);
  for (const block of allocating) {
    const lastDispose = block.lastIndexOf("dispose(");
    expect(lastDispose, "fixture() test without dispose").toBeGreaterThan(-1);
    const afterDispose = block.slice(lastDispose);
    expect(afterDispose.includes(".stop("), "a server stop appears after dispose()").toBe(false);
  }
});
