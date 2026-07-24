const fs = require('fs');
const http = require('http');
const path = require('path');
const postcss = require('postcss');
const valueParser = require('postcss-value-parser');
const { walkFilesCached } = require('../walk-files.js');

const HTML_URL_ATTRIBUTES = new Set([
  'action',
  'cite',
  'data',
  'formaction',
  'href',
  'poster',
  'src',
]);
const SRCSET_ATTRIBUTES = new Set(['srcset', 'imagesrcset']);
const SKIPPED_REFERENCE = /^(?:$|#|\?|\/\/|[A-Za-z][A-Za-z\d+.-]*:)/;

function splitReference(reference) {
  const suffixIndex = reference.search(/[?#]/);
  return suffixIndex === -1
    ? { pathname: reference, suffix: '' }
    : { pathname: reference.slice(0, suffixIndex), suffix: reference.slice(suffixIndex) };
}

function isRootAbsoluteReference(reference) {
  const trimmed = reference.trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

function isSkippedReference(reference) {
  return SKIPPED_REFERENCE.test(reference.trim());
}

function projectReference(reference, sourceRelativePath) {
  if (!isRootAbsoluteReference(reference)) return reference;

  const { pathname, suffix } = splitReference(reference.trim());
  const sourceDirectory = path.posix.dirname(sourceRelativePath);
  const target = pathname === '/' ? '.' : pathname.slice(1);
  const relative = path.posix.relative(sourceDirectory, target) || '.';
  const projected = pathname.endsWith('/') && !relative.endsWith('/')
    ? `${relative}/`
    : relative;
  return `${projected}${suffix}`;
}

function parseSrcset(value) {
  const candidates = [];
  let position = 0;

  while (position < value.length) {
    while (position < value.length && /[\s,]/.test(value[position])) position += 1;
    if (position >= value.length) break;

    const urlStart = position;
    while (position < value.length && !/\s/.test(value[position])) position += 1;
    let url = value.slice(urlStart, position);
    let trailingCommas = 0;
    while (url.endsWith(',')) {
      url = url.slice(0, -1);
      trailingCommas += 1;
    }

    if (trailingCommas > 0) {
      candidates.push({ url, descriptors: [] });
      continue;
    }

    const descriptors = [];
    let descriptor = '';
    let parentheses = 0;
    while (position < value.length) {
      const character = value[position];
      if (character === '(') parentheses += 1;
      if (character === ')') parentheses -= 1;
      if (character === ',' && parentheses === 0) {
        if (descriptor.trim()) descriptors.push(descriptor.trim());
        descriptor = '';
        position += 1;
        break;
      }
      if (/\s/.test(character) && parentheses === 0) {
        if (descriptor.trim()) {
          descriptors.push(descriptor.trim());
          descriptor = '';
        }
      } else {
        descriptor += character;
      }
      position += 1;
    }
    if (descriptor.trim()) descriptors.push(descriptor.trim());
    candidates.push({ url, descriptors });
  }

  return candidates;
}

function serializeSrcset(candidates) {
  return candidates
    .map(({ url, descriptors }) => [url, ...descriptors].join(' '))
    .join(', ');
}

function transformSrcset(value, sourceRelativePath) {
  return serializeSrcset(parseSrcset(value).map((candidate) => ({
    ...candidate,
    url: projectReference(candidate.url, sourceRelativePath),
  })));
}

function cssUrlNodeValue(node) {
  const significantNodes = node.nodes.filter((child) => child.type !== 'space');
  return significantNodes.length === 1 ? significantNodes[0].value : valueParser.stringify(node.nodes).trim();
}

function transformCssValue(value, sourceRelativePath) {
  const parsed = valueParser(value);
  parsed.walk((node) => {
    if (node.type !== 'function' || node.value.toLowerCase() !== 'url') return;
    const significantNodes = node.nodes.filter((child) => child.type !== 'space');
    const reference = cssUrlNodeValue(node);
    const projected = projectReference(reference, sourceRelativePath);
    if (projected === reference) return;

    if (significantNodes.length === 1) {
      significantNodes[0].value = projected;
      return;
    }
    node.nodes = [{ type: 'word', sourceIndex: 0, sourceEndIndex: projected.length, value: projected }];
  });
  return parsed.toString();
}

function collectCssValueReferences(value) {
  const references = [];
  valueParser(value).walk((node) => {
    if (node.type === 'function' && node.value.toLowerCase() === 'url') {
      references.push(cssUrlNodeValue(node));
    }
  });
  return references;
}

function transformStylesheet(content, sourceRelativePath) {
  const root = postcss.parse(content, { from: sourceRelativePath });
  root.walkDecls((declaration) => {
    declaration.value = transformCssValue(declaration.value, sourceRelativePath);
  });
  root.walkAtRules((atRule) => {
    atRule.params = transformCssValue(atRule.params, sourceRelativePath);
  });
  return root.toString();
}

function transformStyleAttribute(content, sourceRelativePath) {
  const root = postcss.parse(`a{${content}}`, { from: sourceRelativePath });
  root.walkDecls((declaration) => {
    declaration.value = transformCssValue(declaration.value, sourceRelativePath);
  });
  const serialized = root.toString();
  return serialized.slice(serialized.indexOf('{') + 1, -1);
}

function collectStylesheetReferences(content, sourceRelativePath) {
  const references = [];
  const root = postcss.parse(content, { from: sourceRelativePath });
  root.walkDecls((declaration) => references.push(...collectCssValueReferences(declaration.value)));
  root.walkAtRules((atRule) => references.push(...collectCssValueReferences(atRule.params)));
  return references;
}

function textContent(node) {
  return (node.childNodes || [])
    .filter((child) => child.nodeName === '#text')
    .map((child) => child.value)
    .join('');
}

function walkHtml(node, visit) {
  visit(node);
  for (const child of node.childNodes || []) walkHtml(child, visit);
  if (node.content) walkHtml(node.content, visit);
}

function htmlBaseReference(document) {
  let reference = null;
  walkHtml(document, (node) => {
    if (reference !== null || node.nodeName !== 'base') return;
    reference = (node.attrs || []).find((attribute) => attribute.name === 'href')?.value ?? null;
  });
  return reference;
}

function baseProjectionSource(baseReference, sourceRelativePath) {
  if (baseReference === null) return sourceRelativePath;
  const trimmed = baseReference.trim();
  if (/^(?:\/\/|[A-Za-z][A-Za-z\d+.-]*:)/.test(trimmed)) return sourceRelativePath;
  const { pathname } = splitReference(trimmed);
  if (!pathname) return sourceRelativePath;
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(sourceRelativePath), pathname));
  return pathname.endsWith('/') ? path.posix.join(resolved, '__base__') : resolved;
}

async function parseHtml(content) {
  const parse5 = await import('parse5');
  return { document: parse5.parse(content), serialize: parse5.serialize };
}

async function transformHtml(content, sourceRelativePath) {
  const { document, serialize } = await parseHtml(content);
  const baseNodeReference = htmlBaseReference(document);
  const transformedBaseReference = baseNodeReference === null
    ? null
    : projectReference(baseNodeReference, sourceRelativePath);
  const projectionSource = baseProjectionSource(transformedBaseReference, sourceRelativePath);
  walkHtml(document, (node) => {
    if (!node.attrs) return;
    for (const attribute of node.attrs) {
      const attributeSource = node.nodeName === 'base' && attribute.name === 'href'
        ? sourceRelativePath
        : projectionSource;
      if (HTML_URL_ATTRIBUTES.has(attribute.name)) {
        attribute.value = projectReference(attribute.value, attributeSource);
      } else if (SRCSET_ATTRIBUTES.has(attribute.name)) {
        attribute.value = transformSrcset(attribute.value, projectionSource);
      } else if (attribute.name === 'ping') {
        attribute.value = attribute.value
          .split(/\s+/)
          .map((reference) => projectReference(reference, projectionSource))
          .join(' ');
      } else if (attribute.name === 'style') {
        attribute.value = transformStyleAttribute(attribute.value, projectionSource);
      }
    }
    if (node.nodeName === 'style') {
      for (const child of node.childNodes || []) {
        if (child.nodeName === '#text') child.value = transformStylesheet(child.value, projectionSource);
      }
    }
  });
  return serialize(document);
}

async function inspectHtml(content, sourceRelativePath) {
  const { document } = await parseHtml(content);
  const projectionSource = baseProjectionSource(htmlBaseReference(document), sourceRelativePath);
  const references = [];
  let routerMarkers = 0;
  let mockupShims = 0;

  walkHtml(document, (node) => {
    const attributes = new Map((node.attrs || []).map((attribute) => [attribute.name, attribute.value]));
    if (node.nodeName === 'meta' && attributes.get('name') === 'astro-view-transitions-enabled') {
      routerMarkers += 1;
    }
    if (node.nodeName === 'script') {
      const script = textContent(node);
      if ((attributes.get('src') || '').includes('ClientRouter')) routerMarkers += 1;
      if (
        !attributes.has('src')
        && attributes.get('type') !== 'module'
        && script.includes('DOMContentLoaded')
        && script.includes('astro:page-load')
      ) {
        mockupShims += 1;
      }
    }
    for (const attribute of node.attrs || []) {
      const base = node.nodeName === 'base' && attribute.name === 'href';
      const resolutionSourceRelativePath = base ? sourceRelativePath : projectionSource;
      if (HTML_URL_ATTRIBUTES.has(attribute.name)) {
        references.push({ reference: attribute.value, sourceRelativePath, resolutionSourceRelativePath, base });
      } else if (SRCSET_ATTRIBUTES.has(attribute.name)) {
        references.push(...parseSrcset(attribute.value).map(({ url }) => ({
          reference: url,
          sourceRelativePath,
          resolutionSourceRelativePath,
        })));
      } else if (attribute.name === 'ping') {
        references.push(...attribute.value.split(/\s+/).map((reference) => ({
          reference,
          sourceRelativePath,
          resolutionSourceRelativePath,
        })));
      } else if (attribute.name === 'style') {
        references.push(...collectStylesheetReferences(`a{${attribute.value}}`, sourceRelativePath)
          .map((reference) => ({ reference, sourceRelativePath, resolutionSourceRelativePath, css: true })));
      }
    }
    if (node.nodeName === 'style') {
      references.push(...collectStylesheetReferences(textContent(node), sourceRelativePath)
        .map((reference) => ({
          reference,
          sourceRelativePath,
          resolutionSourceRelativePath: projectionSource,
          css: true,
        })));
    }
  });

  return { references, routerMarkers, mockupShims };
}

function decodeCssEscapes(value) {
  return value.replace(/\\([\da-fA-F]{1,6})(?:\s)?|\\([^\r\n\f])/g, (_match, hex, character) => (
    hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : character
  ));
}

function decodeReferencePath(reference, css) {
  const { pathname } = splitReference(css ? decodeCssEscapes(reference) : reference);
  try {
    return decodeURIComponent(pathname);
  } catch (error) {
    if (error instanceof URIError) {
      throw new URIError(`Invalid percent-encoding in ${reference}`);
    }
    throw error;
  }
}

function resolveLocalReference(referenceRecord, fileSet) {
  const {
    reference,
    resolutionSourceRelativePath = referenceRecord.sourceRelativePath,
    css = false,
  } = referenceRecord;
  if (isSkippedReference(reference) || isRootAbsoluteReference(reference)) return null;

  const pathname = decodeReferencePath(reference, css);
  if (!pathname) return null;
  const sourceDirectory = path.posix.dirname(resolutionSourceRelativePath);
  const candidate = path.posix.normalize(path.posix.join(sourceDirectory, pathname));
  if (candidate === '..' || candidate.startsWith('../') || path.posix.isAbsolute(candidate)) return null;
  if (fileSet.has(candidate)) return candidate;
  const indexCandidate = path.posix.join(candidate, 'index.html');
  return fileSet.has(indexCandidate) ? indexCandidate : null;
}

function listDistFiles(distPath) {
  return walkFilesCached(distPath)
    .map((filePath) => ({
      absolutePath: filePath,
      relativePath: path.relative(distPath, filePath).split(path.sep).join('/'),
    }))
    .sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

async function transformDist(distPath) {
  const candidates = [];
  for (const file of listDistFiles(distPath)) {
    const extension = path.extname(file.relativePath).toLowerCase();
    if (extension !== '.html' && extension !== '.css') continue;
    const original = fs.readFileSync(file.absolutePath, 'utf8');
    const transformed = extension === '.html'
      ? await transformHtml(original, file.relativePath)
      : transformStylesheet(original, file.relativePath);
    candidates.push({ ...file, original, transformed });
  }

  for (const candidate of candidates) {
    if (candidate.original !== candidate.transformed) {
      fs.writeFileSync(candidate.absolutePath, candidate.transformed);
    }
  }
  return candidates.filter((candidate) => candidate.original !== candidate.transformed).length;
}

async function inspectDist(distPath) {
  const files = listDistFiles(distPath);
  const fileSet = new Set(files.map((file) => file.relativePath));
  const violations = [];
  const references = [];

  for (const file of files) {
    const extension = path.extname(file.relativePath).toLowerCase();
    if (extension === '.html') {
      const inspection = await inspectHtml(fs.readFileSync(file.absolutePath, 'utf8'), file.relativePath);
      if (inspection.routerMarkers > 0 || inspection.mockupShims !== 1) {
        violations.push({
          code: 'MOCKUP_ROUTER_EMISSION',
          file: file.relativePath,
          reason: inspection.routerMarkers > 0
            ? 'Astro client-router marker emitted'
            : `expected one inline mockup bridge, found ${inspection.mockupShims}`,
        });
      }
      references.push(...inspection.references);
    } else if (extension === '.css') {
      references.push(...collectStylesheetReferences(
        fs.readFileSync(file.absolutePath, 'utf8'),
        file.relativePath,
      ).map((reference) => ({
        reference,
        sourceRelativePath: file.relativePath,
        resolutionSourceRelativePath: file.relativePath,
        css: true,
      })));
    }
  }

  for (const referenceRecord of references) {
    if (isRootAbsoluteReference(referenceRecord.reference)) {
      violations.push({
        code: 'MOCKUP_ROOT_ABSOLUTE_REF',
        file: referenceRecord.sourceRelativePath,
        ref: referenceRecord.reference,
      });
      continue;
    }
    if (
      referenceRecord.base
      && /^(?:\/\/|[A-Za-z][A-Za-z\d+.-]*:)/.test(referenceRecord.reference.trim())
    ) {
      violations.push({
        code: 'MOCKUP_UNRESOLVED_REF',
        file: referenceRecord.sourceRelativePath,
        ref: referenceRecord.reference,
      });
      continue;
    }
    if (referenceRecord.base) continue;
    if (isSkippedReference(referenceRecord.reference)) continue;
    if (!resolveLocalReference(referenceRecord, fileSet)) {
      violations.push({
        code: 'MOCKUP_UNRESOLVED_REF',
        file: referenceRecord.sourceRelativePath,
        ref: referenceRecord.reference,
      });
    }
  }

  return { files, fileSet, references, violations };
}

function fileRequestPath(relativePath, prefix) {
  if (relativePath === 'index.html') return `${prefix}/`;
  return relativePath.endsWith('/index.html')
    ? `${prefix}/${relativePath.slice(0, -'index.html'.length)}`
    : `${prefix}/${relativePath}`;
}

function requestTarget(pathname, prefix, fileSet) {
  if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) return null;
  const relative = pathname.slice(prefix.length).replace(/^\//, '');
  const decoded = decodeURIComponent(relative);
  const normalized = path.posix.normalize(decoded || '.');
  if (normalized === '..' || normalized.startsWith('../') || path.posix.isAbsolute(normalized)) return null;
  if (normalized !== '.' && fileSet.has(normalized)) return normalized;
  const indexCandidate = normalized === '.' ? 'index.html' : path.posix.join(normalized, 'index.html');
  return fileSet.has(indexCandidate) ? indexCandidate : null;
}

async function runPrefixedServeCheck(distPath) {
  const inspection = await inspectDist(distPath);
  if (inspection.violations.length > 0) return inspection.violations;

  const prefix = '/__prefix_check__';
  const server = http.createServer((request, response) => {
    const requestUrl = new URL(request.url, 'http://127.0.0.1');
    const target = requestTarget(requestUrl.pathname, prefix, inspection.fileSet);
    if (!target) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200).end(fs.readFileSync(path.join(distPath, ...target.split('/'))));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const address = server.address();
    const origin = `http://127.0.0.1:${address.port}`;
    const urls = new Set(
      inspection.files
        .filter((file) => file.relativePath.endsWith('.html'))
        .map((file) => new URL(fileRequestPath(file.relativePath, prefix), origin).href),
    );

    for (const referenceRecord of inspection.references) {
      if (referenceRecord.base || isSkippedReference(referenceRecord.reference)) continue;
      const resolutionSource = referenceRecord.resolutionSourceRelativePath
        || referenceRecord.sourceRelativePath;
      const sourceUrl = new URL(fileRequestPath(resolutionSource, prefix), origin);
      const reference = referenceRecord.css
        ? decodeCssEscapes(referenceRecord.reference)
        : referenceRecord.reference;
      urls.add(new URL(reference, sourceUrl).href);
    }

    for (const url of urls) {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Prefixed serve check failed: ${response.status} ${url}`);
      }
    }
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }

  return [];
}

function renderViolation(violation) {
  if (violation.code === 'MOCKUP_ROUTER_EMISSION') {
    return `${violation.code}:${violation.file}`;
  }
  return `${violation.code}:${violation.file}:${violation.ref}`;
}

module.exports = {
  inspectDist,
  inspectHtml,
  renderViolation,
  runPrefixedServeCheck,
  transformDist,
};
