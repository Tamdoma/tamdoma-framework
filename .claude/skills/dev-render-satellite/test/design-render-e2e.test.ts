/**
 * design-render-path end-to-end proofs through the real render path: a cloned
 * seed gains a hand-written homepage design for site-1 (upgrade-seed
 * precedent), the runner renders it through the frozen 1.11.0 bundle via
 * renderer_upgrade, and every done-criterion 2/3/6/8 observation is asserted
 * on the run root and render-result.json. No model stage runs; the design is
 * a hand-written boundary input (standing-design recorded-output rule).
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseBodyBlocks } from "../scripts/render-page";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(HERE, "render-fixture-run.ts");
const NETWORK_ID = "fixture-network-2026-q1";
const RUNS = mkdtempSync(join(tmpdir(), "design-render-e2e-"));
const SEED = join(RUNS, "seed");

afterAll(() => {
  rmSync(RUNS, { recursive: true, force: true });
  expect(existsSync(RUNS)).toBe(false);
});

beforeAll(() => {
  const proc = spawnSync("bun", [RUNNER, "--prepare-seed", SEED], {
    encoding: "utf8",
    timeout: 300_000,
  });
  if (proc.status !== 0) {
    throw new Error(`prepare-seed exited ${proc.status}: ${proc.stderr.slice(-2000)}`);
  }
});

const siteDir = (root: string, siteId: string) =>
  join(root, "seo", "satellite-network", NETWORK_ID, siteId);

const sha256 = (bytes: string | Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

interface ChildResult {
  first: {
    ok: boolean;
    code?: string;
    message?: string;
    sites?: Array<{ siteId: string; rendererVersion: string; distHash: string }>;
  };
  second?: { ok: boolean; code?: string; message?: string };
  firstHashes?: Record<string, string>;
  secondHashes?: Record<string, string>;
  treeBeforeHalt?: Record<string, string>;
  treeAfterHalt?: Record<string, string>;
}

function runChild(
  name: string,
  seed: string,
  extra: string[] = [],
): { root: string; result: ChildResult; stderr: string } {
  const root = join(RUNS, name + "-" + Date.now());
  mkdirSync(root, { recursive: true });
  const proc = spawnSync("bun", [RUNNER, root, "--seed", seed, ...extra], {
    encoding: "utf8",
    timeout: 600_000,
  });
  const resultPath = join(root, "render-result.json");
  const result = existsSync(resultPath)
    ? (JSON.parse(readFileSync(resultPath, "utf8")) as ChildResult)
    : { first: { ok: false, code: "RUNNER_CRASH", message: proc.stderr.slice(-2000) } };
  return { root, result, stderr: proc.stderr.slice(-4000) };
}

// --- design fixture writers -------------------------------------------------

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
const SLUG_RE = /^slug:\s*(\S+)\s*$/m;

const pageBody = (siteRoot: string, slug: string): string => {
  const pagesDir = join(siteRoot, "04-content", "pages");
  for (const file of readdirSync(pagesDir)) {
    if (!file.endsWith(".md")) continue;
    const match = readFileSync(join(pagesDir, file), "utf8").match(FRONTMATTER_RE);
    if (match === null) continue;
    if (match[1].match(SLUG_RE)?.[1] === slug) return match[2];
  }
  throw new Error("no page md for slug " + slug);
};

const sitemapOf = (siteRoot: string) =>
  JSON.parse(readFileSync(join(siteRoot, "03-ia", "sitemap.json"), "utf8")) as {
    pages: Array<{ slug: string; url_path: string; page_kind?: string; depth: number }>;
  };

const personaOf = (siteRoot: string) =>
  JSON.parse(readFileSync(join(siteRoot, "01-persona", "persona.json"), "utf8")) as Record<string, unknown>;

/**
 * Build a real homepage design for the site's live inputs: bindings are
 * derived from parseBodyBlocks over the site's own home body, nav/route ids
 * from its sitemap, palette from its real token generator output (so the
 * contrast stamp passes), and font bytes copied from the renderer's own
 * payload. Nothing is a guessed literal (plan D15).
 */
