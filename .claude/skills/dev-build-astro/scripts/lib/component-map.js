const fs = require('fs');
const path = require('path');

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

module.exports = { componentMapCandidateDirs, loadComponentMap };
