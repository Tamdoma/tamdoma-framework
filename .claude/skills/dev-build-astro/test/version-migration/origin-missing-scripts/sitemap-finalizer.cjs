const fs = require('fs');
const path = require('path');

const FINALIZER_CONTRACT_VERSION = '1.0.0';
const HEAD_SCAN_LIMIT_BYTES = 256 * 1024;
const URL_ENTRY_PATTERN = /<url\b[\s\S]*?<\/url>/gi;
const SITEMAP_ENTRY_PATTERN = /<sitemap\b[\s\S]*?<\/sitemap>/gi;

function finalizerError(code, detail) {
  return new Error(`sitemap-finalize: ${code}:${detail}`);
}

function withFinalizerPrefix(operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('sitemap-finalize:')) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`sitemap-finalize: ${message}`);
  }
}

function walkHtmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkHtmlFiles(entryPath);
    return entry.isFile() && entry.name.endsWith('.html') ? [entryPath] : [];
  });
}

function readHeadPrefix(filePath) {
  const descriptor = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(HEAD_SCAN_LIMIT_BYTES);
    const bytesRead = fs.readSync(descriptor, buffer, 0, buffer.length, 0);
    const prefix = buffer.toString('utf8', 0, bytesRead);
    const headStart = prefix.search(/<head\b[^>]*>/i);
    if (headStart < 0) return '';
    const headEndMatch = /<\/head\s*>/i.exec(prefix.slice(headStart));
    return headEndMatch === null
      ? prefix.slice(headStart)
      : prefix.slice(headStart, headStart + headEndMatch.index + headEndMatch[0].length);
  } finally {
    fs.closeSync(descriptor);
  }
}

function attributeValue(tag, attributeName) {
  const attributes = /<meta\b([\s\S]*?)\/?\s*>/i.exec(tag)?.[1] ?? '';
  const attributePattern = new RegExp(`(?:^|\\s)${attributeName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`, 'i');
  const match = attributePattern.exec(attributes);
  return match === null ? '' : (match[1] ?? match[2] ?? match[3] ?? '');
}

function robotsContent(filePath) {
  const head = readHeadPrefix(filePath);
  for (const match of head.matchAll(/<meta\b[\s\S]*?>/gi)) {
    if (attributeValue(match[0], 'name').toLowerCase() === 'robots') {
      return attributeValue(match[0], 'content');
    }
  }
  return '';
}

function routeForHtml(distDir, filePath) {
  const relative = path.relative(distDir, filePath).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return `/${relative.slice(0, -'/index.html'.length)}`;
  return `/${relative.slice(0, -'.html'.length)}`;
}

function readBuiltRouteIndexability(distDir) {
  return withFinalizerPrefix(() => {
    if (!fs.existsSync(distDir)) throw finalizerError('MISSING_DIST', distDir);
    const htmlFiles = walkHtmlFiles(distDir);
    if (htmlFiles.length === 0) throw finalizerError('EMPTY_DIST', distDir);
    return htmlFiles.map((filePath) => ({
      route: routeForHtml(distDir, filePath),
      robots_content: robotsContent(filePath),
    }))
      .sort((left, right) => left.route.localeCompare(right.route));
  });
}

function normalizePathname(pathname) {
  if (pathname === '/' || pathname === '/index.html') return '/';
  const withoutHtml = pathname.endsWith('.html') ? pathname.slice(0, -'.html'.length) : pathname;
  return withoutHtml.length > 1 && withoutHtml.endsWith('/') ? withoutHtml.slice(0, -1) : withoutHtml;
}

function noindexRoutes(records) {
  return new Set(records
    .filter((record) => record.robots_content.toLowerCase().includes('noindex'))
    .map((record) => normalizePathname(record.route)));
}

function urlBlockPathname(urlBlock) {
  const match = /<loc>\s*([^<]+?)\s*<\/loc>/i.exec(urlBlock);
  if (match === null || !URL.canParse(match[1].trim())) return null;
  return normalizePathname(new URL(match[1].trim()).pathname);
}

function replaceContainerEntries(xml, containerName, keptEntries) {
  const containerPattern = new RegExp(`(<${containerName}\\b[^>]*>)([\\s\\S]*)(<\\/${containerName}>)`, 'i');
  const container = containerPattern.exec(xml);
  if (container === null) throw finalizerError('SITEMAP_MALFORMED', `missing ${containerName}`);
  const nextBody = keptEntries.length === 0 ? '' : `\n${keptEntries.join('\n')}\n`;
  return xml.replace(container[0], () => `${container[1]}${nextBody}${container[3]}`);
}

