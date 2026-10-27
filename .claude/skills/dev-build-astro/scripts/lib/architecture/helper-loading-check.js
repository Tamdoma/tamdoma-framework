const fs = require('fs');
const path = require('path');
const babelParser = require('@babel/parser');
const traverseModule = require('@babel/traverse');

const traverse = traverseModule.default || traverseModule;

// The kit .cjs helpers a config may bind. Binding them through anything but
// one createRequire(import.meta.url) block is HELPER_LOADING_STALE: Astro's
// vite-load fallback inlines ESM-imported .cjs as ESM, where the helpers' own
// require calls crash and mask the real error.
const HELPER_SPECS = ['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs'];
const HELPER_SOURCES = HELPER_SPECS.map((s) => './' + s);

function finding(file, detail) {
  return { file, line: 1, detail };
}

function isCreateRequireCall(node) {
  return node.type === 'CallExpression'
    && node.callee.type === 'Identifier'
    && node.callee.name === 'createRequire'
    && node.arguments.length === 1
    && node.arguments[0].type === 'MemberExpression'
    && node.arguments[0].object.type === 'MetaProperty'
    && node.arguments[0].object.meta.name === 'import'
    && node.arguments[0].object.property.name === 'meta'
    && node.arguments[0].property.type === 'Identifier'
    && node.arguments[0].property.name === 'url';
}

function isRequireCall(node) {
  return node.type === 'CallExpression'
    && node.callee.type === 'Identifier'
    && node.arguments.length === 1
    && node.arguments[0].type === 'StringLiteral';
}

// Parses the config once and maps every kit helper binding to its form:
// ESM import, require() through the bound createRequire, or an unbound
// require() call. Throws SyntaxError on unparseable text; callers keep their
// existing unable-to-parse finding path.
function analyzeHelperLoading(config) {
  const ast = babelParser.parse(config, { sourceType: 'module' });
  const result = {
    createRequire: { imported: false, bound: 0, boundNames: [] },
    esm: [],          // [{ name, source }]
    requireBound: [], // [{ name, source }]
    bareRequire: [],  // [{ name, source }] — callee name is not a createRequire binding
    findings: [],
  };
  traverse(ast, {
    ImportDeclaration(importPath) {
      const node = importPath.node;
      if (node.source.value === 'node:module'
        && node.specifiers.some((s) => s.type === 'ImportSpecifier'
          && s.imported.type === 'Identifier' && s.imported.name === 'createRequire')) {
        result.createRequire.imported = true;
      }
      if (HELPER_SOURCES.includes(node.source.value)) {
        for (const s of node.specifiers) {
          result.esm.push({ name: s.local.name, source: node.source.value });
        }
      }
    },
    VariableDeclarator(declPath) {
      const node = declPath.node;
      if (node.id.type !== 'Identifier' || node.init === null) return;
      if (isCreateRequireCall(node.init)) {
        result.createRequire.bound += 1;
        result.createRequire.boundNames.push(node.id.name);
        return;
      }
      if (isRequireCall(node.init) && HELPER_SOURCES.includes(node.init.arguments[0].value)) {
        if (node.init.callee.type === 'Identifier' && result.createRequire.boundNames.includes(node.init.callee.name)) {
          result.requireBound.push({ name: node.id.name, source: node.init.arguments[0].value });
        } else {
          result.bareRequire.push({ name: node.id.name, source: node.init.arguments[0].value });
        }
      }
    },
    CallExpression(callPath) {
      const node = callPath.node;
      // Bare require of a helper outside a variable declaration is still bare.
      if (isRequireCall(node) && HELPER_SOURCES.includes(node.arguments[0].value)
        && callPath.parentPath.node.type !== 'VariableDeclarator') {
        if (result.createRequire.boundNames.includes(node.callee.name)) return;
        result.bareRequire.push({ name: null, source: node.arguments[0].value });
      }
    },
  });
  for (const e of result.esm) {
    result.findings.push(finding('astro.config.mjs', `Kit helper bound by ESM import: import ${e.name} from '${e.source}'`));
  }
  for (const r of result.bareRequire) {
    result.findings.push(finding('astro.config.mjs', `Kit helper required without the createRequire binding: require('${r.source}')`));
  }
  if (result.createRequire.bound > 1) {
    result.findings.push(finding('astro.config.mjs', 'createRequire(import.meta.url) is bound more than once'));
  }
  if (result.createRequire.imported && result.createRequire.bound === 0 && result.requireBound.length === 0 && result.bareRequire.length > 0) {
    result.findings.push(finding('astro.config.mjs', 'createRequire is imported but never bound to const require'));
  }
  if (!result.createRequire.imported && result.createRequire.bound > 0) {
    result.findings.push(finding('astro.config.mjs', "createRequire(import.meta.url) is bound without importing createRequire from 'node:module'"));
  }
  return result;
}

function checkHelperLoading(projectPath) {
  const configPath = path.join(projectPath, 'astro.config.mjs');
  const files = [];

  if (!fs.existsSync(configPath)) {
    files.push(finding('astro.config.mjs', 'Missing Astro config for helper loading'));
  } else {
    const config = fs.readFileSync(configPath, 'utf8');
    try {
      const analysis = analyzeHelperLoading(config);
      files.push(...analysis.findings);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      files.push(finding('astro.config.mjs', `Unable to parse Astro config: ${error.message}`));
    }
  }

  return {
    ok: files.length === 0,
    files,
    message: files.length === 0
      ? 'Kit .cjs helpers are bound through one createRequire(import.meta.url) block'
      : 'HELPER_LOADING_STALE: astro.config.mjs must bind kit .cjs helpers through one createRequire(import.meta.url) block',
  };
}

module.exports = { HELPER_SPECS, analyzeHelperLoading, checkHelperLoading };
