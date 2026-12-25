import {
  closeBrowser,
  closePage,
  evalOnPage,
  JS_FINISH_ANIMATIONS,
  launchIsolatedBrowser,
  navigateTab,
  openBlankTab,
  readPseudoElementRects,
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
  posterIndex: number;
  rect: Rect;
}

export interface SectionBackgrounds {
  componentId: string | null;
  backgrounds: CssBackground[];
  videos: RenderedVideoBox[];
}

export type BackgroundsByPage = Map<string, SectionBackgrounds[]>;

export interface PageSectionRequest {
  page: HtmlPage;
  posterIndexes: Array<number | null>;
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
  const measurements: SectionBackgrounds[] = [];
  const target = await openBlankTab(browser);
  try {
    for (const width of WIDTHS) {
      await setViewport(browser, target, width, 800);
      if (width === WIDTHS[0]) await navigateTab(browser, target, origin + encodeURI(request.page.route));
      const raw = await evalOnPage(browser, target, backgroundsExpression(request)) as RawSection[];
      const needsBoxes = raw.some((section) => section.backgrounds.some((entry) => entry.pseudoKey !== null));
      const boxes = needsBoxes ? await readPseudoElementRects(browser, target) : new Map<string, Rect>();
      for (const section of raw) {
        measurements.push({
          componentId: section.componentId,
          videos: section.videos,
          backgrounds: section.backgrounds.flatMap(({ url, pseudoKey, ...background }) => {
            const rect = pseudoKey === null ? background.rect : boxes.get(pseudoKey);
            if (!rect || rect.width <= 0 || rect.height <= 0) return [];
            return [{ ...background, rect, src: srcForUrl(url, origin) }];
          }),
        });
      }
    }
    return measurements;
  } finally {
    await closePage(browser, target);
  }
}

function srcForUrl(url: string, origin: string): string {
  if (!URL.canParse(url)) return url;
  const parsed = new URL(url);
  return parsed.origin === origin ? `${decodeURIComponent(parsed.pathname)}${parsed.search}` : url;
}

interface RawBackground {
  pseudoKey: string | null;
  url: string;
  rect: Rect;
  backgroundSize: string;
  naturalWidth: number;
  naturalHeight: number;
}

interface RawSection {
  componentId: string | null;
  backgrounds: RawBackground[];
  videos: RenderedVideoBox[];
}

function backgroundsExpression({ sections, posterIndexes }: PageSectionRequest): string {
  return String.raw`(async () => {
    const requests = ${JSON.stringify(sections)};
    const posterIndexes = ${JSON.stringify(posterIndexes)};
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
    const elementIndexes = new Map([...document.querySelectorAll('*')].map((el, index) => [el, index]));
    const targets = new Map();
    for (const request of requests) {
      const named = document.querySelectorAll('[data-section="' + CSS.escape(request.sectionName) + '"]');
      const matches = named.length ? named : document.querySelectorAll('[data-component="' + CSS.escape(request.componentId) + '"]');
      for (const section of matches) {
        if (!targets.has(section)) targets.set(section, { componentIds: [], posters: [] });
        targets.get(section).componentIds.push(request.componentId);
      }
    }
    const pageVideos = document.querySelectorAll('video');
    for (const [ordinal, video] of pageVideos.entries()) {
      const posterIndex = posterIndexes[ordinal];
      if (posterIndex == null) continue;
      const section = video.parentElement.closest('[data-section], section, [data-component]') || video.parentElement;
      if (!targets.has(section)) targets.set(section, { componentIds: [], posters: [] });
      targets.get(section).posters.push({ video, posterIndex });
    }
    const settle = async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      ${JS_FINISH_ANIMATIONS}
    };
    for (const [section, { componentIds, posters }] of targets) {
      const backgrounds = [];
      // Scroll through the section as a visitor does, so every reveal in it
      // starts, then bring the reveals to their end.
      const box = section.getBoundingClientRect();
      for (let y = box.top + window.scrollY, end = y + box.height; y < end; y += window.innerHeight / 2) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await settle();
      }
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
      await settle();
      const elements = [section, ...section.querySelectorAll('*')];
      for (const el of elements) {
        const rect = rectOf(el);
        if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        for (const pseudo of [null, '::before', '::after']) {
          if (pseudo !== null && !(el instanceof HTMLElement)) continue;
          const cs = getComputedStyle(el, pseudo);
          if (pseudo !== null && (cs.content === 'none' || cs.content === 'normal' ||
              cs.display === 'none' || cs.visibility !== 'visible' || cs.opacity === '0')) continue;
          const pseudoKey = pseudo === null ? null : elementIndexes.get(el) + pseudo;
          const image = cs.backgroundImage;
          if (!image.includes('url(')) continue;
          const sizes = layers(cs.backgroundSize);
          for (const [index, layer] of layers(image).entries()) {
            const match = /^url\("((?:\\.|[^"\\])*)"\)$/.exec(layer);
            if (!match || !match[1] || /^data:/i.test(match[1])) continue;
            const url = match[1].replace(/\\(["\\])/g, '$1');
            const natural = await naturalSize(url);
            backgrounds.push({ url, rect, pseudoKey, backgroundSize: sizes[index % sizes.length], naturalWidth: natural.width, naturalHeight: natural.height });
          }
        }
      }
      const videos = posters.map(({ video, posterIndex }) => ({ posterIndex, rect: rectOf(video) }));
      for (const componentId of componentIds.length ? componentIds : [null]) {
        results.push({ componentId, backgrounds, videos });
      }
    }
    return JSON.stringify(results);
  })()`;
}
