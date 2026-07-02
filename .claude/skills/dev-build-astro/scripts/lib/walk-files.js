const fs = require('fs');
const path = require('path');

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

// Process-lifetime memo over walkFiles. Valid because every consumer is a
// one-shot CLI or reads directory trees that do not change within the process.
// Returns a fresh copy so callers can never alias the cached array.
const walkCache = new Map();

function walkFilesCached(dir, ext) {
  const key = `${dir}${ext || ''}`;
  if (!walkCache.has(key)) walkCache.set(key, walkFiles(dir, ext));
  return walkCache.get(key).slice();
}

module.exports = { walkFiles, walkFilesCached };
