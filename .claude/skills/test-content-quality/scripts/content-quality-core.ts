import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { validateMarkdownFile } from '../../_shared/libraries/humanizer-validator/scripts/lib/validator-core';
import { ValidatorHalt, type ValidationReport, type Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';
import { validateRenderReadyFields } from './render-ready-core';
import { buildProperNounAllowlist, requiresProperNounEvidence, validateProperNounSources } from './proper-noun-core';
import { buildSpecIndex, validateContentDepth, type Advisory } from './content-depth-core';
import { validateMetaDescription } from './meta-description-core';
import { validateMetaJargon } from './meta-jargon-core';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';

export interface ContentQualityHandoff {
  $schema: 'handoff-v1';
  inputs: {
    content_root?: string;
    output_path?: string;
    proper_noun_evidence_path?: string;
    unit_specs_path: string;
  };
  outputs: {
    log_path: string;
    report_dir?: string;
    deliverable_dir?: string;
    content_root?: string;
  };
}

export interface ContentQualityRun {
  status: 'pass' | 'fail';
  content_root: string;
  generated_at: string;
  report_json_path: string;
  report_md_path: string;
  file_reports: ContentQualityFileReport[];
  violations: Violation[];
  advisories: Advisory[];
}

export type ContentQualityFileReport = ValidationReport & { advisories: Advisory[] };

export type QuarantineRunDirectoryResult =
  | { status: 'quarantined'; path: string }
  | { status: 'skipped' };

export function readHandoff(path: string): ContentQualityHandoff {
  if (!path) throw new ValidatorHalt('MISSING_INPUT', 'Missing handoff path');
  const handoff = JSON.parse(readFileSync(path, 'utf8')) as ContentQualityHandoff;
  if (handoff.$schema !== 'handoff-v1') throw new ValidatorHalt('INVALID_HANDOFF', 'Expected $schema: handoff-v1');
  if (!handoff.outputs?.log_path) throw new ValidatorHalt('INVALID_HANDOFF', 'Missing outputs.log_path');
  if (!handoff.inputs?.unit_specs_path) throw new ValidatorHalt('MISSING_INPUT', 'Missing unit_specs_path');
  resolveContentRoot(handoff);
  return handoff;
}

export function resolveContentRoot(handoff: ContentQualityHandoff): string {
  const root = handoff.inputs.content_root ?? handoff.inputs.output_path ?? handoff.outputs.deliverable_dir ?? handoff.outputs.content_root;
  if (!root) throw new ValidatorHalt('INVALID_HANDOFF', 'Missing content root');
  const resolvedRoot = resolveRepoPathField(root);
  if (!existsSync(resolvedRoot) || !statSync(resolvedRoot).isDirectory()) throw new ValidatorHalt('MISSING_INPUT', `Content root not found: ${resolvedRoot}`);
  return resolvedRoot;
}

export function runContentQuality(handoff: ContentQualityHandoff): ContentQualityRun {
  const contentRoot = resolveContentRoot(handoff);
  const reportDir = resolveReportDir(handoff, contentRoot);
  const logPath = resolveRepoPathField(handoff.outputs.log_path);
  mkdirSync(reportDir, { recursive: true });
  mkdirSync(dirname(logPath), { recursive: true });
  const markdownFiles = walkMarkdown(contentRoot);
  const unitSpecsPath = resolveRepoPathField(handoff.inputs.unit_specs_path);
  const specIndex = buildSpecIndex(unitSpecsPath);
  const properNounEvidenceRequired = requiresProperNounEvidence(markdownFiles, contentRoot, specIndex);
  const properNounEvidencePath = resolveProperNounEvidencePath(handoff, properNounEvidenceRequired);
  const properNounAllowlist = properNounEvidencePath === null ? [] : buildProperNounAllowlist(properNounEvidencePath);
  const fileReports = markdownFiles.map((file) => {
    const baseReport = validateMarkdownFile(file);
    const renderReadyViolations = validateRenderReadyFields(file, contentRoot);
    const properNounViolations = validateProperNounSources(file, contentRoot, properNounAllowlist, specIndex);
    const metaDescriptionViolations = validateMetaDescription(file, contentRoot, specIndex);
    const metaJargonViolations = validateMetaJargon(file, contentRoot, specIndex);
    const advisories = validateContentDepth(file, contentRoot, specIndex, unitSpecsPath);
    const violations = [...baseReport.violations, ...renderReadyViolations, ...properNounViolations, ...metaDescriptionViolations, ...metaJargonViolations].sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
    const checked_rules = [...baseReport.checked_rules, 'authoring-label-leak', 'taxonomy-particle-leak', 'proper-noun-source', 'content-depth', 'meta-description-length', 'meta-jargon'];
    const status: 'pass' | 'fail' = violations.length === 0 ? 'pass' : 'fail';
    return { ...baseReport, violations, checked_rules, status, advisories };
  });
  const violations = fileReports.flatMap((report) => report.violations);
  const advisories = fileReports.flatMap((report) => report.advisories);
  const status: 'pass' | 'fail' = violations.length === 0 ? 'pass' : 'fail';
  const reportJsonPath = join(reportDir, 'report.json');
  const reportMdPath = join(reportDir, 'report.md');
  const run = { status, content_root: contentRoot, generated_at: new Date().toISOString(), report_json_path: reportJsonPath, report_md_path: reportMdPath, file_reports: fileReports, violations, advisories };
  writeFileSync(reportJsonPath, `${JSON.stringify(run, null, 2)}\n`);
  writeFileSync(reportMdPath, renderMarkdownReport(run));
  writeFileSync(logPath, `${JSON.stringify({ status, report_json_path: reportJsonPath, report_md_path: reportMdPath, violation_count: violations.length, advisory_count: advisories.length }, null, 2)}\n`);
  return run;
}

export function resolveReportDir(handoff: ContentQualityHandoff, contentRoot = resolveContentRoot(handoff)): string {
  if (handoff.outputs.report_dir) return resolveRepoPathField(handoff.outputs.report_dir);
  const normalized = contentRoot.replace(/\\/g, '/');
  const match = /^(.*?\.spec\/workspaces\/[^/]+)\/deliverables\/writing\/pages\/([^/]+)(?:\/.*)?$/.exec(normalized);
  if (!match) throw new ValidatorHalt('INVALID_HANDOFF', `Content root must be under .spec/workspaces/<workspace>/deliverables/writing/pages/<project>: ${contentRoot}`);
  const workspaceRoot = match[1].split('/');
  return join(...workspaceRoot, 'deliverables', 'testing', 'content-quality', match[2]);
}

function resolveProperNounEvidencePath(handoff: ContentQualityHandoff, required: boolean): string | null {
  if (!required) return null;
  if (!handoff.inputs.proper_noun_evidence_path) throw new ValidatorHalt('MISSING_INPUT', 'Missing proper_noun_evidence_path');
  return resolveRepoPathField(handoff.inputs.proper_noun_evidence_path);
}

export function quarantineRunDirectory(handoff: ContentQualityHandoff): QuarantineRunDirectoryResult {
  const contentRoot = resolveContentRoot(handoff);
  const runDir = resolveQuarantineRunDir(handoff, contentRoot);
  if (runDir.status === 'skipped') return runDir;
  mkdirSync(dirname(runDir.path), { recursive: true });
  if (!existsSync(runDir.path)) mkdirSync(runDir.path, { recursive: true });
  const target = join(dirname(runDir.path), `08-content-quality.failed.${safeIso(new Date())}`);
  renameSync(runDir.path, target);
  return { status: 'quarantined', path: target };
}

type QuarantineRunDir =
  | { status: 'available'; path: string }
  | { status: 'skipped' };

function resolveQuarantineRunDir(handoff: ContentQualityHandoff, contentRoot: string): QuarantineRunDir {
  if (handoff.outputs.report_dir) return { status: 'available', path: resolveRepoPathField(handoff.outputs.report_dir) };
  const normalized = contentRoot.replace(/\\/g, '/');
  const match = /^(.*?\.spec\/workspaces\/[^/]+)\/deliverables\/writing\/pages\/([^/]+)(?:\/.*)?$/.exec(normalized);
  return match
    ? { status: 'available', path: join(...match[1].split('/'), 'deliverables', 'testing', 'content-quality', match[2]) }
    : { status: 'skipped' };
}

function walkMarkdown(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return walkMarkdown(path);
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
  }).sort();
}

