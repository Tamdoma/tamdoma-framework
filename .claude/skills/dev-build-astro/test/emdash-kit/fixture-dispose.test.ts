import { expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// The afterAll-based removal of fixture folders ran under bun's 5 s hook
// deadline and timed out (the unnamed hook flakes of 2026-10-29/2026-11-03).
// Each test now removes its own folder; the library's process-exit removal
// does not run under `bun test`, so a test's own finally is the only proof
// boundary. These children exercise that boundary in real `bun test`
// processes against the real library with no installs.

const DIR = import.meta.dir;
const SITE = path.join(DIR, "site");
const LIB = path.join(DIR, "..", "..", "..", "_shared", "libraries", "fixture-install", "index.mjs");
const KIT = path.join(DIR, "..", "..", "kit", "emdash", "local-dev.ts");

const LOCAL_DEV = path.join(DIR, "local-dev.test.ts");

type ChildCase = {
  name: string;
  dispose: boolean;
  run?: string;
  exit: number;
  leftovers: number;
};

// c drives the real rejection path: with bunx absent from PATH the
// `bunx astro dev` launcher cannot start, so startLocalEmDash rejects
// before any server exists. Deterministic and install-free; no daemon
// can leak because nothing ever listens. The test catches the rejection
// and passes, while its finally still disposes.

const CHILDREN: ChildCase[] = [
  {
    name: "a-pass",
    dispose: true,
    exit: 0,
    leftovers: 0,
    run: 'expect(1).toBe(1);',
  },
  {
    name: "b-body-fail",
    dispose: true,
    exit: 1,
    leftovers: 0,
    run: 'expect(1).toBe(2);',
  },
  {
    name: "c-start-rejects",
    dispose: true,
    exit: 0,
    leftovers: 0,
    run: `process.env.PATH = "/nonexistent";
      const localDev = await import(${JSON.stringify(KIT)});
      await expect(localDev.startLocalEmDash({ projectPath: f.fixtureDir, port: 49991, localId: "kfd-c" })).rejects.toThrow();`,
  },
  {
    name: "d-no-dispose",
    dispose: false,
    exit: 0,
    leftovers: 1,
    run: 'expect(1).toBe(1);',
  },
];

function childSource(spec: ChildCase): string {
  const run = spec.run ?? "";
  const body = spec.dispose
    ? `const f = createFixtureRoot(${JSON.stringify(SITE)}, { installs: [] });\n    try {\n      ${run}\n    } finally {\n      f.dispose();\n    }`
    : `const f = createFixtureRoot(${JSON.stringify(SITE)}, { installs: [] });\n    ${run}`;
  return `import { test, expect } from "bun:test";
import { createFixtureRoot } from ${JSON.stringify(LIB)};
test(${JSON.stringify(spec.name)}, async () => {
    ${body}
}, 60000);
`;
}

test("each creating test's own dispose leaves no fixture folder", async () => {
  const scratch = mkdtempSync(path.join(tmpdir(), "fixture-dispose-"));
  try {
    const tmp = path.join(scratch, "tmp");
    mkdirSync(tmp);
    const results: Array<{ name: string; exit: number | null; leftovers: string[] }> = [];
    for (const spec of CHILDREN) {
      const file = path.join(scratch, `${spec.name}.test.mjs`);
      writeFileSync(file, childSource(spec));
      const res = Bun.spawnSync({
        cmd: ["bun", "test", "--isolate", file],
        cwd: scratch,
        env: { ...process.env, TMPDIR: tmp },
        stdout: "pipe",
        stderr: "pipe",
      });
      const leftovers = readdirSync(tmp).filter((entry) => entry.startsWith(`${path.basename(SITE)}-`));
      results.push({ name: spec.name, exit: res.exitCode, leftovers });
    }
    for (const spec of CHILDREN) {
      const result = results.find((entry) => entry.name === spec.name);
      expect(result?.exit, `${spec.name}: child exit`).toBe(spec.exit);
      expect(
        result?.leftovers.length,
        `${spec.name}: fixture folders left in tmp after child exited: ${result?.leftovers.join(", ") || "none"}`,
      ).toBe(spec.leftovers);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);

test("the dispose witness removes its scratch after reporting the deliberate leftover", () => {
  const scratch: string = mkdtempSync(path.join(tmpdir(), "fixture-witness-cleanup-"));
  try {
    const child: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync({
      cmd: [process.execPath, "test", "--isolate", import.meta.path, "--test-name-pattern", "^each creating test's own dispose"],
      env: { ...process.env, TMPDIR: scratch },
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(child.exitCode, new TextDecoder().decode(child.stderr)).toBe(0);
    expect(readdirSync(scratch)).toEqual([]);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

// Slice between `test(` call sites; a brace count cannot be used because
// string literals inside tests hold unbalanced braces.
function testBlocks(src: string): string[] {
  const starts = [...src.matchAll(/\btest\(/g)].map((m) => m.index as number);
  return starts.map((start, i) => src.slice(start, i + 1 < starts.length ? starts[i + 1] : src.length));
}

test("the existing-server case disposes after its first start rejects", () => {
  const scratch: string = mkdtempSync(path.join(tmpdir(), "fixture-start-rejection-"));
  try {
    const block: string = testBlocks(readFileSync(LOCAL_DEV, "utf8")).find((entry: string) =>
      entry.includes('"startLocalEmDash listens on the requested origin when the project already has a server"'),
    )!;
    const file: string = path.join(scratch, "start-rejection.test.ts");
    writeFileSync(file, `import { expect, test } from "bun:test";
import { createFixtureRoot } from ${JSON.stringify(LIB)};
import { startLocalEmDash, type LocalEmDash } from ${JSON.stringify(KIT)};
const fixture = () => createFixtureRoot(${JSON.stringify(SITE)}, { installs: [] });
const freePort = async (): Promise<number> => 49991;
process.env.PATH = "/nonexistent";
${block}`);
    const child: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync({
      cmd: [process.execPath, "test", "--isolate", file],
      env: { ...process.env, TMPDIR: scratch },
      stdout: "pipe",
      stderr: "pipe",
    });
    const stderr: string = new TextDecoder().decode(child.stderr);
    expect(child.exitCode, stderr).toBe(1);
    expect(stderr).toContain("bunx");
    const leftovers: string[] = readdirSync(scratch).filter((entry: string) => entry.startsWith("site-"));
    expect(leftovers).toEqual([]);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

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
