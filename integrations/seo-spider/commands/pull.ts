import type { IntegrationCommand } from '../../_internal/types';
import { executeCrawlAndFetch, resolveExportTier } from '../shared';

const pull: IntegrationCommand = async (ctx) => {
  const url = typeof ctx.args.url === 'string' ? ctx.args.url.trim() : '';
  if (!url) {
    throw new Error('pull requires --url <target>');
  }

  const result = await executeCrawlAndFetch({
    ctx,
    url,
    skipCrawl: ctx.args['skip-crawl'] === true || ctx.args['skip-crawl'] === 'true',
    exportTier: resolveExportTier(ctx),
    config: typeof ctx.args.config === 'string' ? ctx.args.config.trim() : undefined,
    authConfig: typeof ctx.args['auth-config'] === 'string' ? ctx.args['auth-config'].trim() : undefined
  });

  return {
    ok: true,
    action: 'pull',
    site: {
      url,
      slug: result.manifest.site_slug
    },
    crawl: {
      path: result.localRelativePath,
      manifestPath: result.manifestPath,
      remotePath: result.remotePath,
      exportTier: result.exportTier,
      skippedCrawl: result.skippedCrawl,
      crawlStart: result.crawlStart,
      crawlEnd: result.crawlEnd
    }
  };
};

export default pull;
