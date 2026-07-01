/**
 * Verify Astro component-first architecture compliance
 *
 * Usage:
 *   bun verify-astro-architecture.js <project-path> [--mockup-path <path>] [--component-library-path <path>] [--composition-maps-path <path>] [--strict] [--skip-render-report-check]
 *
 * Checks (1-25):
 * BLOCKING (always fail):
 *  1. No prohibited centralized bundles (pages.json, services.ts, etc.)
 *  2. No disallowed HTML tags in page files (composition-only rule)
 *  3. Each static page imports exactly one page-specific JSON from src/data/**
 *  4. No index.ts files with bulk re-exports
 *  8. No nested <p set:html={md()/mdInline()}> (invalid HTML nesting)
 *  9. No RichBlocks imports/usage (removed abstraction)
 * 10. No content truncation (.substring(0,), .slice(0,), blocks[0]) — expanded to ALL .astro files
 * 11. No block type filtering (.filter(b =>) in PageContent components)
 * 12. All set:html={md()} containers include contentAreaClasses or map-specified prose classes
 * 13. Component-map markdownFields render through md() / mdInline(), not bare interpolation
 * 14. Required runtime scripts (dev, build, preview) present in package.json
 * 15. Catalogued plugins installed AND registered when map specifies matching class prefixes
 * 22. Global CSS in BaseLayout.astro must be imported via frontmatter, not a <style> tag
 * 23. Motion observer mounted at layout level with global CSS, reduced-motion CSS, and View Transitions teardown
 * 24. No inline URL synthesis from sibling slugs in components or pages
 * 25. BaseLayout.astro must preserve the page-specific named head slot carrier
 *
 * WARNING by default (BLOCKING with --strict):
 *  5. No literal text content in pages (text should come from data files)
 *  7. Component coverage >= 80% of mockup sections
 *
 * BLOCKING (always fail, Tailwind v4 projects only):
 * 19. No unlayered first-party CSS selectors in stylesheets (cascade layer discipline)
 * 20. No @import url() for external font stylesheets in source CSS (silent Tailwind v4 failure)
 * 21. Font delivery evidence in built output: @font-face in built CSS or <link> font stylesheet in built HTML (when @theme declares --font-heading)
 *
 * WARNING only:
 *  6. No suspicious/unknown tags (svg, iframe, etc.) in pages
 *
 * BLOCKING (when composition_maps_path provided):
 * 16. Composition map parity — section order, coverage, and component imports match composition JSON
 * 17. Overflow compliance — overflow triggers render content, use md() sanitization, strategy-specific markup
 * 18. CUSTOM page file strategy — every custom composition has a dedicated .astro file, not a dynamic route
 *
 * Exit codes:
 *   0 = All checks pass (warnings are non-blocking)
 *   1 = Architecture violation found (BLOCKING)
 */
const fs = require('fs');
const path = require('path');

// Denylist of HTML tags that indicate content in pages (composition-only violation)
const DENIED_TAGS = [
  'section', 'article', 'aside', 'nav', 'header', 'footer',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'ul', 'ol', 'li', 'a',
  'img', 'picture', 'figure', 'figcaption',
  'form', 'input', 'textarea', 'button', 'label',
  'table', 'thead', 'tbody', 'tr', 'td', 'th',
  'blockquote', 'pre', 'code',
];

// Allowed tags in page body (neutral wrappers)
const ALLOWED_TAGS = ['main', 'div', 'span', 'style', 'script', 'noscript', 'slot'];

// Tags that are neither allowed nor denied (will trigger warning)
// These are technically allowed but suspicious in a composition-only page
const SUSPICIOUS_TAGS = ['svg', 'iframe', 'video', 'audio', 'canvas', 'embed', 'object'];

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (ent.isFile() && (!ext || full.endsWith(ext))) out.push(full);
  }
  return out;
}

function splitFrontmatter(source) {
  const match = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);
  if (!match) return { frontmatter: '', body: source };
  return { frontmatter: match[1] || '', body: match[2] || '' };
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split(/\r?\n/).length;
}

function isInsideDir(filePath, dirPath) {
  const rel = path.relative(dirPath, filePath);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function normalizeComponentPath(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function componentMapCandidateDirs(componentLibraryPath, mockupPath) {
  return [componentLibraryPath, mockupPath].filter(Boolean).map(p => {
    try { return fs.statSync(p).isFile() ? path.dirname(p) : p; } catch (_) { return p; }
  });
}

function loadComponentMap(componentLibraryPath, mockupPath) {
  for (const base of componentMapCandidateDirs(componentLibraryPath, mockupPath)) {
    const mapPath = path.join(base, '_component-map.json');
    if (!fs.existsSync(mapPath)) continue;
    const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
    return { mapPath, components: mapData.components || {} };
  }
  return null;
}

function resolveImport(projectPath, fromFile, spec) {
  const fromDir = path.dirname(fromFile);
  if (spec.startsWith('./') || spec.startsWith('../')) return path.resolve(fromDir, spec);
  if (spec.startsWith('@/') || spec.startsWith('~/')) return path.join(projectPath, 'src', spec.slice(2));
  if (spec.startsWith('/')) return path.join(projectPath, spec.replace(/^\//, ''));
  return null;
}

function findJsonImportsInFrontmatter(projectPath, pageFile, frontmatter) {
  const imports = [];
  const re = /import\s+[\s\S]*?\sfrom\s+['"]([^'"]+\.json)['"]/g;
  let m;
  while ((m = re.exec(frontmatter))) {
    const spec = m[1];
    const abs = resolveImport(projectPath, pageFile, spec);
    if (abs) imports.push(abs);
  }
  return imports;
}

function findFirstDisallowedHtmlTag(body) {
  const allowSet = new Set(ALLOWED_TAGS.map(t => t.toLowerCase()));
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));

  // Match opening HTML tags (lowercase only - Astro components are PascalCase)
  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  let m;
  while ((m = re.exec(body))) {
    const tag = m[1].toLowerCase();
    if (allowSet.has(tag)) continue;
    if (denySet.has(tag)) {
      const before = body.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      return { tag, line };
    }
  }
  return null;
}

function countAllDisallowedTags(body) {
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));
  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  const found = [];
  let m;
  while ((m = re.exec(body))) {
    const tag = m[1].toLowerCase();
    if (denySet.has(tag)) {
      found.push(tag);
    }
  }
  return found;
}

// Find suspicious tags (not in allow or deny lists)
function findSuspiciousTags(body) {
  const allowSet = new Set(ALLOWED_TAGS.map(t => t.toLowerCase()));
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));
  const suspiciousSet = new Set(SUSPICIOUS_TAGS.map(t => t.toLowerCase()));

  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  const found = [];
  let m;
  while ((m = re.exec(body))) {
    const tag = m[1].toLowerCase();
    // Skip allowed and denied tags
    if (allowSet.has(tag) || denySet.has(tag)) continue;
    // Flag suspicious or unknown lowercase tags
    if (suspiciousSet.has(tag) || !tag.includes('-')) {
      const before = body.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      found.push({ tag, line });
    }
  }
  return found;
}

// Check for significant text content in page body (outside components)
function findLiteralTextContent(body) {
  // Remove Astro components (PascalCase tags like <Layout>, <HeroSection />)
  let stripped = body.replace(/<[A-Z][A-Za-z0-9]*[^>]*\/?>/g, '');
  // Remove closing Astro component tags
  stripped = stripped.replace(/<\/[A-Z][A-Za-z0-9]*>/g, '');
  // Remove all HTML tags (lowercase)
  stripped = stripped.replace(/<\/?[a-z][a-z0-9:-]*[^>]*\/?>/gi, '');
  // Remove Astro expressions {expression}
  stripped = stripped.replace(/\{[^}]*\}/g, '');
  // Remove HTML comments
  stripped = stripped.replace(/<!--[\s\S]*?-->/g, '');
  // Remove whitespace-only content
  stripped = stripped.replace(/\s+/g, ' ').trim();

  // If there's significant text left (more than just punctuation/whitespace), flag it
  const significantText = stripped.replace(/[^\w]/g, '');
  if (significantText.length > 10) {
    // Find first non-whitespace text for location
    const textMatch = body.match(/>\s*([A-Za-z][A-Za-z\s]{10,})/);
    if (textMatch) {
      const before = body.slice(0, textMatch.index);
      const line = before.split(/\r?\n/).length;
      const preview = textMatch[1].slice(0, 30).trim() + (textMatch[1].length > 30 ? '...' : '');
      return { found: true, line, preview, length: significantText.length };
    }
    return { found: true, line: 1, preview: stripped.slice(0, 30), length: significantText.length };
  }
  return { found: false };
}

// Check 1: Prohibited centralized bundles
function checkProhibitedFiles(projectPath) {
  const prohibited = [
    'src/data/pages.json',
    'src/data/services.ts',
    'src/data/services.json',
    'public/data/services.json',
    'public/data/pages.json',
  ];

  const found = prohibited
    .map(p => path.join(projectPath, p))
    .filter(p => fs.existsSync(p))
    .map(p => path.relative(projectPath, p));

  return {
    ok: found.length === 0,
    files: found,
    message: found.length > 0
      ? `Found ${found.length} prohibited centralized file(s)`
      : 'No prohibited centralized files'
  };
}

