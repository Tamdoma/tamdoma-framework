import { expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { buildEmdashProject } from "../scripts/deploy-core";
import { DeployHalt } from "../scripts/libraries/halt-codes";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";

const KIT_SITE = path.resolve(import.meta.dir, "..", "..", "dev-build-astro", "test", "emdash-kit", "site");
const SITE_URL = "https://fixture-emdash-kit.workers.dev";

const envFilesIn = async (dir: string): Promise<string[]> => {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && (entry.name === ".env" || entry.name.startsWith(".env."))) {
      found.push(path.join(entry.parentPath, entry.name));
    }
  }
  return found;
};

test("kit site builds through buildEmdashProject's real spawn and fails SITE_URL_MISSING without the SITE injection", async () => {
  const green = createFixtureRoot(KIT_SITE, { installs: ["."] }) as { fixtureDir: string; dispose(): void };
  const red = createFixtureRoot(KIT_SITE, { installs: ["."] }) as { fixtureDir: string; dispose(): void };
  try {
    expect(await envFilesIn(green.fixtureDir)).toEqual([]);
    const scrubbed = { SITE: undefined, CF_PAGES_URL: undefined };

    const greenResult = await buildEmdashProject(green.fixtureDir, "bun run build", { SITE: SITE_URL });
    expect(greenResult.stderr).not.toContain("require is not defined");

    expect(await envFilesIn(red.fixtureDir)).toEqual([]);
    const redError = await buildEmdashProject(red.fixtureDir, "bun run build", scrubbed).then(
      () => { throw new Error("expected build halt without SITE injection"); },
      (reason) => reason as DeployHalt,
    );
    expect(redError).toBeInstanceOf(DeployHalt);
    expect(redError.code).toBe("EMDASH_BUILD_FAILED");
    expect(redError.message).toContain("SITE_URL_MISSING");
    expect(redError.context.require_is_not_defined).toBe(false);
  } finally {
    green.dispose();
    red.dispose();
  }
}, 300_000);
