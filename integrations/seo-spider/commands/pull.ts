import fs from 'node:fs';
import path from 'node:path';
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

  const listArg = ctx.args['list'];
  if (listArg !== undefined && skipCrawlArg !== undefined) {
    throw new Error('pull --list cannot be combined with --skip-crawl');
  }
  if (listArg !== undefined && (typeof listArg !== 'string' || listArg.trim() === '')) {
    throw new Error('--list requires a file path: --list <path>');
  }
  const listPath = typeof listArg === 'string' ? path.resolve(listArg) : undefined;
  if (listPath !== undefined) {
    let stat: ReturnType<typeof fs.statSync>;
    try {
      stat = fs.statSync(listPath);
    } catch (error) {
      throw new Error(`--list path does not exist: ${listPath}: ${(error as Error).message}`);
    }
    if (!stat.isFile()) {
      throw new Error(`--list requires a file, path is not a file: ${listPath}`);
    }
    if (stat.size === 0) {
      throw new Error(`--list file is empty: ${listPath}`);
    }
  }

  const result = await executeCrawlAndFetch({
    ctx,
    url,
    skipCrawl: typeof skipCrawlArg === 'string' ? skipCrawlArg : false,
    listPath,
    exportTier: resolveExportTier(ctx),
    config: typeof ctx.args.config === 'string' ? ctx.args.config.trim() : undefined,
    authConfig: typeof ctx.args['auth-config'] === 'string' ? ctx.args['auth-config'].trim() : undefined
  });

  return {
    ok: result.manifest.status === 'complete',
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
      crawlEnd: result.crawlEnd,
      ...(result.manifest.failure_reason !== undefined ? { failure_reason: result.manifest.failure_reason } : {})
    }
  };
};

export default pull;
