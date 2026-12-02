import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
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
