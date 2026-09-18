function resolveSiteUrl(processEnv, fileEnv) {
  const site = processEnv.SITE || processEnv.CF_PAGES_URL || fileEnv.SITE;
  if (!site) {
    throw new Error('astro-config: SITE_URL_MISSING: no site URL resolved from process.env.SITE, process.env.CF_PAGES_URL, or loaded env files');
  }
  return site;
}

resolveSiteUrl.resolveSiteUrl = resolveSiteUrl;

module.exports = resolveSiteUrl;
