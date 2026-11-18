const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { splitFrontmatter } = require('./scan-helpers.js');

/**
 * Check 19: CSS Cascade Layer Discipline (Tailwind v4)
 * Detects unlayered first-party global selectors in stylesheets that would
 * silently override Tailwind utility classes due to CSS Cascade Layer priority.
 * A stylesheet reached from the Tailwind entry only through `layer(...)` imports
 * is layered and skipped; a sheet also reached by an unlayered import still fails.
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

  // Strip block comments preserving line positions (replace non-newline chars with spaces)
  // Note: CSS has no single-line // comments — do NOT strip //, it corrupts URLs like https://
  const stripComments = (raw) => raw
    .replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, ' '));

  // Import graph: each @import yields an edge importer -> specifier, marked
  // layered when its clause carries `layer(...)` or bare `layer`. Only specifiers
  // resolving to walked .css files are edges; packages and URLs are not.
  const importPattern = /@import\s+(?:url\(\s*["']?([^"')\s;]+)["']?\s*\)|["']([^"']+)["'])([^;]*);/g;
  const edgesByFile = new Map();
  const entries = new Set();
  for (const file of cssFiles) {
    const stripped = stripComments(fs.readFileSync(file, 'utf-8'));
    if (/^\s*@import\s+["']tailwindcss["']/m.test(stripped)) entries.add(file);
    const edges = [];
    let match;
    while ((match = importPattern.exec(stripped))) {
      const spec = match[1] || match[2];
      const clause = match[3];
      if (!/\.css$/.test(spec)) continue;
      const target = path.resolve(path.dirname(file), spec);
      if (!cssFiles.includes(target)) continue;
      edges.push({ to: target, layered: /\blayer\b/.test(clause) });
    }
    edgesByFile.set(file, edges);
  }

  // BFS from each entry: a layered edge makes its target layered; a plain edge
  // inside a layered parent keeps the child layered; a plain edge inside an
  // unlayered parent upgrades the child to unlayered and the upgrade propagates
  // through the child's whole reachable subtree, including across cycles.
  // Files never reached from an entry stay unlayered and are scanned as before.
  const layered = new Set();
  const unlayered = new Set(entries);
  const queue = [...entries];
  while (queue.length) {
    const file = queue.shift();
    const state = unlayered.has(file) ? 'unlayered' : 'layered';
    for (const edge of edgesByFile.get(file) || []) {
      if (edge.layered || state === 'layered') {
        if (!unlayered.has(edge.to) && !layered.has(edge.to)) {
          layered.add(edge.to);
          queue.push(edge.to);
        }
      } else if (!unlayered.has(edge.to)) {
        layered.delete(edge.to);
        unlayered.add(edge.to);
        queue.push(edge.to);
      }
    }
  }

  const violations = [];

  for (const file of cssFiles) {
    if (layered.has(file)) continue;
    const raw = fs.readFileSync(file, 'utf-8');
    const relPath = path.relative(projectPath, file);

    const content = stripComments(raw);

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

// Check 21: Font delivery evidence in built output (BLOCKING)
// The font-delivery.json note is the authority: every declared face of a local
// or Fontsource google entry needs a covering @font-face in dist whose src
// resolves to a file in dist; provider-embed and link-path google entries need
// a built HTML <link href> exactly equal to embed_url; system needs nothing.
// font-delivery.json paths for every offer besides the checked one. Only
// present notes are returned; an offer without fonts writes no note.
function siblingOfferNotes(projectPath, offerSlug) {
  const offersDir = path.join(projectPath, 'src', 'offers');
  let entries;
  try {
    entries = fs.readdirSync(offersDir, { withFileTypes: true });
  } catch (_) {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && entry.name !== offerSlug)
    .map((entry) => 'src/offers/' + entry.name + '/font-delivery.json')
    .filter((rel) => fs.existsSync(path.join(projectPath, rel)))
    .sort();
}

function checkFontDeliveryEvidence(projectPath, distRoot, options) {
  const offerSlug = options && options.offerSlug;
  // A bound run validates against the merged inventories: the project-root note,
  // the current offer's note, and every other present offer note. Fonts are
  // concatenated, so the same family declared in two notes needs both
  // declarations covered. The scoped and root paths stay required; sibling
  // offer notes are optional (an offer without fonts writes no note).
  const noteRelPaths = offerSlug
    ? [
      { rel: 'src/offers/' + offerSlug + '/font-delivery.json', required: true },
      { rel: 'font-delivery.json', required: true },
      ...siblingOfferNotes(projectPath, offerSlug).map((rel) => ({ rel, required: false })),
    ]
    : [{ rel: 'font-delivery.json', required: true }];

  const fonts = [];
  for (const { rel: noteRelPath, required } of noteRelPaths) {
    const notePath = path.join(projectPath, noteRelPath);
    if (!fs.existsSync(notePath)) {
      if (!required) continue;
      return {
        ok: false,
        files: [],
        message: noteRelPath === 'font-delivery.json'
          ? 'Missing note: font-delivery.json not found at project root'
          : 'Missing note: ' + noteRelPath + ' not found for offer "' + offerSlug + '"'
      };
    }

    let note;
    try {
      note = JSON.parse(fs.readFileSync(notePath, 'utf-8'));
    } catch (_) {
      return { ok: false, files: [notePath], message: 'Invalid ' + noteRelPath + ' — cannot parse' };
    }
    if (!note || !Array.isArray(note.fonts)) {
      return { ok: false, files: [notePath], message: 'Invalid ' + noteRelPath + ' — needs fonts[]' };
    }
    fonts.push(...note.fonts);
  }

  const distDir = distRoot;

  // Collect @font-face rules from every dist stylesheet
  const fontFaces = [];
  for (const file of walkFiles(distDir, '.css')) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const match of content.matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
      const body = match[1];
      const familyMatch = /font-family\s*:\s*([^;]+)/i.exec(body);
      if (!familyMatch) continue;
      const family = familyMatch[1].trim().replace(/^['"]+|['"]+$/g, '');
      const weightMatch = /font-weight\s*:\s*([^;]+)/i.exec(body);
      const weightParts = weightMatch ? weightMatch[1].trim().split(/\s+/) : [];
      const weightMin = weightParts.length > 0 ? parseInt(weightParts[0], 10) : 400;
      const weightMax = weightParts.length > 1 ? parseInt(weightParts[1], 10) : weightMin;
      const styleMatch = /font-style\s*:\s*([^;]+)/i.exec(body);
      const style = styleMatch ? styleMatch[1].trim().toLowerCase() : 'normal';
      const srcUrls = [...body.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)].map(m => m[1]);
      fontFaces.push({ family, weightMin, weightMax, style, srcUrls, file });
    }
  }

  // Collect <link href> values from every dist HTML file
  const linkHrefs = new Map();
  for (const file of walkFiles(distDir, '.html')) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const match of content.matchAll(/<link\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
      if (!linkHrefs.has(match[1])) linkHrefs.set(match[1], file);
    }
  }

  const srcFileExists = (url, cssFile) => {
    if (/^(?:https?:|data:|blob:)/i.test(url)) return false;
    const resolved = url.startsWith('/')
      ? path.join(distDir, url.slice(1))
      : path.resolve(path.dirname(cssFile), url);
    return resolved.startsWith(distDir + path.sep) && fs.existsSync(resolved);
  };

  const violations = [];
  const evidence = [];

  for (const font of fonts) {
    if (font.source === 'system') continue;

    const familyFaces = fontFaces.filter(
      f => f.family.toLowerCase() === String(font.family).toLowerCase()
    );

    // A google entry with embed_url and no matching @font-face in dist is the
    // link path; provider-embed is always the link path. Everything else is
    // judged by the @font-face rule.
    if (font.source === 'provider-embed' || (font.source === 'google' && font.embed_url && familyFaces.length === 0)) {
      if (linkHrefs.has(font.embed_url)) {
        evidence.push({ file: path.relative(projectPath, linkHrefs.get(font.embed_url)), kind: '<link> stylesheet' });
      } else {
        violations.push({ detail: 'No built HTML <link href> equals embed_url "' + font.embed_url + '" for "' + font.family + '" — wrong kit or missing embed' });
      }
      continue;
    }

    for (const face of font.faces || []) {
      const covering = familyFaces.filter(
        f => f.style === face.style && f.weightMin <= face.weight_min && f.weightMax >= face.weight_max
      );
      if (covering.length === 0) {
        violations.push({ detail: 'No @font-face in dist covers "' + font.family + '" weight ' + face.weight_min + ' ' + face.weight_max + ' style ' + face.style });
        continue;
      }
      const withFile = covering.find(f => f.srcUrls.some(url => srcFileExists(url, f.file)));
      if (!withFile) {
        violations.push({ detail: '@font-face for "' + font.family + '" weight ' + face.weight_min + ' ' + face.weight_max + ' style ' + face.style + ' has no src file present in dist' });
      } else {
        evidence.push({ file: path.relative(projectPath, withFile.file), kind: '@font-face' });
      }
    }
  }

  const declaredFamilies = new Set(fonts.map(f => String(f.family).toLowerCase()));
  const seenUndeclared = new Set();
  for (const f of fontFaces) {
    const key = f.family.toLowerCase();
    if (!declaredFamilies.has(key) && !seenUndeclared.has(key)) {
      seenUndeclared.add(key);
      violations.push({ detail: 'dist @font-face family "' + f.family + '" is undeclared in font-delivery.json' });
    }
  }

  return {
    ok: violations.length === 0,
    files: violations.length > 0 ? violations : evidence,
    message: violations.length > 0
      ? 'Font delivery evidence failed: ' + violations.map(v => v.detail).join('; ')
      : 'Font delivery evidence found in built output'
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

module.exports = {
  checkCascadeLayerDiscipline,
  checkExternalFontImports,
  checkFontDeliveryEvidence,
  checkGlobalCssImportMethod,
};
