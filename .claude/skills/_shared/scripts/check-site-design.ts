// Site-package save check (site-design-contract, plan D15): validates
// <site_root>/05-design-system/site-design against the sitemap's page kinds.
//
// Usage: bun check-site-design.ts <site_root>
// Prints one "rule: detail" line per violation and exits 1; exits 0 silently
// on a clean package. A missing or unreadable sitemap prints
// SITE_PACKAGE_SITEMAP with the path and exits 1.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  checkPackageRender,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  validateSitePackage,
} from '../libraries/site-design';
import {
  checkPackagePagesRender,
} from '../../dev-render-satellite/scripts/site-package-render';
import type { SitemapPage } from '../../dev-render-satellite/scripts/site-dist';
import type { SiteType } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const [siteRoot] = process.argv.slice(2);
if (siteRoot === undefined || siteRoot === '') {
  console.error('usage: bun check-site-design.ts <site_root>');
  process.exit(2);
}

const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
const sitemapFail = (detail: string): never => {
  console.log('SITE_PACKAGE_SITEMAP: ' + sitemapPath + ': ' + detail);
  process.exit(1);
};

if (!existsSync(sitemapPath)) sitemapFail('missing');
let sitemap: unknown;
try {
  sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8'));
} catch (error) {
  sitemapFail(error instanceof Error ? error.message : String(error));
}
const pages = (sitemap as { pages?: unknown }).pages;
if (!Array.isArray(pages)) sitemapFail('pages is not an array');
const pageKind = (page: unknown): string => {
  if (page === null || typeof page !== 'object') sitemapFail('page is not an object');
  const kind = (page as { page_kind?: unknown }).page_kind;
  if (typeof kind === 'string' && kind !== '') return kind;
  return sitemapFail('page missing page_kind');
};
const kinds = new Set<string>((pages as unknown[]).map(pageKind));

const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
const violations = validateSitePackage(packageDir, [...kinds]);
if (violations.length === 0) {
  // The render rules run beside the validator (renderer-package-cutover
  // criterion 8): a package that cannot emit renderable pages fails the save
  // check with the same SITE_PACKAGE_* rule family the build halts on, and
  // every sitemap page renders through the build's own page emitter plus the
  // audit's carrier check.
  const pkg = parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  violations.push(...checkPackageRender(packageDir, pkg));
  if (violations.length === 0) {
    const siteType = (sitemap as { site_type?: unknown }).site_type;
    if (typeof siteType !== 'string' || siteType === '') sitemapFail('missing site_type');
    const sitemapPages = (pages as unknown[]).map((page): SitemapPage => {
      const row = page as { url_path?: unknown; page_kind?: unknown; parent_url_path?: unknown; display_title?: unknown; depth?: unknown; noindex?: unknown; slug?: unknown };
      if (typeof row.url_path !== 'string' || typeof row.display_title !== 'string' || typeof row.depth !== 'number') {
        sitemapFail('page missing url_path/display_title/depth');
      }
      return {
        url_path: row.url_path,
        slug: typeof row.slug === 'string' ? row.slug : row.url_path.replaceAll('/', ''),
        page_kind: row.page_kind as string,
        parent_url_path: typeof row.parent_url_path === 'string' ? row.parent_url_path : null,
        display_title: row.display_title,
        depth: row.depth,
        noindex: row.noindex === true,
      };
    });
    violations.push(...checkPackagePagesRender({
      siteId: siteRoot.split('/').pop() ?? 'site',
      packageDir,
      pkg,
      sitemapPages,
      siteType: siteType as SiteType,
    }));
  }
}
for (const violation of violations) {
  console.log(violation.rule + ': ' + violation.detail);
}
process.exit(violations.length === 0 ? 0 : 1);
