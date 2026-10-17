// Criterion-8 with/without proof for storefront-capture.
// Usage: bun sc-c8-compare.mjs on|off
//   on  — real captureFinishedSite per route (single-route dist copies).
//   off — the same per-route work minus the evidence probes: capturePage
//         with no evidence arg plus the second-tab extras evals.
// The EXPR/JS_* constants are extracted verbatim from site-capture.ts as
// raw `const NAME = `...`;` statements and evaluated by the JS engine, so
// ${...} interpolation and escapes resolve exactly as the module does.
import {
  launchIsolatedBrowser,
  closeBrowser,
  capturePage,
  openPage,
  closePage,
  setViewport,
  evalOnPage,
} from "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/_shared/libraries/page-measure.mjs";
import { serveStatic } from "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/_shared/libraries/static-http.mjs";
import { captureFinishedSite } from "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/_shared/libraries/finished-site-review/site-capture.ts";
import { mkdtempSync, writeFileSync, readFileSync, cpSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const mode = process.argv[2];
if (mode !== "on" && mode !== "off") {
  console.error("usage: bun sc-c8-compare.mjs on|off");
  process.exit(2);
}

const src = readFileSync(
  "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/_shared/libraries/finished-site-review/site-capture.ts",
  "utf8",
);
// Extract every top-level `const EXPR_*`/`const JS_*` template literal in
// file order and cook it with the engine (handles ${...} and escapes).
const statements = [];
const re = /const (EXPR_[A-Z_]+|JS_[A-Z_]+) = `/g;
let m;
while ((m = re.exec(src)) !== null) {
  let i = m.index + m[0].length;
  let end = -1;
  for (let j = i; j < src.length; j++) {
    if (src[j] === "`" && src[j - 1] !== "\\" && src[j + 1] === ";") { end = j; break; }
  }
  if (end < 0) throw new Error("unterminated " + m[1]);
  statements.push(src.slice(m.index, end + 2));
}
const cooked = new Function(
  statements.join("\n") +
    "; return { EXPR_ACTION_INVENTORY, EXPR_SECTION_SURFACES };",
)();

const dist =
  "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/test-verify/kit/fixtures/storefront-capture/dist";
const proj =
  "/home/ivan/.akrogon/worktrees/framework/storefront-capture/.claude/skills/test-verify/kit/fixtures/storefront-capture/project";
const origin = JSON.parse(readFileSync(join(dist, ".build-origin.json"), "utf8"));
const routes = origin.routes;

const perRoute = {};
const evidenceChecks = [];

if (mode === "on") {
  // Real implementation, one route per run so wall time is attributable.
  const base = mkdtempSync(join(tmpdir(), "sc-c8on-"));
  for (const urlPath of routes) {
    const dir = join(base, urlPath.replace(/\//g, "_"));
    cpSync(dist, join(dir, "dist"), { recursive: true });
    cpSync(proj, join(dir, "project"), { recursive: true });
    writeFileSync(
      join(dir, "dist", ".build-origin.json"),
      JSON.stringify({ build_id: origin.build_id, routes: [urlPath] }, null, 2),
    );
    const out = join(dir, "out");
    mkdirSync(out);
    const t0 = Date.now();
    const browser = await launchIsolatedBrowser();
    try {
      await captureFinishedSite({
        distRoot: join(dir, "dist"),
        projectPath: join(dir, "project"),
        outDir: out,
        browser,
      });
    } finally {
      await closeBrowser(browser);
    }
    perRoute[urlPath] = Date.now() - t0;
    // Verify the evidence that was paid for before accepting the duration.
    for (const f of readdirSyncOr(out, urlPath)) {
      const j = JSON.parse(readFileSync(join(out, f), "utf8"));
      if (j.width !== 360) continue;
      evidenceChecks.push([
        urlPath,
        ["first_screen", j.first_screen && j.first_screen.status],
        ["consent", j.consent && j.consent.status],
        ["overlay.found", j.consent && j.consent.overlay && j.consent.overlay.found],
        ["overlay.identified", (j.consent && j.consent.overlay && j.consent.overlay.identified) ?? false],
        ["consent.clicked", j.consent && j.consent.clicked],
        ["consent.dismissed", j.consent && j.consent.measurements && j.consent.measurements.dismissed && j.consent.measurements.dismissed.status],
        ["images", j.images && j.images.status],
        ["cards", j.cards && j.cards.status],
      ]);
    }
  }
} else {
  // Same per-route work with the evidence probes absent.
  const out = mkdtempSync(join(tmpdir(), "sc-c8off-"));
  const browser = await launchIsolatedBrowser();
  try {
    for (const urlPath of routes) {
      const slug =
        urlPath === "/"
          ? "home"
          : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");
      const server = await serveStatic(dist, null);
      const url = server.origin + urlPath;
      const t0 = Date.now();
      try {
        for (const width of [360, 1440]) {
          const measured = await capturePage(
            browser,
            url,
            width,
            join(out, `${slug}-${width}.png`),
          );
          const target = await openPage(browser, url);
          await setViewport(browser, target, width);
          const action_inventory = await evalOnPage(browser, target, cooked.EXPR_ACTION_INVENTORY);
          const section_surfaces = await evalOnPage(browser, target, cooked.EXPR_SECTION_SURFACES);
          await closePage(browser, target);
          writeFileSync(
            join(out, `${slug}-${width}.json`),
            JSON.stringify({ ...measured, url_path: urlPath, width, action_inventory, section_surfaces }, null, 2),
          );
        }
      } finally {
        await server.close();
      }
      perRoute[urlPath] = Date.now() - t0;
    }
  } finally {
    await closeBrowser(browser);
  }
}

function readdirSyncOr(out, urlPath) {
  const slug =
    urlPath === "/"
      ? "home"
      : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");
  return [slug + "-360.json"];
}

// Status gate: every non-throwing route must have complete evidence with a
// real dismissal where an overlay exists; /throwing's images group is
// intentionally incomplete.
let bad = 0;
for (const [route, ...fields] of evidenceChecks) {
  for (const [name, val] of fields) {
    let expect = "complete";
    // /product-consent: identified banner, dismissed by the accept click.
    // /product-overlay: unmarked overlay, identified=false, never clicked.
    // /throwing: images group intentionally incomplete.
    if (name === "overlay.found") expect = route === "/product-consent" || route === "/product-overlay";
    if (name === "overlay.identified") expect = route === "/product-consent";
    if (name === "consent.clicked") expect = route === "/product-consent" ? "[data-consent-accept]" : null;
    if (name === "consent.dismissed") expect = route === "/product-consent" ? "complete" : null;
    if (name === "images" && route === "/throwing") expect = "incomplete";
    const ok = val === expect;
    if (!ok) bad++;
    console.log(`${ok ? "OK " : "BAD"} ${route} ${name} = ${JSON.stringify(val)} (want ${JSON.stringify(expect)})`);
  }
}
console.log("perRoute", JSON.stringify(perRoute, null, 1));
if (bad > 0) {
  console.error("evidence gate failed:", bad);
  process.exit(1);
}
