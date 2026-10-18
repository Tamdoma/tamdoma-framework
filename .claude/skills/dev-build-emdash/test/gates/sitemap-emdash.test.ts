import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE = fileURLToPath(new URL("../../../dev-build-astro/scripts/verify-sitemap.js", import.meta.url));
const PASS = fileURLToPath(new URL("./fixtures/sitemap-emdash/pass", import.meta.url));

function scratchCopy(): string {
  const dir = mkdtempSync(join(tmpdir(), "sitemap-emdash-"));
  cpSync(PASS, dir, { recursive: true });
  return dir;
}

function runGate(project: string, extraArgs: string[] = []): { status: number | null; stderr: string; stdout: string } {
  const result = spawnSync(process.execPath, [GATE, project, "--dist-root", join(project, "dist-emdash"), "--runtime", "emdash", ...extraArgs], {
    encoding: "utf8",
  });
  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
}

test("emdash sitemap passes on the flat urlset with matching counts and 404 collection routes", () => {
  const project = scratchCopy();
  try {
    const result = runGate(project);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("sitemap-shape: ok");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("one entry removed fails SITEMAP_COLLECTION_COUNT_MISMATCH", () => {
  const project = scratchCopy();
  try {
    const sitemapPath = join(project, "dist-emdash", "sitemap.xml");
    writeFileSync(sitemapPath, readFileSync(sitemapPath, "utf8").replace("  <url><loc>http://127.0.0.1:9999/about</loc></url>\n", ""));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_COLLECTION_COUNT_MISMATCH:pages:expected=2:actual=1");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("static route removed fails SITEMAP_COLLECTION_COUNT_MISMATCH on the static bucket", () => {
  const project = scratchCopy();
  try {
    const sitemapPath = join(project, "dist-emdash", "sitemap.xml");
    writeFileSync(
      sitemapPath,
      readFileSync(sitemapPath, "utf8").replace("  <url><loc>http://127.0.0.1:9999/products/widget</loc></url>\n", ""),
    );
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_COLLECTION_COUNT_MISMATCH:static:expected=1:actual=0");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("empty collection route returning 200 fails SITEMAP_COLLECTION_ROUTE_SERVED", () => {
  const project = scratchCopy();
  try {
    const manifestPath = join(project, "dist-emdash", ".crawl-manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    for (const entry of manifest) {
      if (entry.route === "/sitemap-blog.xml") entry.status = 200;
    }
    writeFileSync(manifestPath, JSON.stringify(manifest));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_COLLECTION_ROUTE_SERVED:/sitemap-blog.xml:status=200");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("missing flat sitemap fails SITEMAP_MISSING", () => {
  const project = scratchCopy();
  try {
    rmSync(join(project, "dist-emdash", "sitemap.xml"));
    writeFileSync(join(project, "dist-emdash", "sitemap-index.xml"), "<sitemapindex/>");
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_MISSING:");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
