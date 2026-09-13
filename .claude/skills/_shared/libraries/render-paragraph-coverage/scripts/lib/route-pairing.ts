import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RenderCoverageHalt, type DataFile, type HtmlPage } from './types';

const HOME_SLUGS = new Set(['home', 'homepage', 'index']);

export function pairDataFilesToRoutes(dataFiles: DataFile[], pages: HtmlPage[], compositionMapsPath: string): Map<DataFile, HtmlPage> {
  const pairs = new Map<DataFile, HtmlPage>();
  for (const dataFile of dataFiles) {
    pairs.set(dataFile, pairOne(dataFile, pages, compositionMapsPath));
  }
  return pairs;
}

function pairOne(dataFile: DataFile, pages: HtmlPage[], compositionMapsPath: string): HtmlPage {
  if (compositionMapsPath.length > 0) {
    const customRoute = customMapRoute(dataFile, compositionMapsPath);
    if (customRoute !== undefined) {
      const page = pages.find((candidate) => normalizeRoute(candidate.route) === normalizeRoute(customRoute));
      if (page === undefined) {
        throw new RenderCoverageHalt('PAIRING_UNMATCHED_FILE', `${dataFile.file} composition page ${customRoute} has no built HTML route`);
      }
      return page;
    }
    if (templateMapsContainSlug(dataFile, compositionMapsPath)) {
      return finalSegmentMatch(dataFile, pages);
    }
  }
  return finalSegmentMatch(dataFile, pages);
}

function customMapRoute(dataFile: DataFile, compositionMapsPath: string): string | undefined {
  if (dataFile.family !== 'pages') return undefined;
  const slugs = dataFile.slug === 'home' ? ['home', 'homepage'] : [dataFile.slug];
  for (const slug of slugs) {
    const mapPath = join(compositionMapsPath, 'custom', `${slug}.json`);
    if (!existsSync(mapPath)) continue;
    const value = JSON.parse(readFileSync(mapPath, 'utf8')) as unknown;
    if (typeof value !== 'object' || value === null || typeof (value as Record<string, unknown>).page !== 'string') {
      throw new RenderCoverageHalt('MANIFEST_SHAPE_MISMATCH', `${mapPath} must contain a string page field`);
    }
    return (value as Record<string, unknown>).page as string;
  }
  return undefined;
}

function templateMapsContainSlug(dataFile: DataFile, compositionMapsPath: string): boolean {
  const templatesDir = join(compositionMapsPath, 'templates');
  if (!existsSync(templatesDir)) return false;
  for (const entry of readdirSync(templatesDir)) {
    if (!entry.endsWith('.json')) continue;
    const mapPath = join(templatesDir, entry);
    const value = JSON.parse(readFileSync(mapPath, 'utf8')) as unknown;
    if (typeof value !== 'object' || value === null) continue;
    const pages = (value as Record<string, unknown>).pages;
    if (Array.isArray(pages) && pages.includes(dataFile.slug)) return true;
  }
  return false;
}

function finalSegmentMatch(dataFile: DataFile, pages: HtmlPage[]): HtmlPage {
  const matches = pages.filter((page) => routeFinalSegment(page.route) === dataFile.slug);
  if (matches.length === 0 && HOME_SLUGS.has(dataFile.slug)) {
    const home = pages.find((page) => normalizeRoute(page.route) === '/');
    if (home !== undefined) return home;
  }
  if (matches.length === 0) {
    throw new RenderCoverageHalt('PAIRING_UNMATCHED_FILE', `${dataFile.file} has no built HTML route whose final segment is ${dataFile.slug}`);
  }
  if (matches.length > 1) {
    throw new RenderCoverageHalt('PAIRING_AMBIGUOUS_ROUTE', `${dataFile.file} matches multiple routes: ${matches.map((page) => page.route).join(', ')}`);
  }
  return matches[0];
}

function routeFinalSegment(route: string): string {
  const segments = normalizeRoute(route).split('/').filter((segment) => segment.length > 0);
  const last = segments[segments.length - 1] ?? '';
  return last.replace(/\.html$/, '');
}

function normalizeRoute(route: string): string {
  const trimmed = route.trim().toLowerCase();
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.length > 1 && withLeading.endsWith('/') ? withLeading.slice(0, -1) : withLeading;
}
