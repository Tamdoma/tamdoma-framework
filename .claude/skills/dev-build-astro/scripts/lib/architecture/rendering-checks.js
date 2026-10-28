const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { loadComponentMap } = require('../component-map.js');
const { splitFrontmatter, normalizeComponentPath, escapeRegExp } = require('./scan-helpers.js');

// Check 8: Nested <p> with set:html={md(...)} (BLOCKING)
// mdInline() emits no wrapping <p>, so <p set:html={mdInline(...)}> is the
// prescribed inline form and only the block helper is rejected.
function checkNestedParagraphSetHtml(projectPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const pattern = /set:html\s*=\s*\{md\(/g;

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    let m;
    while ((m = pattern.exec(content))) {
      const tagStart = findEnclosingTagStart(content, m.index);
      if (tagStart < 0 || !/^<p\b/.test(content.slice(tagStart, m.index))) continue;
      const before = content.slice(0, tagStart);
      const line = before.split(/\r?\n/).length;
      violations.push({
        file: path.relative(projectPath, file),
        line,
        match: content.slice(tagStart, m.index + m[0].length).slice(0, 40)
      });
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} nested <p set:html={md()} violation(s) - use <div> instead`
      : 'No nested <p> with md() output (valid HTML)'
  };
}

// Check 9: RichBlocks removed (BLOCKING)
function checkRichBlocksRemoved(projectPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const pattern = /RichBlocks/g;

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (pattern.test(content)) {
      violations.push(path.relative(projectPath, file));
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} file(s) still referencing RichBlocks (removed abstraction)`
      : 'No RichBlocks references in components'
  };
}

// Check 10: Content truncation patterns (BLOCKING)
// Expanded scope: scans ALL .astro render files (components + pages), not just *PageContent*.
function checkContentTruncation(projectPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  const pagesDir = path.join(projectPath, 'src', 'pages');

  const astroFiles = [];
  if (fs.existsSync(componentsDir)) astroFiles.push(...walkFiles(componentsDir, '.astro'));
  if (fs.existsSync(pagesDir)) astroFiles.push(...walkFiles(pagesDir, '.astro'));

  if (astroFiles.length === 0) {
    return { ok: true, files: [], message: 'No .astro render files found' };
  }

  const violations = [];
  const patterns = [
    { re: /\.substring\(0,/g, desc: '.substring(0,N) truncation' },
    { re: /\.slice\(0,/g, desc: '.slice(0,N) truncation' },
    { re: /blocks\[0\]/g, desc: 'blocks[0] cherry-picking' },
    { re: /\.split\([^)]*\)\s*\[\s*0\s*\]/g, desc: '.split(...)[0] cherry-picking' },
  ];

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const { re, desc } of patterns) {
      let m;
      while ((m = re.exec(content))) {
        const before = content.slice(0, m.index);
        const line = before.split(/\r?\n/).length;
        violations.push({
          file: path.relative(projectPath, file),
          line,
          pattern: desc
        });
      }
      re.lastIndex = 0;
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} content truncation pattern(s) in .astro render files`
      : 'No content truncation patterns in .astro render files'
  };
}

// Check 11: Block type filtering (BLOCKING)
function checkBlockTypeFiltering(projectPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  const pageContentFiles = walkFiles(componentsDir, '.astro')
    .filter(f => path.basename(f).includes('PageContent'));
  const violations = [];
  const pattern = /\.filter\(\s*\(?\s*b\s*(?:=>|,)/g;

  for (const file of pageContentFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    let m;
    while ((m = pattern.exec(content))) {
      const before = content.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      violations.push({
        file: path.relative(projectPath, file),
        line,
        match: m[0]
      });
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} block type filtering pattern(s) — renders incomplete content`
      : 'No block type filtering in PageContent components'
  };
}

