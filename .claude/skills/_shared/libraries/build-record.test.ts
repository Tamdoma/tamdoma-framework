import { afterAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  buildFreshness,
  buildRecordPath,
  currentBuildInputHashes,
  currentBuildInputHashesSync,
  ledgerBuildContract,
  parseBuildRecord,
  staleBuildInputs,
  writeBuildRecord,
  BuildRecordHalt,
  type BuildInputHashes,
  type BuildRecord,
} from "./build-record";

const roots: string[] = [];

const makeSite = (): string => {
  const root = mkdtempSync(join(tmpdir(), "build-record-test-"));
  roots.push(root);
  mkdirSync(join(root, "01-persona"), { recursive: true });
  writeFileSync(join(root, "01-persona", "persona.json"), "{\"name\":\"p\"}\n");
  return root;
};

const record: BuildRecord = {
  _schema_version: "1.0.0",
  site_id: "site-1",
  renderer_version: "0.1.0",
  site_url: "https://example.com",
  dist_tree_hash: "a".repeat(64),
  input_hashes: {
    persona: "1", sitemap: "2", page_schema: "3", link_plan: "4", dilutors: "5",
    content: "6", weave_manifest: "7", tokens: "8", images: "9", variant_assignment: "10",
    chrome: "11", chrome_plan: "12", design: "13",
  },
};

const EMPTY = createHash("sha256").update("").digest("hex");

const makePackageSite = (): string => {
  const root = makeSite();
  const packageDir = join(root, "05-design-system", "site-design");
  mkdirSync(packageDir, { recursive: true });
  writeFileSync(join(packageDir, "manifest.json"), JSON.stringify({
    manifest_version: 2,
    cycle: 1,
    revision: 1,
    repairs_used: 0,
    theme_mode: "light",
    direction: "test package",
    palette: {},
    fonts: [],
    templates: {},
    chrome: "chrome.html",
    stylesheet: "site.css",
    logo: "logo.svg",
    mark: "mark.svg",
    acceptance: {},
  }) + "\n");
  for (const file of ["chrome.html", "site.css", "logo.svg", "mark.svg"]) {
    writeFileSync(join(packageDir, file), file + "\n");
  }
  mkdirSync(join(root, "04-content"), { recursive: true });
  writeFileSync(join(root, "04-content", "chrome.json"), '{"nav_routes":["/about"]}' + "\n");
  return root;
};

const writeRecord = (siteRoot: string, value: unknown): void => {
  const target = buildRecordPath(siteRoot);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(value));
};

