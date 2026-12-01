/**
 * design-render-path: the shared homepage-design module owns the manifest
 * boundary parse and the build-freshness hash (plan D1–D3). The hash covers
 * every render-affecting input and ignores control fields; build records
 * written before the design key existed still read.
 */

import { afterAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  HOMEPAGE_DESIGN_DIR,
  hasHomepageDesign,
  holdsDesignRepairAllowance,
  homepageDesignHash,
  parseHomepageDesignManifest,
} from "./homepage-design";
import {
  currentBuildInputHashes,
  parseBuildRecord,
  staleBuildInputs,
} from "./build-record";

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const WOFF2 = Buffer.from("wOF2-fixture-font-bytes", "utf8");
const LICENCE = "OFL-1.1 fixture licence text\n";
const SIDECAR = JSON.stringify(
  {
    schema_version: 1,
    headline: { text: "Bright smiles in Denton", claims: [] },
    lines: [{ text: "Same-day crowns", claims: [] }],
  },
  null,
  2,
);

const manifestBase = {
  manifest_version: 1,
  revision: 1,
  direction: "clinical editorial",
  palette: {
    meta: { name: "design", theme_mode: "light" },
    primitive: { colors: { brand: { primary: { "500": "#112233" } } } },
    semantic: { colors: { light: { surface: { base: "#ffffff" } } } },
  },
  fonts: [
    {
      family: "Fraunces",
      role: "heading",
      fallback: "serif",
      source: "fontsource",
      version: "5.2.5",
      licence: "OFL-1.1",
      licence_path: "fonts/fraunces/LICENSE",
      files: [{ path: "fonts/fraunces/fraunces-latin-400-normal.woff2", sha256: "a".repeat(64) }],
    },
    {
      family: "Inter",
      role: "body",
      fallback: "sans-serif",
      source: "fontsource",
      version: "5.2.5",
      licence: "OFL-1.1",
      licence_path: "fonts/inter/LICENSE",
      files: [{ path: "fonts/inter/inter-latin-400-normal.woff2", sha256: "b".repeat(64) }],
    },
  ],
  repairs_used: 0,
  acceptance: null,
};

const makeSite = (): string => {
  const root = mkdtempSync(join(tmpdir(), "homepage-design-test-"));
  roots.push(root);
  return root;
};

const writeDesign = (siteRoot: string, manifest: Record<string, unknown> = manifestBase): string => {
  const dir = join(siteRoot, HOMEPAGE_DESIGN_DIR);
  mkdirSync(join(dir, "fonts", "fraunces"), { recursive: true });
  mkdirSync(join(dir, "fonts", "inter"), { recursive: true });
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(join(dir, "home.html"), "<section>{{copy.opening}}</section>");
  writeFileSync(join(dir, "home.css"), "body { font-family: var(--design-font-body); }");
  writeFileSync(join(dir, "fonts", "fraunces", "fraunces-latin-400-normal.woff2"), WOFF2);
  writeFileSync(join(dir, "fonts", "fraunces", "LICENSE"), LICENCE);
  writeFileSync(join(dir, "fonts", "inter", "inter-latin-400-normal.woff2"), WOFF2);
  writeFileSync(join(dir, "fonts", "inter", "LICENSE"), LICENCE);
  mkdirSync(join(siteRoot, "04-content"), { recursive: true });
  writeFileSync(join(siteRoot, "04-content", "home-display.json"), SIDECAR);
  return dir;
};

test("parseHomepageDesignManifest accepts a version-1 manifest and rejects an unreadable version", () => {
  const parsed = parseHomepageDesignManifest(JSON.stringify(manifestBase));
  expect(parsed.manifest_version).toBe(1);
  expect(parsed.fonts.map((f) => f.role).sort()).toEqual(["body", "heading"]);
  expect(() => parseHomepageDesignManifest(JSON.stringify({ ...manifestBase, manifest_version: 99 })))
    .toThrowError(/DESIGN_MANIFEST_VERSION/);
  expect(() => parseHomepageDesignManifest("{not json"))
    .toThrowError(/DESIGN_MANIFEST_VERSION/);
});

