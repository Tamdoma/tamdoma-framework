#!/usr/bin/env node
'use strict';

// migrate-to-baseline.js - version-migration transaction engine.
//
// Runs the Astro baseline migration as a mechanical transaction on a temp copy
// of the project: preflight (read-only) -> baseline capture -> migrate steps ->
// candidate build + compare -> report + patch emit. The real project is only
// touched by --apply after a full pass. Otherwise the project stays byte-unchanged.
//
// Usage: node migrate-to-baseline.js <project_path> [--apply] [--report-dir <dir>] [--site-url <canonical>]
//
// Exit 0 on full pass. Non-zero halt with a named code otherwise.
// Node stdlib only. Playwright is imported lazily, only when dist output
// carries analytics markers.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('node:child_process');
const http = require('node:http');

const SKILL_DIR = path.resolve(__dirname, '..');
const KIT_DIR = path.join(SKILL_DIR, 'kit');

const MIN_NODE = [22, 12, 0];
const COPY_IGNORE = new Set(['node_modules', 'dist', '.git', '.astro']);
const LOCKFILES = ['bun.lockb', 'bun.lock', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'];
const CONTENT_CONFIG_CANDIDATES = [
  'src/content.config.ts',
  'src/content/config.ts',
  'src/content.config.js',
  'src/content/config.js',
  'src/content.config.mjs',
  'src/content/config.mjs',
];
const ANALYTICS_MARKERS = /googletagmanager\.com|google-analytics\.com|gtag\(|dataLayer\.push|_gaq\.push|analytics\.js|plausible\.js|data-analytics-/i;
const TRANSPORT_HIT = /googletagmanager\.com|\/g\/collect|\/j\/collect|google-analytics\.com|plausible\.io\/api\/event/i;
const NON_PAGELOAD_ASTRO_EVENTS = /astro:(after-swap|before-swap|before-preparation|after-preparation)/;
const MAX_OBSERVED_ROUTES = 20;

function fail(code, file, detail) {
  const err = new Error(code + (file ? ':' + file : '') + (detail ? ':' + detail : ''));
  err.haltCode = code;
  err.haltFile = file || null;
  err.haltDetail = detail || null;
  throw err;
}

function canonicalSiteUrlArg(v) {
  let url = null;
  try { url = new URL(v); } catch { url = null; }
  if (url === null || url.protocol !== 'https:' || url.username !== '' || url.password !== ''
    || url.pathname !== '/' || url.search !== '' || url.hash !== '') {
    fail('MIGRATION_USAGE', null, '--site-url must be a bare https origin (got ' + v + ')');
  }
  return url.origin;
}

function parseArgs(argv) {
  const args = { projectPath: null, apply: false, reportDir: null, siteUrl: null };
  const rest = argv.slice(2);
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--apply') args.apply = true;
    else if (rest[i] === '--report-dir') {
      i++;
      if (i >= rest.length) fail('MIGRATION_USAGE', null, '--report-dir needs a value');
      args.reportDir = rest[i];
    } else if (rest[i] === '--site-url') {
      i++;
      if (i >= rest.length) fail('MIGRATION_USAGE', null, '--site-url needs a value');
      args.siteUrl = canonicalSiteUrlArg(rest[i]);
    } else if (rest[i].startsWith('--')) {
      fail('MIGRATION_USAGE', null, 'unknown flag ' + rest[i]);
    } else if (args.projectPath === null) {
      args.projectPath = rest[i];
    } else {
      fail('MIGRATION_USAGE', null, 'unexpected argument ' + rest[i]);
    }
  }
  if (args.projectPath === null) fail('MIGRATION_USAGE', null, 'missing <project_path>');
  args.projectPath = path.resolve(args.projectPath);
  if (args.reportDir === null) args.reportDir = path.resolve(process.cwd(), 'migration-report');
  else args.reportDir = path.resolve(args.reportDir);
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function baseVersion(spec) {
  const m = /^[\s^~>=<v]*(\d+)\.(\d+)\.(\d+)/.exec(String(spec || ''));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function cmpVer(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  }
  return 0;
}

function runCmd(cmd, cmdArgs, cwd, extraEnv) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code: code === null ? 1 : code, stdout, stderr }));
    child.on('error', (e) => resolve({ code: 1, stdout, stderr: stderr + String(e) }));
  });
}

function copyTree(src, dst) {
  fs.cpSync(src, dst, {
    recursive: true,
    filter: (p) => {
      if (p === src) return true;
      const rel = path.relative(src, p);
      const top = rel.split(path.sep)[0];
      return !COPY_IGNORE.has(top);
    },
  });
}

function listFiles(root) {
  const out = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      const rel = path.relative(root, full);
      const top = rel.split(path.sep)[0];
      if (COPY_IGNORE.has(top)) continue;
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) out.push(rel.split(path.sep).join('/'));
    }
  }
  walk(root);
  return out.sort();
}

function findAstroFiles(root) {
  return listFiles(root).filter((f) => f.endsWith('.astro'));
}

// Scan from an opening brace/paren index to its balanced close. Returns the
// index of the matching close char, or -1. String-aware (', ", `).
function balancedEnd(text, openIdx, openCh, closeCh) {
  let depth = 0;
  let str = null;
  let esc = false;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (str !== null) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === str) str = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { str = ch; continue; }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// True when text contains a comma outside any bracket or string — i.e. a
// further argument follows the one being extracted.
function hasTopLevelComma(text) {
  let depth = 0;
  let str = null;
  let esc = false;
  for (const ch of text) {
    if (str !== null) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === str) str = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { str = ch; continue; }
    if (ch === '(' || ch === '{' || ch === '[') depth++;
    else if (ch === ')' || ch === '}' || ch === ']') depth--;
    else if (ch === ',' && depth === 0) return true;
  }
  return false;
}

// ---- preflight: shape recognition (read-only) ----