afterAll(() => {
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("ledgerBuildContract maps ledger schema versions and halts otherwise", () => {
  expect(ledgerBuildContract({ _schema_version: "0.3.0" })).not.toBe("renderer");
  expect(ledgerBuildContract({ _schema_version: "0.4.0" })).toBe("renderer");
  expect(() => ledgerBuildContract({ _schema_version: "9.9.9" as never })).toThrow(BuildRecordHalt);
});

test("writeBuildRecord writes atomically and returns the sha256 of the bytes", async () => {
  const siteRoot = makeSite();
  const digest = await writeBuildRecord(siteRoot, record);
  expect(digest).toMatch(/^[0-9a-f]{64}$/);
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed).toEqual(record);
});

test("parseBuildRecord halts naming a missing field", async () => {
  const siteRoot = makeSite();
  const broken = { ...record } as Record<string, unknown>;
  delete broken.dist_tree_hash;
  writeRecord(siteRoot, broken);
  const failure = await parseBuildRecord(siteRoot).then(() => null, (error: unknown) => error);
  expect(failure).toBeInstanceOf(BuildRecordHalt);
  expect((failure as BuildRecordHalt).code).toBe("BUILD_RECORD_INVALID");
  expect((failure as BuildRecordHalt).field).toBe("dist_tree_hash");
});

test("parseBuildRecord halts on an unknown schema version", async () => {
  const siteRoot = makeSite();
  writeRecord(siteRoot, { ...record, _schema_version: "9.9.9" });
  const failure = await parseBuildRecord(siteRoot).then(() => null, (error: unknown) => error);
  expect(failure).toBeInstanceOf(BuildRecordHalt);
  expect((failure as BuildRecordHalt).code).toBe("BUILD_RECORD_INVALID");
  expect((failure as BuildRecordHalt).field).toBe("_schema_version");
});

test("currentBuildInputHashes returns all thirteen keys", async () => {
  const siteRoot = makeSite();
  const hashes: BuildInputHashes = await currentBuildInputHashes(siteRoot);
  expect(Object.keys(hashes).sort()).toEqual([
    "chrome", "chrome_plan", "content", "design", "dilutors", "images",
    "link_plan", "page_schema", "persona", "sitemap", "tokens",
    "variant_assignment", "weave_manifest",
  ]);
});

// one-build-freshness-rule: the sync twin mirrors the async body byte-for-
// byte on every lane a seed helper can reach — no files, a homepage-design
// manifest, and a site-design package.
test("currentBuildInputHashesSync matches currentBuildInputHashes on bare, homepage-design and package sites", async () => {
  const bare = makeSite();
  expect(currentBuildInputHashesSync(bare)).toEqual(await currentBuildInputHashes(bare));

  const designed = makeSite();
  const designDir = join(designed, "05-design-system", "homepage-design");
  mkdirSync(designDir, { recursive: true });
  writeFileSync(join(designDir, "manifest.json"), JSON.stringify({
    manifest_version: 1, direction: "test direction", palette: {}, fonts: [],
  }) + "\n");
  writeFileSync(join(designDir, "home.html"), "<main>home</main>\n");
  writeFileSync(join(designDir, "home.css"), "body{}\n");
  expect(currentBuildInputHashesSync(designed)).toEqual(await currentBuildInputHashes(designed));

  const packaged = makePackageSite();
  expect(currentBuildInputHashesSync(packaged)).toEqual(await currentBuildInputHashes(packaged));
});

test("buildFreshness parses the record, hashes dist and names changed inputs", async () => {
  const siteRoot = makeSite();
  mkdirSync(join(siteRoot, "07-build", "dist"), { recursive: true });
  writeFileSync(join(siteRoot, "07-build", "dist", "index.html"), "<html></html>\n");
  const built = await currentBuildInputHashes(siteRoot);
  await writeBuildRecord(siteRoot, { ...record, input_hashes: built });
  const fresh = await buildFreshness(siteRoot, record.site_url);
  expect(fresh.record.site_url).toBe(record.site_url);
  expect(fresh.distHash).toMatch(/^[0-9a-f]{64}$/);
  expect(fresh.changedInputs).toEqual([]);
  writeFileSync(join(siteRoot, "01-persona", "persona.json"), "{\"name\":\"edited\"}\n");
  const stale = await buildFreshness(siteRoot, record.site_url);
  expect(stale.changedInputs).toEqual(["persona"]);
  const wrongUrl = await buildFreshness(siteRoot, "https://other.example");
  expect(wrongUrl.changedInputs).toEqual(["persona", "site_url"]);
});

test("parseBuildRecord accepts a record that still carries built_at", async () => {
  const siteRoot = makeSite();
  const legacy = {
    ...record,
    built_at: "2026-09-27T00:00:00.000Z",
  };
  writeRecord(siteRoot, legacy);
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed).toEqual(record);
  expect("built_at" in parsed).toBe(false);
});

test("parseBuildRecord defaults chrome to the empty sha256 for records written before the key existed", async () => {
  const siteRoot = makeSite();
  const oldRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  delete (oldRecord.input_hashes as Record<string, unknown>).chrome;
  writeRecord(siteRoot, oldRecord);
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed.input_hashes.chrome).toBe(createHash("sha256").update("").digest("hex"));
});

test("parseBuildRecord validates a record written before chrome_plan existed", async () => {
  const siteRoot = makeSite();
  const oldRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  delete (oldRecord.input_hashes as Record<string, unknown>).chrome_plan;
  writeRecord(siteRoot, oldRecord);
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed.input_hashes.chrome_plan).toBe(createHash("sha256").update("").digest("hex"));
});

test("parseBuildRecord rejects a non-string chrome_plan", async () => {
  const siteRoot = makeSite();
  const bad = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  (bad.input_hashes as Record<string, unknown>).chrome_plan = 7;
  writeRecord(siteRoot, bad);
  const failure = await parseBuildRecord(siteRoot).then(() => null, (error: unknown) => error);
  expect(failure).toBeInstanceOf(BuildRecordHalt);
  expect((failure as BuildRecordHalt).code).toBe("BUILD_RECORD_INVALID");
  expect((failure as BuildRecordHalt).field).toBe("input_hashes.chrome_plan");
});

