#!/usr/bin/env bun

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { load } from 'js-yaml';
import { runContentQuality, type ContentQualityHandoff } from '../scripts/content-quality-core';
import { buildSpecIndex, validateContentDepth, type ContentOrigin, type UnitSpec } from '../scripts/content-depth-core';
import { deriveSourceRecordKey, generateAllowedSurfaceForms, type EvidenceRecord } from '../scripts/proper-noun-core';
import { loadRules } from '../../_shared/libraries/humanizer-validator/scripts/lib/rule-loader';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

const tempRoot = '.temp/test-content-quality';
const fixtureRoot = '.claude/skills/test-content-quality/test/fixtures';
const sharedEvidenceRoot = join(tempRoot, 'shared-evidence');
const defaultSeoTitle = 'Fixture title';
const defaultMetaDescription = 'Concise fixture meta description.';

function handoff(name: string): ContentQualityHandoff {
  const outputRoot = join(tempRoot, name);
  const contentRoot = join(fixtureRoot, name, 'content');
  const fixtureEvidenceRoot = join(fixtureRoot, name, 'business-data');
  const fixtureUnitSpecsRoot = join(fixtureRoot, name, 'unit-specs');
  mkdirSync(outputRoot, { recursive: true });
  const unitSpecsPath = existsSync(fixtureUnitSpecsRoot) ? fixtureUnitSpecsRoot : writeGeneratedUnitSpecs(join(outputRoot, 'unit-specs'), contentRoot);
  const manifestPath = join(outputRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, unitSpecsPath, contentRoot);
  const inputs: ContentQualityHandoff['inputs'] = {
    content_root: contentRoot,
    proper_noun_evidence_path: existsSync(fixtureEvidenceRoot) ? fixtureEvidenceRoot : sharedEvidenceRoot,
    unit_specs_path: unitSpecsPath,
    manifest_path: manifestPath
  };
  return {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs,
    outputs: {
      log_path: join(outputRoot, 'content-quality.log.json'),
      report_dir: outputRoot
    }
  };
}

function writeHandoff(path: string, value: ContentQualityHandoff): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function writeMarkdownWords(path: string, count: number): void {
  mkdirSync(dirname(path), { recursive: true });
  const body = Array.from({ length: count }, (_, index) => `word${index}`)
    .reduce<string[]>((paragraphs, word, index) => {
      const paragraphIndex = Math.floor(index / 25);
      paragraphs[paragraphIndex] = [paragraphs[paragraphIndex], word].filter(Boolean).join(' ');
      return paragraphs;
    }, [])
    .join('\n\n');
  writeFileSync(path, ['---', 'title: Fixture', '---', '', body].join('\n'));
}

function writeGeneratedManifest(manifestPath: string, specsRoot: string, outputDir: string): void {
  mkdirSync(dirname(manifestPath), { recursive: true });
  const units = readdirSync(specsRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.yaml') && entry.name !== 'internal-links.yaml' && !entry.name.startsWith('_'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => {
      const spec = load(readFileSync(join(specsRoot, entry.name), 'utf8')) as { unit_id: string; unit_type: string; output_relpath: string };
      return [
        `  - unit_id: ${spec.unit_id}`,
        `    unit_type: ${spec.unit_type}`,
        `    path: ${spec.output_relpath}`,
        `    spec_path: ${join(specsRoot, entry.name)}`,
        '    status: complete'
      ].join('\n');
    });
  writeFileSync(manifestPath, [
    'blueprint: fixture-blueprint',
    'project: fixture',
    'skill: write-content',
    'status: complete',
    `total_units: ${units.length}`,
    `output_dir: ${relative(dirname(manifestPath), outputDir) || '.'}`,
    'units:',
    ...units,
    ''
  ].join('\n'));
}

function writeGeneratedUnitSpecs(specsRoot: string, contentRoot: string): string {
  for (const filePath of walkMarkdown(contentRoot)) {
    const outputRelpath = relative(contentRoot, filePath).replace(/\\/g, '/');
    const unitId = outputRelpath.replace(/\.md$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
    writeUnitSpec(join(specsRoot, `${unitId}.yaml`), unitId, unitTypeForOutput(outputRelpath), outputRelpath, null);
  }
  return specsRoot;
}

function walkMarkdown(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return walkMarkdown(path);
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
  }).sort();
}

function unitTypeForOutput(outputRelpath: string): string {
  const [directory] = outputRelpath.split('/');
  const unitTypes: Record<string, string> = {
    'core-pages': 'core-homepage',
    'service-pages': 'service-page',
    'location-pages': 'location-page',
    'solution-pages': 'solution-page',
    'industry-pages': 'industry-page',
    'resource-pages': 'resource-page',
    'case-study-pages': 'case-study-page',
    'pricing-pages': 'core-pricing',
    'product-pages': 'product-page',
    'category-pages': 'category-page',
    'buying-guides': 'buying-guide',
    'comparison-pages': 'comparison-page',
    'commerce-functional': 'commerce-functional'
  };
  return unitTypes[directory] ?? 'legal-page';
}

function writeUnitSpec(path: string, unitId: string, unitType: string, outputRelpath: string, targetWordCount: number | null, description = defaultMetaDescription, title = defaultSeoTitle, voiceUse?: string[]): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, [
    `unit_id: ${unitId}`,
    `unit_type: ${unitType}`,
    `output_relpath: ${outputRelpath}`,
    'inputs:',
    '  seo:',
    `    title: ${JSON.stringify(title)}`,
    `    description: ${JSON.stringify(description)}`,
    ...(voiceUse === undefined ? [] : [
      '  voice:',
      '    vocabulary:',
      `      use: ${JSON.stringify(voiceUse)}`
    ]),
    `  target_word_count: ${targetWordCount === null ? 'null' : targetWordCount}`
  ].join('\n'));
}

