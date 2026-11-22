const fs = require('fs');
const path = require('path');

// One home for the typescript resolve order: the framework's own copy wins, the
// project's copy is the fallback for sites carrying this folder without the
// framework's node_modules nearby. Node's algorithm is walked by hand because
// Bun's require.resolve('typescript', { paths }) can answer from its install
// cache ahead of the site copy. Resolution failure throws — a missing parser
// is an environment defect, never a silent skip.
function* nodeModuleDirs(startDir) {
  let dir = path.resolve(startDir);
  while (true) {
    yield path.join(dir, 'node_modules', 'typescript');
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}

function resolveTypeScriptPath(projectPath) {
  for (const startDir of [__dirname, projectPath]) {
    for (const candidate of nodeModuleDirs(startDir)) {
      if (!fs.existsSync(path.join(candidate, 'package.json'))) continue;
      try {
        return require.resolve(candidate);
      } catch (_) {
        // An unloadable copy is skipped like Node's candidate walk.
      }
    }
  }
  throw new Error(`typescript-resolve: no typescript install found from ${__dirname} or ${projectPath}`);
}

function loadTypeScript(projectPath) {
  return require(resolveTypeScriptPath(projectPath));
}

module.exports = { resolveTypeScriptPath, loadTypeScript };
