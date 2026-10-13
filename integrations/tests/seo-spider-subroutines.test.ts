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

    expect(ingest).toContain('Emit `data_not_available` when these handlers are absent: `structured-data`, `content`, `pagination`, `hreflang`, `javascript`, `pagespeed`.');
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
    expect(tableRows).toEqual([]);
  });

  test('triage preserves severity expectations for the previously handled finding types', () => {
    const triage = fs.readFileSync(triagePath, 'utf8');

    expect(triage).toContain('| `http-status` | status code in `4xx` or `5xx` | `error` |');
    expect(triage).toContain('| `page-title` | missing, duplicate, too short, too long, or empty | `warning` |');
    expect(triage).toContain('| `directives` | accidental `noindex`, contradictory directives, or noindex plus sitemap/canonical conflict | `error` |');
    expect(triage).toContain('| `image-alt` | missing alt text | `warning` |');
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
