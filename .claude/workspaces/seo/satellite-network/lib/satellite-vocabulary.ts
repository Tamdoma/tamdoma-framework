export const SITE_TYPES = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'] as const;

export const PAGE_KINDS = [
  'home',
  'service',
  'service_city',
  'about',
  'contact',
  'blog_post',
  'topn_list',
  'provider_review',
  'comparison',
  'article',
  'topic_hub',
  'question_detail',
  'topic_cluster',
  'geo_cluster'
] as const;

export type SiteType = typeof SITE_TYPES[number];
export type PageKind = typeof PAGE_KINDS[number];

export function pageRoute(page: { url_path: string }): string {
  if (page.url_path.length === 0 || !page.url_path.startsWith('/')) {
    throw new Error(`INVALID_URL_PATH: ${page.url_path}`);
  }
  return page.url_path;
}

export function distRoute(distDir: string, filePath: string): string {
  const remainder = filePath
    .replace(/\\/g, '/')
    .slice(distDir.replace(/\\/g, '/').length)
    .replace(/^\//, '');
  const route = remainder.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  return route === '' ? '/' : `/${route}`;
}

const CONFIG_SITE_ID_PATTERN = /^site-\d+$/;

export function isConfigSiteId(id: string): boolean {
  return CONFIG_SITE_ID_PATTERN.test(id);
}

export function configSiteId(index: number): string {
  return `site-${index}`;
}