// Check 2: Disallowed HTML tags in pages (composition-only)
function checkInlineHtmlInPages(projectPath) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) {
    return { ok: true, files: [], message: 'No pages directory found' };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const violations = [];

  for (const file of pageFiles) {
    const raw = fs.readFileSync(file, 'utf-8');
    const { body } = splitFrontmatter(raw);

    const disallowed = findFirstDisallowedHtmlTag(body);
    if (disallowed) {
      const allTags = countAllDisallowedTags(body);
      violations.push({
        file: path.relative(projectPath, file),
        firstTag: disallowed.tag,
        line: disallowed.line,
        totalTags: allTags.length,
        tagTypes: [...new Set(allTags)].slice(0, 5)
      });
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} page file(s) with disallowed HTML tags`
      : 'No disallowed HTML tags in pages (composition-only compliant)'
  };
}

// Check 3: Page imports validation
function checkPageImports(projectPath) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  const dataDir = path.join(projectPath, 'src', 'data');

  if (!fs.existsSync(pagesDir)) {
    return { ok: true, errors: [], pageToData: new Map(), message: 'No pages directory' };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const errors = [];
  const pageToData = new Map();

  for (const pageFile of pageFiles) {
    const raw = fs.readFileSync(pageFile, 'utf-8');
    const { frontmatter } = splitFrontmatter(raw);
    const relPath = path.relative(projectPath, pageFile);

    // Skip dynamic routes (they use import.meta.glob)
    const isDynamicRoute = /\[[^\]]+\]/.test(pageFile);
    if (isDynamicRoute) continue;

    // Find JSON imports from src/data/**
    const jsonImports = findJsonImportsInFrontmatter(projectPath, pageFile, frontmatter)
      .filter(abs => isInsideDir(abs, dataDir));

    // Exclude site.json (global config allowed)
    const pageSpecific = jsonImports.filter(abs =>
      path.basename(abs).toLowerCase() !== 'site.json'
    );

    if (pageSpecific.length === 0) {
      errors.push({
        type: 'no-import',
        file: relPath,
        detail: 'No page-specific JSON import found under src/data/**'
      });
      continue;
    }

    if (pageSpecific.length > 1) {
      errors.push({
        type: 'multiple-imports',
        file: relPath,
        detail: `Multiple page-specific JSON imports:\n${pageSpecific.map(p => '    - ' + path.relative(projectPath, p)).join('\n')}`
      });
      continue;
    }

    const dataFile = pageSpecific[0];
    if (!fs.existsSync(dataFile)) {
      errors.push({
        type: 'missing-file',
        file: relPath,
        detail: `Imported JSON does not exist: ${path.relative(projectPath, dataFile)}`
      });
      continue;
    }

    pageToData.set(pageFile, dataFile);
  }

  // Check for shared data files (anti-bundling)
  const dataToPages = new Map();
  for (const [pageFile, dataFile] of pageToData.entries()) {
    const arr = dataToPages.get(dataFile) || [];
    arr.push(pageFile);
    dataToPages.set(dataFile, arr);
  }

  for (const [dataFile, pages] of dataToPages.entries()) {
    if (pages.length > 1) {
      errors.push({
        type: 'shared-data',
        file: path.relative(projectPath, dataFile),
        detail: `Shared by ${pages.length} pages:\n${pages.map(p => '    - ' + path.relative(projectPath, p)).join('\n')}`
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    pageToData,
    message: errors.length > 0
      ? `Found ${errors.length} page import violation(s)`
      : `All ${pageToData.size} static pages import their own JSON`
  };
}

// Check 4: Index file re-exports
function checkIndexReexports(projectPath) {
  const dataDir = path.join(projectPath, 'src', 'data');
  if (!fs.existsSync(dataDir)) {
    return { ok: true, files: [], message: 'No data directory' };
  }

  const indexFiles = walkFiles(dataDir)
    .filter(f => {
      const base = path.basename(f);
      return base === 'index.ts' || base === 'index.js';
    });

  const violations = [];
  for (const file of indexFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const exportAllPattern = /export\s+\*\s+from/g;
    const namedReexports = content.match(/export\s+{[^}]+}\s+from/g) || [];

    if (exportAllPattern.test(content) || namedReexports.length > 3) {
      violations.push(path.relative(projectPath, file));
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} index file(s) with bulk re-exports (prohibited)`
      : 'No prohibited re-export patterns'
  };
}

// Check 5: Literal text content in pages (WARNING by default, BLOCKING with --strict)
function checkLiteralTextInPages(projectPath, strict) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) {
    return { ok: true, isWarning: false, files: [], message: 'No pages directory found' };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const violations = [];

  for (const file of pageFiles) {
    const raw = fs.readFileSync(file, 'utf-8');
    const { body } = splitFrontmatter(raw);

    const textCheck = findLiteralTextContent(body);
    if (textCheck.found) {
      violations.push({
        file: path.relative(projectPath, file),
        line: textCheck.line,
        preview: textCheck.preview,
        length: textCheck.length
      });
    }
  }

  const hasViolations = violations.length > 0;
  return {
    ok: !hasViolations || !strict,
    isWarning: hasViolations && !strict,
    files: violations,
    message: hasViolations
      ? `Found ${violations.length} page(s) with literal text content`
      : 'No literal text content in pages'
  };
}

