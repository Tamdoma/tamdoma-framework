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

// static-head-and-urls: the SITEMAP_COLLECTION_COUNT_MISMATCH cases are
// retired with 7a — the emdash branch takes its indexable route set from
// expectedPages over dist-emdash instead of per-collection counts. A
// missing entry fails SITEMAP_MISSING_ROUTE; a listed noindex page fails
// SITEMAP_NOINDEX_LISTED.
test("one entry removed fails SITEMAP_MISSING_ROUTE naming the pathname", () => {
  const project = scratchCopy();
  try {
    const sitemapPath = join(project, "dist-emdash", "sitemap.xml");
    writeFileSync(sitemapPath, readFileSync(sitemapPath, "utf8").replace("  <url><loc>https://fixture-static.test/about</loc></url>\n", ""));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_MISSING_ROUTE:/about");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("static route removed fails SITEMAP_MISSING_ROUTE naming the pathname", () => {
  const project = scratchCopy();
  try {
    const sitemapPath = join(project, "dist-emdash", "sitemap.xml");
    writeFileSync(
      sitemapPath,
      readFileSync(sitemapPath, "utf8").replace("  <url><loc>https://fixture-static.test/products/widget</loc></url>\n", ""),
    );
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_MISSING_ROUTE:/products/widget");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

// criterion 3's gate half: a noindex page listed in the sitemap fails
// SITEMAP_NOINDEX_LISTED because the static build records the same page
// noindex. The /about html carries no robots meta in the pass fixture; this
// case adds it, so expectedPages counts /about noindex.
test("a noindex page listed in the sitemap fails SITEMAP_NOINDEX_LISTED", () => {
  const project = scratchCopy();
  try {
    const page = join(project, "dist-emdash", "about.html");
    const html = readFileSync(page, "utf8");
    writeFileSync(page, html.replace("</title>", '</title><meta name="robots" content="noindex">'));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SITEMAP_NOINDEX_LISTED:/about");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

// social-preview-card criterion 9: the EmDash sitemap-shape branch runs the
// shared social-image check against dist-emdash HTML pages with URL identity
// from the approved static origin (dist-static), not the crawl transport
// origin recorded in dist-emdash/.build-origin.json.
test("social tag missing fails SOCIAL_TAG_MISSING naming page and tag", () => {
  const project = scratchCopy();
  try {
    const page = join(project, "dist-emdash", "about.html");
    const html = readFileSync(page, "utf8");
    writeFileSync(page, html.replace(/<meta property="og:image"[^>]*><meta name="twitter:image"[^>]*>/, ""));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_TAG_MISSING");
    expect(result.stderr).toContain("/about");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("social tag relative URL fails SOCIAL_TAG_ABSOLUTE", () => {
  const project = scratchCopy();
  try {
    const page = join(project, "dist-emdash", "about.html");
    const html = readFileSync(page, "utf8");
    writeFileSync(page, html.replace(/https:\/\/fixture-static\.test\/og-image\.jpg/g, "/og-image.jpg"));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_TAG_ABSOLUTE");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("og/twitter tag mismatch fails SOCIAL_TAG_MISMATCH", () => {
  const project = scratchCopy();
  try {
    const page = join(project, "dist-emdash", "about.html");
    const html = readFileSync(page, "utf8");
    writeFileSync(page, html.replace('<meta name="twitter:image" content="https://fixture-static.test/og-image.jpg">', '<meta name="twitter:image" content="https://fixture-static.test/other-card.png">'));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_TAG_MISMATCH");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("social tag on another host fails SOCIAL_TAG_REMOTE", () => {
  const project = scratchCopy();
  try {
    const page = join(project, "dist-emdash", "about.html");
    const html = readFileSync(page, "utf8");
    writeFileSync(page, html.replace(/fixture-static\.test\/og-image\.jpg/g, "cdn.otherhost.com/og-image.jpg"));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_TAG_REMOTE");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("captured image bytes missing fails SOCIAL_IMAGE_MISSING", () => {
  const project = scratchCopy();
  try {
    rmSync(join(project, "dist-emdash", "og-image.jpg"));
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_IMAGE_MISSING");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("captured image bytes that are not JPEG/PNG fails SOCIAL_IMAGE_FORMAT", () => {
  const project = scratchCopy();
  try {
    writeFileSync(join(project, "dist-emdash", "og-image.jpg"), "<html><body>not an image</body></html>");
    const result = runGate(project);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SOCIAL_IMAGE_");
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
