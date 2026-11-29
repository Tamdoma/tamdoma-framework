const fs = require('fs');
const path = require('path');
const { parse: parseHtml } = require('node-html-parser');
const postcss = require('postcss');
const selectorParser = require('postcss-selector-parser');
const babelParser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const MOTION_SELECTOR = '[data-animate]';
const VISIBLE_CLASS = 'motion-visible';
const DELAY_ATTRIBUTE = 'data-delay';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const PERSISTENT_HIDE_VALUES = Object.freeze({
  opacity: Object.freeze(['0']),
  visibility: Object.freeze(['hidden']),
  transform: Object.freeze(['scale(0)', 'scaleX(0)', 'scaleY(0)'])
});
const FAILURE_CODES = Object.freeze({
  HIDE_WITHOUT_DRIVER: 'MOTION_HIDE_WITHOUT_DRIVER',
  TERMINAL_STATE_MISSING: 'MOTION_TERMINAL_STATE_MISSING',
  DRIVER_UNVERIFIABLE: 'MOTION_DRIVER_UNVERIFIABLE',
  CONTRACT_DRIFT: 'MOTION_CONTRACT_DRIFT'
});

class MotionVocabularyInputError extends Error {
  constructor(code, source, parser, cause) {
    const record = typeof source === 'string'
      ? { path: source, baseLine: 1, baseColumn: 1 }
      : source;
    const localLine = cause.loc?.line ?? cause.line ?? 1;
    const localColumn = cause.loc ? cause.loc.column + 1 : (cause.column ?? 1);
    const line = record.baseLine + localLine - 1;
    const column = localLine === 1 ? record.baseColumn + localColumn - 1 : localColumn;
    super(`${code}:${record.path}:${line}:${column}:${parser}: ${cause.message}`);
    this.name = 'MotionVocabularyInputError';
    this.code = code;
    this.file = record.path;
    this.line = line;
    this.column = column;
    this.parser = parser;
    this.cause = cause;
  }
}

function normalizePath(filePath) {
  return filePath.replace(/\\/g, '/');
}

function locationAt(record, offset) {
  const before = record.content.slice(0, offset);
  const lines = before.split(/\r?\n/);
  return {
    line: record.baseLine + lines.length - 1,
    column: lines.length === 1 ? record.baseColumn + lines[0].length : lines[lines.length - 1].length + 1
  };
}

function embeddedRecord(record, kind, content, offset) {
  const location = locationAt(record, offset);
  return { path: record.path, kind, content, baseLine: location.line, baseColumn: location.column };
}

const EXECUTABLE_SCRIPT_TYPES = new Set([
  'module',
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript',
  'text/jscript',
  'text/livescript',
  'text/x-ecmascript',
  'text/x-javascript'
]);

