const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');

class MetaSliceDistError extends Error {
  constructor(code, distPath) {
    super(`${code}: expected built HTML under ${distPath}`);
    this.name = 'MetaSliceDistError';
    this.code = code;
    this.distPath = distPath;
  }
}

function walkFiles(dir, ext) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (ent.isFile() && (!ext || full.endsWith(ext))) out.push(full);
  }
  return out;
}

function walkHtmlFiles(distPath) {
  if (!fs.existsSync(distPath)) {
    throw new MetaSliceDistError('MISSING_DIST', distPath);
  }
  if (!fs.statSync(distPath).isDirectory()) {
    throw new MetaSliceDistError('DIST_NOT_DIRECTORY', distPath);
  }

  const htmlFiles = walkFiles(distPath, '.html');
  if (htmlFiles.length === 0) {
    throw new MetaSliceDistError('EMPTY_DIST', distPath);
  }
  return htmlFiles;
}

function normalizeText(value) {
  return value.replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function routeFromFile(distPath, htmlFile) {
  const relativePath = path.relative(distPath, htmlFile).replace(/\\/g, '/');
  if (relativePath === 'index.html') return '/';
  if (relativePath.endsWith('/index.html')) return `/${relativePath.slice(0, -'index.html'.length)}`;
  return `/${relativePath}`;
}

function extractMetaSlice(distPath) {
  return walkHtmlFiles(distPath).sort().map(htmlFile => {
    const root = parse(fs.readFileSync(htmlFile, 'utf-8'));
    const metaNodes = root.querySelectorAll('meta');
    const descriptionNode = metaNodes.find(node => (node.getAttribute('name') || '').toLowerCase() === 'description');
    const robotsNode = metaNodes.find(node => (node.getAttribute('name') || '').toLowerCase() === 'robots');
    const description = descriptionNode ? descriptionNode.getAttribute('content') || '' : '';
    const robotsContent = robotsNode ? robotsNode.getAttribute('content') || '' : '';
    const titleNode = root.querySelector('title');
    const h1Texts = root.querySelectorAll('h1').map(node => normalizeText(node.text)).filter(Boolean);

    return {
      route: routeFromFile(distPath, htmlFile),
      title: normalizeText(titleNode ? titleNode.text : ''),
      description: normalizeText(description),
      h1_count: h1Texts.length,
      h1_first_nonempty_text: h1Texts[0] || '',
      robots_content: normalizeText(robotsContent)
    };
  });
}

module.exports = {
  extractMetaSlice,
  walkHtmlFiles,
  routeFromFile,
  normalizeText,
  MetaSliceDistError
};
