import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { dump } from "js-yaml";
import { parse } from "node-html-parser";
import { EMDASH_BASELINE } from "../../dev-build-astro/kit/astro-baseline.mjs";
import { copyFixture, stampJsonLd } from "./helpers/index";
import { computeWrittenPaths } from "../scripts/export";
import { scanRouteFamilies } from "../scripts/lib/route-families";

const HERE = import.meta.dir;
const SCRIPT = path.join(HERE, "..", "scripts", "write-profile.ts");
const NEG = path.join(HERE, "negative", "write-profile");
const LANDING = path.join(HERE, "landing");

const FOOTER_VALUE = "U4 Test Agency Footer 7f3a";
const SENDER_VALUE = "mail.u4-test-9c2b.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  process.env["TEST_EMDASH_FOOTER_LABEL"] = FOOTER_VALUE;
  process.env["TEST_EMDASH_SENDER_DOMAIN"] = SENDER_VALUE;
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

process.env["TEST_EMDASH_FOOTER_LABEL"] = FOOTER_VALUE;
process.env["TEST_EMDASH_SENDER_DOMAIN"] = SENDER_VALUE;

interface RunResult {
  exitCode: number | null;
  out: string;
}

function runWriteProfile(args: string[], env?: Record<string, string | undefined>): RunResult {
  const proc = Bun.spawnSync([process.execPath, SCRIPT, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...(env ?? {}) },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

function runStdout(args: string[], env?: Record<string, string | undefined>): { exitCode: number | null; stdout: string; stderr: string } {
  const proc = Bun.spawnSync([process.execPath, SCRIPT, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...(env ?? {}) },
  });
  return { exitCode: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

async function applyNegative(projectDir: string, code: string): Promise<Record<string, string | undefined>> {
  const dir = path.join(NEG, code);
  const env: Record<string, string | undefined> = {};
  const unsetFile = path.join(dir, "unset-env.txt");
  if (existsSync(unsetFile)) {
    for (const name of readFileSync(unsetFile, "utf8").split("\n").map((l) => l.trim()).filter((l) => l.length > 0)) {
      env[name] = undefined;
      delete process.env[name];
    }
  }
  const deleteFile = path.join(dir, "delete.txt");
  if (existsSync(deleteFile)) {
    for (const rel of readFileSync(deleteFile, "utf8").split("\n").map((l) => l.trim()).filter((l) => l.length > 0)) {
      await rm(path.join(projectDir, rel), { force: true });
    }
  }
  const filesDir = path.join(dir, "files");
  if (existsSync(filesDir)) {
    await cp(filesDir, projectDir, { recursive: true });
  }
  return env;
}

/** Recursive rel-path -> sha256 map over a tree, excluding .emdash/ (step telemetry). */
async function hashTree(root: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(root, full).split(path.sep).join("/");
      if (rel === ".emdash" || rel.startsWith(".emdash/")) continue;
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) out.set(rel, createHash("sha256").update(await readFile(full)).digest("hex"));
    }
  };
  await walk(root);
  return out;
}

function treeEqual(a: Map<string, string>, b: Map<string, string>): boolean {
  return a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
}

async function seedSteps(projectDir: string): Promise<string> {
  const record = JSON.stringify({
    name: "earlier-step",
    exit_code: 0,
    argv: ["earlier"],
    started_at: "2026-01-01T00:00:00.000Z",
    seconds: 0.1,
  }) + "\n";
  await mkdir(path.join(projectDir, ".emdash"), { recursive: true });
  await writeFile(path.join(projectDir, ".emdash", "steps.jsonl"), record);
  return record;
}

function baseArgs(projectDir: string): string[] {
  return [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ];
}

test("happy path converts the fixture", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const wranglerBefore = readFileSync(path.join(projectDir, "wrangler.jsonc"), "utf8");
  const { exitCode, stdout, stderr } = runStdout(baseArgs(projectDir));
  expect(stderr).toBe("");
  expect(exitCode).toBe(0);
  expect(stdout).not.toContain(FOOTER_VALUE);
  expect(stdout).not.toContain(SENDER_VALUE);

  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain("siteName: 'Fixture Site'");
  expect(config).toContain("logo: '/images/brand/logo.svg'");
  expect(config).toContain("favicon: '/images/brand/favicon.svg'");
  expect(config).toContain("footerLabel: '" + FOOTER_VALUE + "'");
  expect(config).toContain("from: { email: 'cms@" + SENDER_VALUE + "', name: 'Fixture Site' }");
  expect(config).toContain("'/locations/[slug]'");
  // purge-refusal-log criterion 4: the converted config registers the kit
  // cache provider as "cloudflare" instead of cacheCloudflare(), and the
  // module lands beside the other src/emdash kit files and in the receipt list.
  expect(config).toContain("entrypoint: './src/emdash/cache-provider.ts'");
  expect(config).not.toContain("cacheCloudflare");
  expect(computeWrittenPaths(projectDir)).toContain("src/emdash/cache-provider.ts");

  for (const rel of [
    "src/worker.ts", "src/middleware.ts", "src/live.config.ts",
    "src/layouts/BaseLayout.astro", "src/pages/index.astro", "src/pages/[slug].astro",
    "src/pages/locations/[slug].astro", "src/pages/404.astro",
    "src/pages/sitemap.xml.ts", "src/pages/sitemap-[collection].xml.ts",
    "src/components/Sections.astro", "src/emdash/adapters.ts", "src/emdash/security-headers.json",
    "src/emdash/canonical-host.json", "src/emdash/cache-provider.ts",
  ]) {
    expect(existsSync(path.join(projectDir, rel))).toBe(true);
  }
  // emdash-header-parity criteria 1+7: the fixture analytics config declares
  // no security.headers, so the converted map is the csp baseline alone, and
  // the canonical host is written from deploy.yaml worker.canonical_host.
  const expectedBaseline = JSON.stringify({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=31536000",
  }, null, 2) + "\n";
  expect(readFileSync(path.join(projectDir, "src", "emdash", "security-headers.json"), "utf8")).toBe(expectedBaseline);
  expect(JSON.parse(
    readFileSync(path.join(projectDir, "src", "emdash", "canonical-host.json"), "utf8"),
  )).toEqual({ host: "fixture-static.test" });
  expect(existsSync(path.join(projectDir, "src", "pages", "about.astro"))).toBe(false);
  const slugRoute = readFileSync(path.join(projectDir, "src", "pages", "[slug].astro"), "utf8");
  expect(slugRoute).toContain('getEmDashEntry("pages"');
  const locRoute = readFileSync(path.join(projectDir, "src", "pages", "locations", "[slug].astro"), "utf8");
  expect(locRoute).toContain('getEmDashEntry("locations"');

  const pkg = JSON.parse(readFileSync(path.join(projectDir, "package.json"), "utf8")) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
    emdash: { seed: string };
  };
  expect(pkg.dependencies["emdash"]).toBe(EMDASH_BASELINE.emdash);
  expect(pkg.dependencies["@emdash-cms/cloudflare"]).toBe(EMDASH_BASELINE.emdashCloudflare);
  expect(pkg.dependencies["@astrojs/cloudflare"]).toBe(EMDASH_BASELINE.astroCloudflare);
  expect(pkg.dependencies["@astrojs/react"]).toBe(EMDASH_BASELINE.astroReact);
  expect(pkg.dependencies["react"]).toBe(EMDASH_BASELINE.react);
  expect(pkg.dependencies["react-dom"]).toBe(EMDASH_BASELINE.reactDom);
  expect(pkg.devDependencies["wrangler"]).toBe(EMDASH_BASELINE.wrangler);
  expect("@astrojs/sitemap" in pkg.dependencies).toBe(false);
  expect(pkg.emdash.seed).toBe("seed/seed.json");
  expect(existsSync(path.join(projectDir, "bun.lock"))).toBe(true);
  expect(existsSync(path.join(projectDir, "node_modules", "emdash", "package.json"))).toBe(true);

  const policy: { header: string } = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "csp-policy.json"), "utf8"));
  const compiled: { header: string } = JSON.parse(readFileSync(path.join(projectDir, "csp-policy.json"), "utf8"));
  expect(policy.header).toBe(compiled.header);

  for (const file of ["Header.astro", "MobileNav.astro", "Footer.astro"]) {
    const source = readFileSync(path.join(projectDir, "src", "components", file), "utf8");
    expect(source).not.toContain("data/shared");
    expect(source).toContain("Astro.props");
  }
  expect(existsSync(path.join(projectDir, "dist"))).toBe(false);
  expect(existsSync(path.join(projectDir, "dist-static", ".page-map.json"))).toBe(true);
  expect(existsSync(path.join(projectDir, ".page-map.json"))).toBe(true);
  const ignore = readFileSync(path.join(projectDir, ".gitignore"), "utf8");
  expect(ignore).toContain(".emdash/");
  expect(ignore).toContain("dist-static/");
  expect(ignore).toContain("dist-emdash/");
  expect(readFileSync(path.join(projectDir, "wrangler.jsonc"), "utf8")).toBe(wranglerBefore);
  expect(existsSync(path.join(projectDir, "src", "pages", "products", "[slug].astro"))).toBe(true);
  expect(existsSync(path.join(projectDir, "src", "pages", "categories", "[slug].astro"))).toBe(true);
  // Static family routes keep rendering from src/data under the new layout:
  // the seo object pins title/description/canonical, with canonical baked
  // from the source build origin (not the dev origin in Astro.site).
  const productRoute = readFileSync(path.join(projectDir, "src", "pages", "products", "[slug].astro"), "utf8");
  expect(productRoute).toContain("<BaseLayout seo={seo}");
  expect(productRoute).toContain("new URL(Astro.url.pathname, 'https://fixture-static.test')");
  expect(productRoute).toContain("data/products/widget-a.json");
  expect(productRoute).toContain("data/shared/navigation.json");
  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layout).toContain('lang = "hr"');

  // static-head-and-urls criteria 1+2: the converter-written build profile
  // carries the static build's slash policy and title form, and it is a
  // converter-written path.
  const staticBuild = JSON.parse(
    readFileSync(path.join(projectDir, "src", "emdash", "static-build.json"), "utf8"),
  ) as { trailing_slash?: string; title_form?: string };
  expect(staticBuild.trailing_slash).toBe("never");
  expect(staticBuild.title_form).toBe("suffixed");
  expect(computeWrittenPaths(projectDir)).toContain("src/emdash/static-build.json");
}, 120000);

