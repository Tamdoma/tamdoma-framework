import { expect, test } from "bun:test";
import { cp, rm } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { addServiceLocationRoute, copyFixture } from "./helpers/index";
import { scanRouteFamilies } from "../scripts/lib/route-families";
import { computeWrittenPaths } from "../scripts/export";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U8 Buckets Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u8-buckets.invalid";

async function removeFixtureCopy(projectDir: string): Promise<void> {
  await rm(path.dirname(projectDir), { recursive: true, force: true });
}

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

function profileArgs(projectDir: string, offerSlug: string | null): string[] {
  return [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    ...(offerSlug === null ? [] : ["--offer-slug", offerSlug]),
  ];
}

function seedArgs(projectDir: string, offerSlug: string | null): string[] {
  return [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    ...(offerSlug === null ? [] : ["--offer-slug", offerSlug]),
  ];
}

interface RouteCollectionsRecord {
  parents: Record<string, Array<{ collection: string; pattern: string }>>;
}

interface Bucket {
  collection: string;
  pattern: string;
  parent: string;
}

function readRecord(projectDir: string): RouteCollectionsRecord {
  return JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "route-collections.json"), "utf8")) as RouteCollectionsRecord;
}

// convert-route-families emdash-routes: on a rule-built site the scan
// classifies families from composition pages[] membership plus .page-map.json
// bindings and groups members into literal-parent bucket collections.

test("route-buckets classifies root rest families and groups literal-parent buckets", async () => {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  try {
    const scan = scanRouteFamilies(projectDir, path.join(projectDir, "inputs", "composition-maps"), "spring-sale");
    expect(scan.findings).toEqual([]);
    const byRoute = new Map(scan.families.map((f) => [f.route, f]));
    expect(byRoute.get("src/pages/[...service].astro")?.kind).toBe("collection");
    expect(byRoute.get("src/pages/[...service_location].astro")?.kind).toBe("collection");
    expect(byRoute.get("src/pages/[...product].astro")?.kind).toBe("storefront");

    const buckets = (scan as { buckets?: Bucket[] }).buckets ?? [];
    const byParent = new Map<string, Array<{ collection: string; pattern: string }>>();
    for (const bucket of buckets) {
      const list = byParent.get(bucket.parent) ?? [];
      list.push({ collection: bucket.collection, pattern: bucket.pattern });
      byParent.set(bucket.parent, list);
    }
    expect(byParent.get("")!.map((b) => b.collection)).toEqual(["pages", "service"]);
    expect(byParent.get("")!.every((b) => b.pattern === "/{slug}")).toBe(true);
    expect(byParent.get("bed-bugs")).toEqual([{ collection: "service_location_bed_bugs", pattern: "/bed-bugs/{slug}" }]);
    expect(byParent.get("services/termites")).toEqual([{ collection: "service_location_services_termites", pattern: "/services/termites/{slug}" }]);
    expect(byParent.get("3d-printing")).toEqual([{ collection: "service_location_3d_printing", pattern: "/3d-printing/{slug}" }]);
    expect(byParent.get("about")).toEqual([{ collection: "pages_about", pattern: "/about/{slug}" }]);
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 60000);

test("route-buckets conversion writes the handler, removes rest files, keeps the prerendered storefront file and writes the record", async () => {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  try {
    const profile = run(WRITE_PROFILE, profileArgs(projectDir, "spring-sale"));
    expect(profile.out).not.toContain("CONVERT_UNFIT");
    expect(profile.exitCode).toBe(0);

    const handler = path.join(projectDir, "src", "pages", "[...route].astro");
    expect(existsSync(handler)).toBe(true);
    const handlerSource = readFileSync(handler, "utf8");
    expect(handlerSource).toContain("getEmDashEntry");
    expect(handlerSource).toContain("route-collections.json");
    expect(handlerSource).not.toContain("resolveEmDashPath");

    for (const removed of ["[...service].astro", "[...service_location].astro"]) {
      expect(existsSync(path.join(projectDir, "src", "pages", removed))).toBe(false);
    }
    const storefront = path.join(projectDir, "src", "pages", "[...product].astro");
    expect(existsSync(storefront)).toBe(true);
    expect(readFileSync(storefront, "utf8")).toContain("export const prerender = true");

    const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
    for (const rule of ["'/[slug]'", "'/about/[slug]'", "'/bed-bugs/[slug]'", "'/3d-printing/[slug]'", "'/services/termites/[slug]'", "'/spring-sale'"]) {
      expect(config).toContain(rule);
    }
    expect(config).not.toContain("[COLLECTION]");

    const seed = run(BUILD_SEED, seedArgs(projectDir, "spring-sale"));
    expect(seed.out).not.toContain("FAILED");
    expect(seed.exitCode).toBe(0);

    const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8")) as {
      collections: Array<{ slug: string; urlPattern?: string }>;
    };
    const patterns = new Map(setup.collections.map((c) => [c.slug, c.urlPattern]));
    expect(patterns.get("pages")).toBe("/{slug}");
    expect(patterns.get("service")).toBe("/{slug}");
    expect(patterns.get("service_location_bed_bugs")).toBe("/bed-bugs/{slug}");
    expect(patterns.get("service_location_services_termites")).toBe("/services/termites/{slug}");
    expect(patterns.get("service_location_3d_printing")).toBe("/3d-printing/{slug}");
    expect(patterns.get("pages_about")).toBe("/about/{slug}");
    // The seed keeps the offer's literal urlPattern (the existing
    // build-seed contract); the record's /{slug} row is the candidate.
    expect(patterns.get("spring_sale")).toBe("/spring-sale");

    const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8")) as {
      content: Record<string, Array<{ slug?: string }>>;
    };
    expect((fill.content["service"] ?? []).map((e) => e.slug).sort()).toEqual(["ants", "bed-bugs"]);
    expect((fill.content["service_location_bed_bugs"] ?? []).map((e) => e.slug)).toEqual(["amherst-ny"]);
    expect((fill.content["service_location_services_termites"] ?? []).map((e) => e.slug)).toEqual(["amherst-ny"]);
    expect((fill.content["pages_about"] ?? []).map((e) => e.slug)).toEqual(["team"]);
    expect((fill.content["pages"] ?? []).map((e) => e.slug).sort()).toEqual(["about", "home"]);

    const staticRoutes = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "static-routes.json"), "utf8")) as { routes: string[] };
    expect(staticRoutes.routes).toEqual(["/products/skillet"]);

    const record = readRecord(projectDir);
    expect(record.parents[""]!.map((c) => c.collection)).toEqual(["pages", "service", "spring_sale"]);
    expect(record.parents["bed-bugs"]).toEqual([{ collection: "service_location_bed_bugs", pattern: "/bed-bugs/{slug}" }]);
    expect(record.parents["services/termites"]).toEqual([{ collection: "service_location_services_termites", pattern: "/services/termites/{slug}" }]);
    expect(record.parents["3d-printing"]).toEqual([{ collection: "service_location_3d_printing", pattern: "/3d-printing/{slug}" }]);
    expect(record.parents["about"]).toEqual([{ collection: "pages_about", pattern: "/about/{slug}" }]);
    expect(record.parents["products"]).toBeUndefined();
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 300000);

