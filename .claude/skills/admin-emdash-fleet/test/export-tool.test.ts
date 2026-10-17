import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SKILL = path.join(import.meta.dir, "..");
const TOOL = path.join(SKILL, "scripts", "export-tool.py");
const RAW = path.join(import.meta.dir, "fixtures", "export-raw.sql");

interface Run {
  code: number;
  out: string;
  err: string;
}

interface MediaKey {
  storage_key: string;
  content_hash: string | null;
}

async function tool(args: string[]): Promise<Run> {
  const proc = Bun.spawn(["python3", TOOL, ...args], { stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { code, out, err };
}

let dir: string;
let reordered: string;
const rawText: string = readFileSync(RAW, "utf8");

function write(name: string, text: string): string {
  const file = path.join(dir, name);
  writeFileSync(file, text);
  return file;
}

const triggersOf = (text: string): string[] => (text.match(/CREATE TRIGGER[\s\S]*?\n\s*END;/g) ?? []).sort();

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "export-tool-"));
  reordered = path.join(dir, "reordered.sql");
  const run = await tool(["reorder", RAW, reordered]);
  expect(run.code).toBe(0);
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("fixture is D1 table-dump order: media INSERT before media_folders CREATE", () => {
  expect(rawText.indexOf('INSERT INTO "media" ')).toBeGreaterThan(-1);
  expect(rawText.indexOf('INSERT INTO "media" ')).toBeLessThan(rawText.indexOf('CREATE TABLE IF NOT EXISTS "media_folders"'));
});

test("criterion 1: reorder gives PRAGMA, CREATE TABLE, INSERT, then CREATE INDEX and CREATE TRIGGER", () => {
  const kinds = readFileSync(reordered, "utf8")
    .split("\n")
    .map((line) => /^(PRAGMA|CREATE TABLE|INSERT INTO|CREATE (?:UNIQUE )?INDEX|CREATE TRIGGER)/.exec(line)?.[1])
    .filter((kind): kind is string => kind !== undefined)
    .map((kind) => (kind === "PRAGMA" ? 0 : kind === "CREATE TABLE" ? 1 : kind === "INSERT INTO" ? 2 : 3));
  expect(kinds.length).toBeGreaterThan(100);
  expect(kinds).toEqual([...kinds].sort());
  expect(new Set(kinds)).toEqual(new Set([0, 1, 2, 3]));
});

test("criterion 1: every trigger body stays whole, including bodies holding ;", () => {
  const raw = triggersOf(rawText);
  expect(raw.length).toBe(rawText.split("CREATE TRIGGER").length - 1);
  expect(raw.some((body) => body.slice(0, body.lastIndexOf("END;")).includes(";"))).toBe(true);
  expect(triggersOf(readFileSync(reordered, "utf8"))).toEqual(raw);
});

test("criterion 1: reorder keeps every statement", async () => {
  const run = await tool(["sorted-equal", RAW, reordered]);
  expect(run.code).toBe(0);
});

test("criterion 1: a statement fitting no bucket exits non-zero naming its first 40 characters", async () => {
  const statement = "DROP TABLE a_table_name_that_runs_past_forty_characters_long;";
  const input = write("unclassified.sql", "PRAGMA defer_foreign_keys=TRUE;\n" + statement + "\n");
  const run = await tool(["reorder", input, path.join(dir, "unclassified-out.sql")]);
  expect(run.code).not.toBe(0);
  expect(run.err).toContain(statement.slice(0, 40));
  expect(run.err).not.toContain(statement.slice(0, 41));
});

test("criterion 2: check passes on the reordered file", async () => {
  const run = await tool(["check", reordered]);
  expect(run.err).toBe("");
  expect(run.code).toBe(0);
});

test("criterion 2: check fails on the raw D1 order", async () => {
  const run = await tool(["check", RAW]);
  expect(run.code).not.toBe(0);
  expect(run.err).toContain("media_folders");
});

test("criterion 3: sorted-equal is 0 for a reorder of the same statements and prints counts only", async () => {
  const run = await tool(["sorted-equal", RAW, reordered]);
  expect(run.code).toBe(0);
  expect(run.out).toMatch(/\d+/);
  expect(run.out).not.toMatch(/INSERT|CREATE|PRAGMA/);
});

test("criterion 3: sorted-equal fails for one changed row", async () => {
  const changed = write("changed.sql", rawText.replace("'Brand','brand'", "'Brand2','brand'"));
  expect(readFileSync(changed, "utf8")).not.toBe(rawText);
  const run = await tool(["sorted-equal", RAW, changed]);
  expect(run.code).not.toBe(0);
  expect(run.out + run.err).not.toMatch(/Brand|INSERT|CREATE/);
});

test("criterion 3: sorted-equal fails for one missing statement", async () => {
  const missing = write(
    "missing.sql",
    rawText
      .split("\n")
      .filter((line) => !line.startsWith('INSERT INTO "media_folders"'))
      .join("\n"),
  );
  const run = await tool(["sorted-equal", RAW, missing]);
  expect(run.code).not.toBe(0);
  expect(run.out + run.err).not.toMatch(/media_folders|INSERT|CREATE/);
});

test("sorted-equal treats the old whole-export form equal to its canonical re-export (criterion 9)", async () => {
  // sqlite_master stores the canonical form: no IF NOT EXISTS flag and no
  // whitespace before the terminating semicolon. The by-name re-export emits
  // that form, so both must compare equal.
  const canonical = write("canonical.sql", rawText.replace(/ IF NOT EXISTS/g, "").replace(/\s+;/g, ";"));
  expect(readFileSync(canonical, "utf8")).not.toBe(rawText);
  const run = await tool(["sorted-equal", RAW, canonical]);
  expect(run.code).toBe(0);
});

test("sorted-equal still fails a real data difference after canonicalization (criterion 9)", async () => {
  const canonical = write("canonical-diff.sql", rawText.replace(/ IF NOT EXISTS/g, "").replace(/\s+;/g, ";") + "INSERT INTO \"media\" (\"id\") VALUES('planted');\n");
  const run = await tool(["sorted-equal", RAW, canonical]);
  expect(run.code).not.toBe(0);
});

test("criterion 4: media-keys prints storage_key and content_hash, null stays null", async () => {
  const run = await tool(["media-keys", RAW]);
  expect(run.code).toBe(0);
  const keys = JSON.parse(run.out) as MediaKey[];
  expect(keys).toContainEqual({
    storage_key: "01M3XZYM45T949D6S6VP5H86JQ.png",
    content_hash: "sha1:4a5eb7171b58e08a6881721e3b43d5a44419a2be",
  });
  expect(keys).toContainEqual({ storage_key: "01M3XZYD0SSG2XMH87JCDTGQ26.png", content_hash: null });
  for (const key of keys) expect(Object.keys(key).sort()).toEqual(["content_hash", "storage_key"]);
});
