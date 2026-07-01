const fs = require('fs');
const path = require('path');

const LOC_PATTERN = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
const URLSET_PATTERN = /<urlset\b[\s\S]*?<\/urlset>/gi;

function normalizePathname(pathname) {
  if (pathname === '/' || pathname === '/index.html') return '/';
  const withoutHtml = pathname.endsWith('.html') ? pathname.slice(0, -'.html'.length) : pathname;
  return withoutHtml.length > 1 && withoutHtml.endsWith('/') ? withoutHtml.slice(0, -1) : withoutHtml;
}

function expectedRoutes(records) {
  const expected = new Set();
  const noindex = new Set();

  for (const record of records) {
    const pathname = normalizePathname(record.route);
    if (pathname === '/404') continue;
    if (record.robots_content.toLowerCase().includes('noindex')) {
      noindex.add(pathname);
      continue;
    }
    expected.add(pathname);
  }

  return { expected, noindex };
}

function readUrlset(filePath, findings) {
  if (!fs.existsSync(filePath)) {
    findings.push(`SITEMAP_MISSING:${filePath}`);
    return [];
  }

  const xml = fs.readFileSync(filePath, 'utf8');
  if (xml.trim() === '') {
    findings.push(`SITEMAP_EMPTY:${filePath}`);
    return [];
  }

  const urlsets = Array.from(xml.matchAll(URLSET_PATTERN));
  if (urlsets.length !== 1) {
    findings.push(`SITEMAP_MALFORMED:${filePath}`);
    return [];
  }

  const locs = Array.from(urlsets[0][0].matchAll(LOC_PATTERN)).map((match) => match[1].trim());
  if (locs.length === 0) {
    findings.push(`SITEMAP_EMPTY_URLSET:${filePath}`);
  }

  return locs;
}

function sitemapArtifacts(distPath) {
  const names = fs.readdirSync(distPath);
  return {
    flatPath: path.join(distPath, 'sitemap.xml'),
    indexPath: path.join(distPath, 'sitemap-index.xml'),
    hasFlat: names.includes('sitemap.xml'),
    hasIndex: names.includes('sitemap-index.xml'),
    chunks: names
      .filter((name) => /^sitemap-\d+\.xml$/.test(name))
      .sort()
  };
}

module.exports = {
  LOC_PATTERN,
  URLSET_PATTERN,
  expectedRoutes,
  normalizePathname,
  readUrlset,
  sitemapArtifacts
};
