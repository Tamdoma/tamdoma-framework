import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const fixtureRoot: string = join(__dirname, "..", "kit", "fixtures", "storefront-capture");
const cliPath: string = join(__dirname, "..", "scripts", "run-site-capture.ts");

interface ControlPoint {
  label: string;
  point: { x: number; y: number };
  hit: string;
  owning_anchor: string | null;
  obstruction: { tag: string; position: string } | null;
}

interface MeasuredRoute {
  cards: { items: { link: string; other_controls: ControlPoint[] }[] };
}

const fixtureHtml = (slug: string): string =>
  readFileSync(join(fixtureRoot, "dist", `${slug}.html`), "utf8");

const captureRoute = (slug: string, html: string): MeasuredRoute => {
  const root: string = mkdtempSync(join(tmpdir(), "storefront-repair-"));
  try {
    const distRoot: string = join(root, "dist");
    const outDir: string = join(root, "out");
    const handoff: string = join(root, "handoff.json");
    cpSync(join(fixtureRoot, "dist"), distRoot, { recursive: true });
    writeFileSync(join(distRoot, `${slug}.html`), html);
    writeFileSync(join(distRoot, ".build-origin.json"), JSON.stringify({
      build_id: "storefront-capture-fixture-v1", routes: [`/${slug}`],
    }));
    writeFileSync(handoff, JSON.stringify({ inputs: {
      dist_root: distRoot, project_path: join(fixtureRoot, "project"),
    }, outputs: {} }));
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.SITE_REVIEW_CAPTURE_STUB;
    const run: ReturnType<typeof spawnSync> = spawnSync("bun", [
      cliPath, "--handoff", handoff, "--out", outDir,
    ], { encoding: "utf8", env });
    expect(run.status, String(run.stderr)).toBe(0);
    return JSON.parse(readFileSync(join(outDir, `${slug}-360.json`), "utf8")) as MeasuredRoute;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

test("secondary card controls record their actual point and hit", () => {
  const measured: MeasuredRoute = captureRoute("cards", fixtureHtml("cards"));
  const controls: ControlPoint[] = measured.cards.items
    .find((card) => card.link === "/products/delta")!.other_controls;
  const button: ControlPoint = controls.find((control) => control.label === "Add to basket")!;
  expect(button.point).toEqual({ x: expect.any(Number), y: expect.any(Number) });
  expect(button.hit).toBe("button");
  expect(button.owning_anchor).toBeNull();
  expect(button.obstruction).toBeNull();
}, 60000);