function renderMarkdownReport(run: ContentQualityRun): string {
  const violationsByRule = countByRule(run.violations);
  const skippedCount = run.file_reports.reduce((count, report) => count + report.skipped.length, 0);
  const advisoryCount = run.advisories.length;
  const scope = reportScope(run.content_root);
  const lines = [
    '# Content Quality Report',
    '',
    `${scope} - ${run.generated_at}`,
    '',
    '## Summary',
    '',
    `- Status: ${run.status}`,
    `- Total files: ${run.file_reports.length}`,
    `- Files with violations: ${run.file_reports.filter((report) => report.violations.length > 0).length}`,
    `- Total violations: ${run.violations.length}`,
    `- Total advisories: ${advisoryCount}`,
    `- Total skipped paragraphs: ${skippedCount}`,
    '- Violations by rule:'
  ];
  if (violationsByRule.length === 0) lines.push('  - none');
  for (const [rule, count] of violationsByRule) lines.push(`  - ${rule}: ${count}`);
  lines.push('', '## Files', '');
  for (const report of run.file_reports) {
    lines.push(`### ${relative(run.content_root, report.file)}`, '');
    if (report.violations.length === 0) {
      lines.push('PASS', '');
    } else {
      for (const violation of report.violations) {
        lines.push(`- line ${violation.line} | "${violation.paragraph_excerpt}" | rule: ${violation.rule} (${violation.evidence})`);
      }
      lines.push('');
    }
    lines.push(`#### Advisories (${report.advisories.length})`);
    if (report.advisories.length === 0) {
      lines.push('none', '');
    } else {
      for (const advisory of report.advisories) {
        lines.push(`- rule: ${advisory.rule} | severity: ${advisory.severity} | words: ${advisory.actual_word_count}/${advisory.effective_floor} | floor: ${advisory.floor_source} (${advisory.floor_fallback_reason}) | unit: ${advisory.unit_id ?? 'none'} / ${advisory.unit_type ?? 'none'} | ${advisory.evidence}`);
      }
      lines.push('');
    }
    lines.push(`#### Skipped paragraphs (${report.skipped.length})`);
    if (report.skipped.length === 0) {
      lines.push('none', '');
    } else {
      for (const skip of report.skipped) lines.push(`- line ${skip.line}: ${skip.reason}`);
      lines.push('');
    }
  }
  lines.push('---', '', 'Methodology: deterministic validation through humanizer-validator and humanizer-contract pass-1 rules plus paragraph-structure rules and proper-noun source matching.', '');
  return `${lines.join('\n')}\n`;
}

function countByRule(violations: Violation[]): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const violation of violations) counts.set(violation.rule, (counts.get(violation.rule) ?? 0) + 1);
  return Array.from(counts.entries()).sort(([left], [right]) => left.localeCompare(right));
}

function reportScope(contentRoot: string): string {
  const normalized = contentRoot.replace(/\\/g, '/');
  const match = /\.spec\/workspaces\/([^/]+)\/deliverables\/writing\/pages\/([^/]+)/.exec(normalized);
  return match ? `${match[1]}/${match[2]}` : basename(contentRoot);
}

function safeIso(date: Date): string {
  return date.toISOString().replace(/:/g, '-');
}
