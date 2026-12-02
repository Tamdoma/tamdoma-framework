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
  // Composition-maps is an independent conversion input, not a project-fixed
  // path: move it outside the project and convert through the documented flag.
  // The derivation must still find the project-defined kind, so its source
  // cannot be the composition input.
  const externalMaps: string = path.join(path.dirname(projectDir), "composition-maps-external");
  await cp(path.join(projectDir, "inputs", "composition-maps"), externalMaps, { recursive: true });
  await rm(path.join(projectDir, "inputs", "composition-maps"), { recursive: true, force: true });
  const proc = Bun.spawnSync(
    [
      process.execPath,
      BUILD_SEED,
      "--project",
      projectDir,
      "--composition-maps",
      externalMaps,
      "--redirect-map",
      path.join(projectDir, "inputs", "approved-redirect-map.json"),
    ],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env } },
  );
  expect(proc.exitCode).toBe(0);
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

test("a site-owned pages block sharing the offer prefix keeps its own label when no catalog key exists", async (): Promise<void> => {
  const projectDir: string = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const mapsDir: string = path.join(projectDir, "inputs", "composition-maps");
  await writeFile(path.join(mapsDir, "block-map.project.json"), JSON.stringify([
    {
      role: "client-promo",
      blockType: "client-promo",
      pageFields: null,
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "body", type: "text", required: false, markdown: true },
      ],
    },
  ], null, 2) + "\n", "utf8");
  const aboutPath: string = path.join(mapsDir, "custom", "about.json");
  const about = JSON.parse(readFileSync(aboutPath, "utf8")) as { sections: Array<Record<string, unknown>> };
  const story = about.sections.find((section) => section["shape"] === "body-prose");
  if (story === undefined) throw new Error("fixture about.json lost its story section");
  story["shape"] = "client-promo";
  story["component"] = "comp-client-promo";
  story["content_source"] = "story";
  await writeFile(aboutPath, JSON.stringify(about, null, 2) + "\n", "utf8");
  await writeFile(
    path.join(projectDir, "src", "components", "comp-client-promo.astro"),
    "---\nconst { heading, body } = Astro.props;\n---\n<section><h2>{heading}</h2><p>{body}</p></section>\n",
    "utf8",
  );
  const customDir: string = path.join(mapsDir, "custom");
  const offerComp = JSON.parse(readFileSync(path.join(customDir, "spring-sale.json"), "utf8")) as Record<string, unknown>;
  offerComp["page"] = "/client";
  await writeFile(path.join(customDir, "spring-sale.json"), JSON.stringify(offerComp, null, 2) + "\n", "utf8");
  const offersDir: string = path.join(projectDir, "src", "offers");
  await cp(path.join(offersDir, "spring-sale"), path.join(offersDir, "client"), { recursive: true });
  const clientPagesDir: string = path.join(offersDir, "client", "data", "pages");
  const clientData = JSON.parse(readFileSync(path.join(clientPagesDir, "spring-sale.json"), "utf8")) as Record<string, unknown>;
  clientData["route"] = "/client";
  await writeFile(path.join(clientPagesDir, "client.json"), JSON.stringify(clientData, null, 2) + "\n", "utf8");
  await rm(path.join(clientPagesDir, "spring-sale.json"));
  runBuildSeedWithOffer(projectDir, "client");
  const seedRaw: unknown = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const seedDoc = seedRaw as {
    collections?: Array<{ slug: string; group?: string; fields?: Array<{ slug: string; validation?: { allowedTypes?: string[] } }> }>;
    blockTypes?: Array<{ slug: string; label?: string }>;
  };
  const catalog: LabelCatalog = loadKitCatalog("hr");
  // No catalog key exists for client-promo/client_promo: conversion falls
  // back to humanizing the unprefixed block type.
  expect(catalog["client-promo"]).toBeUndefined();
  expect(catalog["client_promo"]).toBeUndefined();
  const pagesColl = (seedDoc.collections ?? []).find((collection) => collection.slug === "pages");
  const pagesAllowed: string[] = (pagesColl?.fields ?? []).find((field) => field.slug === "blocks")?.validation?.allowedTypes ?? [];
  expect(pagesAllowed).toContain("client_promo");
  const promo = (seedDoc.blockTypes ?? []).find((blockType) => blockType.slug === "client_promo");
  expect(promo?.label).toBe("Client Promo");
  const expected = deriveExpectedLabels(projectDir);
  expect(expected.blockLabels).toContain("Client Promo");
  expect(expected.blockLabels.some((label: string): boolean => label === "Promo")).toBe(false);
}, 180000);

