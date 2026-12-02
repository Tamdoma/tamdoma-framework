import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { deriveExpectedLabels } from "../scripts/lib/label-expectations";
import { copyFixture } from "./helpers/index";
import { readFileSync } from "node:fs";

type LabelCatalog = Record<string, string>;

function loadKitCatalog(lang: string): LabelCatalog {
  const catalogPath: string = path.join(
    HERE,
    "..",
    "..",
    "dev-build-astro",
    "kit",
    "emdash",
    "labels",
    lang + ".json",
  );
  return JSON.parse(readFileSync(catalogPath, "utf8")) as LabelCatalog;
}

const HERE: string = import.meta.dir;
const BUILD_SEED: string = path.join(HERE, "..", "scripts", "build-seed.ts");

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async (): Promise<void> => {
  while (scratchParents.length > 0) {
    const parent: string = scratchParents.pop() as string;
    detachRm(parent);
  }
});

function runBuildSeed(projectDir: string): void {
  const proc = Bun.spawnSync(
    [
      process.execPath,
      BUILD_SEED,
      "--project",
      projectDir,
      "--composition-maps",
      path.join(projectDir, "inputs", "composition-maps"),
      "--redirect-map",
      path.join(projectDir, "inputs", "approved-redirect-map.json"),
    ],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env } },
  );
  const out: string = proc.stdout.toString() + "\n" + proc.stderr.toString();
  expect(out).not.toContain("FAILED");
  expect(proc.exitCode).toBe(0);
}

async function writeSyntheticProject(
  parent: string,
  lang: string,
  seed: Record<string, unknown>,
): Promise<string> {
  const projectDir: string = path.join(parent, "proj");
  await mkdir(path.join(projectDir, "src", "layouts"), { recursive: true });
  await mkdir(path.join(projectDir, "seed"), { recursive: true });
  await writeFile(
    path.join(projectDir, "src", "layouts", "BaseLayout.astro"),
    "<html lang=\"" + lang + "\"></html>\n",
    "utf8",
  );
  await writeFile(path.join(projectDir, "seed", "seed.json"), JSON.stringify(seed, null, 2) + "\n", "utf8");
  return projectDir;
}

test(
  "english fixture-simple-banner derives English labels and real collections and options",
  async (): Promise<void> => {
    const projectDir: string = trackScratch(await copyFixture("fixture-simple-banner", os.tmpdir()));
    runBuildSeed(projectDir);
    const expected = deriveExpectedLabels(projectDir);
    expect(expected.lang).toBe("en");
    const catalog: LabelCatalog = loadKitCatalog("en");
    expect([...expected.collections].sort()).toEqual(["Locations", "Pages", "Site"].sort());
    expect(expected.blockLabels).toEqual([catalog["body-prose"]]);
    expect(expected.fieldLabels).toEqual([
      catalog["title"],
      catalog["kind"],
      catalog["content"],
      catalog["blocks"],
      catalog["ctaText"],
    ]);
    expect(expected.selectOptions).toEqual([catalog["kind-standard"], catalog["kind-landing"]]);
    expect(expected.kindLabel).toBe(catalog["kind"]);
  },
  180000,
);

test(
  "croatian fixture derives current hr strings where the project generates them",
  async (): Promise<void> => {
    const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
    runBuildSeed(projectDir);
    const expected = deriveExpectedLabels(projectDir);
    expect(expected.lang).toBe("hr");
    expect([...expected.collections].sort()).toEqual(["Lokacije", "Stranice", "Web mjesto"].sort());
    const catalog: LabelCatalog = loadKitCatalog("hr");
    expect([...expected.blockLabels].sort()).toEqual(
      [catalog["body-prose"], catalog["faq"], catalog["cta"], catalog["client-gallery"], catalog["section-intro"]].sort(),
    );
    expect(expected.fieldLabels).toEqual([
      catalog["title"],
      catalog["kind"],
      catalog["content"],
      catalog["blocks"],
      catalog["ctaText"],
    ]);
    expect(expected.selectOptions).toEqual([catalog["kind-standard"], catalog["kind-landing"]]);
    expect(expected.kindLabel).toBe(catalog["kind"]);
  },
  180000,
);

test("smaller schema without locations carries no mandatory locations collection", async (): Promise<void> => {
  const parent: string = await mkdtemp(path.join(os.tmpdir(), "labels-small-"));
  scratchParents.push(parent);
  const projectDir: string = await writeSyntheticProject(parent, "en", {
    collections: [
      {
        slug: "pages",
        label: "Pages",
        fields: [
          { slug: "title", label: "Title", type: "string" },
          { slug: "kind", label: "Kind", type: "select", validation: { options: ["standardna", "odredišna"] } },
          { slug: "blocks", label: "Blocks", type: "blocks" },
        ],
      },
      { slug: "site", label: "Site", fields: [] },
    ],
    blockTypes: [{ slug: "body_prose", label: "Body prose" }],
  });
  const expected = deriveExpectedLabels(projectDir);
  const catalog: LabelCatalog = loadKitCatalog("en");
  expect(expected.collections).toEqual(["Pages", "Site"]);
  expect(expected.blockLabels).toEqual([catalog["body-prose"]]);
});

