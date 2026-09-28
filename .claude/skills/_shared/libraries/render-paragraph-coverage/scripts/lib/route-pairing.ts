import { normalizeRoute, PageMapError, readPageMap, toRepoRelativePosix, type PageMapEntry } from '../../../page-map/index.js';
import { RenderCoverageHalt, type DataFile, type HtmlPage } from './types';

export function pairDataFilesToRoutes(dataFiles: DataFile[], pages: HtmlPage[], projectPath: string): Map<DataFile, HtmlPage> {
  const entries = readMap(projectPath);
  const byDataFile = new Map<string, string>();
  for (const entry of entries) {
    if (entry.data_file === null) continue;
    const claimed = byDataFile.get(entry.data_file);
    if (claimed !== undefined && claimed !== entry.route) {
      throw new RenderCoverageHalt('PAIRING_AMBIGUOUS_ROUTE', `${entry.data_file} is claimed by multiple routes: ${claimed}, ${entry.route}`);
    }
    byDataFile.set(entry.data_file, entry.route);
  }
  const byRoute = new Map(pages.map((page) => [normalizeRoute(page.route), page]));
  const pairs = new Map<DataFile, HtmlPage>();
  for (const dataFile of dataFiles) {
    const route = byDataFile.get(toRepoRelativePosix(projectPath, dataFile.file));
    if (route === undefined) {
      throw new RenderCoverageHalt('PAIRING_UNMATCHED_FILE', `${dataFile.file} is not named by any .page-map.json entry`);
    }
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
