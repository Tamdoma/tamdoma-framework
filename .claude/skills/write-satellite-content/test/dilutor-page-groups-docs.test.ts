import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

// dilutor-page-groups criterion 6 literal pins: the doc surfaces the code
// drives name the group rule's own terms (`slugs`, the group, the four halt
// counts, the remedy split). Only words that must run literally as written
// are pinned; doc wording is review-judged, not grepped for style.

const SKILL = path.resolve(__dirname, '..');
const WORKSPACES = path.resolve(__dirname, '../../../workspaces');
const read = (rel: string): string => fs.readFileSync(rel, 'utf8');

describe('dilutor page groups documentation', () => {
  test('dilutor-choice.md states the group rule for the choice unit', () => {
    const doc = read(path.join(SKILL, 'subroutines/units/dilutor-choice.md'));
    // The unit resolves one idea's declared group: slugs and judged_sources
    // must name the group.
    expect(doc).toContain('slugs');
    expect(doc).toContain('judged_sources');
    expect(doc).toMatch(/group/i);
  });

  // finding-remedy-records: the swap-scope rule survives as mechanics in
  // the shared procedure — a swap repair applies only when the idea's
  // outcome.slugs names this page (the group's membership list).
  test('the shared repair procedure scopes swap repairs to the group naming the page', () => {
    const doc = read(path.join(SKILL, 'subroutines/shared/repair-page-procedure.md'));
    expect(doc).toContain('dilutor_refresh');
    expect(doc).toContain('outcome.slugs');
  });

  test('runbook rebalance_dilutors names page groups and limits the fit-refresh remedy', () => {
    const doc = read(path.join(WORKSPACES, 'seo/satellite-network/runbook.md'));
    const entry = doc.split('\n').find((line) => line.includes('rebalance_dilutors'));
    expect(entry, 'runbook entry missing').toBeDefined();
    expect(entry!).toMatch(/group/i);
    // The remedy recommends a fit refresh only for a page-level shortage:
    // the eligible_on_citing_pages count is what calls for widening fit.
    expect(entry!).toContain('eligible_on_citing_pages');
    expect(entry!).toContain('REBALANCE_NO_CANDIDATES');
  });

  test('runbook predeploy_dilutor_swap names the group rule', () => {
    const doc = read(path.join(WORKSPACES, 'seo/satellite-network/runbook.md'));
    const entry = doc.split('\n').find((line) => line.includes('predeploy_dilutor_swap'));
    expect(entry, 'runbook entry missing').toBeDefined();
    expect(entry!).toMatch(/group/i);
  });
});
