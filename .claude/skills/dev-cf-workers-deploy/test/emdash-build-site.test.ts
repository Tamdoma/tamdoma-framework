import { expect, test } from "bun:test";
import { createRequire } from "node:module";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildEmdashProject } from "../scripts/deploy-core";
import { DeployHalt } from "../scripts/libraries/halt-codes";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";

const KIT_SITE = path.resolve(import.meta.dir, "..", "..", "dev-build-astro", "test", "emdash-kit", "site");
const SITE_URL = "https://fixture-emdash-kit.workers.dev";

// The built fixture's helper-loading block is materialized from the real
// EmDash kit template, so a template regression (helpers back to ESM imports)
// fails here instead of leaving the fixture config an independent copy.
const TEMPLATE_CONFIG = path.resolve(
  import.meta.dir,
  "..",
  "..",
  "dev-build-astro",
  "kit",
  "emdash",
  "pattern-emdash-astro-config.mjs",
);
const REQUIRE_BLOCK_RE =
  /import \{ createRequire \} from 'node:module';\s*\nconst require = createRequire\(import\.meta\.url\);(?:\nconst [A-Za-z_$][\w$]* = require\('\.\/[a-z-]+\.cjs'\);)+/;

const materializeTemplateBindings = async (fixtureDir: string): Promise<void> => {
  const template = await readFile(TEMPLATE_CONFIG, "utf8");
  const block = REQUIRE_BLOCK_RE.exec(template)?.[0];
  if (block === undefined) {
    throw new Error("EmDash kit template no longer carries the createRequire helper-loading block");
  }
  const configPath = path.join(fixtureDir, "astro.config.mjs");
  const config = await readFile(configPath, "utf8");
  if (!REQUIRE_BLOCK_RE.test(config)) {
    throw new Error("fixture astro.config.mjs lost its createRequire helper-loading block");
  }
  await writeFile(configPath, config.replace(REQUIRE_BLOCK_RE, block));
};

const envFilesIn = async (dir: string): Promise<string[]> => {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && (entry.name === ".env" || entry.name.startsWith(".env."))) {
      found.push(path.join(entry.parentPath, entry.name));
    }
  }
  return found;
};

test("kit site builds through buildEmdashProject's real spawn and fails without the SITE injection", async () => {
  const green = createFixtureRoot(KIT_SITE, { installs: ["."] }) as { fixtureDir: string; dispose(): void };
  const red = createFixtureRoot(KIT_SITE, { installs: ["."] }) as { fixtureDir: string; dispose(): void };
  try {
    expect(await envFilesIn(green.fixtureDir)).toEqual([]);
    const scrubbed = { SITE: undefined, CF_PAGES_URL: undefined };

    await materializeTemplateBindings(green.fixtureDir);
    const greenResult = await buildEmdashProject(green.fixtureDir, "bun run build", { SITE: SITE_URL });
    expect(greenResult.stderr).not.toContain("require is not defined");

    expect(await envFilesIn(red.fixtureDir)).toEqual([]);
    await materializeTemplateBindings(red.fixtureDir);
    const redError = await buildEmdashProject(red.fixtureDir, "bun run build", scrubbed).then(
      () => { throw new Error("expected build halt without SITE injection"); },
      (reason) => reason as DeployHalt,
    );
    expect(redError).toBeInstanceOf(DeployHalt);
    expect(redError.code).toBe("EMDASH_BUILD_FAILED");
    // The kit loads its .cjs helpers through createRequire(import.meta.url), so
    // they run under real CJS in both config-load paths: the missing-SITE halt
    // surfaces its own message, never `require is not defined`.
    expect(redError.message).toContain("SITE_URL_MISSING");
    expect(redError.message).not.toContain("require is not defined");
    expect(redError.context.require_is_not_defined).toBe(false);

    // An error thrown by another config-loaded helper surfaces with its own
    // message (sentinel: a require call precedes the throw, so the buggy path
    // would mask it).
    const buildOriginPath = path.join(red.fixtureDir, "build-origin.cjs");
    await writeFile(buildOriginPath, "require('node:fs');\nthrow new Error('SENTINEL_CONFIG_HELPER_THROW');\n");
    const sentinelError = await buildEmdashProject(red.fixtureDir, "bun run build", { SITE: SITE_URL }).then(
      () => { throw new Error("expected build halt from sentinel helper throw"); },
      (reason) => reason as DeployHalt,
    );
    expect(sentinelError).toBeInstanceOf(DeployHalt);
    expect(sentinelError.code).toBe("EMDASH_BUILD_FAILED");
    expect(sentinelError.message).toContain("SENTINEL_CONFIG_HELPER_THROW");
    expect(sentinelError.message).not.toContain("require is not defined");
  } finally {
    green.dispose();
    red.dispose();
  }
}, 300_000);
