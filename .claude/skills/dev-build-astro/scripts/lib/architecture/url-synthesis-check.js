const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { escapeRegExp, lineNumberAt } = require('./scan-helpers.js');

const INLINE_URL_SYNTHESIS_CODE = 'INLINE_URL_SYNTHESIS';

function readAstroAttributeExpressions(source, propNames) {
  const attrRe = new RegExp(`\\b(${propNames.join('|')})\\s*=\\s*{`, 'g');
  const expressions = [];
  let match;
  while ((match = attrRe.exec(source))) {
    const expressionStart = attrRe.lastIndex;
    let index = expressionStart;
    let depth = 1;
    while (index < source.length && depth > 0) {
      const char = source[index];
      if (char === '{') depth++;
      if (char === '}') depth--;
      index++;
    }
    expressions.push({
      prop: match[1],
      index: match.index,
      expression: source.slice(expressionStart, index - 1)
    });
    attrRe.lastIndex = index;
  }
  return expressions;
}

function hasRouteTemplateSynthesis(expression) {
  return /`[^`]*\/[A-Za-z0-9_-]+\/[^`]*\$\{[^}]*\b(?:slug|service|location|category|product)\b[^}]*\}[^`]*`/i.test(expression)
    || /`[^`]*\$\{[^}]*\b(?:slug|service|location|category|product)\b[^}]*\}[^`]*\/[A-Za-z0-9_-]+[^`]*`/i.test(expression);
}

function hasReplaceCall(expression) {
  return /\.replace\s*\(/.test(expression);
}

function isIdentifierUsedAsHref(source, identifier) {
  const escaped = escapeRegExp(identifier);
  return new RegExp(`\\bhref\\s*=\\s*{\\s*${escaped}\\s*}`, 'm').test(source);
}

function relativeProjectPath(projectPath, file) {
  return path.relative(projectPath, file).replace(/\\/g, '/');
}

// Check 24: Inline URL synthesis detector (BLOCKING)
function checkInlineUrlSynthesis(projectPath) {
  const violations = [];
  const sourceDirs = [
    path.join(projectPath, 'src', 'components'),
    path.join(projectPath, 'src', 'pages')
  ];
  const astroFiles = sourceDirs.flatMap(dir => walkFiles(dir, '.astro'));

  for (const file of astroFiles) {
    const source = fs.readFileSync(file, 'utf-8');
    const relativeFile = relativeProjectPath(projectPath, file);

    for (const attr of readAstroAttributeExpressions(source, ['href', 'url', 'route'])) {
      if (hasReplaceCall(attr.expression)) {
        violations.push({
          code: INLINE_URL_SYNTHESIS_CODE,
          file: relativeFile,
          line: lineNumberAt(source, attr.index),
          detail: `${attr.prop} prop derives a route with .replace()`
        });
      } else if (hasRouteTemplateSynthesis(attr.expression)) {
        violations.push({
          code: INLINE_URL_SYNTHESIS_CODE,
          file: relativeFile,
          line: lineNumberAt(source, attr.index),
          detail: `${attr.prop} prop builds a route with a template literal and sibling slug`
        });
      }
    }

    const objectReplacePropRe = /\b(href|url|route)\s*:\s*([^,\n}]*\.replace\s*\([^,\n}]*)/g;
    let objectReplaceMatch;
    while ((objectReplaceMatch = objectReplacePropRe.exec(source))) {
      violations.push({
        code: INLINE_URL_SYNTHESIS_CODE,
        file: relativeFile,
        line: lineNumberAt(source, objectReplaceMatch.index),
        detail: `${objectReplaceMatch[1]} object prop derives a route with .replace()`
      });
    }

    const objectTemplatePropRe = /\b(href|url|route)\s*:\s*(`(?:\\.|[^`])*`)/g;
    let objectTemplateMatch;
    while ((objectTemplateMatch = objectTemplatePropRe.exec(source))) {
      if (hasRouteTemplateSynthesis(objectTemplateMatch[2])) {
        violations.push({
          code: INLINE_URL_SYNTHESIS_CODE,
          file: relativeFile,
          line: lineNumberAt(source, objectTemplateMatch.index),
          detail: `${objectTemplateMatch[1]} object prop builds a route with a template literal and sibling slug`
        });
      }
    }

    const localRouteRe = /\b(?:const|let|var)\s+(href|url|route)\s*=\s*([^;]*)\s*;?/g;
    let localMatch;
    while ((localMatch = localRouteRe.exec(source))) {
      if (hasReplaceCall(localMatch[2]) && isIdentifierUsedAsHref(source, localMatch[1])) {
        violations.push({
          code: INLINE_URL_SYNTHESIS_CODE,
          file: relativeFile,
          line: lineNumberAt(source, localMatch.index),
          detail: `${localMatch[1]} local derives a route with .replace() before flowing into href`
        });
      } else if (hasRouteTemplateSynthesis(localMatch[2]) && isIdentifierUsedAsHref(source, localMatch[1])) {
        violations.push({
          code: INLINE_URL_SYNTHESIS_CODE,
          file: relativeFile,
          line: lineNumberAt(source, localMatch.index),
          detail: `${localMatch[1]} local builds a route with a template literal and sibling slug before flowing into href`
        });
      }
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `${INLINE_URL_SYNTHESIS_CODE}: Found ${violations.length} inline URL synthesis violation(s)`
      : 'No inline URL synthesis found in components or pages'
  };
}

module.exports = { checkInlineUrlSynthesis };
