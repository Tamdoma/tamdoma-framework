const fs = require('fs');
const path = require('path');
const { analyzeHelperLoading } = require('./helper-loading-check.js');

const templatePath = path.join(__dirname, '..', '..', '..', 'kit', 'pattern-site-url.cjs');

function finding(file, detail) {
  return { file, line: 1, detail };
}

function checkSiteUrl(projectPath) {
  const configPath = path.join(projectPath, 'astro.config.mjs');
  const helperPath = path.join(projectPath, 'site-url.cjs');
  const files = [];

  if (!fs.existsSync(helperPath)) {
    files.push(finding('site-url.cjs', 'Missing consumer-local site URL helper'));
  } else {
    const expectedHelper = fs.readFileSync(templatePath);
    const actualHelper = fs.readFileSync(helperPath);
    if (!actualHelper.equals(expectedHelper)) {
      files.push(finding('site-url.cjs', 'Helper is stale or differs from the kit site URL helper'));
    }
  }

  if (!fs.existsSync(configPath)) {
    files.push(finding('astro.config.mjs', 'Missing Astro config for site URL resolution'));
  } else {
    const config = fs.readFileSync(configPath, 'utf8');
    if (config.includes('[your-domain]')) {
      files.push(finding('astro.config.mjs', 'Placeholder site literal must be replaced by the site-url.cjs helper call'));
    }
    let boundToRequire = false;
    try {
      boundToRequire = analyzeHelperLoading(config).requireBound
        .some((b) => b.source === './site-url.cjs' && b.name === 'resolveSiteUrl');
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      files.push(finding('astro.config.mjs', `Unable to parse Astro config: ${error.message}`));
    }
    if (!boundToRequire) {
      files.push(finding('astro.config.mjs', 'Missing sibling site-url resolver binding through createRequire (ESM import is stale)'));
    }
    if (!/site\s*:\s*resolveSiteUrl\(/.test(config)) {
      files.push(finding('astro.config.mjs', 'site: must call resolveSiteUrl(process.env, loadEnv(...))'));
    }
  }

  return {
    ok: files.length === 0,
    files,
    message: files.length === 0
      ? 'Site URL config/helper pair matches the kit contract'
      : 'SITE_URL_PAIR_STALE: astro.config.mjs and site-url.cjs must match the framework pair',
  };
}

module.exports = { checkSiteUrl };
