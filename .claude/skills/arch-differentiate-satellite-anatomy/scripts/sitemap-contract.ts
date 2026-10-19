// Sitemap loader: the one reader and pre-write check for 03-ia/sitemap.json.
// It wraps validateSitemap, so schema and invariant failures stop SITEMAP_INVALID.

import { ArtifactLoadStop, loadJsonArtifact } from '../../_shared/libraries/artifact-contract';
import { SitemapGenerationError, validateSitemap, type Sitemap, type SitemapPage } from './generate-sitemap';

export function parseSitemap(value: unknown, file: string): Sitemap {
  try {
    validateSitemap(value as Sitemap);
  } catch (error) {
    if (!(error instanceof SitemapGenerationError)) throw error;
    // Invariant failures (page kinds, parents, depth) carry no pointer; they are all under /pages.
    const field = typeof error.details.field === 'string' ? error.details.field : '/pages';
    throw new ArtifactLoadStop('SITEMAP_INVALID', file, field, JSON.stringify(error.details));
  }
  return value as Sitemap;
}

export function loadSitemap(file: string): Sitemap {
  return loadJsonArtifact(file, 'SITEMAP', parseSitemap);
}

export function sitemapChildren(sitemap: Sitemap, urlPath: string): SitemapPage[] {
  return sitemap.pages.filter((page) => page.parent_url_path === urlPath);
}
