#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');

function walkHtmlFiles(inputPath) {
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) return inputPath.endsWith('.html') ? [inputPath] : [];

  const files = [];
  for (const entry of fs.readdirSync(inputPath, { withFileTypes: true })) {
    const fullPath = path.join(inputPath, entry.name);
    if (entry.isDirectory()) files.push(...walkHtmlFiles(fullPath));
    if (entry.isFile() && fullPath.endsWith('.html')) files.push(fullPath);
  }
  return files;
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

const inputs = process.argv.slice(2);
if (require.main === module) {
  if (inputs.length !== 1) {
    throw new Error('Missing built HTML directory input');
  }

  for (const record of extractMetaSlice(inputs[0])) {
    console.log(JSON.stringify(record));
  }
}
