// review-capture-by-unit criteria tests: selection by unit, carry by render
// key, animation hold, tile capture, origin-relative URLs, store removal.
// Buffalo-cut fixture carries the real website's .page-map.json, composition
// templates and the 134 routes' recorded light-360 fields from capture
// site-review-e340a1b9; light measurements are injected so the selection
// boundary runs in seconds without a browser. two-template, loop and carry
// fixtures run real headless-Chrome captures.

import { afterAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  captureFinishedSite,
  REVIEW_EVIDENCE_FIELDS,
  SITE_REVIEW_WIDTHS,
  type LightMeasurement,
} from "../../_shared/libraries/finished-site-review/site-capture";
import {
  closeBrowser,
  launchIsolatedBrowser,
  type IsolatedBrowser,
} from "../../_shared/libraries/page-measure.mjs";

const FIXTURES = join(__dirname, "..", "kit", "fixtures", "finished-site-review");
const BUFFALO = join(FIXTURES, "buffalo-cut");
const TWO_TEMPLATE = join(FIXTURES, "two-template");
const LOOP = join(FIXTURES, "loop");
const CARRY = join(FIXTURES, "carry");

const captureSlug = (urlPath: string): string =>
  urlPath === "/" ? "home" : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");

const readJson = (abs: string): any => JSON.parse(readFileSync(abs, "utf8"));

const sha256File = (abs: string): string =>
  createHash("sha256").update(readFileSync(abs)).digest("hex");

// ---------------------------------------------------------------------------
// Shared browser for the real-capture cases (page-measure launchStats guard
// stays at one launch; closeBrowser once per suite).
// ---------------------------------------------------------------------------
let browser: IsolatedBrowser | null = null;
const realBrowser = async (): Promise<IsolatedBrowser> => {
  if (browser === null) browser = await launchIsolatedBrowser();
  return browser;
};
afterAll(async () => {
  if (browser !== null) {
    await closeBrowser(browser);
    browser = null;
  }
});

// ---------------------------------------------------------------------------
// Buffalo-cut light provider: reads the committed light-360 fields.
// ---------------------------------------------------------------------------
const buffaloLight = (urlPath: string): LightMeasurement =>
  readJson(join(BUFFALO, "light", `${captureSlug(urlPath)}-360.json`)) as LightMeasurement;

const buffaloPageMap = (): { route: string; unit_id: string | null; sources: string[] }[] =>
  readJson(join(BUFFALO, "project", ".page-map.json"));

