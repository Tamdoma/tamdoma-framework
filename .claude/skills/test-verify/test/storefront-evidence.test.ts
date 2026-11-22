// storefront-capture criteria tests: the real capture CLI (no stub) over this
// leaf's fixture site in headless Chrome at 360x800, asserting the measured
// JSON fields the storefront judgments consume. Each real-Chrome test spawns
// run-site-capture.ts against the committed fixture dist; the stub test pins
// stub-mode field parity. Fixture routes are named per assertion block.

import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const cliPath = join(__dirname, "..", "scripts", "run-site-capture.ts");
// Widths plus the 360 light pass: full captures run at both widths.
const VISITS_PER_ROUTE = 3;
const fixtureRoot = join(__dirname, "..", "kit", "fixtures", "storefront-capture");
const FIXTURE_ROUTES = [
  "/product",
  "/product-low-buy",
  "/product-sticky",
  "/product-consent",
  "/product-overlay",
  "/cards",
  "/throwing",
];

const writeHandoff = (dir: string, inputs: Record<string, string>): string => {
  const handoffPath = join(dir, "handoff.json");
  writeFileSync(handoffPath, JSON.stringify({ inputs, outputs: {} }));
  return handoffPath;
};

const runCapture = (
  root: string,
  extraArgs: string[] = [],
  stub = false,
  envExtra: Record<string, string> = {},
): { status: number | null; stdout: string; stderr: string; outDir: string } => {
  mkdirSync(root, { recursive: true });
  const handoffPath = writeHandoff(root, {
    dist_root: join(fixtureRoot, "dist"),
    project_path: join(fixtureRoot, "project"),
  });
  const outDir = join(root, "out");
  const env = { ...process.env, ...envExtra };
  delete env.SITE_REVIEW_CAPTURE_STUB;
  if (stub) env.SITE_REVIEW_CAPTURE_STUB = "1";
  const result = spawnSync("bun", [cliPath, "--handoff", handoffPath, "--out", outDir, ...extraArgs], {
    encoding: "utf8",
    env,
  });
  return { ...result, outDir };
};

const measured = (outDir: string, slug: string, width = 360): Record<string, any> =>
  JSON.parse(readFileSync(join(outDir, `${slug}-${width}.json`), "utf8"));

const manifest = (outDir: string): { routes: { url_path: string; captures: { png_sha256: string; width: number }[] }[] } =>
  JSON.parse(readFileSync(join(outDir, "capture-manifest.json"), "utf8"));

const withRoot = (fn: (root: string) => void): void => {
  const root = mkdtempSync(join(tmpdir(), "storefront-evidence-"));
  try {
    fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// One shared root holds the two real capture outputs every real-capture case
// reads: one default run and one --no-card-measure run, produced lazily on
// first use so the paying case's own timeout covers its capture.
const sharedRoot = mkdtempSync(join(tmpdir(), "storefront-share-"));
afterAll(() => {
  rmSync(sharedRoot, { recursive: true, force: true });
});

let defaultRun: ReturnType<typeof runCapture> | undefined;
let noCardRun: ReturnType<typeof runCapture> | undefined;
const sharedDefault = () => (defaultRun ??= runCapture(join(sharedRoot, "default")));
const sharedNoCard = () => (noCardRun ??= runCapture(join(sharedRoot, "no-card"), ["--no-card-measure"]));

test("storefront stub capture emits the new evidence fields", () => {
  withRoot((root) => {
    const run = runCapture(root, [], true);
    expect(run.status).toBe(0);
    const m = measured(run.outDir, "product");
    for (const field of ["first_screen", "consent", "images", "image_flags", "cards", "timings"]) {
      expect(m, `stub measured JSON missing ${field}`).toHaveProperty(field);
    }
  });
});

test("first screen records price candidates, action bounds and fixed/sticky", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);

  const product = measured(run.outDir, "product");
  expect(product.first_screen.scroll_y).toBe(0);
  // Structured-data price matched to visible text, plus a plain currency run.
  const sd = product.first_screen.price_candidates.find(
    (c: any) => c.source === "structured-data",
  );
  expect(sd, "no structured-data price candidate").toBeTruthy();
  expect(sd.bounds.top).toBeGreaterThanOrEqual(0);
  expect(sd.bounds.top).toBeLessThan(800);
  expect(
    product.first_screen.price_candidates.some((c: any) => c.source === "currency-text"),
  ).toBe(true);
  const buy = product.first_screen.actions.find((a: any) => a.label === "Add to basket");
  expect(buy, "buy action not recorded").toBeTruthy();
  expect(buy.bounds.top).toBeLessThan(800);

  // Buy action below the 800 CSS px first screen is recorded where it sits.
  const low = measured(run.outDir, "product-low-buy");
  const lowBuy = low.first_screen.actions.find((a: any) => a.label === "Add to basket");
  expect(lowBuy, "low buy action not recorded").toBeTruthy();
  expect(lowBuy.bounds.top).toBeGreaterThanOrEqual(800);

  // Sticky buy bar visible at load is marked fixed/sticky with its bounds.
  const sticky = measured(run.outDir, "product-sticky");
  const bar = sticky.first_screen.actions.find((a: any) => a.label === "Buy now");
  expect(bar, "sticky buy action not recorded").toBeTruthy();
  expect(["fixed", "sticky"]).toContain(bar.positioning);
  expect(bar.bounds.top).toBeLessThan(800);
}, 240000);