function writeUnitSpecWithOrigin(path: string, unitId: string, unitType: string, contentOrigin: ContentOrigin, outputRelpath: string, targetWordCount: number | null, description = defaultMetaDescription, title = defaultSeoTitle, voiceUse?: string[]): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, [
    `unit_id: ${unitId}`,
    `unit_type: ${unitType}`,
    `content_origin: ${contentOrigin}`,
    `output_relpath: ${outputRelpath}`,
    'inputs:',
    '  seo:',
    `    title: ${JSON.stringify(title)}`,
    `    description: ${JSON.stringify(description)}`,
    ...(voiceUse === undefined ? [] : [
      '  voice:',
      '    vocabulary:',
      `      use: ${JSON.stringify(voiceUse)}`
    ]),
    `  target_word_count: ${targetWordCount === null ? 'null' : targetWordCount}`
  ].join('\n'));
}

function expectRun(name: string, status: 'pass' | 'fail', rules: string[]): CaseResult {
  const run = runContentQuality(handoff(name));
  const actualRules = Array.from(new Set(run.violations.map((violation) => violation.rule))).sort();
  const report = readFileSync(run.report_md_path, 'utf8');
  const reportHasShape = report.includes('## Summary')
    && report.includes('Violations by rule')
    && report.includes('## Files')
    && report.includes('Methodology: deterministic validation through humanizer-validator and humanizer-contract');
  const ok = run.status === status && JSON.stringify(actualRules) === JSON.stringify(rules.sort()) && reportHasShape;
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectMetaJargonBodyFixture(): CaseResult {
  const name = 'meta-jargon-body-fail';
  const run = runContentQuality(handoff(name));
  const violations = run.violations.filter((violation) => violation.rule === 'meta-jargon');
  const expected = [
    { term: 'SEO', excerpt: '# seo visibility' },
    { term: 'AEO', excerpt: 'Our AEO process supports discovery.' },
    { term: 'CRO', excerpt: '- CRO planning shapes each decision.' },
    { term: 'SERP', excerpt: '| Reach | SERP review |' },
    { term: 'conversion funnel', excerpt: '[Follow the conversion     funnel](https://example.com/process).' },
    { term: 'E-E-A-T', excerpt: 'E-E-A-T informs the final review.' }
  ];
  const ok = run.status === 'fail'
    && run.violations.length === expected.length
    && violations.length === expected.length
    && expected.every(({ term, excerpt }) => violations.some((violation) => violation.line > 0
      && violation.paragraph_excerpt === excerpt
      && violation.evidence.includes(`prohibited term ${term}; surface body`)));
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectHalt(name: string, code: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof ValidatorHalt && error.code === code) return { name, status: 'pass' };
    throw error;
  }
}

function expectUnreadableEvidenceHalt(): CaseResult {
  const name = 'proper-noun-unreadable-evidence-halt';
  try {
    runContentQuality(handoff(name));
    return { name, status: 'fail' };
  } catch (error) {
    if (!(error instanceof ValidatorHalt)) throw error;
    const message = error.message;
    const evidencePath = join(fixtureRoot, name, 'business-data');
    const ok = error.code === 'MISSING_INPUT'
      && message.includes(evidencePath)
      && message.includes('heading plus bullet key: value fields')
      && message.includes('frontmatter inputs.business.name or inputs.brand.name')
      && message.includes('roster tables with Display Name or Name columns');
    return { name, status: ok ? 'pass' : 'fail' };
  }
}

function expectReportLocation(): CaseResult {
  const contentRoot = join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'report-location');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  const specsRoot = writeGeneratedUnitSpecs(join(tempRoot, 'report-location-unit-specs'), contentRoot);
  const manifestPath = join(tempRoot, 'report-location-manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: 'fixture-report-location',
    inputs: { content_root: contentRoot, proper_noun_evidence_path: sharedEvidenceRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(tempRoot, 'report-location.log.json') }
  });
  const ok = run.status === 'pass'
    && run.report_md_path.includes(join('deliverables', 'testing', 'content-quality', 'report-location', 'report.md'))
    && existsSync(run.report_json_path);
  return { name: 'report-location', status: ok ? 'pass' : 'fail' };
}

function expectCliHaltQuarantine(name: string, code: string): CaseResult {
  const outputRoot = join(tempRoot, name);
  const contentRoot = join(fixtureRoot, name, 'content');
  const specsRoot = writeGeneratedUnitSpecs(join(outputRoot, 'unit-specs'), contentRoot);
  const manifestPath = join(outputRoot, 'manifest.yaml');
  mkdirSync(outputRoot, { recursive: true });
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(tempRoot, `${name}.handoff.json`);
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: { content_root: contentRoot, proper_noun_evidence_path: sharedEvidenceRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: {
      log_path: join(outputRoot, 'content-quality.log.json'),
      report_dir: outputRoot
    }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const quarantines = readdirSync(tempRoot).filter((entry) => entry.startsWith('08-content-quality.failed.'));
  const stderr = new TextDecoder().decode(result.stderr);
  const ok = result.exitCode === 2 && stderr.includes(code) && quarantines.length > 0;
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectCliInvalidHandoffExit(): CaseResult {
  const contentRoot = join(tempRoot, 'invalid-handoff-content');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), 'Clean paragraph.\n');
  const specsRoot = writeGeneratedUnitSpecs(join(tempRoot, 'invalid-handoff-unit-specs'), contentRoot);
  const manifestPath = join(tempRoot, 'invalid-handoff-manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(tempRoot, 'invalid-handoff.handoff.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: 'fixture-invalid-handoff',
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(tempRoot, 'invalid-handoff.log.json') }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const stderr = new TextDecoder().decode(result.stderr);
  const ok = result.exitCode === 2
    && stderr.includes('INVALID_HANDOFF')
    && !stderr.includes('ValidatorHalt:')
    && !stderr.includes('Bun v');
  return { name: 'invalid-handoff-exit', status: ok ? 'pass' : 'fail' };
}

