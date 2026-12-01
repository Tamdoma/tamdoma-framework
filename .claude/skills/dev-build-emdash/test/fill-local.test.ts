import { afterEach, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./helpers/index";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { DEV_BOOT_DEADLINE_MS } from "./helpers/dev-boot";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U6 Fill Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u6-fill.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    await rm(parent, { recursive: true, force: true });
  }
});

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

async function setupProject(): Promise<string> {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  return projectDir;
}

test("fill-local fills through a real local server", async () => {
  const projectDir = await setupProject();
  const deployedBefore = createHash("sha1").update(readFileSync(path.join(projectDir, "wrangler.jsonc"))).digest("hex");

  const evidenceDir = path.join(path.dirname(projectDir), "evidence", "emdash");
  const { exitCode, out } = run(FILL_LOCAL, ["--project", projectDir, "--evidence-dir", evidenceDir]);
  expect(out).not.toContain("FAILED");
  expect(out).not.toContain("ec_pat_");
  expect(exitCode).toBe(0);

  expect(existsSync(path.join(projectDir, ".emdash", "seed.json"))).toBe(false);
  const deployedAfter = createHash("sha1").update(readFileSync(path.join(projectDir, "wrangler.jsonc"))).digest("hex");
  expect(deployedAfter).toBe(deployedBefore);

  const entryIds = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "entry-ids.json"), "utf8")) as { home: string; site: string; offers: Record<string, string> };
  expect(typeof entryIds.home).toBe("string");
  expect(entryIds.home.length).toBeGreaterThan(0);
  expect(entryIds.site).toBe("site:main");
  expect(entryIds.offers).toEqual({});
  expect(JSON.stringify(entryIds)).not.toContain("ec_pat_");

  const pageMapRaw = readFileSync(path.join(projectDir, "page-entry-map.json"), "utf8");
  const pageMap = JSON.parse(pageMapRaw) as Array<{ route: string; data_file: string; collection: string; entry_id: string; blocks: Array<{ key: string; section_id: string }> }>;
  // --evidence-dir lands a second copy for the declared deliverable while
  // the project-root file stays the live verify-sitemap consumer path.
  expect(readFileSync(path.join(evidenceDir, "page-entry-map.json"), "utf8")).toBe(pageMapRaw);
  expect(JSON.stringify(pageMap)).not.toContain("ec_pat_");
  const routes = pageMap.map((r) => r.route).sort();
  expect(routes).toEqual(["/", "/about", "/locations/north-town", "/locations/south-ville"]);
  for (const record of pageMap) {
    expect(typeof record.data_file).toBe("string");
    expect(typeof record.collection).toBe("string");
    expect(typeof record.entry_id).toBe("string");
    expect(Array.isArray(record.blocks)).toBe(true);
    expect(record.blocks.length).toBeGreaterThan(0);
    for (const block of record.blocks) {
      expect(typeof block.key).toBe("string");
      expect(typeof block.section_id).toBe("string");
    }
  }
  const home = pageMap.find((r) => r.route === "/") as { entry_id: string; blocks: Array<{ key: string; section_id: string }> };
  expect(home.entry_id).toBe(entryIds.home);
  expect(home.blocks.map((b) => b.section_id)).toEqual(["intro", "story", "gallery", "faq", "contact_form", "cta"]);

  const port = await freePort();
  const server = await startLocalEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  try {
    const bypass = (await (await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as { data: { token: string } };
    const token = bypass.data.token;
    const auth = { Authorization: "Bearer " + token };

    const mediaPlan = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "media-plan.json"), "utf8")) as { images: Array<{ source: string; sha1: string }> };
    const mediaRes = await fetch(server.origin + "/_emdash/api/media?limit=100", { headers: auth });
    expect(mediaRes.status).toBe(200);
    const mediaList = (await mediaRes.json()) as { data: { items: Array<{ contentHash: string; alt: string | null }> } };
    for (const image of mediaPlan.images) {
      const match = mediaList.data.items.find((m) => m.contentHash === "sha1:" + image.sha1);
      expect(match).toBeDefined();
    }

    const manifestRes = await fetch(server.origin + "/_emdash/api/manifest", { headers: auth });
    expect(manifestRes.status).toBe(200);
    const manifest = (await manifestRes.json()) as { data: { collections: Record<string, unknown> } };
    expect(Object.keys(manifest.data.collections).sort()).toEqual(["locations", "pages", "site"]);

    const homeRes = await fetch(server.origin + "/_emdash/api/content/pages/" + entryIds.home, { headers: auth });
    expect(homeRes.status).toBe(200);
    const homeEntry = (await homeRes.json()) as { data: { item: { data: { blocks: Array<{ _type: string; images?: Array<{ media_path: unknown }> }> } } } };
    const gallery = homeEntry.data.item.data.blocks.find((b) => b._type === "client_gallery") as { images: Array<{ media_path: unknown }> };
    expect(gallery).toBeDefined();
    const mediaPath = gallery.images[0]?.media_path as { id: string; provider: string } | null;
    expect(mediaPath !== null && typeof mediaPath === "object" && typeof mediaPath.id === "string").toBe(true);
  } finally {
    await server.stop();
  }
}, 240000);