test("consent overlay dismissal and unidentified overlay are recorded", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);

  const consent = measured(run.outDir, "product-consent").consent;
  expect(consent.overlay.found).toBe(true);
  expect(consent.overlay.identified).toBe(true);
  expect(consent.hidden_by_capture).toBe(false);
  expect(consent.measurements.first_visit).toBeTruthy();
  expect(consent.measurements.dismissed).toBeTruthy();
  expect(consent.clicked).toBe("[data-consent-accept]");
  // First visit covered the buy action; the dismissed state does not.
  const coveredBefore = consent.measurements.first_visit.covered_actions.map(
    (a: any) => a.label,
  );
  const coveredAfter = consent.measurements.dismissed.covered_actions.map(
    (a: any) => a.label,
  );
  expect(coveredBefore).toContain("Add to basket");
  expect(coveredAfter).not.toContain("Add to basket");

  const overlay = measured(run.outDir, "product-overlay").consent;
  expect(overlay.overlay.found).toBe(true);
  expect(overlay.overlay.identified).toBe(false);
  expect(Array.isArray(overlay.overlay.controls)).toBe(true);
  expect(overlay.overlay.controls.length).toBeGreaterThan(0);
  expect(overlay.clicked).toBeNull();
  expect(overlay.measurements.dismissed).toBeNull();
}, 240000);

test("image evidence records size, srcset choice, lazy state, bytes and remote flags", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);

  const product = measured(run.outDir, "product");
  expect(product.images.status).toBe("complete");
  const images = product.images.items;

  const oversized = images.find((i: any) => i.current_src.includes("hero-1600"));
  expect(oversized, "oversized image not recorded").toBeTruthy();
  expect(oversized.oversized_pointer).toBe(true);
  expect(oversized.pointer_dimensions.natural_width).toBe(1600);
  expect(oversized.pointer_dimensions.rendered_width).toBeLessThanOrEqual(360);
  expect(typeof oversized.bytes === "number" || oversized.bytes === "unavailable").toBe(true);
  expect(typeof oversized.dpr).toBe("number");

  const srcsetImg = images.find((i: any) => i.current_src.includes("gallery"));
  expect(srcsetImg, "srcset image not recorded").toBeTruthy();
  expect(srcsetImg.srcset).toContain("gallery-640");
  expect(srcsetImg.current_src).toMatch(/gallery-\d+w/);
  expect(srcsetImg.oversized_pointer).toBe(false);

  const lazy = images.find((i: any) => (i.src || "").includes("lazy-below"));
  expect(lazy, "lazy below-fold image not recorded").toBeTruthy();
  expect(lazy.state).toBe("unobserved");
  expect(lazy.loaded).toBe(false);

  expect(
    product.image_flags.some((f: any) => String(f.url).includes("images.example-cdn.test")),
  ).toBe(true);
  // The flagged remote URL is attribute evidence only: never fetched.
  expect(product.request_hosts).not.toContain("images.example-cdn.test");
  expect(product.request_hosts.every((h: string) => h.startsWith("127.0.0.1"))).toBe(true);
}, 240000);