function classifySitemapShape(configText, projectDir) {
  const hasFinalizerBinding = /from\s*['"]\.\/sitemap-finalizer\.cjs['"]/.test(configText)
    || /require\(\s*['"]\.\/sitemap-finalizer\.cjs['"]\s*\)/.test(configText);
  const hasFinalizerCall = /finalizeSitemapOutput\(fileURLToPath\(dir\)\)/.test(configText);
  if (hasFinalizerBinding && hasFinalizerCall) {
    const helperPath = path.join(projectDir, 'sitemap-finalizer.cjs');
    const kitHelper = path.join(KIT_DIR, 'pattern-sitemap-finalizer.cjs');
    if (!fs.existsSync(helperPath)) {
      return { state: 'mismatch', file: 'sitemap-finalizer.cjs', note: 'config invokes finalizer but helper is missing' };
    }
    const same = fs.readFileSync(helperPath).equals(fs.readFileSync(kitHelper));
    if (!same) {
      return { state: 'mismatch', file: 'sitemap-finalizer.cjs', note: 'helper is not byte-equal to kit contract' };
    }
    return { state: 'migrated' };
  }
  if (hasFinalizerBinding !== hasFinalizerCall) {
    return { state: 'mismatch', file: 'astro.config.mjs', note: 'partial finalizer shape (binding/call mismatch)' };
  }
  const legacy = configText.includes('single-sitemap-output')
    && configText.includes('readdirSync')
    && configText.includes('renameSync')
    && configText.includes('rmSync');
  if (legacy) return { state: 'legacy' };
  return { state: 'unrecognized', file: 'astro.config.mjs', note: 'sitemap block is neither finalizer nor single-sitemap-output shape' };
}

// The four kit .cjs helper specifiers a migrated config binds through one
// createRequire(import.meta.url) block. The ESM import form is rewritten;
// anything else (bare require, missing or duplicate binding) is unrecognized.
const HELPER_SPEC_NAMES = ['build-origin', 'sitemap-finalizer', 'page-map-writer', 'site-url'];
const HELPER_IMPORT_RE = new RegExp('import\\s+[A-Za-z_$][\\w$]*\\s+from\\s*[\'"].\\/(' + HELPER_SPEC_NAMES.join('|') + ')\\.cjs[\'"][ \\t]*;?', 'g');
const HELPER_REQUIRE_RE = new RegExp('require\\(\\s*[\'"].\\/(' + HELPER_SPEC_NAMES.join('|') + ')\\.cjs[\'"]\\s*\\)', 'g');

function classifyHelperLoadingShape(configText) {
  const esmImports = [...configText.matchAll(HELPER_IMPORT_RE)].map((m) => ({ name: m[0].match(/import\s+([A-Za-z_$][\w$]*)/)[1], spec: m[1] + '.cjs', index: m.index }));
  const requireCalls = [...configText.matchAll(HELPER_REQUIRE_RE)];
  const bindingCount = (configText.match(/const\s+require\s*=\s*createRequire\(import\.meta\.url\)/g) || []).length;
  const boundRequires = bindingCount >= 1 ? requireCalls : [];
  const bareRequires = bindingCount >= 1 ? [] : requireCalls;
  if (esmImports.length === 0 && requireCalls.length === 0) return { state: 'absent' };
  if (bareRequires.length > 0 || bindingCount > 1) {
    return { state: 'unrecognized', file: 'astro.config.mjs', note: 'helper loading is neither one createRequire block nor ESM imports' };
  }
  if (esmImports.length > 0) return { state: 'esm', imports: esmImports };
  if (boundRequires.length > 0 && bindingCount === 1
    && /import\s*\{[^}]*\bcreateRequire\b[^}]*\}\s*from\s*['"]node:module['"]/.test(configText)) {
    return { state: 'migrated' };
  }
  return { state: 'unrecognized', file: 'astro.config.mjs', note: 'helper loading is neither one createRequire block nor ESM imports' };
}

function classifySiteShape(configText, projectDir) {
  if (/resolveSiteUrl\(/.test(configText)) {
    const helperPath = path.join(projectDir, 'site-url.cjs');
    const kitHelper = path.join(KIT_DIR, 'pattern-site-url.cjs');
    if (!fs.existsSync(helperPath)) {
      return { state: 'mismatch', file: 'site-url.cjs', note: 'config calls resolveSiteUrl but helper is missing' };
    }
    const same = fs.readFileSync(helperPath).equals(fs.readFileSync(kitHelper));
    if (!same) {
      return { state: 'mismatch', file: 'site-url.cjs', note: 'helper is not byte-equal to kit contract' };
    }
    return { state: 'migrated' };
  }
  if (configText.includes('https://[your-domain].com')) return { state: 'legacy' };
  return { state: 'unrecognized', file: 'astro.config.mjs', note: 'site: is neither resolveSiteUrl nor the placeholder literal' };
}

// .env.production is only canonical when it holds exactly SITE=<origin>\n.
function classifyEnvProduction(projectDir, siteUrl) {
  const filePath = path.join(projectDir, '.env.production');
  if (!fs.existsSync(filePath)) return { state: 'absent' };
  const body = fs.readFileSync(filePath, 'utf8');
  if (body === 'SITE=' + siteUrl + '\n') return { state: 'migrated' };
  return { state: 'unrecognized', file: '.env.production', note: '.env.production holds content other than SITE=' + siteUrl };
}

function classifyCspShape(configText) {
  const expIdx = configText.search(/\bexperimental\s*:/);
  const stable = /\bsecurity\s*:\s*\{[^}]*\bcsp\b/.test(configText);
  if (expIdx < 0) return { state: stable ? 'migrated' : 'absent' };
  const braceIdx = configText.indexOf('{', expIdx);
  const endIdx = balancedEnd(configText, braceIdx, '{', '}');
  if (braceIdx < 0 || endIdx < 0) {
    return { state: 'unrecognized', file: 'astro.config.mjs', note: 'experimental block does not parse' };
  }
  const inner = configText.slice(braceIdx + 1, endIdx);
  const cspIdx = inner.search(/\bcsp\s*:/);
  if (cspIdx < 0) return { state: 'other-experimental', note: 'experimental block without csp; left untouched' };
  if (stable) {
    return { state: 'unrecognized', file: 'astro.config.mjs', note: 'both experimental.csp and security.csp present' };
  }
  // Legacy only when csp is the sole experimental key.
  const before = inner.slice(0, cspIdx).replace(/[\s,]/g, '');
  const colonIdx = inner.indexOf(':', cspIdx);
  let v = colonIdx + 1;
  while (v < inner.length && /\s/.test(inner[v])) v++;
  let valueEnd = v;
  if (inner[v] === '{') {
    const abs = braceIdx + 1 + v;
    const closeAbs = balancedEnd(configText, abs, '{', '}');
    if (closeAbs < 0) {
      return { state: 'unrecognized', file: 'astro.config.mjs', note: 'experimental.csp value does not parse' };
    }
    valueEnd = closeAbs - (braceIdx + 1) + 1;
  } else {
    const m = /^[A-Za-z0-9_$.]+/.exec(inner.slice(v));
    if (!m) {
      return { state: 'unrecognized', file: 'astro.config.mjs', note: 'experimental.csp value shape unknown' };
    }
    valueEnd = v + m[0].length;
  }
  const after = inner.slice(valueEnd).replace(/[\s,]/g, '');
  if (before !== '' || after !== '') {
    return { state: 'unrecognized', file: 'astro.config.mjs', note: 'experimental block carries keys beside csp' };
  }
  return { state: 'legacy' };
}

function classifyLayoutShape(content) {
  const markers = {
    routerImport: /from\s*['"]astro:transitions['"]/.test(content) && /\b(ViewTransitions|ClientRouter)\b/.test(content),
    routerEmit: /<\s*(ViewTransitions|ClientRouter)\b/.test(content),
    directives: /\btransition:(persist|animate|name)\b/.test(content),
    pageLoad: /astro:page-load/.test(content),
    documentEvents: /document\.addEventListener\(\s*['"](pageshow|pagehide)['"]/.test(content),
  };
  if (NON_PAGELOAD_ASTRO_EVENTS.test(content)) {
    return { state: 'unrecognized', note: 'non-page-load astro:* lifecycle event' };
  }
  const legacy = markers.routerImport || markers.routerEmit || markers.directives || markers.pageLoad || markers.documentEvents;
  if (!legacy) return { state: 'migrated', markers };
  // Verify the transform fully removes every marker; else unrecognized.
  const after = transformLayout(content).text;
  const clean = !/\b(ViewTransitions|ClientRouter)\b/.test(after.replace(/import\s*\{[^}]*\}\s*from\s*['"]astro:transitions['"]/, ''))
    && !/<\s*(ViewTransitions|ClientRouter)\b/.test(after)
    && !/\btransition:(persist|animate|name)\b/.test(after)
    && !/astro:page-load/.test(after)
    && !/document\.addEventListener\(\s*['"](pageshow|pagehide)['"]/.test(after);
  if (!clean) return { state: 'unrecognized', note: 'router markers in a shape the transform cannot remove', markers };
  return { state: 'legacy', markers };
}

function classifyContentConfig(content) {
  const imports = [];
  const re = /import\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    imports.push({ names: m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean), from: m[3] });
  }
  for (const imp of imports) {
    if (imp.names.includes('defineCollection') && imp.from !== 'astro:content') {
      return { state: 'unrecognized', note: 'defineCollection from ' + imp.from };
    }
    if (imp.names.includes('z') && imp.from !== 'astro:content' && imp.from !== 'astro/zod' && imp.from !== 'zod') {
      return { state: 'unrecognized', note: 'z from ' + imp.from };
    }
  }
  const legacyZ = imports.some((imp) => imp.from === 'astro:content' && imp.names.includes('z'));
  return { state: legacyZ ? 'legacy' : 'migrated' };
}

// Resolved version of `name` from whichever lockfile the project carries, or
// null. bun.lock is JSONC — rather than parse the whole file (integrity
// hashes contain `//`, which naive comment-stripping corrupts), match the
// packages entry directly: "name": ["specifier@version", ...].
function resolvePackageVersion(name, projectDir) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lockPath = path.join(projectDir, 'package-lock.json');
  if (fs.existsSync(lockPath)) {
    try {
      const lock = readJson(lockPath);
      const entry = lock.packages && lock.packages['node_modules/' + name];
      if (entry && entry.version) return entry.version;
    } catch { /* fall through to other lockfiles */ }
  }
  const pnpmPath = path.join(projectDir, 'pnpm-lock.yaml');
  if (fs.existsSync(pnpmPath)) {
    const m = new RegExp('^\\s*' + esc + '@[^:]*:\\s*\\n\\s*version:\\s*([^\\s(]+)', 'm')
      .exec(fs.readFileSync(pnpmPath, 'utf8'));
    if (m) return m[1];
  }
  const bunPath = path.join(projectDir, 'bun.lock');
  if (fs.existsSync(bunPath)) {
    const m = new RegExp('"' + esc + '":\\s*\\[\\s*"[^"\\s]+@(\\d+\\.\\d+\\.\\d+[^"\\s]*)')
      .exec(fs.readFileSync(bunPath, 'utf8'));
    if (m) return m[1];
  }
  return null;
}

function resolveAstroVersion(pkg, projectDir) {
  const spec = (pkg.dependencies && pkg.dependencies.astro) || (pkg.devDependencies && pkg.devDependencies.astro) || null;
  return { spec, resolved: resolvePackageVersion('astro', projectDir) };
}

function preflight(origin, baseline, siteUrl) {
  const shapes = {};
  const nodeParts = process.versions.node.split('.').map(Number);
  if (cmpVer(nodeParts, MIN_NODE) < 0) {
    fail('PREFLIGHT_NODE_TOO_OLD', null, 'node ' + process.versions.node + ' < 22.12.0');
  }
  const pkgPath = path.join(origin, 'package.json');
  if (!fs.existsSync(pkgPath)) fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'package.json', 'missing package.json');
  let pkg;
  try { pkg = readJson(pkgPath); } catch (e) {
    fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'package.json', 'package.json does not parse');
  }
  const hasAstro = (pkg.dependencies && pkg.dependencies.astro) || (pkg.devDependencies && pkg.devDependencies.astro);
  if (!hasAstro) fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'package.json', 'no astro dependency');
  const buildScript = pkg.scripts && pkg.scripts.build;
  if (typeof buildScript !== 'string' || buildScript.trim() === '') {
    fail('PREFLIGHT_NO_BUILD_SCRIPT', 'package.json', 'no usable scripts.build; baseline capture impossible');
  }
  shapes.scripts = {
    state: pkg.scripts.dev && pkg.scripts.preview && pkg.scripts.check ? 'migrated' : 'legacy',
    missing: ['dev', 'preview', 'check'].filter((k) => !(pkg.scripts && pkg.scripts[k])),
  };
  const astro = resolveAstroVersion(pkg, origin);

  const configRel = 'astro.config.mjs';
  const configPath = path.join(origin, configRel);
  if (!fs.existsSync(configPath)) fail('PREFLIGHT_MISSING_CONFIG', configRel, 'existing-project migration needs astro.config.mjs');
  const configText = fs.readFileSync(configPath, 'utf8');
  const sitemap = classifySitemapShape(configText, origin);
  if (sitemap.state === 'unrecognized' || sitemap.state === 'mismatch') {
    fail('PREFLIGHT_UNRECOGNIZED_SHAPE', sitemap.file, sitemap.note);
  }
  shapes.sitemap = sitemap;
  const helperLoading = classifyHelperLoadingShape(configText);
  if (helperLoading.state === 'unrecognized') {
    fail('PREFLIGHT_UNRECOGNIZED_SHAPE', helperLoading.file, helperLoading.note);
  }
  shapes.helperLoading = helperLoading;
  const site = classifySiteShape(configText, origin);
  if (site.state === 'unrecognized' || site.state === 'mismatch') {
    fail('PREFLIGHT_UNRECOGNIZED_SHAPE', site.file, site.note);
  }
  shapes.site = site;
  const csp = classifyCspShape(configText);
  if (csp.state === 'unrecognized') fail('PREFLIGHT_UNRECOGNIZED_SHAPE', csp.file, csp.note);
  shapes.csp = csp;

  // .env.production is classified only when --site-url was supplied; without
  // the flag the migrator ignores the file entirely.
  if (siteUrl !== null) {
    const envProduction = classifyEnvProduction(origin, siteUrl);
    if (envProduction.state === 'unrecognized') {
      fail('PREFLIGHT_UNRECOGNIZED_SHAPE', envProduction.file, envProduction.note);
    }
    shapes.envProduction = envProduction;
  }

  const layouts = {};
  for (const rel of findAstroFiles(origin)) {
    const cls = classifyLayoutShape(fs.readFileSync(path.join(origin, rel), 'utf8'));
    if (cls.state === 'unrecognized') fail('PREFLIGHT_UNRECOGNIZED_SHAPE', rel, cls.note);
    if (cls.state === 'legacy') layouts[rel] = cls.markers;
  }
  shapes.layouts = { state: Object.keys(layouts).length === 0 ? 'migrated' : 'legacy', files: layouts };

  let contentRel = null;
  for (const cand of CONTENT_CONFIG_CANDIDATES) {
    if (fs.existsSync(path.join(origin, cand))) { contentRel = cand; break; }
  }
  if (contentRel === null) {
    shapes.contentConfig = { state: 'absent' };
  } else {
    const cls = classifyContentConfig(fs.readFileSync(path.join(origin, contentRel), 'utf8'));
    if (cls.state === 'unrecognized') fail('PREFLIGHT_UNRECOGNIZED_SHAPE', contentRel, cls.note);
    shapes.contentConfig = { state: cls.state, file: contentRel };
  }

  const currentBase = baseVersion(astro.resolved || astro.spec);
  const baselineBase = baseVersion(baseline.astro);
  const atOrAbove = currentBase !== null && cmpVer(currentBase, baselineBase) >= 0;
  return {
    node: process.versions.node,
    astroSpec: astro.spec,
    astroResolved: astro.resolved,
    atOrAboveBaseline: atOrAbove,
    shapes,
  };
}

// ---- migrate transforms (run on the temp copy) ----

function ensureImport(text, statement) {
  if (text.includes(statement)) return text;
  const lines = text.split('\n');
  let lastImport = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\b/.test(lines[i])) lastImport = i;
  }
  lines.splice(lastImport + 1, 0, statement);
  return lines.join('\n');
}

function pruneFsNames(text, names) {
  const re = /import\s*\{([^}]*)\}\s*from\s*(['"])node:fs\2;?/;
  const m = re.exec(text);
  if (!m) return text;
  const kept = m[1].split(',').map((s) => s.trim()).filter(Boolean)
    .filter((n) => !names.includes(n) || new RegExp('\\b' + n + '\\b').test(text.replace(m[0], '')));
  if (kept.length === 0) return text.replace(m[0], '').replace(/\n{3,}/g, '\n\n');
  return text.replace(m[0], 'import { ' + kept.join(', ') + " } from 'node:fs'");
}

function extractKitBlock(marker) {
  const template = fs.readFileSync(path.join(KIT_DIR, 'pattern-astro-config-template.mjs'), 'utf8');
  const idx = template.indexOf(marker);
  if (idx < 0) fail('MIGRATION_KIT_SHAPE', 'kit/pattern-astro-config-template.mjs', 'marker missing: ' + marker);
  if (marker.startsWith('name:')) {
    const openIdx = template.lastIndexOf('{', idx);
    const endIdx = balancedEnd(template, openIdx, '{', '}');
    if (openIdx < 0 || endIdx < 0) fail('MIGRATION_KIT_SHAPE', 'kit/pattern-astro-config-template.mjs', 'block does not parse');
    const lineStart = template.lastIndexOf('\n', openIdx) + 1;
    return { text: template.slice(openIdx, endIdx + 1), indent: template.slice(lineStart, openIdx) };
  }
  const openIdx = template.indexOf('(', idx);
  const endIdx = balancedEnd(template, openIdx, '(', ')');
  if (openIdx < 0 || endIdx < 0) fail('MIGRATION_KIT_SHAPE', 'kit/pattern-astro-config-template.mjs', 'call does not parse');
  return { text: template.slice(idx, endIdx + 1), indent: '' };
}

// Index of the innermost `{` enclosing `idx`, or -1. A forward scan with a
// brace stack: `lastIndexOf('{', idx)` lands on a sibling object's brace when
// `hooks:` precedes `name:` inside the legacy integration literal.
function enclosingBrace(text, idx) {
  const stack = [];
  let str = null;
  let esc = false;
  for (let i = 0; i < idx; i++) {
    const ch = text[i];
    if (str !== null) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === str) str = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { str = ch; continue; }
    if (ch === '{') stack.push(i);
    else if (ch === '}') stack.pop();
  }
  return stack.length === 0 ? -1 : stack[stack.length - 1];
}

function stepSitemapFinalizer(configPath, projectDir) {
  let text = fs.readFileSync(configPath, 'utf8');
  const cls = classifySitemapShape(text, projectDir);
  if (cls.state === 'migrated') return { applied: false, note: 'already migrated' };
  const nameIdx = text.indexOf('single-sitemap-output');
  const openIdx = enclosingBrace(text, nameIdx);
  const endIdx = openIdx < 0 ? -1 : balancedEnd(text, openIdx, '{', '}');
  if (openIdx < 0 || endIdx < 0) fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'astro.config.mjs', 'legacy sitemap block does not parse');
  // The enclosing object must be the integration literal itself — it carries
  // `hooks:`. A deeper object containing the name string is not transformable.
  if (!/\bhooks\s*:/.test(text.slice(openIdx + 1, endIdx))) {
    fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'astro.config.mjs', 'single-sitemap-output name is not inside an integration object');
  }
  let after = endIdx + 1;
  while (after < text.length && /[\s,]/.test(text[after]) && text[after] !== '\n') after++;
  const kit = extractKitBlock("name: 'sitemap-finalizer'");
  const indent = /^\s*/m.exec(text.slice(text.lastIndexOf('\n', openIdx) + 1, openIdx))[0] || '    ';
  const reindented = kit.text.split('\n').map((l, i) => {
    if (i === 0) return l;
    const rel = l.startsWith(kit.indent) ? l.slice(kit.indent.length) : l;
    return rel.trim() === '' ? '' : indent + rel;
  }).join('\n');
  text = text.slice(0, openIdx) + reindented + ',' + text.slice(after);
  text = ensureImport(text, "import finalizeSitemapOutput from './sitemap-finalizer.cjs';");
  text = pruneFsNames(text, ['readdirSync', 'renameSync', 'rmSync']);
  fs.writeFileSync(configPath, text);
  fs.copyFileSync(path.join(KIT_DIR, 'pattern-sitemap-finalizer.cjs'), path.join(projectDir, 'sitemap-finalizer.cjs'));
  return { applied: true, note: 'single-sitemap-output replaced with finalizer hook' };
}

