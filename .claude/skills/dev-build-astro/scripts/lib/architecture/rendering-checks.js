const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');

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

module.exports = {
  checkNestedParagraphSetHtml,
  checkRichBlocksRemoved,
};