// static-head-and-urls criterion 4: staticDistDir prefers dist-static over
// dist, so a rerun after the emdash build created dist/ still reads the
// approved static tree, and build-seed uses the same pick.
test("staticDistDir prefers dist-static over dist", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { staticDistDir } = await import("../scripts/lib/convert-shared");
  expect(staticDistDir(projectDir)).toBe(path.join(projectDir, "dist"));
  const { mkdirSync } = await import("node:fs");
  mkdirSync(path.join(projectDir, "dist-static"), { recursive: true });
  expect(staticDistDir(projectDir)).toBe(path.join(projectDir, "dist-static"));
}, 120000);

// Criterion 4's behavioral half at the same boundary: with both trees
// present, write-profile's build profile comes from dist-static even when
// dist/ records a different slash policy.
test("write-profile reads the build profile from dist-static when both trees exist", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { cpSync, renameSync } = await import("node:fs");
  // The post-conversion shape: dist-static holds the approved build, dist/
  // is the emdash build's tree. Its record disagrees on the slash policy.
  renameSync(path.join(projectDir, "dist"), path.join(projectDir, "dist-static"));
  cpSync(path.join(projectDir, "dist-static"), path.join(projectDir, "dist"), { recursive: true });
  const recordPath = path.join(projectDir, "dist", ".build-origin.json");
  const record = JSON.parse(readFileSync(recordPath, "utf8")) as { trailing_slash?: string };
  record.trailing_slash = "always";
  writeFileSync(recordPath, JSON.stringify(record) + "\n");

  const { exitCode, stderr } = runStdout(baseArgs(projectDir));
  expect(stderr).toBe("");
  expect(exitCode).toBe(0);
  const staticBuild = JSON.parse(
    readFileSync(path.join(projectDir, "src", "emdash", "static-build.json"), "utf8"),
  ) as { trailing_slash?: string };
  expect(staticBuild.trailing_slash).toBe("never");
}, 120000);

// check.repair F1: re-running write-profile after a real conversion and a
// production build must not stage the emdash output over the approved
// static tree. The emdash build leaves a server/ directory in dist/; the
// approved static build does not.
test("a write-profile rerun with the emdash build in dist preserves the approved static tree", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const first = runStdout(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  // The shape a production astro build leaves behind: client + server in
  // dist/, with no static-build artifacts of its own.
  const { mkdirSync } = await import("node:fs");
  const serverDir = path.join(projectDir, "dist", "server");
  mkdirSync(serverDir, { recursive: true });
  writeFileSync(path.join(serverDir, "wrangler.json"), "{}\n");
  mkdirSync(path.join(projectDir, "dist", "client"), { recursive: true });

  const rerun = runStdout(baseArgs(projectDir));
  expect(rerun.exitCode).toBe(0);
  expect(existsSync(path.join(projectDir, "dist-static", "about.html"))).toBe(true);
  expect(existsSync(path.join(projectDir, "dist-static", ".build-origin.json"))).toBe(true);
}, 120000);

// check.repair F8: a static site can legitimately own a server/ directory
// in its public assets, which Astro copies into dist verbatim. That output
// is still the approved static build and must stage normally; only the
// emdash SSR output (dist/server/wrangler.json) suppresses staging.
test("a write-profile rerun with a public server asset in the static dist still stages the approved tree", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { mkdirSync } = await import("node:fs");
  // The shape Astro produces for public/server/readme.txt after a real
  // build: the copied asset directory inside the static output.
  mkdirSync(path.join(projectDir, "dist", "server"), { recursive: true });
  writeFileSync(path.join(projectDir, "dist", "server", "readme.txt"), "site-owned asset\n");
  const first = runStdout(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  expect(existsSync(path.join(projectDir, "dist-static", "about.html"))).toBe(true);
  expect(existsSync(path.join(projectDir, "dist-static", "server", "readme.txt"))).toBe(true);
}, 120000);

