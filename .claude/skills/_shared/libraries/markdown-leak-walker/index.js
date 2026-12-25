const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');

const DEFAULT_STRIP_BLOCK_TAGS = new Set(['script', 'style', 'pre', 'code']);
const AUTHORING_LEXEME_DENYLIST_PATH = path.join(__dirname, '..', '..', 'constants', 'authoring-lexeme-denylist.json');
const LEAK_PATTERNS = [
  { name: 'bold-leak', pattern: /\*\*[^\s*]|[^\s*]\*\*/g },
  { name: 'italic-leak', pattern: /(?<!\*)\*[^\s*](?:[^*]*?[^\s*])?\*(?!\*)/g },
  { name: 'markdown-link-leak', pattern: /\[[^\]]+\]\(\/[^)]+\)/g },
  { name: 'heading-leak', pattern: /^[^\S\n]*#{1,4}\s+\S/gm },
  { name: 'inline-code-leak', pattern: /`[^`]+`/g },
  { name: 'image-leak', pattern: /!\[[^\]]*\]\([^)]+\)/g },
  { name: 'table-leak', pattern: /^[^\S\n]*(?:\|[^\S\n]*)?(?::?-+:?[^\S\n]*\|[^\S\n]*)+(?:(?::?-+:?|::)[^\S\n]*)?$/gm },
  { name: 'blockquote-leak', pattern: /> ["“]/g },
  { name: 'html-comment-leak', pattern: /<!-{2,}|-{2,}>|<![—–]/g }
];

const AUTHORING_LEXEME_DENYLIST = JSON.parse(fs.readFileSync(AUTHORING_LEXEME_DENYLIST_PATH, 'utf8'));
const LEXEME_RULES = AUTHORING_LEXEME_DENYLIST.entries.map(entry => ({
  name: 'authoring-lexeme-leak',
  pattern: new RegExp('(?<!\\w)' + escapeRegExp(entry.term) + '(?!\\w)', entry.caseSensitive ? 'g' : 'gi')
}));
const LEAK_RULES = LEAK_PATTERNS.concat(LEXEME_RULES);

class MarkdownLeakDistError extends Error {
  constructor(code, distPath) {
    super(`${code}: expected built HTML under ${distPath}`);
    this.name = 'MarkdownLeakDistError';
    this.code = code;
    this.distPath = distPath;
  }
}

function shouldStripBlock(tagName, _attributes) {
  return DEFAULT_STRIP_BLOCK_TAGS.has(tagName.toLowerCase());
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

function findHtmlFiles(distPath) {
  if (!fs.existsSync(distPath)) {
    throw new MarkdownLeakDistError('MISSING_DIST', distPath);
  }
  if (!fs.statSync(distPath).isDirectory()) {
    throw new MarkdownLeakDistError('DIST_NOT_DIRECTORY', distPath);
  }

  const htmlFiles = walkFiles(distPath, '.html');
  if (htmlFiles.length === 0) {
    throw new MarkdownLeakDistError('EMPTY_DIST', distPath);
  }
  return htmlFiles;
}

function stripBlockedBlocks(html, blockPredicate) {
  const document = parse5.parse(html, { sourceCodeLocationInfo: true });
  const skipped = [];
  const collect = (node) => {
    const location = node.sourceCodeLocation;
    if (location && (node.nodeName === '#comment' || (node.tagName && blockPredicate(node.tagName, node.attrs)))) {
      const { startOffset, endOffset, startTag } = location;
      // parse5 reports an unclosed raw-text element's end before the opening tag ends.
      skipped.push({ startOffset, endOffset: startTag && endOffset < startTag.endOffset ? html.length : endOffset });
      return;
    }
    for (const child of node.childNodes || []) collect(child);
    if (node.content) collect(node.content);
  };
  collect(document);

  let out = '';
  let cursor = 0;
  for (const { startOffset, endOffset } of skipped.sort((a, b) => a.startOffset - b.startOffset)) {
    if (startOffset < cursor) continue;
    out += html.slice(cursor, startOffset);
    out += html.slice(startOffset, endOffset).replace(/[^\n]/g, ' ');
    cursor = endOffset;
  }
  out += html.slice(cursor);
  return out;
}

function decodeEntityReference(entity) {
  const lower = entity.toLowerCase();
  if (lower === 'amp') return '&';
  if (lower === 'quot') return '"';
  if (lower === 'apos') return "'";
  if (lower === 'lt') return '<';
  if (lower === 'gt') return '>';
  if (lower.startsWith('#x')) return String.fromCodePoint(Number.parseInt(lower.slice(2), 16));
  if (lower.startsWith('#')) return String.fromCodePoint(Number.parseInt(lower.slice(1), 10));
  return `&${entity};`;
}

function decodeEntitiesWithMap(value) {
  const breaks = [{ decoded: 0, raw: 0 }];
  let text = '';
  let lastIndex = 0;
  let match;
  const entityPattern = /&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi;
  while ((match = entityPattern.exec(value))) {
    text += value.slice(lastIndex, match.index);
    breaks.push({ decoded: text.length, raw: match.index });
    text += decodeEntityReference(match[1]);
    breaks.push({ decoded: text.length, raw: match.index + match[0].length });
    lastIndex = match.index + match[0].length;
  }
  text += value.slice(lastIndex);
  return {
    text,
    rawIndexAt(decodedIndex) {
      let lo = 0;
      let hi = breaks.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (breaks[mid].decoded <= decodedIndex) lo = mid;
        else hi = mid - 1;
      }
      return breaks[lo].raw + (decodedIndex - breaks[lo].decoded);
    }
  };
}

function lineColumn(source, index) {
  const before = source.slice(0, index);
  const lines = before.split(/\r?\n/);
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

function snippet(value, index) {
  return value.slice(Math.max(0, index - 24), Math.min(value.length, index + 48)).replace(/\s+/g, ' ').trim();
}

function blankLiteralMarkers(decoded) {
  return decoded.replace(/[\[(]\*+[\])]/g, match => {
    const open = match[0];
    const close = match[match.length - 1];
    const paired = (open === '(' && close === ')') || (open === '[' && close === ']');
    return paired ? ' '.repeat(match.length) : match;
  });
}

function collectPatternFindings(filePath, original, decoded, offset, attributeName, rawStart, rawIndexAt) {
  const findings = [];
  const emphasisText = blankLiteralMarkers(decoded);
  for (const rule of LEAK_RULES) {
    rule.pattern.lastIndex = 0;
    const target = (rule.name === 'bold-leak' || rule.name === 'italic-leak') ? emphasisText : decoded;
    let match;
    while ((match = rule.pattern.exec(target))) {
      const lineRule = rule.name === 'heading-leak' || rule.name === 'table-leak';
      const location = lineColumn(original, lineRule ? rawStart + rawIndexAt(match.index) : offset + match.index);
      findings.push({
        file: filePath,
        line: location.line,
        column: location.column,
        reason: attributeName ? `${rule.name}:${attributeName}` : rule.name,
        snippet: snippet(decoded, match.index)
      });
    }
  }
  return findings;
}

function scanTextSegments(filePath, html) {
  const findings = [];
  const tagPattern = /<[^>]*>/g;
  let cursor = 0;
  let match;
  const scanSegment = (rawText, start) => {
    const decodedInfo = decodeEntitiesWithMap(rawText);
    findings.push(...collectPatternFindings(filePath, html, decodedInfo.text, start, null, start, decodedInfo.rawIndexAt));
  };
  while ((match = tagPattern.exec(html))) {
    if (match.index > cursor) scanSegment(html.slice(cursor, match.index), cursor);
    cursor = tagPattern.lastIndex;
  }
  if (cursor < html.length) scanSegment(html.slice(cursor), cursor);
  return findings;
}

function scanAttributes(filePath, html, attributes) {
  const findings = [];
  const tagPattern = /<[^>]*>/g;
  let tagMatch;
  while ((tagMatch = tagPattern.exec(html))) {
    const tag = tagMatch[0];
    for (const attr of attributes) {
      const attrPattern = new RegExp(`\\b${attr.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\s*=\\s*(['"])([\\s\\S]*?)\\1`, 'gi');
      let attrMatch;
      while ((attrMatch = attrPattern.exec(tag))) {
        const decodedInfo = decodeEntitiesWithMap(attrMatch[2]);
        const valueStart = tagMatch.index + attrMatch.index + attrMatch[0].length - attrMatch[2].length - 1;
        findings.push(...collectPatternFindings(
          filePath,
          html,
          decodedInfo.text,
          tagMatch.index + attrMatch.index,
          attr,
          valueStart,
          decodedInfo.rawIndexAt
        ));
      }
    }
  }
  return findings;
}

function scanHtml(filePath, html, attributes, options = {}) {
  const blockPredicate = options.shouldStripBlock || shouldStripBlock;
  const stripped = stripBlockedBlocks(html, blockPredicate);
  return [
    ...scanTextSegments(filePath, stripped),
    ...scanAttributes(filePath, stripped, attributes)
  ];
}

function loadWriterContentAttributes(manifestPath) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  return manifest.attributes;
}

function scanDist(distPath, options) {
  const manifestPath = options.writerContentAttributesPath;
  const attributes = loadWriterContentAttributes(manifestPath);
  return findHtmlFiles(distPath).flatMap(file => {
    const html = fs.readFileSync(file, 'utf8');
    return scanHtml(file, html, attributes, { shouldStripBlock: options.shouldStripBlock });
  });
}

function formatFinding(finding) {
  return `${finding.file}:${finding.line}:${finding.column} reason: ${finding.reason}: ${JSON.stringify(finding.snippet)}`;
}

module.exports = {
  scanDist,
  scanHtml,
  shouldStripBlock,
  MarkdownLeakDistError,
  formatFinding
};
