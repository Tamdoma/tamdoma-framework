const fs = require('fs');
const http = require('http');
const path = require('path');
const postcss = require('postcss');
const valueParser = require('postcss-value-parser');
const { walkFilesCached } = require('../walk-files.js');
const {
  collectInlineScriptReferences,
  collectScriptReferences,
} = require('./script-references.js');

const ASSET_BASE_ATTRIBUTE = 'data-asset-base';
const ASSET_BASE_SENTINEL = '__MOCKUP_ASSET_BASE__';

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

function isAsciiWhitespace(character) {
  return character === '\t'
    || character === '\n'
    || character === '\f'
    || character === '\r'
    || character === ' ';
}

function trimAsciiWhitespace(value) {
  let start = 0;
  let end = value.length;
  while (start < end && isAsciiWhitespace(value[start])) start += 1;
  while (end > start && isAsciiWhitespace(value[end - 1])) end -= 1;
  return value.slice(start, end);
}

function splitAsciiWhitespace(value) {
  const tokens = [];
  let position = 0;
  while (position < value.length) {
    while (position < value.length && isAsciiWhitespace(value[position])) position += 1;
    const start = position;
    while (position < value.length && !isAsciiWhitespace(value[position])) position += 1;
    if (position > start) tokens.push(value.slice(start, position));
  }
  return tokens;
}