test("grouped offer blocks derive their base catalog label, not a humanized prefixed slug", async (): Promise<void> => {
  const projectDir: string = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const proc = Bun.spawnSync(
    [
      process.execPath,
      BUILD_SEED,
      "--project",
      projectDir,
      "--composition-maps",
      path.join(projectDir, "inputs", "composition-maps"),
      "--redirect-map",
      path.join(projectDir, "inputs", "approved-redirect-map.json"),
      "--offer-slug",
      "spring-sale",
    ],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env } },
  );
  expect(proc.exitCode).toBe(0);
  const seedRaw: unknown = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const offerBlockSlugs: string[] = ((seedRaw as { blockTypes?: Array<{ slug: string }> }).blockTypes ?? [])
    .map((blockType: { slug: string }): string => blockType.slug)
    .filter((slug: string): boolean => slug.startsWith("spring_sale_"));
  expect(offerBlockSlugs.length).toBeGreaterThan(0);
  const expected = deriveExpectedLabels(projectDir);
  const catalog: LabelCatalog = loadKitCatalog("hr");
  expect(expected.blockLabels).toContain(catalog["body-prose"]);
  expect(expected.blockLabels.some((label: string): boolean => /spring sale/i.test(label))).toBe(false);
}, 180000);

function runBuildSeedWithOffer(projectDir: string, offerSlug: string): void {
  const proc = Bun.spawnSync(
    [
      process.execPath,
      BUILD_SEED,
      "--project",
      projectDir,
      "--composition-maps",
      path.join(projectDir, "inputs", "composition-maps"),
      "--redirect-map",
      path.join(projectDir, "inputs", "approved-redirect-map.json"),
      "--offer-slug",
      offerSlug,
    ],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env } },
  );
  expect(proc.exitCode).toBe(0);
}

test("a project-defined page kind survives in the derived options after the two catalog defaults", async (): Promise<void> => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const homePath: string = path.join(projectDir, "src", "data", "pages", "home.json");
  const homeDoc = JSON.parse(readFileSync(homePath, "utf8")) as Record<string, unknown>;
  homeDoc["kind"] = "posebna";
  await writeFile(homePath, JSON.stringify(homeDoc, null, 2) + "\n", "utf8");
  runBuildSeed(projectDir);
  const seedRaw: unknown = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const pagesColl = ((seedRaw as { collections?: Array<{ slug: string; fields?: Array<{ slug: string; validation?: { options?: unknown[] } }> }> }).collections ?? [])
    .find((collection) => collection.slug === "pages");
  const seededOptions: unknown[] = (pagesColl?.fields ?? []).find((field) => field.slug === "kind")?.validation?.options ?? [];
  expect(seededOptions).toContain("posebna");
  const expected = deriveExpectedLabels(projectDir);
  const catalog: LabelCatalog = loadKitCatalog("hr");
  expect(expected.selectOptions).toEqual([catalog["kind-standard"], catalog["kind-landing"], "posebna"]);
}, 180000);

test("an offer slug sharing a prefix with an ordinary pages block keeps the block's own catalog label", async (): Promise<void> => {
  const projectDir: string = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const customDir: string = path.join(projectDir, "inputs", "composition-maps", "custom");
  const offerComp = JSON.parse(readFileSync(path.join(customDir, "spring-sale.json"), "utf8")) as Record<string, unknown>;
  offerComp["page"] = "/client";
  await writeFile(path.join(customDir, "spring-sale.json"), JSON.stringify(offerComp, null, 2) + "\n", "utf8");
  // The offer content tree must be renamed with the slug: build-seed reads
  // src/offers/<slug>/data/pages/<slug>.json and fails OFFER_DATA_MISSING
  // when only the composition page moves.
  const offersDir: string = path.join(projectDir, "src", "offers");
  await cp(path.join(offersDir, "spring-sale"), path.join(offersDir, "client"), { recursive: true });
  const clientPagesDir: string = path.join(offersDir, "client", "data", "pages");
  const clientData = JSON.parse(readFileSync(path.join(clientPagesDir, "spring-sale.json"), "utf8")) as Record<string, unknown>;
  clientData["route"] = "/client";
  await writeFile(path.join(clientPagesDir, "client.json"), JSON.stringify(clientData, null, 2) + "\n", "utf8");
  await rm(path.join(clientPagesDir, "spring-sale.json"));
  runBuildSeedWithOffer(projectDir, "client");
  const seedRaw: unknown = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const seedDoc = seedRaw as { collections?: Array<{ slug: string; group?: string }>; blockTypes?: Array<{ slug: string; label?: string }> };
  const clientOffer = (seedDoc.collections ?? []).find((collection) => collection.slug === "client");
  expect(clientOffer?.group).toBe("Offers");
  const catalog: LabelCatalog = loadKitCatalog("hr");
  const gallery = (seedDoc.blockTypes ?? []).find((blockType) => blockType.slug === "client_gallery");
  expect(gallery?.label).toBe(catalog["client-gallery"]);
  const expected = deriveExpectedLabels(projectDir);
  expect(expected.blockLabels).toContain(catalog["client-gallery"]);
  expect(expected.blockLabels.some((label: string): boolean => label === "Gallery")).toBe(false);
}, 180000);
