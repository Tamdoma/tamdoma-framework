import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPTS: string = join(import.meta.dir, "..", "scripts");
const FIXTURE: string = join(SCRIPTS, "fixtures", "nav-closure", "base-relative");

const navClosure = (fixture: string): SpawnSyncReturns<string> => spawnSync("node", [
  join(SCRIPTS, "verify-nav-closure.js"),
  join(fixture, "project"),
  "--composition-maps-path", join(fixture, "composition-maps"),
  "--navigation-closure-intent-path", ".navigation-closure-intent.json",
  "--dist-root", join(fixture, "project", "dist"),
], { encoding: "utf8" });

test("nav-closure resolves relative links from the served URL and rejects pathname variants", () => {
  const fixture: string = mkdtempSync(join(tmpdir(), "nav-closure-resolution-"));
  try {
    cpSync(FIXTURE, fixture, { recursive: true });
    const dist: string = join(fixture, "project", "dist");
    const home: string = join(dist, "index.html");
    const grid: string = join(dist, "grid", "index.html");
    const product: string = join(dist, "grid", "products", "widget-a", "index.html");
    writeFileSync(home, readFileSync(home, "utf8").replace('href="grid/"', 'href="/docs/grid"'));
    const gridHtml: string = readFileSync(grid, "utf8");
    writeFileSync(grid, gridHtml.replace('href="products/widget-a/"', 'href="grid/products/widget-a"'));
    writeFileSync(product, readFileSync(product, "utf8").replace('href="/docs/"', 'href="/docs"'));

    const hrefGate: SpawnSyncReturns<string> = spawnSync("node", [
      join(SCRIPTS, "verify-href-gate.js"),
      join(fixture, "project"),
      "--dist-root", dist,
    ], { encoding: "utf8" });
    expect(hrefGate.status, hrefGate.stderr).toBe(0);
    const linked: SpawnSyncReturns<string> = navClosure(fixture);
    expect(linked.status, linked.stderr).toBe(0);

    const variants: readonly string[] = [
      "grid/products/widget-a/",
      "grid/products/Widget-A",
      "grid/products/widget-a.html",
    ];
    for (const href of variants) {
      writeFileSync(grid, gridHtml.replace('href="products/widget-a/"', `href="${href}"`));
      const orphaned: SpawnSyncReturns<string> = navClosure(fixture);
      expect(orphaned.status, orphaned.stderr).toBe(1);
      expect(orphaned.stderr).toContain("NAV_CLOSURE_ORPHAN_PAGE:/grid/products/widget-a");
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
