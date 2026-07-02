const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { META_KEYS } = require('./constants.js');

/**
 * Scan .astro page files for alias-chain shadow patterns (a || b).
 * When both branches of an || chain reference render-eligible data keys,
 * the second key is silently shadowed if the first is truthy.
 * Returns array of warning/violation messages.
 */
function checkAliasShadowPatterns(projectPath, strict) {
  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) return [];

  const results = [];
  const astroFiles = walkFiles(pagesDir, '.astro');
  const patterns = [
    // Parenthesized TypeScript cast: (data as any).key || (data as any).key
    /\((?:data|s)(?:\s+as\s+any)?\)\.(\w+)\s*\|\|\s*\((?:data|s)(?:\s+as\s+any)?\)\.(\w+)/g,
    // Plain property access: data.key || data.key (same object on both sides)
    /\b(data|s|service|entry|page(?:Data)?)\.([\w]+)\s*\|\|\s*\1\.([\w]+)/g
  ];

  for (const file of astroFiles) {
    const content = fs.readFileSync(file, 'utf-8');

    // Pattern 1: parenthesized cast — capture groups [1]=keyA, [2]=keyB
    let match;
    while ((match = patterns[0].exec(content)) !== null) {
      const [, keyA, keyB] = match;
      if (!META_KEYS.has(keyA) && !META_KEYS.has(keyB)) {
        const relPath = path.relative(projectPath, file);
        const before = content.slice(0, match.index);
        const line = before.split(/\r?\n/).length;
        results.push(`${relPath}:${line}: Alias-chain shadow pattern "${keyA} || ${keyB}" — both keys are render-eligible but only first renders when truthy`);
      }
    }
    patterns[0].lastIndex = 0;

    // Pattern 2: plain property access — capture groups [1]=object, [2]=keyA, [3]=keyB
    while ((match = patterns[1].exec(content)) !== null) {
      const [, , keyA, keyB] = match;
      if (!META_KEYS.has(keyA) && !META_KEYS.has(keyB)) {
        const relPath = path.relative(projectPath, file);
        const before = content.slice(0, match.index);
        const line = before.split(/\r?\n/).length;
        results.push(`${relPath}:${line}: Alias-chain shadow pattern "${keyA} || ${keyB}" — both keys are render-eligible but only first renders when truthy`);
      }
    }
    patterns[1].lastIndex = 0;
  }
  return results;
}

module.exports = { checkAliasShadowPatterns };
