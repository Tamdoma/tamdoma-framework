#!/usr/bin/env bun
/**
 * run-fixtures.ts — drives every unchanged-output fixture dir and asserts the
 * gate verdict (AC7). Usage: bun run-fixtures.ts [--artifacts <dir>]
 *
 * Fixture modes (expect.json):
 *   compare        live/{dist,routes.json?} vs candidate/dist through captureSite
 *                  + compareSites; expects { pass, notBuilt? }.
 *   url-equality   serves live/dist on a local port and asserts a baseUrl
 *                  capture equals the distDir capture route by route.
 *   build-at-commit builds a tiny fixture repo at two commits via buildAtCommit.
 *
 * Each compare run writes unchanged-output.json under the artifacts dir
 * (.temp/unchanged-output-fixtures/<case>/ by default).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { load } from "js-yaml";
import {
  buildAtCommit,
  captureSite,
  compareSites,
  discardBuildTree,
  serveDistDir,
  type DeclaredAdditions,
  type SiteCapture,
} from "../../../scripts/libraries/unchanged-output";

const FIXTURES = import.meta.dir;
const REPO_ROOT = path.resolve(FIXTURES, "..", "..", "..", "..", "..", "..");

type OffersFile = {
  offers?: Array<{
    routes?: string[];
    optional_routes?: string[];
    folders?: string[];
    sitemap_urls?: string[];
    form_entries?: string[];
  }>;
};

const readDeclared = (fixtureDir: string): DeclaredAdditions => {
  const file = path.join(fixtureDir, "offers.yaml");
  if (!existsSync(file)) return { routes: [], folders: [], sitemapUrls: [], formEntries: [] };
  const parsed = load(readFileSync(file, "utf8")) as OffersFile;
  return (parsed.offers ?? []).reduce<DeclaredAdditions>(
    (acc, offer) => ({
      routes: [...acc.routes, ...(offer.routes ?? []), ...(offer.optional_routes ?? [])],
      folders: [...acc.folders, ...(offer.folders ?? [])],
      sitemapUrls: [...acc.sitemapUrls, ...(offer.sitemap_urls ?? [])],
      formEntries: [...acc.formEntries, ...(offer.form_entries ?? [])],
    }),
    { routes: [], folders: [], sitemapUrls: [], formEntries: [] },
  );
};

const captureLive = async (liveDir: string): Promise<SiteCapture> => {
  const routesFile = path.join(liveDir, "routes.json");
  const distDir = path.join(liveDir, "dist");
  if (!existsSync(routesFile)) return captureSite({ distDir });
  const routes = JSON.parse(readFileSync(routesFile, "utf8")) as string[];
  const served = await serveDistDir(distDir);
  try {
    return await captureSite({ baseUrl: served.url, routes });
  } finally {
    served.close();
  }
};

const runCompare = async (name: string, dir: string, artifactsDir: string): Promise<string[]> => {
  const expected = JSON.parse(readFileSync(path.join(dir, "expect.json"), "utf8")) as {
    pass: boolean;
    notBuilt?: string[];
  };
  const live = await captureLive(path.join(dir, "live"));
  const candidate = await captureSite({ distDir: path.join(dir, "candidate", "dist") });
  const result = compareSites(live, candidate, readDeclared(dir));
  const outDir = path.join(artifactsDir, name);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, "unchanged-output.json"), JSON.stringify(result, null, 2));

  const problems: string[] = [];
  if (result.pass !== expected.pass) {
    problems.push(`expected pass=${expected.pass}, got pass=${result.pass} with diffs ${JSON.stringify(result.diffs)}`);
  }
  for (const route of expected.notBuilt ?? []) {
    if (!result.notBuilt.includes(route)) problems.push(`expected ${route} listed in notBuilt`);
  }
  return problems;
};

const runUrlEquality = async (dir: string): Promise<string[]> => {
  const distDir = path.join(dir, "live", "dist");
  const byDist = await captureSite({ distDir });
  const served = await serveDistDir(distDir);
  let byUrl: SiteCapture;
  try {
    byUrl = await captureSite({ baseUrl: served.url, routes: Object.keys(byDist.routes) });
  } finally {
    served.close();
  }
  const problems: string[] = [];
  const sameRoutes = JSON.stringify(Object.keys(byUrl.routes).sort()) === JSON.stringify(Object.keys(byDist.routes).sort());
  if (!sameRoutes) problems.push("route sets differ between url and dist capture");
  for (const route of Object.keys(byDist.routes)) {
    const d = byDist.routes[route];
    const u = byUrl.routes[route];
    if (!u) continue;
    if (d.htmlNormalized !== u.htmlNormalized) problems.push(`${route}: htmlNormalized differs`);
    const sig = (r: { url: string; sha256: string }): string => `${new URL(r.url).pathname}=${r.sha256}`;
    if (JSON.stringify(d.responses.map(sig).sort()) !== JSON.stringify(u.responses.map(sig).sort())) {
      problems.push(`${route}: response digests differ`);
    }
    if (JSON.stringify(d.formKeys) !== JSON.stringify(u.formKeys)) problems.push(`${route}: formKeys differ`);
  }
  if (JSON.stringify(byDist.sitemaps) !== JSON.stringify(byUrl.sitemaps)) problems.push("sitemaps differ");
  return problems;
};

const gitIn = (cwd: string, args: string[]): string =>
  execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();

const runBuildAtCommit = async (artifactsDir: string): Promise<string[]> => {
  const problems: string[] = [];
  const repo = path.join(artifactsDir, "build-at-commit-repo");
  rmSync(repo, { recursive: true, force: true });
  mkdirSync(path.join(repo, "src"), { recursive: true });
  writeFileSync(path.join(repo, "package.json"), JSON.stringify({ name: "fixture-build", scripts: { build: "bun emit.mjs" } }));
  writeFileSync(
    path.join(repo, "emit.mjs"),
    `import { mkdirSync, readFileSync, writeFileSync } from "node:fs";\nmkdirSync("dist", { recursive: true });\nwriteFileSync("dist/index.html", readFileSync("src/index.html", "utf8"));\n`,
  );
  writeFileSync(path.join(repo, "src", "index.html"), "<!doctype html><h1>v1</h1>\n");
  gitIn(repo, ["init", "-q"]);
  gitIn(repo, ["config", "user.email", "fixture@example.test"]);
  gitIn(repo, ["config", "user.name", "fixture"]);
  execFileSync("bun", ["install"], { cwd: repo, stdio: "ignore" });
  gitIn(repo, ["add", "-A"]);
  gitIn(repo, ["commit", "-qm", "v1"]);
  const shaV1 = gitIn(repo, ["rev-parse", "HEAD"]);
  writeFileSync(path.join(repo, "src", "index.html"), "<!doctype html><h1>v2</h1>\n");
  gitIn(repo, ["commit", "-qam", "v2"]);
  const shaV2 = gitIn(repo, ["rev-parse", "HEAD"]);

  let distV1 = "";
  let distV2 = "";
  try {
    distV1 = await buildAtCommit(repo, shaV1);
    distV2 = await buildAtCommit(repo, shaV2);
    const html1 = readFileSync(path.join(distV1, "index.html"), "utf8");
    const html2 = readFileSync(path.join(distV2, "index.html"), "utf8");
    if (!html1.includes("v1")) problems.push(`v1 dist has unexpected content: ${html1.trim()}`);
    if (!html2.includes("v2")) problems.push(`v2 dist has unexpected content: ${html2.trim()}`);
  } finally {
    if (distV1) await discardBuildTree(distV1);
    if (distV2) await discardBuildTree(distV2);
  }
  return problems;
};

const main = async (): Promise<number> => {
  const artifactsDir = process.argv.includes("--artifacts")
    ? path.resolve(process.argv[process.argv.indexOf("--artifacts") + 1])
    : path.join(REPO_ROOT, ".temp", "unchanged-output-fixtures");
  rmSync(artifactsDir, { recursive: true, force: true });
  mkdirSync(artifactsDir, { recursive: true });

  let failures = 0;
  const cases = readdirSync(FIXTURES, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  for (const name of cases) {
    const dir = path.join(FIXTURES, name);
    const expected = JSON.parse(readFileSync(path.join(dir, "expect.json"), "utf8")) as { mode: string };
    let problems: string[];
    if (expected.mode === "compare") problems = await runCompare(name, dir, artifactsDir);
    else if (expected.mode === "url-equality") problems = await runUrlEquality(dir);
    else problems = await runBuildAtCommit(artifactsDir);
    if (problems.length) {
      failures += 1;
      console.error(`[FAIL] ${name}`);
      for (const p of problems) console.error(`       ${p}`);
    } else {
      console.log(`[PASS] ${name}`);
    }
  }
  console.log(`unchanged-output fixtures: ${cases.length - failures}/${cases.length} passed; artifacts: ${artifactsDir}`);
  return failures ? 1 : 0;
};

process.exit(await main());