// Check 12: md() containers must include contentAreaClasses OR map-specified proseClasses (BLOCKING)
// Dual-path with map parity enforcement:
//   - Loads _component-map.json from --component-library-path (primary) or --mockup-path (fallback).
//   - When a component has contentArea.proseClasses, verifies those classes appear on the
//     enclosing tag's class attribute (or in a frontmatter variable referenced by that attribute).
//   - When no map match exists, requires the legacy contentAreaClasses constant.
//   - When no map is available at all, accepts either contentAreaClasses or prose classes.
function checkContentAreaClasses(projectPath, componentLibraryPath, mockupPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  // Discover _component-map.json: component library path first, mockup path as fallback.
  // component_library_path may point to an HTML file or its parent directory — normalize to directory.
  let mapAvailable = false;
  const componentMap = loadComponentMap(componentLibraryPath, mockupPath);
  if (componentMap) {
    mapAvailable = true;
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const mdPattern = /set:html\s*=\s*\{md\(/g;
  const componentEntries = mapAvailable
    ? Object.entries(componentMap.components).filter(([, entry]) =>
        entry.astroComponent && entry.contentArea && entry.contentArea.proseClasses)
    : [];

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const componentEntry = mapAvailable ? findComponentMapEntryForFile(componentEntries, componentsDir, file) : null;
    const mapProseClasses = componentEntry ? componentEntry[1].contentArea.proseClasses : null;
    const { frontmatter } = splitFrontmatter(content);
    let m;
    while ((m = mdPattern.exec(content))) {
      const tagStart = findEnclosingTagStart(content, m.index);
      const tagContent = tagStart >= 0 ? content.slice(tagStart, findTagEnd(content, tagStart)) : content.slice(0, m.index);
      const { strings, identifiers } = extractClassSources(tagContent);

      let passed = false;

      if (mapProseClasses) {
        // Map parity path: a certifying class source must contain the exact
        // proseClasses string — inline in a literal, as an object-true key,
        // or through a frontmatter variable bound to it.
        if (strings.some(s => s.includes(mapProseClasses))) {
          passed = true;
        }
        if (!passed) {
          for (const varName of identifiers) {
            const assignPattern = new RegExp(
              `(?:const|let|var)\\s+${escapeRegExp(varName)}\\s*=\\s*("[^"]*"|'[^']*'|\`[^\`]*\`)`
            );
            const assignment = frontmatter.match(assignPattern);
            if (assignment) {
              const assignedStrings = [];
              collectClassValue(assignment[1], assignedStrings, new Set());
              if (assignedStrings.some(s => s.includes(mapProseClasses))) {
                passed = true;
                break;
              }
            }
          }
        }
      } else {
        // Legacy/fallback path: a contentAreaClasses* identifier or a class
        // literal carrying that name certifies, in class= or class:list= alike.
        passed = [...identifiers].some(id => /^contentAreaClasses/.test(id)) ||
          strings.some(s => s.includes('contentAreaClasses'));

        // No map available at all — also accept prose classes as map-driven styling
        if (!passed && !mapAvailable) {
          passed = strings.some(s => /\bprose\b/.test(s)) || identifiers.has('prose');
        }
      }

      if (!passed) {
        const before = content.slice(0, m.index);
        const line = before.split(/\r?\n/).length;
        violations.push({
          file: path.relative(projectPath, file),
          line,
          reason: mapProseClasses
            ? `expected map proseClasses "${mapProseClasses.slice(0, 40)}..."`
            : 'missing contentAreaClasses'
        });
      }
    }
    mdPattern.lastIndex = 0;
  }

  const hasViolations = violations.length > 0;
  const mode = mapAvailable ? 'map-parity' : 'legacy';
  return {
    ok: !hasViolations,
    files: violations,
    message: hasViolations
      ? `Found ${violations.length} md() container(s) without required prose classes [${mode}]`
      : `All md() containers include required prose classes [${mode}]`
  };
}

// Walk back from a position inside an opening tag to its '<', tracking
// { } depth (the tag's attribute braces close before it starts) and
// quoted spans at depth 0.
function findEnclosingTagStart(content, fromIndex) {
  let depth = 0;
  let inD = false;
  let inS = false;
  for (let i = fromIndex - 1; i >= 0; i--) {
    const c = content[i];
    if (inD) { if (c === '"') inD = false; continue; }
    if (inS) { if (c === "'") inS = false; continue; }
    if (c === '"') { inD = true; continue; }
    if (c === "'") { inS = true; continue; }
    if (c === '}') { depth++; continue; }
    if (c === '{') { depth--; continue; }
    if (c === '<' && depth === 0) return i;
    if (c === '>' && depth === 0) return -1;
  }
  return -1;
}

// Scan forward from a tag's '<' to the first '>' outside quotes and { }.
// Returns the end index (exclusive); content.length when the tag never closes.
function findTagEnd(content, tagStart) {
  let depth = 0;
  let q = null;
  for (let i = tagStart + 1; i < content.length; i++) {
    const c = content[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') { depth++; continue; }
    if (c === '}') { depth--; continue; }
    if (c === '>' && depth === 0) return i;
  }
  return content.length;
}

// Split on top-level commas, tracking quotes and ( ) [ ] { } nesting.
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let q = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '(' || c === '[' || c === '{') { depth++; continue; }
    if (c === ')' || c === ']' || c === '}') { depth--; continue; }
    if (c === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function collectClassValue(raw, strings, identifiers) {
  const entry = raw.trim();
  const str = entry.match(/^"([^"]*)"$/) || entry.match(/^'([^']*)'$/);
  if (str) { strings.push(str[1]); return; }
  const tpl = entry.match(/^`([\s\S]*)`$/);
  if (tpl) {
    const body = tpl[1];
    let start = 0;
    for (let i = 0; i < body.length; i++) {
      if (body[i] !== '$' || body[i + 1] !== '{') continue;
      strings.push(body.slice(start, i));
      const end = matchBrace(body, i + 1);
      const expression = body.slice(i + 2, end).trim();
      if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(expression)) identifiers.add(expression);
      i = end;
      start = end + 1;
    }
    strings.push(body.slice(start));
    return;
  }
  if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(entry)) { identifiers.add(entry); return; }
  if (entry.startsWith('{') && entry.endsWith('}')) {
    // Object entry: only a key whose value is the literal true certifies.
    for (const pair of splitTopLevel(entry.slice(1, -1))) {
      const kv = pair.match(/^\s*(?:["']([^"']*)["']|([a-zA-Z_$][a-zA-Z0-9_$]*))\s*:\s*true\s*$/);
      if (kv) strings.push(kv[1] ?? kv[2]);
    }
    return;
  }
  // Every other expression (cond && x, calls, ternaries) certifies nothing.
}

