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
const sdControlledReportPath = path.join(
  repoRoot,
  'integrations',
  'tests',
  'fixtures',
  'seo-spider',
  'sd-controlled',
  'structured_data_error_report.csv'
);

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

    expect(skill).toContain('scope: setup');
    expect(skill).toContain('scope: crawl');
    expect(skill).toContain('bun run integration seo-spider doctor');
    expect(skill).toContain('bun run integration seo-spider pull --url <target>');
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

  test('ingest preserves the original handled finding contract and extends it additively', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');

    expect(ingest).toContain('Preserve the current handled facts for HTTP status, title, meta description, H1, canonicals, directives, missing alt text, and inlink counts.');
    expect(ingest).toContain('Extend that model with additive findings grouped by `category`.');
    expect(ingest).toContain('Write `findings.json` to `[deliverable_dir]/findings.json`.');
    expect(ingest).toContain('Artifact discovery is manifest-first with raw-directory fallback');
  });

  test('ingest and triage keep conditional export gaps and classification gaps visible', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(ingest).toContain('Emit `data_not_available` when these handlers are absent: `structured-data`, `content`, `pagination`, `hreflang`, `javascript`.');
    expect(ingest).toContain('Every emitted `category` must be covered by triage severity and fixability rules.');
    expect(triage).toContain('Build a `Data Gaps` section from `data_not_available` findings');
    expect(triage).toContain('emit a visible `unclassified-finding` defect marker in the remediation plan');
  });

  test('ingest gates structured-data findings on extraction capture evidence', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');

    expect(ingest).toContain('read `manifest.structured_data_extraction`; treat absent or unknown values as `not_captured`');
    expect(ingest).toContain('handler `structured-data`, reason `structured-data extraction not captured`');
    expect(ingest).toContain('then skip the `structured-data` summary handler for that file');
    expect(ingest).toContain('When `manifest.structured_data_extraction` is `enabled`');
    expect(ingest).toContain('populated rows emit `structured-data-summary`');
    expect(ingest).toContain('a genuinely empty export may emit the legitimate confirmed-zero coverage note');
  });

  test('ingest discovers crawl-root run artifacts and never treats run metadata as an export', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(ingest).toContain('### Run Artifacts');
    expect(ingest).toContain('Handler | File | Shape | Output Categories | Extraction Notes');
    expect(ingest).toContain('provenance.json');
    expect(ingest).toContain('manifest.json');
    expect(ingest).toContain('never handler candidates');
    expect(ingest).toContain('Read each crawl-root file listed in the Run Artifacts table');
    expect(triage).toContain('Run Artifacts table');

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

    expect(ingest).toContain('lab');
    expect(ingest).toContain('field');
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

  test('the audit crawl ranks pagespeed right after the collect step', () => {
    const crawlDoc = fs.readFileSync(crawlPhasePath, 'utf8');
    const collectIndex = crawlDoc.indexOf('bun run integration pagespeed collect');
    const rankIndex = crawlDoc.indexOf('rank-pagespeed.ts');
    expect(collectIndex).toBeGreaterThan(-1);
    expect(rankIndex).toBeGreaterThan(collectIndex);
    expect(crawlDoc).toContain('bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts');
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
    for (const field of ['`band`', '`source`', '`metric`', '`value`', '`unit`']) {
      expect(row).toContain(field);
    }
    expect(row).not.toContain('severity');
  });

  test('triage maps pagespeed bands to severities and restates no threshold numbers', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');
    const severitySection = triage.match(/## Severity Table[\s\S]*?## Fixability Table/)![0];
    const rows = severitySection.split(/\r?\n/).filter((line) => line.startsWith('| `pagespeed`'));
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows.some((line) => line.includes('poor') && line.includes('`error`'))).toBe(true);
    expect(rows.some((line) => /needs.?improvement/i.test(line) && line.includes('`warning`'))).toBe(true);
    expect(rows.some((line) => line.includes('good') && line.includes('`info`'))).toBe(true);
    for (const line of rows) {
      expect(line).toContain('rank-pagespeed.ts');
      expect(line).toContain('cwv-thresholds.yaml');
      expect(line).not.toMatch(/2500|4000|0\.1|0\.25|\b200\b|\b500\b/);
    }
    expect(triage).toContain('| `pagespeed` | clear engineering optimization already understood | `review-needed` |');
  });

  test('triage preserves severity expectations for the previously handled finding types', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(triage).toContain('| `http-status` | status code in `4xx` or `5xx` | `error` |');
    expect(triage).toContain('| `page-title` | missing, duplicate, too short, too long, or empty | `warning` |');
    expect(triage).toContain('| `directives` | accidental `noindex`, contradictory directives, or noindex plus sitemap/canonical conflict | `error` |');
    expect(triage).toContain('| `image-alt` | missing alt text | `warning` |');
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
    expect(row).toContain('extract-schema-values');
    expect(row).toMatch(/no findings|emits no findings|no findings of its own/i);
  });

  test('ingest allows the schema-review category and triage classifies it review-needed', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    expect(ingest).toContain('`schema-review`');

    const triage = fs.readFileSync(triagePath, 'utf8');
    const reviewRows = triage.split(/\r?\n/).filter((line) => line.includes('`schema-review`'));
    expect(reviewRows.some((line) => line.includes('`warning`')), 'schema-review flag findings need warning severity').toBe(true);
    expect(reviewRows.some((line) => line.includes('`info`')), 'schema-review unplaced-row findings need info severity').toBe(true);
    expect(reviewRows.some((line) => line.includes('`review-needed`')), 'schema-review needs review-needed fixability').toBe(true);
    for (const line of reviewRows) {
      expect(line).not.toMatch(/violation|manual action/i);
    }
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

  test('the confirmed-zero note is gated on real summary zero rows, not an absent or empty file', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    expect(ingest).toMatch(/structured-data extraction not captured/);
    expect(ingest).toMatch(/Total Types/);
    expect(ingest).toMatch(/confirmed-zero|confirmed zero/);
  });

  test('triage matches the recorded Issue Severity values case-insensitively', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');
    const detailRows = triage.split(/\r?\n/).filter((line) => line.includes('`structured-data-detail`'));
    expect(detailRows.some((line) => /error/i.test(line) && line.includes('`error`'))).toBe(true);
    expect(detailRows.some((line) => /warning/i.test(line) && line.includes('`info`'))).toBe(true);
    expect(triage).toMatch(/any case|case-insensitive|without regard to case/i);
  });

  test('every documented ingest category is classified in triage without runtime gaps', () => {
    const ingest = fs.readFileSync(ingestPath, 'utf8');
    const triage = fs.readFileSync(triagePath, 'utf8');

    const allowedMatch = ingest.match(/## Output Coverage Rules[\s\S]*?Allowed category set for this subroutine:\s*([\s\S]*?)[\r\n]+## Output/);
    expect(allowedMatch).not.toBeNull();

    const ingestCategories = [...allowedMatch![1].matchAll(/`([^`]+)`/g)].map((match) => match[1]).sort();
    const severitySection = triage.match(/## Severity Table[\s\S]*?## Fixability Table/);
    const fixabilitySection = triage.match(/## Fixability Table[\s\S]*?## Crawl Budget Impact Rules/);

    expect(severitySection).not.toBeNull();
    expect(fixabilitySection).not.toBeNull();

    const parseTableCategories = (section: string): string[] =>
      [...section.matchAll(/^\| `([^`]+)` \|/gm)].map((match) => match[1]);

    const severityCategories = new Set(parseTableCategories(severitySection![0]));
    const fixabilityCategories = new Set(parseTableCategories(fixabilitySection![0]));

    expect(ingestCategories.filter((category) => !severityCategories.has(category))).toEqual([]);
    expect(ingestCategories.filter((category) => !fixabilityCategories.has(category))).toEqual([]);
  });
});