// check.repair F8 round 2: the downloadable-worker shape is real — Astro's
// own docs ship a sample Worker configuration as a public asset, which the
// static build copies to dist/server/wrangler.json verbatim. The output is
// still the approved static build: the build-owned evidence is the root
// .build-origin.json the build writes after copying public assets, which the
// emdash SSR build never emits at dist root (its record lands in
// dist/client/). Staging must ignore the copied filename collision.
test("a write-profile rerun with a public worker config download in the static dist still stages the approved tree", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { mkdirSync } = await import("node:fs");
  // The shape Astro produces for public/server/wrangler.json after a real
  // build: the copied download inside the static output, next to the
  // build-owned root .build-origin.json.
  mkdirSync(path.join(projectDir, "dist", "server"), { recursive: true });
  writeFileSync(
    path.join(projectDir, "dist", "server", "wrangler.json"),
    JSON.stringify({ name: "example-worker", main: "src/index.ts", compatibility_date: "2025-01-01" }) + "\n",
  );
  const first = runStdout(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  expect(existsSync(path.join(projectDir, "dist-static", "about.html"))).toBe(true);
  expect(existsSync(path.join(projectDir, "dist-static", ".build-origin.json"))).toBe(true);
  expect(existsSync(path.join(projectDir, "dist-static", "server", "wrangler.json"))).toBe(true);
}, 120000);

test("a layout-mounted overlay component keeps its mount in the converted layout", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { exitCode } = runStdout(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  // The fixture mounts ActionBar from a subdirectory import with props bound
  // to an office value whose type specifier lives on the FOOTER import —
  // Buffalo's real shape — but has no ContactPopup import: the converted
  // layout keeps the real ActionBar specifier and the prop-bearing mount,
  // carries the emitted declaration's type reference bound (the FooterOffice
  // specifier must appear on the Footer import in emitted frontmatter, or
  // astro check fails with TS2304), and drops only the overlays the static
  // layout did not mount.
  expect(layout).toContain("from '../components/overlays/ActionBar.astro'");
  expect(layout).toContain("<ActionBar phone={barOffice.phone} phoneHref={barOffice.phoneHref} />");
  expect(layout).toContain("const barOffice");
  expect(layout).toMatch(/import \{ type FooterOffice \} from '\.\.\/components\/Footer\.astro';/);
  expect(layout).not.toContain("ContactPopup");
}, 120000);

test("an overlay mount bound through a src/data import refuses at the fit gate", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await mkdir(path.join(projectDir, "src", "data", "shared"), { recursive: true });
  await writeFile(
    path.join(projectDir, "src", "data", "shared", "office.json"),
    JSON.stringify({ phone: "555-0199", phoneHref: "tel:5550199" }),
  );
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const before = readFileSync(layoutPath, "utf8");
  await writeFile(layoutPath, before
    .replace("interface Props {", "import officeData from '../data/shared/office.json';\n\ninterface Props {")
    .replace("const barOffice: FooterOffice = { phone: '555-0100', phoneHref: 'tel:5550100' };",
      "const barOffice: FooterOffice = officeData as FooterOffice;"));
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  // The office binding flows through src/data — data the converted layout
  // loses. The fit gate must refuse before any write; the mount must never
  // survive by copying the data import.
  expect(exitCode).toBe(1);
  expect(out).toContain("DATA_IMPORT_REMAINS");
  expect(readFileSync(layoutPath, "utf8")).toContain("officeData as FooterOffice");
}, 120000);

test("an overlay mount bound through a dynamic src/data import refuses at the fit gate", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await mkdir(path.join(projectDir, "src", "data", "shared"), { recursive: true });
  await writeFile(
    path.join(projectDir, "src", "data", "shared", "office.json"),
    JSON.stringify({ phone: "555-0199", phoneHref: "tel:5550199" }),
  );
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const before = readFileSync(layoutPath, "utf8");
  await writeFile(layoutPath, before.replace(
    "const barOffice: FooterOffice = { phone: '555-0100', phoneHref: 'tel:5550100' };",
    "const officeData = await import('../data/shared/office.json');\nconst barOffice: FooterOffice = officeData.default as FooterOffice;"));
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  // The documented await import('../data/...') pattern carries the same
  // unsupported wiring as a declaration; the fit gate must refuse it too.
  expect(exitCode).toBe(1);
  expect(out).toContain("DATA_IMPORT_REMAINS");
  expect(readFileSync(layoutPath, "utf8")).toContain("await import('../data/shared/office.json')");
}, 120000);

test("sender name and admin siteName fill from the site title, including $&, across reruns", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const layout = readFileSync(layoutPath, "utf8");
  await writeFile(layoutPath, layout.replace("const siteTitle = 'Fixture Site';", () => "const siteTitle = 'R&R $& Fixture';"));

  const first = runStdout(baseArgs(projectDir));
  expect(first.stderr).toBe("");
  expect(first.exitCode).toBe(0);
  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain("from: { email: 'cms@" + SENDER_VALUE + "', name: 'R&R $& Fixture' }");
  expect(config).toContain("siteName: 'R&R $& Fixture'");
  expect(config).not.toContain("[SITE_NAME]");

  const second = runStdout(baseArgs(projectDir));
  expect(second.stderr).toBe("");
  expect(second.exitCode).toBe(0);
  const rerun = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(rerun).toContain("from: { email: 'cms@" + SENDER_VALUE + "', name: 'R&R $& Fixture' }");
  expect(rerun).toContain("siteName: 'R&R $& Fixture'");
}, 120000);

test("unfit fixture refuses once with every finding and writes nothing", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "CONVERT_UNFIT");
  const seeded = await seedSteps(projectDir);
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("SITETITLE_MISSING");
  expect(out).toContain("SHARED_DATA_MISSING");
  expect(out).toContain("site-chrome.json");
  expect(out).toContain("DATA_IMPORT_REMAINS");
  expect(out).toContain("Badge.astro");
  expect(out).toContain("@data/pages/home.json");
  expect(out).toContain("FORMS_DECLARED");
  expect(out).toContain("forms.yaml");
  const after = await hashTree(projectDir);
  expect(treeEqual(before, after)).toBe(true);
  const steps = readFileSync(path.join(projectDir, ".emdash", "steps.jsonl"), "utf8");
  expect(steps.startsWith(seeded)).toBe(true);
  const records = steps.trim().split("\n").map((l) => JSON.parse(l) as { name: string; exit_code: number });
  expect(records.length).toBe(2);
  expect(records[1]?.name).toBe("write-profile");
  expect(records[1]?.exit_code).toBe(1);
}, 60000);

test("unfit refusal with no prior step log appends exactly one failure record", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "CONVERT_UNFIT");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
  const steps = readFileSync(path.join(projectDir, ".emdash", "steps.jsonl"), "utf8").trim().split("\n");
  expect(steps.length).toBe(1);
  expect((JSON.parse(steps[0] as string) as { name: string }).name).toBe("write-profile");
}, 60000);

test("tsconfig paths alias resolving into src/data is a finding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ALIAS_DATA_IMPORT");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("DATA_IMPORT_REMAINS");
  expect(out).toContain("Badge.astro");
  expect(out).toContain("@data/pages/home.json");
}, 60000);

test("tsconfig paths alias that resolves nowhere is a finding naming the specifier", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ALIAS_UNRESOLVED");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("ALIAS_UNRESOLVED");
  expect(out).toContain("Badge.astro");
  expect(out).toContain("@data/no-such-thing");
}, 60000);

