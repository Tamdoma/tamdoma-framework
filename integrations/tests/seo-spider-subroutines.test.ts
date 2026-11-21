import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'bun:test';

const repoRoot = process.cwd();
const ingestPath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'test-audit-technical-seo',
  'subroutines',
  'validation',
  'spider-findings-ingest.md'
);
const triagePath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'test-audit-technical-seo',
  'subroutines',
  'validation',
  'spider-findings-triage.md'
);
const crawlPhasePath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'test-audit-technical-seo',
  'subroutines',
  'phases',
  'whole-skill-crawl.md'
);
const guidePath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'test-audit-technical-seo',
  'libraries',
  'on-page-elements-guide.md'
);
const sdControlledReportPath = path.join(
  repoRoot,
  'integrations',
  'tests',
  'fixtures',
  'seo-spider',
  'sd-controlled',
  'structured_data_error_report.csv'
);

const RULE_TABLE_START = '## Rule Table';
const RULE_TABLE_END = '## Crawl Budget Impact Rules';
const VALID_SEVERITIES = new Set(['error', 'warning', 'info']);
const VALID_FIXABILITIES = new Set(['auto-fixable', 'review-needed', 'external']);

interface RuleRow {
  line: string;
  category: string;
  pattern: string;
  severity: string;
  fixability: string;
  guidance: string;
}