function expectMissingUnitSpecsPathHalt(): CaseResult {
  const root = join(tempRoot, 'missing-unit-specs-path');
  const contentRoot = join(root, 'content');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), 'Clean paragraph.\n');
  const handoffPath = join(root, 'handoff.json');
  mkdirSync(root, { recursive: true });
  writeFileSync(handoffPath, `${JSON.stringify({
    $schema: 'handoff-v1',
    inputs: { content_root: contentRoot },
    outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
  }, null, 2)}\n`);
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const stderr = new TextDecoder().decode(result.stderr);
  const ok = result.exitCode === 2 && stderr.includes('MISSING_INPUT') && stderr.includes('unit_specs_path');
  return { name: 'missing-unit-specs-path-halt', status: ok ? 'pass' : 'fail' };
}

function expectContentDepthCoreFixtures(): CaseResult {
  const root = join(tempRoot, 'content-depth-core');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  const targetPath = join(contentRoot, 'category-pages', 'below-target.md');
  const nullTargetPath = join(contentRoot, 'category-pages', 'null-target.md');
  const abovePath = join(contentRoot, 'category-pages', 'above.md');
  const noSpecPath = join(contentRoot, 'category-pages', 'no-spec.md');
  const noMatchPath = join(contentRoot, 'category-pages', 'no-match.md');
  const outOfScopePath = join(contentRoot, 'misc-pages', 'thin.md');
  writeMarkdownWords(targetPath, 100);
  writeMarkdownWords(nullTargetPath, 100);
  writeMarkdownWords(abovePath, 260);
  writeMarkdownWords(noSpecPath, 100);
  writeMarkdownWords(noMatchPath, 100);
  writeMarkdownWords(outOfScopePath, 5);
  writeUnitSpec(join(specsRoot, 'below-target.yaml'), 'below-target', 'category-page', 'category-pages/below-target.md', 500);
  writeUnitSpec(join(specsRoot, 'null-target.yaml'), 'null-target', 'category-page', 'category-pages/null-target.md', null);
  writeUnitSpec(join(specsRoot, 'unrelated.yaml'), 'unrelated', 'category-page', 'category-pages/unrelated.md', 500);

  const specIndex = buildSpecIndex(specsRoot);
  const belowSpec = specIndex.get('category-pages/below-target.md') ?? null;
  const belowTarget = validateContentDepth(targetPath, contentRoot, specIndex, specsRoot);
  const belowConstant = validateContentDepth(nullTargetPath, contentRoot, specIndex, specsRoot);
  const above = validateContentDepth(abovePath, contentRoot, new Map<string, UnitSpec>());
  const noUnitSpecsPath = validateContentDepth(noSpecPath, contentRoot, new Map<string, UnitSpec>());
  const noSpecMatch = validateContentDepth(noMatchPath, contentRoot, specIndex, specsRoot);
  const outOfScope = validateContentDepth(outOfScopePath, contentRoot, new Map<string, UnitSpec>());
  const ok = belowTarget[0]?.floor_source === 'target_word_count'
    && belowTarget[0]?.effective_floor === 300
    && belowSpec?.content_origin === 'unknown'
    && belowConstant[0]?.floor_fallback_reason === 'null_target_word_count'
    && above.length === 0
    && noUnitSpecsPath[0]?.floor_fallback_reason === 'no_unit_specs_path'
    && noSpecMatch[0]?.floor_fallback_reason === 'no_spec_match'
    && noSpecMatch[0]?.evidence.includes('category-pages/no-match.md')
    && outOfScope.length === 0;
  return { name: 'content-depth-core-fixtures', status: ok ? 'pass' : 'fail' };
}

function expectContentDepthDirectoryInference(): CaseResult {
  const root = join(tempRoot, 'content-depth-directory-inference');
  const contentRoot = join(root, 'content');
  const thinPaths = new Map<string, number>([
    ['core-pages/homepage.md', 840],
    ['core-pages/about.md', 600],
    ['core-pages/contact.md', 420],
    ['core-pages/pricing.md', 600],
    ['service-pages/install.md', 780],
    ['location-pages/chicago.md', 780],
    ['solution-pages/enterprise.md', 1200],
    ['industry-pages/healthcare.md', 960],
    ['resource-pages/blog-retention.md', 900],
    ['case-study-pages/acme.md', 720],
    ['pricing-pages/plans.md', 600],
    ['product-pages/widget.md', 480],
    ['category-pages/widgets.md', 240],
    ['buying-guides/widgets.md', 1800],
    ['comparison-pages/widget-vs-gadget.md', 1500],
    ['commerce-functional/cart.md', 180]
  ]);
  for (const outputRelpath of thinPaths.keys()) writeMarkdownWords(join(contentRoot, outputRelpath), 5);
  writeMarkdownWords(join(contentRoot, 'legal-pages/privacy.md'), 5);

  const advisories = Array.from(thinPaths.entries()).map(([outputRelpath, effectiveFloor]) => {
    const result = validateContentDepth(join(contentRoot, outputRelpath), contentRoot, new Map<string, UnitSpec>());
    return result[0]?.floor_fallback_reason === 'no_unit_specs_path'
      && result[0]?.effective_floor === effectiveFloor
      && result[0]?.evidence.includes(outputRelpath);
  });
  const legalPage = validateContentDepth(join(contentRoot, 'legal-pages/privacy.md'), contentRoot, new Map<string, UnitSpec>());
  const ok = advisories.every(Boolean) && legalPage.length === 0;
  return { name: 'content-depth-directory-inference', status: ok ? 'pass' : 'fail' };
}

function expectAdvisoryRunPass(): CaseResult {
  const root = join(tempRoot, 'content-depth-advisory-run');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'category-pages', 'thin.md'), 100);
  writeUnitSpec(join(specsRoot, 'thin.yaml'), 'thin', 'category-page', 'category-pages/thin.md', 500);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: 'fixture-content-depth-advisory-run',
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
  });
  const report = readFileSync(run.report_md_path, 'utf8');
  const log = JSON.parse(readFileSync(join(root, 'content-quality.log.json'), 'utf8')) as { advisory_count: number };
  const ok = run.status === 'pass'
    && run.violations.length === 0
    && run.advisories.length === 1
    && report.includes('- Total advisories: 1')
    && log.advisory_count === 1;
  return { name: 'content-depth-advisory-run-pass', status: ok ? 'pass' : 'fail' };
}