test("astro config extra integration, adapter and vite plugin are findings", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ASTRO_CONFIG_EXTRA");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("ASTRO_CONFIG_EXTRA");
  expect(out).toContain("mdx");
  expect(out).toContain("node");
  expect(out).toContain("vite-plugin-inspect");
}, 60000);

test("unreadable astro config integrations value is a finding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ASTRO_CONFIG_UNREADABLE");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("ASTRO_CONFIG_UNREADABLE");
  expect(out).toContain("astro.config.mjs");
}, 60000);

test("a recorded worker.uploads is a finding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "WORKER_UPLOADS");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("WORKER_UPLOADS");
  expect(out).toContain("fixture-uploads");
}, 60000);

test("a component the kit replacement drops is a finding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "REPLACED_FILE_EXTRA");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("REPLACED_FILE_EXTRA");
  expect(out).toContain("BaseLayout.astro");
  expect(out).toContain("CartDrawer");
}, 60000);

test("a component outside the rewritten chrome files reading chrome data is a finding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "CHROME_DATA_OUTSIDE_REWRITE");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("CHROME_DATA_OUTSIDE_REWRITE");
  expect(out).toContain("PromoBar.astro");
}, 60000);

test("unmapped roles and missing block components are findings before any write", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ROLE_BLOCK_UNMAPPED");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("ROLE_UNMAPPED");
  expect(out).toContain("mega-banner");
  expect(out).toContain("BLOCK_RENDERER_MISSING");
  expect(out).toContain("comp-no-such-file");
  expect(existsSync(path.join(projectDir, "src", "middleware.ts"))).toBe(false);
}, 60000);

test("a generated file edited after conversion is a finding on rerun", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const first = runStdout(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  const notFound = path.join(projectDir, "src", "pages", "404.astro");
  await writeFile(notFound, readFileSync(notFound, "utf8") + "\n<!-- edited after conversion -->\n");
  const second = runStdout(baseArgs(projectDir));
  expect(second.exitCode).toBe(1);
  expect(second.stderr).toContain("CONVERT_UNFIT");
  expect(second.stderr).toContain("GENERATED_FILE_CHANGED");
  expect(second.stderr).toContain("404.astro");
}, 120000);

test("repair B-F1 refuses a comp-prefixed cart drawer mounted in BaseLayout", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const layoutPath: string = path.join(projectDir, "src/layouts/BaseLayout.astro");
  await writeFile(path.join(projectDir, "src/components/comp-cart-drawer.astro"), '<aside id="cart-drawer">Cart</aside>');
  await writeFile(layoutPath, readFileSync(layoutPath, "utf8")
    .replace("import Header", "import CartDrawer from '../components/comp-cart-drawer.astro';\nimport Header")
    .replace("<main", "<CartDrawer /><main"));
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("REPLACED_FILE_EXTRA");
  expect(result.out).toContain("comp-cart-drawer.astro");
  expect(readFileSync(layoutPath, "utf8")).toContain("<CartDrawer />");
}, 60000);

test("repair B-F2 refuses data imports retained by the chrome rewrite", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const headerPath: string = path.join(projectDir, "src/components/Header.astro");
  await writeFile(headerPath, readFileSync(headerPath, "utf8")
    .replace("---", "---\nimport home from '../data/pages/home.json';")
    .replace("<nav", "<span>{home.meta.title}</span><nav"));
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("DATA_IMPORT_REMAINS");
  expect(result.out).toContain("Header.astro");
  expect(result.out).toContain("../data/pages/home.json");
}, 60000);

test("repair B-F3 resolves paths aliases in a JSONC tsconfig", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await writeFile(path.join(projectDir, "tsconfig.json"), '{ // Supported tsconfig comment\n "compilerOptions": { "paths": { "@data/*": ["./src/data/*"], }, }, }');
  await writeFile(path.join(projectDir, "src/components/Badge.astro"), '---\nimport home from "@data/pages/home.json";\n---\n<span>{home.meta.title}</span>');
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("DATA_IMPORT_REMAINS");
  expect(result.out).toContain("Badge.astro");
  expect(result.out).toContain("@data/pages/home.json");
}, 60000);

test("repair B-F4 refuses an integration entry it cannot identify", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const configPath: string = path.join(projectDir, "astro.config.mjs");
  await writeFile(configPath, 'const extraIntegration = { name: "custom-site-integration", hooks: {} };\n'
    + readFileSync(configPath, "utf8").replace("integrations: [", "integrations: [\n    extraIntegration,"));
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("ASTRO_CONFIG_UNREADABLE");
  expect(result.out).toContain("extraIntegration");
}, 60000);

test("repair B-F5 accepts the actual current static kit layout", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const templatePath: string = path.join(HERE, "../../dev-build-astro/kit/pattern-layout-template.astro");
  await writeFile(path.join(projectDir, "src/layouts/BaseLayout.astro"), readFileSync(templatePath, "utf8"));
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode, result.out).toBe(0);
  expect(readFileSync(path.join(projectDir, "src/middleware.ts"), "utf8")).toContain("generated by dev-build-emdash write-profile");
}, 120000);