test("staleBuildInputs reports chrome_plan once for a pre-chrome_plan record, then nothing", async () => {
  const siteRoot = makeSite();
  const before = await currentBuildInputHashes(siteRoot);
  const oldRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  oldRecord.input_hashes = { ...before } as Record<string, unknown>;
  delete (oldRecord.input_hashes as Record<string, unknown>).chrome_plan;
  writeRecord(siteRoot, oldRecord);
  const parsed = await parseBuildRecord(siteRoot);
  mkdirSync(join(siteRoot, "03-ia"), { recursive: true });
  writeFileSync(join(siteRoot, "03-ia", "chrome-plan.json"), '{"nav":[]}' + "\n");
  const stale = await staleBuildInputs(siteRoot, parsed, record.site_url);
  expect(stale).toEqual(["chrome_plan"]);
  const rebuilt = await currentBuildInputHashes(siteRoot);
  const after = await staleBuildInputs(siteRoot, { ...record, input_hashes: rebuilt }, record.site_url);
  expect(after).toEqual([]);
});

test("staleBuildInputs reports chrome after a chrome.json-only change", async () => {
  const siteRoot = makeSite();
  const current = await currentBuildInputHashes(siteRoot);
  mkdirSync(join(siteRoot, "04-content"), { recursive: true });
  writeFileSync(join(siteRoot, "04-content", "chrome.json"), '{"nav":[]}' + "\n");
  const stale = await staleBuildInputs(siteRoot, { ...record, input_hashes: current }, record.site_url);
  expect(stale).toEqual(["chrome"]);
});

test("staleBuildInputs reports chrome after a nav_routes-order-only change", async () => {
  const siteRoot = makeSite();
  mkdirSync(join(siteRoot, "04-content"), { recursive: true });
  const file = join(siteRoot, "04-content", "chrome.json");
  writeFileSync(file, '{"nav_routes":["/a","/b"]}' + "\n");
  const current = await currentBuildInputHashes(siteRoot);
  writeFileSync(file, '{"nav_routes":["/b","/a"]}' + "\n");
  const stale = await staleBuildInputs(siteRoot, { ...record, input_hashes: current }, record.site_url);
  expect(stale).toEqual(["chrome"]);
});

test("a package site records the chrome.json hash and stales on a chrome-only edit", async () => {
  const siteRoot = makePackageSite();
  const built = await currentBuildInputHashes(siteRoot);
  const expected = createHash("sha256")
    .update(readFileSync(join(siteRoot, "04-content", "chrome.json")))
    .digest("hex");
  expect(built.chrome).toBe(expected);
  writeFileSync(join(siteRoot, "04-content", "chrome.json"), '{"nav_routes":["/contact"]}' + "\n");
  const stale = await staleBuildInputs(siteRoot, { ...record, input_hashes: built }, record.site_url);
  expect(stale).toEqual(["chrome"]);
});

test("a package record holding the empty chrome hash stays exempt once chrome.json exists", async () => {
  const siteRoot = makePackageSite();
  const current = await currentBuildInputHashes(siteRoot);
  const oldRecord = { ...record, input_hashes: { ...current, chrome: EMPTY } };
  expect(await staleBuildInputs(siteRoot, oldRecord, record.site_url)).toEqual([]);
});

test("a package record written before the chrome key stays exempt through parseBuildRecord", async () => {
  const siteRoot = makePackageSite();
  const current = await currentBuildInputHashes(siteRoot);
  const oldRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  oldRecord.input_hashes = { ...current } as Record<string, unknown>;
  delete (oldRecord.input_hashes as Record<string, unknown>).chrome;
  writeRecord(siteRoot, oldRecord);
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed.input_hashes.chrome).toBe(EMPTY);
  expect(await staleBuildInputs(siteRoot, parsed, record.site_url)).toEqual([]);
});

test("a package site's chrome exemption covers only the chrome key", async () => {
  const siteRoot = makePackageSite();
  const current = await currentBuildInputHashes(siteRoot);
  const drifted = { ...record, input_hashes: { ...current, chrome: EMPTY, tokens: "changed" } };
  expect(await staleBuildInputs(siteRoot, drifted, record.site_url)).toEqual(["tokens"]);
  expect(await staleBuildInputs(siteRoot, drifted, "https://other.com")).toEqual(["tokens", "site_url"]);
});

test("staleBuildInputs names changed keys plus site_url", async () => {
  const siteRoot = makeSite();
  const current = await currentBuildInputHashes(siteRoot);
  const stale = await staleBuildInputs(siteRoot, { ...record, input_hashes: { ...current, tokens: "changed" } }, record.site_url);
  expect(stale).toEqual(["tokens"]);
  const withUrl = await staleBuildInputs(siteRoot, { ...record, input_hashes: current }, "https://other.com");
  expect(withUrl).toContain("site_url");
});