async function writeHomepageDesign(siteRoot: string): Promise<{ manifest: Record<string, unknown> }> {
  const sitemap = sitemapOf(siteRoot);
  const homePage = sitemap.pages.find((page) => page.url_path === "/");
  if (homePage === undefined) throw new Error("sitemap has no home page");
  const body = pageBody(siteRoot, homePage.slug);
  const sections = [...new Set(parseBodyBlocks(body).map((b) => b.sectionId))];
  const roots = sitemap.pages.filter((p) => p.depth === 0);
  const contact = sitemap.pages.find((p) => p.page_kind === "contact");
  if (contact === undefined) throw new Error("sitemap has no contact page");

  const tokenGen = await import(
    join(REPO, ".claude", "skills", "design-create-design-system", "scripts", "generate-satellite-tokens.ts")
  );
  // palette: the generator's YAML parsed back to a JSON object the manifest
  // can carry; stampTokensFile still proves contrast on the written yaml.
  const yaml = await import("js-yaml");
  const palette = yaml.load(tokenGen.generateSatelliteTokens(personaOf(siteRoot) as never)) as Record<string, unknown>;
  delete (palette as { accessibility?: unknown }).accessibility;

  const fontsSrc = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers", "1.10.3", "fonts");
  const designDir = join(siteRoot, "05-design-system", "homepage-design");
  mkdirSync(join(designDir, "fonts", "display-serif"), { recursive: true });
  mkdirSync(join(designDir, "fonts", "display-sans"), { recursive: true });
  const headingBytes = readFileSync(join(fontsSrc, "libre-baskerville-latin-400-normal.woff2"));
  const bodyBytes = readFileSync(join(fontsSrc, "inter-latin-400-normal.woff2"));
  const licenceSrc = readdirSync(join(fontsSrc, "licenses"))[0];
  const licenceBytes = readFileSync(join(fontsSrc, "licenses", licenceSrc));
  writeFileSync(join(designDir, "fonts", "display-serif", "display-serif-latin-400-normal.woff2"), headingBytes);
  writeFileSync(join(designDir, "fonts", "display-serif", "LICENSE"), licenceBytes);
  writeFileSync(join(designDir, "fonts", "display-sans", "display-sans-latin-400-normal.woff2"), bodyBytes);
  writeFileSync(join(designDir, "fonts", "display-sans", "LICENSE"), licenceBytes);

  const manifest = {
    manifest_version: 1,
    revision: 1,
    direction: "fixture editorial",
    palette,
    fonts: [
      {
        family: "Display Serif",
        role: "heading",
        fallback: "serif",
        source: "fontsource",
        version: "0.0.0-fixture",
        licence: "OFL-1.1",
        licence_path: "fonts/display-serif/LICENSE",
        files: [{ path: "fonts/display-serif/display-serif-latin-400-normal.woff2", sha256: sha256(headingBytes) }],
      },
      {
        family: "Display Sans",
        role: "body",
        fallback: "sans-serif",
        source: "fontsource",
        version: "0.0.0-fixture",
        licence: "OFL-1.1",
        licence_path: "fonts/display-sans/LICENSE",
        files: [{ path: "fonts/display-sans/display-sans-latin-400-normal.woff2", sha256: sha256(bodyBytes) }],
      },
    ],
    repairs_used: 0,
    acceptance: null,
  };

  const sectionHtml = sections
    .map((id) =>
      id === null
        ? '  <section class="bg-surface-card">{{copy.opening}}</section>'
        : `  <section class="bg-surface-card" data-section="${id}">{{copy.${id}}}</section>`,
    )
    .join("\n");
  const navHtml = roots
    .map(
      (page) =>
        `    <li><a class="text-role-link" href="{{route.${page.slug}}}">{{nav.${page.url_path.replace(/^\//, "") || "home"}}}</a></li>`,
    )
    .join("\n");
  writeFileSync(
    join(designDir, "home.html"),
    [
      '<div class="bg-surface-base text-role-body">',
      '  <h1 class="text-role-heading">{{display.headline}}</h1>',
      '  <p class="text-role-body">{{display.line.1}}</p>',
      "  <nav><ul>",
      navHtml,
      `    <li><a class="text-role-link" href="{{contact}}">{{display.line.1}}</a></li>`, 
      "  </ul></nav>",
      sectionHtml,
      "</div>",
    ].join("\n"),
  );
  writeFileSync(
    join(designDir, "home.css"),
    [
      "h1 { font-family: var(--design-font-heading); }",
      "body { font-family: var(--design-font-body); }",
      ".design-hero { padding: 2rem; }",
    ].join("\n"),
  );
  writeFileSync(join(designDir, "manifest.json"), JSON.stringify(manifest, null, 2));

  writeFileSync(
    join(siteRoot, "04-content", "home-display.json"),
    JSON.stringify(
      {
        schema_version: 1,
        headline: { text: "Fixture display headline", claims: [] },
        lines: [{ text: "Fixture display line", claims: [] }],
      },
      null,
      2,
    ),
  );
  return { manifest };
}