// Scan from a '{' to its matching '}', tracking quotes inside.
function matchBrace(text, braceStart) {
  let depth = 0;
  let q = null;
  for (let i = braceStart; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') { depth++; continue; }
    if (c === '}') { depth--; if (depth === 0) return i; }
  }
  return text.length;
}

// Collect certifying class sources from class= and class:list= attributes
// found at expression depth 0 in the tag text: literal strings, template
// bodies, bare identifiers, and object keys bound to literal true.
function extractClassSources(tagContent) {
  const strings = [];
  const identifiers = new Set();
  let depth = 0;
  let q = null;
  for (let i = 0; i < tagContent.length; i++) {
    const c = tagContent[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') {
      if (depth === 0 && c !== '`') {
        const attr = tagContent.slice(0, i).match(/(?:^|[\s"'`])(class:list|class)\s*=\s*$/);
        if (attr) {
          const end = tagContent.indexOf(c, i + 1);
          strings.push(tagContent.slice(i + 1, end >= 0 ? end : tagContent.length));
          i = end >= 0 ? end : tagContent.length;
          continue;
        }
      }
      q = c;
      continue;
    }
    if (c === '{') {
      if (depth === 0) {
        const attr = tagContent.slice(0, i).match(/(?:^|[\s"'`])(class:list|class)\s*=\s*$/);
        if (attr) {
          // class={expr} / class:list={expr}: classify the balanced { } arg —
          // [entries] element-wise, anything else as one entry.
          const end = matchBrace(tagContent, i);
          const trimmed = tagContent.slice(i + 1, end).trim();
          if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            for (const raw of splitTopLevel(trimmed.slice(1, -1))) collectClassValue(raw, strings, identifiers);
          } else {
            collectClassValue(trimmed, strings, identifiers);
          }
          i = end;
          continue;
        }
      }
      depth++;
      continue;
    }
    if (c === '}') { depth--; continue; }
  }
  return { strings, identifiers };
}

function findComponentMapEntryForFile(componentEntries, componentsDir, file) {
  const relPath = normalizeComponentPath(path.relative(componentsDir, file));
  return componentEntries.find(([, entry]) => {
    // A declared path may carry a leading src/components/ prefix; a bare
    // filename (no slash) matches by basename only.
    const declared = normalizeComponentPath(entry.astroComponent).replace(/^src\/components\//, '');
    return declared === relPath || (!declared.includes('/') && declared === path.basename(file));
  }) || null;
}

function hasMarkdownRender(body, field) {
  const fieldRef = `(?:[A-Za-z_$][\\w$]*\\.)*${escapeRegExp(field)}`;
  const renderPattern = new RegExp(`set:html\\s*=\\s*\\{\\s*md(?:Inline)?\\s*\\(\\s*${fieldRef}\\s*\\)\\s*\\}`);
  return renderPattern.test(body);
}

function findBareMarkdownFieldInterpolations(body, field) {
  const fieldRef = `(?:[A-Za-z_$][\\w$]*\\.)*${escapeRegExp(field)}`;
  const barePattern = new RegExp(`\\{\\s*(${fieldRef})\\s*\\}`, 'g');
  const matches = [];
  let m;
  while ((m = barePattern.exec(body))) {
    const before = body.slice(0, m.index);
    const lineStart = before.lastIndexOf('\n') + 1;
    const lineEnd = body.indexOf('\n', m.index);
    const fullLine = body.slice(lineStart, lineEnd >= 0 ? lineEnd : body.length);
    if (fullLine.includes('// plain-text')) continue;
    matches.push({ index: m.index, prop: m[1] });
  }
  return matches;
}

// Check 13: Component-map markdownFields rendering (BLOCKING)
function checkBareProseInterpolation(projectPath, componentLibraryPath, mockupPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  const componentMap = loadComponentMap(componentLibraryPath, mockupPath);
  if (!componentMap) {
    return {
      ok: false,
      files: [{
        file: path.relative(projectPath, componentsDir),
        line: 1,
        component: '_component-map.json',
        prop: 'markdownFields',
        issue: 'missing-component-map'
      }],
      message: 'Missing _component-map.json; component-map markdownFields authority is required for Check 13'
    };
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const componentEntries = Object.entries(componentMap.components)
    .filter(([, entry]) => entry.astroComponent && Array.isArray(entry.markdownFields) && entry.markdownFields.length > 0);

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const { body } = splitFrontmatter(content);
    const componentEntry = findComponentMapEntryForFile(componentEntries, componentsDir, file);
    if (!componentEntry) continue;

    const [componentId, entry] = componentEntry;
    for (const field of entry.markdownFields) {
      const bareMatches = findBareMarkdownFieldInterpolations(body, field);
      for (const match of bareMatches) {
        const before = body.slice(0, match.index);
        const line = before.split(/\r?\n/).length;
        violations.push({
          file: path.relative(projectPath, file),
          line,
          component: componentId,
          prop: match.prop,
          issue: 'bare-interpolation'
        });
      }

      if (!hasMarkdownRender(body, field)) {
        violations.push({
          file: path.relative(projectPath, file),
          line: 1,
          component: componentId,
          prop: field,
          issue: 'missing-markdown-render'
        });
      }
    }
  }

  const uniqueViolations = [];
  const seen = new Set();
  for (const violation of violations) {
    const key = `${violation.file}:${violation.line}:${violation.component}:${violation.prop}:${violation.issue}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueViolations.push(violation);
    }
  }

  return {
    ok: uniqueViolations.length === 0,
    files: uniqueViolations,
    message: uniqueViolations.length > 0
      ? `Found ${uniqueViolations.length} bare prose interpolation(s) for markdown-typed props (per component-map markdownFields) — use set:html={md()} or set:html={mdInline()}, or add a // plain-text escape comment if the prop is genuinely not markdown.`
      : 'All component-map markdownFields render through markdown helpers'
  };
}

module.exports = {
  checkNestedParagraphSetHtml,
  checkRichBlocksRemoved,
  checkContentTruncation,
  checkBlockTypeFiltering,
  checkContentAreaClasses,
  checkBareProseInterpolation,
};
