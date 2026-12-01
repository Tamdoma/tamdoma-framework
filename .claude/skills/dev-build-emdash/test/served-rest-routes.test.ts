import { afterAll, beforeAll, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./helpers/index";
import { startLocalEmDash, type LocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { DEV_BOOT_DEADLINE_MS } from "./helpers/dev-boot";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const VERIFY_QUERIES = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "verify-emdash-queries.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U9 Routes Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u9-routes.invalid";

let scratchRoot = "";
let projectDir = "";
let server: LocalEmDash | null = null;
let origin = "";

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

function requireOk(result: RunResult, label: string): void {
  expect(result.out, label + " output").not.toContain("FAILED");
  expect(result.exitCode, label + " exit").toBe(0);
}

beforeAll(async () => {
  projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  scratchRoot = path.dirname(projectDir);
  const mapsDir = path.join(projectDir, "inputs", "composition-maps");
  requireOk(run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]), "write-profile");
  requireOk(run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]), "build-seed");
  requireOk(run(FILL_LOCAL, ["--project", projectDir]), "fill-local");
  const port = await freePort();
  server = await startLocalEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  origin = server.origin;
}, 480000);

// Stops the dev server and removes a full site install, about 61,000 files,
// which a loaded disk does not finish within the 5 s default.
afterAll(async () => {
  try {
    if (server !== null) await server.stop();
  } finally {
    if (scratchRoot !== "") await rm(scratchRoot, { recursive: true, force: true });
  }
}, 300000);

async function get(route: string): Promise<{ status: number; body: string }> {
  const res = await fetch(origin + route);
  return { status: res.status, body: await res.text() };
}

// convert-route-families emdash-routes criterion 7: a site built with root
// rest route files converts through the documented steps and every mapped
// route answers from its own EmDash entry beside kept static files.

test("the generated project passes the kit query gate", async () => {
  const check = run(VERIFY_QUERIES, [projectDir]);
  expect(check.out).not.toContain("FETCH_IN_LOOP");
  expect(check.exitCode).toBe(0);
});

test("fill-local page-entry-map names every converted route with its bucket collection", async () => {
  const map = JSON.parse(readFileSync(path.join(projectDir, "page-entry-map.json"), "utf8")) as Array<{
    route: string;
    collection: string;
    entry_id: string;
  }>;
  const byRoute = new Map(map.map((row) => [row.route, row.collection]));
  expect(byRoute.get("/bed-bugs")).toBe("service");
  expect(byRoute.get("/ants")).toBe("service");
  expect(byRoute.get("/bed-bugs/amherst-ny")).toBe("service_location_bed_bugs");
  expect(byRoute.get("/services/termites/amherst-ny")).toBe("service_location_services_termites");
  expect(byRoute.get("/3d-printing/amherst-ny")).toBe("service_location_3d_printing");
  expect(byRoute.get("/about/team")).toBe("pages_about");
  expect(byRoute.get("/about")).toBe("pages");
  expect(byRoute.get("/")).toBe("pages");
  expect(byRoute.has("/products/skillet")).toBe(false);
});

test("every mapped route answers 200 with its own entry content", async () => {
  const expectations: Array<[string, string]> = [
    ["/bed-bugs", "Bed Bugs"],
    ["/ants", "Ants"],
    ["/bed-bugs/amherst-ny", "Bed Bugs Amherst"],
    ["/services/termites/amherst-ny", "Termites Amherst"],
    ["/3d-printing/amherst-ny", "3D Printing Amherst"],
  ];
  for (const [route, marker] of expectations) {
    const res = await get(route);
    expect(res.status, route).toBe(200);
    expect(res.body, route).toContain(marker);
    expect(res.body, route).toContain("Fixture Site");
  }
}, 120000);

test("static pages and the offer route answer as before", async () => {
  const home = await get("/");
  expect(home.status).toBe(200);
  const about = await get("/about");
  expect(about.status).toBe(200);
  const contact = await get("/contact");
  expect(contact.status).toBe(200);
  const team = await get("/about/team");
  expect(team.status).toBe(200);
  const offer = await get("/spring-sale");
  expect(offer.status).toBe(200);
  expect(offer.body).toContain("Spring Sale");
});

test("a dedicated custom page keeps its original body after conversion", async () => {
  const team = await get("/about/team");
  expect(team.status).toBe(200);
  expect(team.body).toContain("Dedicated deep custom page.");
  expect(readFileSync(path.join(projectDir, "src/pages/about/team.astro"), "utf8"))
    .toContain("Dedicated deep custom page.");
}, 120000);

test("the storefront rest file serves /products/skillet from its kept static route", async () => {
  const res = await get("/products/skillet");
  expect(res.status).toBe(200);
  expect(res.body).toContain("STATIC-PRODUCT-ROUTE products/skillet");
});

test("an unknown path answers 404", async () => {
  const res = await get("/no-such-page");
  expect(res.status).toBe(404);
});

test("sitemap.xml lists the served indexable entry routes plus the retained static routes", async () => {
  const res = await get("/sitemap.xml");
  expect(res.status).toBe(200);
  const locs = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] as string).pathname);
  for (const route of ["/", "/about", "/about/team", "/bed-bugs", "/ants", "/bed-bugs/amherst-ny", "/services/termites/amherst-ny", "/3d-printing/amherst-ny", "/products/skillet", "/spring-sale"]) {
    expect(locs, route).toContain(route);
  }
  // Adapted static pages are neither entries nor static-routes rows (today's semantics).
  expect(locs).not.toContain("/contact");
});

test("a collection dropped from the record leaves the sitemap while the rest stay", async () => {
  const recordPath = path.join(projectDir, "src", "emdash", "route-collections.json");
  const original = readFileSync(recordPath, "utf8");
  const record = JSON.parse(original) as { parents: Record<string, unknown[]> };
  delete record.parents["bed-bugs"];
  writeFileSync(recordPath, JSON.stringify(record, null, 2) + "\n");
  let locs: string[] = [];
  try {
    // astro dev reloads the JSON import asynchronously; poll until the
    // dropped collection leaves the sitemap.
    for (let attempt = 0; attempt < 10; attempt++) {
      const res = await get("/sitemap.xml");
      locs = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] as string).pathname);
      if (!locs.includes("/bed-bugs/amherst-ny")) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  } finally {
    writeFileSync(recordPath, original);
  }
  expect(locs).not.toContain("/bed-bugs/amherst-ny");
  expect(locs).toContain("/services/termites/amherst-ny");
  expect(locs).toContain("/bed-bugs");
}, 120000);
