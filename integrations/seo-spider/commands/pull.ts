import type { IntegrationCommand } from '../../_internal/types';
import { executeCrawlAndFetch, resolveExportTier } from '../shared';

const pull: IntegrationCommand = async (ctx) => {
  const url = typeof ctx.args.url === 'string' ? ctx.args.url.trim() : '';
  if (!url) {
    throw new Error('pull requires --url <target>');
  }

  const skipCrawlArg = ctx.args['skip-crawl'];
  if (skipCrawlArg !== undefined && (typeof skipCrawlArg !== 'string' || skipCrawlArg.trim() === '')) {
    throw new Error('--skip-crawl requires a run id: --skip-crawl <run-id>');
  }

  const result = await executeCrawlAndFetch({
    ctx,
    url,
    skipCrawl: typeof skipCrawlArg === 'string' ? skipCrawlArg : false,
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
      runId: result.runId,
      crawlStart: result.crawlStart,
      crawlEnd: result.crawlEnd
    }
  };
};

export default pull;
