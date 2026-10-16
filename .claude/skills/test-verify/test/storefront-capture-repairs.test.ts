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
  image_flags: { url: string }[];
  first_screen: { price_candidates: { text: string; source: string }[] };
  consent: {
    status: string;
    error: string;
    clicked: string;
    measurements: { first_visit: { status: string }; dismissed: null };
  };
  images: { status: string };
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

test("bounded remote renditions and width-srcset fallbacks are not flagged", () => {
  const html: string = fixtureHtml("product").replace("</main>", `
    <img src="https://fallback.example-cdn.test/original.png"
      srcset="/assets/gallery-320w.png 320w, /assets/gallery-640w.png 640w"
      sizes="100vw" alt="Width candidates">
    <picture>
      <source media="(min-width:2000px)"
        srcset="https://cdn.shopify.com/shop/files/product.jpg?v=1&amp;width=800">
      <img src="/assets/card.png" alt="Bounded Shopify rendition">
    </picture>
  </main>`);
  const measured: MeasuredRoute = captureRoute("product", html);
  expect(measured.image_flags.map((flag) => flag.url)).toEqual([
    "https://images.example-cdn.test/acme-wrench.png",
  ]);
}, 60000);

test("a single sale-price text node records both price candidates", () => {
  const html: string = fixtureHtml("product")
    .replace('<p class="price">£49.00</p>', '<p class="price">Was £59.00, now £49.00</p>')
    .replace('<p class="was"><s>Was £59.00</s></p>', '');
  const measured: MeasuredRoute = captureRoute("product", html);
  expect(measured.first_screen.price_candidates.map((candidate) => ({
    text: candidate.text, source: candidate.source,
  }))).toEqual([
    { text: "£59.00", source: "currency-text" },
    { text: "£49.00", source: "structured-data" },
  ]);
}, 60000);

test("a consent control detached before clicking records incomplete evidence", () => {
  const html: string = fixtureHtml("product-consent").replace("</body>", `
    <script>
      const banner = document.getElementById("consent-banner");
      const query = banner.querySelector.bind(banner);
      banner.querySelector = function(selector) {
        const control = query(selector);
        if (selector === "[data-consent-accept]" && control) {
          queueMicrotask(() => control.remove());
        }
        return control;
      };
    </script>
  </body>`);
  const measured: MeasuredRoute = captureRoute("product-consent", html);
  expect(measured.consent.status).toBe("incomplete");
  expect(measured.consent.error).toContain("blepsis click failed");
  expect(measured.consent.clicked).toBe("[data-consent-accept]");
  expect(measured.consent.measurements.first_visit.status).toBe("complete");
  expect(measured.consent.measurements.dismissed).toBeNull();
  expect(measured.images.status).toBe("complete");
}, 240000);
