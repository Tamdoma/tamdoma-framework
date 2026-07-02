const fs = require('fs');
const path = require('path');
const { COMPONENT_ID_REGEX } = require('./constants.js');

function loadComponentMap(candidatePaths) {
  const normalizedPaths = candidatePaths.filter(Boolean).map((candidate) => {
    try {
      return fs.statSync(candidate).isFile() ? path.dirname(candidate) : candidate;
    } catch (_) {
      return candidate;
    }
  });

  for (const base of normalizedPaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (!fs.existsSync(mapPath)) continue;

    try {
      const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
      const source = mapData && typeof mapData === 'object' && mapData.components && typeof mapData.components === 'object'
        ? mapData.components
        : mapData;
      const componentIds = new Set(
        Object.keys(source || {}).filter((key) => COMPONENT_ID_REGEX.test(key))
      );
      return { mapPath, componentIds, components: source || {}, error: null };
    } catch (error) {
      return { mapPath, componentIds: null, components: null, error };
    }
  }

  return { mapPath: null, componentIds: null, components: null, error: null };
}

module.exports = { loadComponentMap };