function expectMissingSpecMatchHalt(): CaseResult {
  const root = join(tempRoot, 'content-depth-no-spec-match');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'category-pages', 'missing.md'), 100);
  writeUnitSpec(join(specsRoot, 'unrelated.yaml'), 'unrelated', 'category-page', 'category-pages/unrelated.md', 500);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  return expectHalt('content-quality-missing-spec-match-halt', 'INVALID_UNIT_SPECS', () => {
    runContentQuality({
      $schema: 'handoff-v1',
      id: 'fixture-content-depth-no-spec-match',
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
    });
  });
}

function expectOutOfScopeThinNoAdvisory(): CaseResult {
  const root = join(tempRoot, 'content-depth-out-of-scope');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'misc-pages', 'thin.md'), 5);
  writeUnitSpec(join(specsRoot, 'thin.yaml'), 'thin', 'legal-page', 'misc-pages/thin.md', null);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: 'fixture-content-depth-out-of-scope',
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
  });
  const ok = run.status === 'pass' && run.advisories.length === 0;
  return { name: 'content-depth-out-of-scope-no-advisory', status: ok ? 'pass' : 'fail' };
}

function expectMetaDescriptionFixtures(): CaseResult {
  const root = join(tempRoot, 'meta-description-fixtures');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  const astral = String.fromCodePoint(0x1f600);
  const cases = [
    { name: 'under', description: 'a'.repeat(150), status: 'pass' as const },
    { name: 'exact', description: 'a'.repeat(160), status: 'pass' as const },
    { name: 'over', description: 'a'.repeat(161), status: 'fail' as const },
    { name: 'astral-exact', description: `${'a'.repeat(159)}${astral}`, status: 'pass' as const }
  ];
  const checks = cases.map((metaCase) => {
    const caseContentRoot = join(contentRoot, metaCase.name);
    const caseSpecsRoot = join(specsRoot, metaCase.name);
    writeMarkdownWords(join(caseContentRoot, 'legal-pages', `${metaCase.name}.md`), 20);
    writeUnitSpec(join(caseSpecsRoot, `${metaCase.name}.yaml`), metaCase.name, 'legal-page', `legal-pages/${metaCase.name}.md`, null, metaCase.description);
    const manifestPath = join(caseSpecsRoot, '..', 'manifest.yaml');
    writeGeneratedManifest(manifestPath, caseSpecsRoot, caseContentRoot);
    const run = runContentQuality({
      $schema: 'handoff-v1',
      id: `fixture-meta-description-${metaCase.name}`,
      inputs: { content_root: caseContentRoot, unit_specs_path: caseSpecsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, `${metaCase.name}.log.json`), report_dir: join(root, metaCase.name, 'report') }
    });
    const rules = run.violations.map((violation) => violation.rule);
    return run.status === metaCase.status
      && (metaCase.status === 'fail' ? rules.includes('meta-description-length') : !rules.includes('meta-description-length'));
  });
  return { name: 'meta-description-fixtures', status: checks.every(Boolean) ? 'pass' : 'fail' };
}

function expectMetaJargonSpecFixtures(): CaseResult {
  const root = join(tempRoot, 'meta-jargon-spec-fixtures');
  const cases = [
    { name: 'title-only', title: 'SEO and SEO services', description: defaultMetaDescription, voiceUse: undefined, status: 'fail' as const, surface: 'inputs.seo.title' },
    { name: 'description-only', title: defaultSeoTitle, description: 'SEO services for growing teams.', voiceUse: undefined, status: 'fail' as const, surface: 'inputs.seo.description' },
    { name: 'exact-override', title: 'SEO services', description: defaultMetaDescription, voiceUse: ['SEO'], status: 'pass' as const, surface: null },
    { name: 'near-override', title: 'SEO services', description: defaultMetaDescription, voiceUse: ['SEO services'], status: 'fail' as const, surface: 'inputs.seo.title' },
    { name: 'other-term', title: 'AEO services', description: defaultMetaDescription, voiceUse: ['SEO'], status: 'fail' as const, surface: 'inputs.seo.title' }
  ];
  const checks = cases.map((metaCase) => {
    const contentRoot = join(root, metaCase.name, 'content');
    const specsRoot = join(root, metaCase.name, 'specs');
    const outputRelpath = `legal-pages/${metaCase.name}.md`;
    writeMarkdownWords(join(contentRoot, outputRelpath), 20);
    writeUnitSpec(join(specsRoot, `${metaCase.name}.yaml`), metaCase.name, 'legal-page', outputRelpath, null, metaCase.description, metaCase.title, metaCase.voiceUse);
    const manifestPath = join(root, metaCase.name, 'manifest.yaml');
    writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
    const run = runContentQuality({
      $schema: 'handoff-v1',
      id: `fixture-meta-jargon-${metaCase.name}`,
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, `${metaCase.name}.log.json`), report_dir: join(root, metaCase.name, 'report') }
    });
    const violations = run.violations.filter((violation) => violation.rule === 'meta-jargon');
    return run.status === metaCase.status
      && (metaCase.surface === null
        ? violations.length === 0
        : violations.length === 1
          && violations[0]?.line === 0
          && violations[0]?.evidence.includes(`surface ${metaCase.surface}`)
          && violations[0]?.evidence.includes(`unit_id ${metaCase.name}`)
          && violations[0]?.evidence.includes(`output_relpath ${outputRelpath}`));
  });
  return { name: 'meta-jargon-spec-fixtures', status: checks.every(Boolean) ? 'pass' : 'fail' };
}

function expectMissingSeoTitleHalt(): CaseResult {
  const root = join(tempRoot, 'missing-seo-title');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'legal-pages', 'missing-title.md'), 20);
  mkdirSync(specsRoot, { recursive: true });
  writeFileSync(join(specsRoot, 'missing-title.yaml'), [
    'unit_id: missing-title',
    'unit_type: legal-page',
    'output_relpath: legal-pages/missing-title.md',
    'inputs:',
    '  seo:',
    `    description: ${JSON.stringify(defaultMetaDescription)}`,
    '  target_word_count: null'
  ].join('\n'));
  return expectHalt('missing-seo-title-halt', 'INVALID_UNIT_SPECS', () => buildSpecIndex(specsRoot));
}