function pruneUrlsetFile(filePath, excludedRoutes) {
  const xml = fs.readFileSync(filePath, 'utf8');
  const urlsets = xml.match(/<urlset\b[\s\S]*?<\/urlset>/gi) ?? [];
  if (urlsets.length !== 1) throw finalizerError('SITEMAP_MALFORMED', filePath);
  const entries = urlsets[0].match(URL_ENTRY_PATTERN) ?? [];
  const keptEntries = entries.filter((entry) => {
    const pathname = urlBlockPathname(entry);
    return pathname === null || !excludedRoutes.has(pathname);
  });
  if (keptEntries.length > 0 && keptEntries.length !== entries.length) {
    fs.writeFileSync(filePath, replaceContainerEntries(xml, 'urlset', keptEntries), 'utf8');
  }
  return { removed: entries.length - keptEntries.length, remaining: keptEntries.length };
}

function sitemapArtifacts(distDir) {
  const names = fs.readdirSync(distDir);
  return {
    flatPath: path.join(distDir, 'sitemap.xml'),
    indexPath: path.join(distDir, 'sitemap-index.xml'),
    hasFlat: names.includes('sitemap.xml'),
    hasIndex: names.includes('sitemap-index.xml'),
    chunks: names.filter((name) => /^sitemap-\d+\.xml$/.test(name)).sort(),
  };
}

function sitemapBlockChunkName(block) {
  const match = /<loc>\s*([^<]+?)\s*<\/loc>/i.exec(block);
  if (match === null) return null;
  const loc = match[1].trim();
  return path.posix.basename(URL.canParse(loc) ? new URL(loc).pathname : loc);
}

function pruneSitemapIndex(indexPath, removedChunks) {
  const xml = fs.readFileSync(indexPath, 'utf8');
  const indexes = xml.match(/<sitemapindex\b[\s\S]*?<\/sitemapindex>/gi) ?? [];
  if (indexes.length !== 1) throw finalizerError('SITEMAP_MALFORMED', indexPath);
  const entries = indexes[0].match(SITEMAP_ENTRY_PATTERN) ?? [];
  const keptEntries = entries.filter((entry) => {
    const chunkName = sitemapBlockChunkName(entry);
    return chunkName === null || !removedChunks.has(chunkName);
  });
  if (keptEntries.length === 0) throw finalizerError('SITEMAP_EMPTY_INDEX', indexPath);
  if (keptEntries.length !== entries.length) {
    fs.writeFileSync(indexPath, replaceContainerEntries(xml, 'sitemapindex', keptEntries), 'utf8');
  }
}

function assertSitemapArtifactShape(artifacts, distDir) {
  if (artifacts.hasFlat && (artifacts.hasIndex || artifacts.chunks.length > 0)) {
    throw finalizerError('SITEMAP_MALFORMED', 'multiple sitemap artifact shapes');
  }
  if (!artifacts.hasFlat && (!artifacts.hasIndex || artifacts.chunks.length === 0)) {
    throw finalizerError('SITEMAP_MISSING', distDir);
  }
}

function finalizeFlatSitemap(artifacts, excludedRoutes) {
  const result = pruneUrlsetFile(artifacts.flatPath, excludedRoutes);
  if (result.remaining === 0) throw finalizerError('SITEMAP_EMPTY_URLSET', artifacts.flatPath);
  return { shape: 'flat', removed: result.removed };
}

function finalizeIndexedSitemap(distDir, artifacts, excludedRoutes) {
  let removed = 0;
  const removedChunks = new Set();
  const remainingChunks = [];
  for (const chunk of artifacts.chunks) {
    const chunkPath = path.join(distDir, chunk);
    const result = pruneUrlsetFile(chunkPath, excludedRoutes);
    removed += result.removed;
    if (result.remaining === 0) {
      fs.rmSync(chunkPath);
      removedChunks.add(chunk);
    } else {
      remainingChunks.push(chunk);
    }
  }
  if (remainingChunks.length === 0) throw finalizerError('SITEMAP_EMPTY_INDEX', artifacts.indexPath);
  pruneSitemapIndex(artifacts.indexPath, removedChunks);
  if (remainingChunks.length === 1) {
    fs.renameSync(path.join(distDir, remainingChunks[0]), path.join(distDir, 'sitemap.xml'));
    fs.rmSync(artifacts.indexPath);
    return { shape: 'flat', removed };
  }
  return { shape: 'index', removed };
}

function finalizeSitemapOutput(distDir) {
  return withFinalizerPrefix(() => {
    const excludedRoutes = noindexRoutes(readBuiltRouteIndexability(distDir));
    const artifacts = sitemapArtifacts(distDir);
    assertSitemapArtifactShape(artifacts, distDir);
    return artifacts.hasFlat
      ? finalizeFlatSitemap(artifacts, excludedRoutes)
      : finalizeIndexedSitemap(distDir, artifacts, excludedRoutes);
  });
}

finalizeSitemapOutput.FINALIZER_CONTRACT_VERSION = FINALIZER_CONTRACT_VERSION;
finalizeSitemapOutput.finalizeSitemapOutput = finalizeSitemapOutput;
finalizeSitemapOutput.readBuiltRouteIndexability = readBuiltRouteIndexability;

module.exports = finalizeSitemapOutput;
