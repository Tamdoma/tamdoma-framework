/** Shared render context passed to every module. */

import type { VariantSlot } from '../scripts/variant-assignment';

export interface NavEntry {
  urlPath: string;
  title: string;
  depth: number;
}

export interface SiteAssets {
  stylesheet: string; // dist-relative href, e.g. /assets/site.<hash>.css
  logo: string;
  background: string;
  ogCard: string;
}

export interface PageContext {
  siteId: string;
  siteUrl: string; // origin, e.g. https://www.example.com (no trailing slash)
  businessName: string;
  clientLink: { url: string; text: string } | null;
  nav: NavEntry[]; // depth-0 sitemap routes
  assignment: Record<VariantSlot, string>; // resolved slot -> module id map
  assets: SiteAssets;
  rendererVersion: string;
}

export interface RenderedPage {
  urlPath: string; // canonical url_path, '' for home
  title: string;
  metaDescription: string;
  pageKind: string;
  html: string; // full document
}

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escAttr(value: string): string {
  return esc(value).replace(/'/g, '&#39;');
}