function splitReference(reference) {
  const suffixIndex = reference.search(/[?#]/);
  return suffixIndex === -1
    ? { pathname: reference, suffix: '' }
    : { pathname: reference.slice(0, suffixIndex), suffix: reference.slice(suffixIndex) };
}

function isRootAbsoluteReference(reference) {
  const trimmed = trimAsciiWhitespace(reference);
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

function isSkippedReference(reference) {
  return SKIPPED_REFERENCE.test(trimAsciiWhitespace(reference));
}

function projectReference(reference, sourceRelativePath) {
  if (!isRootAbsoluteReference(reference)) return reference;

  const { pathname, suffix } = splitReference(trimAsciiWhitespace(reference));
  const sourceDirectory = path.posix.dirname(sourceRelativePath);
  const target = pathname === '/' ? '.' : pathname.slice(1);
  const relative = path.posix.relative(sourceDirectory, target) || '.';
  const projected = pathname.endsWith('/') && !relative.endsWith('/')
    ? `${relative}/`
    : relative;
  return `${projected}${suffix}`;
}

function projectAssetBase(sourceRelativePath) {
  return projectReference('/', sourceRelativePath);
}

function skipSrcsetSeparators(value, start) {
  let position = start;
  while (position < value.length && (isAsciiWhitespace(value[position]) || value[position] === ',')) {
    position += 1;
  }
  return position;
}

function readSrcsetUrl(value, start) {
  let position = start;
  while (position < value.length && !isAsciiWhitespace(value[position])) position += 1;
  const rawUrl = value.slice(start, position);
  const url = rawUrl.replace(/,+$/, '');
  return { position, standalone: rawUrl.length !== url.length, url };
}

function readSrcsetDescriptors(value, start) {
  const descriptors = [];
  let descriptor = '';
  let parentheses = 0;
  let position = start;
  while (position < value.length) {
    const character = value[position];
    position += 1;
    if (character === '(') parentheses += 1;
    else if (character === ')') parentheses -= 1;
    else if (character === ',' && parentheses === 0) break;
    if (isAsciiWhitespace(character) && parentheses === 0) {
      if (descriptor) descriptors.push(descriptor);
      descriptor = '';
    } else {
      descriptor += character;
    }
  }
  if (descriptor) descriptors.push(descriptor);
  return { descriptors, position };
}

function parseSrcset(value) {
  const candidates = [];
  let position = 0;
  while (position < value.length) {
    position = skipSrcsetSeparators(value, position);
    if (position >= value.length) break;
    const candidate = readSrcsetUrl(value, position);
    position = candidate.position;
    if (candidate.standalone) {
      candidates.push({ url: candidate.url, descriptors: [] });
      continue;
    }
    const descriptorResult = readSrcsetDescriptors(value, position);
    candidates.push({ url: candidate.url, descriptors: descriptorResult.descriptors });
    position = descriptorResult.position;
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

function decodeLeadingCssSlash(reference) {
  let position = 0;
  while (position < reference.length) {
    if (reference[position] === '/') return `/${reference.slice(position + 1)}`;
    if (reference[position] !== '\\') return reference;
    const escape = consumeCssEscape(reference, position + 1);
    position = escape.next;
    if (escape.decoded === '') continue;
    return escape.decoded === '/' ? `/${reference.slice(position)}` : reference;
  }
  return reference;
}

function projectCssReference(reference, sourceRelativePath) {
  const classifiedReference = decodeCssEscapes(reference);
  return isRootAbsoluteReference(classifiedReference)
    ? projectReference(decodeLeadingCssSlash(reference), sourceRelativePath)
    : reference;
}

function transformCssValue(value, sourceRelativePath) {
  const parsed = valueParser(value);
  parsed.walk((node) => {
    if (node.type !== 'function' || node.value.toLowerCase() !== 'url') return;
    const significantNodes = node.nodes.filter((child) => child.type !== 'space');
    const reference = cssUrlNodeValue(node);
    const projected = projectCssReference(reference, sourceRelativePath);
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
  const trimmed = trimAsciiWhitespace(baseReference);
  if (/^(?:\/\/|[A-Za-z][A-Za-z\d+.-]*:)/.test(trimmed)) return sourceRelativePath;
  const { pathname } = splitReference(trimmed);
  if (!pathname) return sourceRelativePath;
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(sourceRelativePath), pathname));
  return pathname.endsWith('/') ? path.posix.join(resolved, '__base__') : resolved;
}

async function parseHtml(content) {
  const parse5 = await import('parse5');
  const parseErrors = [];
  const document = parse5.parse(content, {
    onParseError: (error) => parseErrors.push(error),
    sourceCodeLocationInfo: true,
  });
  return { document, parseErrors, serialize: parse5.serialize };
}

function transformHtmlAttribute(nodeName, attribute, context) {
  const { sourceRelativePath, projectionSource } = context;
  if (attribute.name === ASSET_BASE_ATTRIBUTE && attribute.value === ASSET_BASE_SENTINEL) {
    return projectAssetBase(sourceRelativePath);
  }
  const attributeSource = nodeName === 'base' && attribute.name === 'href'
    ? sourceRelativePath
    : projectionSource;
  if (HTML_URL_ATTRIBUTES.has(attribute.name)) {
    return projectReference(attribute.value, attributeSource);
  }
  if (SRCSET_ATTRIBUTES.has(attribute.name)) {
    return transformSrcset(attribute.value, projectionSource);
  }
  if (attribute.name === 'ping') {
    return splitAsciiWhitespace(attribute.value)
      .map((reference) => projectReference(reference, projectionSource))
      .join(' ');
  }
  if (attribute.name === 'style') {
    return transformStyleAttribute(attribute.value, projectionSource);
  }
  return attribute.value;
}

function transformHtmlNode(node, context) {
  for (const attribute of node.attrs || []) {
    attribute.value = transformHtmlAttribute(node.nodeName, attribute, context);
  }
  if (node.nodeName !== 'style') return;
  for (const child of node.childNodes || []) {
    if (child.nodeName === '#text') child.value = transformStylesheet(child.value, context.projectionSource);
  }
}

async function transformHtml(content, sourceRelativePath) {
  const { document, serialize } = await parseHtml(content);
  const baseNodeReference = htmlBaseReference(document);
  const transformedBaseReference = baseNodeReference === null
    ? null
    : projectReference(baseNodeReference, sourceRelativePath);
  const projectionSource = baseProjectionSource(transformedBaseReference, sourceRelativePath);
  const context = Object.freeze({ sourceRelativePath, projectionSource });
  walkHtml(document, (node) => transformHtmlNode(node, context));
  return serialize(document);
}

function inspectScript(node, attributes) {
  if (node.nodeName !== 'script') return { mockupShims: 0, routerMarkers: 0 };
  const script = textContent(node);
  const routerMarkers = (attributes.get('src') || '').includes('ClientRouter') ? 1 : 0;
  const mockupShims = !attributes.has('src')
    && attributes.get('type') !== 'module'
    && script.includes('DOMContentLoaded')
    && script.includes('astro:page-load')
    ? 1
    : 0;
  return { mockupShims, routerMarkers };
}

function scalarReferenceRecord(nodeName, attribute, context) {
  const { sourceRelativePath, projectionSource } = context;
  const base = nodeName === 'base' && attribute.name === 'href';
  return {
    reference: attribute.value,
    sourceRelativePath,
    resolutionSourceRelativePath: base ? sourceRelativePath : projectionSource,
    base,
  };
}

function attributeReferenceRecords(nodeName, attribute, context) {
  const scalar = scalarReferenceRecord(nodeName, attribute, context);
  if (HTML_URL_ATTRIBUTES.has(attribute.name)) return [scalar];
  if (SRCSET_ATTRIBUTES.has(attribute.name)) {
    return parseSrcset(attribute.value).map(({ url }) => ({ ...scalar, reference: url, base: false }));
  }
  if (attribute.name === 'ping') {
    return splitAsciiWhitespace(attribute.value)
      .map((reference) => ({ ...scalar, reference, base: false }));
  }
  if (attribute.name === 'style') {
    return collectStylesheetReferences(`a{${attribute.value}}`, context.sourceRelativePath)
      .map((reference) => ({ ...scalar, reference, base: false, css: true }));
  }
  return [];
}

function inspectHtmlNode(node, context) {
  const attributes = new Map((node.attrs || []).map((attribute) => [attribute.name, attribute.value]));
  const scriptInspection = inspectScript(node, attributes);
  const routerMarkers = scriptInspection.routerMarkers
    + (node.nodeName === 'meta' && attributes.get('name') === 'astro-view-transitions-enabled' ? 1 : 0);
  const references = (node.attrs || []).flatMap((attribute) => (
    attributeReferenceRecords(node.nodeName, attribute, context)
  ));
  if (node.nodeName === 'style') {
    references.push(...collectStylesheetReferences(textContent(node), context.sourceRelativePath)
      .map((reference) => ({
        reference,
        sourceRelativePath: context.sourceRelativePath,
        resolutionSourceRelativePath: context.projectionSource,
        css: true,
      })));
  }
  return { references, routerMarkers, mockupShims: scriptInspection.mockupShims };
}

function duplicateAttributeName(content, parseError) {
  let position = parseError.startOffset;
  if (content[position] === '=') position -= 1;
  while (position >= 0 && isAsciiWhitespace(content[position])) position -= 1;
  const end = position + 1;
  while (position >= 0 && /[^\t\n\f\r "'<>/=]/.test(content[position])) position -= 1;
  return content.slice(position + 1, end).toLowerCase();
}

async function inspectHtml(content, sourceRelativePath) {
  const { document, parseErrors } = await parseHtml(content);
  const projectionSource = baseProjectionSource(htmlBaseReference(document), sourceRelativePath);
  const context = Object.freeze({ sourceRelativePath, projectionSource });
  const references = [];
  const scriptInspections = [];
  const carrierValues = [];
  let htmlStartTagLocation = null;
  let routerMarkers = 0;
  let mockupShims = 0;
  let scriptOrdinal = 0;

  walkHtml(document, (node) => {
    const inspection = inspectHtmlNode(node, context);
    references.push(...inspection.references);
    routerMarkers += inspection.routerMarkers;
    mockupShims += inspection.mockupShims;
    if (node.nodeName === 'html') {
      htmlStartTagLocation = node.sourceCodeLocation?.startTag || null;
      carrierValues.push(...(node.attrs || [])
        .filter((attribute) => attribute.name === ASSET_BASE_ATTRIBUTE)
        .map((attribute) => attribute.value));
    }
    if (node.nodeName !== 'script') return;
    scriptOrdinal += 1;
    const attributes = new Map((node.attrs || []).map((attribute) => [attribute.name, attribute.value]));
    const scriptInspection = collectInlineScriptReferences(
      node,
      attributes,
      sourceRelativePath,
      scriptOrdinal,
    );
    if (scriptInspection) scriptInspections.push(scriptInspection);
  });

  const duplicateCarriers = parseErrors.filter((error) => (
    error.code === 'duplicate-attribute'
    && htmlStartTagLocation !== null
    && error.startOffset >= htmlStartTagLocation.startOffset
    && error.startOffset <= htmlStartTagLocation.endOffset
    && duplicateAttributeName(content, error) === ASSET_BASE_ATTRIBUTE
  )).length;
  return {
    references,
    routerMarkers,
    mockupShims,
    scriptInspections,
    carrierValues,
    carrierCount: carrierValues.length + duplicateCarriers,
  };
}

function isCssHexDigit(character) {
  return character !== undefined && /[\da-fA-F]/.test(character);
}

function decodedCssCodePoint(hex) {
  const codePoint = Number.parseInt(hex, 16);
  return codePoint === 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)
    ? '\ufffd'
    : String.fromCodePoint(codePoint);
}

function cssNewlineLength(value, start) {
  const character = value[start];
  if (character === '\r') return value[start + 1] === '\n' ? 2 : 1;
  return character === '\n' || character === '\f' ? 1 : 0;
}

function cssEscapeWhitespaceLength(value, start) {
  if (value[start] === '\r' && value[start + 1] === '\n') return 2;
  return isAsciiWhitespace(value[start]) ? 1 : 0;
}

function consumeCssHexEscape(value, start) {
  let end = start + 1;
  while (end < value.length && end - start < 6 && isCssHexDigit(value[end])) end += 1;
  const decoded = decodedCssCodePoint(value.slice(start, end));
  return { decoded, next: end + cssEscapeWhitespaceLength(value, end) };
}

function consumeCssEscape(value, start) {
  const newlineLength = cssNewlineLength(value, start);
  if (newlineLength > 0) return { decoded: '', next: start + newlineLength };
  if (isCssHexDigit(value[start])) return consumeCssHexEscape(value, start);
  return { decoded: value[start] ?? '\ufffd', next: start + 1 };
}

function decodeCssEscapes(value) {
  let decoded = '';
  let position = 0;
  while (position < value.length) {
    if (value[position] !== '\\') {
      decoded += value[position];
      position += 1;
      continue;
    }
    const escape = consumeCssEscape(value, position + 1);
    decoded += escape.decoded;
    position = escape.next;
  }
  return decoded;
}

function classifiedReference(referenceRecord) {
  return referenceRecord.css
    ? decodeCssEscapes(referenceRecord.reference)
    : referenceRecord.reference;
}

function decodeReferencePath(reference, css) {
  const normalizedReference = trimAsciiWhitespace(css ? decodeCssEscapes(reference) : reference);
  const { pathname } = splitReference(normalizedReference);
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
  const classified = classifiedReference(referenceRecord);
  if (isSkippedReference(classified) || isRootAbsoluteReference(classified)) return null;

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

function routerViolation(file, inspection) {
  if (inspection.routerMarkers === 0 && inspection.mockupShims === 1) return null;
  return {
    code: 'MOCKUP_ROUTER_EMISSION',
    file: file.relativePath,
    reason: inspection.routerMarkers > 0
      ? 'Astro client-router marker emitted'
      : `expected one inline mockup bridge, found ${inspection.mockupShims}`,
  };
}

function carrierViolation(file, inspection) {
  if (inspection.carrierCount === 0) {
    return {
      code: 'MOCKUP_ASSET_BASE_CARRIER',
      file: file.relativePath,
      reason: `missing ${ASSET_BASE_ATTRIBUTE} on the document element`,
    };
  }
  if (inspection.carrierCount > 1) {
    return {
      code: 'MOCKUP_ASSET_BASE_CARRIER',
      file: file.relativePath,
      reason: `duplicate ${ASSET_BASE_ATTRIBUTE} on the document element`,
    };
  }
  const actual = inspection.carrierValues[0];
  if (actual === ASSET_BASE_SENTINEL) {
    return {
      code: 'MOCKUP_ASSET_BASE_CARRIER',
      file: file.relativePath,
      reason: `residual ${ASSET_BASE_SENTINEL} sentinel`,
    };
  }
  const expected = projectAssetBase(file.relativePath);
  return actual === expected
    ? null
    : {
      code: 'MOCKUP_ASSET_BASE_CARRIER',
      file: file.relativePath,
      reason: `wrong ${ASSET_BASE_ATTRIBUTE}: expected ${expected}, found ${actual}`,
    };
}

function scriptViolations(scriptInspection) {
  if (scriptInspection.parseError) {
    return [{
      code: 'MOCKUP_SCRIPT_PARSE_ERROR',
      file: scriptInspection.file,
      location: scriptInspection.parseError.location,
    }];
  }
  return scriptInspection.candidates
    .filter((candidate) => {
      const reference = trimAsciiWhitespace(candidate.reference);
      return candidate.reference !== '/'
        && !isSkippedReference(reference)
        && isRootAbsoluteReference(reference);
    })
    .map((candidate) => ({
      code: 'MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF',
      file: scriptInspection.file,
      location: candidate.location,
      ref: candidate.reference,
    }));
}

async function inspectDistFile(file) {
  const extension = path.extname(file.relativePath).toLowerCase();
  if (extension === '.html') {
    const inspection = await inspectHtml(fs.readFileSync(file.absolutePath, 'utf8'), file.relativePath);
    return {
      references: inspection.references,
      violations: [
        routerViolation(file, inspection),
        carrierViolation(file, inspection),
        ...inspection.scriptInspections.flatMap(scriptViolations),
      ].filter(Boolean),
    };
  }
  if (extension === '.js' || extension === '.mjs') {
    const scriptInspection = {
      file: file.relativePath,
      ...collectScriptReferences(fs.readFileSync(file.absolutePath, 'utf8')),
    };
    return { references: [], violations: scriptViolations(scriptInspection) };
  }
  if (extension !== '.css') return { references: [], violations: [] };
  const references = collectStylesheetReferences(
    fs.readFileSync(file.absolutePath, 'utf8'),
    file.relativePath,
  ).map((reference) => ({
    reference,
    sourceRelativePath: file.relativePath,
    resolutionSourceRelativePath: file.relativePath,
    css: true,
  }));
  return { references, violations: [] };
}

function referenceViolation(referenceRecord, fileSet) {
  const classified = classifiedReference(referenceRecord);
  if (isRootAbsoluteReference(classified)) {
    return {
      code: 'MOCKUP_ROOT_ABSOLUTE_REF',
      file: referenceRecord.sourceRelativePath,
      ref: referenceRecord.reference,
    };
  }
  const reference = trimAsciiWhitespace(referenceRecord.reference);
  if (referenceRecord.base && /^(?:\/\/|[A-Za-z][A-Za-z\d+.-]*:)/.test(reference)) {
    return {
      code: 'MOCKUP_UNRESOLVED_REF',
      file: referenceRecord.sourceRelativePath,
      ref: referenceRecord.reference,
    };
  }
  if (referenceRecord.base || isSkippedReference(classified)) return null;
  return resolveLocalReference(referenceRecord, fileSet)
    ? null
    : {
      code: 'MOCKUP_UNRESOLVED_REF',
      file: referenceRecord.sourceRelativePath,
      ref: referenceRecord.reference,
    };
}

async function inspectDist(distPath) {
  const files = listDistFiles(distPath);
  const fileSet = new Set(files.map((file) => file.relativePath));
  const violations = [];
  const references = [];

  for (const file of files) {
    const inspection = await inspectDistFile(file);
    references.push(...inspection.references);
    violations.push(...inspection.violations);
  }

  for (const referenceRecord of references) {
    const violation = referenceViolation(referenceRecord, fileSet);
    if (violation) violations.push(violation);
  }

  return { files, fileSet, references, violations };
}

function fileRequestPath(relativePath, prefix) {
  if (relativePath === 'index.html') return `${prefix}/`;
  return relativePath.endsWith('/index.html')
    ? `${prefix}/${relativePath.slice(0, -'index.html'.length)}`
    : `${prefix}/${relativePath}`;
}

function normalizedRequestPath(pathname, prefix) {
  if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) return null;
  const relative = pathname.slice(prefix.length).replace(/^\//, '');
  const decoded = decodeURIComponent(relative);
  const normalized = path.posix.normalize(decoded || '.');
  if (normalized === '..' || normalized.startsWith('../') || path.posix.isAbsolute(normalized)) return null;
  return normalized;
}

function requestTarget(pathname, prefix, fileSet) {
  const normalized = normalizedRequestPath(pathname, prefix);
  if (normalized === null) return null;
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
      if (referenceRecord.base || isSkippedReference(classifiedReference(referenceRecord))) continue;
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
  if (violation.code === 'MOCKUP_ROUTER_EMISSION' || violation.code === 'MOCKUP_ASSET_BASE_CARRIER') {
    return `${violation.code}:${violation.file}`;
  }
  if (violation.code === 'MOCKUP_SCRIPT_PARSE_ERROR') {
    return `${violation.code}:${violation.file}:${violation.location}`;
  }
  if (violation.code === 'MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF') {
    return `${violation.code}:${violation.file}:${violation.location}:${violation.ref}`;
  }
  return `${violation.code}:${violation.file}:${violation.ref}`;
}

module.exports = {
  ASSET_BASE_ATTRIBUTE,
  ASSET_BASE_SENTINEL,
  inspectDist,
  inspectHtml,
  renderViolation,
  runPrefixedServeCheck,
  transformDist,
};