test("repair A-F1 scans a surviving about route when pages data exists", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await writeFile(path.join(projectDir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@data/*": ["./src/data/*"] } } }));
  await writeFile(path.join(projectDir, "src/pages/about.astro"), '---\nimport home from "@data/pages/home.json";\n---\n<span>{home.meta.title}</span>');
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("DATA_IMPORT_REMAINS");
  expect(result.out).toContain("src/pages/about.astro");
}, 60000);

test("repair A-F2 scans offer files the flat route writer preserves", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await mkdir(path.join(projectDir, "src/pages/campaign"), { recursive: true });
  await writeFile(path.join(projectDir, "src/pages/campaign/index.astro"), '---\nimport home from "../../data/pages/home.json";\n---\n<span>{home.meta.title}</span>');
  const result: RunResult = runWriteProfile([...baseArgs(projectDir), "--offer-slug", "campaign"]);
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("DATA_IMPORT_REMAINS");
  expect(result.out).toContain("src/pages/campaign/index.astro");
}, 60000);

test("env names come from the registry, never the label", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { exitCode } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain(FOOTER_VALUE);
}, 120000);

test("offer slug writes offer routes", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await cp(path.join(LANDING, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
  await cp(path.join(LANDING, "public", "offers"), path.join(projectDir, "public", "offers"), { recursive: true });
  const { exitCode, out } = runWriteProfile([...baseArgs(projectDir), "--offer-slug", "spring-sale"]);
  expect(out).not.toContain(FOOTER_VALUE);
  expect(exitCode).toBe(0);
  const offerRoute = readFileSync(path.join(projectDir, "src", "pages", "spring-sale.astro"), "utf8");
  expect(offerRoute).toContain('toSchemaSlug("spring-sale")');
  expect(offerRoute).not.toContain("[OFFER_SLUG]");
  const variantRoute = readFileSync(path.join(projectDir, "src", "pages", "spring-sale", "v", "[variant].astro"), "utf8");
  expect(variantRoute).toContain("offers/spring-sale/variants");
  expect(variantRoute).not.toContain("[OFFER_SLUG]");
  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain("'/spring-sale'");
}, 120000);

test("ENV_MISSING names the variable, not the value", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const env = await applyNegative(projectDir, "ENV_MISSING");
  const merged: Record<string, string | undefined> = { ...process.env, ...env };
  delete merged["TEST_EMDASH_FOOTER_LABEL"];
  const proc = Bun.spawnSync([process.execPath, SCRIPT, ...baseArgs(projectDir)], {
    stdout: "pipe", stderr: "pipe", env: merged as Record<string, string>,
  });
  const out = proc.stdout.toString() + "\n" + proc.stderr.toString();
  expect(proc.exitCode).toBe(1);
  expect(out).toContain("ENV_MISSING");
  expect(out).toContain("TEST_EMDASH_FOOTER_LABEL");
  expect(out).not.toContain(FOOTER_VALUE);
}, 60000);

test("BRAND_FILE_MISSING for a missing logo", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "BRAND_FILE_MISSING");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("BRAND_FILE_MISSING");
  expect(out).toContain("logo.svg");
}, 60000);

test("DATA_IMPORT_REMAINS for an unknown src/data import", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "DATA_IMPORT_REMAINS");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("DATA_IMPORT_REMAINS");
  expect(out).toContain("Badge.astro");
}, 60000);

test("MIDDLEWARE_EXISTS for a hand-written middleware", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "MIDDLEWARE_EXISTS");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("MIDDLEWARE_EXISTS");
  expect(out).toContain("src/middleware.ts");
}, 60000);

test("shared .spec registry resolves without --registry (F2)", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  // Production-shaped layout: config under .spec/workspaces/<ws>/infrastructure/,
  // registry only at .spec/shared/infrastructure/deploy-accounts.yaml.
  const specRoot = path.join(path.dirname(projectDir), "specroot");
  const configDir = path.join(specRoot, ".spec", "workspaces", "w1", "infrastructure");
  const sharedDir = path.join(specRoot, ".spec", "shared", "infrastructure");
  await mkdir(configDir, { recursive: true });
  await mkdir(sharedDir, { recursive: true });
  await cp(path.join(projectDir, "inputs", "deploy.yaml"), path.join(configDir, "deploy.yaml"));
  const registry = JSON.parse(readFileSync(path.join(projectDir, "inputs", "deploy-registry.json"), "utf8")) as unknown;
  await writeFile(path.join(sharedDir, "deploy-accounts.yaml"), dump(registry));
  const { exitCode, out } = runWriteProfile([
    "--project", projectDir,
    "--deploy-config", path.join(configDir, "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(out).not.toContain("INVALID_CONFIG");
  expect(exitCode).toBe(0);
}, 120000);

test("explicit --registry still wins over the shared fallback (F2)", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const specRoot = path.join(path.dirname(projectDir), "specroot");
  const configDir = path.join(specRoot, ".spec", "workspaces", "w1", "infrastructure");
  const sharedDir = path.join(specRoot, ".spec", "shared", "infrastructure");
  await mkdir(configDir, { recursive: true });
  await mkdir(sharedDir, { recursive: true });
  await cp(path.join(projectDir, "inputs", "deploy.yaml"), path.join(configDir, "deploy.yaml"));
  // Shared fallback resolves to a registry that lacks the account; the explicit
  // sibling fixture registry must be used instead.
  await writeFile(path.join(sharedDir, "deploy-accounts.yaml"), dump({ _schema_version: "1.0.0", accounts: [] }));
  const { exitCode, out } = runWriteProfile([
    "--project", projectDir,
    "--deploy-config", path.join(configDir, "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(out).not.toContain("INVALID_CONFIG");
  expect(exitCode).toBe(0);
}, 120000);

test("rerunning on converted output succeeds (F9)", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const first = runStdout(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  const middleware = readFileSync(path.join(projectDir, "src", "middleware.ts"), "utf8");
  expect(middleware).toContain("generated by dev-build-emdash write-profile");
  expect(existsSync(path.join(projectDir, "dist"))).toBe(false);
  expect(existsSync(path.join(projectDir, "dist-static", "index.html"))).toBe(true);
  const layoutAfterFirst = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  const second = runStdout(baseArgs(projectDir));
  expect(second.stderr).toBe("");
  expect(second.exitCode).toBe(0);
  expect(second.stdout).toContain("write-profile: ok");
  const layoutAfterSecond = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layoutAfterSecond).toEqual(layoutAfterFirst);
  expect(readFileSync(path.join(projectDir, "src", "middleware.ts"), "utf8")).toContain("generated by dev-build-emdash write-profile");
  expect(existsSync(path.join(projectDir, "dist-static", "index.html"))).toBe(true);
  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain("siteName: 'Fixture Site'");
  expect(layoutAfterSecond).toContain('lang = "hr"');
}, 120000);

test("kit layout ships no tracking; converted layout preserves approved markup (F4)", async () => {
  const pattern = readFileSync(path.join(HERE, "..", "..", "dev-build-astro", "kit", "emdash", "pattern-emdash-layout.astro"), "utf8");
  expect(pattern).not.toContain("granted");
  expect(pattern).not.toContain("googletagmanager");
  expect(pattern).not.toContain("gtm.js");
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { exitCode } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  // Deny-first consent defaults and the CMP grant path from the fixture's
  // approved build, carried verbatim — not a kit-invented granted default.
  expect(layout).toContain("'analytics_storage': 'denied'");
  expect(layout).not.toContain("'analytics_storage': 'granted'");
  expect(layout).toContain("consent_update");
  expect(layout).toContain("gtag('consent', 'update', ev.detail)");
  expect(layout).toContain("gtm.start");
  expect(layout).toContain("event:'gtm.js'");
  expect(layout).toContain("GTM-FIXT01");
  expect(layout).toContain("/gtm.js?id=GTM-FIXT01");
  expect(layout).toContain("googletagmanager.com/ns.html?id=GTM-FIXT01");
  // external_cmp carries no banner controls; the banner slot stays empty.
  expect(layout).toContain('const ANALYTICS_BANNER: string = ""');
}, 120000);

// headers-single-writer criterion 5, widened by emdash-header-parity: the
// EmDash map keeps accepting reserved names (the static render refuses them,
// the Worker wrapper sets them after the map so they can never undo CSP or
// preview noindex); baseline keys replace their baseline value, other keys
// are added, and write-order matches the static _headers order.
test("security.headers entries merge into the baseline map, including x-robots-tag", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const analyticsPath = path.join(projectDir, "inputs", "analytics-config.yaml");
  await writeFile(analyticsPath, readFileSync(analyticsPath, "utf8") + "  headers:\n    x-frame-options: SAMEORIGIN\n    strict-transport-security: max-age=0\n    x-robots-tag: noindex\n");
  const { exitCode, stderr } = runStdout(baseArgs(projectDir));
  expect(exitCode, stderr).toBe(0);
  const written = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "security-headers.json"), "utf8")) as Record<string, string>;
  expect(written).toEqual({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Strict-Transport-Security": "max-age=0",
    "x-robots-tag": "noindex",
  });
}, 120000);

// emdash-header-parity design: deploy config worker.canonical_host is a
// required non-empty string; a deploy config without it halts the run.
test("a deploy config without worker.canonical_host halts INVALID_CONFIG", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const deployPath = path.join(projectDir, "inputs", "deploy.yaml");
  await writeFile(
    deployPath,
    readFileSync(deployPath, "utf8").replace("  canonical_host: fixture-static.test\n", ""),
  );
  const { exitCode, stderr } = runStdout(baseArgs(projectDir));
  expect(exitCode, stderr).toBe(1);
  expect(stderr).toContain("INVALID_CONFIG");
  expect(stderr).toContain("canonical_host");
}, 120000);

test("a malformed security.headers map halts INVALID_CONFIG", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const analyticsPath = path.join(projectDir, "inputs", "analytics-config.yaml");
  await writeFile(analyticsPath, readFileSync(analyticsPath, "utf8") + "  headers:\n    - x-frame-options\n");
  const { exitCode, stderr } = runStdout(baseArgs(projectDir));
  expect(exitCode, stderr).toBe(1);
  expect(stderr).toContain("INVALID_CONFIG");
}, 120000);

// convert-route-families: SSR families are kept, classification findings
// refuse unfit conversions, kept static routes adapt only when mapped, and
// the staging backstop survives a deliberately broken classification.

test("route-families keeps an SSR family route byte-unchanged with no collection", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "SSR_FAMILY");
  const shopBefore = readFileSync(path.join(projectDir, "src", "pages", "shop", "[slug].astro"), "utf8");
  const { exitCode, stdout, stderr } = runStdout(baseArgs(projectDir));
  expect(stderr).toBe("");
  expect(exitCode).toBe(0);
  expect(stdout).not.toContain("wrote: " + path.join("src", "pages", "shop", "[slug].astro"));
  expect(readFileSync(path.join(projectDir, "src", "pages", "shop", "[slug].astro"), "utf8")).toBe(shopBefore);
  const config = readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8");
  expect(config).toContain("'/locations/[slug]'");
  expect(config).not.toContain("'/shop/[slug]'");
  // criterion 5: the collection family entry route still equals the kit
  // pattern with the collection slug filled and the static origin pinned.
  const kitEntry = readFileSync(path.join(HERE, "..", "..", "dev-build-astro", "kit", "emdash", "pattern-emdash-entry-route.astro"), "utf8");
  const expectedEntry = kitEntry
    .replaceAll("siteUrl: Astro.site?.origin", "siteUrl: 'https://fixture-static.test'")
    .replaceAll("[COLLECTION]", "locations");
  expect(readFileSync(path.join(projectDir, "src", "pages", "locations", "[slug].astro"), "utf8")).toBe(expectedEntry);
  const writtenPaths = computeWrittenPaths(projectDir);
  expect(writtenPaths).toContain("src/pages/locations/[slug].astro");
  expect(writtenPaths).not.toContain("src/pages/shop/[slug].astro");
  const families = scanRouteFamilies(
    projectDir,
    path.join(projectDir, "inputs", "composition-maps"),
    null,
  );
  expect(families.families.find((f) => f.dir === "shop")?.kind).toBe("kept_ssr");
  expect(families.findings).toEqual([]);
}, 120000);

test("route-families refuses a templated SSR family before any write", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "SSR_FAMILY_TEMPLATED");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("SSR_FAMILY_TEMPLATED");
  expect(out).toContain("shop");
  expect(out).toContain("templates/shop.json");
  expect(out).toContain("STATIC_FAMILY_NO_TEMPLATE");
  expect(out).toContain("press");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-families flags a static family without template and a template without route", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "STATIC_FAMILY_NO_TEMPLATE");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("STATIC_FAMILY_NO_TEMPLATE");
  expect(out).toContain("press");
  expect(out).toContain("TEMPLATE_NO_ROUTE");
  expect(out).toContain("stores");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-families refuses a site-owned SSR root slug route", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "SSR_ROOT_SLUG");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("ROUTE_OVERWRITES_SSR");
  expect(out).toContain("src/pages/[slug].astro");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-families refuses an offer slug colliding with a site page", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "OFFER_URL_TAKEN");
  await cp(path.join(LANDING, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
  await cp(path.join(LANDING, "public", "offers"), path.join(projectDir, "public", "offers"), { recursive: true });
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile([...baseArgs(projectDir), "--offer-slug", "spring-sale"]);
  expect(exitCode).toBe(1);
  expect(out).toContain("OFFER_URL_TAKEN");
  expect(out).toContain("spring-sale");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-families adapts a kept static route listed in .page-map.json", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "KEPT_ROUTE_ADAPTED");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const team = readFileSync(path.join(projectDir, "src", "pages", "team.astro"), "utf8");
  expect(team).toContain("<BaseLayout seo={seo}");
  expect(team).toContain("data/shared/navigation.json");
}, 120000);

test("route-families flags kept routes that are unadapted or unmapped", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "KEPT_ROUTE_DROPPED");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("KEPT_ROUTE_IMPORT_DROPPED");
  expect(out).toContain("src/pages/legacy.astro");
  expect(out).toContain("src/pages/hidden.astro");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-families staging refuses an SSR write when classification is broken", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "SSR_FAMILY");
  const preload = path.join(HERE, "preload", "ssr-family-as-collection.ts");
  const proc = Bun.spawnSync([process.execPath, "--preload", preload, SCRIPT, ...baseArgs(projectDir)], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  const out = proc.stdout.toString() + "\n" + proc.stderr.toString();
  expect(proc.exitCode).toBe(1);
  expect(out).toContain("SSR_WRITE_REFUSED");
  expect(out).toContain("src/pages/shop/[slug].astro");
  const shopSource = readFileSync(path.join(NEG, "SSR_FAMILY", "files", "src", "pages", "shop", "[slug].astro"), "utf8");
  expect(readFileSync(path.join(projectDir, "src", "pages", "shop", "[slug].astro"), "utf8")).toBe(shopSource);
  expect(existsSync(path.join(projectDir, "src", "middleware.ts"))).toBe(false);
}, 60000);

// emdash-routes criterion 1: on a rule-built site the three findings fire
// from composition membership plus .page-map.json bindings, not family dirs.

test("route-buckets refuses a templated SSR rest route before any write", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  await applyNegative(projectDir, "ROOT_SSR_FAMILY_TEMPLATED");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("SSR_FAMILY_TEMPLATED");
  expect(out).toContain("[...service].astro");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-buckets flags a rest route bound to members of no template family", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  await applyNegative(projectDir, "ROOT_STATIC_FAMILY_NO_TEMPLATE");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("STATIC_FAMILY_NO_TEMPLATE");
  expect(out).toContain("[...press].astro");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-buckets flags a template with no member bound in .page-map.json", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  await applyNegative(projectDir, "ROOT_TEMPLATE_NO_ROUTE");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("TEMPLATE_NO_ROUTE");
  expect(out).toContain("templates/blog.json");
  // The bound service families must not fire the same finding: their
  // pages[] members are bound in .page-map.json.
  expect(out).not.toContain("TEMPLATE_NO_ROUTE inputs/composition-maps/templates/service.json");
  expect(out).not.toContain("TEMPLATE_NO_ROUTE inputs/composition-maps/templates/service-location.json");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("route-buckets refuses an SSR rest route it cannot prerender beside the handler", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  await applyNegative(projectDir, "ROOT_SSR_REST_CONFLICT");
  const before = await hashTree(projectDir);
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("SSR_REST_ROUTE_CONFLICT");
  expect(out).toContain("[...product].astro");
  expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
}, 60000);

test("conversion materializes the compiled Worker policy and exports its path", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const writer: string = path.resolve(HERE, "../../_shared/libraries/csp/scripts/write-policy.ts");
  const policyRun = Bun.spawnSync([process.execPath, writer, "--project", projectDir,
    "--analytics", "inputs/analytics-config.yaml"],
    { stdout: "pipe", stderr: "pipe" });
  expect(policyRun.exitCode).toBe(0);
  const policy: string = readFileSync(path.join(projectDir, "csp-policy.json"), "utf8");
  const converted: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(converted.exitCode, converted.out).toBe(0);
  const workerPolicy: string = path.join("src", "emdash", "csp-policy.json");
  expect(existsSync(path.join(projectDir, workerPolicy))).toBe(true);
  expect(readFileSync(path.join(projectDir, workerPolicy), "utf8")).toBe(policy);
  expect(computeWrittenPaths(projectDir)).toContain(workerPolicy.split(path.sep).join("/"));
  // emdash-header-parity criterion 7: the written-files list and receipt
  // carry the generated canonical host file beside security-headers.json.
  const hostRel: string = path.join("src", "emdash", "canonical-host.json").split(path.sep).join("/");
  expect(computeWrittenPaths(projectDir)).toContain(hostRel);
}, 120000);

test("rerunning conversion accepts a Worker policy refreshed by the CSP writer", async () => {
  const projectDir: string = await copyFixture("fixture", os.tmpdir());
  try {
    const first: RunResult = runWriteProfile(baseArgs(projectDir));
    expect(first.exitCode, first.out).toBe(0);

    const workerPolicyPath: string = path.join(projectDir, "src", "emdash", "csp-policy.json");
    const previous: string = readFileSync(workerPolicyPath, "utf8");
    const fontNote: string = path.resolve(HERE, "../../dev-build-astro/scripts/fixtures/font-delivery/hosted-kit/font-delivery.json");
    await cp(fontNote, path.join(projectDir, "font-delivery.json"));
    const writer: string = path.resolve(HERE, "../../_shared/libraries/csp/scripts/write-policy.ts");
    const refreshed: Bun.SyncSubprocess<"pipe", "pipe"> = Bun.spawnSync([process.execPath, writer, "--project", projectDir,
      "--analytics", "inputs/analytics-config.yaml"], { stdout: "pipe", stderr: "pipe" });
    expect(refreshed.exitCode, refreshed.stderr.toString()).toBe(0);
    const policy: string = readFileSync(path.join(projectDir, "csp-policy.json"), "utf8");
    expect(policy).not.toBe(previous);
    expect(readFileSync(workerPolicyPath, "utf8")).toBe(policy);

    const second: RunResult = runWriteProfile(baseArgs(projectDir));
    expect(second.exitCode, second.out).toBe(0);
    expect(readFileSync(workerPolicyPath, "utf8")).toBe(policy);
  } finally {
    await rm(path.dirname(projectDir), { recursive: true, force: true });
  }
}, 120000);

test("two components under one registry key refuse conversion before any write", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "ROLE_COMPONENT_FORK");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(1);
  expect(out).toContain("CONVERT_UNFIT");
  expect(out).toContain("ROLE_COMPONENT_FORK");
  expect(out).toContain("body-prose");
  expect(out).toContain("comp-section-body");
  expect(out).toContain("comp-split-body");
  expect(existsSync(path.join(projectDir, "src", "middleware.ts"))).toBe(false);
}, 60000);

test("malformed project row fields refuse conversion before any write", async (): Promise<void> => {
  const row = {
    role: "promo-banner",
    blockType: "promo-banner",
    pageFields: null,
    fields: [{ name: "blocks", type: "repeater", required: false, items: [null] }],
  };
  const invalidRows: readonly object[] = [
    row,
    { ...row, fields: [{ name: "blocks", type: "repeater", required: false, items: [{ type: "text", required: true }] }] },
    { ...row, fields: [{ name: "blocks", type: "repeater", required: false, items: [{ name: "title", type: "bogus", required: true }] }] },
    { ...row, fields: [{ name: "blocks", type: "repeater", required: false, items: [{ name: "title", type: "text", required: "false" }] }] },
    { ...row, fields: [{ name: "blocks", type: "repeater", required: false, items: [{ name: "title", type: "text", required: true, markdown: false }] }] },
    { ...row, fields: [{ name: "heading", type: "text", required: "false" }] },
    { ...row, fields: [{ name: "heading", type: "text" }] },
    { ...row, fields: [{ name: "heading", type: "text", required: false, markdown: false }] },
    { ...row, fields: [{ name: "", type: "text", required: false }] },
    { ...row, pageFields: [42], fields: [] },
  ];
  for (const invalidRow of invalidRows) {
    const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
    await writeFile(path.join(projectDir, "inputs", "composition-maps", "block-map.project.json"), JSON.stringify([invalidRow]));
    const before: Map<string, string> = await hashTree(projectDir);
    const result: RunResult = runWriteProfile(baseArgs(projectDir));
    expect(result.exitCode).toBe(1);
    expect(result.out).toContain("CONVERT_UNFIT");
    expect(result.out).toContain("BLOCK_MAP_INVALID");
    expect(result.out).toContain("block-map.project.json");
    expect(result.out).toContain("promo-banner");
    expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
  }
}, 60000);

test("route-families repair B-F1 reruns its own offer routes and still rejects changed output", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await cp(path.join(LANDING, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
  await cp(path.join(LANDING, "public", "offers"), path.join(projectDir, "public", "offers"), { recursive: true });
  const args: string[] = [...baseArgs(projectDir), "--offer-slug", "spring-sale"];
  expect(runWriteProfile(args).exitCode).toBe(0);
  const second: RunResult = runWriteProfile(args);
  expect(second.out).not.toContain("OFFER_URL_TAKEN");
  expect(second.exitCode).toBe(0);
  const offerRoute: string = path.join(projectDir, "src", "pages", "spring-sale.astro");
  await writeFile(offerRoute, readFileSync(offerRoute, "utf8") + "\n<p>Edited offer</p>\n");
  const changed: RunResult = runWriteProfile(args);
  expect(changed.exitCode).toBe(1);
  expect(changed.out).toContain("GENERATED_FILE_CHANGED");
}, 120000);


// convert-fit-parity criteria 2 and 5: every static route's ld+json blocks
// are captured into the layout's route map verbatim and the shared
// common-markup extraction carries no ld+json element, so a block present
// on every page is still emitted exactly once per route. Under the
// SITE_GRAPH paste the shared block was captured once for the whole site
// (and would also land in ANALYTICS_HEAD).
test("a JSON-LD block on every static page lands once per route in the layout map", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const shared = JSON.stringify({ "@type": "Organization", "name": "Fixture Site", "@id": "https://fixture-static.test/#org" });
  stampJsonLd(projectDir, {
    "index.html": [shared],
    "404.html": [shared],
    "about.html": [shared],
    "categories/widgets.html": [shared],
    "locations/north-town.html": [shared],
    "locations/south-ville.html": [shared],
    "products/widget-a.html": [shared],
  });
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode, out).toBe(0);
  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layout).not.toContain("SITE_GRAPH");
  expect(layout).not.toContain("[JSON_LD_GRAPH]");
  expect((layout.split("Fixture Site").length - 1)).toBe(7);
  // The shared block never entered the common ANALYTICS_* captures; only the
  // per-route emission element renders ld+json (the pattern's comments also
  // mention it, so the check targets the captured string literals).
  for (const name of ["ANALYTICS_HEAD", "ANALYTICS_BODY", "ANALYTICS_BANNER"]) {
    const captured = new RegExp("const " + name + ': string = "([\\s\\S]*?)"').exec(layout)?.[1] ?? "";
    expect(captured).not.toContain("application/ld+json");
  }
  expect(layout).not.toContain('<script type="application/ld+json">{');
}, 120000);

test("JSON-LD price range from a built business page is preserved verbatim", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const source: string = readFileSync(path.resolve(HERE, "../../../workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html"), "utf8");
  const block: string = parse(source).querySelector('script[type="application/ld+json"]')!.innerHTML;
  const staticHome: string = path.join(projectDir, "dist", "index.html");
  await writeFile(staticHome, readFileSync(staticHome, "utf8").replace("</head>", () => '<script type="application/ld+json">' + block + "</script></head>"));
  const result: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(result.exitCode, result.out).toBe(0);
  const layout: string = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layout).toContain(JSON.stringify(block));
}, 120000);

// convert-fit-parity criterion 5 (first-found selection deleted) and the
// layout side of criterion 3: with no ld+json in the static output the map
// is empty, and a block living only under src/ (which the deleted
// findJsonLdGraph used to pick) never reaches the layout.
test("no static JSON-LD emits no blocks and src-only JSON-LD is not picked", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const srcOnly = JSON.stringify({ "@type": "FAQPage", "name": "SRC-ONLY-MARKER-should-not-appear" });
  const pagePath = path.join(projectDir, "src", "pages", "index.astro");
  await writeFile(pagePath, readFileSync(pagePath, "utf8")
    + '\n<script type="application/ld+json">' + srcOnly + "</script>\n");
  const { exitCode, out } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode, out).toBe(0);
  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  expect(layout).not.toContain("SITE_GRAPH");
  expect(layout).not.toContain("[JSON_LD_GRAPH]");
  expect(layout).not.toContain("SRC-ONLY-MARKER-should-not-appear");
  expect(layout).not.toContain('"/":');
}, 120000);

// convert-fit-parity criterion 8: the kit contract text describes the route
// map, not a pasted site graph.
test("the kit layout contract text describes the route map", () => {
  const pattern = readFileSync(path.join(HERE, "..", "..", "dev-build-astro", "kit", "emdash", "pattern-emdash-layout.astro"), "utf8");
  const quickref = readFileSync(path.join(HERE, "..", "..", "dev-build-astro", "kit", "quickref.md"), "utf8");
  expect(pattern).not.toContain("SITE_GRAPH");
  expect(pattern).not.toContain("[JSON_LD_GRAPH]");
  expect(quickref).not.toContain("SITE_GRAPH");
});

test("route-families repair A-F2 reruns an adapted kept static route", async () => {
  const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
  await applyNegative(projectDir, "KEPT_ROUTE_ADAPTED");
  const first: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(first.exitCode).toBe(0);
  const route: string = path.join(projectDir, "src", "pages", "team.astro");
  const converted: string = readFileSync(route, "utf8");
  expect(converted).toContain("data/shared/navigation.json");
  const second: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(second.out).not.toContain("DATA_IMPORT_REMAINS");
  expect(second.exitCode).toBe(0);
  expect(readFileSync(route, "utf8")).toBe(converted);
  await writeFile(route, converted + "\n<p>Changed kept route</p>\n");
  const changed: RunResult = runWriteProfile(baseArgs(projectDir));
  expect(changed.exitCode).toBe(1);
  expect(changed.out).toContain("GENERATED_FILE_CHANGED");
}, 120000);


test("route-families repair B-F2 refuses route-local cart components before writes", async () => {
  for (const rel of ["src/pages/[slug].astro", "src/pages/locations/[slug].astro"]) {
    const projectDir: string = trackScratch(await copyFixture("fixture", os.tmpdir()));
    await cp(
      path.join(NEG, "REPLACED_FILE_EXTRA", "files", "src", "components", "CartDrawer.astro"),
      path.join(projectDir, "src", "components", "CartDrawer.astro"),
    );
    const file: string = path.join(projectDir, rel);
    const componentImport: string = path.relative(path.dirname(file), path.join(projectDir, "src", "components", "CartDrawer.astro"));
    const original: string = existsSync(file)
      ? readFileSync(file, "utf8")
      : readFileSync(path.join(projectDir, "src", "pages", "about.astro"), "utf8");
    await writeFile(file, original.replace("---", "---\nimport CartDrawer from " + JSON.stringify(componentImport) + ";") + "\n<CartDrawer />\n");
    const before: Map<string, string> = await hashTree(projectDir);
    const result: RunResult = runWriteProfile(baseArgs(projectDir));
    expect(result.exitCode).toBe(1);
    expect(result.out).toContain("REPLACED_FILE_EXTRA " + rel);
    expect(result.out).toContain("CartDrawer.astro");
    expect(treeEqual(before, await hashTree(projectDir))).toBe(true);
  }
}, 120000);

// production-compare criterion 3: the layout capture skips the scripts Astro
// emits itself — type="module" scripts and the island runtime/loader stubs —
// while the hand-written analytics scripts carry verbatim. The rebuilt fixture
// dist carries all forms, so the input side is proven first.
test("converted layout omits astro's own scripts but keeps analytics verbatim", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { exitCode } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);

  // input side: the rebuilt static build carries the forms under test
  const staticIndex = readFileSync(path.join(projectDir, "dist-static", "index.html"), "utf8");
  expect(staticIndex).toContain('<script type="module"');
  expect(staticIndex).toContain('customElements.define("astro-island"');

  const layout = readFileSync(path.join(projectDir, "src", "layouts", "BaseLayout.astro"), "utf8");
  // output side: astro's own scripts must not be captured into the layout
  expect(layout).not.toContain('type=\\"module\\"');
  expect(layout).not.toContain("customElements.define");
  expect(layout).not.toContain("(self.Astro||(self.Astro={}))");
  // guard against over-skipping: the gtm/consent analytics scripts survive
  expect(layout).toContain("gtm.start");
  expect(layout).toContain("GTM-FIXT01");
  expect(layout).toContain("consent_update");
}, 120000);

// production-compare criterion 4 package merge: baseline tailwind is written
// only when the dependency is absent; a project's own version is kept.
test("package merge writes baseline tailwind when absent", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  // strip the fixture's own tailwind deps so the merge must supply baseline
  const pkgPath = path.join(projectDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  delete pkg.dependencies["tailwindcss"];
  delete pkg.dependencies["@tailwindcss/vite"];
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  const { exitCode } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const merged = JSON.parse(readFileSync(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  expect(merged.dependencies["tailwindcss"]).toBe("4.3.3");
  expect(merged.dependencies["@tailwindcss/vite"]).toBe("4.3.3");
}, 120000);

test("package merge keeps project's own tailwind version", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const pkgPath = path.join(projectDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  pkg.dependencies["tailwindcss"] = "4.3.2";
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  const { exitCode } = runWriteProfile(baseArgs(projectDir));
  expect(exitCode).toBe(0);
  const merged = JSON.parse(readFileSync(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  expect(merged.dependencies["tailwindcss"]).toBe("4.3.2");
}, 120000);
