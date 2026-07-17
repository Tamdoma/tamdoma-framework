const fs = require('fs');
const path = require('path');

const EXPECTED_FINALIZER_CONTRACT_VERSION = '1.0.0';
const templatePath = path.join(__dirname, '..', '..', '..', 'kit', 'pattern-sitemap-finalizer.cjs');

function finding(file, detail) {
  return { file, line: 1, detail };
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
    if (!/^import finalizeSitemapOutput from ['"]\.\/sitemap-finalizer\.cjs['"];?$/m.test(config)) {
      files.push(finding('astro.config.mjs', 'Missing sibling sitemap finalizer default import'));
    }
    const calls = config.match(/finalizeSitemapOutput\(fileURLToPath\(dir\)\)/g) ?? [];
    if (calls.length !== 1 || !/['"]astro:build:done['"]\s*:\s*\(\{\s*dir\s*\}\)\s*=>\s*\{[\s\S]*?finalizeSitemapOutput\(fileURLToPath\(dir\)\)/m.test(config)) {
      files.push(finding('astro.config.mjs', 'astro:build:done must call the sitemap finalizer exactly once'));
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
