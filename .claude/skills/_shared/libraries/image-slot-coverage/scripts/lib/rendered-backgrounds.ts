import {
  closeBrowser,
  closePage,
  evalOnPage,
  launchIsolatedBrowser,
  navigateTab,
  openBlankTab,
  setViewport,
  type IsolatedBrowser,
} from '../../../page-measure.mjs';
import { serveStatic } from '../../../static-http.mjs';
import type { HtmlPage } from './types';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface CssBackground {
  src: string;
  rect: Rect;
  backgroundSize: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface RenderedVideoBox {
  componentId: string;
  slotId: string;
  rect: Rect;
}

export interface SectionBackgrounds {
  componentId: string;
  backgrounds: CssBackground[];
  videos: RenderedVideoBox[];
}

export type BackgroundsByPage = Map<string, SectionBackgrounds[]>;

export interface PageSectionRequest {
  page: HtmlPage;
  sections: Array<{ componentId: string; sectionName: string }>;
}

const WIDTHS = [1440, 360] as const;

export function sectionNameForComponent(componentId: string): string {
  for (const prefix of ['comp-section-', 'comp-block-', 'comp-']) {
    if (componentId.startsWith(prefix)) return componentId.slice(prefix.length);
  }
  return componentId;
}

export function covers(outer: Rect, inner: Rect): boolean {
  return outer.left <= inner.left + 1
    && outer.top <= inner.top + 1
    && outer.right >= inner.right - 1
    && outer.bottom >= inner.bottom - 1;
}

export function paintedSize(background: CssBackground): { width: number; height: number } {
  const boxWidth = background.rect.width;
  const boxHeight = background.rect.height;
  const naturalWidth = background.naturalWidth;
  const naturalHeight = background.naturalHeight;
  const size = background.backgroundSize.trim().toLowerCase();
  if (size === 'cover' || size === 'contain') {
    if (!(naturalWidth > 0 && naturalHeight > 0)) return { width: boxWidth, height: boxHeight };
    const scale = size === 'cover'
      ? Math.max(boxWidth / naturalWidth, boxHeight / naturalHeight)
      : Math.min(boxWidth / naturalWidth, boxHeight / naturalHeight);
    return { width: naturalWidth * scale, height: naturalHeight * scale };
  }
  const tokens = size.split(/\s+/).filter((token) => token.length > 0);
  const width = sizeToken(tokens[0] ?? 'auto', boxWidth);
  const height = sizeToken(tokens[1] ?? 'auto', boxHeight);
  if (width !== undefined && height !== undefined) return { width, height };
  if (width !== undefined) {
    return { width, height: naturalWidth > 0 && naturalHeight > 0 ? width * naturalHeight / naturalWidth : boxHeight };
  }
  if (height !== undefined) {
    return { width: naturalWidth > 0 && naturalHeight > 0 ? height * naturalWidth / naturalHeight : boxWidth, height };
  }
  return naturalWidth > 0 && naturalHeight > 0
    ? { width: naturalWidth, height: naturalHeight }
    : { width: boxWidth, height: boxHeight };
}

function sizeToken(token: string, basis: number): number | undefined {
  if (token === 'auto') return undefined;
  if (token.endsWith('px')) return Number.parseFloat(token);
  if (token.endsWith('%')) return Number.parseFloat(token) / 100 * basis;
  return undefined;
}

export async function readRenderedBackgrounds(distPath: string, requests: PageSectionRequest[]): Promise<BackgroundsByPage> {
  const byPage: BackgroundsByPage = new Map();
  if (requests.length === 0) return byPage;
  const server = await serveStatic(distPath, null);
  let browser: IsolatedBrowser | undefined;
  try {
    browser = await launchIsolatedBrowser();
    for (const request of requests) {
      byPage.set(request.page.route, await readPageBackgrounds(browser, server.origin, request));
    }
    return byPage;
  } finally {
    if (browser !== undefined) await closeBrowser(browser);
    await server.close();
  }
}

async function readPageBackgrounds(
  browser: IsolatedBrowser,
  origin: string,
  request: PageSectionRequest,
): Promise<SectionBackgrounds[]> {
  const merged = new Map<string, SectionBackgrounds>();
  const target = await openBlankTab(browser);
  try {
    for (const width of WIDTHS) {
      await setViewport(browser, target, width, 800);
      if (width === WIDTHS[0]) await navigateTab(browser, target, origin + encodeURI(request.page.route));
      const raw = await evalOnPage(browser, target, backgroundsExpression(request.sections)) as RawSection[];
      for (const section of raw) {
        const existing = merged.get(section.componentId) ?? { componentId: section.componentId, backgrounds: [], videos: [] };
        for (const background of section.backgrounds) {
          const candidate: CssBackground = {
            src: srcForUrl(background.url, origin),
            rect: background.rect,
            backgroundSize: background.backgroundSize,
            naturalWidth: background.naturalWidth,
            naturalHeight: background.naturalHeight,
          };
          const key = `${candidate.src}|${candidate.rect.left},${candidate.rect.top},${candidate.rect.width},${candidate.rect.height}|${candidate.backgroundSize}`;
          if (!existing.backgrounds.some((entry) => backgroundKey(entry) === key)) existing.backgrounds.push(candidate);
        }
        for (const video of section.videos) {
          const key = `${video.componentId}|${video.slotId}|${video.rect.left},${video.rect.top},${video.rect.width},${video.rect.height}`;
          if (!existing.videos.some((entry) => `${entry.componentId}|${entry.slotId}|${entry.rect.left},${entry.rect.top},${entry.rect.width},${entry.rect.height}` === key)) {
            existing.videos.push(video);
          }
        }
        merged.set(section.componentId, existing);
      }
    }
    return [...merged.values()];
  } finally {
    await closePage(browser, target);
  }
}

function backgroundKey(background: CssBackground): string {
  return `${background.src}|${background.rect.left},${background.rect.top},${background.rect.width},${background.rect.height}|${background.backgroundSize}`;
}

function srcForUrl(url: string, origin: string): string {
  if (!URL.canParse(url)) return url;
  const parsed = new URL(url);
  return parsed.origin === origin ? `${decodeURIComponent(parsed.pathname)}${parsed.search}` : url;
}

interface RawBackground {
  url: string;
  rect: Rect;
  backgroundSize: string;
  naturalWidth: number;
  naturalHeight: number;
}

interface RawSection {
  componentId: string;
  backgrounds: RawBackground[];
  videos: RenderedVideoBox[];
}

function backgroundsExpression(sections: PageSectionRequest['sections']): string {
  const requests = JSON.stringify(sections);
  return String.raw`(async () => {
    const requests = ${requests};
    const results = [];
    const layers = (value) => {
      const out = [];
      let depth = 0;
      let start = 0;
      for (const token of value.matchAll(/"(?:\\.|[^"\\])*"|[(),]/g)) {
        if (token[0] === '(') depth++;
        if (token[0] === ')') depth--;
        if (token[0] === ',' && depth === 0) {
          out.push(value.slice(start, token.index).trim());
          start = token.index + 1;
        }
      }
      out.push(value.slice(start).trim());
      return out;
    };
    const naturalCache = new Map();
    const naturalSize = async (url) => {
      if (naturalCache.has(url)) return naturalCache.get(url);
      let size = { width: 0, height: 0 };
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        size = { width: image.naturalWidth, height: image.naturalHeight };
      } catch (error) {
        size = { width: 0, height: 0 };
      }
      naturalCache.set(url, size);
      return size;
    };
    const rectOf = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left + window.scrollX, top: r.top + window.scrollY, right: r.right + window.scrollX, bottom: r.bottom + window.scrollY, width: r.width, height: r.height };
    };
    for (const request of requests) {
      const section = document.querySelector('[data-section="' + CSS.escape(request.sectionName) + '"]')
        || document.querySelector('[data-component="' + CSS.escape(request.componentId) + '"]');
      const backgrounds = [];
      const videos = [];
      if (section) {
        section.scrollIntoView({ block: 'start' });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const elements = [section, ...section.querySelectorAll('*')];
        for (const el of elements) {
          const rect = rectOf(el);
          if (!(rect.width > 0 && rect.height > 0)) continue;
          if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
          for (const pseudo of [null, '::before', '::after']) {
            if (pseudo !== null && !(el instanceof HTMLElement)) continue;
            const cs = getComputedStyle(el, pseudo);
            if (pseudo !== null && (cs.content === 'none' || cs.content === 'normal')) continue;
            const image = cs.backgroundImage;
            if (!image.includes('url(')) continue;
            const sizes = layers(cs.backgroundSize);
            for (const [index, layer] of layers(image).entries()) {
              const match = /^url\("((?:\\.|[^"\\])*)"\)$/.exec(layer);
              if (!match || !match[1] || /^data:/i.test(match[1])) continue;
              const url = match[1].replace(/\\(["\\])/g, '$1');
              const natural = await naturalSize(url);
              backgrounds.push({ url, rect, backgroundSize: sizes[index % sizes.length], naturalWidth: natural.width, naturalHeight: natural.height });
            }
          }
        }
        for (const video of section.querySelectorAll('video')) {
          videos.push({ componentId: video.getAttribute('data-component') || '', slotId: video.getAttribute('data-slot') || '', rect: rectOf(video) });
        }
      }
      results.push({ componentId: request.componentId, backgrounds, videos });
    }
    return JSON.stringify(results);
  })()`;
}
