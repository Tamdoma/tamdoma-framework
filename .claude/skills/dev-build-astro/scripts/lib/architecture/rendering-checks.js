const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { loadComponentMap } = require('../component-map.js');
const { splitFrontmatter, normalizeComponentPath, escapeRegExp } = require('./scan-helpers.js');

// Check 8: Nested <p> with set:html={md(...)} or set:html={mdInline(...)} (BLOCKING)
function checkNestedParagraphSetHtml(projectPath) {
  const componentsDir = path.join(projectPath, 'src', 'components');
  if (!fs.existsSync(componentsDir)) {
    return { ok: true, files: [], message: 'No components directory found' };
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const pattern = /<p\b[^>]*set:html\s*=\s*\{md(?:Inline)?\(/g;

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    let m;
    while ((m = pattern.exec(content))) {
      const before = content.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      violations.push({
        file: path.relative(projectPath, file),
        line,
        match: m[0].slice(0, 40)
      });
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} nested <p set:html={md()/mdInline()} violation(s) - use <div> instead`
      : 'No nested <p> with md()/mdInline() output (valid HTML)'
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
  const proseClassesByFile = {};
  let mapAvailable = false;
  const componentMap = loadComponentMap(componentLibraryPath, mockupPath);
  if (componentMap) {
    for (const entry of Object.values(componentMap.components)) {
      if (entry.astroComponent && entry.contentArea && entry.contentArea.proseClasses) {
        proseClassesByFile[entry.astroComponent] = entry.contentArea.proseClasses;
      }
    }
    mapAvailable = true;
  }

  const astroFiles = walkFiles(componentsDir, '.astro');
  const violations = [];
  const mdPattern = /set:html\s*=\s*\{md\(/g;

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const fileName = path.basename(file);
    const mapProseClasses = proseClassesByFile[fileName];
    const { frontmatter } = splitFrontmatter(content);
    let m;
    while ((m = mdPattern.exec(content))) {
      // Walk backwards from the match to find the opening `<` of the enclosing tag
      let tagStart = m.index;
      let angleBrackets = 0;
      while (tagStart > 0) {
        tagStart--;
        if (content[tagStart] === '>') angleBrackets++;
        if (content[tagStart] === '<') {
          if (angleBrackets === 0) break;
          angleBrackets--;
        }
      }
      const openingTag = content.slice(tagStart, m.index + m[0].length + 200);
      const tagEnd = openingTag.indexOf('>');
      const tagContent = tagEnd >= 0 ? openingTag.slice(0, tagEnd) : openingTag;

      let passed = false;

      if (mapAvailable && mapProseClasses) {
        // Map parity path: verify the exact proseClasses string is bound to this container.
        // Check 1: inline — the class attribute directly contains the prose classes
        if (tagContent.includes(mapProseClasses)) {
          passed = true;
        }
        // Check 2: variable binding — extract the identifier from class={varName} or
        // class={`...${varName}...`}, then verify that specific variable is assigned
        // the map prose classes in the frontmatter.
        if (!passed) {
          const candidates = new Set();
          const escapedProseClasses = mapProseClasses.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

          // Direct variable reference: class={proseClasses}
          const directVarMatch = tagContent.match(/class\s*=\s*\{\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\}/);
          if (directVarMatch) {
            candidates.add(directVarMatch[1]);
          }

          // Template literal interpolation: class={`...${proseClasses}...`}
          const templateClassMatch = tagContent.match(/class\s*=\s*\{`([\s\S]*?)`\}/);
          if (templateClassMatch) {
            for (const match of templateClassMatch[1].matchAll(/\$\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g)) {
              candidates.add(match[1]);
            }
          }

          for (const varName of candidates) {
            // Match: const varName = "...classes..." or const varName = `...classes...`
            const assignPattern = new RegExp(
              `(?:const|let|var)\\s+${varName}\\s*=\\s*(?:` +
              `"[^"]*${escapedProseClasses}[^"]*"` +
              `|` +
              `\`[^\`]*${escapedProseClasses}[^\`]*\`` +
              `)`
            );
            if (assignPattern.test(frontmatter)) {
              passed = true;
              break;
            }
          }
        }
      } else {
        // Legacy/fallback path: require contentAreaClasses constant
        const classAttrPattern = /class\s*=\s*(?:\{[^}]*contentAreaClasses[^}]*\}|`[^`]*contentAreaClasses[^`]*`|"[^"]*contentAreaClasses[^"]*")/;
        passed = classAttrPattern.test(tagContent);

        // No map available at all — also accept prose classes as map-driven styling
        if (!passed && !mapAvailable) {
          const proseClassPattern = /class\s*=\s*(?:\{[^}]*\bprose\b[^}]*\}|`[^`]*\bprose\b[^`]*`|"[^"]*\bprose\b[^"]*")/;
          passed = proseClassPattern.test(tagContent);
        }
      }

      if (!passed) {
        const before = content.slice(0, m.index);
        const line = before.split(/\r?\n/).length;
        violations.push({
          file: path.relative(projectPath, file),
          line,
          reason: mapAvailable && mapProseClasses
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

function findComponentMapEntryForFile(componentEntries, componentsDir, file) {
  const relPath = normalizeComponentPath(path.relative(componentsDir, file));
  return componentEntries.find(([, entry]) => {
    const declared = normalizeComponentPath(entry.astroComponent);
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
