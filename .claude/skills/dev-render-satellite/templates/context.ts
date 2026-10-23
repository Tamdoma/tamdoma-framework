/** Shared render context passed to every module. */

import type { PhotoPlacement } from '../scripts/photo-image';
import type { VariantSlot } from '../scripts/variant-assignment';

import type { StylesheetFontFace } from './styles';

export interface NavEntry {
  urlPath: string;
  title: string;
  depth: number;
}

export interface ChromeCopy {
  menuLabel: string; // validated here, rendered by site-nav
  footerLine: string;
  strapline: string | null;
  notFound: { heading: string; body: string; returnLink: string };
}

export interface ChromePlan {
  headerBehaviour: 'pinned' | 'pinned-bar' | 'static';
  mobileMenu: 'drawer' | 'overlay' | 'sheet';
}

export interface SiteAssets {
  stylesheet: string; // dist-relative href, e.g. /assets/site.<hash>.css
  background: string;
  ogCard: string;
  favicon: string; // '/favicon.png' on dist pages, '../favicon.png' on photo-gate previews
  fontPreload?: string[]; // dist-relative woff2 hrefs, one <link preload> each
}

export interface PlacedPhoto {
  page: string; // url_path of the page this photo renders on
  placement: PhotoPlacement;
  target: string; // 'hero', a data-section id, or '<block-index>:before|after'
  href: string; // resolved dist-relative href
  width: number;
  height: number;
  loading: 'eager' | 'lazy';
  alt: string;
  decorative: boolean;
  srcset?: { width: number; href: string }[]; // derivative candidates for hero-bg <img>, emitted by site-dist
}

export interface PageContext {
  siteId: string;
  siteUrl: string; // origin, e.g. https://www.example.com (no trailing slash)
  businessName: string;
  clientLink: { url: string; text: string } | null;
  nav: NavEntry[]; // section-root routes with chrome.json labels
  chrome: ChromeCopy;
  contactUrlPath: string; // url_path of the sitemap contact entry
  chromePlan: ChromePlan; // 03-ia/chrome-plan.json: sticky behaviour + menu kind
  assignment: Record<VariantSlot, string>; // resolved slot -> module id map
  assets: SiteAssets;
  rendererVersion: string;
  fonts?: StylesheetFontFace[]; // drawn profile faces; drive @font-face + preload links
  photos?: PlacedPhoto[]; // validated photos for this site; absent or [] renders the pre-photo markup
  design?: {
    bodyHtml: string; // bound home.html fragment; emitted verbatim inside <main id="main">
    stylesheet: string; // dist-relative home.<hash>.css href, linked after the site stylesheet
    fontPreloads: string[]; // dist-relative design woff2 hrefs, one <link preload> each
  }; // homepage design render path (1.11.0); only the '/' page reads it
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