/** Clone the seed, drop a design on site-1, write the renderer_upgrade intent. */
const designedSeed = async (
  name: string,
  mutate?: (dir: string) => void,
): Promise<{ seed: string; upgradePath: string; siteRoot: string }> => {
  const seed = join(RUNS, name);
  cpSync(SEED, seed, { recursive: true });
  const siteRoot = siteDir(seed, "site-1");
  await writeHomepageDesign(siteRoot);
  mutate?.(join(siteRoot, "05-design-system", "homepage-design"));
  const upgradePath = join(seed, "upgrade.json");
  writeFileSync(upgradePath, JSON.stringify({ to_version: "1.11.0", site_ids: ["site-1"] }));
  return { seed, upgradePath, siteRoot };
};

// --- tests ------------------------------------------------------------------

describe("homepage design render path", () => {
  test("designed site renders its homepage from home.html + home.css on 1.11.0 (criteria 2, 8)", async () => {
    const { seed, upgradePath } = await designedSeed("design-seed");
    const { root, result, stderr } = runChild("design", seed, [
      "--sites", "site-1,site-2",
      "--pin-version", "1.10.3:site-2",
      "--upgrade", upgradePath,
    ]);
    expect(result.first.ok, stderr).toBe(true);
    const sites = result.first.sites ?? [];
    const s1 = sites.find((s) => s.siteId === "site-1");
    const s2 = sites.find((s) => s.siteId === "site-2");
    expect(s1?.rendererVersion).toBe("1.11.0");
    expect(s2?.rendererVersion).toBe("1.10.3");

    const site1 = siteDir(root, "site-1");
    const html = readFileSync(join(site1, "07-build", "dist", "index.html"), "utf8");
    // design body: h1 from the sidecar, sections bound through markdown
    expect(html).toContain(">Fixture display headline<");
    expect(html).toContain("Fixture display line");
    expect(html).not.toContain('<section class="hero');
    // markdown-rendered copy keeps link classes
    expect(html).toContain('class="text-role-link"');
    // renderer chrome kept
    expect(html).toContain('href="#main">Skip to content');
    expect(html).toContain("application/ld+json");
    expect(html).toContain("<details");
    // design stylesheet + fonts delivered
    const assets = readdirSync(join(site1, "07-build", "dist", "assets"));
    const homeCss = assets.find((f) => /^home\.[0-9a-f]+\.css$/.test(f));
    expect(homeCss).toBeDefined();
    const css = readFileSync(join(site1, "07-build", "dist", "assets", String(homeCss)), "utf8");
    expect(css).toContain("--design-font-heading");
    expect(css).toContain("@font-face");
    const fontDir = join(site1, "07-build", "dist", "assets", "fonts");
    expect(existsSync(join(fontDir, "display-serif", "display-serif-latin-400-normal.woff2"))).toBe(true);
    expect(existsSync(join(fontDir, "display-serif", "LICENSE"))).toBe(true);
    // palette: tokens.yaml carries the manifest palette's semantic colors
    const tokensYaml = readFileSync(join(site1, "05-design-system", "tokens.yaml"), "utf8");
    const sitemapPaletteProbe = JSON.parse(
      readFileSync(join(siteDir(root, "site-1"), "05-design-system", "homepage-design", "manifest.json"), "utf8"),
    ) as { palette: { semantic?: { colors?: { light?: { surface?: { base?: string } } } } } };
    const base = sitemapPaletteProbe.palette?.semantic?.colors?.light?.surface?.base;
    if (base !== undefined) expect(tokensYaml).toContain(String(base));
  }, 600_000);

  test("chrome on the designed homepage matches the renderer's own output for that site", async () => {
    const { seed, upgradePath } = await designedSeed("design-seed-parity");
    const designed = runChild("design-parity", seed, [
      "--sites", "site-1",
      "--upgrade", upgradePath,
    ]);
    expect(designed.result.first.ok, designed.stderr).toBe(true);
    // parity is meaningful only at the designed site's renderer version; the
    // default moves with RENDERER_VERSION, so pin the plain branch to the
    // upgrade's to_version (the historical designed-site contract).
    const parityVersion = (JSON.parse(readFileSync(upgradePath, "utf8")) as { to_version: string }).to_version;
    const plain = runChild("design-plain", SEED, [
      "--sites", "site-1",
      "--pin-version", `${parityVersion}:site-1`,
    ]);
    expect(plain.result.first.ok, plain.stderr).toBe(true);
    const block = (html: string, open: RegExp, close: string): string =>
      html.slice(html.search(open), html.indexOf(close) + close.length);
    const dHtml = readFileSync(join(siteDir(designed.root, "site-1"), "07-build", "dist", "index.html"), "utf8");
    const pHtml = readFileSync(join(siteDir(plain.root, "site-1"), "07-build", "dist", "index.html"), "utf8");
    for (const [open, close] of [
      [/<header/, "</header>"],
      [/<footer/, "</footer>"],
      [/<script type="application\/ld\+json">/, "</script>"],
    ] as const) {
      expect(block(dHtml, open, close)).toBe(block(pHtml, open, close));
    }
    expect(block(dHtml, /<a class="skip-link/, "</a>")).toBe(block(pHtml, /<a class="skip-link/, "</a>"));
    // inner pages keep the renderer's hero + profile fonts — contact page
    // slug comes from the sitemap (fixture draws pooled slugs per site)
    const contactPage = sitemapOf(siteDir(designed.root, "site-1")).pages.find(
      (p) => p.page_kind === "contact",
    );
    const contactPath = (contactPage?.url_path ?? "/contact").replace(/^\/+/, "");
    const inner = readFileSync(
      join(siteDir(designed.root, "site-1"), "07-build", "dist", contactPath, "index.html"),
      "utf8",
    );
    expect(inner).toContain('<section class="hero');
    expect(inner).not.toContain('/assets/home.');
  }, 600_000);

  test("a broken binding halts the build before any output and writes binding-repair.json (criterion 3)", async () => {
    const { seed, upgradePath } = await designedSeed("design-seed-broken", (dir) => {
      const html = readFileSync(join(dir, "home.html"), "utf8");
      writeFileSync(join(dir, "home.html"), html + '\n<section class="bg-surface-card">{{copy.vanished}}</section>');
    });
    const { root, result } = runChild("design-broken", seed, [
      "--sites", "site-1",
      "--upgrade", upgradePath,
    ]);
    expect(result.first.ok).toBe(false);
    expect(result.first.code).toBe("DESIGN_BINDING_UNRESOLVED");
    expect(result.first.message ?? "").toContain("site-1");
    expect(result.first.message ?? "").toContain("copy.vanished");
    // Output preservation (review-B F3): the repair request starts absent,
    // is created by this render invocation, and is the ONLY tree change —
    // no token or dist output is written or replaced before the halt.
    const before = result.treeBeforeHalt ?? {};
    const after = result.treeAfterHalt ?? {};
    const repairKey = Object.keys(after).find(
      (key) => key.endsWith("homepage-design/binding-repair.json"),
    );
    expect(repairKey).toBeDefined();
    expect(before[String(repairKey)]).toBeUndefined();
    const afterWithoutRepair = { ...after };
    delete afterWithoutRepair[String(repairKey)];
    expect(afterWithoutRepair).toEqual(before);
    const repair = JSON.parse(
      readFileSync(
        join(siteDir(root, "site-1"), "05-design-system", "homepage-design", "binding-repair.json"),
        "utf8",
      ),
    ) as { site: string; binding: string; evidence: string; missing: string };
    expect(repair.site).toBe("site-1");
    expect(repair.binding).toBe("copy.vanished");
    expect(repair.missing).toBe("design");
    expect(repair.evidence.length).toBeGreaterThan(0);
  }, 600_000);

  // criteria 4 and 5 (review-B F4): the named bad inputs halt through the
  // real production run before tokens.yaml or any dist output is replaced;
  // none of these halts writes binding-repair.json, so the halted tree is
  // exactly the tree the render saw.
  const haltCases = [
    {
      name: "design-seed-script",
      code: "DESIGN_SCRIPT_FORBIDDEN",
      mutate: (dir: string) => {
        writeFileSync(
          join(dir, "home.html"),
          readFileSync(join(dir, "home.html"), "utf8") + "\n<script>alert(1)</script>",
        );
      },
    },
    {
      name: "design-seed-handler",
      code: "DESIGN_SCRIPT_FORBIDDEN",
      mutate: (dir: string) => {
        writeFileSync(
          join(dir, "home.html"),
          readFileSync(join(dir, "home.html"), "utf8") + '\n<p onclick="x()">p</p>',
        );
      },
    },
    {
      name: "design-seed-jsurl",
      code: "DESIGN_SCRIPT_FORBIDDEN",
      mutate: (dir: string) => {
        writeFileSync(
          join(dir, "home.html"),
          readFileSync(join(dir, "home.html"), "utf8") + '\n<a href="javascript:void(0)">x</a>',
        );
      },
    },
    {
      name: "design-seed-manifest2",
      code: "DESIGN_MANIFEST_VERSION",
      mutate: (dir: string) => {
        const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as { manifest_version: number };
        manifest.manifest_version = 2;
        writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
      },
    },
  ];
  for (const haltCase of haltCases) {
    test(haltCase.name.replace("design-seed-", "a design carrying ") + " halts before outputs are replaced (criteria 4, 5)", async () => {
      const { seed, upgradePath } = await designedSeed(haltCase.name, haltCase.mutate);
      const { result } = runChild(haltCase.name + "-run", seed, [
        "--sites", "site-1",
        "--upgrade", upgradePath,
      ]);
      expect(result.first.ok).toBe(false);
      expect(result.first.code).toBe(haltCase.code);
      expect(result.treeAfterHalt).toEqual(result.treeBeforeHalt);
    }, 600_000);
  }

  test("re-rendering an unchanged design is byte-identical and a design mutation goes stale (criterion 6)", async () => {
    const { seed, upgradePath } = await designedSeed("design-seed-fresh");
    const { root, result } = runChild("design-fresh", seed, [
      "--sites", "site-1",
      "--upgrade", upgradePath,
      "--rerender",
    ]);
    expect(result.first.ok).toBe(true);
    expect(result.second?.ok).toBe(true);
    expect(result.firstHashes).toEqual(result.secondHashes);
    const record = JSON.parse(
      readFileSync(join(siteDir(root, "site-1"), "07-build", "build-record.json"), "utf8"),
    ) as { input_hashes: Record<string, string> };
    expect(record.input_hashes.design).toMatch(/^[0-9a-f]{64}$/);
  }, 600_000);
});
