// Site-package save check (site-design-contract, plan D15): validates
// <site_root>/05-design-system/site-design against the sitemap's page kinds.
//
// Usage: bun check-site-design.ts <site_root>
// Prints one "rule: detail" line per violation and exits 1; exits 0 silently
// on a clean package. A missing or unreadable sitemap prints
// SITE_PACKAGE_SITEMAP with the path and exits 1.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_PACKAGE_DIR, validateSitePackage } from '../libraries/site-design';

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

const violations = validateSitePackage(join(siteRoot, SITE_PACKAGE_DIR), [...kinds]);
for (const violation of violations) {
  console.log(violation.rule + ': ' + violation.detail);
}
process.exit(violations.length === 0 ? 0 : 1);