function stepSiteUrl(configPath, projectDir) {
  let text = fs.readFileSync(configPath, 'utf8');
  const cls = classifySiteShape(text, projectDir);
  if (cls.state === 'migrated') return { applied: false, note: 'already migrated' };
  const call = extractKitBlock('resolveSiteUrl(process.env').text;
  const replaced = text.replace(/site\s*:\s*(['"`])https:\/\/\[your-domain\]\.com\1/, 'site: ' + call);
  if (replaced === text) fail('PREFLIGHT_UNRECOGNIZED_SHAPE', 'astro.config.mjs', 'placeholder site: not found');
  text = replaced;
  text = ensureImport(text, "import { loadEnv } from 'vite';");
  text = ensureImport(text, "import resolveSiteUrl from './site-url.cjs';");
  fs.writeFileSync(configPath, text);
  fs.copyFileSync(path.join(KIT_DIR, 'pattern-site-url.cjs'), path.join(projectDir, 'site-url.cjs'));
  return { applied: true, note: 'placeholder site replaced with resolveSiteUrl' };
}

// Rewrites ESM `import name from './<helper>.cjs'` lines — whether present in
// the origin or emitted by the finalizer/site steps above — into one
// createRequire block. Runs after the steps that emit imports so the rewrite
// happens once on the final text.
function stepHelperLoading(configPath) {
  const text = fs.readFileSync(configPath, 'utf8');
  const cls = classifyHelperLoadingShape(text);
  if (cls.state !== 'esm') {
    return { applied: false, note: 'helper loading ' + cls.state };
  }
  const withoutImports = text.replace(HELPER_IMPORT_RE, '');
  const bindingLines = cls.imports.map((binding) => `const ${binding.name} = require('./${binding.spec}');`);
  const existingBinding = /const\s+require\s*=\s*createRequire\(import\.meta\.url\);?/.exec(withoutImports);
  if (existingBinding) {
    const insertAt = existingBinding.index + existingBinding[0].length;
    fs.writeFileSync(configPath, withoutImports.slice(0, insertAt) + '\n' + bindingLines.join('\n') + '\n' + withoutImports.slice(insertAt));
  } else {
    const hasCrImport = /import\s*\{[^}]*\bcreateRequire\b[^}]*\}\s*from\s*['"]node:module['"]/.test(withoutImports);
    const block = hasCrImport ? [] : ["import { createRequire } from 'node:module';", ''];
    block.push('const require = createRequire(import.meta.url);', ...bindingLines);
    const insertAt = cls.imports[0].index;
    fs.writeFileSync(configPath, withoutImports.slice(0, insertAt) + block.join('\n') + '\n' + withoutImports.slice(insertAt));
  }
  return { applied: true, note: 'ESM helper imports rewritten into one createRequire block' };
}

function stepCsp(configPath) {
  let text = fs.readFileSync(configPath, 'utf8');
  const cls = classifyCspShape(text);
  if (cls.state !== 'legacy') return { applied: false, note: cls.state === 'migrated' ? 'already stable' : 'no experimental.csp (' + cls.state + ')' };
  const expIdx = text.search(/\bexperimental\s*:/);
  const braceIdx = text.indexOf('{', expIdx);
  const endIdx = balancedEnd(text, braceIdx, '{', '}');
  const inner = text.slice(braceIdx + 1, endIdx);
  const colonIdx = inner.indexOf(':', inner.search(/\bcsp\s*:/));
  let v = colonIdx + 1;
  while (v < inner.length && /\s/.test(inner[v])) v++;
  let value;
  if (inner[v] === '{') {
    const abs = braceIdx + 1 + v;
    value = text.slice(abs, balancedEnd(text, abs, '{', '}') + 1);
  } else {
    value = /^[^,\n]+/.exec(inner.slice(v))[0].trim();
  }
  // Replace only the `experimental: {...}` span — never the line head, which
  // may carry other keys when experimental does not start the line.
  const lineHead = text.slice(text.lastIndexOf('\n', expIdx) + 1, expIdx);
  const indent = /^\s*$/.test(lineHead) ? lineHead : '';
  const replacement = 'security: {\n' + indent + '  csp: ' + value + ',\n' + indent + '},';
  text = text.slice(0, expIdx) + replacement + text.slice(endIdx + 1).replace(/^,/, '');
  fs.writeFileSync(configPath, text);
  return { applied: true, note: 'experimental.csp moved to security.csp' };
}

function stepScripts(pkgPath) {
  const pkg = readJson(pkgPath);
  pkg.scripts = pkg.scripts || {};
  const merged = [];
  if (!pkg.scripts.dev) { pkg.scripts.dev = 'astro dev'; merged.push('dev'); }
  if (!pkg.scripts.preview) { pkg.scripts.preview = 'astro preview'; merged.push('preview'); }
  if (!pkg.scripts.check) { pkg.scripts.check = 'astro check'; merged.push('check'); }
  if (merged.length > 0) fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  return { applied: merged.length > 0, note: merged.length === 0 ? 'dev/preview/check present' : 'merged: ' + merged.join(', ') };
}

function transformLayout(content) {
  const changes = [];
  let text = content;
  // 1. Strip router names from astro:transitions imports; drop the line when empty.
  text = text.replace(/import\s*\{([^}]*)\}\s*from\s*(['"])astro:transitions\2;?/g, (full, names, q) => {
    const kept = names.split(',').map((s) => s.trim()).filter(Boolean)
      .filter((n) => n !== 'ViewTransitions' && n !== 'ClientRouter');
    changes.push('router import removed');
    if (kept.length === 0) return '';
    return 'import { ' + kept.join(', ') + ' } from ' + q + 'astro:transitions' + q + ';';
  });
  // 2. Remove router component emissions.
  text = text.replace(/\s*<\s*(ViewTransitions|ClientRouter)\b[^>]*\/\s*>/g, () => { changes.push('router emission removed'); return ''; });
  text = text.replace(/\s*<\s*(ViewTransitions|ClientRouter)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/g, () => { changes.push('router emission removed'); return ''; });
  // 3. Remove transition:* directives (one nesting level for animate={fn({...})}).
  text = text.replace(/\s+transition:(persist|animate|name)(="[^"]*"|'[^']*'|=\{[^{}]*(?:\{[^{}]*\}[^{}]*)?\})?/g, () => { changes.push('transition directive removed'); return ''; });
  // 4. Rewrite astro:page-load bridges to the MPA listener contract. The
  // handler argument is extracted by balanced scanning: a lazy regex stops at
  // the first `);` inside a braced handler body and corrupts it. Calls that do
  // not parse, carry a third argument, or lack a terminating `;` are left
  // untouched so the marker survives and preflight reports the shape
  // unrecognized instead of building a corrupted candidate.
  const pageLoadCall = /document\.addEventListener\(\s*(['"])astro:page-load\1\s*,/g;
  let rebuilt = '';
  let cursor = 0;
  let call;
  let mpaInitCount = 0;
  while ((call = pageLoadCall.exec(text)) !== null) {
    const openParen = text.indexOf('(', call.index);
    const closeParen = balancedEnd(text, openParen, '(', ')');
    const handler = closeParen < 0 ? null : text.slice(call.index + call[0].length, closeParen);
    const semi = closeParen < 0 ? null : /^(\s*;)/.exec(text.slice(closeParen + 1));
    if (handler === null || semi === null || hasTopLevelComma(handler)) continue;
    const h = handler.trim();
    const teardownM = /\b(?:function\s+(teardown|cleanup|destroy)\b|(?:const|let)\s+(teardown|cleanup|destroy)\s*=)/.exec(text);
    const teardown = teardownM ? (teardownM[1] || teardownM[2]) : null;
    let replacement;
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(h)) {
      replacement = 'document.addEventListener(\'DOMContentLoaded\', ' + h + ');\n';
      replacement += '  window.addEventListener(\'pageshow\', (event) => {\n    if (event.persisted) {\n      ' + h + '();\n    }\n  });';
    } else {
      mpaInitCount += 1;
      const initName = mpaInitCount === 1 ? '__mpaInit' : '__mpaInit' + mpaInitCount;
      replacement = 'const ' + initName + ' = ' + h + ';\n';
      replacement += '  document.addEventListener(\'DOMContentLoaded\', ' + initName + ');\n';
      replacement += '  window.addEventListener(\'pageshow\', (event) => {\n    if (event.persisted) {\n      ' + initName + '();\n    }\n  });';
    }
    if (teardown) replacement += "\n  window.addEventListener('pagehide', " + teardown + ');';
    changes.push('page-load bridge rewritten');
    rebuilt += text.slice(cursor, call.index) + replacement;
    cursor = closeParen + 1 + semi[0].length;
  }
  text = rebuilt + text.slice(cursor);
  // 5. Re-target document-bound pageshow/pagehide listeners to window; every
  // other document listener stays untouched.
  text = text.replace(/document\.addEventListener\((\s*['"](?:pageshow|pagehide)['"])/g, (full, head) => {
    changes.push('pageshow/pagehide listener re-targeted to window');
    return 'window.addEventListener(' + head;
  });
  return { text, changes };
}

function stepRouter(projectDir, layoutFiles) {
  const perFile = {};
  for (const rel of layoutFiles) {
    const p = path.join(projectDir, rel);
    const { text, changes } = transformLayout(fs.readFileSync(p, 'utf8'));
    fs.writeFileSync(p, text);
    perFile[rel] = changes;
  }
  return { applied: layoutFiles.length > 0, note: layoutFiles.length === 0 ? 'no router markers' : 'router removed in ' + layoutFiles.length + ' file(s)', perFile };
}

function stepZImport(projectDir, contentRel) {
  if (!contentRel) return { applied: false, note: 'no content config' };
  const p = path.join(projectDir, contentRel);
  const content = fs.readFileSync(p, 'utf8');
  const cls = classifyContentConfig(content);
  if (cls.state !== 'legacy') return { applied: false, note: 'z import already split or absent' };
  // Rewrite every astro:content import whose specifier list carries z — not
  // just the first astro:content import in the file, which may not carry it.
  const zSpecs = [];
  const stripped = content.replace(
    /import\s*\{([^}]*)\}\s*from\s*(['"])astro:content\2;?/g,
    (full, names, q) => {
      const parts = names.split(',').map((s) => s.trim()).filter(Boolean);
      const zParts = parts.filter((n) => /^z(\s|$)/.test(n));
      if (zParts.length === 0) return full;
      zSpecs.push(...zParts);
      const rest = parts.filter((n) => !/^z(\s|$)/.test(n));
      return rest.length === 0 ? '' : 'import { ' + rest.join(', ') + ' } from ' + q + 'astro:content' + q + ';';
    },
  );
  if (zSpecs.length === 0) fail('PREFLIGHT_UNRECOGNIZED_SHAPE', contentRel, 'z import shape changed since preflight');
  // Merge into an existing astro/zod import when present, else insert one
  // before the first import statement.
  let replaced;
  const zodImport = /import\s*\{([^}]*)\}\s*from\s*(['"])astro\/zod\2;?/;
  const zodM = zodImport.exec(stripped);
  if (zodM) {
    const merged = zodM[1].split(',').map((s) => s.trim()).filter(Boolean).concat(zSpecs);
    replaced = stripped.replace(zodImport, 'import { ' + merged.join(', ') + ' } from ' + zodM[2] + 'astro/zod' + zodM[2] + ';');
  } else {
    const firstImport = stripped.search(/^\s*import\s/m);
    const line = 'import { ' + zSpecs.join(', ') + ' } from \'astro/zod\';\n';
    replaced = firstImport < 0 ? stripped + line : stripped.slice(0, firstImport) + line + stripped.slice(firstImport);
  }
  fs.writeFileSync(p, replaced);
  return { applied: true, note: 'z import split to astro/zod' };
}

function baselinePackages(baseline) {
  return {
    astro: baseline.astro,
    '@astrojs/svelte': baseline.svelte,
    svelte: baseline.svelteFramework,
    '@astrojs/sitemap': baseline.sitemap,
    sharp: baseline.sharp,
    tailwindcss: baseline.tailwindcss,
    '@tailwindcss/vite': baseline.tailwindcssVite,
    '@astrojs/check': baseline.check,
    typescript: baseline.typescript,
  };
}

function stepDeps(pkgPath, baseline) {
  const pkg = readJson(pkgPath);
  const projectDir = path.dirname(pkgPath);
  const table = baselinePackages(baseline);
  const perPackage = {};
  for (const [name, want] of Object.entries(table)) {
    const where = pkg.dependencies && pkg.dependencies[name] !== undefined ? 'dependencies'
      : pkg.devDependencies && pkg.devDependencies[name] !== undefined ? 'devDependencies' : null;
    if (where === null) continue;
    const have = pkg[where][name];
    const wantBase = baseVersion(want);
    // Compare against the resolved version, not the spec floor: a range spec
    // like ^7.0.0 resolved to 7.5.0 must be kept, never pinned down to 7.3.3.
    const resolved = resolvePackageVersion(name, projectDir);
    const resolvedBase = resolved ? baseVersion(resolved) : null;
    const effective = resolvedBase || baseVersion(have);
    if (effective !== null && cmpVer(effective, wantBase) >= 0) {
      perPackage[name] = { from: have, to: have, action: resolvedBase ? 'kept (resolved ' + resolved + ' at or above baseline)' : 'kept (at or above baseline)' };
      continue;
    }
    pkg[where][name] = want;
    perPackage[name] = { from: have, to: want, action: 'bumped' };
  }
  // The check toolchain is a baseline requirement (Gate 3 runs astro check):
  // add it when absent rather than only bumping existing entries.
  for (const name of ['@astrojs/check', 'typescript']) {
    if (pkg.dependencies && pkg.dependencies[name] !== undefined) continue;
    if (pkg.devDependencies && pkg.devDependencies[name] !== undefined) continue;
    pkg.devDependencies = pkg.devDependencies || {};
    pkg.devDependencies[name] = table[name];
    perPackage[name] = { from: null, to: table[name], action: 'added (baseline toolchain)' };
  }
  pkg.engines = pkg.engines || {};
  const prevEngines = pkg.engines.node || null;
  const prevFloor = baseVersion(prevEngines);
  const baselineFloor = baseVersion(baseline.nodeEngine);
  if (prevFloor === null || cmpVer(prevFloor, baselineFloor) < 0) {
    pkg.engines.node = baseline.nodeEngine;
    perPackage['engines.node'] = { from: prevEngines, to: baseline.nodeEngine, action: 'set' };
  } else {
    perPackage['engines.node'] = { from: prevEngines, to: prevEngines, action: 'kept (floor at or above baseline)' };
  }
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  const bumped = Object.values(perPackage).filter((p) => p.action === 'bumped').length;
  return { applied: bumped > 0 || prevEngines !== baseline.nodeEngine, perPackage };
}

function stepEnvProduction(projectDir, canonicalSiteUrl) {
  if (canonicalSiteUrl === null) return { applied: false, note: 'no site URL supplied' };
  const cls = classifyEnvProduction(projectDir, canonicalSiteUrl);
  if (cls.state === 'unrecognized') fail('PREFLIGHT_UNRECOGNIZED_SHAPE', cls.file, cls.note);
  if (cls.state === 'migrated') return { applied: false, note: 'already holds SITE=' + canonicalSiteUrl };
  fs.writeFileSync(path.join(projectDir, '.env.production'), 'SITE=' + canonicalSiteUrl + '\n');
  return { applied: true, note: 'wrote .env.production with SITE=' + canonicalSiteUrl };
}

// ---- build + capture ----

function installerFor(projectDir) {
  if (fs.existsSync(path.join(projectDir, 'bun.lockb')) || fs.existsSync(path.join(projectDir, 'bun.lock'))) {
    return { cmd: 'bun', args: ['install', '--backend=copyfile'] };
  }
  if (fs.existsSync(path.join(projectDir, 'package-lock.json')) || !fs.existsSync(path.join(projectDir, 'pnpm-lock.yaml'))) {
    return { cmd: 'npm', args: ['install', '--no-audit', '--no-fund'] };
  }
  return { cmd: 'npm', args: ['install', '--no-audit', '--no-fund'] };
}

function lockfileIn(projectDir) {
  for (const name of LOCKFILES) {
    if (fs.existsSync(path.join(projectDir, name))) return name;
  }
  return null;
}

async function installAndBuild(projectDir, label) {
  const inst = installerFor(projectDir);
  const installRes = await runCmd(inst.cmd, inst.args, projectDir, {});
  if (installRes.code !== 0) {
    return { ok: false, phase: 'install', error: label + ' install failed: ' + tail(installRes.stderr || installRes.stdout) };
  }
  const buildRes = await runCmd('npm', ['run', 'build'], projectDir, defaultSiteEnv());
  if (buildRes.code !== 0) {
    return { ok: false, phase: 'build', error: label + ' build failed: ' + tail(buildRes.stderr || buildRes.stdout) };
  }
  return { ok: true, phase: 'build' };
}

function defaultSiteEnv() {
  return process.env.SITE ? {} : { SITE: 'http://localhost' };
}

function tail(s) {
  const lines = String(s || '').trim().split('\n');
  return lines.slice(-15).join('\n').slice(0, 2000);
}

function routeForHtml(distDir, filePath) {
  const rel = path.relative(distDir, filePath).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'/index.html'.length);
  return '/' + rel.slice(0, -'.html'.length);
}

function walkFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (ent.isFile() && full.endsWith(ext)) out.push(full);
  }
  return out;
}

function captureRoutes(distDir) {
  return walkFiles(distDir, '.html').map((f) => routeForHtml(distDir, f)).sort();
}

function captureSitemapUrls(distDir) {
  const urls = new Set();
  for (const f of walkFiles(distDir, '.xml')) {
    const base = path.basename(f);
    if (base !== 'sitemap.xml' && !/^sitemap[-\d].*\.xml$/.test(base) && base !== 'sitemap-index.xml') continue;
    const xml = fs.readFileSync(f, 'utf8');
    for (const m of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) urls.add(m[1].trim());
  }
  return [...urls].sort();
}

function captureForms(distDir) {
  const forms = {};
  for (const f of walkFiles(distDir, '.html')) {
    const html = fs.readFileSync(f, 'utf8');
    const list = [];
    for (const m of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form\s*>/gi)) {
      const attrs = m[1];
      const body = m[2];
      const action = /\saction\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
      const method = /\smethod\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
      const names = new Set();
      for (const n of body.matchAll(/<(input|select|textarea)\b[^>]*?\sname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
        names.add(n[2] || n[3] || n[4]);
      }
      list.push({
        action: action ? (action[1] || action[2] || action[3]) : null,
        method: method ? (method[1] || method[2] || method[3]).toLowerCase() : 'get',
        fields: [...names].sort(),
      });
    }
    list.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    if (list.length > 0) forms[routeForHtml(distDir, f)] = list;
  }
  return forms;
}

function hasAnalyticsMarkers(distDir) {
  for (const f of walkFiles(distDir, '.html')) {
    if (ANALYTICS_MARKERS.test(fs.readFileSync(f, 'utf8'))) return true;
  }
  return false;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function serveStatic(distDir) {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    else if (!path.extname(pathname)) pathname += '.html';
    const file = path.join(distDir, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(distDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' })
      .end(fs.readFileSync(file));
  });
}

async function loadPlaywright() {
  try {
    return await import('@playwright/test');
  } catch {
    fail('MIGRATION_PLAYWRIGHT_UNAVAILABLE', null, "cannot resolve @playwright/test from the framework repo's devDependencies");
  }
  throw new Error('unreachable');
}

async function observeAnalytics(distDir, routes) {
  if (!hasAnalyticsMarkers(distDir)) return { skipped: true, reason: 'no analytics markers in dist output' };
  const { chromium } = await loadPlaywright();
  const { launchTestBrowser } = require('../../_shared/libraries/browser-owner/index.mjs');
  const server = serveStatic(distDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const perNavigation = [];
  const browser = await launchTestBrowser(chromium);
  try {
    const targets = routes.slice(0, MAX_OBSERVED_ROUTES);
    for (const route of targets) {
      const page = await browser.newPage();
      let hits = 0;
      page.on('request', (req) => { if (TRANSPORT_HIT.test(req.url())) hits++; });
      await page.goto(baseUrl + route, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      await page.close();
      perNavigation.push({ route, hits });
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(() => resolve()));
  }
  return { skipped: false, perNavigation, truncated: routes.length > MAX_OBSERVED_ROUTES };
}

async function capture(distDir, routesOverride) {
  const routes = routesOverride || captureRoutes(distDir);
  return {
    routes,
    sitemapUrls: captureSitemapUrls(distDir),
    forms: captureForms(distDir),
    analytics: await observeAnalytics(distDir, routes),
  };
}

function sitemapPaths(urls) {
  return urls.map((u) => {
    try { return new URL(u).pathname; } catch { return u; }
  }).sort();
}

function compareCaptures(baseline, candidate) {
  const diffs = [];
  if (JSON.stringify(baseline.routes) !== JSON.stringify(candidate.routes)) {
    diffs.push({ check: 'routes', baseline: baseline.routes, candidate: candidate.routes });
  }
  // Pathname compare: the site host intentionally changes (placeholder -> resolved).
  if (JSON.stringify(sitemapPaths(baseline.sitemapUrls)) !== JSON.stringify(sitemapPaths(candidate.sitemapUrls))) {
    diffs.push({ check: 'sitemapUrls', baseline: baseline.sitemapUrls, candidate: candidate.sitemapUrls });
  }
  if (JSON.stringify(baseline.forms) !== JSON.stringify(candidate.forms)) {
    diffs.push({ check: 'forms', baseline: baseline.forms, candidate: candidate.forms });
  }
  const a = baseline.analytics;
  const b = candidate.analytics;
  if (a.skipped !== b.skipped) {
    diffs.push({ check: 'analytics', baseline: a, candidate: b, note: 'observation skipped on one side only' });
  } else if (!a.skipped && JSON.stringify(a.perNavigation) !== JSON.stringify(b.perNavigation)) {
    diffs.push({ check: 'analytics', baseline: a.perNavigation, candidate: b.perNavigation });
  }
  return { pass: diffs.length === 0, diffs };
}

// ---- patch generation (single-hunk unified diff per file) ----

function isBinary(buf) {
  return buf.includes(0);
}

function fileHunk(rel, oldText, newText) {
  const a = oldText === null ? [] : oldText.split('\n');
  const b = newText === null ? [] : newText.split('\n');
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  let aEnd = a.length;
  let bEnd = b.length;
  while (aEnd > prefix && bEnd > prefix && a[aEnd - 1] === b[bEnd - 1]) { aEnd--; bEnd--; }
  const header = 'diff --git a/' + rel + ' b/' + rel + '\n'
    + (oldText === null ? 'new file\n--- /dev/null\n+++ b/' + rel + '\n'
      : newText === null ? 'deleted file\n--- a/' + rel + '\n+++ /dev/null\n'
        : '--- a/' + rel + '\n+++ b/' + rel + '\n');
  const hunk = '@@ -' + (prefix + 1) + ',' + (aEnd - prefix) + ' +' + (prefix + 1) + ',' + (bEnd - prefix) + ' @@\n'
    + a.slice(prefix, aEnd).map((l) => '-' + l).join('\n')
    + (aEnd > prefix ? '\n' : '')
    + b.slice(prefix, bEnd).map((l) => '+' + l).join('\n')
    + (bEnd > prefix ? '\n' : '');
  return header + hunk;
}

function buildPatch(origin, copy) {
  const originFiles = new Set(listFiles(origin));
  const copyFiles = new Set(listFiles(copy));
  const all = [...new Set([...originFiles, ...copyFiles])].sort();
  const changed = [];
  let patch = '';
  for (const rel of all) {
    if (LOCKFILES.includes(path.basename(rel))) continue;
    const inO = originFiles.has(rel);
    const inC = copyFiles.has(rel);
    if (inO && inC) {
      const ob = fs.readFileSync(path.join(origin, rel));
      const cb = fs.readFileSync(path.join(copy, rel));
      if (ob.equals(cb)) continue;
      changed.push({ file: rel, change: 'modified' });
      patch += (isBinary(ob) || isBinary(cb))
        ? 'diff --git a/' + rel + ' b/' + rel + '\nBinary files differ\n'
        : fileHunk(rel, ob.toString('utf8'), cb.toString('utf8'));
    } else if (inC) {
      changed.push({ file: rel, change: 'added' });
      const cb = fs.readFileSync(path.join(copy, rel));
      patch += isBinary(cb)
        ? 'diff --git a/' + rel + ' b/' + rel + '\nBinary files differ (added)\n'
        : fileHunk(rel, null, cb.toString('utf8'));
    } else {
      changed.push({ file: rel, change: 'removed' });
      const ob = fs.readFileSync(path.join(origin, rel));
      patch += isBinary(ob)
        ? 'diff --git a/' + rel + ' b/' + rel + '\nBinary files differ (removed)\n'
        : fileHunk(rel, ob.toString('utf8'), null);
    }
  }
  return { changed, patch };
}

// ---- main ----

async function main() {
  const args = parseArgs(process.argv);
  const baselineModule = await import(path.join(KIT_DIR, 'astro-baseline.mjs'));
  const baseline = baselineModule.ASTRO_BASELINE;
  if (!baseline || !baseline.astro) fail('MIGRATION_KIT_SHAPE', 'kit/astro-baseline.mjs', 'ASTRO_BASELINE export missing');

  const report = {
    engine: 'migrate-to-baseline.js',
    mode: args.apply ? 'apply' : 'dry-run',
    projectPath: args.projectPath,
    preflight: null,
    baseline: null,
    steps: null,
    comparison: null,
    result: 'halted',
    routingNote: 'routing changed to multi-page',
    halt: null,
    appliedToProject: false,
  };

  const writeReport = (extra) => {
    fs.mkdirSync(args.reportDir, { recursive: true });
    if (extra && extra.patch !== undefined) fs.writeFileSync(path.join(args.reportDir, 'migration.patch'), extra.patch);
    if (extra && extra.lockfileName && extra.lockfileBody !== undefined) {
      fs.writeFileSync(path.join(args.reportDir, extra.lockfileName), extra.lockfileBody);
    }
    fs.writeFileSync(path.join(args.reportDir, 'migration_report.json'), JSON.stringify(report, null, 2) + '\n');
  };

  const halt = (err, step) => {
    report.result = 'halted';
    report.halt = {
      code: err.haltCode || 'MIGRATION_FAILED',
      file: err.haltFile || null,
      detail: (err.haltDetail || String(err && err.message || err)).slice(0, 2000),
      step: step || null,
    };
    writeReport(null);
    console.error(report.halt.code + (report.halt.file ? ':' + report.halt.file : '') + ': ' + report.halt.detail);
    console.error('report: ' + path.join(args.reportDir, 'migration_report.json'));
    process.exit(1);
  };

  process.on('uncaughtException', (err) => halt(err, 'fatal'));

  // 1. Preflight (read-only on the origin).
  let pf;
  try {
    pf = preflight(args.projectPath, baseline, args.siteUrl);
  } catch (err) { halt(err, 'preflight'); return; }
  report.preflight = pf;
  console.log('preflight: node ' + pf.node + ', astro ' + (pf.astroResolved || pf.astroSpec)
    + (pf.atOrAboveBaseline ? ' (at or above baseline; no downgrade)' : ' (below baseline; bump planned)'));

  // 2. Copy to temp, install, build unchanged, capture baseline.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'astro-baseline-migration-'));
  console.log('copy: ' + tmp);
  try {
    copyTree(args.projectPath, tmp);
  } catch (err) { halt(err, 'copy'); return; }
  const baseRes = await installAndBuild(tmp, 'baseline');
  if (!baseRes.ok) {
    const err = new Error(baseRes.error);
    err.haltCode = 'MIGRATION_ORIGIN_UNBUILDABLE';
    err.haltDetail = baseRes.error;
    halt(err, 'baseline-build');
    return;
  }
  const distDir = path.join(tmp, 'dist');
  let baselineCap;
  try {
    baselineCap = await capture(distDir, null);
  } catch (err) { halt(err, 'baseline-capture'); return; }
  report.baseline = { routes: baselineCap.routes, sitemapUrls: baselineCap.sitemapUrls, forms: baselineCap.forms, analytics: baselineCap.analytics };
  console.log('baseline: ' + baselineCap.routes.length + ' routes, ' + baselineCap.sitemapUrls.length + ' sitemap urls, analytics '
    + (baselineCap.analytics.skipped ? 'skipped' : baselineCap.analytics.perNavigation.length + ' observations'));

  // 3. Migrate on the copy (idempotent steps).
  const steps = {};
  try {
    steps.scripts = stepScripts(path.join(tmp, 'package.json'));
    steps.sitemapFinalizer = stepSitemapFinalizer(path.join(tmp, 'astro.config.mjs'), tmp);
    steps.siteUrl = stepSiteUrl(path.join(tmp, 'astro.config.mjs'), tmp);
    steps.helperLoading = stepHelperLoading(path.join(tmp, 'astro.config.mjs'));
    steps.router = stepRouter(tmp, Object.keys(pf.shapes.layouts.files));
    steps.zImport = stepZImport(tmp, pf.shapes.contentConfig.file || null);
    steps.csp = stepCsp(path.join(tmp, 'astro.config.mjs'));
    steps.dependencies = stepDeps(path.join(tmp, 'package.json'), baseline);
    steps.envProduction = stepEnvProduction(tmp, args.siteUrl);
  } catch (err) { halt(err, 'migrate'); return; }
  report.steps = steps;
  for (const [name, s] of Object.entries(steps)) {
    console.log('step ' + name + ': ' + (s.applied ? 'applied' : 'skipped') + ' - ' + (s.note || Object.keys(s.perPackage || {}).length + ' packages'));
  }

  // 4. Candidate build + compare.
  const candRes = await installAndBuild(tmp, 'candidate');
  if (!candRes.ok) {
    const err = new Error(candRes.error);
    err.haltCode = 'MIGRATION_CANDIDATE_UNBUILDABLE';
    err.haltDetail = candRes.error;
    halt(err, 'candidate-build');
    return;
  }
  let candidateCap;
  try {
    candidateCap = await capture(distDir, null);
  } catch (err) { halt(err, 'candidate-capture'); return; }
  const comparison = compareCaptures(
    { routes: baselineCap.routes, sitemapUrls: baselineCap.sitemapUrls, forms: baselineCap.forms, analytics: baselineCap.analytics },
    { routes: candidateCap.routes, sitemapUrls: candidateCap.sitemapUrls, forms: candidateCap.forms, analytics: candidateCap.analytics },
  );
  comparison.candidate = { routes: candidateCap.routes, sitemapUrls: candidateCap.sitemapUrls, forms: candidateCap.forms, analytics: candidateCap.analytics };
  report.comparison = comparison;
  if (!comparison.pass) {
    const err = new Error('comparison mismatch: ' + comparison.diffs.map((d) => d.check).join(', '));
    err.haltCode = 'MIGRATION_COMPARISON_MISMATCH';
    err.haltDetail = JSON.stringify(comparison.diffs).slice(0, 2000);
    halt(err, 'compare');
    return;
  }
  console.log('compare: routes, sitemap urls, forms, analytics all match');

  // 5. Emit patch + lockfile + report; optionally apply.
  const { changed, patch } = buildPatch(args.projectPath, tmp);
  const lockName = lockfileIn(tmp);
  const lockBody = lockName === null ? undefined : fs.readFileSync(path.join(tmp, lockName));
  report.result = 'applied';
  report.changedFiles = changed;
  report.lockfile = lockName;
  if (args.apply) {
    for (const c of changed) {
      const dest = path.join(args.projectPath, c.file);
      if (c.change === 'removed') fs.rmSync(dest, { force: true });
      else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(path.join(tmp, c.file), dest);
      }
    }
    if (lockName !== null) fs.copyFileSync(path.join(tmp, lockName), path.join(args.projectPath, lockName));
    report.appliedToProject = true;
  }
  writeReport({ patch, lockfileName: lockName, lockfileBody: lockBody });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* keep working tree clean on pass */ }
  console.log('result: applied (' + report.mode + '), ' + changed.length + ' files, routing changed to multi-page');
  console.log('report: ' + path.join(args.reportDir, 'migration_report.json'));
}

if (require.main === module) {
  main().catch((err) => {
    console.error((err && err.haltCode ? err.haltCode + ': ' : '') + String(err && err.message || err));
    process.exit(1);
  });
}

module.exports = {
  stepSiteUrl: stepSiteUrl,
  stepSitemapFinalizer: stepSitemapFinalizer,
  stepZImport: stepZImport,
  stepCsp: stepCsp,
  stepHelperLoading: stepHelperLoading,
  stepDeps: stepDeps,
  stepScripts: stepScripts,
  stepEnvProduction: stepEnvProduction,
  transformLayout: transformLayout,
  classifyLayoutShape: classifyLayoutShape,
  stepRouter: stepRouter,
  classifyContentConfig: classifyContentConfig,
  classifyCspShape: classifyCspShape,
  classifySitemapShape: classifySitemapShape,
  classifySiteShape: classifySiteShape,
  compareCaptures: compareCaptures,
  fileHunk: fileHunk,
};
