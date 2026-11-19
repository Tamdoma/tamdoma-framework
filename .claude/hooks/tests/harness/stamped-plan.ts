// Writes the page plan the stamp makes from an IA tree: one entry per tree route, stamped by stamp-page-plan.ts.
import * as fs from 'fs';
import { parseIaRows } from '../../../skills/arch-create-ia/scripts/ia-tree';
import { stampPlan } from '../../../skills/arch-create-ia/scripts/stamp-page-plan';
import { toYaml } from '../../../skills/arch-research-keywords/scripts/keyword-research';

export function writeStampedPlan(iaText: string, file: string): string {
  const routes: { route: string }[] = [...new Set(parseIaRows(iaText).map((row) => row.route))].map((route: string) => ({ route }));
  fs.writeFileSync(file, toYaml(stampPlan(iaText, { routes }, [])));
  return file;
}
