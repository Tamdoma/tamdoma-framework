import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';
import type { CoverageContext, EvidenceSource, ImageSlot } from './types';

interface ComponentMeta {
  requiresImage: boolean;
}

interface DataEntry {
  page_route: string;
  component_or_section_id: string;
  section_id: string;
  images: SectionImage[];
}

interface SectionImage {
  slot: string;
  src: string;
}

export function discoverImageSlots(context: CoverageContext): ImageSlot[] {
  const componentMap = loadComponentMap(context.component_map_paths);
  const renderReportWitness = hasRenderReportWitness(context.render_coverage_report_path);
  const dataEntries = context.project_path.length === 0 ? [] : readDataEntries(context.project_path);
  const renderReportSlots = renderReportWitness ? slotsFromDataEntries(dataEntries, componentMap, 'render-report-data-files') : [];
  const componentMapSlots = slotsFromComponentMap(dataEntries, componentMap);
  const satelliteSlots = context.image_slots_path.length === 0 ? [] : slotsFromSatelliteManifest(context.image_slots_path);
  return dedupeSlots([...renderReportSlots, ...componentMapSlots, ...satelliteSlots]);
}

export function slotFromMarkup(pageRoute: string, componentId: string, slotId: string): ImageSlot {
  return {
    page_route: pageRoute,
    component_or_section_id: componentId.length === 0 ? 'rendered-markup' : componentId,
    slot_id: slotId.length === 0 ? 'image' : slotId,
    expected_src: '',
    source: 'rendered-markup-data-slot',
  };
}

function loadComponentMap(candidatePaths: string[]): Map<string, ComponentMeta> {
  for (const candidate of candidatePaths) {
    if (!existsSync(candidate)) continue;
    const value = readJson(candidate);
    if (!isRecord(value)) continue;
    const rawComponents = isRecord(value.components) ? value.components : value;
    const components = new Map<string, ComponentMeta>();
    for (const [id, meta] of Object.entries(rawComponents)) {
      if (!isRecord(meta)) continue;
      components.set(id, { requiresImage: meta.requiresImage === true });
    }
    return components;
  }
  return new Map();
}

function hasRenderReportWitness(reportPath: string): boolean {
  if (reportPath.length === 0 || !existsSync(reportPath)) return false;
  const value = readJson(reportPath);
  if (!isRecord(value)) return false;
  const renderCoverage = value.renderCoverage;
  if (!isRecord(renderCoverage)) return false;
  const imagePropWiring = renderCoverage.imagePropWiring;
  if (!isRecord(imagePropWiring)) return false;
  return isRecord(imagePropWiring.perPage);
}

function readDataEntries(projectPath: string): DataEntry[] {
  const srcDataRoot = join(projectPath, 'src', 'data');
  if (!existsSync(srcDataRoot)) return [];
  return walkFiles(srcDataRoot).filter((file) => file.endsWith('.json')).flatMap((file) => entriesFromDataFile(srcDataRoot, file));
}

function entriesFromDataFile(srcDataRoot: string, filePath: string): DataEntry[] {
  const value = readJson(filePath);
  const route = routeFromDataFile(srcDataRoot, filePath);
  return collectEntries(value, route, basename(filePath, extname(filePath)));
}

function collectEntries(value: unknown, route: string, sectionId: string): DataEntry[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => collectEntries(item, route, `${sectionId}-${index}`));
  if (!isRecord(value)) return [];

  const component = typeof value.component === 'string' ? value.component : '';
  const images = sectionImages(value.images);
  const current = component.length > 0 || images.length > 0
    ? [{
        page_route: route,
        component_or_section_id: component.length > 0 ? component : sectionId,
        section_id: sectionId,
        images,
      }]
    : [];

  const nested = Object.entries(value).flatMap(([key, nestedValue]) => collectEntries(nestedValue, route, key));
  return [...current, ...nested];
}

function sectionImages(value: unknown): SectionImage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!isRecord(item)) return [];
    const src = typeof item.src === 'string' ? item.src : '';
    const slot = typeof item.slot === 'string' && item.slot.length > 0 ? item.slot : `image-${index + 1}`;
    return [{ slot, src }];
  });
}

