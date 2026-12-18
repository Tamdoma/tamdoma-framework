import * as fs from 'fs';
import { parseIaRows } from './ia-tree';

export { IaTreeError } from './ia-tree';

export function readIaRoutes(iaPath: string | null | undefined): string[] {
  if (!iaPath || iaPath === '-' || !fs.existsSync(iaPath)) return [];
  return parseIaRows(fs.readFileSync(iaPath, 'utf8')).map((row) => row.route);
}