function scriptIsExecutable(attributesText) {
  const attributes = new Map();
  for (const match of attributesText.matchAll(/([^\s/>"'=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    const name = match[1].toLowerCase();
    if (!attributes.has(name)) attributes.set(name, match[2] ?? match[3] ?? match[4] ?? '');
  }
  if (attributes.has('src')) return false;
  const type = (attributes.get('type') ?? '').trim().toLowerCase();
  return type === '' || EXECUTABLE_SCRIPT_TYPES.has(type);
}

// The Astro frontmatter lexer, ported from the compiler's own scanner
// (biome_html_parser's JsScanner subset embedded in @astrojs/compiler-rs), so the
// template boundary is exactly what `astro build` compiles and no valid project
// can be read as a browser script.
const SCANNER_WHITESPACE = ' \t\n\r\f';
const LEXER_WHITESPACE = ' \t\n\v\f\r';

function isScannerWhitespace(char) {
  return SCANNER_WHITESPACE.includes(char);
}

function isJsWordByte(char) {
  return /[\w$]/.test(char);
}

// The reserved words an expression can directly follow. Contextual keywords such
// as `of` stay out because they are also plain names, and a word after `.` or `#`
// is a property name, like the operand in `pool.yield / 100`.
function endsWithExpressionKeyword(code) {
  let start = code.length;
  while (start > 0 && isJsWordByte(code[start - 1])) start -= 1;
  let before = start - 1;
  while (before >= 0 && isScannerWhitespace(code[before])) before -= 1;
  if (before >= 0 && (code[before] === '.' || code[before] === '#')) return false;
  const word = code.slice(start);
  return ['await', 'case', 'delete', 'do', 'else', 'in', 'instanceof', 'new', 'return', 'throw', 'typeof', 'void', 'yield'].includes(word);
}

function slashStartsRegex(scanned) {
  let end = scanned.length - 1;
  while (end >= 0 && isScannerWhitespace(scanned[end])) end -= 1;
  if (end < 0) return true;
  const char = scanned[end];
  if (isJsWordByte(char) && char !== '$' && !/[0-9]/.test(char)) {
    return endsWithExpressionKeyword(scanned.slice(0, end + 1));
  }
  if ('$)]`+-'.includes(char) || /[0-9]/.test(char)) return false;
  return true;
}

// Whether the previous token leaves the scanner where an operand must start
// (after `(`, `,`, `=`, `=>`, `return`, ...), so a `/` there can only open a
// regex literal, never close a tag.
function atOperandStart(scanned) {
  let end = scanned.length - 1;
  while (end >= 0 && isScannerWhitespace(scanned[end])) end -= 1;
  if (end < 0) return true;
  const char = scanned[end];
  if (char === '>') return end > 0 && scanned[end - 1] === '=';
  if ('(,=:[!&?;{~^%*|'.includes(char)) return true;
  if (isJsWordByte(char) && char !== '$' && !/[0-9]/.test(char)) {
    return endsWithExpressionKeyword(scanned.slice(0, end + 1));
  }
  return false;
}

function scanFrontmatterBody(body) {
  let position = 0;
  const stack = [];
  const advance = (count) => {
    position = Math.min(position + count, body.length);
  };
  const scanned = () => body.slice(0, position);
  const skipString = (quote) => {
    advance(1);
    while (position < body.length) {
      const char = body[position];
      advance(1);
      if (char === '\\') {
        advance(1);
      } else if (char === quote) {
        break;
      }
    }
  };
  const skipLineComment = () => {
    while (position < body.length) {
      const char = body[position];
      advance(1);
      if (char === '\n') break;
    }
  };
  const skipBlockComment = () => {
    while (position < body.length) {
      if (body[position] === '*' && body[position + 1] === '/') {
        advance(2);
        return;
      }
      advance(1);
    }
  };
  const skipRegex = () => {
    let inCharacterClass = false;
    while (position < body.length) {
      const char = body[position];
      advance(1);
      if (char === '\\') {
        advance(1);
      } else if (char === '[') {
        inCharacterClass = true;
      } else if (char === ']') {
        inCharacterClass = false;
      } else if (char === '/' && !inCharacterClass) {
        break;
      }
    }
  };
  const skipSlash = () => {
    const next = body[position + 1];
    if (next === '/') {
      advance(2);
      skipLineComment();
    } else if (next === '*') {
      advance(2);
      skipBlockComment();
    } else if (next === '>' && !atOperandStart(scanned())) {
      advance(1);
    } else if (body[position - 1] !== '<' && slashStartsRegex(scanned())) {
      advance(1);
      skipRegex();
    } else {
      advance(1);
    }
  };
  while (position < body.length) {
    const char = body[position];
    const top = stack[stack.length - 1];
    if (top === 'template') {
      if (char === '\\') {
        advance(2);
      } else if (char === '`') {
        stack.pop();
        advance(1);
      } else if (char === '$' && body[position + 1] === '{') {
        stack.push({ kind: 'code', closer: '}' });
        advance(2);
      } else {
        advance(1);
      }
    } else if (char === '"' || char === "'") {
      skipString(char);
    } else if (char === '`') {
      stack.push('template');
      advance(1);
    } else if (char === '/') {
      skipSlash();
    } else if (char === '{') {
      stack.push({ kind: 'code', closer: '}' });
      advance(1);
    } else if (char === '}') {
      if (top && top.kind === 'code' && top.closer === '}') stack.pop();
      advance(1);
    } else if (char === '-' && stack.length === 0 && body.startsWith('---', position)) {
      return position;
    } else {
      advance(1);
    }
  }
  return body.length;
}

function frontmatterEnd(code) {
  // Frontmatter detection mirrors the compiler's byte scan: the first `---` run
  // anywhere before a `<`, `{` or `}` byte opens the component script, whatever
  // text precedes it. Markup before the fence disqualifies it.
  let position = -1;
  let dashes = 0;
  for (let index = 0; index < code.length; index += 1) {
    const char = code[index];
    if (char === '<' || char === '{' || char === '}') return 0;
    if (char === '-') {
      dashes += 1;
      if (dashes === 3) {
        position = index - 2;
        break;
      }
    } else {
      dashes = 0;
    }
  }
  if (position === -1) return 0;
  let content = position + 3;
  while (content < code.length && LEXER_WHITESPACE.includes(code[content])) content += 1;
  // Frontmatter never starts with markup: a `<` as the first content byte ends
  // it at once, so the template starts there.
  if (code[content] === '<') return content;
  const body = code.slice(position + 3);
  const fence = scanFrontmatterBody(body);
  // Without a closing fence the compiler treats the whole file as template
  // text, dashes included, so nothing is skipped.
  if (fence === body.length) return 0;
  return position + 3 + fence + 3;
}

function extractMarkupSourceRecords(record) {
  const scanStart = record.kind === 'astro' ? frontmatterEnd(record.content) : 0;
  const template = record.content.slice(scanStart);
  try {
    parseHtml(template);
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_HTML_PARSE_ERROR', record, 'node-html-parser', error);
  }

  const records = [];

  for (const match of template.matchAll(/<(style|script)(\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi)) {
    const isStyle = match[1].toLowerCase() === 'style';
    if (!isStyle && !scriptIsExecutable(match[2] ?? '')) continue;
    records.push(embeddedRecord(record, isStyle ? 'css' : 'js', match[3], scanStart + match.index + match[0].indexOf(match[3])));
  }

  for (const match of template.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)) {
    const tagStart = template.lastIndexOf('<', match.index);
    const tagPrefix = template.slice(tagStart).match(/^<(?:[^>"']|"[^"]*"|'[^']*')*>/)[0];
    const tagName = tagPrefix.match(/^<([A-Za-z][\w-]*)/)?.[1]?.toLowerCase() ?? '*';
    const id = tagPrefix.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
    const classes = tagPrefix.match(/\bclass\s*=\s*["']([^"']+)["']/i)?.[1].trim().split(/\s+/).filter(Boolean) ?? [];
    const animate = tagPrefix.match(/\bdata-animate(?:\s*=\s*["']([^"']+)["'])?/i);
    const selector = `${tagName}${id ? `#${id}` : ''}${classes.map((value) => `.${value}`).join('')}${animate ? (animate[1] ? `[data-animate="${animate[1]}"]` : '[data-animate]') : ''}[style]`;
    records.push({
      ...embeddedRecord(record, 'inline-style', match[2], scanStart + match.index + match[0].indexOf(match[2])),
      selector
    });
  }
  return records;
}

function normalizeSourceRecords(sourceRecords) {
  return sourceRecords.flatMap((record) => {
    const normalized = {
      path: normalizePath(record.path),
      kind: record.kind,
      content: record.content,
      baseLine: record.baseLine ?? 1,
      baseColumn: record.baseColumn ?? 1,
      ...(record.selector ? { selector: record.selector } : {})
    };
    return normalized.kind === 'html' || normalized.kind === 'astro'
      ? extractMarkupSourceRecords(normalized)
      : [normalized];
  });
}

function isPersistentHide(property, value) {
  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim();
  if (property === 'opacity' || property === 'visibility') return PERSISTENT_HIDE_VALUES[property].includes(normalized);
  if (property !== 'transform') return false;
  return /(^|\s)(scale|scalex|scaley)\(0(?:\.0+)?\)(\s|$)/.test(normalized);
}

function isVisibleDeclaration(property, value) {
  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim();
  if (property === 'opacity') return normalized === '1';
  if (property === 'visibility') return normalized === 'visible';
  if (property !== 'transform') return false;
  return normalized === 'none' || /(^|\s)(scale|scalex|scaley)\(1(?:\.0+)?\)(\s|$)/.test(normalized);
}

function hasAncestor(node, predicate) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (predicate(parent)) return true;
  }
  return false;
}

function selectorIsExcluded(selector) {
  return /::?(before|after)\b/i.test(selector);
}

function selectorHasNativeState(selector) {
  return /:(hover|focus-visible|checked|target)\b/i.test(selector) || /\[open(?:[\]=]|$)/i.test(selector);
}

function selectorLooksLikeReveal(selector) {
  return /\bdata-animate\b/i.test(selector);
}

function ruleSelectorParts(selector) {
  try {
    const root = selectorParser().astSync(selector);
    return root.nodes.map((entry) => {
      const compounds = [[]];
      const combinators = [];
      for (const node of entry.nodes) {
        if (node.type === 'combinator') {
          combinators.push(node.value.trim() || ' ');
          compounds.push([]);
          continue;
        }
        const constraints = compounds[compounds.length - 1];
        if (node.type === 'class') constraints.push(`.${node.value}`);
        if (node.type === 'id') constraints.push(`#${node.value}`);
        if (node.type === 'tag' && node.value !== '*') constraints.push(node.value.toLowerCase());
        if (node.type === 'attribute') {
          constraints.push({
            type: 'attribute',
            attribute: node.attribute,
            operator: node.operator ?? null,
            value: node.value ?? null,
            insensitive: node.insensitive === true
          });
        }
        if (node.type === 'pseudo') constraints.push(node.toString());
      }
      return { compounds, combinators };
    });
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_SELECTOR_PARSE_ERROR', '<selector>', 'postcss-selector-parser', error);
  }
}

function createSelectorPartsResolver() {
  const cache = new Map();
  return (selector) => {
    if (!cache.has(selector)) cache.set(selector, ruleSelectorParts(selector));
    return cache.get(selector);
  };
}

function attributeConstraintCovers(queryConstraint, candidateConstraints) {
  if (typeof queryConstraint === 'string') return candidateConstraints.includes(queryConstraint);
  return candidateConstraints.some((candidateConstraint) => {
    if (typeof candidateConstraint === 'string'
      || candidateConstraint.attribute !== queryConstraint.attribute) return false;
    if (queryConstraint.operator === null) return true;
    return candidateConstraint.operator === queryConstraint.operator
      && candidateConstraint.value === queryConstraint.value
      && (queryConstraint.insensitive || !candidateConstraint.insensitive);
  });
}

function selectorCovers(querySelector, candidateSelector, selectorParts) {
  const queryParts = selectorParts(querySelector);
  const candidateParts = selectorParts(candidateSelector);
  const branchCovers = (query, candidate) => {
    const queryCompounds = query.compounds;
    const candidateCompounds = candidate.compounds;
    if (queryCompounds.length > candidateCompounds.length) return false;
    const matches = (queryIndex, candidateIndex) => {
      const queryConstraints = queryCompounds[queryIndex];
      if (!queryConstraints.every((constraint) => attributeConstraintCovers(constraint, candidateCompounds[candidateIndex]))) return false;
      if (queryIndex === 0) return true;
      const combinator = query.combinators[queryIndex - 1];
      if (combinator === '>') {
        return candidateIndex > 0
          && candidate.combinators[candidateIndex - 1] === '>'
          && matches(queryIndex - 1, candidateIndex - 1);
      }
      if (combinator === ' ') {
        for (let previousIndex = candidateIndex - 1; previousIndex >= 0; previousIndex -= 1) {
          const pathCombinators = candidate.combinators.slice(previousIndex, candidateIndex);
          if (!pathCombinators.every((value) => value === ' ' || value === '>')) continue;
          if (matches(queryIndex - 1, previousIndex)) return true;
        }
        return false;
      }
      return candidateIndex > 0
        && candidate.combinators[candidateIndex - 1] === combinator
        && matches(queryIndex - 1, candidateIndex - 1);
    };
    return matches(queryCompounds.length - 1, candidateCompounds.length - 1);
  };
  return candidateParts.every((candidate) => queryParts.some((query) => branchCovers(query, candidate)));
}

function selectorTargetConstraints(selector, selectorParts) {
  return selectorParts(selector).flatMap(({ compounds }) => compounds[compounds.length - 1]);
}

function selectorBranches(selector) {
  try {
    return selectorParser().astSync(selector).nodes.map((branch) => branch.toString());
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_SELECTOR_PARSE_ERROR', '<selector>', 'postcss-selector-parser', error);
  }
}

function nativeStateBaseSelectors(selector) {
  try {
    return selectorParser().astSync(selector).nodes.flatMap((branch) => {
      const base = branch.clone();
      const nativeStates = base.nodes.filter((node) => (
        (node.type === 'pseudo' && /^:(hover|focus-visible|checked|target)$/i.test(node.value))
        || (node.type === 'attribute' && node.attribute.toLowerCase() === 'open' && !node.operator)
      ));
      if (nativeStates.length === 0) return [];
      nativeStates.forEach((node) => node.remove());
      return [base.toString()];
    });
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_SELECTOR_PARSE_ERROR', '<selector>', 'postcss-selector-parser', error);
  }
}

function parseCssRecord(record) {
  try {
    return postcss.parse(record.content, { from: record.path });
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_CSS_PARSE_ERROR', record, 'postcss', error);
  }
}

function findingLocation(record, node) {
  const localLine = node.source?.start?.line ?? 1;
  const localColumn = node.source?.start?.column ?? 1;
  return {
    line: record.baseLine + localLine - 1,
    column: localLine === 1 ? record.baseColumn + localColumn - 1 : localColumn
  };
}

function extractCssEvidence(records, selectorParts) {
  const candidates = [];
  const terminalRules = [];
  for (const record of records.filter((entry) => entry.kind === 'css')) {
    const root = parseCssRecord(record);
    const keyframeTerminalProperties = new Map();
    root.walkAtRules((atRule) => {
      if (!atRule.name.toLowerCase().includes('keyframes')) return;
      const properties = new Set();
      atRule.walkRules((rule) => {
        if (!/(^|,)\s*(to|100%)\s*(,|$)/i.test(rule.selector)) return;
        rule.walkDecls((decl) => {
          if (isVisibleDeclaration(decl.prop.toLowerCase(), decl.value)) properties.add(decl.prop.toLowerCase());
        });
      });
      keyframeTerminalProperties.set(atRule.params.trim(), properties);
    });
    root.walkRules((rule) => {
      if (hasAncestor(rule, (parent) => parent.type === 'atrule' && (
        parent.name.toLowerCase().includes('keyframes')
        || (parent.name.toLowerCase() === 'media' && parent.params.toLowerCase().includes(REDUCED_MOTION_QUERY))
      ))) return;
      const declarations = rule.nodes.filter((node) => node.type === 'decl');
      const visible = declarations.filter((decl) => isVisibleDeclaration(decl.prop.toLowerCase(), decl.value));
      if (visible.length > 0) terminalRules.push({ selector: rule.selector, declarations: visible });
      if (selectorIsExcluded(rule.selector) || !selectorLooksLikeReveal(rule.selector)) return;
      for (const decl of declarations.filter((entry) => isPersistentHide(entry.prop.toLowerCase(), entry.value))) {
        const animationValue = declarations
          .filter((entry) => entry.prop.toLowerCase() === 'animation' || entry.prop.toLowerCase() === 'animation-name')
          .map((entry) => entry.value)
          .join(' ');
        const selfDrivenKeyframe = [...keyframeTerminalProperties.entries()].some(([name, properties]) => (
          new RegExp(`(^|\\s|,)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|,|$)`).test(animationValue)
          && properties.has(decl.prop.toLowerCase())
        ));
        if (selfDrivenKeyframe) continue;
        const location = findingLocation(record, decl);
        candidates.push({
          file: record.path,
          line: location.line,
          column: location.column,
          selector: rule.selector,
          declaration: `${decl.prop}: ${decl.value}`,
          context: rule.toString(),
          nativeState: selectorHasNativeState(rule.selector)
        });
      }
    });
  }

  for (const record of records.filter((entry) => entry.kind === 'inline-style' && selectorLooksLikeReveal(entry.selector))) {
    const root = parseCssRecord({ ...record, content: `x{${record.content}}` });
    root.walkDecls((decl) => {
      if (!isPersistentHide(decl.prop.toLowerCase(), decl.value)) return;
      const offset = record.content.indexOf(decl.toString());
      const location = locationAt(record, Math.max(0, offset));
      candidates.push({
        file: record.path,
        line: location.line,
        column: location.column,
        selector: record.selector,
        declaration: `${decl.prop}: ${decl.value}`,
        context: record.content
      });
    });
  }
  const filteredCandidates = candidates.filter((candidate) => {
    const hiddenProperty = candidate.declaration.split(':', 1)[0].toLowerCase();
    const hiddenNativeStateRestores = candidate.nativeState && terminalRules.some((terminal) => (
      selectorCovers(terminal.selector, candidate.selector, selectorParts)
      && terminal.declarations.some((declaration) => declaration.prop.toLowerCase() === hiddenProperty)
    ));
    const nativeTerminalBases = terminalRules
      .filter((terminal) => terminal.declarations.some((declaration) => declaration.prop.toLowerCase() === hiddenProperty))
      .flatMap((terminal) => nativeStateBaseSelectors(terminal.selector));
    const terminalNativeStateRestores = nativeTerminalBases.length > 0
      && selectorCovers(nativeTerminalBases.join(','), candidate.selector, selectorParts);
    return !hiddenNativeStateRestores && !terminalNativeStateRestores;
  }).map(({ nativeState, ...candidate }) => candidate);
  return { candidates: filteredCandidates, terminalRules };
}

function parseJsRecord(record) {
  try {
    return babelParser.parse(record.content, {
      sourceType: 'unambiguous',
      plugins: ['typescript', 'jsx', 'decorators-legacy', 'importAttributes']
    });
  } catch (error) {
    throw new MotionVocabularyInputError('MOTION_JS_PARSE_ERROR', record, 'babel', error);
  }
}

function literalValue(node, bindings, referenceBindings) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  if (node?.type === 'Identifier') return bindings.get(referenceBindings.get(node)) ?? null;
  return null;
}

function unwrapQuery(node, referenceBindings, documentAliases) {
  if (node?.type === 'CallExpression'
    && node.callee?.type === 'MemberExpression'
    && node.callee.object?.type === 'Identifier'
    && node.callee.object.name === 'Array'
    && !referenceBindings.has(node.callee.object)
    && node.callee.property?.name === 'from') {
    return unwrapQuery(node.arguments[0], referenceBindings, documentAliases);
  }
  if (node?.type !== 'CallExpression' || node.callee?.type !== 'MemberExpression') return null;
  const target = node.callee.object;
  if (node.callee.property?.name !== 'querySelectorAll' || target?.type !== 'Identifier') return null;
  const isDocument = target.name === 'document'
    ? !referenceBindings.has(target)
    : documentAliases.has(referenceBindings.get(target));
  return isDocument ? node : null;
}

function mutationTargetMatches(node, targetBindings, referenceBindings) {
  if (node?.type === 'Identifier') return targetBindings.includes(referenceBindings.get(node));
  return node?.type === 'MemberExpression'
    && node.property?.name === 'target'
    && node.object?.type === 'Identifier'
    && targetBindings.includes(referenceBindings.get(node.object));
}

function mutationsFromExpression(node, targetBindings, bindings, referenceBindings) {
  if (node?.type === 'CallExpression' && node.callee?.type === 'MemberExpression') {
    const callee = node.callee;
    if (callee.property?.name === 'toggle' && callee.object?.type === 'MemberExpression' && callee.object.property?.name === 'classList') {
      const target = callee.object.object;
      if (mutationTargetMatches(target, targetBindings, referenceBindings)) {
        const value = literalValue(node.arguments[0], bindings, referenceBindings);
        const force = node.arguments[1];
        if (!value || force?.type !== 'BooleanLiteral') return [{ type: 'computed' }];
        return force.value ? [{ type: 'class', value }] : [];
      }
    }
    if (callee.property?.name === 'add' && callee.object?.type === 'MemberExpression' && callee.object.property?.name === 'classList') {
      const target = callee.object.object;
      if (mutationTargetMatches(target, targetBindings, referenceBindings)) {
        const values = node.arguments.map((argument) => literalValue(argument, bindings, referenceBindings));
        return values.length > 0 && values.every(Boolean)
          ? values.map((value) => ({ type: 'class', value }))
          : [{ type: 'computed' }];
      }
    }
    if (callee.property?.name === 'setProperty' && callee.object?.type === 'MemberExpression' && callee.object.property?.name === 'style') {
      const target = callee.object.object;
      if (mutationTargetMatches(target, targetBindings, referenceBindings)) {
        const property = literalValue(node.arguments[0], bindings, referenceBindings);
        const value = literalValue(node.arguments[1], bindings, referenceBindings);
        return [property && value ? { type: 'style', property, value } : { type: 'computed' }];
      }
    }
  }
  if (node?.type === 'AssignmentExpression' && node.left?.type === 'MemberExpression') {
    const styleMember = node.left.object;
    if (styleMember?.type === 'MemberExpression' && styleMember.property?.name === 'style') {
      const target = styleMember.object;
      if (mutationTargetMatches(target, targetBindings, referenceBindings)) {
        const property = node.left.property?.name;
        const value = literalValue(node.right, bindings, referenceBindings);
        return [property && value ? { type: 'style', property, value } : { type: 'computed' }];
      }
    }
  }
  return [];
}

function visitExecutableNodes(node, visitor, root = true) {
  if (!node || typeof node !== 'object') return;
  if (!root && ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) return;
  visitor(node);
  for (const [key, value] of Object.entries(node)) {
    if (['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments'].includes(key)) continue;
    if (Array.isArray(value)) value.forEach((entry) => visitExecutableNodes(entry, visitor, false));
    else if (value && typeof value === 'object') visitExecutableNodes(value, visitor, false);
  }
}

function collectMutations(body, targetBindings, bindings, helpers, referenceBindings) {
  const mutations = [];
  visitExecutableNodes(body, (node) => {
    mutations.push(...mutationsFromExpression(node, targetBindings, bindings, referenceBindings));
    const helperBinding = node.callee?.type === 'Identifier' ? referenceBindings.get(node.callee) : null;
    if (node.type === 'CallExpression' && helpers.has(helperBinding)) {
      const first = node.arguments[0];
      if (mutationTargetMatches(first, targetBindings, referenceBindings)) mutations.push(...helpers.get(helperBinding));
    }
  });
  return mutations;
}

function observerMutationsFor(body, elementBinding, observers, referenceBindings) {
  const observerBindings = new Set();
  visitExecutableNodes(body, (node) => {
    if (node.type === 'CallExpression'
      && node.callee?.type === 'MemberExpression'
      && node.callee.object?.type === 'Identifier'
      && node.callee.property?.name === 'observe'
      && node.arguments[0]?.type === 'Identifier'
      && referenceBindings.get(node.arguments[0]) === elementBinding) {
      observerBindings.add(referenceBindings.get(node.callee.object));
    }
  });
  return [...observerBindings].flatMap((binding) => observers.get(binding) ?? []);
}

function collectBindingContext(ast) {
  const referenceBindings = new Map();
  const constantBindings = new Set();
  traverse(ast, {
    Identifier(pathRef) {
      const binding = pathRef.scope.getBinding(pathRef.node.name);
      if (!binding) return;
      referenceBindings.set(pathRef.node, binding.identifier);
      if (binding.constant) constantBindings.add(binding.identifier);
    }
  });
  const documentAliases = new Set();
  traverse(ast, {
    VariableDeclarator(pathRef) {
      const { node } = pathRef;
      if (node.id.type !== 'Identifier' || pathRef.parentPath.node.kind !== 'const') return;
      const binding = referenceBindings.get(node.id);
      if (!constantBindings.has(binding)) return;
      if (node.init?.type === 'Identifier' && node.init.name === 'document' && !referenceBindings.has(node.init)) {
        documentAliases.add(binding);
      }
    }
  });
  return { referenceBindings, constantBindings, documentAliases };
}

function collectLiteralBindings(ast, referenceBindings) {
  const bindings = new Map();
  traverse(ast, {
    VariableDeclarator(pathRef) {
      const { node } = pathRef;
      if (node.id.type !== 'Identifier' || pathRef.parentPath.node.kind !== 'const') return;
      const value = literalValue(node.init, bindings, referenceBindings);
      if (value !== null) bindings.set(referenceBindings.get(node.id), value);
    }
  });
  return bindings;
}

function collectHelperMutations(ast, bindings, referenceBindings, constantBindings) {
  const helpers = new Map();
  traverse(ast, {
    FunctionDeclaration(pathRef) {
      const { node } = pathRef;
      if (!node.id || node.params[0]?.type !== 'Identifier') return;
      if (!constantBindings.has(referenceBindings.get(node.id))
        || !constantBindings.has(referenceBindings.get(node.params[0]))) return;
      helpers.set(
        referenceBindings.get(node.id),
        collectMutations(node.body, [referenceBindings.get(node.params[0])], bindings, new Map(), referenceBindings)
      );
    }
  });
  return helpers;
}

function iterationSourceBinding(value, referenceBindings) {
  if (value?.type === 'Identifier') return referenceBindings.get(value);
  if (value?.type === 'CallExpression'
    && value.callee?.type === 'MemberExpression'
    && value.callee.property?.name === 'filter') {
    return iterationSourceBinding(value.callee.object, referenceBindings);
  }
  return null;
}

function collectObserverCallbackMutations(callback, bindings, helpers, referenceBindings, constantBindings) {
  if (callback?.type !== 'ArrowFunctionExpression' && callback?.type !== 'FunctionExpression') return [];
  const entriesBinding = callback.params[0]?.type === 'Identifier' ? referenceBindings.get(callback.params[0]) : null;
  if (!constantBindings.has(entriesBinding)) return [];
  const observerMutations = [];
  visitExecutableNodes(callback.body, (node) => {
    if (node.type !== 'CallExpression'
      || node.callee?.type !== 'MemberExpression'
      || iterationSourceBinding(node.callee.object, referenceBindings) !== entriesBinding
      || !['forEach', 'filter'].includes(node.callee.property?.name)) return;
    const entryCallback = node.arguments[0];
    if (entryCallback?.params?.[0]?.type !== 'Identifier') return;
    const entryBinding = referenceBindings.get(entryCallback.params[0]);
    if (!constantBindings.has(entryBinding)) return;
    observerMutations.push(...collectMutations(entryCallback.body, [entryBinding], bindings, helpers, referenceBindings));
  });
  return observerMutations;
}

function collectVariableEvidence(ast, bindings, helpers, referenceBindings, constantBindings, documentAliases) {
  const collections = new Map();
  const observers = new Map();
  traverse(ast, {
    VariableDeclarator(pathRef) {
      const { node } = pathRef;
      if (node.id.type !== 'Identifier') return;
      const declarationBinding = referenceBindings.get(node.id);
      const query = unwrapQuery(node.init, referenceBindings, documentAliases);
      if (query && constantBindings.has(declarationBinding)) {
        collections.set(declarationBinding, {
          selector: literalValue(query.arguments[0], bindings, referenceBindings),
          owner: pathRef.getFunctionParent()?.node ?? ast.program
        });
      }
      if (!constantBindings.has(declarationBinding)
        || node.init?.type !== 'NewExpression'
        || node.init.callee?.name !== 'IntersectionObserver') return;
      observers.set(
        declarationBinding,
        collectObserverCallbackMutations(node.init.arguments[0], bindings, helpers, referenceBindings, constantBindings)
      );
    }
  });
  return { collections, observers };
}

function resolveCollectionSelector(source, pathRef, ast, bindings, referenceBindings, collections, documentAliases) {
  const inlineQuery = unwrapQuery(source, referenceBindings, documentAliases);
  if (inlineQuery) return { selector: literalValue(inlineQuery.arguments[0], bindings, referenceBindings) };
  const collectionBinding = source?.type === 'Identifier' ? referenceBindings.get(source) : null;
  const collection = collections.get(collectionBinding);
  if (!collection || collection.owner !== (pathRef.getFunctionParent()?.node ?? ast.program)) return null;
  return { selector: collection.selector };
}

function buildDriverEvidence(selector, body, elementBinding, recordPath, context) {
  if (!context.constantBindings.has(elementBinding)) return null;
  const mutations = collectMutations(body, [elementBinding], context.bindings, context.helpers, context.referenceBindings);
  const observerMutations = observerMutationsFor(body, elementBinding, context.observers, context.referenceBindings);
  const allMutations = [...mutations, ...observerMutations];
  if (allMutations.length === 0) return null;
  return selector == null
    ? { type: 'computed', mutations: allMutations }
    : { type: 'driver', driver: { file: recordPath, selector, mutations: allMutations } };
}

function collectRecordDrivers(ast, recordPath, context) {
  const drivers = [];
  const computedMutations = [];
  const appendEvidence = (evidence) => {
    if (evidence?.type === 'driver') drivers.push(evidence.driver);
    if (evidence?.type === 'computed') computedMutations.push(...evidence.mutations);
  };
  traverse(ast, {
    CallExpression(pathRef) {
      const { node } = pathRef;
      if (node.callee?.type !== 'MemberExpression' || node.callee.property?.name !== 'forEach') return;
      const callback = node.arguments[0];
      if (callback?.type !== 'ArrowFunctionExpression' && callback?.type !== 'FunctionExpression') return;
      const element = callback.params[0];
      if (element?.type !== 'Identifier') return;
      const collection = resolveCollectionSelector(
        node.callee.object,
        pathRef,
        ast,
        context.bindings,
        context.referenceBindings,
        context.collections,
        context.documentAliases
      );
      if (!collection) return;
      appendEvidence(buildDriverEvidence(
        collection.selector,
        callback.body,
        context.referenceBindings.get(element),
        recordPath,
        context
      ));
    },
    ForOfStatement(pathRef) {
      const { node } = pathRef;
      const collection = resolveCollectionSelector(
        node.right,
        pathRef,
        ast,
        context.bindings,
        context.referenceBindings,
        context.collections,
        context.documentAliases
      );
      if (!collection) return;
      const declaration = node.left?.type === 'VariableDeclaration' ? node.left.declarations[0]?.id : node.left;
      if (declaration?.type !== 'Identifier') return;
      appendEvidence(buildDriverEvidence(
        collection.selector,
        node.body,
        context.referenceBindings.get(declaration),
        recordPath,
        context
      ));
    }
  });
  return { drivers, computedMutations };
}

function extractJsRecordEvidence(record) {
  const ast = parseJsRecord(record);
  const { referenceBindings, constantBindings, documentAliases } = collectBindingContext(ast);
  const bindings = collectLiteralBindings(ast, referenceBindings);
  const helpers = collectHelperMutations(ast, bindings, referenceBindings, constantBindings);
  const { collections, observers } = collectVariableEvidence(
    ast,
    bindings,
    helpers,
    referenceBindings,
    constantBindings,
    documentAliases
  );
  return collectRecordDrivers(ast, record.path, {
    referenceBindings,
    constantBindings,
    bindings,
    helpers,
    collections,
    observers,
    documentAliases
  });
}

function extractJsEvidence(records) {
  const evidence = records.filter((entry) => entry.kind === 'js').map(extractJsRecordEvidence);
  return {
    drivers: evidence.flatMap((entry) => entry.drivers),
    computedMutations: evidence.flatMap((entry) => entry.computedMutations)
  };
}

function terminalClassesFor(candidate, terminalRules, selectorParts) {
  const classes = new Set();
  const terminalBases = new Map();
  const hiddenProperty = candidate.declaration.split(':', 1)[0].toLowerCase();
  const candidateClasses = new Set(selectorTargetConstraints(candidate.selector, selectorParts)
    .filter((part) => typeof part === 'string' && part.startsWith('.'))
    .map((part) => part.slice(1)));
  for (const terminal of terminalRules) {
    if (!terminal.declarations.some((declaration) => declaration.prop.toLowerCase() === hiddenProperty)) continue;
    for (const branch of selectorBranches(terminal.selector)) {
      const root = selectorParser().astSync(branch);
      const targetNodes = root.nodes[0].nodes.slice(root.nodes[0].nodes.map((node) => node.type).lastIndexOf('combinator') + 1);
      for (const node of targetNodes.filter((entry) => entry.type === 'class' && !candidateClasses.has(entry.value))) {
        const terminalClass = node.value;
        const baseRoot = root.clone();
        const baseTargetNodes = baseRoot.nodes[0].nodes.slice(baseRoot.nodes[0].nodes.map((entry) => entry.type).lastIndexOf('combinator') + 1);
        baseTargetNodes.find((entry) => entry.type === 'class' && entry.value === terminalClass).remove();
        const bases = terminalBases.get(terminalClass) ?? [];
        terminalBases.set(terminalClass, [...bases, baseRoot.toString()]);
      }
    }
  }
  for (const [terminalClass, bases] of terminalBases) {
    if (selectorCovers(bases.join(','), candidate.selector, selectorParts)) classes.add(terminalClass);
  }
  return classes;
}

function styleMutationIsVisible(mutation, hiddenProperty) {
  return mutation.type === 'style'
    && mutation.property.toLowerCase() === hiddenProperty
    && isVisibleDeclaration(mutation.property.toLowerCase(), mutation.value);
}

function analyze(sourceRecords) {
  const selectorParts = createSelectorPartsResolver();
  const records = normalizeSourceRecords(sourceRecords);
  const { candidates, terminalRules } = extractCssEvidence(records, selectorParts);
  if (candidates.length === 0) return [];
  const { drivers, computedMutations } = extractJsEvidence(records);
  const findings = [];
  for (const candidate of candidates) {
    const hiddenProperty = candidate.declaration.split(':', 1)[0].toLowerCase();
    const terminalClasses = terminalClassesFor(candidate, terminalRules, selectorParts);
    const coveringDrivers = drivers.filter((driver) => selectorCovers(driver.selector, candidate.selector, selectorParts));
    const hasStyleTerminal = coveringDrivers.some((driver) => driver.mutations.some((mutation) => styleMutationIsVisible(mutation, hiddenProperty)));
    const hasCssTerminal = terminalClasses.size > 0;
    if (!hasCssTerminal && !hasStyleTerminal) {
      findings.push({ ...candidate, code: FAILURE_CODES.TERMINAL_STATE_MISSING });
      continue;
    }
    const hasDriver = coveringDrivers.some((driver) => driver.mutations.some((mutation) => (
      styleMutationIsVisible(mutation, hiddenProperty) || (mutation.type === 'class' && terminalClasses.has(mutation.value))
    )));
    if (hasDriver) continue;
    const hasCandidateComputedChain = computedMutations.some((mutation) => (
      styleMutationIsVisible(mutation, hiddenProperty) || (mutation.type === 'class' && terminalClasses.has(mutation.value))
    ));
    findings.push({
      ...candidate,
      code: hasCandidateComputedChain || coveringDrivers.some((driver) => driver.mutations.some((mutation) => mutation.type === 'computed'))
        ? FAILURE_CODES.DRIVER_UNVERIFIABLE
        : FAILURE_CODES.HIDE_WITHOUT_DRIVER
    });
  }
  return findings;
}

function analyzeMockupHtml(sourceRecords) {
  return analyze(sourceRecords);
}

function analyzeAstroSource(sourceRecords) {
  return analyze(sourceRecords);
}

function walkSourceFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ['node_modules', 'dist', '.git'].includes(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkSourceFiles(fullPath));
    else if (entry.isFile() && /\.(astro|html|css|mjs|cjs|js|jsx|ts|tsx)$/.test(entry.name)) files.push(fullPath);
  }
  return files;
}

function collectAstroSourceRecords(projectSrcPath) {
  if (!fs.existsSync(projectSrcPath) || !fs.statSync(projectSrcPath).isDirectory()) {
    throw new MotionVocabularyInputError('MOTION_SOURCE_NOT_DIRECTORY', normalizePath(projectSrcPath), 'filesystem', new Error('expected a source directory'));
  }
  return walkSourceFiles(projectSrcPath).sort().flatMap((filePath) => {
    const relativePath = normalizePath(path.relative(projectSrcPath, filePath));
    const content = fs.readFileSync(filePath, 'utf8');
    const extension = path.extname(filePath).toLowerCase();
    if (extension === '.astro' || extension === '.html') {
      return extractMarkupSourceRecords({ path: relativePath, kind: extension.slice(1), content, baseLine: 1, baseColumn: 1 });
    }
    return [{ path: relativePath, kind: extension === '.css' ? 'css' : 'js', content, baseLine: 1, baseColumn: 1 }];
  });
}

function singleContractValue(values) {
  return values.size === 1 ? values.values().next().value : undefined;
}

function datasetAttribute(member) {
  if (member?.type !== 'MemberExpression'
    || member.object?.type !== 'MemberExpression'
    || member.object.property?.name !== 'dataset'
    || member.property?.type !== 'Identifier') return null;
  return `data-${member.property.name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function extractObserverContract(observerSource) {
  const record = { path: '<observer>', kind: 'js', content: observerSource, baseLine: 1, baseColumn: 1 };
  const ast = parseJsRecord(record);
  const { referenceBindings, documentAliases } = collectBindingContext(ast);
  const bindings = collectLiteralBindings(ast, referenceBindings);
  const selectors = new Set();
  const visibleClasses = new Set();
  const delayAttributes = new Set();
  const reducedMotionQueries = new Set();
  traverse(ast, {
    CallExpression(pathRef) {
      const { node } = pathRef;
      const query = unwrapQuery(node, referenceBindings, documentAliases);
      const selector = query ? literalValue(query.arguments[0], bindings, referenceBindings) : null;
      if (selector) selectors.add(selector);
      if (node.callee?.type !== 'MemberExpression') return;
      if (node.callee.property?.name === 'add'
        && node.callee.object?.type === 'MemberExpression'
        && node.callee.object.property?.name === 'classList') {
        node.arguments
          .map((argument) => literalValue(argument, bindings, referenceBindings))
          .filter(Boolean)
          .forEach((value) => visibleClasses.add(value));
      }
      if (node.callee.property?.name === 'matchMedia') {
        const reducedMotionQuery = literalValue(node.arguments[0], bindings, referenceBindings);
        if (reducedMotionQuery) reducedMotionQueries.add(reducedMotionQuery);
      }
      if (node.callee.property?.name !== 'setProperty'
        || node.callee.object?.type !== 'MemberExpression'
        || node.callee.object.property?.name !== 'style'
        || literalValue(node.arguments[0], bindings, referenceBindings) !== '--motion-delay') return;
      visitExecutableNodes(node.arguments[1], (value) => {
        const attribute = datasetAttribute(value);
        if (attribute) delayAttributes.add(attribute);
      });
    }
  });
  return {
    selector: singleContractValue(selectors),
    visibleClass: singleContractValue(visibleClasses),
    delayAttribute: singleContractValue(delayAttributes),
    reducedMotionQuery: singleContractValue(reducedMotionQueries)
  };
}

module.exports = {
  MOTION_SELECTOR,
  VISIBLE_CLASS,
  DELAY_ATTRIBUTE,
  REDUCED_MOTION_QUERY,
  PERSISTENT_HIDE_VALUES,
  FAILURE_CODES,
  MotionVocabularyInputError,
  analyzeMockupHtml,
  analyzeAstroSource,
  extractObserverContract,
  collectAstroSourceRecords
};