test("route-buckets standalone build-seed computes patterns and slugs from the page map alone", async () => {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  // No-offer input correction (production-compare F6): the offer composition
  // is handoff input, so a run without the offer slug drops it like a real
  // no-offer conversion.
  await rm(path.join(projectDir, "inputs", "composition-maps", "custom", "spring-sale.json"));
  try {
    const seed = run(BUILD_SEED, seedArgs(projectDir, null));
    expect(seed.out).not.toContain("FAILED");
    expect(seed.exitCode).toBe(0);
    const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8")) as {
      collections: Array<{ slug: string; urlPattern?: string }>;
    };
    const patterns = new Map(setup.collections.map((c) => [c.slug, c.urlPattern]));
    expect(patterns.get("service_location_services_termites")).toBe("/services/termites/{slug}");
    expect(patterns.get("service")).toBe("/{slug}");
    expect(readRecord(projectDir).parents["bed-bugs"]).toEqual([{ collection: "service_location_bed_bugs", pattern: "/bed-bugs/{slug}" }]);
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 180000);

test("route-buckets a-b versus a/b bucket names clash in seed validation", async () => {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  await rm(path.join(projectDir, "inputs", "composition-maps", "custom", "spring-sale.json"));
  try {
    const mapsDir = path.join(projectDir, "inputs", "composition-maps");
    const templatePath = path.join(mapsDir, "templates", "service-location.json");
    const template = JSON.parse(readFileSync(templatePath, "utf8")) as { pages: string[] };
    template.pages.push("ab-m1", "a-b-m2");
    await Bun.write(templatePath, JSON.stringify(template, null, 2) + "\n");
    const mapPath = path.join(projectDir, ".page-map.json");
    const pageMap = JSON.parse(readFileSync(mapPath, "utf8")) as Array<Record<string, unknown>>;
    pageMap.push(
      {
        route: "/a-b/m1",
        unit_id: "ab-m1",
        data_file: "src/data/service_locations/bed-bugs-town.json",
        template: "src/layouts/BaseLayout.astro",
        sources: ["src/data/service_locations/bed-bugs-town.json", "src/layouts/BaseLayout.astro", "src/pages/[...service_location].astro"],
      },
      {
        route: "/a/b/m2",
        unit_id: "a-b-m2",
        data_file: "src/data/service_locations/termites-town.json",
        template: "src/layouts/BaseLayout.astro",
        sources: ["src/data/service_locations/termites-town.json", "src/layouts/BaseLayout.astro", "src/pages/[...service_location].astro"],
      },
    );
    await Bun.write(mapPath, JSON.stringify(pageMap, null, 2) + "\n");
    const seed = run(BUILD_SEED, seedArgs(projectDir, null));
    expect(seed.exitCode).toBe(1);
    expect(seed.out).toContain("SEED_VALIDATE_FAILED");
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 180000);

// seed-fits-emdash criterion 1 positive: a joined bucket name over EmDash's
// 63-character limit seeds under <family>_<last parent segment> instead.
// /seasonal-home-protection/extended-yard-guard-plans joins to 67 characters;
// the shortened form is 42. Main keeps the full 67-character name, so the
// scan assertion is red there before build-seed even runs.
test("route-buckets an over-63 joined bucket name seeds under family plus last parent segment", async () => {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  try {
    addServiceLocationRoute(projectDir, {
      route: "/seasonal-home-protection/extended-yard-guard-plans/amherst-ny",
      unitId: "deep-seasonal-unit",
    });
    await rm(path.join(projectDir, "inputs", "composition-maps", "custom", "spring-sale.json"));
    const scan = scanRouteFamilies(projectDir, path.join(projectDir, "inputs", "composition-maps"), null);
    expect(scan.findings.filter((f) => f.code.startsWith("COLLECTION_SLUG"))).toEqual([]);
    const deep = scan.buckets.find((bucket) => bucket.parent === "seasonal-home-protection/extended-yard-guard-plans");
    expect(deep?.collection).toBe("service_location_extended_yard_guard_plans");
    expect(deep?.pattern).toBe("/seasonal-home-protection/extended-yard-guard-plans/{slug}");

    const seed = run(BUILD_SEED, seedArgs(projectDir, null));
    expect(seed.out).not.toContain("FAILED");
    expect(seed.exitCode).toBe(0);
    const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8")) as {
      collections: Array<{ slug: string; urlPattern?: string }>;
    };
    const shortened = setup.collections.find((c) => c.slug === "service_location_extended_yard_guard_plans");
    expect(shortened).toBeDefined();
    expect(shortened?.urlPattern).toBe("/seasonal-home-protection/extended-yard-guard-plans/{slug}");
    expect(setup.collections.some((c) => c.slug.length > 63)).toBe(false);
    const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8")) as {
      content: Record<string, Array<{ slug?: string }>>;
    };
    expect((fill.content["service_location_extended_yard_guard_plans"] ?? []).map((e) => e.slug)).toEqual(["amherst-ny"]);
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 180000);

test("route-buckets legacy fixture keeps today's routes and writes dir-parent record rows", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  try {
    const profile = run(WRITE_PROFILE, profileArgs(projectDir, null));
    expect(profile.exitCode).toBe(0);
    expect(existsSync(path.join(projectDir, "src", "pages", "[...route].astro"))).toBe(false);
    expect(existsSync(path.join(projectDir, "src", "pages", "locations", "[slug].astro"))).toBe(true);
    const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
    expect(config).toContain("'/locations/[slug]'");
    const seed = run(BUILD_SEED, seedArgs(projectDir, null));
    expect(seed.exitCode).toBe(0);
    const record = readRecord(projectDir);
    expect(record.parents[""]!.map((c) => c.collection)).toEqual(["pages"]);
    expect(record.parents["locations"]).toEqual([{ collection: "locations", pattern: "/locations/{slug}" }]);
    const written = computeWrittenPaths(projectDir);
    expect(written).toContain("src/emdash/route-collections.json");
  } finally {
    await removeFixtureCopy(projectDir);
  }
}, 300000);