test("hasHomepageDesign keys on the manifest file", () => {
  const siteRoot = makeSite();
  expect(hasHomepageDesign(siteRoot)).toBe(false);
  writeDesign(siteRoot);
  expect(hasHomepageDesign(siteRoot)).toBe(true);
});

test("changing one render input changes the design hash", async () => {
  const siteRoot = makeSite();
  const dir = writeDesign(siteRoot);
  const base = await homepageDesignHash(siteRoot);
  const mutations: Array<[string, () => void, () => void]> = [
    [
      "home.html",
      () => writeFileSync(join(dir, "home.html"), "<section>{{copy.opening}}</section><!--x-->"),
      () => writeFileSync(join(dir, "home.html"), "<section>{{copy.opening}}</section>"),
    ],
    [
      "home.css",
      () => writeFileSync(join(dir, "home.css"), "body{color:red}"),
      () => writeFileSync(join(dir, "home.css"), "body { font-family: var(--design-font-body); }"),
    ],
    [
      "palette",
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify({ ...manifestBase, palette: { changed: true } })),
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifestBase, null, 2)),
    ],
    [
      "direction",
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify({ ...manifestBase, direction: "other" })),
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifestBase, null, 2)),
    ],
    [
      "manifest_version",
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify({ ...manifestBase, manifest_version: 2 })),
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifestBase, null, 2)),
    ],
    [
      "fonts list",
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify({ ...manifestBase, fonts: [manifestBase.fonts[0]] })),
      () => writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifestBase, null, 2)),
    ],
    [
      "font bytes",
      () => writeFileSync(join(dir, "fonts", "fraunces", "fraunces-latin-400-normal.woff2"), "other-bytes"),
      () => writeFileSync(join(dir, "fonts", "fraunces", "fraunces-latin-400-normal.woff2"), WOFF2),
    ],
    [
      "licence bytes",
      () => writeFileSync(join(dir, "fonts", "fraunces", "LICENSE"), "GPL"),
      () => writeFileSync(join(dir, "fonts", "fraunces", "LICENSE"), LICENCE),
    ],
    [
      "display sidecar",
      () => writeFileSync(join(siteRoot, "04-content", "home-display.json"), SIDECAR.replace("Bright", "Brighter")),
      () => writeFileSync(join(siteRoot, "04-content", "home-display.json"), SIDECAR),
    ],
  ];
  for (const [label, mutate, restore] of mutations) {
    mutate();
    const changed = await homepageDesignHash(siteRoot);
    expect(changed, `mutation ${label}`).not.toBe(base);
    restore();
    expect(await homepageDesignHash(siteRoot), `restore ${label}`).toBe(base);
  }
});

