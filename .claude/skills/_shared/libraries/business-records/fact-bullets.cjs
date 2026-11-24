// @ts-check
const { existsSync, readFileSync } = require('node:fs');

/**
 * Read label-value bullets in the Facts section, removing source notes.
 * @param {string} infoFile
 * @returns {Map<string, string>}
 */
function factBullets(infoFile) {
  /** @type {Map<string, string>} */
  const facts = new Map();
  if (!existsSync(infoFile)) return facts;
  let inFacts = false;
  for (const line of readFileSync(infoFile, 'utf8').split('\n')) {
    if (/^##\s+Facts/.test(line)) {
      inFacts = true;
      continue;
    }
    if (inFacts && /^##\s/.test(line)) break;
    if (!inFacts) continue;
    const match = /^-\s+([^:]+):\s*(.+)$/.exec(line.trim());
    if (match === null) continue;
    const value = match[2].replace(/\s*\(source:[^)]*\)\s*$/, '').trim();
    facts.set(match[1].trim(), value);
  }
  return facts;
}

module.exports = { factBullets };