// seed-fits-emdash criterion 3: the SEO row and entry are keyed by the
// collection the entry is stored in. Two service-location buckets hold the
// same slug amherst-ny with different meta descriptions; on main both seo
// rows key as service_location/amherst-ny, so neither stored collection's
// lookup hits and both read back with no stored description.
test("bucket entries in different collections keep their own SEO descriptions after fill-local", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const mapsDir = path.join(projectDir, "inputs", "composition-maps");
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.out).not.toContain("FAILED");
  expect(fill.exitCode).toBe(0);

  const port = await freePort();
  const server = await startLocalEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  try {
    const bypass = (await (await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as { data: { token: string } };
    const token = bypass.data.token;
    const auth = { Authorization: "Bearer " + token };
    const descriptionFor = async (collection: string, slug: string): Promise<unknown> => {
      const listRes = await fetch(server.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "?limit=100", { headers: auth });
      expect(listRes.status).toBe(200);
      const list = (await listRes.json()) as { data: { items: Array<{ id: string; slug: string | null }> } };
      const item = list.data.items.find((entry) => entry.slug === slug);
      expect(item, collection + "/" + slug + " in list").toBeDefined();
      const getRes = await fetch(server.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + (item as { id: string }).id, { headers: auth });
      expect(getRes.status).toBe(200);
      const parsed = (await getRes.json()) as { data: { item: { seo?: Record<string, unknown> } } };
      return parsed.data.item.seo?.["description"];
    };
    const bedBugs = await descriptionFor("service_location_bed_bugs", "amherst-ny");
    expect(bedBugs).toBe("Bed bug treatment in Amherst NY");
    const termites = await descriptionFor("service_location_services_termites", "amherst-ny");
    expect(termites).toBe("Termite treatment in Amherst NY");
  } finally {
    await server.stop();
  }
}, 600000);

test("fill-local rerun publishes edited seed content to the live page", async () => {
  const projectDir = await setupProject();
  const first = run(FILL_LOCAL, ["--project", projectDir]);
  expect(first.exitCode).toBe(0);

  // Pre-import edit in the scratch copy only; the committed fixture stays
  // untouched. dev-bypass skips existing entries, so the served page only
  // shows the edit when fill PUTs the regenerated seed data.
  const homePath = path.join(projectDir, "src", "data", "pages", "home.json");
  const home = JSON.parse(readFileSync(homePath, "utf8")) as { sections: { hero: { heading: string } } };
  const oldHeading = home.sections.hero.heading;
  const newHeading = "Pre-import edited hero heading";
  home.sections.hero.heading = newHeading;
  await Bun.write(homePath, JSON.stringify(home, null, 2) + "\n");

  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  const second = run(FILL_LOCAL, ["--project", projectDir]);
  expect(second.out).not.toContain("FAILED");
  expect(second.exitCode).toBe(0);

  const port = await freePort();
  const server = await startLocalEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  try {
    const res = await fetch(server.origin + "/");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain(newHeading);
    expect(html).not.toContain(oldHeading);
  } finally {
    await server.stop();
  }
}, 600000);

test("fill-local fails MANIFEST_COLLECTION_MISSING on a ghost collection", async () => {
  const projectDir = await setupProject();
  const setupPath = path.join(projectDir, "seed", "seed.json");
  const setup = JSON.parse(readFileSync(setupPath, "utf8")) as { collections: unknown[] };
  setup.collections.push({ slug: "ghost_collection", label: "Ghost", group: "Content", urlPattern: "/ghost/:slug", fields: [] });
  await Bun.write(setupPath, JSON.stringify(setup, null, 2) + "\n");

  const { exitCode, out } = run(FILL_LOCAL, ["--project", projectDir]);
  expect(exitCode).not.toBe(0);
  expect(out).toContain("MANIFEST_COLLECTION_MISSING");
}, 240000);

test("fill-local refuses a --token-out path that already exists", async () => {
  const scratch = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const parent = path.dirname(scratch);
  const existing = path.join(parent, "token-dest");
  await Bun.write(existing, "do not overwrite me");
  const projectDir = path.join(parent, "no-such-project");

  const { exitCode, out } = run(FILL_LOCAL, ["--project", projectDir, "--token-out", existing]);
  expect(exitCode).not.toBe(0);
  expect(out).toContain("TOKEN_OUT_EXISTS");
  expect(readFileSync(existing, "utf8")).toBe("do not overwrite me");
}, 60000);
