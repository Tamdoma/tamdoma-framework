import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { normalizeRoute, PageMapError, readPageMap, toRepoRelativePosix, type PageMapEntry } from '../../../page-map/index.js';
import { RenderCoverageHalt, type DataFile, type HtmlPage, type SkippedFile } from './types';

const SRC_DATA_PREFIX = 'src/data/';
const APPROVED_SEGMENT = '_approved';

export function resolveDataFileClaims(projectPath: string): { claims: Map<string, string>; skipped: SkippedFile[] } {
  const mirrorRoot = join(projectPath, 'src', 'data', APPROVED_SEGMENT);
  const mirrorExists = existsSync(mirrorRoot);
  const seen = new Map<string, string>();
  const claims = new Map<string, string>();
  const skipped: SkippedFile[] = [];
  for (const entry of readMap(projectPath)) {
    if (entry.data_file === null) continue;
    const resolved = resolveClaimPath(projectPath, entry.data_file, mirrorExists);
    const claimingRoute = seen.get(resolved);
    if (claimingRoute !== undefined) {
      const resolvedPath = toRepoRelativePosix(projectPath, resolved);
      throw new RenderCoverageHalt('PAIRING_AMBIGUOUS_ROUTE', `${resolvedPath} is claimed by multiple routes: ${claimingRoute}, ${entry.route}`);
    }
    seen.set(resolved, entry.route);
    const reason = skipReason(toRepoRelativePosix(projectPath, resolved));
    if (reason !== null) {
      skipped.push({ file: resolved, reason });
      continue;
    }
    if (!existsSync(resolved)) {
      const resolvedPath = toRepoRelativePosix(projectPath, resolved);
      throw new RenderCoverageHalt('PAIRING_UNMATCHED_FILE', `${resolvedPath} is claimed by route ${entry.route} but does not exist`);
    }
    claims.set(resolved, entry.route);
  }
  return { claims, skipped };
}

function resolveClaimPath(projectPath: string, dataFile: string, mirrorExists: boolean): string {
  if (dataFile.startsWith(SRC_DATA_PREFIX) && mirrorExists && !hasApprovedSegment(dataFile.slice(SRC_DATA_PREFIX.length))) {
    return join(projectPath, 'src', 'data', APPROVED_SEGMENT, dataFile.slice(SRC_DATA_PREFIX.length));
  }
  return join(projectPath, dataFile);
}

function hasApprovedSegment(rest: string): boolean {
  return rest.split('/').includes(APPROVED_SEGMENT);
}

function skipReason(relativePath: string): string | null {
  if (relativePath.endsWith('.ts')) return 'typescript data module';
  if (basename(relativePath).startsWith('_')) return 'private data module';
  if (relativePath.startsWith(SRC_DATA_PREFIX) && relativePath.slice(SRC_DATA_PREFIX.length).split('/')[0] === 'shared') {
    return 'shared projection';
  }
  return null;
}

export function pairDataFilesToRoutes(dataFiles: DataFile[], pages: HtmlPage[], projectPath: string): Map<DataFile, HtmlPage> {
  const { claims } = resolveDataFileClaims(projectPath);
  const byRoute = new Map(pages.map((page) => [normalizeRoute(page.route), page]));
  const pairs = new Map<DataFile, HtmlPage>();
  for (const dataFile of dataFiles) {
    const route = claims.get(dataFile.file) as string;
    const page = byRoute.get(normalizeRoute(route));
    if (page === undefined) {
      throw new RenderCoverageHalt('PAIRING_UNMATCHED_FILE', `${dataFile.file} map route ${route} has no built HTML page`);
    }
    pairs.set(dataFile, page);
  }
  return pairs;
}

function readMap(projectPath: string): PageMapEntry[] {
  try {
    return readPageMap(projectPath);
  } catch (error) {
    if (error instanceof PageMapError) {
      throw new RenderCoverageHalt(error.code === 'MISSING_PAGE_MAP' ? 'MISSING_PAGE_MAP' : 'MANIFEST_SHAPE_MISMATCH', error.message);
    }
    throw error;
  }
}
