import type { IntegrationCommand } from '../../_internal/types';
import {
  getSeoSpiderAppConfig,
  listRemoteConfigProfiles,
  loadLatestManifest,
  siteSlugFromUrl
} from '../shared';

const project: IntegrationCommand = async (ctx) => {
  const url = typeof ctx.args.url === 'string' ? ctx.args.url.trim() : '';
  if (!url) {
    throw new Error('project requires --url <target>');
  }

  const appConfig = getSeoSpiderAppConfig(ctx.appConfig);
  const siteSlug = siteSlugFromUrl(url);
  const lastCrawl = await loadLatestManifest(siteSlug);
  const remoteProfiles = await listRemoteConfigProfiles(ctx);

  return {
    ok: true,
    action: 'project',
    site: {
      url,
      slug: siteSlug
    },
    config: {
      hostEnv: appConfig.sshHostEnv,
      userEnv: appConfig.sshUserEnv,
      sfCliPath: appConfig.sfCliPath,
      sfConfigDir: appConfig.sfConfigDir,
      defaultOutputDir: appConfig.defaultOutputDir,
      defaultExportTier: appConfig.defaultExportTier
    },
    lastCrawl:
      lastCrawl === null
        ? null
        : {
            manifestPath: lastCrawl.manifestPath,
            crawlStart: lastCrawl.manifest.crawl_start,
            crawlEnd: lastCrawl.manifest.crawl_end,
            exportTier: lastCrawl.manifest.export_tier,
            urlCount: lastCrawl.manifest.url_count,
            errorCount: lastCrawl.manifest.error_count
          },
    remoteProfiles
  };
};

export default project;