test("card measurement records hit-test ownership with no clicks or navigation", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);

  const cards = measured(run.outDir, "cards").cards;
  expect(cards.status).toBe("complete");
  expect(cards.clicks_sent).toEqual([]);
  expect(cards.page_state_before.location_href).toBe(cards.page_state_after.location_href);
  expect(cards.page_state_before.body_text_hash).toBe(cards.page_state_after.body_text_hash);
  expect(cards.page_state_before.body_child_count).toBe(cards.page_state_after.body_child_count);

  // Each variant carries a unique card link; the structural signature is
  // asserted present, while the stable identity for lookup is the link.
  const byLink = (href: string) =>
    cards.items.find((c: any) => c.link === href);
  const smallCta = byLink("/products/alpha");
  expect(smallCta, "small-cta card not measured").toBeTruthy();
  expect(smallCta.photo_point.owning_anchor).toBeNull();
  expect(smallCta.title_point.owning_anchor).toBeNull();

  const stretched = byLink("/products/beta");
  expect(stretched, "stretched-title card not measured").toBeTruthy();
  expect(stretched.photo_point.owning_anchor).toBe("/products/beta");
  expect(stretched.title_point.owning_anchor).toBe("/products/beta");

  const wholeAnchor = byLink("/products/gamma");
  expect(wholeAnchor, "whole-anchor card not measured").toBeTruthy();
  expect(wholeAnchor.photo_point.owning_anchor).toBe("/products/gamma");
  expect(wholeAnchor.title_point.owning_anchor).toBe("/products/gamma");

  const siblingCart = byLink("/products/delta");
  expect(siblingCart, "sibling-cart card not measured").toBeTruthy();
  expect(siblingCart.photo_point.owning_anchor).toBe("/products/delta");
  expect(siblingCart.title_point.owning_anchor).toBe("/products/delta");
  expect(
    siblingCart.other_controls.some((c: any) => c.label === "Add to basket"),
  ).toBe(true);

  const belowFold = byLink("/products/epsilon");
  expect(belowFold, "below-fold card not measured").toBeTruthy();
  expect(belowFold.scrolled_into_view).toBe(true);

  for (const card of cards.items) {
    expect(typeof card.signature).toBe("string");
    expect(card.signature.length).toBeGreaterThan(0);
  }

  for (const card of cards.items) {
    expect(Array.isArray(card.states_not_exercised)).toBe(true);
    expect(card.states_not_exercised.length).toBeGreaterThan(0);
  }
}, 240000);

test("scroll-0 evidence is identical with and without card measurement", () => {
  const runA = sharedDefault();
  const runB = sharedNoCard();
  expect(runA.status, runA.stderr).toBe(0);
  expect(runB.status, runB.stderr).toBe(0);

  const mA = manifest(runA.outDir);
  const mB = manifest(runB.outDir);
  const pngHash = (m: any, route: string, width: number) =>
    m.routes
      .find((r: any) => r.url_path === route)
      .captures.find((c: any) => c.width === width).png_sha256;
  for (const route of FIXTURE_ROUTES) {
    expect(pngHash(mB, route, 360), `screenshot differed for ${route}`).toBe(
      pngHash(mA, route, 360),
    );
  }

  for (const slug of ["cards", "product", "product-consent"]) {
    const a = measured(runA.outDir, slug);
    const b = measured(runB.outDir, slug);
    expect(b.first_screen).toEqual(a.first_screen);
    expect(b.images).toEqual(a.images);
    expect(b.consent).toEqual(a.consent);
    expect(b.image_flags).toEqual(a.image_flags);
  }
  expect(measured(runB.outDir, "cards").cards.status).toBe("skipped");
}, 480000);

test("a throwing measurement records incomplete with its error", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);

  const m = measured(run.outDir, "throwing");
  expect(m.images.status).toBe("incomplete");
  expect(typeof m.images.error).toBe("string");
  expect(m.images.error.length).toBeGreaterThan(0);
  // One failed measurement does not contaminate sibling measurements.
  expect(m.first_screen.status).toBe("complete");
  expect(m.cards.status).toBe("complete");
}, 240000);