function expectMalformedVoiceHalt(): CaseResult {
  const root = join(tempRoot, 'malformed-voice');
  const specsRoot = join(root, 'specs');
  mkdirSync(specsRoot, { recursive: true });
  writeFileSync(join(specsRoot, 'malformed-voice.yaml'), [
    'unit_id: malformed-voice',
    'unit_type: legal-page',
    'output_relpath: legal-pages/malformed-voice.md',
    'inputs:',
    '  seo:',
    `    title: ${JSON.stringify(defaultSeoTitle)}`,
    `    description: ${JSON.stringify(defaultMetaDescription)}`,
    '  voice:',
    '    vocabulary:',
    '      use: [SEO, 42]',
    '  target_word_count: null'
  ].join('\n'));
  return expectHalt('malformed-voice-halt', 'INVALID_UNIT_SPECS', () => buildSpecIndex(specsRoot));
}

function expectInvalidUnitSpecsHalt(): CaseResult {
  const root = join(tempRoot, 'content-depth-invalid-unit-specs');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'category-pages', 'thin.md'), 100);
  mkdirSync(specsRoot, { recursive: true });
  writeFileSync(join(specsRoot, 'broken.yaml'), 'unit_id: [');
  const manifestPath = join(root, 'manifest.yaml');
  writeFileSync(manifestPath, 'blueprint: fixture-blueprint\nunits: []\n');
  return expectHalt('content-depth-invalid-unit-specs-halt', 'INVALID_UNIT_SPECS', () => {
    runContentQuality({
      $schema: 'handoff-v1',
      id: 'fixture-invalid-unit-specs',
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
    });
  });
}

function expectInvalidContentOriginHalt(): CaseResult {
  const root = join(tempRoot, 'content-depth-invalid-content-origin');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'resource-pages', 'profile.md'), 100);
  mkdirSync(specsRoot, { recursive: true });
  writeFileSync(join(specsRoot, 'profile.yaml'), [
    'unit_id: profile',
    'unit_type: resource-page',
    'content_origin: imported',
    'output_relpath: resource-pages/profile.md',
    'inputs:',
    '  seo:',
    `    title: ${JSON.stringify(defaultSeoTitle)}`,
    `    description: ${JSON.stringify(defaultMetaDescription)}`,
    '  target_word_count: null'
  ].join('\n'));
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  return expectHalt('content-depth-invalid-content-origin-halt', 'INVALID_UNIT_SPECS', () => {
    runContentQuality({
      $schema: 'handoff-v1',
      id: 'fixture-invalid-content-origin',
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
    });
  });
}

function expectAuthoredNoCandidateNoEvidencePass(): CaseResult {
  const root = join(tempRoot, 'proper-noun-authored-no-candidate-no-evidence');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  mkdirSync(join(contentRoot, 'resource-pages'), { recursive: true });
  writeFileSync(join(contentRoot, 'resource-pages', 'dr-sennova.md'), [
    '---',
    'title: Dr. Sennova',
    '---',
    '',
    'Dr. Sennova keeps the calibration language attached to the product identity.'
  ].join('\n'));
  writeUnitSpecWithOrigin(join(specsRoot, 'dr-sennova.yaml'), 'dr-sennova', 'resource-page', 'authored', 'resource-pages/dr-sennova.md', null);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: 'fixture-authored-no-candidate',
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
  });
  const checkedRules = run.file_reports[0]?.checked_rules ?? [];
  const ok = run.status === 'pass'
    && existsSync(run.report_json_path)
    && existsSync(run.report_md_path)
    && existsSync(join(root, 'content-quality.log.json'))
    && checkedRules.includes('proper-noun-source');
  return { name: 'proper-noun-authored-no-candidate-no-evidence', status: ok ? 'pass' : 'fail' };
}

function expectAuthoredCandidateNoEvidenceHalt(): CaseResult {
  const root = join(tempRoot, 'proper-noun-authored-candidate-no-evidence');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  mkdirSync(join(contentRoot, 'resource-pages'), { recursive: true });
  writeFileSync(join(contentRoot, 'resource-pages', 'profile.md'), [
    '---',
    'title: Profile',
    '---',
    '',
    'Dr. Maya Stone joined the advisory panel for this resource.'
  ].join('\n'));
  writeUnitSpecWithOrigin(join(specsRoot, 'profile.yaml'), 'profile', 'resource-page', 'authored', 'resource-pages/profile.md', null);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  return expectHalt('proper-noun-authored-candidate-no-evidence', 'MISSING_INPUT', () => {
    runContentQuality({
      $schema: 'handoff-v1',
      id: 'fixture-authored-candidate-no-evidence',
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
    });
  });
}

