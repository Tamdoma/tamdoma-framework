import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { deriveExpectedLabels } from "../scripts/lib/label-expectations";
import { copyFixture } from "./helpers/index";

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
    await rm(parent, { recursive: true, force: true });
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
    expect([...expected.collections].sort()).toEqual(["Locations", "Pages", "Site"].sort());
    expect(expected.blockLabels).toEqual(["Body prose"]);
    expect(expected.fieldLabels).toEqual(["Title", "Kind", "Body", "Blocks", "CTA text"]);
    expect(expected.selectOptions).toEqual(["Standardna", "Odredišna"]);
    expect(expected.kindLabel).toBe("Kind");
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
    expect([...expected.blockLabels].sort()).toEqual(
      ["Glavni tekst", "Česta pitanja", "Poziv na akciju", "Galerija klijenata", "Uvod u odjeljak"].sort(),
    );
    expect(expected.fieldLabels).toEqual(["Naslov", "Vrsta", "Tekst", "Blokovi", "CTA tekst"]);
    expect(expected.selectOptions).toEqual(["Standardna", "Odredišna"]);
    expect(expected.kindLabel).toBe("Vrsta");
  },
  180000,
);

test("readable extra kind options beyond the initial pair are included", async (): Promise<void> => {
  const parent: string = await mkdtemp(path.join(os.tmpdir(), "labels-extra-"));
  scratchParents.push(parent);
  const projectDir: string = await writeSyntheticProject(parent, "en", {
    collections: [
      {
        slug: "pages",
        label: "Pages",
        fields: [
          { slug: "title", label: "Title", type: "string" },
          { slug: "kind", label: "Kind", type: "select", validation: { options: ["standardna", "odredišna", "posebna"] } },
          { slug: "blocks", label: "Blocks", type: "blocks" },
        ],
      },
      { slug: "site", label: "Site", fields: [] },
    ],
    blockTypes: [{ slug: "body_prose", label: "Body prose" }],
  });
  const expected = deriveExpectedLabels(projectDir);
  expect(expected.selectOptions).toEqual(["Standardna", "Odredišna", "Posebna"]);
  expect(expected.fieldLabels).toEqual(["Title", "Kind", "Blocks"]);
});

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
  expect(expected.collections).toEqual(["Pages", "Site"]);
  expect(expected.blockLabels).toEqual(["Body prose"]);
});
