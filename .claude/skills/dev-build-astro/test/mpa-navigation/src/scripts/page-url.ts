/**
 * Canonical page URL builder for kit emitters.
 * Copied into consumer projects at src/scripts/page-url.ts.
 * All site-plus-path resolution goes through new URL(); never string-concat.
 */

export function pageUrl(
  pathname: string,
  site: string | URL,
  base: string,
  isBuild: boolean,
): string {
  const siteStr = String(site).trim();
  if (siteStr === '') throw new Error('PAGE_URL_SITE_MISSING');

  let clean = pathname.split('?')[0].split('#')[0];
  if (!clean.startsWith('/')) clean = '/' + clean;

  let basePath = base.trim();
  if (basePath === '') basePath = '/';
  if (!basePath.startsWith('/')) basePath = '/' + basePath;
  if (basePath.length > 1 && basePath.endsWith('/')) basePath = basePath.slice(0, -1);

  if (isBuild) {
    if (basePath === '/' && clean === '/index.html') {
      clean = '/';
    } else if (basePath !== '/' && clean === basePath + '/index.html') {
      clean = basePath + '/';
    } else if (clean.endsWith('.html')) {
      clean = clean.slice(0, -'.html'.length);
    }
  }

  return new URL(clean, siteStr).href;
}