// Data rows carry a backticked category in cell 0; the header and separator
// rows are skipped by that shape.
const ruleTableRows = (triage: string): RuleRow[] => {
  const section = triage.match(/## Rule Table[\s\S]*?## Crawl Budget Impact Rules/);
  if (section === null) return [];
  return section[0]
    .split(/\r?\n/)
    .filter((line) => /^\| `[^`]+` \|/.test(line))
    .map((line) => {
      const cells = line
        .slice(1)
        .split('|')
        .map((cell) => cell.trim());
      if (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
      const unquote = (cell: string): string => cell.replace(/^`|`$/g, '');
      return {
        line,
        category: unquote(cells[0] ?? ''),
        pattern: cells[1] ?? '',
        severity: unquote(cells[2] ?? ''),
        fixability: unquote(cells[3] ?? ''),
        guidance: cells[4] ?? '',
      };
    });
};

describe('seo-spider blueprint and subroutine contracts', () => {
  test('seo workspace blueprint wires the new analysis subroutines', () => {
    const blueprint = fs.readFileSync(
      path.join(repoRoot, '.claude', 'workspaces', 'seo', 'blueprints', 'technical-seo-audit.md'),
      'utf8'
    );
    expect(blueprint).toContain('validation/spider-findings-ingest');
    expect(blueprint).toContain('validation/spider-findings-triage');
    expect(blueprint).toContain('workspace_package: seo');
  });

  test('ingest and triage subroutines declare the expected deliverables', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(ingest).toContain('findings.json');
    expect(ingest).toContain('ownership: shared');
    expect(triage).toContain('remediation-plan.md');
    expect(triage).toContain('ownership: shared');
    expect(triage).toContain('path: "[deliverable_dir]"');
    expect(triage).toContain('metadata_boundary: true');
    expect(triage).toContain('/.spec/shared/deliverables/seo/technical-seo-audit/');
  });

  test('technical SEO skill defines the setup and crawl scopes used by the seo blueprint', () => {
    const skill = fs.readFileSync(
      path.join(repoRoot, '.claude', 'skills', 'test-audit-technical-seo', 'SKILL.md'),
      'utf8'
    );
    const setup = fs.readFileSync(
      path.join(repoRoot, '.claude', 'skills', 'test-audit-technical-seo', 'subroutines', 'phases', 'whole-skill-setup.md'),
      'utf8'
    );
    const blueprint = fs.readFileSync(
      path.join(repoRoot, '.claude', 'workspaces', 'seo', 'blueprints', 'technical-seo-audit.md'),
      'utf8'
    );

    expect(skill).toContain('scope: setup');
    expect(skill).toContain('scope: crawl');
    const commandBlock = skill
      .split('SEO Spider setup and crawl commands:')[1]
      .split('```bash')[1]
      .split('```')[0];
    expect(commandBlock).toContain('bun run integration seo-spider doctor');
    expect(commandBlock).toContain('bun run integration pagespeed doctor');
    expect(commandBlock).toContain('bun run integration seo-spider pull --url <target>');

    const setupStep = setup.split('### S1. Run Doctor First')[1].split(/\n### /)[0];
    expect(setupStep).toContain('bun run integration seo-spider doctor');
    expect(setupStep).toContain('bun run integration pagespeed doctor');

    const preflightIntent = blueprint.split('### seo-spider-preflight')[1].split(/\n### /)[0];
    expect(preflightIntent).toContain('bun run integration pagespeed doctor');
  });

  test('existing validation subroutines remain available alongside the spider additions', () => {
    const skill = fs.readFileSync(
      path.join(repoRoot, '.claude', 'skills', 'test-audit-technical-seo', 'SKILL.md'),
      'utf8'
    );

    expect(skill).toContain('validation/crawling-analysis');
    expect(skill).toContain('validation/security-audit');
    expect(skill).toContain('validation/spider-findings-ingest');
    expect(skill).toContain('validation/spider-findings-triage');
  });

  test('ingest writes category-grouped findings to deliverable findings.json', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');

    expect(ingest).toContain('`category`');
    expect(ingest).toContain('[deliverable_dir]/findings.json');
  });

  test('ingest and triage keep conditional export gaps and classification gaps visible', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(ingest).toContain('data_not_available');
    expect(ingest).toContain('`category`');
    expect(triage).toContain('data_not_available');
    expect(triage).toContain('`Data Gaps`');
    expect(triage).toContain('`unclassified-finding`');
  });

  test('ingest gates structured-data findings on extraction capture evidence', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');

    expect(ingest).toContain('manifest.structured_data_extraction');
    expect(ingest).toContain('not_captured');
    expect(ingest).toContain('structured-data extraction not captured');
    expect(ingest).toContain('enabled');
    expect(ingest).toContain('structured-data-summary');
  });

  test('ingest discovers crawl-root run artifacts and never treats run metadata as an export', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(ingest).toContain('### Run Artifacts');
    // ingest-runner: Extraction Notes is cut; the table is five columns.
    expect(ingest).toContain('Handler | File | Export Selector | Shape | Output Categories');
    expect(ingest).not.toContain('Extraction Notes');
    expect(ingest).toContain('provenance.json');
    expect(ingest).toContain('manifest.json');

    const runArtifactsSection = ingest.split('### Run Artifacts')[1].split(/\n## /)[0];
    const tableRows = runArtifactsSection
      .split(/\r?\n/)
      .filter((line) => line.trim().startsWith('|') && !/^\|[-\s|]+$/.test(line.trim()) && !line.includes('Handler | File'));
    expect(tableRows).toHaveLength(2);
    const pagespeedRow = tableRows.find((row) => row.includes('pagespeed-ranked.json'));
    expect(pagespeedRow, 'Run Artifacts keeps the pagespeed row').toBeDefined();
    expect(pagespeedRow).toContain('`pagespeed`');
    expect(pagespeedRow).toContain('site-wide');
    const schemaValuesRow = tableRows.find((row) => row.includes('schema-values.json'));
    expect(schemaValuesRow, 'Run Artifacts gains the schema-values row').toBeDefined();
    expect(schemaValuesRow).toContain('schema-review');

    const tabExportsSection = ingest.split('### Tab Exports')[1].split(/\n### /)[0];
    expect(tabExportsSection).not.toContain('pagespeed_all');
  });

  test('whole-skill-crawl runs pagespeed collect with the pull run id after the artifact check', () => {
    const crawlDoc = fs.readFileSync(
      path.join(
        repoRoot,
        '.claude',
        'skills',
        'test-audit-technical-seo',
        'subroutines',
        'phases',
        'whole-skill-crawl.md'
      ),
      'utf8'
    );

    const collectIndex = crawlDoc.indexOf('bun run integration pagespeed collect');
    expect(collectIndex).toBeGreaterThan(-1);
    const verifyIndex = crawlDoc.indexOf('manifest.json');
    expect(verifyIndex).toBeGreaterThan(-1);
    expect(collectIndex).toBeGreaterThan(verifyIndex);
    expect(crawlDoc).toContain('--site <site-slug>');
    expect(crawlDoc).toContain('--run');
    expect(crawlDoc).toMatch(/run[ -]?id/i);
  });

  // pagespeed-rank-preflight D3: ranking moved into
  // check-ingest-input-completeness.ts; the crawl doc must not teach a
  // skippable second rank step.
  test('the audit crawl no longer directs a separate pagespeed rank step', () => {
    const crawlDoc = fs.readFileSync(crawlPhasePath, 'utf8');
    const collectIndex = crawlDoc.indexOf('bun run integration pagespeed collect');
    expect(collectIndex).toBeGreaterThan(-1);
    expect(crawlDoc.indexOf('rank-pagespeed.ts')).toBe(-1);
    expect(crawlDoc).toMatch(/crawls[/<]/);
  });

  test('ingest reads pagespeed-ranked.json and carries band plus source into findings', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const runArtifactsSection = ingest.split('### Run Artifacts')[1].split(/\n## /)[0];
    const row = runArtifactsSection
      .split(/\r?\n/)
      .find((line) => line.includes('`pagespeed`'));
    expect(row).toBeDefined();
    expect(row).toContain('pagespeed-ranked.json');
    for (const field of ['`band`', '`source`']) {
      expect(row).toContain(field);
    }
    expect(row).not.toContain('severity');
  });

  test('triage maps pagespeed bands to severities and restates no threshold numbers', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');
    const ruleSection = triage.match(/## Rule Table[\s\S]*?## Crawl Budget Impact Rules/)![0];
    const rows = ruleSection.split(/\r?\n/).filter((line) => line.startsWith('| `pagespeed`'));
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows.some((line) => line.includes('poor') && line.includes('`error`'))).toBe(true);
    expect(rows.some((line) => /needs.?improvement/i.test(line) && line.includes('`warning`'))).toBe(true);
    expect(rows.some((line) => line.includes('good') && line.includes('`info`'))).toBe(true);
    for (const line of rows) {
      expect(line).toContain('rank-pagespeed.ts');
      expect(line).toContain('cwv-thresholds.yaml');
      expect(line).not.toMatch(/2500|4000|0\.1|0\.25|\b200\b|\b500\b/);
    }
  });

  test('the audit crawl step selects the approved technical-audit-v1 profile', () => {
    const crawl = fs.readFileSync(crawlPhasePath, 'utf8');
    expect(crawl).toContain('seo-spider pull --url <target> --config technical-audit-v1');
  });

  test('the audit crawl runs extract-schema-values after verification when extraction is enabled', () => {
    const crawl = fs.readFileSync(crawlPhasePath, 'utf8');
    expect(crawl).toContain('extract-schema-values.ts');
    expect(crawl).toContain('enabled');
    expect(crawl).toContain('seo/<site-slug>/crawls/<timestamp>');
  });

  test('the contains export is registered as the extract-schema-values input, not a findings handler', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const bulkSection = ingest.split('### Bulk Exports')[1].split(/\n## |\n### /)[0];
    const row = bulkSection
      .split(/\r?\n/)
      .find((line) => line.includes('contains_structured_data_detailed_report'));
    expect(row, 'Bulk Exports must name contains_structured_data_detailed_report so it is never an unrecognized-export').toBeDefined();
    // ingest-runner: recognized no-op row — its file feeds extract-schema-values
    // upstream; the row itself emits nothing.
    expect(row).toContain('`schema-values-input`');
    expect(row).toContain('none');
    const crawl = fs.readFileSync(crawlPhasePath, 'utf8');
    expect(crawl).toContain('extract-schema-values.ts');
  });

  test('ingest allows the schema-review category and triage classifies it review-needed', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    expect(ingest).toContain('`schema-review`');

    const triage = fs.readFileSync(triagePath, 'utf8');
    const reviewRows = triage.split(/\r?\n/).filter((line) => line.includes('`schema-review`'));
    expect(reviewRows.some((line) => line.includes('`warning`')), 'schema-review flag findings need warning severity').toBe(true);
    expect(reviewRows.some((line) => line.includes('`info`')), 'schema-review unplaced-row findings need info severity').toBe(true);
    expect(reviewRows.some((line) => line.includes('`review-needed`')), 'schema-review needs review-needed fixability').toBe(true);
  });

  test('the structured-data-detail ingest contract names every recorded validation-report column', () => {
    const header = fs
      .readFileSync(sdControlledReportPath, 'utf8')
      .split(/\r?\n/, 1)[0]
      .replace(/^\uFEFF/, '');
    const recordedColumns = header.split(',').map((entry) => entry.trim().replace(/^"|"$/g, ''));

    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const detailRow = ingest.split(/\r?\n/).find((line) => line.startsWith('| `structured-data-detail`'));
    expect(detailRow).toBeDefined();
    for (const column of ['Address', 'Issue Severity', 'Issue Message']) {
      expect(recordedColumns).toContain(column);
      expect(detailRow).toContain(`\`${column}\``);
    }
    for (const column of ['Name', 'Format', 'Validation Type']) {
      expect(recordedColumns).toContain(column);
      expect(detailRow).toContain(`\`${column}\``);
    }
    expect(detailRow).toContain('structured_data_error_report');
  });

  test('the structured-data summary contract names the Total Types column', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    expect(ingest).toContain('`Total Types`');
  });

  test('triage maps recorded Issue Severity values to severity and fixability', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');
    const detailRows = triage.split(/\r?\n/).filter((line) => line.includes('`structured-data-detail`'));
    expect(detailRows.some((line) => /error/i.test(line) && line.includes('`error`'))).toBe(true);
    expect(detailRows.some((line) => /warning/i.test(line) && line.includes('`info`'))).toBe(true);
  });

  test('every documented ingest category is classified in the merged rule table without runtime gaps', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    const allowedMatch = ingest.match(/## Output Coverage Rules[\s\S]*?Allowed category set for this subroutine:\s*([\s\S]*?)[\r\n]+## Output/);
    expect(allowedMatch).not.toBeNull();

    const ingestCategories = [...allowedMatch![1].matchAll(/`([^`]+)`/g)].map((match) => match[1]).sort();
    const ruleCategories = new Set(ruleTableRows(triage).map((row) => row.category));

    expect(ingestCategories.filter((category) => !ruleCategories.has(category))).toEqual([]);
  });

  test('triage has one rule table where every row carries exactly one valid severity and fixability', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(triage).toContain(RULE_TABLE_START);
    expect(triage).not.toContain('## Severity Table');
    expect(triage).not.toContain('## Fixability Table');

    const rows = ruleTableRows(triage);
    expect(rows.length, 'the rule table keeps the classified rows').toBeGreaterThanOrEqual(40);
    for (const row of rows) {
      expect(
        VALID_SEVERITIES.has(row.severity),
        `row for ${row.category} carries one valid severity, got ${JSON.stringify(row.severity)}`,
      ).toBe(true);
      expect(
        VALID_FIXABILITIES.has(row.fixability),
        `row for ${row.category} carries one valid fixability, got ${JSON.stringify(row.fixability)}`,
      ).toBe(true);
      expect(row.category).not.toBe('');
    }
    expect(
      rows.some((row) => row.category === 'unclassified-finding'),
      'the unclassified-finding defect row stays classified',
    ).toBe(true);

    const safetySection = triage.match(/## Runtime Safety Rule[\s\S]*?(\n## |$)/);
    expect(safetySection).not.toBeNull();
    expect(safetySection![0]).toContain('unclassified-finding');

    const processSection = triage.match(/## Process[\s\S]*?(\n## )/);
    expect(processSection).not.toBeNull();
    expect(processSection![0]).toContain('Rule Table');
    expect(processSection![0]).not.toMatch(/severity table|fixability table/i);
    expect(
      triage.includes('one plan item under `sitemap-membership`'),
      'the sitemap-orphan collapse rule appears in Process and Validation',
    ).toBe(true);
  });

  test('soft 404 and nofollow observations retain review-needed fixability', () => {
    const rows: RuleRow[] = ruleTableRows(fs.readFileSync(triagePath, 'utf8'));
    const cases: readonly { category: string; pattern: RegExp; severity: string }[] = [
      { category: 'content-quality', pattern: /soft[ -]404/i, severity: 'error' },
      { category: 'directives', pattern: /nofollow/i, severity: 'info' },
    ];
    for (const { category, pattern, severity } of cases) {
      const matches: RuleRow[] = rows.filter((row) => row.category === category && pattern.test(row.pattern));
      expect(matches.length).toBeGreaterThan(0);
      for (const row of matches) {
        expect(row.severity).toBe(severity);
        expect(row.fixability).toBe('review-needed');
      }
    }
  });

  test('a sitemap-only orphan indexable URL is one warning sitemap-membership item', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    const sitemapRows = ruleTableRows(triage).filter((row) => row.category === 'sitemap-membership');
    const orphanRows = sitemapRows.filter((row) => /orphan|only (found )?in (the )?sitemap/i.test(row.pattern));
    expect(orphanRows.length, 'a sitemap-only orphan row exists in the rule table').toBeGreaterThanOrEqual(1);
    for (const row of orphanRows) {
      expect(row.severity).toBe('warning');
    }
    const fixabilities = new Set(orphanRows.map((row) => row.fixability));
    expect(fixabilities.has('auto-fixable'), 'known-destination linking is auto-fixable like the inlinks orphan rows').toBe(true);
    expect(fixabilities.has('review-needed'), 'linking strategy is review-needed like the inlinks orphan rows').toBe(true);
    const guidance = orphanRows.map((row) => row.guidance).join(' ');
    expect(guidance).toMatch(/internal link/i);
    expect(guidance).toMatch(/sitemap/i);

    // ingest-runner: the sitemaps row is a no-op (Output Categories `none`);
    // orphan facts come only from the mapper.
    const sitemapsRow = ingest
      .split(/\r?\n/)
      .find((line) => line.startsWith('| `sitemaps`'));
    expect(sitemapsRow).toBeDefined();
    expect(sitemapsRow).toContain('`none`');
    expect(ingest).toContain('sitemap_only_orphan');

    // sitemap-membership-mapper: the mapper, not the sitemaps handler, is the
    // named producer of sitemap-membership facts, reading the link export.
    expect(ingest).toContain('map-sitemap-membership.ts');
    expect(ingest).toMatch(/all_inlinks|links_all_inlinks/);
  });

  test('meta-description lengths of 70 to 160 characters are the rule-table bounds', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');
    const guide = fs.readFileSync(guidePath, 'utf8');

    const metaRows = ruleTableRows(triage).filter((row) => row.category === 'meta-description');
    const lengthRows = metaRows.filter((row) => /too long|too short/i.test(row.pattern));
    expect(lengthRows.length, 'the rule table names too-long and too-short description patterns').toBeGreaterThanOrEqual(1);
    const longRow = lengthRows.find((row) => /too long/i.test(row.pattern));
    const shortRow = lengthRows.find((row) => /too short/i.test(row.pattern));
    expect(longRow?.pattern).toMatch(/160/);
    expect(shortRow?.pattern).toMatch(/70/);
    for (const row of lengthRows) {
      expect(row.severity).toBe('warning');
      expect(row.fixability).toBe('review-needed');
    }
    const lengthText = lengthRows.map((row) => `${row.pattern} ${row.guidance}`).join(' ');
    expect(lengthText).toContain('on-page-elements-guide.md');
    expect(lengthText).toMatch(/crawler[^\n]{0,120}not the rule|not the rule[^\n]{0,120}crawler/i);

    const metaDescriptionRow = ingest
      .split(/\r?\n/)
      .find((line) => line.startsWith('| `meta-description`'));
    expect(metaDescriptionRow).toBeDefined();
    expect(metaDescriptionRow).toContain('`Meta Description 1 Length`');
    expect(metaDescriptionRow).toContain('`Meta Description 1 Pixel Width`');
    expect(metaDescriptionRow).not.toMatch(/too long|too short/i);

    const guideSection = guide.match(/## Meta Descriptions[\s\S]*?(\n## |$)/);
    expect(guideSection).not.toBeNull();
    expect(guideSection![0]).not.toContain('155');
    expect(guideSection![0]).toMatch(/[Oo]ver 160/);
    expect(guideSection![0]).toMatch(/70/);
  });

  // healthy-inventory-rules criterion 1: the page-title inventory and
  // too-short/too-long rows carry the guide's Title Tags "Character Limits"
  // bounds, read from the guide itself so a one-file bound edit on either
  // side turns this case red.
  test('page-title lengths match the guide Title Tags Character Limits bounds', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');
    const guide = fs.readFileSync(guidePath, 'utf8');

    const titleSection = guide.match(/## Title Tags[\s\S]*?(\n## |$)/);
    expect(titleSection).not.toBeNull();
    const limitsSection = titleSection![0].match(/### Character Limits[\s\S]*?(\n### |\n## |$)/);
    expect(limitsSection).not.toBeNull();
    const shortBound = limitsSection![0].match(/[Tt]oo short[^\n]*?(\d+)/)?.[1];
    const longBound = limitsSection![0].match(/[Tt]oo long[^\n]*?(\d+)/)?.[1];
    expect(shortBound, 'the guide names a too-short title bound').toBeDefined();
    expect(longBound, 'the guide names a too-long title bound').toBeDefined();

    const titleRows = ruleTableRows(triage).filter((row) => row.category === 'page-title');
    const lengthRow = titleRows.find((row) => /too short|too long/i.test(row.pattern));
    expect(lengthRow, 'a page-title length row exists').toBeDefined();
    expect(lengthRow!.severity).toBe('warning');
    expect(lengthRow!.fixability).toBe('review-needed');
    const inventoryRow = titleRows.find((row) => row.severity === 'info');
    expect(inventoryRow, 'a page-title inventory row exists').toBeDefined();
    expect(inventoryRow!.fixability).toBe('external');
    // review-B F1: the bounds are compared at the positions that define
    // them, so a bound edit in either row fails even when the guide's
    // numbers survive elsewhere in the row text.
    expect(`${lengthRow!.pattern} ${lengthRow!.guidance}`).toContain('on-page-elements-guide.md');
    expect(`${inventoryRow!.pattern} ${inventoryRow!.guidance}`).toContain('on-page-elements-guide.md');
    const lengthUnder = lengthRow!.pattern.match(/[Uu]nder\s*`?[^|`]*?(\d+)/)?.[1];
    const lengthOver = lengthRow!.pattern.match(/[Oo]ver\s*`?[^|`]*?(\d+)/)?.[1];
    expect(lengthUnder, 'the length row names an under bound').toBeDefined();
    expect(lengthOver, 'the length row names an over bound').toBeDefined();
    expect(lengthUnder).toBe(shortBound);
    expect(lengthOver).toBe(longBound);
    const invBounds = [...`${inventoryRow!.pattern} ${inventoryRow!.guidance}`.matchAll(/(\d+)/g)].map((m) => m[1]);
    expect(invBounds).toContain(shortBound);
    expect(invBounds).toContain(longBound);
  });
});
