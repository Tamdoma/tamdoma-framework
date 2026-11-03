/** Shared render types passed between the pipeline and the page emitters. */

import type { PhotoPlacement } from '../scripts/photo-image';

export interface NavEntry {
  urlPath: string;
  title: string;
  depth: number;
  children: NavEntry[];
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
  srcset?: { width: number; href: string }[]; // derivative candidates for photo <img> srcset, emitted by site-dist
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