// single-visit: the extras evals fold into the scroll-0 visit, so one real
// capture opens exactly one tab per route x width and navigates each route
// URL once. session-transport criterion 1 adds the process surface: the same
// capture's PATH shim logs every blepsis process spawn and every session
// request, so accepted ops are proven to travel through `blepsis serve`
// while only the launch pin and bare stop stay one-shot (production-gain 3a).
test("one page visit per route and width, extras folded into scroll-0 evidence", () => {
  withRoot((root) => {
    const realBlepsis = spawnSync("which", ["blepsis"], { encoding: "utf8" }).stdout.trim();
    expect(realBlepsis.length, "blepsis not on PATH").toBeGreaterThan(0);
    const shimDir = join(root, "shim");
    const opLog = join(root, "ops.log");
    const procLog = join(root, "procs.log");
    mkdirSync(shimDir, { recursive: true });
    const shimPath = join(shimDir, "blepsis");
    // Dual-channel shim: procs.log records every spawn (process surface),
    // ops.log records every op argv — argv for one-shots, request args for
    // serve requests — while stdin streams through to real blepsis serve.
    writeFileSync(
      shimPath,
      [
        "#!/usr/bin/env bun",
        "import { appendFileSync } from 'node:fs';",
        "const OPLOG = " + JSON.stringify(opLog) + ";",
        "const PROCLOG = " + JSON.stringify(procLog) + ";",
        "const REAL = " + JSON.stringify(realBlepsis) + ";",
        "const args = process.argv.slice(2);",
        "appendFileSync(PROCLOG, args.join(' ') + '\\n');",
        "if (args[0] !== 'serve') {",
        "  appendFileSync(OPLOG, args.join(' ') + '\\n');",
        "  const r = Bun.spawnSync([REAL, ...args], { stdin: 'inherit', stdout: 'inherit', stderr: 'inherit' });",
        "  process.exit(r.exitCode ?? 1);",
        "}",
        "const proc = Bun.spawn([REAL, ...args], { stdin: 'pipe', stdout: 'inherit', stderr: 'inherit' });",
        "let buf = '';",
        "process.stdin.setEncoding('utf8');",
        "process.stdin.on('data', (chunk) => {",
        "  proc.stdin.write(chunk);",
        "  buf += chunk;",
        "  let i;",
        "  while ((i = buf.indexOf('\\n')) !== -1) {",
        "    const line = buf.slice(0, i);",
        "    buf = buf.slice(i + 1);",
        "    try { appendFileSync(OPLOG, JSON.parse(line).args.join(' ') + '\\n'); } catch {}",
        "  }",
        "});",
        "process.stdin.on('end', () => proc.stdin.end());",
        "await proc.exited;",
        "process.exit(proc.exitCode ?? 0);",
      ].join("\n") + "\n",
      { mode: 0o755 },
    );
    const run = runCapture(root, [], false, {
      PATH: shimDir + ":" + String(process.env.PATH),
    });
    expect(run.status, run.stderr).toBe(0);

    const ops = readFileSync(opLog, "utf8").trim().split("\n");
    const openTabs = ops.filter((line) => line.startsWith("open_tab "));
    // SITE_REVIEW_WIDTHS is [360, 1440] plus the light 360 pass: one tab and
    // one navigation per route per width plus the light visit; the
    // script-off check uses reload, not navigate.
    expect(openTabs.length).toBe(FIXTURE_ROUTES.length * VISITS_PER_ROUTE);

    const navigatedRoutes = ops
      .filter((line) => line.startsWith("navigate "))
      .map((line) => {
        const url = line.trim().split(/\s+/).pop() || "";
        return new URL(url).pathname;
      });
    for (const route of FIXTURE_ROUTES) {
      const count = navigatedRoutes.filter((pathname) => pathname === route).length;
      expect(count, `${route} navigated ${count} times`).toBe(VISITS_PER_ROUTE);
    }

    // Criterion 1's process surface: every accepted op traveled through one
    // `blepsis serve` child; the only other blepsis spawns are the launch pin
    // (--port <n> list_tabs) and the bare `stop`.
    const procs = readFileSync(procLog, "utf8").trim().split("\n");
    expect(procs.filter((line) => line === "serve").length).toBe(1);
    expect(procs.filter((line) => !/^(--port \d+ list_tabs|stop|serve)$/.test(line))).toEqual([]);

    const product = measured(run.outDir, "product");
    expect(Array.isArray(product.action_inventory)).toBe(true);
    expect(product.action_inventory.length).toBeGreaterThan(0);
    expect(Array.isArray(product.section_surfaces)).toBe(true);
  });
}, 300000);

test("per-route timings record core and evidence milliseconds", () => {
  const run = sharedDefault();
  expect(run.status, run.stderr).toBe(0);
  for (const slug of ["product", "cards"]) {
    const m = measured(run.outDir, slug);
    expect(typeof m.timings.core_ms).toBe("number");
    expect(typeof m.timings.evidence_ms).toBe("number");
    expect(m.timings.core_ms).toBeGreaterThanOrEqual(0);
    expect(m.timings.evidence_ms).toBeGreaterThanOrEqual(0);
  }
}, 240000);
