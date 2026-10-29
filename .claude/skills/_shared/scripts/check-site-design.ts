// Site-package save check (site-design-contract, plan D15): validates
// <site_root>/05-design-system/site-design against the sitemap's page kinds,
// the client-link rule and the rendered-reachability rule.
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
import { CONTACT_FIELD_PROFILES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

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

// The contact template is checked against the field profile the site's
// sitemap contact page drew; an absent or unresolvable profile passes
// undefined and the validator emits the rule violation.
const contactPage = (pages as unknown[]).find((page) => pageKind(page) === 'contact') as { contact_pair?: { field_profile?: unknown } } | undefined;
const profileId = contactPage?.contact_pair?.field_profile;
const contactProfile = typeof profileId === 'string'
  ? CONTACT_FIELD_PROFILES.find((entry) => entry.id === profileId)
  : undefined;

const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
const violations = validateSitePackage(packageDir, [...kinds], contactProfile);
if (violations.length === 0) {
  // The render rules run beside the validator (renderer-package-cutover
  // criterion 8): a package that cannot emit renderable pages fails the save
  // check with the same SITE_PACKAGE_* rule family the build halts on, and
  // every sitemap page renders through the build's own page emitter plus the
  // audit's carrier check.
  const pkg = parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  violations.push(...checkPackageRender(packageDir, pkg));
  if (violations.length === 0) {
    violations.push(...checkPackagePagesRender({
      siteId: siteRoot.split('/').pop() ?? 'site',
      siteRoot,
      packageDir,
      pkg,
    }));
  }
}
for (const violation of violations) {
  console.log(violation.rule + ': ' + violation.detail);
}
process.exit(violations.length === 0 ? 0 : 1);
