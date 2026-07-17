const fs = require('fs');
const path = require('path');
const babelParser = require('@babel/parser');
const traverseModule = require('@babel/traverse');

const traverse = traverseModule.default || traverseModule;

const EXPECTED_FINALIZER_CONTRACT_VERSION = '1.0.0';
const templatePath = path.join(__dirname, '..', '..', '..', 'kit', 'pattern-sitemap-finalizer.cjs');

function finding(file, detail) {
  return { file, line: 1, detail };
}

function isDirBinding(parameter) {
  return parameter?.type === 'ObjectPattern'
    && parameter.properties.some((property) => property.type === 'ObjectProperty'
      && property.key.type === 'Identifier'
      && property.key.name === 'dir'
      && property.value.type === 'Identifier'
      && property.value.name === 'dir');
}

function isFinalizerCall(node) {
  if (node.callee.type !== 'Identifier' || node.callee.name !== 'finalizeSitemapOutput' || node.arguments.length !== 1) return false;
  const argument = node.arguments[0];
  return argument.type === 'CallExpression'
    && argument.callee.type === 'Identifier'
    && argument.callee.name === 'fileURLToPath'
    && argument.arguments.length === 1
    && argument.arguments[0].type === 'Identifier'
    && argument.arguments[0].name === 'dir';
}

function isBuildDoneProperty(node) {
  return node.key.type === 'StringLiteral'
    && node.key.value === 'astro:build:done'
    && (node.value.type === 'ArrowFunctionExpression' || node.value.type === 'FunctionExpression');
}

function propertyName(node) {
  if (node.key.type === 'Identifier') return node.key.name;
  if (node.key.type === 'StringLiteral') return node.key.value;
  return null;
}

function exportedConfigObject(exportPath) {
  const declarationPath = exportPath.get('declaration');
  if (declarationPath.isObjectExpression()) return declarationPath;
  if (!declarationPath.isCallExpression()
    || declarationPath.node.callee.type !== 'Identifier'
    || declarationPath.node.callee.name !== 'defineConfig'
    || declarationPath.node.arguments.length !== 1) return null;
  const argumentPath = declarationPath.get('arguments')[0];
  return argumentPath.isObjectExpression() ? argumentPath : null;
}

function isNamedFinalizerIntegration(integrationPath) {
  return integrationPath.node.properties.some((property) => property.type === 'ObjectProperty'
    && propertyName(property) === 'name'
    && property.value.type === 'StringLiteral'
    && property.value.value === 'sitemap-finalizer');
}

function isConfigHooksProperty(hooksPath, configObjectPath) {
  if (hooksPath.parentPath === configObjectPath) return true;
  const integrationPath = hooksPath.parentPath;
  const integrationsArrayPath = integrationPath.parentPath;
  const integrationsPropertyPath = integrationsArrayPath.parentPath;
  return integrationPath.isObjectExpression()
    && isNamedFinalizerIntegration(integrationPath)
    && integrationsArrayPath.isArrayExpression()
    && integrationsPropertyPath.isObjectProperty()
    && propertyName(integrationsPropertyPath.node) === 'integrations'
    && integrationsPropertyPath.parentPath === configObjectPath;
}

function handlerCallCounts(configObjectPath) {
  const counts = [];
  configObjectPath.traverse({
    ObjectProperty(hooksPath) {
      if (propertyName(hooksPath.node) !== 'hooks'
        || hooksPath.node.value.type !== 'ObjectExpression'
        || !isConfigHooksProperty(hooksPath, configObjectPath)) return;
      for (const propertyPath of hooksPath.get('value').get('properties')) {
        if (!propertyPath.isObjectProperty()
          || !isBuildDoneProperty(propertyPath.node)
          || !isDirBinding(propertyPath.node.value.params[0])) continue;
        let callCount = 0;
        propertyPath.get('value').traverse({
          Function(functionPath) {
            functionPath.skip();
          },
          CallExpression(callPath) {
            if (isFinalizerCall(callPath.node)) callCount += 1;
          },
        });
        counts.push(callCount);
      }
    },
  });
  return counts;
}

function analyzeConfig(config) {
  const ast = babelParser.parse(config, { sourceType: 'module' });
  let importCount = 0;
  let globalCallCount = 0;
  let exportCount = 0;
  let exportedHandlerCallCounts = [];
  traverse(ast, {
    ImportDeclaration(importPath) {
      const node = importPath.node;
      if (node.source.value === './sitemap-finalizer.cjs'
        && node.specifiers.length === 1
        && node.specifiers[0].type === 'ImportDefaultSpecifier'
        && node.specifiers[0].local.name === 'finalizeSitemapOutput') {
        importCount += 1;
      }
    },
    CallExpression(callPath) {
      if (isFinalizerCall(callPath.node)) globalCallCount += 1;
    },
    ExportDefaultDeclaration(exportPath) {
      exportCount += 1;
      const configObjectPath = exportedConfigObject(exportPath);
      exportedHandlerCallCounts = configObjectPath === null ? [] : handlerCallCounts(configObjectPath);
    },
  });
  return {
    hasExactImport: importCount === 1,
    hasExactBuildDoneCall: exportCount === 1
      && exportedHandlerCallCounts.length === 1
      && exportedHandlerCallCounts[0] === 1
      && globalCallCount === 1,
  };
}

function checkSitemapFinalizer(projectPath) {
  const configPath = path.join(projectPath, 'astro.config.mjs');
  const helperPath = path.join(projectPath, 'sitemap-finalizer.cjs');
  const files = [];

  if (!fs.existsSync(helperPath)) {
    files.push(finding('sitemap-finalizer.cjs', 'Missing consumer-local sitemap finalizer'));
  } else {
    const expectedHelper = fs.readFileSync(templatePath);
    const actualHelper = fs.readFileSync(helperPath);
    if (!actualHelper.equals(expectedHelper)) {
      files.push(finding('sitemap-finalizer.cjs', 'Helper is stale or differs from the kit finalizer'));
    }
    const versionMatch = /const FINALIZER_CONTRACT_VERSION = ['"]([^'"]+)['"]/.exec(actualHelper.toString('utf8'));
    if (versionMatch?.[1] !== EXPECTED_FINALIZER_CONTRACT_VERSION) {
      files.push(finding('sitemap-finalizer.cjs', `Expected finalizer contract ${EXPECTED_FINALIZER_CONTRACT_VERSION}`));
    }
  }

  if (!fs.existsSync(configPath)) {
    files.push(finding('astro.config.mjs', 'Missing Astro config for sitemap finalizer hook'));
  } else {
    const config = fs.readFileSync(configPath, 'utf8');
    try {
      const analysis = analyzeConfig(config);
      if (!analysis.hasExactImport) {
        files.push(finding('astro.config.mjs', 'Missing sibling sitemap finalizer default import'));
      }
      if (!analysis.hasExactBuildDoneCall) {
        files.push(finding('astro.config.mjs', 'astro:build:done must call the sitemap finalizer exactly once'));
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      files.push(finding('astro.config.mjs', `Unable to parse Astro config: ${error.message}`));
    }
  }

  return {
    ok: files.length === 0,
    files,
    message: files.length === 0
      ? `Sitemap finalizer config/helper pair matches contract ${EXPECTED_FINALIZER_CONTRACT_VERSION}`
      : 'SITEMAP_FINALIZER_STALE: astro.config.mjs and sitemap-finalizer.cjs must match the framework pair',
  };
}

module.exports = { EXPECTED_FINALIZER_CONTRACT_VERSION, checkSitemapFinalizer };
