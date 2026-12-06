import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'bun:test';
import { getSkillByName } from '../../.claude/hooks/infrastructure/skill-registry';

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

    const routes = getSkillByName('test-audit-technical-seo')?.routes;
    expect(routes?.setup).toEqual(['phases/whole-skill-setup']);
    expect(routes?.crawl).toEqual(['phases/whole-skill-crawl']);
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

  // pagespeed-rank-preflight D3: ranking moved into
  // check-ingest-input-completeness.ts; the crawl doc must not teach a
  // skippable second rank step.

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
});
