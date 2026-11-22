// One home for the typescript resolve order: the framework's own copy wins, the
// project's copy is the fallback for sites carrying this folder without the
// framework's node_modules nearby. Resolution failure throws — a missing parser
// is an environment defect, never a silent skip.
function resolveTypeScriptPath(projectPath) {
  return require.resolve('typescript', { paths: [__dirname, projectPath] });
}

function loadTypeScript(projectPath) {
  return require(resolveTypeScriptPath(projectPath));
}

module.exports = { resolveTypeScriptPath, loadTypeScript };