function expectCliAdvisoryExit(): CaseResult {
  const root = join(tempRoot, 'content-depth-cli-exit-zero');
  const contentRoot = join(root, 'content');
  const specsRoot = join(root, 'specs');
  writeMarkdownWords(join(contentRoot, 'category-pages', 'thin.md'), 100);
  writeUnitSpec(join(specsRoot, 'thin.yaml'), 'thin', 'category-page', 'category-pages/thin.md', 500);
  const manifestPath = join(root, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(root, 'handoff.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: 'fixture-content-depth-cli-exit-zero',
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: join(root, 'content-quality.log.json'), report_dir: join(root, 'report') }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const stdout = new TextDecoder().decode(result.stdout);
  const ok = result.exitCode === 0 && stdout.includes('DONE pass');
  return { name: 'content-depth-cli-exit-zero', status: ok ? 'pass' : 'fail' };
}

function expectCanonicalContentRootCliPass(): CaseResult {
  const name = 'canonical-content-root-cli-pass';
  const sandboxRoot = join(tempRoot, name, 'repo');
  const project = 'canonical-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const unitSpecsRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'context', 'writing', project, 'unit-specs');
  const outputRoot = join(tempRoot, name, 'output');
  mkdirSync(contentRoot, { recursive: true });
  mkdirSync(outputRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Canonical',
    '---',
    '',
    'Clean paragraph for canonical path resolution.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(unitSpecsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, unitSpecsRoot, contentRoot);
  const handoffPath = join(tempRoot, `${name}.handoff.json`);
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: {
      content_root: `/.spec/workspaces/website/deliverables/writing/pages/${project}`,
      unit_specs_path: `/.spec/workspaces/website/context/writing/${project}/unit-specs`,
      manifest_path: `/.spec/workspaces/website/deliverables/writing/pages/${project}/manifest.yaml`
    },
    outputs: {
      log_path: join(outputRoot, 'content-quality.log.json'),
      report_dir: outputRoot
    }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandboxRoot }
  });
  const stdout = new TextDecoder().decode(result.stdout);
  const ok = result.exitCode === 0 && stdout.includes('DONE pass');
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectEsqCredentialNormalization(): CaseResult {
  const record: EvidenceRecord = {
    source_relative_path: 'team/overview.md',
    source_heading: 'Jane Smith, Esq.',
    label: 'Jane Smith, Esq.',
    display_name: 'Jane Smith, Esq.',
    aliases: [],
    credentials: ['Esq.'],
    affiliations: []
  };
  const forms = generateAllowedSurfaceForms(record);
  const ok = deriveSourceRecordKey(record) === 'smith|jane'
    && forms.includes('Jane Smith, Esq.')
    && !forms.includes('Jane Smith, Esq., Esq.');
  return { name: 'proper-noun-esq-normalization', status: ok ? 'pass' : 'fail' };
}