test("ordered custom kinds follow composition order and uncomposed page data contributes nothing", async (): Promise<void> => {
  const projectDir: string = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const mapsDir: string = path.join(projectDir, "inputs", "composition-maps");
  // A second custom page whose composition filename sorts BEFORE homepage.json
  // while its data file sorts AFTER home.json: the producer appends kinds in
  // composition order (homenews before homepage), a data-file scan would
  // reverse them.
  const homenewsComp = {
    "$schema": "composition-v1",
    page: "/homenews",
    pageType: "CUSTOM",
    title: "Home news",
    sections: [{ order: 1, component: "comp-section-body", shape: "body-prose", content_source: "story" }],
  };
  await writeFile(path.join(mapsDir, "custom", "homenews.json"), JSON.stringify(homenewsComp, null, 2) + "\n", "utf8");
  const pagesDir: string = path.join(projectDir, "src", "data", "pages");
  const homeDoc = JSON.parse(readFileSync(path.join(pagesDir, "home.json"), "utf8")) as Record<string, unknown>;
  homeDoc["kind"] = "Početna";
  await writeFile(path.join(pagesDir, "home.json"), JSON.stringify(homeDoc, null, 2) + "\n", "utf8");
  const homenewsDoc = {
    meta: { title: "Home news", description: "News page." },
    route: "/homenews",
    kind: "Novosti",
    sections: { story: { body: "News body text." } },
  };
  await writeFile(path.join(pagesDir, "homenews.json"), JSON.stringify(homenewsDoc, null, 2) + "\n", "utf8");
  const pageMapPath: string = path.join(projectDir, ".page-map.json");
  const pageMap = JSON.parse(readFileSync(pageMapPath, "utf8")) as Array<Record<string, unknown>>;
  const homeRow = pageMap.find((row) => row["route"] === "/");
  if (homeRow === undefined) throw new Error("fixture page-map lost its home row");
  pageMap.push({ ...homeRow, route: "/homenews", unit_id: "homenews", data_file: "src/data/pages/homenews.json" });
  // A kept static route with page data and NO composition: conversion never
  // scans it, so its kind must not reach the options.
  pageMap.push({ ...homeRow, route: "/contact", unit_id: "contact", data_file: "src/data/pages/contact.json" });
  await writeFile(pageMapPath, JSON.stringify(pageMap, null, 2) + "\n", "utf8");
  const contactDoc = {
    meta: { title: "Contact", description: "Contact page." },
    route: "/contact",
    kind: "Kontakt",
    sections: { story: { body: "Contact body text." } },
  };
  await writeFile(path.join(pagesDir, "contact.json"), JSON.stringify(contactDoc, null, 2) + "\n", "utf8");
  runBuildSeedWithOffer(projectDir, "spring-sale");
  const seedRaw: unknown = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const seedDoc = seedRaw as { collections?: Array<{ slug: string; fields?: Array<{ slug: string; validation?: { options?: unknown[] } }> }> };
  const pagesColl = (seedDoc.collections ?? []).find((collection) => collection.slug === "pages");
  const seededOptions: unknown[] = (pagesColl?.fields ?? []).find((field) => field.slug === "kind")?.validation?.options ?? [];
  const catalog: LabelCatalog = loadKitCatalog("hr");
  const wantOptions: string[] = [catalog["kind-standard"], catalog["kind-landing"], "Novosti", "Početna"];
  expect(seededOptions).toEqual(wantOptions);
  const expected = deriveExpectedLabels(projectDir);
  expect(expected.selectOptions).toEqual(wantOptions);
}, 180000);