test("control fields and repair files leave the design hash (and build) fresh", async () => {
  const siteRoot = makeSite();
  const dir = writeDesign(siteRoot);
  const base = await homepageDesignHash(siteRoot);
  // Record the build with the fresh hash, then mutate control fields: the
  // hash must not move and staleBuildInputs must not report "design".
  mkdirSync(join(siteRoot, "07-build"), { recursive: true });
  writeFileSync(
    join(siteRoot, "07-build", "build-record.json"),
    JSON.stringify({
      _schema_version: "1.0.0",
      site_id: "site-1",
      renderer_version: "1.11.0",
      site_url: "https://example.com",
      dist_tree_hash: "a".repeat(64),
      input_hashes: { ...(await currentBuildInputHashes(siteRoot)) },
    }),
  );
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify(
      {
        ...manifestBase,
        revision: 3,
        repairs_used: 1,
        acceptance: { design_sha256: "f".repeat(64), review_record: "r", build_id: "b" },
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(dir, "binding-repair.json"),
    JSON.stringify({ site: "site-1", binding: "copy.opening", evidence: "x", missing: "copy" }),
  );
  expect(await homepageDesignHash(siteRoot)).toBe(base);
  expect(await staleBuildInputsFor(siteRoot)).not.toContain("design");
});

test("a site without a design hashes to the empty hash and an old record without the key still reads", async () => {
  const siteRoot = makeSite();
  const EMPTY = createHash("sha256").update("").digest("hex");
  expect(await homepageDesignHash(siteRoot)).toBe(EMPTY);
  const record = {
    _schema_version: "1.0.0",
    site_id: "site-1",
    renderer_version: "1.10.3",
    site_url: "https://example.com",
    dist_tree_hash: "a".repeat(64),
    input_hashes: {
      persona: "1", sitemap: "2", page_schema: "3", link_plan: "4", dilutors: "5",
      content: "6", weave_manifest: "7", tokens: "8", images: "9",
      variant_assignment: "10", chrome: "11", chrome_plan: "12",
    },
  };
  mkdirSync(join(siteRoot, "07-build"), { recursive: true });
  writeFileSync(join(siteRoot, "07-build", "build-record.json"), JSON.stringify(record));
  const parsed = await parseBuildRecord(siteRoot);
  expect(parsed.input_hashes.design).toBe(EMPTY);
});

test("currentBuildInputHashes and staleBuildInputs track the design key", async () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot);
  const hashes = await currentBuildInputHashes(siteRoot);
  expect(hashes.design).toMatch(/^[0-9a-f]{64}$/);
  const record = {
    _schema_version: "1.0.0" as const,
    site_id: "site-1",
    renderer_version: "1.11.0",
    site_url: "https://example.com",
    dist_tree_hash: "a".repeat(64),
    input_hashes: { ...hashes },
  };
  mkdirSync(join(siteRoot, "07-build"), { recursive: true });
  writeFileSync(join(siteRoot, "07-build", "build-record.json"), JSON.stringify(record));
  expect(await staleBuildInputsFor(siteRoot)).toEqual([]);
  writeFileSync(
    join(siteRoot, HOMEPAGE_DESIGN_DIR, "home.html"),
    "<section>{{copy.opening}}</section><p>changed</p>",
  );
  const stale = await staleBuildInputsFor(siteRoot);
  expect(stale).toContain("design");
});

async function staleBuildInputsFor(siteRoot: string): Promise<string[]> {
  const record = await parseBuildRecord(siteRoot);
  return staleBuildInputs(siteRoot, record, "https://example.com");
}

test("HOMEPAGE_DESIGN_DIR is the site-owned design folder", () => {
  expect(HOMEPAGE_DESIGN_DIR).toBe(join("05-design-system", "homepage-design"));
});

// repair-allowance-per-walk: the shared rule both allowance readers call.
// A site holds its repair below the count, or in an open walk whose cycle id
// differs from the recorded stamp (absent reads as null); with no open cycle
// the count alone decides.
test("holdsDesignRepairAllowance truth table", () => {
  // Below the count every shape holds, open cycle or not.
  expect(holdsDesignRepairAllowance(0, null, null)).toBe(true);
  expect(holdsDesignRepairAllowance(0, "c1", null)).toBe(true);
  expect(holdsDesignRepairAllowance(0, "c1", "c1")).toBe(true);
  // At the count with no open cycle only the count decides, whatever the stamp.
  expect(holdsDesignRepairAllowance(1, null, null)).toBe(false);
  expect(holdsDesignRepairAllowance(1, "c1", null)).toBe(false);
  expect(holdsDesignRepairAllowance(2, "c9", null)).toBe(false);
  // Inside the walk the stamp bound: same cycle blocks, an earlier cycle or
  // an absent stamp holds again.
  expect(holdsDesignRepairAllowance(1, "c2", "c2")).toBe(false);
  expect(holdsDesignRepairAllowance(1, "c1", "c2")).toBe(true);
  expect(holdsDesignRepairAllowance(1, null, "c2")).toBe(true);
  expect(holdsDesignRepairAllowance(3, "c1", "c2")).toBe(true);
});
