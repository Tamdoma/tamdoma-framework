const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { componentMapCandidateDirs } = require('../component-map.js');

/**
 * Check 14: Required runtime scripts (dev, build, preview)
 * Only enforced for Astro-detected projects.
 */
function checkRuntimeScripts(projectPath) {
  const pkgPath = path.join(projectPath, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    return { ok: false, message: 'package.json missing — cannot verify runtime scripts', files: [pkgPath] };
  }
  let pkg;
  try {
    const raw = fs.readFileSync(pkgPath, 'utf-8').replace(/^\uFEFF/, '');
    pkg = JSON.parse(raw);
  } catch (_) {
    return { ok: false, message: 'Invalid package.json — cannot parse', files: [pkgPath] };
  }
  const hasAstro = Boolean(
    (pkg.dependencies && pkg.dependencies.astro) ||
    (pkg.devDependencies && pkg.devDependencies.astro)
  );
  if (!hasAstro) {
    return { ok: true, message: 'Non-Astro target; runtime script check skipped', files: [] };
  }
  const required = ['dev', 'build', 'preview'];
  const missing = required.filter(k => !pkg.scripts || !pkg.scripts[k]);
  if (missing.length > 0) {
    return { ok: false, message: `Missing package.json scripts: ${missing.join(', ')}`, files: [pkgPath] };
  }
  return { ok: true, message: 'Required runtime scripts present (dev, build, preview)', files: [] };
}

/**
 * Check 15: Catalogued plugins installed AND registered when map specifies matching class prefixes (BLOCKING)
 */
function checkTypographyPluginSetup(projectPath, componentLibraryPath, mockupPath) {
  // The catalogue is a framework asset, so resolve it from this script instead of the consumer project.
  const cataloguePath = path.resolve(__dirname, '..', '..', '..', '..', '_shared', 'constants', 'plugin-class-catalogue.json');
  let catalogue;
  try {
    catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf-8'));
  } catch (_) {
    return { ok: false, message: 'plugin-class-catalogue.json missing' };
  }

  const classMatchesPrefix = (className, prefix) => className === prefix || className.startsWith(`${prefix}-`);
  const normalizeClassList = (value) => Array.isArray(value)
    ? value.flatMap(item => String(item).split(/\s+/)).filter(Boolean)
    : String(value).split(/\s+/).filter(Boolean);
  const pluginTriggers = new Map();

  // Discover _component-map.json to see if any component uses catalogued proseClasses.
  const candidatePaths = componentMapCandidateDirs(componentLibraryPath, mockupPath);
  for (const base of candidatePaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (fs.existsSync(mapPath)) {
      try {
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
        const components = mapData.components || {};
        for (const entry of Object.values(components)) {
          if (entry.contentArea && entry.contentArea.proseClasses) {
            const classes = normalizeClassList(entry.contentArea.proseClasses);
            for (const [pluginName, plugin] of Object.entries(catalogue)) {
              const matchingClasses = classes.filter(className =>
                plugin.class_prefixes.some(prefix => classMatchesPrefix(className, prefix))
              );
              if (matchingClasses.length > 0) {
                if (!pluginTriggers.has(pluginName)) pluginTriggers.set(pluginName, new Set());
                for (const className of matchingClasses) pluginTriggers.get(pluginName).add(className);
              }
            }
          }
        }
        break;
      } catch (_) { /* map unreadable */ }
    }
  }

  if (pluginTriggers.size === 0) {
    return { ok: true, message: 'No map-driven catalogue classes found - plugin dependency check skipped' };
  }

  // Check package.json for needed catalogue plugins.
  const pkgPath = path.join(projectPath, 'package.json');
  let allDeps = {};
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch (_) { /* unreadable */ }
  }

  // Check CSS/config files for plugin registration.
  const cssContents = [];
  const cssDir = path.join(projectPath, 'src', 'styles');
  const configCandidates = [
    path.join(projectPath, 'tailwind.config.mjs'),
    path.join(projectPath, 'tailwind.config.js'),
    path.join(projectPath, 'tailwind.config.ts'),
  ];
  if (fs.existsSync(cssDir)) {
    const cssFiles = walkFiles(cssDir, '.css');
    for (const f of cssFiles) {
      cssContents.push(fs.readFileSync(f, 'utf-8'));
    }
  }
  const configContents = [];
  for (const cfgPath of configCandidates) {
    if (fs.existsSync(cfgPath)) {
      configContents.push(fs.readFileSync(cfgPath, 'utf-8'));
    }
  }

  const failures = [];
  for (const pluginName of pluginTriggers.keys()) {
    const plugin = catalogue[pluginName];
    const missingInPackage = !(pluginName in allDeps);
    const inCss = cssContents.some(content => content.includes(plugin.v4_registration));
    const inConfig = configContents.some(content => content.includes(plugin.v3_plugins_entry));
    const missingInConfig = !(inCss || inConfig);
    if (missingInPackage || missingInConfig) {
      failures.push({ pkg: pluginName, missingInPackage, missingInConfig });
    }
  }

  const found = failures.length === 0;
  return {
    ok: found,
    message: found
      ? `Catalogued plugin dependencies installed and registered for map-driven classes: ${Array.from(pluginTriggers.keys()).join(', ')}`
      : 'HALT: MISSING_PLUGIN_DEPENDENCY:' + failures.map(f => f.pkg + (f.missingInPackage && f.missingInConfig ? ' (missing from package.json AND not registered in CSS/config)' : f.missingInPackage ? ' (missing from package.json)' : ' (not registered in CSS/config)')).join('; ')
  };
}

module.exports = { checkRuntimeScripts, checkTypographyPluginSetup };
