import { expect, test } from "bun:test";
import { createRequire } from "node:module";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { computeWrittenPaths } from "../../dev-build-emdash/scripts/export";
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

const CANONICAL = "https://canonical-fixture.example";

// criterion 6: a converted EmDash site keeps its committed .env.production,
// so a fresh clone of its tracked files builds with the canonical URL while
// SITE and CF_PAGES_URL are unset.
test("emdash site fresh clone builds from committed .env.production with SITE and CF_PAGES_URL unset", async () => {
  // Conversion writes a fixed path set (export.ts computeWrittenPaths); env
  // files are not in it, so a committed .env.production survives conversion.
  expect(computeWrittenPaths(KIT_SITE)).not.toContain(".env.production");

  // No install here: only the clone below is installed and built, and git
  // would not carry a node_modules from this root into it.
  const fx = createFixtureRoot(KIT_SITE, { installs: [] }) as { fixtureDir: string; dispose(): void };
  let tmpRoot: string | null = null;
  try {
    await materializeTemplateBindings(fx.fixtureDir);
    // A converted site carries the kit env section under a broad ignore rule;
    // .env.production is tracked only when the whitelist line admits it.
    await writeFile(
      path.join(fx.fixtureDir, ".gitignore"),
      "node_modules/\n.emdash/\ndist/\n.astro/\n.wrangler/\nemdash-env.d.ts\n.env*\n"
      + readFileSync(path.resolve(import.meta.dir, "..", "..", "dev-build-astro", "kit", "pattern-gitignore"), "utf8"),
    );
    await writeFile(path.join(fx.fixtureDir, ".env.production"), `SITE=${CANONICAL}\n`);

    tmpRoot = mkdtempSync(path.join(tmpdir(), "emdash-clone-"));
    const repo = path.join(tmpRoot, "repo");
    const clone = path.join(tmpRoot, "clone");
    cpSync(fx.fixtureDir, repo, { recursive: true });
    for (const args of [
      ["init", "-q"],
      ["add", "-A"],
      ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "seed"],
      ["clone", "-q", repo, clone],
    ]) {
      const res = spawnSync("git", args, { cwd: args[0] === "clone" ? tmpRoot : repo, encoding: "utf8" });
      expect(res.status, `git ${args[0]}: ${res.stderr.trim()}`).toBe(0);
    }
    expect(existsSync(path.join(clone, ".env.production"))).toBe(true);
    expect(await envFilesIn(clone)).toEqual([path.join(clone, ".env.production")]);

    const install = spawnSync("bun", ["install", "--backend=copyfile", "--frozen-lockfile"], { cwd: clone, encoding: "utf8" });
    expect(install.status, install.stderr.slice(-800)).toBe(0);

    const build = spawnSync("bun", ["run", "build"], {
      cwd: clone,
      encoding: "utf8",
      // NODE_ENV is pinned: a leaked NODE_ENV=test would retarget loadEnv at
      // .env.test* instead of the committed production file. Keys are deleted,
      // never set undefined (spawn env drops keys after one).
      env: (() => {
        const env = { ...process.env, NODE_ENV: "production" };
        delete env.SITE;
        delete env.CF_PAGES_URL;
        return env;
      })(),
    });
    const out = build.stdout + build.stderr;
    expect(build.status, out.slice(-1500)).toBe(0);
    expect(out).not.toContain("SITE_URL_MISSING");

    // The published build-origin pointer proves the canonical URL reached
    // Astro.site (the same record the built root's .build-origin.json holds).
    const publishedPath = path.join(clone, ".build-published.json");
    const recorded = existsSync(publishedPath)
      ? JSON.parse(readFileSync(publishedPath, "utf8")) as { site?: string }
      : null;
    expect(recorded?.site).toBe(CANONICAL);
  } finally {
    fx.dispose();
    if (tmpRoot !== null) rmSync(tmpRoot, { recursive: true, force: true });
  }
}, 600_000);

test("kit site builds through buildEmdashProject's real spawn and fails without the SITE injection", async () => {
  const green = createFixtureRoot(KIT_SITE, { installs: ["."] }) as { fixtureDir: string; dispose(): void };
  // The red root's builds halt while the config loads. It uses the green
  // root's install through a link instead of a second install of its own.
  const red = createFixtureRoot(KIT_SITE, { installs: [] }) as { fixtureDir: string; dispose(): void };
  try {
    symlinkSync(path.join(green.fixtureDir, "node_modules"), path.join(red.fixtureDir, "node_modules"), "dir");
    expect(await envFilesIn(green.fixtureDir)).toEqual([]);
    const scrubbed = { SITE: undefined, CF_PAGES_URL: undefined };

    await materializeTemplateBindings(green.fixtureDir);
    const greenResult = await buildEmdashProject(green.fixtureDir, "bun run build", { SITE: SITE_URL });
    expect(greenResult.stderr).not.toContain("require is not defined");

    // purge-refusal-log criterion 3: the fixture registers the kit cache
    // provider under the name "cloudflare", and the adapter turns Workers
    // Cache on only for that provider name, so the built Worker config must
    // carry cache.enabled. (Deliberate break: registering the same entrypoint
    // under another name drops cache.enabled and fails this assertion.)
    const builtConfigPath: string = path.join(green.fixtureDir, "dist", "server", "wrangler.json");
    expect(existsSync(builtConfigPath)).toBe(true);
    const builtConfig: { cache?: { enabled?: boolean } } = JSON.parse(readFileSync(builtConfigPath, "utf8")) as { cache?: { enabled?: boolean } };
    expect(builtConfig.cache?.enabled).toBe(true);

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