const buffaloTemplates = (): { templateType: string; pages: string[] }[] =>
  readdirSync(join(BUFFALO, "composition-maps", "templates"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => readJson(join(BUFFALO, "composition-maps", "templates", f)));

const manifestEntry = (manifest: any, urlPath: string): any => {
  const entry = manifest.routes.find((route: any) => route.url_path === urlPath);
  expect(entry, `manifest missing route ${urlPath}`).toBeTruthy();
  return entry;
};

// Smallest-cover oracle: exhaustive k-subset enumeration over the pair's
// members, capped at k=3 (every Buffalo pair is at most 2).
const minimalCoverSize = (members: { names: Set<string> }[], union: Set<string>): number => {
  const combos = (arr: number[], k: number, start: number, out: number[][]): void => {
    if (arr.length === k) { out.push(arr.slice()); return; }
    for (let i = start; i < members.length; i += 1) {
      arr.push(i); combos(arr, k, i + 1, out); arr.pop();
    }
  };
  for (let k = 1; k <= Math.min(3, members.length); k += 1) {
    const out: number[][] = [];
    combos([], k, 0, out);
    for (const pick of out) {
      const covered = new Set<string>();
      for (const i of pick) for (const n of members[i].names) covered.add(n);
      if (covered.size === union.size) return k;
    }
  }
  return -1;
};

describe("criterion 1+4: Buffalo-cut selection and per-route rules", () => {
  let manifest: any;
  let outDir: string;
  const root = mkdtempSync(join(tmpdir(), "buffalo-cut-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  test("capture selects per the unit rules and records the rule per route", async () => {
    outDir = join(root, "capture");
    manifest = await captureFinishedSite({
      distRoot: join(BUFFALO, "dist"),
      projectPath: join(BUFFALO, "project"),
      outDir,
      browser: null,
      dependsOn: [],
      compositionMapsPath: join(BUFFALO, "composition-maps"),
      light: buffaloLight,
    });
    expect(manifest._schema_version).toBe("1.1.0");

    const selected: string[] = manifest.routes.map((route: any) => route.url_path);
    const selectedSet = new Set(selected);
    const pageMap = buffaloPageMap();
    const templates = buffaloTemplates();
    const byFile = new Map<string, { route: string; unit_id: string | null }[]>();
    for (const entry of pageMap) {
      const file = entry.sources[0];
      const list = byFile.get(file) ?? [];
      list.push(entry);
      byFile.set(file, list);
    }

    // Every custom page (non-parameterized file) and every status page
    // (unit_id null) is looked at.
    const staticRoutes = pageMap
      .filter((entry) => !entry.sources[0].includes("["))
      .map((entry) => entry.route);
    for (const route of staticRoutes) {
      expect(selectedSet.has(route), `custom/static route not selected: ${route}`).toBe(true);
    }
    for (const entry of pageMap.filter((item) => item.unit_id === null)) {
      expect(selectedSet.has(entry.route), `status route not selected: ${entry.route}`).toBe(true);
    }

    // Every page file with 2+ routes has at least one member selected.
    for (const [file, members] of byFile) {
      if (members.length < 2) continue;
      expect(
        members.some((member) => selectedSet.has(member.route)),
        `no member selected for page file ${file}`,
      ).toBe(true);
    }

    // Every section name each (file, template) pair's members show is shown
    // by a selected member of that pair, and the picked set is minimal.
    const lightNames = (route: string): Set<string> =>
      new Set(
        buffaloLight(route).structure_signature.sections.map(
          (section: { section: string }) => section.section,
        ),
      );
    for (const [file, members] of byFile) {
      if (members.length < 2) continue;
      const fileTemplates = templates.filter((t) =>
        members.some((member) => member.unit_id !== null && t.pages.includes(member.unit_id as string)),
      );
      const pairs: { name: string; members: { route: string }[] }[] =
        fileTemplates.length > 0
          ? fileTemplates.map((t) => ({
              name: t.templateType,
              members: members.filter((member) => t.pages.includes(member.unit_id as string)),
            }))
          : [{ name: file, members }];
      for (const pair of pairs) {
        if (pair.members.length === 0) continue;
        const union = new Set<string>();
        for (const member of pair.members) {
          for (const name of lightNames(member.route)) union.add(name);
        }
        const selectedMembers = pair.members.filter((member) => selectedSet.has(member.route));
        const covered = new Set<string>();
        for (const member of selectedMembers) {
          for (const name of lightNames(member.route)) covered.add(name);
        }
        for (const name of union) {
          expect(covered.has(name), `section name ${name} uncovered on ${pair.name}`).toBe(true);
        }
        // The smallest-cover rule applies to the family-coverage picks;
        // members added by another rule (action-bounds) are extra looks, not
        // cover members.
        const coverMarked = pair.members.filter((member) => {
          const entry = manifest.routes.find((route: any) => route.url_path === member.route);
          return entry !== undefined && entry.selection.includes("family-coverage");
        });
        const minK = minimalCoverSize(
          pair.members.map((member) => ({ names: lightNames(member.route) })),
          union,
        );
        if (minK > 0) {
          expect(
            coverMarked.length,
            `family-coverage picked ${coverMarked.length} > minimal ${minK} on ${pair.name}`,
          ).toBe(minK);
        }
      }
    }

    // The known first-screen break: the call action's bounds leave the 360
    // viewport, so the route is selected under action-bounds.
    const schools = manifestEntry(manifest, "/commercial-pest-control/schools-public-facilities");
    expect(schools.selection).toContain("action-bounds");
    const government = manifestEntry(manifest, "/commercial-pest-control/government-buildings");
    expect(government.selection).toContain("action-bounds");

    // Every selected route names at least one recorded rule.
    for (const route of manifest.routes) {
      expect(Array.isArray(route.selection)).toBe(true);
      expect(route.selection.length).toBeGreaterThan(0);
      expect(typeof route.render_key).toBe("string");
    }
    // Coverage stays a fraction of the census.
    expect(selected.length).toBeLessThan(60);
    expect(selected.length).toBeGreaterThan(11);
  }, 120_000);

  test("unselected routes write no captures; selected routes get tile and JSON files", () => {
    const selectedSet = new Set(manifest.routes.map((route: any) => route.url_path));
    const allRoutes: string[] = buffaloPageMap().map((entry) => entry.route);
    const files = readdirSync(outDir);
    for (const route of allRoutes) {
      const slug = captureSlug(route);
      // Exact per-route file match: "ants-360-*" must not swallow
      // "ants-niagara-falls-ny-360-*".
      const routeFiles = files.filter((file) =>
        SITE_REVIEW_WIDTHS.some(
          (width) => file === `${slug}-${width}.json` || file.startsWith(`${slug}-${width}-`),
        ),
      );
      if (!selectedSet.has(route)) {
        expect(routeFiles, `unselected route wrote captures: ${route}`).toEqual([]);
        continue;
      }
      for (const width of SITE_REVIEW_WIDTHS) {
        expect(files, `${route} missing ${width} JSON`).toContain(`${slug}-${width}.json`);
        expect(files, `${route} missing ${width} tile 1`).toContain(`${slug}-${width}-tile-01.png`);
      }
    }
    expect(files).toContain("capture-manifest.json");
  });
});

describe("criterion 2: one page file serving two composition templates", () => {
  test("selects a member of each template", async () => {
    const root = mkdtempSync(join(tmpdir(), "two-template-"));
    try {
      const manifest = await captureFinishedSite({
        distRoot: join(TWO_TEMPLATE, "dist"),
        projectPath: join(TWO_TEMPLATE, "project"),
        outDir: join(root, "capture"),
        browser: await realBrowser(),
        dependsOn: [],
        compositionMapsPath: join(TWO_TEMPLATE, "composition-maps"),
      });
      const selected = new Set(manifest.routes.map((route: any) => route.url_path));
      // T2's only member and T1's only member must each be looked at; /c is
      // a member of the shared route file but no template, stays unlooked.
      expect(selected.has("/a")).toBe(true);
      expect(selected.has("/b")).toBe(true);
      expect(selected.has("/c")).toBe(false);
      expect(selected.has("/")).toBe(true);
      expect(selected.has("/404.html")).toBe(true);
      expect(manifest.routes.length).toBe(4);
      expect(manifestEntry(manifest, "/a").selection).toContain("family-coverage");
      expect(manifestEntry(manifest, "/b").selection).toContain("family-coverage");
      // Real path check for criterion 4: /c has no capture files.
      const files = readdirSync(join(root, "capture"));
      expect(files.filter((file) => file.startsWith("c-")).length).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 240_000);
});

describe("criterion 3: prior looked-at member wins an unchanged-light tie", () => {
  const ROUTES = ["/ax", "/ay"];
  const makeSite = (root: string): { dist: string; project: string } => {
    const dist = join(root, "dist");
    const project = join(root, "project");
    mkdirSync(join(dist, "ax"), { recursive: true });
    mkdirSync(join(dist, "ay"), { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(join(dist, "ax", "index.html"), "<html><body><section data-section=\"hero\">a</section></body></html>\n");
    writeFileSync(join(dist, "ay", "index.html"), "<html><body><section data-section=\"hero\">b</section></body></html>\n");
    writeFileSync(join(dist, "index.html"), "<html><body>home</body></html>\n");
    writeFileSync(
      join(dist, ".build-origin.json"),
      JSON.stringify({ build_id: "tie-v1", routes: ["/", "/ax", "/ay"] }),
    );
    writeFileSync(join(project, ".build-published.json"), JSON.stringify({ build_id: "tie-v1" }));
    writeFileSync(
      join(project, ".page-map.json"),
      JSON.stringify([
        { route: "/", unit_id: "home", data_file: null, template: null, sources: ["src/pages/index.astro"] },
        { route: "/ax", unit_id: "ax-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
        { route: "/ay", unit_id: "ay-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
      ]),
    );
    return { dist, project };
  };
  const heroFooter = { section_order: ["hero", "footer"], sections: [{ section: "hero", layout_shape: "block" }, { section: "footer", layout_shape: "block" }] };
  const footerOnly = { section_order: ["footer"], sections: [{ section: "footer", layout_shape: "block" }] };
  const lightOf = (sig: any, actions: unknown[] = []): LightMeasurement => ({
    structure_signature: sig,
    overflow_x_px: 0,
    first_screen: { scroll_y: 0, vw: 360, vh: 800, actions } as any,
  });

  test("unchanged prior member is re-selected; changed prior member loses the tie", async () => {
    const root = mkdtempSync(join(tmpdir(), "tie-break-"));
    try {
      const { dist, project } = makeSite(root);
      const light = (overrides: Record<string, any>) =>
        (urlPath: string): LightMeasurement => overrides[urlPath] ?? lightOf(heroFooter);

      // Run 1: /ax and /ay both show {hero, footer}; path order picks /ax.
      const run1Dir = join(root, "run-1");
      const m1 = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(run1Dir, "capture"),
        browser: null,
        dependsOn: [],
        light: light({}),
      });
      expect(manifestEntry(m1, "/ax").selection).toContain("family-coverage");
      const selected1 = m1.routes.map((route: any) => route.url_path).sort();
      expect(selected1).toEqual(["/", "/ax"]);

      // The prior review binding run 1: site-review.json beside capture/.
      writeFileSync(
        join(run1Dir, "site-review.json"),
        JSON.stringify({
          schema_version: "1.0.0",
          capture_id: m1.capture_id,
          dist_tree_hash: "0".repeat(64),
          build_record_hash: "0".repeat(64),
          routes: m1.routes.map((route: any) => ({ route: route.url_path, result: "pass", judgments: ["colors"] })),
          findings: [],
          unproven: ["x"],
          result: "pass",
        }),
      );

      // Run 2: /ay now shows only {footer} so /ax is the only minimal cover.
      // The tie-break question instead: both still identical and /ax was the
      // looked-at member — /ax must stay picked even though /ay is equal.
      const m2 = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "run-2", "capture"),
        browser: null,
        dependsOn: [],
        light: light({}),
      });
      expect(m2.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/ax"]);

      // Run 3: /ax's light changes (it drops 'hero'), /ay keeps {hero,footer}.
      // The prior member no longer matches its recorded light, so /ay is the
      // unique minimal cover and is selected.
      const m3 = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "run-3", "capture"),
        browser: null,
        dependsOn: [],
        light: light({ "/ax": lightOf(footerOnly) }),
      });
      expect(m3.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/ay"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
});

describe("thin-state-in-capture: data-state in the signature and the cover union", () => {
  // One page file serving two unit members: /sa renders its services section
  // full (no data-state) plus a contact section with an empty data-state, /sb
  // renders services declared thin (data-state=\"single\").
  const stateSite = (root: string): { dist: string; project: string } => {
    const dist = join(root, "dist");
    const project = join(root, "project");
    mkdirSync(join(dist, "sa"), { recursive: true });
    mkdirSync(join(dist, "sb"), { recursive: true });
    mkdirSync(project, { recursive: true });
    writeFileSync(join(dist, "sa", "index.html"), '<html><body><section data-section="services">full a</section><section data-section="contact" data-state="">c</section></body></html>\n');
    writeFileSync(join(dist, "sb", "index.html"), '<html><body><section data-section="services" data-state="single">thin b</section></body></html>\n');
    writeFileSync(join(dist, "index.html"), "<html><body>home</body></html>\n");
    writeFileSync(
      join(dist, ".build-origin.json"),
      JSON.stringify({ build_id: "state-v1", routes: ["/", "/sa", "/sb"] }),
    );
    writeFileSync(join(project, ".build-published.json"), JSON.stringify({ build_id: "state-v1" }));
    writeFileSync(
      join(project, ".page-map.json"),
      JSON.stringify([
        { route: "/", unit_id: "home", data_file: null, template: null, sources: ["src/pages/index.astro"] },
        { route: "/sa", unit_id: "sa-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
        { route: "/sb", unit_id: "sb-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
      ]),
    );
    return { dist, project };
  };
  const sigOf = (entries: { section: string; state?: string }[]) => ({
    section_order: entries.map((entry) => entry.section),
    sections: entries.map((entry) => ({
      section: entry.section,
      layout_shape: "block",
      ...(entry.state === undefined ? {} : { state: entry.state }),
    })),
  });
  const lightSig = (byRoute: Record<string, ReturnType<typeof sigOf>>) =>
    (urlPath: string): LightMeasurement => ({
      structure_signature: byRoute[urlPath] ?? { section_order: [], sections: [] },
      overflow_x_px: 0,
      first_screen: { scroll_y: 0, vw: 360, vh: 800, actions: [] } as any,
    });

  test("the measured signature records data-state; absent or empty records no state key (criteria 1+2)", async () => {
    const root = mkdtempSync(join(tmpdir(), "state-signature-"));
    try {
      const { dist, project } = stateSite(root);
      const manifest = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "capture"),
        browser: await realBrowser(),
        dependsOn: [],
      });
      expect(manifestEntry(manifest, "/sa").selection).toContain("family-coverage");
      const sa = readJson(join(root, "capture", "sa-360.json"));
      const saServices = sa.structure_signature.sections.find(
        (entry: { section: string }) => entry.section === "services",
      );
      expect("state" in saServices).toBe(false);
      const saContact = sa.structure_signature.sections.find(
        (entry: { section: string }) => entry.section === "contact",
      );
      expect("state" in saContact).toBe(false);

      // Criterion 2 through the real measurement: a thin member and a full
      // member of the same (file, template) unit are both looked at.
      expect(manifestEntry(manifest, "/sb").selection).toContain("family-coverage");
      const sb = readJson(join(root, "capture", "sb-360.json"));
      const sbServices = sb.structure_signature.sections.find(
        (entry: { section: string }) => entry.section === "services",
      );
      expect(sbServices.state).toBe("single");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 240_000);

  test("the union keys on section plus state; with no attribute the cover is the same as before", async () => {
    const root = mkdtempSync(join(tmpdir(), "state-cover-"));
    try {
      const { dist, project } = stateSite(root);
      // With a declared thin state on /sb, the unit's required set is
      // {(services, null), (services, "single"), (contact, null)}: both
      // members are looked at.
      const both = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "capture-state"),
        browser: null,
        dependsOn: [],
        light: lightSig({
          "/sa": sigOf([{ section: "services" }, { section: "contact" }]),
          "/sb": sigOf([{ section: "services", state: "single" }]),
        }),
      });
      expect(both.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/sa", "/sb"]);
      expect(manifestEntry(both, "/sa").selection).toContain("family-coverage");
      expect(manifestEntry(both, "/sb").selection).toContain("family-coverage");

      // Neither member carrying the attribute: the same selection the
      // section-name union made before this leaf.
      const none = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "capture-none"),
        browser: null,
        dependsOn: [],
        light: lightSig({
          "/sa": sigOf([{ section: "services" }, { section: "contact" }]),
          "/sb": sigOf([{ section: "services" }]),
        }),
      });
      expect(none.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/sa"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);

  test("a data-state value change since the prior look demotes the prior member (criterion 3)", async () => {
    const root = mkdtempSync(join(tmpdir(), "state-prefer-"));
    try {
      const dist = join(root, "dist");
      const project = join(root, "project");
      for (const route of ["ba", "ca", "za"]) {
        mkdirSync(join(dist, route), { recursive: true });
        writeFileSync(join(dist, route, "index.html"), `<html><body>${route}</body></html>\n`);
      }
      mkdirSync(project, { recursive: true });
      writeFileSync(join(dist, "index.html"), "<html><body>home</body></html>\n");
      writeFileSync(
        join(dist, ".build-origin.json"),
        JSON.stringify({ build_id: "prefer-v1", routes: ["/", "/ba", "/ca", "/za"] }),
      );
      writeFileSync(join(project, ".build-published.json"), JSON.stringify({ build_id: "prefer-v1" }));
      writeFileSync(
        join(project, ".page-map.json"),
        JSON.stringify([
          { route: "/", unit_id: "home", data_file: null, template: null, sources: ["src/pages/index.astro"] },
          { route: "/ba", unit_id: "ba-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
          { route: "/ca", unit_id: "ca-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
          { route: "/za", unit_id: "za-unit", data_file: null, template: null, sources: ["src/pages/[...item].astro"] },
        ]),
      );
      const heroNull = sigOf([{ section: "hero" }]);
      const heroSingle = sigOf([{ section: "hero", state: "single" }]);
      const lights = (baSig: ReturnType<typeof sigOf>) =>
        lightSig({ "/ba": baSig, "/ca": heroSingle, "/za": heroNull });

      // Run 1: /ba and /za show (hero, null), /ca shows (hero, "single").
      // Minimal covers are {/ba,/ca} or {/ca,/za}; path order picks {/ba,/ca}.
      const run1Dir = join(root, "run-1");
      const m1 = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(run1Dir, "capture"),
        browser: null,
        dependsOn: [],
        light: lights(heroNull),
      });
      expect(m1.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/ba", "/ca"]);
      writeFileSync(
        join(run1Dir, "site-review.json"),
        JSON.stringify({
          schema_version: "1.0.0",
          capture_id: m1.capture_id,
          dist_tree_hash: "0".repeat(64),
          build_record_hash: "0".repeat(64),
          routes: m1.routes.map((route: any) => ({ route: route.url_path, result: "pass", judgments: ["colors"] })),
          findings: [],
          unproven: ["x"],
          result: "pass",
        }),
      );

      // Run 2: /ba's hero gains data-state="single" — its only change. The
      // union is unchanged {(hero, "single"), (hero, null)}; /ba now shows
      // the (hero, "single") key /ca already shows. /ba's changed light
      // demotes it from preferred, so the equal cover {/ca,/za} wins over
      // {/ba,/za} and /za is looked at instead of /ba.
      const m2 = await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "run-2", "capture"),
        browser: null,
        dependsOn: [],
        light: lights(heroSingle),
      });
      expect(m2.routes.map((route: any) => route.url_path).sort()).toEqual(["/", "/ca", "/za"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
});

test("scrolled tiles cover a smooth-scrolling page at both widths", async () => {
  const root = mkdtempSync(join(tmpdir(), "smooth-scroll-tiles-"));
  try {
    const site = join(root, "site");
    cpSync(LOOP, site, { recursive: true });
    const distRoot = join(site, "dist");
    writeFileSync(join(distRoot, "index.html"), `<!doctype html>
      <style>html { scroll-behavior: smooth; } body { margin: 0; } main { height: 2050px; }</style>
      <main>Page content</main>`);
    const manifest = await captureFinishedSite({
      distRoot,
      projectPath: join(site, "project"),
      outDir: join(root, "capture"),
      browser: await realBrowser(),
      dependsOn: [],
    });
    const home = manifest.routes.find((route) => route.url_path === "/");
    expect(home?.captures.map(({ width, tiles }) => [width, tiles.map((tile) => tile.scroll_y)])).toEqual([
      [360, [0, 800, 1250]],
      [1440, [0, 800, 1250]],
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120_000);

describe("criterion 5: looping animation held at the stated time", () => {
  test("two captures from one build give equal tile and evidence hashes, origin-relative URLs", async () => {
    const root = mkdtempSync(join(tmpdir(), "loop-hold-"));
    try {
      const b = await realBrowser();
      const run = (outDir: string) =>
        captureFinishedSite({
          distRoot: join(LOOP, "dist"),
          projectPath: join(LOOP, "project"),
          outDir,
          browser: b,
          dependsOn: [],
        });
      const m1 = await run(join(root, "capture-a"));
      const m2 = await run(join(root, "capture-b"));

      const home1 = manifestEntry(m1, "/");
      const home2 = manifestEntry(m2, "/");
      // Tile hashes equal across the two captures (criterion 5's head).
      for (const [c1, c2] of home1.captures.map((c: any, i: number) => [c, home2.captures[i]])) {
        expect(
          c1.tiles.map((t: any) => t.png_sha256),
          `tile hashes differ at width ${c1.width}`,
        ).toEqual(c2.tiles.map((t: any) => t.png_sha256));
      }
      // The tall loop page produces scrolled tiles at 360.
      const tiles360 = home1.captures.find((c: any) => c.width === 360).tiles;
      expect(tiles360.length).toBeGreaterThanOrEqual(2);

      // Equal hash of the evidence fields.
      const evidenceHash = (measured: any): string =>
        createHash("sha256")
          .update(
            JSON.stringify(
              Object.fromEntries(
                REVIEW_EVIDENCE_FIELDS.map((field: string) => [field, measured[field]]),
              ),
            ),
          )
          .digest("hex");
      const j1 = readJson(join(root, "capture-a", "home-360.json"));
      const j2 = readJson(join(root, "capture-b", "home-360.json"));
      expect(evidenceHash(j1)).toBe(evidenceHash(j2));

      // No recorded URL carries the static server's host or port.
      const hostPattern = /https?:\/\/(?:127\.0\.0\.1|localhost|0\.0\.0\.0):\d+/;
      for (const file of readdirSync(join(root, "capture-a")).filter((f) => f.endsWith(".json") && f !== "capture-manifest.json")) {
        const text = readFileSync(join(root, "capture-a", file), "utf8");
        expect(hostPattern.test(text), `${file} records the static server URL`).toBe(false);
      }
      expect(hostPattern.test(readFileSync(join(root, "capture-a", "capture-manifest.json"), "utf8"))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 240_000);
});

test("action inventory keeps the search and fragment of a same-origin link", async () => {
  const root = mkdtempSync(join(tmpdir(), "capture-action-href-"));
  try {
    const site = join(root, "site");
    cpSync(LOOP, site, { recursive: true });
    const distRoot = join(site, "dist");
    writeFileSync(join(distRoot, "index.html"), `<!doctype html>
      <a href="?intent=inspection#inspection-form">Request an inspection</a>
      <section id="inspection-form">Inspection form</section>`);
    const outDir = join(root, "capture");
    await captureFinishedSite({
      distRoot,
      projectPath: join(site, "project"),
      outDir,
      browser: await realBrowser(),
      dependsOn: [],
    });
    const measured: { action_inventory: { href: string }[] } = readJson(join(outDir, "home-360.json"));
    expect(measured.action_inventory.map((action) => action.href)).toContain("/?intent=inspection#inspection-form");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120_000);

describe("criterion 6: carry by render key", () => {
  const writePriorReview = (runDir: string, manifest: any, routes: any[], findings: any[]): void => {
    writeFileSync(
      join(runDir, "site-review.json"),
      JSON.stringify({
        schema_version: "1.0.0",
        capture_id: manifest.capture_id,
        dist_tree_hash: "0".repeat(64),
        build_record_hash: "0".repeat(64),
        routes,
        findings,
        unproven: ["x"],
        result: "fail",
      }),
    );
  };

  test("a shared CSS change on one looked-at page carries the other; a judging-input change carries nothing", async () => {
    const root = mkdtempSync(join(tmpdir(), "carry-render-"));
    try {
      // Copy the fixture so the test can rewrite site.css and build records.
      const fixture = join(root, "fixture");
      cpSync(CARRY, fixture, { recursive: true });
      const dist = join(fixture, "dist");
      const project = join(fixture, "project");
      const design = join(root, "design.md");
      writeFileSync(design, "checklist v1\n");
      const b = await realBrowser();
      const capture = (outDir: string) =>
        captureFinishedSite({
          distRoot: dist,
          projectPath: project,
          outDir,
          browser: b,
          dependsOn: [design],
        });
      const rebuild = (buildId: string): void => {
        const origin = readJson(join(dist, ".build-origin.json"));
        origin.build_id = buildId;
        writeFileSync(join(dist, ".build-origin.json"), JSON.stringify(origin, null, 2));
        writeFileSync(join(project, ".build-published.json"), JSON.stringify({ build_id: buildId }));
      };

      // Run 1 captures; the prior review (fail on /, finding on /) binds it.
      const run1 = await capture(join(root, "run-1", "capture"));
      writePriorReview(
        join(root, "run-1"),
        run1,
        [
          { route: "/", result: "fail", judgments: ["colors"] },
          { route: "/other", result: "pass", judgments: ["colors"] },
          { route: "/404.html", result: "pass", judgments: ["status-page"] },
        ],
        [{ route: "/", judgment: "colors", producer: "dev-assemble-batch", evidence: ["x"], summary: "seeded" }],
      );

      // Rebuild with a shared CSS change that alters only /other's render
      // (.carry-mark exists only on that page).
      writeFileSync(join(dist, "site.css"), "body { margin: 0; font-family: sans-serif; } .carry-mark { padding: 37px; border: 4px solid #b00; }\n");
      rebuild("carry-fixture-v2");
      const run2 = await capture(join(root, "run-2", "capture"));

      const home = manifestEntry(run2, "/");
      expect(home.reused).toBe(true);
      expect(home.prior_review).toEqual({ route: "/", result: "fail", judgments: ["colors"] });
      expect(home.prior_findings).toEqual([
        { route: "/", judgment: "colors", producer: "dev-assemble-batch", evidence: ["x"], summary: "seeded" },
      ]);
      const other = manifestEntry(run2, "/other");
      expect(other.reused).toBe(false);
      const nf = manifestEntry(run2, "/404.html");
      expect(nf.reused).toBe(true);

      // A judging-input change (the checklist file) carries nothing.
      writeFileSync(design, "checklist v2\n");
      const run3 = await capture(join(root, "run-3", "capture"));
      for (const route of run3.routes) {
        expect(route.reused, `${route.url_path} carried across a judging-input change`).toBe(false);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 480_000);
});

describe("criterion 7: no route-verdicts store for site-capture", () => {
  test("the capture library opens no route-verdicts store and none is written", async () => {
    const lib = readFileSync(
      resolve(__dirname, "../../_shared/libraries/finished-site-review/site-capture.ts"),
      "utf8",
    );
    // The criterion locks the store, not the shared module: dependsOnHash is
    // still required from route-verdicts/index.cjs for the judging-inputs
    // hash. What is gone is the store open and the per-route keys.
    expect(lib).not.toContain("openRouteVerdicts");
    expect(lib).not.toContain("verdicts.");

    const root = mkdtempSync(join(tmpdir(), "no-store-"));
    try {
      const project = join(root, "project");
      mkdirSync(project, { recursive: true });
      // Minimal project+dist pair for a stub run.
      const dist = join(root, "dist");
      mkdirSync(dist, { recursive: true });
      writeFileSync(join(dist, "index.html"), "<html><body>x</body></html>\n");
      writeFileSync(join(dist, ".build-origin.json"), JSON.stringify({ build_id: "ns-1", routes: ["/"] }));
      writeFileSync(join(project, ".build-published.json"), JSON.stringify({ build_id: "ns-1" }));
      await captureFinishedSite({
        distRoot: dist,
        projectPath: project,
        outDir: join(root, "capture"),
        browser: null,
        dependsOn: [],
      });
      const storePath = join(project, "node_modules", ".cache", "route-verdicts", "v1", "site-capture.json");
      expect(existsSync(storePath)).toBe(false);
      expect(existsSync(join(project, "node_modules"))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
});
