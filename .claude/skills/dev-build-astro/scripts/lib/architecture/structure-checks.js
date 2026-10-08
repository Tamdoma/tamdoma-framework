const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const {
  splitFrontmatter,
  isInsideDir,
  findJsonImportsInFrontmatter,
  findFirstDisallowedHtmlTag,
  countAllDisallowedTags,
  findSuspiciousTags,
  findLiteralTextContent,
} = require('./scan-helpers.js');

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

// Check 5: Literal text content in pages (WARNING only, never blocks)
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

  // strict is accepted for signature stability but ignored: Check 5 is a
  // review finding at every strictness level
  const hasViolations = violations.length > 0;
  return {
    ok: true,
    isWarning: hasViolations,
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

module.exports = {
  checkProhibitedFiles,
  checkInlineHtmlInPages,
  checkPageImports,
  checkIndexReexports,
  checkLiteralTextInPages,
  checkSuspiciousTagsInPages,
  checkComponentCoverage,
};