// Check 6: Suspicious/unknown tags in pages (WARNING only)
function checkSuspiciousTagsInPages(projectPath) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) {
    return { ok: true, files: [], message: 'No pages directory found' };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const violations = [];

  for (const file of pageFiles) {
    const raw = fs.readFileSync(file, 'utf-8');
    const { body } = splitFrontmatter(raw);

    const suspiciousTags = findSuspiciousTags(body);
    if (suspiciousTags.length > 0) {
      violations.push({
        file: path.relative(projectPath, file),
        tags: suspiciousTags
      });
    }
  }

  return {
    ok: true,  // Always just a warning
    isWarning: violations.length > 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} page(s) with suspicious tags`
      : 'No suspicious tags in pages'
  };
}

// Check 7: Component coverage (optional, WARNING by default)
function checkComponentCoverage(projectPath, mockupPath, strict) {
  if (!mockupPath || !fs.existsSync(mockupPath)) {
    return { ok: true, isWarning: false, message: 'Skipping component coverage (no mockup path)' };
  }

  const htmlFiles = walkFiles(mockupPath, '.html');
  let mockupSections = 0;
  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const matches = content.match(/<section[\s>]/gi);
    mockupSections += matches ? matches.length : 0;
  }

  const componentsDir = path.join(projectPath, 'src', 'components');
  let componentCount = 0;
  if (fs.existsSync(componentsDir)) {
    const componentFiles = walkFiles(componentsDir, '.astro')
      .filter(f => {
        const base = path.basename(f, '.astro').toLowerCase();
        return !['header', 'footer', 'seo', 'layout', 'baselayout'].includes(base);
      });
    componentCount = componentFiles.length;
  }

  const coverageRatio = mockupSections > 0
    ? (componentCount / mockupSections) * 100
    : 100;

  const minRequired = Math.ceil(mockupSections * 0.8);
  const passed = componentCount >= minRequired;

  return {
    ok: passed || !strict,  // Only fail in strict mode
    isWarning: !passed && !strict,
    mockupSections,
    componentCount,
    coveragePercent: coverageRatio.toFixed(1),
    minRequired,
    message: `Component coverage: ${componentCount}/${mockupSections} (${coverageRatio.toFixed(1)}%, need ${minRequired})`
  };
}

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

/**
 * Check 14: Required runtime scripts (dev, build, preview)
 * Only enforced for Astro-detected projects.
 */
function checkRuntimeScripts(projectPath) {
  const pkgPath = path.join(projectPath, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    return { ok: false, message: 'package.json missing — cannot verify runtime scripts', files: [pkgPath] };
  }
  let pkg;
  try {
    const raw = fs.readFileSync(pkgPath, 'utf-8').replace(/^\uFEFF/, '');
    pkg = JSON.parse(raw);
  } catch (_) {
    return { ok: false, message: 'Invalid package.json — cannot parse', files: [pkgPath] };
  }
  const hasAstro = Boolean(
    (pkg.dependencies && pkg.dependencies.astro) ||
    (pkg.devDependencies && pkg.devDependencies.astro)
  );
  if (!hasAstro) {
    return { ok: true, message: 'Non-Astro target; runtime script check skipped', files: [] };
  }
  const required = ['dev', 'build', 'preview'];
  const missing = required.filter(k => !pkg.scripts || !pkg.scripts[k]);
  if (missing.length > 0) {
    return { ok: false, message: `Missing package.json scripts: ${missing.join(', ')}`, files: [pkgPath] };
  }
  return { ok: true, message: 'Required runtime scripts present (dev, build, preview)', files: [] };
}

/**
 * Check 15: Catalogued plugins installed AND registered when map specifies matching class prefixes (BLOCKING)
 */
function checkTypographyPluginSetup(projectPath, componentLibraryPath, mockupPath) {
  // The catalogue is a framework asset, so resolve it from this script instead of the consumer project.
  const cataloguePath = path.resolve(__dirname, '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json');
  let catalogue;
  try {
    catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf-8'));
  } catch (_) {
    return { ok: false, message: 'plugin-class-catalogue.json missing' };
  }

  const classMatchesPrefix = (className, prefix) => className === prefix || className.startsWith(`${prefix}-`);
  const normalizeClassList = (value) => Array.isArray(value)
    ? value.flatMap(item => String(item).split(/\s+/)).filter(Boolean)
    : String(value).split(/\s+/).filter(Boolean);
  const pluginTriggers = new Map();

  // Discover _component-map.json to see if any component uses catalogued proseClasses.
  const candidatePaths = [componentLibraryPath, mockupPath].filter(Boolean).map(p => {
    try { return fs.statSync(p).isFile() ? path.dirname(p) : p; } catch (_) { return p; }
  });
  for (const base of candidatePaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (fs.existsSync(mapPath)) {
      try {
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
        const components = mapData.components || {};
        for (const entry of Object.values(components)) {
          if (entry.contentArea && entry.contentArea.proseClasses) {
            const classes = normalizeClassList(entry.contentArea.proseClasses);
            for (const [pluginName, plugin] of Object.entries(catalogue)) {
              const matchingClasses = classes.filter(className =>
                plugin.class_prefixes.some(prefix => classMatchesPrefix(className, prefix))
              );
              if (matchingClasses.length > 0) {
                if (!pluginTriggers.has(pluginName)) pluginTriggers.set(pluginName, new Set());
                for (const className of matchingClasses) pluginTriggers.get(pluginName).add(className);
              }
            }
          }
        }
        break;
      } catch (_) { /* map unreadable */ }
    }
  }

  if (pluginTriggers.size === 0) {
    return { ok: true, message: 'No map-driven catalogue classes found - plugin dependency check skipped' };
  }

  // Check package.json for needed catalogue plugins.
  const pkgPath = path.join(projectPath, 'package.json');
  let allDeps = {};
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch (_) { /* unreadable */ }
  }

  // Check CSS/config files for plugin registration.
  const cssContents = [];
  const cssDir = path.join(projectPath, 'src', 'styles');
  const configCandidates = [
    path.join(projectPath, 'tailwind.config.mjs'),
    path.join(projectPath, 'tailwind.config.js'),
    path.join(projectPath, 'tailwind.config.ts'),
  ];
  if (fs.existsSync(cssDir)) {
    const cssFiles = walkFiles(cssDir, '.css');
    for (const f of cssFiles) {
      cssContents.push(fs.readFileSync(f, 'utf-8'));
    }
  }
  const configContents = [];
  for (const cfgPath of configCandidates) {
    if (fs.existsSync(cfgPath)) {
      configContents.push(fs.readFileSync(cfgPath, 'utf-8'));
    }
  }

  const failures = [];
  for (const pluginName of pluginTriggers.keys()) {
    const plugin = catalogue[pluginName];
    const missingInPackage = !(pluginName in allDeps);
    const inCss = cssContents.some(content => content.includes(plugin.v4_registration));
    const inConfig = configContents.some(content => content.includes(plugin.v3_plugins_entry));
    const missingInConfig = !(inCss || inConfig);
    if (missingInPackage || missingInConfig) {
      failures.push({ pkg: pluginName, missingInPackage, missingInConfig });
    }
  }

  const found = failures.length === 0;
  return {
    ok: found,
    message: found
      ? `Catalogued plugin dependencies installed and registered for map-driven classes: ${Array.from(pluginTriggers.keys()).join(', ')}`
      : 'HALT: MISSING_PLUGIN_DEPENDENCY:' + failures.map(f => f.pkg + (f.missingInPackage && f.missingInConfig ? ' (missing from package.json AND not registered in CSS/config)' : f.missingInPackage ? ' (missing from package.json)' : ' (not registered in CSS/config)')).join('; ')
  };
}

/**
 * Check 16: Composition Map Parity (BLOCKING when composition_maps_path provided)
 *
 * Verifies that built pages match the composition map's section order and coverage.
 * - For CUSTOM pages: checks that page file imports match composition sections in order
 * - For template pages: checks that template file renders sections matching composition
 */
/**
 * Convert comp-* ID to PascalCase component name.
 * comp-hero-section → HeroSection
 * Also returns common variants (with/without trailing 's').
 */
function compIdToPascalVariants(compId) {
  const base = compId.replace(/^comp-/, '').replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
  const variants = [base];
  // Add variant without trailing 's' (e.g., ServicesOverview → ServiceOverview)
  if (base.endsWith('s') && base.length > 3) {
    variants.push(base.slice(0, -1));
  }
  // Add variant with trailing 's'
  if (!base.endsWith('s')) {
    variants.push(base + 's');
  }
  return variants;
}

/**
 * Extract component render order from an Astro page file.
 * Parses the template body (after ---) for <ComponentName tags.
 */
function extractRenderOrder(pageContent) {
  // Split off frontmatter
  const parts = pageContent.split('---');
  const templateBody = parts.length >= 3 ? parts.slice(2).join('---') : pageContent;

  // Match <ComponentName patterns (PascalCase tags)
  const tagPattern = /<([A-Z][A-Za-z0-9]+)/g;
  const renderOrder = [];
  let match;
  while ((match = tagPattern.exec(templateBody)) !== null) {
    const tagName = match[1];
    // Skip common layout/wrapper components
    if (['Layout', 'Fragment', 'BaseLayout', 'PageLayout', 'Head', 'Script', 'SEO'].includes(tagName)) continue;
    renderOrder.push(tagName);
  }
  return renderOrder;
}

/**
 * Extract import statements to get imported component names from an Astro file.
 */
function extractImportedComponents(pageContent) {
  const importPattern = /import\s+(\w+)\s+from\s+['"][^'"]*\.astro['"]/g;
  const imports = [];
  let match;
  while ((match = importPattern.exec(pageContent)) !== null) {
    imports.push(match[1]);
  }
  return imports;
}

function checkCompositionParity(projectPath, compositionMapsPath, strict) {
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — skipped', files: [] };
  }

  const violations = [];

  // Scan custom compositions — verify render ORDER matches composition section order
  const customDir = path.join(compositionMapsPath, 'custom');
  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!composition.sections || !Array.isArray(composition.sections)) continue;

        const expectedComponents = composition.sections
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map(s => s.component);

        const slug = path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/');
        const pagesDir = path.join(projectPath, 'src', 'pages');
        const pageFiles = walkFiles(pagesDir, '.astro');
        const matchingPage = pageFiles.find(p => {
          const relPage = path.relative(pagesDir, p).replace(/\\/g, '/').replace(/\.astro$/, '');
          return relPage === slug || relPage === slug + '/index' || (relPage === 'index' && slug === 'homepage');
        });

        if (!matchingPage) {
          violations.push(`${slug}: No page file found for custom composition`);
          continue;
        }

        const pageContent = fs.readFileSync(matchingPage, 'utf8');
        const importedComponents = extractImportedComponents(pageContent);
        const renderOrder = extractRenderOrder(pageContent);

        // Check 1: Every composition component has a matching import
        for (const comp of expectedComponents) {
          const variants = compIdToPascalVariants(comp);
          const hasImport = variants.some(v => importedComponents.includes(v));
          if (!hasImport) {
            violations.push(`${slug}: Missing import for ${comp} (expected one of: ${variants.join(', ')})`);
          }
        }

        // Check 2: Render order matches composition section order (1:1 sequential)
        // Filter render order to only include components that match composition entries
        const compositionPascalSets = expectedComponents.map(c => new Set(compIdToPascalVariants(c)));
        const relevantRenderOrder = renderOrder.filter(tag =>
          compositionPascalSets.some(variants => variants.has(tag))
        );

        // Compare sequences
        if (relevantRenderOrder.length !== expectedComponents.length) {
          violations.push(`${slug}: Render count mismatch — composition has ${expectedComponents.length} sections, page renders ${relevantRenderOrder.length} matching components`);
        } else {
          for (let i = 0; i < expectedComponents.length; i++) {
            const variants = compIdToPascalVariants(expectedComponents[i]);
            if (!variants.includes(relevantRenderOrder[i])) {
              violations.push(`${slug}: Order mismatch at position ${i + 1} — composition expects ${expectedComponents[i]} (${variants[0]}) but page renders ${relevantRenderOrder[i]}`);
            }
          }
        }

        // Check 3: No extra components in render that aren't in composition
        const allCompositionVariants = new Set(expectedComponents.flatMap(c => compIdToPascalVariants(c)));
        const extraComponents = renderOrder.filter(tag => !allCompositionVariants.has(tag));
        // Only warn about extra section-level components (skip common wrappers)
        const wrapperNames = new Set(['Header', 'Footer', 'Navigation', 'Nav', 'Breadcrumb', 'Breadcrumbs']);
        const trueExtras = extraComponents.filter(c => !wrapperNames.has(c));
        if (trueExtras.length > 0) {
          violations.push(`${slug}: Extra components not in composition: ${trueExtras.join(', ')}`);
        }
      } catch (e) {
        violations.push(`${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  // Scan template compositions — verify dynamic route exists and references contentArea.sections
  const templatesDir = path.join(compositionMapsPath, 'templates');
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const sections = composition.contentArea?.sections || composition.sections;
        if (!sections || !Array.isArray(sections)) continue;

        const templateType = composition.templateType || path.basename(file, '.json');
        const expectedCount = sections.length;

        if (expectedCount === 0) {
          violations.push(`Template ${templateType}: Empty sections array`);
        }

        // Verify all component references are valid comp-* format
        for (const section of sections) {
          if (section.component && !/^comp-[a-z0-9]+(-[a-z0-9]+)*$/.test(section.component)) {
            violations.push(`Template ${templateType}: Invalid component ID "${section.component}"`);
          }
        }

        // Find matching dynamic route file
        const pagesDir = path.join(projectPath, 'src', 'pages');
        if (fs.existsSync(pagesDir)) {
          const allPageFiles = walkFiles(pagesDir, '.astro');
          // Look for [slug].astro or [...slug].astro in a type-named directory
          const typeLower = templateType.toLowerCase();
          const dynamicRoute = allPageFiles.find(p => {
            const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
            return rel.includes('[') && (
              rel.startsWith(typeLower + '/') ||
              rel.startsWith(typeLower + 's/') ||
              path.basename(p, '.astro').includes(typeLower)
            );
          });

          if (dynamicRoute) {
            const routeContent = fs.readFileSync(dynamicRoute, 'utf8');
            const sortedSections = [...sections].sort((a, b) => (a.order || 0) - (b.order || 0));

            // Check 1: All section components are referenced
            for (const section of sortedSections) {
              if (!section.component) continue;
              const variants = compIdToPascalVariants(section.component);
              const hasRef = variants.some(v => routeContent.includes(v));
              if (!hasRef) {
                violations.push(`Template ${templateType}: Dynamic route missing reference to ${section.component}`);
              }
            }

            // Check 2: Render ORDER matches composition section order
            const templateRenderOrder = extractRenderOrder(routeContent);
            const compositionPascalSets = sortedSections
              .filter(s => s.component)
              .map(s => new Set(compIdToPascalVariants(s.component)));
            const relevantRender = templateRenderOrder.filter(tag =>
              compositionPascalSets.some(variants => variants.has(tag))
            );

            const expectedComponents = sortedSections.filter(s => s.component).map(s => s.component);
            if (relevantRender.length !== expectedComponents.length) {
              violations.push(`Template ${templateType}: Render count mismatch — composition has ${expectedComponents.length} sections, route renders ${relevantRender.length} matching components`);
            }
            if (relevantRender.length > 0 && expectedComponents.length > 0) {
              for (let i = 0; i < Math.min(expectedComponents.length, relevantRender.length); i++) {
                const variants = compIdToPascalVariants(expectedComponents[i]);
                if (!variants.includes(relevantRender[i])) {
                  violations.push(`Template ${templateType}: Order mismatch at position ${i + 1} — composition expects ${expectedComponents[i]} but route renders ${relevantRender[i]}`);
                }
              }
            }

            // Check 3: Background-class parity for sections with specified backgrounds
            for (const section of sortedSections) {
              if (!section.component || !section.background) continue;
              const variants = compIdToPascalVariants(section.component);
              // Check if the route file contains the expected background class near the component
              if (!routeContent.includes(section.background)) {
                if (strict) {
                  violations.push(`Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
                } else {
                  console.log(`  [WARN] Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
                }
              }
            }
          }
          if (!dynamicRoute) {
            if (strict) {
              violations.push(`Template ${templateType}: No dynamic route found — composition specifies ${sections.length} sections but no matching [slug].astro route exists`);
            } else {
              console.log(`  [WARN] Template ${templateType}: No dynamic route found — template may use a different naming convention`);
            }
          }
        }
      } catch (e) {
        violations.push(`${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  if (violations.length > 0) {
    return { ok: false, message: `Composition parity violations found: ${violations.length}`, files: violations };
  }
  return { ok: true, message: 'Composition map parity verified', files: [] };
}

// Check 17: Overflow compliance (BLOCKING when composition_maps_path + component_library_path provided)
// Verifies:
//   a) Sections with overflow triggers (composition overflow:true or component maxParagraphs) have
//      overflow rendering in their page files (split pattern + overflow subsection markup).
//   b) All set:html in overflow regions use md() (sanitization invariant).
//   c) Strategy-specific structural requirements: "accordion" uses <details>/<summary>,
//      "readmore" has aria-expanded/aria-controls attributes.
function checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — overflow check skipped', files: [] };
  }

  // Load component map to discover overflow-capable components
  const overflowComponents = {}; // componentId -> { maxParagraphs, hasOverflowClasses, strategies }
  const candidatePaths = [componentLibraryPath, mockupPath].filter(Boolean).map(p => {
    try { return fs.statSync(p).isFile() ? path.dirname(p) : p; } catch (_) { return p; }
  });
  for (const base of candidatePaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (fs.existsSync(mapPath)) {
      try {
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
        const components = mapData.components || {};
        for (const [id, entry] of Object.entries(components)) {
          if (entry.contentArea && (entry.contentArea.maxParagraphs != null || entry.contentArea.overflow)) {
            overflowComponents[id] = {
              maxParagraphs: entry.contentArea.maxParagraphs ?? null,
              hasOverflowClasses: !!entry.contentArea.overflow,
              strategies: entry.contentArea.overflowStrategies || ['subsection'],
              astroComponent: entry.astroComponent || null,
            };
          }
        }
        break;
      } catch (_) { /* map unreadable */ }
    }
  }

  const violations = [];

  // Scan custom compositions for overflow-triggering sections
  const customDir = path.join(compositionMapsPath, 'custom');
  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!composition.sections || !Array.isArray(composition.sections)) continue;
        const slug = path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/');

        const overflowSections = composition.sections.filter(s => {
          if (s.overflow === true) return true;
          if (s.component && overflowComponents[s.component]?.maxParagraphs != null) return true;
          return false;
        });

        if (overflowSections.length === 0) continue;

        // Find matching page file
        const pagesDir = path.join(projectPath, 'src', 'pages');
        const pageFiles = fs.existsSync(pagesDir) ? walkFiles(pagesDir, '.astro') : [];
        const matchingPage = pageFiles.find(p => {
          const relPage = path.relative(pagesDir, p).replace(/\\/g, '/').replace(/\.astro$/, '');
          return relPage === slug || relPage === slug + '/index' || (relPage === 'index' && slug === 'homepage');
        });

        if (!matchingPage) continue; // composition parity check (17) already catches missing pages

        const pageContent = fs.readFileSync(matchingPage, 'utf8');
        const relPage = path.relative(projectPath, matchingPage);

        for (const section of overflowSections) {
          const compId = section.component;
          const resolvedStrategy = section.overflowStrategy
            || (overflowComponents[compId]?.strategies?.[0])
            || 'subsection';

          // a) Check for paragraph split pattern (split(/\n\n/) or split on paragraph boundaries)
          const hasSplitPattern = /\.split\(\s*\/\\n\\n/.test(pageContent) || /\.split\(\s*\/\n\n/.test(pageContent);
          if (!hasSplitPattern) {
            violations.push({
              file: relPage,
              section: compId,
              issue: `No paragraph split pattern found — overflow section "${compId}" requires content partitioning`
            });
          }

          // b) Check for overflow rendering markup (strategy-specific)
          if (resolvedStrategy === 'accordion') {
            if (!/<details[\s>]/.test(pageContent) || !/<summary[\s>]/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "accordion" requires <details>/<summary> elements but none found`
              });
            }
          } else if (resolvedStrategy === 'readmore') {
            if (!/aria-expanded/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "readmore" requires aria-expanded attribute for accessibility but none found`
              });
            }
            if (!/aria-controls/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "readmore" requires aria-controls attribute for accessibility but none found`
              });
            }
          }

          // c) Check that all set:html in overflow regions use md() — scan for any bare set:html not using md()
          // This is already covered by Check 14 (bare prose interpolation), but we verify no
          // set:html={overflowHtml} without md() wrapping upstream
          const bareOverflowHtml = /set:html\s*=\s*\{\s*overflow(?:Html|Content)\s*\}/;
          if (bareOverflowHtml.test(pageContent)) {
            // Verify that the overflow variable was created via md()
            const { frontmatter } = splitFrontmatter(pageContent);
            const overflowVarAssignment = /(?:overflow(?:Html|Content))\s*=\s*(?:.*md\(|.*\?\s*md\()/;
            if (!overflowVarAssignment.test(frontmatter)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Overflow content variable used in set:html but not created via md() — sanitization violation`
              });
            }
          }
        }
      } catch (e) {
        violations.push({
          file: path.basename(file),
          section: '-',
          issue: `Parse error — ${e.message}`
        });
      }
    }
  }

  // Scan template compositions for overflow-triggering content area sections
  const templatesDir = path.join(compositionMapsPath, 'templates');
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const sections = composition.contentArea?.sections || composition.sections;
        if (!sections || !Array.isArray(sections)) continue;
        const templateType = composition.templateType || path.basename(file, '.json');

        const overflowSections = sections.filter(s => {
          if (s.overflow === true) return true;
          if (s.component && overflowComponents[s.component]?.maxParagraphs != null) return true;
          return false;
        });

        if (overflowSections.length === 0) continue;

        // Find matching dynamic route
        const pagesDir = path.join(projectPath, 'src', 'pages');
        if (!fs.existsSync(pagesDir)) continue;
        const allPageFiles = walkFiles(pagesDir, '.astro');
        const typeLower = templateType.toLowerCase();
        const dynamicRoute = allPageFiles.find(p => {
          const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
          return rel.includes('[') && (
            rel.startsWith(typeLower + '/') ||
            rel.startsWith(typeLower + 's/') ||
            path.basename(p, '.astro').includes(typeLower)
          );
        });

        if (!dynamicRoute) continue; // composition parity handles missing routes

        const pageContent = fs.readFileSync(dynamicRoute, 'utf8');
        const relPage = path.relative(projectPath, dynamicRoute);

        // Same checks as custom pages
        const hasSplitPattern = /\.split\(\s*\/\\n\\n/.test(pageContent) || /\.split\(\s*\/\n\n/.test(pageContent);
        if (!hasSplitPattern) {
          violations.push({
            file: relPage,
            section: `template:${templateType}`,
            issue: `No paragraph split pattern found — template has overflow-triggering sections but no content partitioning`
          });
        }

        for (const section of overflowSections) {
          const resolvedStrategy = section.overflowStrategy
            || (overflowComponents[section.component]?.strategies?.[0])
            || 'subsection';

          if (resolvedStrategy === 'accordion') {
            if (!/<details[\s>]/.test(pageContent) || !/<summary[\s>]/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "accordion" requires <details>/<summary> elements but none found`
              });
            }
          } else if (resolvedStrategy === 'readmore') {
            if (!/aria-expanded/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "readmore" requires aria-expanded for accessibility but none found`
              });
            }
            if (!/aria-controls/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "readmore" requires aria-controls for accessibility but none found`
              });
            }
          }
        }
      } catch (e) {
        violations.push({
          file: path.basename(file),
          section: '-',
          issue: `Parse error — ${e.message}`
        });
      }
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} overflow compliance violation(s)`
      : 'Overflow compliance verified'
  };
}

// Check 18: CUSTOM Page File Strategy (BLOCKING — hard architectural invariant)
// Verifies that every CUSTOM composition has a dedicated .astro page file and is NOT
// served by a dynamic route ([slug].astro or [...slug].astro).
function checkCustomPageFileStrategy(projectPath, compositionMapsPath) {
  if (!compositionMapsPath) {
    return { ok: true, message: 'Skipping CUSTOM page file strategy (no composition maps path)', files: [] };
  }

  const customDir = path.join(compositionMapsPath, 'custom');
  if (!fs.existsSync(customDir)) {
    return { ok: true, message: 'No custom compositions directory — skipping', files: [] };
  }

  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) {
    return { ok: true, message: 'No src/pages directory — skipping', files: [] };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const dynamicRoutes = pageFiles.filter(p => {
    const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
    return rel.includes('[');
  });

  const violations = [];
  const customFiles = walkFiles(customDir, '.json');

  for (const file of customFiles) {
    // Derive canonical slug from relative path under custom/ (handles nested dirs)
    const relPath = path.relative(customDir, file);
    const slug = relPath.replace(/\.json$/, '').replace(/\\/g, '/');

    // Look for a dedicated page file: <slug>.astro or <slug>/index.astro (+ homepage alias)
    const hasDedicatedFile = pageFiles.some(p => {
      const relPage = path.relative(pagesDir, p).replace(/\\/g, '/');
      const pagePath = relPage.replace(/\.astro$/, '');
      return pagePath === slug || pagePath === slug + '/index' || (pagePath === 'index' && slug === 'homepage');
    });

    if (!hasDedicatedFile) {
      // Filter to dynamic routes that could serve this slug (same directory family).
      // Strip bracketed segments from route parent so nested forms like services/[slug]/index.astro
      // resolve to the static prefix "services/" for comparison.
      const relevantRoutes = dynamicRoutes.filter(d => {
        const relDynamic = path.relative(pagesDir, d).replace(/\\/g, '/');
        const segments = relDynamic.split('/').slice(0, -1); // drop filename
        const staticPrefix = segments.filter(s => !s.includes('[')).join('/');
        const prefix = staticPrefix ? staticPrefix + '/' : '';
        return slug.startsWith(prefix);
      });
      const servingDynamic = relevantRoutes.length > 0
        ? relevantRoutes.map(d => path.relative(pagesDir, d).replace(/\\/g, '/')).join(', ')
        : null;

      const msg = servingDynamic
        ? `${slug}: No dedicated .astro file found — may be served by dynamic route (${servingDynamic}). CUSTOM pages MUST have individual page files.`
        : `${slug}: No dedicated .astro file found. CUSTOM pages MUST have individual page files.`;
      violations.push(msg);
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `CUSTOM page file strategy violations: ${violations.length}`
      : 'CUSTOM page file strategy verified — all custom pages have dedicated files'
  };
}

/**
 * Check 19: CSS Cascade Layer Discipline (Tailwind v4)
 * Detects unlayered first-party global selectors in stylesheets that would
 * silently override Tailwind utility classes due to CSS Cascade Layer priority.
 *
 * Context tracking via stack:
 *   'layer'       — inside @layer { }; selectors here are compliant
 *   'exempt'      — inside @theme/@keyframes/@font-face { }; no selectors expected
 *   'transparent' — inside @media/@supports { }; selectors still need @layer
 *   'selector'    — inside a CSS rule block { }; contains declarations, skip
 *
 * @media/@supports are cascade-transparent: they do NOT create a layer scope,
 * so selectors inside them (but outside @layer) are still unlayered violations.
 *
 * Fail fixtures:
 *   `a { color: inherit; }` at top level
 *   `* { box-sizing: border-box; }` at top level (universal selector)
 *   `@media (...) { a { color: inherit; } }` (media without enclosing layer)
 * Pass fixtures:
 *   `@layer base { a { color: inherit; } }`
 *   `@theme { --color-primary: #3b82f6; }` (top-level, allowed)
 *   `@import "tailwindcss";` (top-level, allowed)
 *   `@layer base { @media (...) { a { ... } } }` (media inside layer)
 */
function checkCascadeLayerDiscipline(projectPath) {
  const stylesDir = path.join(projectPath, 'src', 'styles');
  const cssFiles = walkFiles(stylesDir, '.css');

  if (cssFiles.length === 0) {
    return { ok: true, files: [], message: 'No stylesheets found in src/styles/' };
  }

  // Detect Tailwind v4 — multiline flag so @import can follow comments/@charset
  let isTailwindV4 = false;
  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (/^\s*@import\s+["']tailwindcss["']/m.test(content)) {
      isTailwindV4 = true;
      break;
    }
  }

  if (!isTailwindV4) {
    return { ok: true, files: [], message: 'No Tailwind v4 stylesheets detected (skipped)' };
  }

  const violations = [];

  for (const file of cssFiles) {
    const raw = fs.readFileSync(file, 'utf-8');
    const relPath = path.relative(projectPath, file);

    // Strip block comments preserving line positions (replace non-newline chars with spaces)
    // Note: CSS has no single-line // comments — do NOT strip //, it corrupts URLs like https://
    const content = raw
      .replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, ' '));

    const lines = content.split('\n');

    // Context stack tracks what kind of block we're inside
    const stack = [];
    // Buffer accumulates text between braces/semicolons to identify block openers
    let buffer = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      for (let j = 0; j < line.length; j++) {
        const ch = line[j];

        if (ch === '{') {
          const text = buffer.trim();
          buffer = '';

          if (/^@layer\b/.test(text)) {
            stack.push('layer');
          } else if (/^@(theme|keyframes|font-face)\b/.test(text)) {
            stack.push('exempt');
          } else if (/^@(media|supports)\b/.test(text)) {
            stack.push('transparent');
          } else if (/^@/.test(text)) {
            // Unknown at-rules (@container, future at-rules) are cascade-transparent
            // like @media — selectors inside still need @layer
            stack.push('transparent');
          } else if (text) {
            // CSS selector — violation if not inside a layer or exempt block
            const isInsideLayer = stack.includes('layer');
            const isInsideExempt = stack.some(c => c === 'exempt');

            if (!isInsideLayer && !isInsideExempt) {
              violations.push({
                file: relPath,
                line: i + 1,
                content: text.length > 80 ? text.substring(0, 80) + '...' : text
              });
            }
            stack.push('selector');
          } else {
            stack.push('selector');
          }
        } else if (ch === '}') {
          buffer = '';
          if (stack.length > 0) stack.pop();
        } else if (ch === ';') {
          buffer = '';
        } else {
          buffer += ch;
        }
      }

      // Line break as space in buffer (selectors can span multiple lines)
      buffer += ' ';
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} unlayered CSS selector(s) in Tailwind v4 stylesheet(s). All global selectors must be inside @layer base/components/utilities.`
      : 'CSS cascade layer discipline verified (Tailwind v4)'
  };
}

// Check 20: No external font @import url() in source CSS (BLOCKING)
function checkExternalFontImports(projectPath) {
  const srcDir = path.join(projectPath, 'src');
  if (!fs.existsSync(srcDir)) {
    return { ok: true, files: [], message: 'No src directory found' };
  }

  const cssFiles = walkFiles(srcDir).filter(file => file.endsWith('.css'));
  const violations = [];
  const pattern = /@import\s+url\s*\(\s*["']https?:\/\/fonts\./gi;

  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    let match;
    while ((match = pattern.exec(content))) {
      const line = content.slice(0, match.index).split(/\r?\n/).length;
      violations.push({
        file: path.relative(projectPath, file),
        line
      });
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? 'External font @import url() found - use Fontsource or HTML <link> tags instead. See libraries/tailwind-integration.md section External Font Stylesheet Prohibition (CRITICAL).'
      : 'No external font @import url() found in source CSS'
  };
}

// Check 21: Font delivery evidence in built output (BLOCKING when @theme declares --font-heading)
function checkFontDeliveryEvidence(projectPath) {
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  if (!fs.existsSync(appCssPath)) {
    return { ok: true, files: [], message: 'No src/styles/app.css found' };
  }

  const appCss = fs.readFileSync(appCssPath, 'utf-8');
  const requiresFontDelivery = /@theme\b[\s\S]*?--font-heading\s*:/m.test(appCss);
  if (!requiresFontDelivery) {
    return { ok: true, files: [], message: 'No --font-heading declaration in @theme (skipped)' };
  }

  const distDir = path.join(projectPath, 'dist');
  if (!fs.existsSync(distDir)) {
    return { ok: true, files: [], message: 'No dist directory found (skipped until build output exists)' };
  }

  const evidence = [];
  const builtCssDir = path.join(distDir, '_astro');
  const builtCssFiles = walkFiles(builtCssDir, '.css');
  for (const file of builtCssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (/@font-face\b/.test(content)) {
      evidence.push({
        file: path.relative(projectPath, file),
        kind: '@font-face'
      });
      break;
    }
  }

  if (evidence.length === 0) {
    const htmlFiles = walkFiles(distDir, '.html');
    for (const file of htmlFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      if (/href\s*=\s*["'][^"']*fonts\.googleapis\.com/i.test(content)) {
        evidence.push({
          file: path.relative(projectPath, file),
          kind: '<link> stylesheet'
        });
        break;
      }
    }
  }

  return {
    ok: evidence.length > 0,
    files: evidence,
    message: evidence.length > 0
      ? 'Font delivery evidence found in built output'
      : 'No font delivery mechanism found in built output - fonts declared in @theme but never loaded. Run font-setup subroutine.'
  };
}

// Check 22: Global CSS import contract in BaseLayout.astro (BLOCKING)
function checkGlobalCssImportMethod(projectPath) {
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  if (!fs.existsSync(baseLayoutPath)) {
    return { ok: true, files: [], message: 'No src/layouts/BaseLayout.astro found (skipped)' };
  }

  const relativeFile = path.relative(projectPath, baseLayoutPath);
  const content = fs.readFileSync(baseLayoutPath, 'utf-8');
  const { frontmatter, body } = splitFrontmatter(content);
  const violations = [];

  if (!/import\s+['"]\.\.\/styles\/app\.css['"]\s*;?/m.test(frontmatter)) {
    violations.push({
      file: relativeFile,
      line: 1,
      detail: "Missing frontmatter import `import '../styles/app.css';`"
    });
  }

  const styleBlockPattern = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  const scopedImportPattern = /@import\s+(?:url\s*\(\s*)?['"][^'"]*\.\.\/styles\//i;
  const bodyOffset = content.length - body.length;

  let match;
  while ((match = styleBlockPattern.exec(body))) {
    if (!scopedImportPattern.test(match[1])) {
      continue;
    }

    violations.push({
      file: relativeFile,
      line: content.slice(0, bodyOffset + match.index).split(/\r?\n/).length,
      detail: 'Global stylesheet imported via a <style> tag instead of frontmatter'
    });
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? "BaseLayout.astro must import `../styles/app.css` via frontmatter and must not import `../styles/` inside a `<style>` tag. See libraries/tailwind-integration.md section Import in Layout."
      : 'BaseLayout.astro imports global CSS via frontmatter (no scoped stylesheet import found)'
  };
}

// Check 25: Page-specific head slot carrier in BaseLayout.astro (BLOCKING)
function checkHeadSlotCarrier(projectPath) {
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  if (!fs.existsSync(baseLayoutPath)) {
    return {
      ok: false,
      files: [{
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Missing BaseLayout.astro for page-specific head slot carrier'
      }],
      message: 'LAYOUT_HEADSLOT_MISSING: BaseLayout.astro must preserve <slot name="head" />'
    };
  }

  const relativeFile = path.relative(projectPath, baseLayoutPath);
  const content = fs.readFileSync(baseLayoutPath, 'utf-8');
  const headSlotPattern = /<slot\b(?=[^>]*\bname=(?:"head"|'head'))[^>]*(?:\/>|>\s*<\/slot>)/i;
  const match = headSlotPattern.exec(content.replace(/<!--[\s\S]*?-->/g, ''));

  return {
    ok: match !== null,
    files: match === null ? [{
      file: relativeFile,
      line: 1,
      detail: 'Missing <slot name="head" /> carrier for page-specific robots/preload/meta tags'
    }] : [],
    message: match === null
      ? 'LAYOUT_HEADSLOT_MISSING: BaseLayout.astro must preserve <slot name="head" />'
      : 'BaseLayout.astro preserves the page-specific head slot carrier'
  };
}

// Check 23: Motion mount contract (BLOCKING)
function checkMotionMount(projectPath) {
  const violations = [];
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  const motionCssPath = path.join(projectPath, 'src', 'styles', 'motion.css');
  const componentsDir = path.join(projectPath, 'src', 'components');

  if (!fs.existsSync(baseLayoutPath)) {
    violations.push({
      file: 'src/layouts/BaseLayout.astro',
      line: 1,
      detail: 'Missing BaseLayout.astro for layout-level motion observer mount'
    });
  } else {
    const layoutContent = fs.readFileSync(baseLayoutPath, 'utf-8');
    if (!/import\s+\{\s*initMotion\s*,\s*teardownMotion\s*\}\s+from\s+['"]\.\.\/scripts\/motion-observer\.js['"]\s*;?/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Missing layout-level import from ../scripts/motion-observer.js'
      });
    }
    if (!/document\.addEventListener\(\s*['"]astro:page-load['"]\s*,\s*init\s*\)/m.test(layoutContent) || !/initMotion\(\s*\)/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion init must run through the astro:page-load init function'
      });
    }
    if (!/document\.addEventListener\(\s*['"]astro:before-swap['"]\s*,\s*teardownMotion\s*\)/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion teardown must run on astro:before-swap'
      });
    }
  }

  if (!fs.existsSync(appCssPath)) {
    violations.push({
      file: 'src/styles/app.css',
      line: 1,
      detail: 'Missing app.css for global motion CSS import'
    });
  } else {
    const appCss = fs.readFileSync(appCssPath, 'utf-8');
    const imports = appCss.match(/@import\s+['"]\.\/motion\.css['"](?:\s+layer\(\s*components\s*\))?\s*;?/g) || [];
    if (imports.length !== 1) {
      violations.push({
        file: 'src/styles/app.css',
        line: 1,
        detail: `Expected exactly one @import "./motion.css" layer(components); found ${imports.length}`
      });
    }
  }

  if (!fs.existsSync(motionCssPath)) {
    violations.push({
      file: 'src/styles/motion.css',
      line: 1,
      detail: 'Missing generated motion.css'
    });
  } else {
    const motionCss = fs.readFileSync(motionCssPath, 'utf-8');
    if (!/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/m.test(motionCss)) {
      violations.push({
        file: 'src/styles/motion.css',
        line: 1,
        detail: 'Missing prefers-reduced-motion reduce media query'
      });
    }
  }

  const componentObserverCalls = walkFiles(componentsDir, '.astro')
    .map(file => ({ file, content: fs.readFileSync(file, 'utf-8') }))
    .filter(item => /\bnew\s+IntersectionObserver\s*\(/.test(item.content) || /\bIntersectionObserver\s*\(/.test(item.content))
    .map(item => ({
      file: path.relative(projectPath, item.file),
      line: item.content.slice(0, item.content.search(/\b(?:new\s+)?IntersectionObserver\s*\(/)).split(/\r?\n/).length,
      detail: 'Component-tier IntersectionObserver duplicates the layout-level motion observer'
    }));

  violations.push(...componentObserverCalls);

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} motion mount contract violation(s)`
      : 'Motion observer mounted once with global CSS, reduced-motion CSS, and View Transitions teardown'
  };
}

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

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test-markdown-fields')) {
    const fixtureRoot = path.join(__dirname, '..', 'test', 'markdown-field-fixtures');
    const pass = checkBareProseInterpolation(
      path.join(fixtureRoot, 'pass', 'project'),
      path.join(fixtureRoot, 'pass', 'component-library'),
      null
    );
    if (!pass.ok) {
      console.error(`[FAIL] markdown field positive fixture failed: ${pass.message}`);
      process.exit(1);
    }
    const fail = checkBareProseInterpolation(
      path.join(fixtureRoot, 'fail', 'project'),
      path.join(fixtureRoot, 'fail', 'component-library'),
      null
    );
    if (fail.ok || !fail.message.includes('component-map markdownFields')) {
      console.error('[FAIL] markdown field negative fixture should fail');
      process.exit(1);
    }
    const missingMap = checkBareProseInterpolation(
      path.join(fixtureRoot, 'fail-missing-map', 'project'),
      path.join(fixtureRoot, 'fail-missing-map', 'component-library'),
      null
    );
    if (missingMap.ok || !missingMap.message.includes('Missing _component-map.json')) {
      console.error('[FAIL] markdown field missing-map fixture should fail');
      process.exit(1);
    }
    const nestedMdInline = checkNestedParagraphSetHtml(
      path.join(fixtureRoot, 'fail-nested-mdinline', 'project')
    );
    if (nestedMdInline.ok || !nestedMdInline.message.includes('md()/mdInline()')) {
      console.error('[FAIL] nested mdInline paragraph fixture should fail');
      process.exit(1);
    }
    console.log('[PASS] markdown field fixtures verified');
    process.exit(0);
  }
  if (args.includes('--self-test-layout-head-slot')) {
    const fixtureRoot = path.join(__dirname, '..', 'test', 'layout-head-slot-fixtures');
    const pass = checkHeadSlotCarrier(path.join(fixtureRoot, 'pass', 'project'));
    if (!pass.ok) {
      console.error(`[FAIL] layout head slot positive fixture failed: ${pass.message}`);
      process.exit(1);
    }
    const fail = checkHeadSlotCarrier(path.join(fixtureRoot, 'fail', 'project'));
    if (fail.ok || !fail.message.includes('LAYOUT_HEADSLOT_MISSING')) {
      console.error('[FAIL] layout head slot negative fixture should fail');
      process.exit(1);
    }
    console.log('[PASS] layout head slot fixtures verified');
    process.exit(0);
  }
  const projectPath = path.resolve(args.find(a => !a.startsWith('--')) || '.');
  const mockupIdx = args.indexOf('--mockup-path');
  const mockupPath = mockupIdx >= 0 ? args[mockupIdx + 1] : null;
  const libIdx = args.indexOf('--component-library-path');
  const componentLibraryPath = libIdx >= 0 ? args[libIdx + 1] : null;
  const compMapsIdx = args.indexOf('--composition-maps-path');
  const compositionMapsPath = compMapsIdx >= 0 ? args[compMapsIdx + 1] : null;
  const strict = args.includes('--strict');
  const skipRenderReportCheck = args.includes('--skip-render-report-check');

  console.log('================================================================');
  console.log('       ASTRO ARCHITECTURE COMPLIANCE VERIFICATION');
  console.log('================================================================');
  console.log(`Project: ${projectPath}`);
  if (mockupPath) console.log(`Mockups: ${path.resolve(mockupPath)}`);
  if (componentLibraryPath) console.log(`Component Library: ${path.resolve(componentLibraryPath)}`);
  if (compositionMapsPath) console.log(`Composition Maps: ${path.resolve(compositionMapsPath)}`);
  console.log(`Mode: ${strict ? 'STRICT' : 'STANDARD'}\n`);

  let failures = 0;
  let warnings = 0;

  // Check 1: Prohibited files
  console.log('--- Check 1: Prohibited Centralized Files ---');
  const prohibitedCheck = checkProhibitedFiles(projectPath);
  if (!prohibitedCheck.ok) {
    console.log(`[FAIL] ${prohibitedCheck.message}`);
    for (const f of prohibitedCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${prohibitedCheck.message}`);
  }
  console.log('');

  // Check 2: Inline HTML in pages
  console.log('--- Check 2: Composition-Only Pages (No Content HTML) ---');
  const inlineCheck = checkInlineHtmlInPages(projectPath);
  if (!inlineCheck.ok) {
    console.log(`[FAIL] ${inlineCheck.message}`);
    for (const v of inlineCheck.files) {
      console.log(`   - ${v.file}:${v.line} - <${v.firstTag}> (${v.totalTags} total: ${v.tagTypes.join(', ')})`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${inlineCheck.message}`);
  }
  console.log('');

  // Check 3 & 4: Page imports
  console.log('--- Check 3: Page JSON Imports (One Per Route) ---');
  const importCheck = checkPageImports(projectPath);
  if (!importCheck.ok) {
    console.log(`[FAIL] ${importCheck.message}`);
    for (const e of importCheck.errors) {
      console.log(`   - [${e.type}] ${e.file}`);
      if (e.detail) console.log(`     ${e.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${importCheck.message}`);
  }
  console.log('');

  // Check 4: Index re-exports
  console.log('--- Check 4: Index File Re-exports ---');
  const reexportCheck = checkIndexReexports(projectPath);
  if (!reexportCheck.ok) {
    console.log(`[FAIL] ${reexportCheck.message}`);
    for (const f of reexportCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${reexportCheck.message}`);
  }
  console.log('');

  // Check 5: Literal text content in pages
  console.log('--- Check 5: Literal Text Content in Pages ---');
  const textCheck = checkLiteralTextInPages(projectPath, strict);
  if (!textCheck.ok) {
    console.log(`[FAIL] ${textCheck.message}`);
    for (const v of textCheck.files) {
      console.log(`   - ${v.file}:${v.line} - "${v.preview}" (${v.length} chars)`);
    }
    failures++;
  } else if (textCheck.isWarning) {
    console.log(`[WARN] ${textCheck.message}`);
    for (const v of textCheck.files) {
      console.log(`   - ${v.file}:${v.line} - "${v.preview}" (${v.length} chars)`);
    }
    console.log(`   (Text should come from data files, not inline. Use --strict to block)`);
    warnings++;
  } else {
    console.log(`[PASS] ${textCheck.message}`);
  }
  console.log('');

  // Check 6: Suspicious tags in pages
  console.log('--- Check 6: Suspicious/Unknown Tags in Pages ---');
  const suspiciousCheck = checkSuspiciousTagsInPages(projectPath);
  if (suspiciousCheck.isWarning) {
    console.log(`[WARN] ${suspiciousCheck.message}`);
    for (const v of suspiciousCheck.files) {
      const tagList = v.tags.map(t => `<${t.tag}> at line ${t.line}`).join(', ');
      console.log(`   - ${v.file}: ${tagList}`);
    }
    console.log(`   (Consider moving these to components)`);
    warnings++;
  } else {
    console.log(`[PASS] ${suspiciousCheck.message}`);
  }
  console.log('');

  // Check 7: Component coverage
  console.log('--- Check 7: Component Coverage ---');
  const coverageCheck = checkComponentCoverage(projectPath, mockupPath, strict);
  if (!coverageCheck.ok) {
    console.log(`[FAIL] ${coverageCheck.message}`);
    console.log(`   Mockup sections: ${coverageCheck.mockupSections}`);
    console.log(`   Components: ${coverageCheck.componentCount}`);
    console.log(`   Required: ${coverageCheck.minRequired}`);
    failures++;
  } else if (coverageCheck.isWarning) {
    console.log(`[WARN] ${coverageCheck.message}`);
    console.log(`   Mockup sections: ${coverageCheck.mockupSections}`);
    console.log(`   Components: ${coverageCheck.componentCount}`);
    console.log(`   Required: ${coverageCheck.minRequired}`);
    console.log(`   (Use --strict to make this a blocking error)`);
    warnings++;
  } else {
    console.log(`[PASS] ${coverageCheck.message}`);
  }
  console.log('');

  // Check 8: Nested <p> with set:html={md()/mdInline()}
  console.log('--- Check 8: Nested <p> with md()/mdInline() Output ---');
  const nestedPCheck = checkNestedParagraphSetHtml(projectPath);
  if (!nestedPCheck.ok) {
    console.log(`[FAIL] ${nestedPCheck.message}`);
    for (const v of nestedPCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.match}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${nestedPCheck.message}`);
  }
  console.log('');

  // Check 9: RichBlocks removed
  console.log('--- Check 9: RichBlocks Removed ---');
  const richBlocksCheck = checkRichBlocksRemoved(projectPath);
  if (!richBlocksCheck.ok) {
    console.log(`[FAIL] ${richBlocksCheck.message}`);
    for (const f of richBlocksCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${richBlocksCheck.message}`);
  }
  console.log('');

  // Check 10: Content truncation (expanded to all .astro files)
  console.log('--- Check 10: Content Truncation Patterns (All .astro Files) ---');
  const truncationCheck = checkContentTruncation(projectPath);
  if (!truncationCheck.ok) {
    console.log(`[FAIL] ${truncationCheck.message}`);
    for (const v of truncationCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.pattern}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${truncationCheck.message}`);
  }
  console.log('');

  // Render Coverage Report Consumption (from composition-coverage gate)
  // This script does NOT re-implement render-coverage checks — it consumes the
  // machine-readable report emitted by verify-composition-coverage.js.
  const renderReportPath = path.join(projectPath, '.render-coverage-report.json');
  if (fs.existsSync(renderReportPath)) {
    console.log('--- Render Coverage (from composition-coverage report) ---');
    try {
      const renderReport = JSON.parse(fs.readFileSync(renderReportPath, 'utf8'));
      const rc = renderReport.renderCoverage || {};
      const orphans = rc.orphanKeys || {};
      console.log(`  Coverage: ${rc.mappedSections || 0}/${rc.totalSections || 0} sections (${rc.coveragePercent || 0}%)`);
      console.log(`  Orphan keys: ${orphans.total || 0} (${(orphans.violations || []).length} violations, ${(orphans.warnings || []).length} warnings)`);
      // Note: rc.perPage contains per-page structured/fallback counts (telemetry only —
      // blocking fidelity decisions are made by verify-composition-coverage.js itself)
      if (rc.perPage && Object.keys(rc.perPage).length > 0) {
        console.log(`  Per-page diagnostics: ${Object.keys(rc.perPage).length} pages tracked (telemetry)`);
      }
      if (orphans.total > 0) {
        console.log('  [INFO] Render coverage issues were already reported by composition-coverage gate');
      }
      // Strict mode requires a strict render-coverage report to preserve
      // fail-closed semantics across the gate chain.
      if (strict && rc.strict !== true) {
        console.log('  [FAIL] Render-coverage report was not produced in strict mode');
        console.log('         Re-run verify-composition-coverage.js without --no-strict');
        failures++;
      }
      // Staleness check: report older than 5 minutes is suspect in strict mode
      if (strict) {
        const reportStat = fs.statSync(renderReportPath);
        const ageMs = Date.now() - reportStat.mtimeMs;
        const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
        if (ageMs > MAX_AGE_MS) {
          console.log(`  [WARN] Render-coverage report is ${Math.round(ageMs / 1000)}s old — may be stale (run verify-composition-coverage.js first)`);
          warnings++;
        }
      }
    } catch (e) {
      if (strict) {
        console.log(`  [FAIL] Could not parse render-coverage report: ${e.message}`);
        failures++;
      } else {
        console.log(`  [WARN] Could not parse render-coverage report: ${e.message}`);
        warnings++;
      }
    }
    console.log('');
  } else if (!skipRenderReportCheck) {
    console.log('--- Render Coverage (from composition-coverage report) ---');
    if (strict) {
      console.log('  [FAIL] .render-coverage-report.json not found — render-coverage precondition not met');
      console.log('         Run verify-composition-coverage.js first, or pass --skip-render-report-check to bypass');
      failures++;
    } else {
      console.log('  [WARN] .render-coverage-report.json not found — render-coverage results unavailable');
      warnings++;
    }
    console.log('');
  }

  // Check 11: Block type filtering
  console.log('--- Check 11: Block Type Filtering ---');
  const filterCheck = checkBlockTypeFiltering(projectPath);
  if (!filterCheck.ok) {
    console.log(`[FAIL] ${filterCheck.message}`);
    for (const v of filterCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.match}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${filterCheck.message}`);
  }
  console.log('');

  // Check 12: Prose classes on md() containers (BLOCKING)
  console.log('--- Check 12: Prose Classes on md() Containers ---');
  const classesCheck = checkContentAreaClasses(projectPath, componentLibraryPath, mockupPath);
  if (!classesCheck.ok) {
    console.log(`[FAIL] ${classesCheck.message}`);
    for (const v of classesCheck.files) {
      console.log(`   - ${v.file}:${v.line}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${classesCheck.message}`);
  }
  console.log('');

  // Check 13: Component-map markdownFields rendering (BLOCKING)
  console.log('--- Check 13: Component-Map Markdown Fields ---');
  const proseCheck = checkBareProseInterpolation(projectPath, componentLibraryPath, mockupPath);
  if (!proseCheck.ok) {
    console.log(`[FAIL] ${proseCheck.message}`);
    for (const v of proseCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.component}.${v.prop} [${v.issue}]`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${proseCheck.message}`);
  }
  console.log('');

  // Check 14: Required runtime scripts (BLOCKING)
  console.log('--- Check 14: Required Runtime Scripts ---');
  const runtimeScriptsCheck = checkRuntimeScripts(projectPath);
  if (!runtimeScriptsCheck.ok) {
    console.log(`[FAIL] ${runtimeScriptsCheck.message}`);
    for (const f of runtimeScriptsCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${runtimeScriptsCheck.message}`);
  }
  console.log('');

  // Check 15: Plugin dependency setup (BLOCKING)
  console.log('--- Check 15: Plugin Dependency Setup ---');
  const typographyCheck = checkTypographyPluginSetup(projectPath, componentLibraryPath, mockupPath);
  if (!typographyCheck.ok) {
    console.log(`[FAIL] ${typographyCheck.message}`);
    failures++;
  } else {
    console.log(`[PASS] ${typographyCheck.message}`);
  }
  console.log('');

  // Check 16: Composition map parity (BLOCKING when composition_maps_path provided)
  console.log('--- Check 16: Composition Map Parity ---');
  const compositionCheck = checkCompositionParity(projectPath, compositionMapsPath, strict);
  if (!compositionCheck.ok) {
    console.log(`[FAIL] ${compositionCheck.message}`);
    for (const f of compositionCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${compositionCheck.message}`);
  }
  console.log('');

  // Check 17: Overflow compliance (BLOCKING when maps provided)
  console.log('--- Check 17: Overflow Compliance ---');
  const overflowCheck = checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath);
  if (!overflowCheck.ok) {
    console.log(`[FAIL] ${overflowCheck.message}`);
    for (const v of overflowCheck.files) {
      console.log(`   - ${v.file} [${v.section}]: ${v.issue}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${overflowCheck.message}`);
  }
  console.log('');

  // Check 18: CUSTOM page file strategy (BLOCKING — hard architectural invariant)
  console.log('--- Check 18: CUSTOM Page File Strategy ---');
  const customFileCheck = checkCustomPageFileStrategy(projectPath, compositionMapsPath);
  if (!customFileCheck.ok) {
    console.log(`[FAIL] ${customFileCheck.message}`);
    for (const f of customFileCheck.files) {
      console.log(`   - ${f}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${customFileCheck.message}`);
  }
  console.log('');

  // Check 19: CSS Cascade Layer Discipline (Tailwind v4) (BLOCKING)
  console.log('--- Check 19: CSS Cascade Layer Discipline (Tailwind v4) ---');
  const layerCheck = checkCascadeLayerDiscipline(projectPath);
  if (!layerCheck.ok) {
    console.log(`[FAIL] ${layerCheck.message}`);
    for (const v of layerCheck.files) {
      console.log(`   - ${v.file}:${v.line} — ${v.content}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${layerCheck.message}`);
  }
  console.log('');

  // Check 20: External font @import url() in source CSS (BLOCKING)
  console.log('--- Check 20: External Font Stylesheet @import url() ---');
  const externalFontImportCheck = checkExternalFontImports(projectPath);
  if (!externalFontImportCheck.ok) {
    console.log(`[FAIL] ${externalFontImportCheck.message}`);
    for (const v of externalFontImportCheck.files) {
      console.log(`   - ${v.file}:${v.line}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${externalFontImportCheck.message}`);
  }
  console.log('');

  // Check 21: Font delivery evidence in built output (BLOCKING when @theme declares --font-heading)
  console.log('--- Check 21: Font Delivery Evidence in Built Output ---');
  const fontDeliveryCheck = checkFontDeliveryEvidence(projectPath);
  if (!fontDeliveryCheck.ok) {
    console.log(`[FAIL] ${fontDeliveryCheck.message}`);
    failures++;
  } else {
    console.log(`[PASS] ${fontDeliveryCheck.message}`);
    for (const v of fontDeliveryCheck.files) {
      console.log(`   - ${v.file} (${v.kind})`);
    }
  }
  console.log('');

  // Check 22: Global CSS import contract in BaseLayout.astro (BLOCKING)
  console.log('--- Check 22: BaseLayout Global CSS Import Method ---');
  const globalCssImportCheck = checkGlobalCssImportMethod(projectPath);
  if (!globalCssImportCheck.ok) {
    console.log(`[FAIL] ${globalCssImportCheck.message}`);
    for (const v of globalCssImportCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${globalCssImportCheck.message}`);
  }
  console.log('');

  // Check 23: Motion mount contract (BLOCKING)
  console.log('--- Check 23: Motion Mount Contract ---');
  const motionMountCheck = checkMotionMount(projectPath);
  if (!motionMountCheck.ok) {
    console.log(`[FAIL] ${motionMountCheck.message}`);
    for (const v of motionMountCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${motionMountCheck.message}`);
  }
  console.log('');

  // Check 24: Inline URL synthesis (BLOCKING)
  console.log('--- Check 24: Inline URL Synthesis Detector ---');
  const inlineUrlSynthesisCheck = checkInlineUrlSynthesis(projectPath);
  if (!inlineUrlSynthesisCheck.ok) {
    console.log(`[FAIL] ${inlineUrlSynthesisCheck.message}`);
    for (const v of inlineUrlSynthesisCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.code}: ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${inlineUrlSynthesisCheck.message}`);
  }
  console.log('');

  // Check 25: Page-specific head slot carrier (BLOCKING)
  console.log('--- Check 25: BaseLayout Head Slot Carrier ---');
  const headSlotCarrierCheck = checkHeadSlotCarrier(projectPath);
  if (!headSlotCarrierCheck.ok) {
    console.log(`[FAIL] ${headSlotCarrierCheck.message}`);
    for (const v of headSlotCarrierCheck.files) {
      console.log(`   - ${v.file}:${v.line} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${headSlotCarrierCheck.message}`);
  }
  console.log('');

  // Summary
  console.log('================================================================');
  if (failures > 0) {
    console.log(`\n[FAILED] Architecture verification failed`);
    console.log(`   ${failures} blocking error(s), ${warnings} warning(s)`);
    console.log('\nViolations found:');
    if (!prohibitedCheck.ok) console.log('   - Prohibited centralized files exist');
    if (!inlineCheck.ok) console.log('   - Page files contain disallowed HTML (not composition-only)');
    if (!importCheck.ok) console.log('   - Page import violations (missing/shared JSON)');
    if (!reexportCheck.ok) console.log('   - Index files with bulk re-exports');
    if (!textCheck.ok && strict) console.log('   - Literal text content in pages');
    if (!coverageCheck.ok && strict) console.log('   - Insufficient component coverage');
    if (!nestedPCheck.ok) console.log('   - Nested <p> with md()/mdInline() output (invalid HTML)');
    if (!richBlocksCheck.ok) console.log('   - RichBlocks still referenced (removed abstraction)');
    if (!truncationCheck.ok) console.log('   - Content truncation patterns found');
    if (!filterCheck.ok) console.log('   - Block type filtering found');
    if (!classesCheck.ok) console.log('   - md() containers missing required prose classes');
    if (!proseCheck.ok) console.log('   - Component-map markdownFields not rendered through markdown helpers');
    if (!runtimeScriptsCheck.ok) console.log(`   - ${runtimeScriptsCheck.message}`);
    if (!typographyCheck.ok) console.log('   - Catalogued plugin dependencies missing or unregistered for map-driven classes');
    if (!compositionCheck.ok) console.log('   - Composition map parity violations (section order/coverage mismatch)');
    if (!overflowCheck.ok) console.log('   - Overflow compliance violations (missing partitioning, strategy markup, or sanitization)');
    if (!customFileCheck.ok) console.log('   - CUSTOM page file strategy violations (CUSTOM pages served by dynamic routes instead of dedicated files)');
    if (!layerCheck.ok) console.log('   - Unlayered CSS selectors in Tailwind v4 stylesheet (cascade layer discipline violation)');
    if (!externalFontImportCheck.ok) console.log('   - External font stylesheet @import url() found in source CSS');
    if (!fontDeliveryCheck.ok) console.log('   - No font delivery evidence found in built output for declared heading fonts');
    if (!globalCssImportCheck.ok) console.log('   - BaseLayout.astro imports global CSS incorrectly');
    if (!motionMountCheck.ok) console.log('   - Motion observer mount contract violation');
    if (!inlineUrlSynthesisCheck.ok) console.log('   - Inline URL synthesis found in components or pages');
    if (!headSlotCarrierCheck.ok) console.log('   - BaseLayout.astro dropped the page-specific head slot carrier');
    console.log('\nRefer to skill specification for correction guidance.');
    process.exit(1);
  } else {
    console.log(`\n[PASSED] Architecture verification passed`);
    if (warnings > 0) {
      console.log(`   ${warnings} warning(s) (non-blocking)`);
    }
    console.log('   Component-first architecture compliant.');
    process.exit(0);
  }
}

if (require.main === module) {
  main();
}

module.exports = { checkHeadSlotCarrier, checkInlineUrlSynthesis };
