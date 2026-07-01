import type { IntegrationCommand } from '../../_internal/types';
import {
  getSeoSpiderSettings,
  listRemoteConfigProfiles,
  loadLatestManifest,
  siteSlugFromUrl
} from '../shared';

const project: IntegrationCommand = async (ctx) => {
  const url = typeof ctx.args.url === 'string' ? ctx.args.url.trim() : '';
  if (!url) {
    throw new Error('project requires --url <target>');
  }

  const settings = getSeoSpiderSettings(ctx.settings);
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
      hostEnv: settings.sshHostEnv,
      userEnv: settings.sshUserEnv,
      sfCliPath: settings.sfCliPath,
      sfConfigDir: settings.sfConfigDir,
      defaultOutputDir: settings.defaultOutputDir,
      defaultExportTier: settings.defaultExportTier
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