function expectAbsoluteReportDirDerived(): CaseResult {
  const name = 'absolute-report-dir-derived';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const sandboxRoot = join(caseRoot, 'repo');
  const project = 'absolute-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const specsRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'context', 'writing', project, 'unit-specs');
  const logPath = join(caseRoot, 'output', 'content-quality.log.json');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(specsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: logPath }
  });
  const expectedDerived = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality', project);
  const log = JSON.parse(readFileSync(logPath, 'utf8')) as { report_json_path: string; report_md_path: string };
  const ok = run.status === 'pass'
    && run.report_json_path === join(expectedDerived, 'report.json')
    && run.report_md_path === join(expectedDerived, 'report.md')
    && log.report_json_path === run.report_json_path
    && log.report_md_path === run.report_md_path
    && existsSync(run.report_json_path)
    && existsSync(run.report_md_path)
    && !existsSync(join(process.cwd(), 'home'))
    && !existsSync(join(sandboxRoot, 'home'));
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectSpecRootedCliDerived(): CaseResult {
  const name = 'spec-rooted-cli-derived';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const sandboxRoot = join(caseRoot, 'repo');
  const project = 'spec-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const specsRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'context', 'writing', project, 'unit-specs');
  const outputRoot = join(caseRoot, 'output');
  mkdirSync(contentRoot, { recursive: true });
  mkdirSync(outputRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(specsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(caseRoot, 'handoff.json');
  const logPath = join(outputRoot, 'content-quality.log.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: {
      content_root: '/.spec/workspaces/website/deliverables/writing/pages/' + project,
      unit_specs_path: '/.spec/workspaces/website/context/writing/' + project + '/unit-specs',
      manifest_path: '/.spec/workspaces/website/deliverables/writing/pages/' + project + '/manifest.yaml'
    },
    outputs: { log_path: logPath }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandboxRoot }
  });
  const stdout = new TextDecoder().decode(result.stdout);
  const expectedDerived = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality', project);
  let ok = result.exitCode === 0 && stdout.includes('DONE pass');
  if (ok) {
    const log = JSON.parse(readFileSync(logPath, 'utf8')) as { report_json_path: string; report_md_path: string };
    ok = log.report_json_path === join(expectedDerived, 'report.json')
      && log.report_md_path === join(expectedDerived, 'report.md')
      && existsSync(log.report_json_path)
      && existsSync(log.report_md_path)
      && !existsSync(join(process.cwd(), 'home'))
      && !existsSync(join(sandboxRoot, 'home'));
  }
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectExplicitReportDirRespected(): CaseResult {
  const name = 'explicit-report-dir-respected';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const sandboxRoot = join(caseRoot, 'repo');
  const project = 'explicit-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const specsRoot = join(caseRoot, 'unit-specs');
  const explicitReportDir = join(caseRoot, 'output', 'custom-report');
  const logPath = join(caseRoot, 'output', 'content-quality.log.json');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(specsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const run = runContentQuality({
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
    outputs: { log_path: logPath, report_dir: explicitReportDir }
  });
  const derivedDir = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality', project);
  const log = JSON.parse(readFileSync(logPath, 'utf8')) as { report_json_path: string; report_md_path: string };
  const ok = run.status === 'pass'
    && run.report_md_path === join(explicitReportDir, 'report.md')
    && log.report_md_path === run.report_md_path
    && existsSync(run.report_md_path)
    && !existsSync(derivedDir);
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectTrailingSlashAndNestedDerived(): CaseResult {
  const name = 'trailing-slash-nested-derived';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const trailingSandbox = join(caseRoot, 'trailing-repo');
  const trailingProject = 'trailing-project';
  const trailingBase = join(trailingSandbox, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', trailingProject);
  const trailingSpecs = join(caseRoot, 'trailing-unit-specs');
  const trailingLog = join(caseRoot, 'trailing.log.json');
  mkdirSync(trailingBase, { recursive: true });
  writeFileSync(join(trailingBase, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(trailingSpecs, trailingBase);
  const trailingManifestPath = join(trailingBase, 'manifest.yaml');
  writeGeneratedManifest(trailingManifestPath, trailingSpecs, trailingBase);
  const trailingRun = runContentQuality({
    $schema: 'handoff-v1',
    id: `fixture-${name}-trailing`,
    inputs: { content_root: trailingBase + '/', unit_specs_path: trailingSpecs, manifest_path: trailingManifestPath },
    outputs: { log_path: trailingLog }
  });
  const trailingExpected = join(trailingSandbox, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality', trailingProject);
  const trailingLogJson = JSON.parse(readFileSync(trailingLog, 'utf8')) as { report_json_path: string; report_md_path: string };
  const trailingOk = trailingRun.report_md_path === join(trailingExpected, 'report.md')
    && trailingLogJson.report_md_path === trailingRun.report_md_path
    && existsSync(trailingRun.report_md_path);
  const nestedSandbox = join(caseRoot, 'nested-repo');
  const nestedProject = 'nested-project';
  const nestedBase = join(nestedSandbox, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', nestedProject);
  const nestedDir = join(nestedBase, 'nested');
  const nestedSpecs = join(caseRoot, 'nested-unit-specs');
  const nestedLog = join(caseRoot, 'nested.log.json');
  mkdirSync(nestedDir, { recursive: true });
  writeFileSync(join(nestedDir, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  writeGeneratedUnitSpecs(nestedSpecs, nestedDir);
  const nestedManifestPath = join(nestedDir, 'manifest.yaml');
  writeGeneratedManifest(nestedManifestPath, nestedSpecs, nestedDir);
  const nestedRun = runContentQuality({
    $schema: 'handoff-v1',
    id: `fixture-${name}-nested`,
    inputs: { content_root: nestedDir, unit_specs_path: nestedSpecs, manifest_path: nestedManifestPath },
    outputs: { log_path: nestedLog }
  });
  const nestedExpected = join(nestedSandbox, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality', nestedProject);
  const nestedLogJson = JSON.parse(readFileSync(nestedLog, 'utf8')) as { report_json_path: string; report_md_path: string };
  const nestedOk = nestedRun.report_md_path === join(nestedExpected, 'report.md')
    && nestedLogJson.report_md_path === nestedRun.report_md_path
    && existsSync(nestedRun.report_md_path);
  return { name, status: trailingOk && nestedOk ? 'pass' : 'fail' };
}

function expectQuarantineDerivedHalt(): CaseResult {
  const name = 'quarantine-derived-halt';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const sandboxRoot = join(caseRoot, 'repo');
  const project = 'quarantine-halt-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const specsRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'context', 'writing', project, 'unit-specs');
  const outputRoot = join(caseRoot, 'output');
  mkdirSync(join(contentRoot, 'core-pages'), { recursive: true });
  mkdirSync(outputRoot, { recursive: true });
  const fixtureMd = readFileSync(join(fixtureRoot, 'empty-skip-reason', 'content', 'core-pages', 'home.md'), 'utf8');
  writeFileSync(join(contentRoot, 'core-pages', 'home.md'), fixtureMd);
  writeGeneratedUnitSpecs(specsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(caseRoot, 'handoff.json');
  const logPath = join(outputRoot, 'content-quality.log.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: {
      content_root: '/.spec/workspaces/website/deliverables/writing/pages/' + project,
      unit_specs_path: '/.spec/workspaces/website/context/writing/' + project + '/unit-specs',
      manifest_path: '/.spec/workspaces/website/deliverables/writing/pages/' + project + '/manifest.yaml'
    },
    outputs: { log_path: logPath }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandboxRoot }
  });
  const stderr = new TextDecoder().decode(result.stderr);
  const parent = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality');
  const original = join(parent, project);
  let ok = result.exitCode === 2 && stderr.includes('EMPTY_SKIP_REASON');
  if (ok) {
    const siblings = existsSync(parent) ? readdirSync(parent).filter((entry) => entry.startsWith('08-content-quality.failed.')) : [];
    const sibling = siblings[0];
    ok = !existsSync(original)
      && siblings.length === 1
      && sibling !== undefined
      && existsSync(join(parent, sibling))
      && stderr.includes('QUARANTINED:')
      && stderr.includes(parent)
      && !existsSync(join(process.cwd(), 'home'));
  }
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectQuarantineDerivedValidationFailure(): CaseResult {
  const name = 'quarantine-derived-validation-failure';
  const caseRoot = join(process.cwd(), tempRoot, name);
  const sandboxRoot = join(caseRoot, 'repo');
  const project = 'quarantine-fail-project';
  const contentRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', project);
  const specsRoot = join(sandboxRoot, '.spec', 'workspaces', 'website', 'context', 'writing', project, 'unit-specs');
  const outputRoot = join(caseRoot, 'output');
  mkdirSync(join(contentRoot, 'core-pages'), { recursive: true });
  mkdirSync(outputRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'core-pages', 'home.md'), [
    '---',
    'title: Home',
    '---',
    '',
    'Clean intro with an em dash\u2014here\u2014in the body copy.',
    '',
    '<!-- METADATA -->',
    'notes: ignored'
  ].join('\n'));
  writeGeneratedUnitSpecs(specsRoot, contentRoot);
  const manifestPath = join(contentRoot, 'manifest.yaml');
  writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
  const handoffPath = join(caseRoot, 'handoff.json');
  const logPath = join(outputRoot, 'content-quality.log.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    id: `fixture-${name}`,
    inputs: {
      content_root: '/.spec/workspaces/website/deliverables/writing/pages/' + project,
      unit_specs_path: '/.spec/workspaces/website/context/writing/' + project + '/unit-specs',
      manifest_path: '/.spec/workspaces/website/deliverables/writing/pages/' + project + '/manifest.yaml'
    },
    outputs: { log_path: logPath }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: sandboxRoot }
  });
  const stdout = new TextDecoder().decode(result.stdout);
  const parent = join(sandboxRoot, '.spec', 'workspaces', 'website', 'deliverables', 'testing', 'content-quality');
  const expectedDerived = join(parent, project);
  let ok = result.exitCode === 1 && stdout.includes('DONE fail');
  if (ok) {
    const log = JSON.parse(readFileSync(logPath, 'utf8')) as { report_json_path: string; report_md_path: string };
    const siblings = existsSync(parent) ? readdirSync(parent).filter((entry) => entry.startsWith('08-content-quality.failed.')) : [];
    ok = log.report_md_path === join(expectedDerived, 'report.md')
      && existsSync(log.report_md_path)
      && existsSync(log.report_json_path)
      && siblings.length === 0
      && existsSync(expectedDerived);
  }
  return { name, status: ok ? 'pass' : 'fail' };
}

rmSync(tempRoot, { recursive: true, force: true });
mkdirSync(tempRoot, { recursive: true });
mkdirSync(join(sharedEvidenceRoot, 'team'), { recursive: true });
writeFileSync(join(sharedEvidenceRoot, 'team', 'overview.md'), [
  '# Dr. Hyun Joon Lee, MD',
  '',
  '- display_name: Dr. Hyun Joon Lee, MD',
  '- aliases: Dr. Lee; Hyun Joon Lee',
  '- credentials: MD',
  '- affiliations: Northstar Clinic'
].join('\n'));

const results: CaseResult[] = [
  expectRun('clean-deliverable', 'pass', []),
  expectRun('humanizer-violations', 'fail', ['chatbot-artifacts', 'em-dash']),
  expectRun('paragraph-violations', 'fail', ['paragraph-structure']),
  expectRun('mixed-with-safe-skip', 'pass', []),
  expectRun('orphan-skip-marker', 'fail', ['skip-marker-no-target']),
  expectRun('render-ready-clean', 'pass', []),
  expectRun('render-ready-authoring-label-leak', 'fail', ['authoring-label-leak']),
  expectRun('render-ready-taxonomy-particle-leak', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-taxonomy-particle-leak-multi-word', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-h1-equals-primary-service', 'pass', []),
  expectRun('render-ready-ambiguous-positive', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-conventional-title-pass', 'pass', []),
  expectRun('render-ready-conventional-title-wrong-route', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-conventional-title-nonlisted', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-conventional-title-terms', 'pass', []),
  expectRun('meta-jargon-clean', 'pass', []),
  expectMetaJargonBodyFixture(),
  expectRun('meta-jargon-containing-word-pass', 'pass', []),
  expectRun('meta-jargon-metadata-boundary-pass', 'pass', []),
  expectRun('meta-jargon-pv-skip-fail', 'fail', ['meta-jargon']),
  expectRun('meta-jargon-preserved-fail', 'fail', ['meta-jargon']),
  expectRun('proper-noun-pass', 'pass', []),
  expectRun('proper-noun-bold-field-pass', 'pass', []),
  expectRun('proper-noun-frontmatter-table-pass', 'pass', []),
  expectRun('proper-noun-sentence-boundary-pass', 'pass', []),
  expectRun('proper-noun-fail-name', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-fail-credential', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-fail-affiliation', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-ambiguous-positive', 'pass', []),
  expectHalt('proper-noun-missing-data', 'MISSING_INPUT', () => {
    const contentRoot = join(fixtureRoot, 'proper-noun-missing-data', 'content');
    const specsRoot = writeGeneratedUnitSpecs(join(tempRoot, 'proper-noun-missing-data-unit-specs'), contentRoot);
    const manifestPath = join(tempRoot, 'proper-noun-missing-data-manifest.yaml');
    writeGeneratedManifest(manifestPath, specsRoot, contentRoot);
    runContentQuality({
      $schema: 'handoff-v1',
      id: 'fixture-proper-noun-missing-data',
      inputs: { content_root: contentRoot, unit_specs_path: specsRoot, manifest_path: manifestPath },
      outputs: { log_path: join(tempRoot, 'proper-noun-missing-data.log.json'), report_dir: join(tempRoot, 'proper-noun-missing-data') }
    });
  }),
  expectUnreadableEvidenceHalt(),
  expectRun('proper-noun-suppression-marker', 'pass', []),
  expectRun('proper-noun-ner-augmenter-hit', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-multi-record-pass', 'pass', []),
  expectRun('proper-noun-multi-record-leak', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-esq-pass', 'pass', []),
  expectRun('proper-noun-brand-honorific-pass', 'pass', []),
  expectRun('proper-noun-preserved-scope-pass', 'pass', []),
  expectRun('proper-noun-authored-scope-fail', 'fail', ['proper-noun-source']),
  expectRun('content-table-paragraph-pass', 'pass', []),
  expectRun('integration-content-conventions', 'pass', []),
  expectEsqCredentialNormalization(),
  expectContentDepthCoreFixtures(),
  expectContentDepthDirectoryInference(),
  expectAdvisoryRunPass(),
  expectMissingSpecMatchHalt(),
  expectOutOfScopeThinNoAdvisory(),
  expectMetaDescriptionFixtures(),
  expectMetaJargonSpecFixtures(),
  expectMissingSeoTitleHalt(),
  expectMalformedVoiceHalt(),
  expectMissingUnitSpecsPathHalt(),
  expectInvalidUnitSpecsHalt(),
  expectInvalidContentOriginHalt(),
  expectAuthoredNoCandidateNoEvidencePass(),
  expectAuthoredCandidateNoEvidenceHalt(),
  expectCliAdvisoryExit(),
  expectCanonicalContentRootCliPass(),
  expectAbsoluteReportDirDerived(),
  expectSpecRootedCliDerived(),
  expectExplicitReportDirRespected(),
  expectTrailingSlashAndNestedDerived(),
  expectQuarantineDerivedHalt(),
  expectQuarantineDerivedValidationFailure(),
  expectCliHaltQuarantine('empty-skip-reason', 'EMPTY_SKIP_REASON'),
  expectHalt('uncalibrated-blocking-rule', 'VALIDATOR_RUNTIME_FAIL', () => {
    const ruleDir = join(tempRoot, 'uncalibrated-rules');
    mkdirSync(ruleDir, { recursive: true });
    writeFileSync(join(ruleDir, 'uncalibrated.yaml'), [
      'rule_id: uncalibrated',
      'family: humanizer',
      'category: fixture',
      'severity: density-capped',
      'binds_to_pass: 1',
      'contract_source: fixture.md',
      'threshold:',
      '  state: requires-calibration',
      'patterns:',
      '  - fixture'
    ].join('\n'));
    loadRules(ruleDir, []);
  }),
  expectCliInvalidHandoffExit(),
  expectReportLocation()
];

const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
if (failed.length > 0) throw new Error(`content-quality fixture failures: ${failed.map((result) => result.name).join(', ')}`);