function slotsFromDataEntries(dataEntries: DataEntry[], componentMap: Map<string, ComponentMeta>, source: EvidenceSource): ImageSlot[] {
  return dataEntries.flatMap((entry) => {
    if (entry.images.length > 0) {
      return entry.images.map((image) => ({
        page_route: entry.page_route,
        component_or_section_id: entry.component_or_section_id,
        slot_id: image.slot,
        expected_src: image.src,
        source,
      }));
    }
    const meta = componentMap.get(entry.component_or_section_id);
    if (meta !== undefined && meta.requiresImage) {
      return [{
        page_route: entry.page_route,
        component_or_section_id: entry.component_or_section_id,
        slot_id: 'image',
        expected_src: '',
        source,
      }];
    }
    return [];
  });
}

function slotsFromComponentMap(dataEntries: DataEntry[], componentMap: Map<string, ComponentMeta>): ImageSlot[] {
  return dataEntries.flatMap((entry) => {
    const meta = componentMap.get(entry.component_or_section_id);
    if (meta === undefined || !meta.requiresImage) return [];
    if (entry.images.length > 0) {
      return entry.images.map((image) => ({
        page_route: entry.page_route,
        component_or_section_id: entry.component_or_section_id,
        slot_id: image.slot,
        expected_src: image.src,
        source: 'component-map-requires-image',
      }));
    }
    return [{
      page_route: entry.page_route,
      component_or_section_id: entry.component_or_section_id,
      slot_id: 'image',
      expected_src: '',
      source: 'component-map-requires-image',
    }];
  });
}

function slotsFromSatelliteManifest(imageSlotsPath: string): ImageSlot[] {
  const manifestPath = join(imageSlotsPath, 'image-manifest.json');
  if (!existsSync(manifestPath)) return [];
  const value = readJson(manifestPath);
  if (!isRecord(value) || !Array.isArray(value.pages)) return [];
  return value.pages.flatMap((page) => {
    if (!isRecord(page) || typeof page.slug !== 'string' || !Array.isArray(page.slots)) return [];
    const route = page.slug === 'home' || page.slug === 'homepage' ? '/' : `/${page.slug}/`;
    return page.slots.flatMap((slot) => {
      if (!isRecord(slot) || typeof slot.slot_id !== 'string') return [];
      return [{
        page_route: route,
        component_or_section_id: `satellite-${page.slug}`,
        slot_id: slot.slot_id,
        expected_src: '',
        source: 'satellite-image-manifest' as EvidenceSource,
      }];
    });
  });
}

function dedupeSlots(slots: ImageSlot[]): ImageSlot[] {
  const seen = new Set<string>();
  return slots.sort(sortSlot).filter((slot) => {
    const key = `${slot.page_route}|${slot.component_or_section_id}|${slot.slot_id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sortSlot(left: ImageSlot, right: ImageSlot): number {
  return `${sourceRank(left.source)}|${left.page_route}|${left.component_or_section_id}|${left.slot_id}`.localeCompare(`${sourceRank(right.source)}|${right.page_route}|${right.component_or_section_id}|${right.slot_id}`);
}

function sourceRank(source: EvidenceSource): number {
  if (source === 'render-report-data-files') return 1;
  if (source === 'component-map-requires-image') return 2;
  if (source === 'satellite-image-manifest') return 3;
  return 4;
}

function routeFromDataFile(srcDataRoot: string, filePath: string): string {
  const relativePath = relative(srcDataRoot, filePath).replace(/\\/g, '/');
  const withoutExt = relativePath.slice(0, -extname(relativePath).length);
  const parts = withoutExt.split('/');
  const stem = parts[parts.length - 1];
  if (parts[0] === 'pages') return stem === 'home' || stem === 'homepage' || stem === 'index' ? '/' : `/${stem}/`;
  return `/${parts.join('/')}/`;
}

function walkFiles(root: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const fullPath = resolve(root, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(fullPath));
    if (entry.isFile()) files.push(fullPath);
  }
  return files;
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
