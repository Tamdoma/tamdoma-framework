import type { IntegrationCommand } from '../../_internal/types';
import { executeCrawlAndFetch, resolveExportTier } from '../shared';

const resolve: IntegrationCommand = async (ctx) => {
  const url = typeof ctx.args.url === 'string' ? ctx.args.url.trim() : '';
  if (!url) {
    throw new Error('resolve requires --url <target>');
  }

  const result = await executeCrawlAndFetch({
    ctx,
    url,
    skipCrawl: false,
    exportTier: resolveExportTier(ctx),
    config: typeof ctx.args.config === 'string' ? ctx.args.config.trim() : undefined,
    authConfig: typeof ctx.args['auth-config'] === 'string' ? ctx.args['auth-config'].trim() : undefined
  });

  return {
    ok: result.manifest.status === 'complete',
    action: 'resolve',
    site: {
      url,
      slug: result.manifest.site_slug
    },
    crawl: {
      path: result.localRelativePath,
      manifestPath: result.manifestPath,
      remotePath: result.remotePath,
      exportTier: result.exportTier,
      skippedCrawl: false,
      runId: result.runId,
      crawlStart: result.crawlStart,
      crawlEnd: result.crawlEnd,
      ...(result.manifest.failure_reason !== undefined ? { failure_reason: result.manifest.failure_reason } : {})
    }
  };
};

export default resolve;
