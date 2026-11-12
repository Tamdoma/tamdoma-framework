import * as fs from 'node:fs';
import * as path from 'node:path';
import { fail } from './util';
import type { Answers, Hit, Owner } from './scan';
import type { Row } from './inventory';
import type { FileDiff } from './compare';

const ANSWER_KEYS = new Set(['site', 'includeDist', 'footerCredit', 'rows', 'owners', 'media', 'extraTerms']);
const ROW_ACTIONS = new Set(['keep', 'transfer', 'disconnect', 'remove']);

export const parseAnswers = (file: string): Answers => {
  if (!fs.existsSync(file)) fail('answers file not found: ' + file);
  let doc: unknown;
  try {
    doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail('answers file is not valid JSON: ' + (error as Error).message);
  }
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) fail('answers file must be a JSON object');
  const record = doc as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!ANSWER_KEYS.has(key)) fail('answers file: unknown key ' + key);
  }
  if (typeof record.site !== 'string' || record.site === '') fail('answers file: site must be a non-empty string');
  const rows = (record.rows ?? {}) as Record<string, unknown>;
  if (typeof rows !== 'object' || rows === null || Array.isArray(rows)) fail('answers file: rows must be an object');
  for (const [key, action] of Object.entries(rows)) {
    if (typeof action !== 'string' || !ROW_ACTIONS.has(action)) {
      fail('answers file: row ' + key + ' must be keep|transfer|disconnect|remove');
    }
  }
  const owners: Record<string, unknown> = (record.owners ?? {}) as Record<string, unknown>;
  if (typeof owners !== 'object' || owners === null || Array.isArray(owners)) fail('answers file: owners must be an object');
  for (const [key, owner] of Object.entries(owners)) {
    if (owner !== 'agency' && owner !== 'client' && owner !== 'unknown') {
      fail('answers file: owner for ' + key + ' must be agency|client|unknown');
    }
  }
  const media = (record.media ?? {}) as Record<string, unknown>;
  const include = Array.isArray(media.include) ? media.include.filter((u): u is string => typeof u === 'string') : [];
  const prefixes = (media.prefixes ?? {}) as Record<string, unknown>;
  const prefixMap: Record<string, string> = {};
  for (const [from, to] of Object.entries(prefixes)) {
    if (typeof to === 'string') prefixMap[from] = to;
  }
  const extraTerms = Array.isArray(record.extraTerms)
    ? record.extraTerms.filter((t): t is string => typeof t === 'string')
    : [];
  return {
    site: record.site,
    includeDist: record.includeDist === true,
    footerCredit: typeof record.footerCredit === 'string' ? record.footerCredit : 'keep',
    rows: rows as Record<string, string>,
    owners: owners as Record<string, Owner>,
    media: { copy: media.copy === true, include, prefixes: prefixMap },
    extraTerms,
  };
};

// Footer credit literal the scan should name when footerCredit is 'remove':
// the "credit" string of src/data/footer.json (no record holds it; the
// answers carry the decision, the file carries the literal).
export const footerCreditLiteral = (root: string): string | null => {
  const file = path.join(root, 'src', 'data', 'footer.json');
  if (!fs.existsSync(file)) return null;
  try {
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    return typeof doc.credit === 'string' ? doc.credit : null;
  } catch {
    return null;
  }
};

export interface DocFacts {
  buildCommand: string;
  site: string;
  runtimeVersions: string;
  commit: string;
  date: string;
  placeholders: { placeholder: string; file: string }[];
  oversize: { file: string; bytes: number }[];
  rows: { row: Row; owner: Owner; action: string }[];
}

const DEFAULT_TEMPLATE = [
  '# Deploy guide',
  '',
  '## Before you deploy',
  '',
  'Fill every placeholder below, then run the build and deploy steps.',
  '',
  '{{placeholders}}',
  '',
  '## Steps',
  '',
  '1. Install and build: {{build_command}}',
  '2. Deploy the contents of dist/ to your host.',
  '3. Point the domain at the deployment (see INVENTORY.md for domains and storage).',
  '',
  '- Site URL: {{site}}',
  '- Runtime versions: {{runtime_versions}}',
  '- Source commit: {{commit}}',
  '- Generated: {{date}}',
  '',
  '## Media needing client-owned storage',
  '',
  '{{oversize_media}}',
  '',
  '## Handover inventory',
  '',
  'See INVENTORY.md.',
  '',
].join('\n');

export const renderDeploy = (template: string, facts: DocFacts): string =>
  template
    .replaceAll('{{build_command}}', facts.buildCommand)
    .replaceAll('{{site}}', facts.site)
    .replaceAll('{{runtime_versions}}', facts.runtimeVersions)
    .replaceAll('{{commit}}', facts.commit)
    .replaceAll('{{date}}', facts.date)
    .replaceAll('{{placeholders}}', facts.placeholders.length === 0
      ? '- none'
      : facts.placeholders.map((p) => '- ' + p.placeholder + ' in ' + p.file).join('\n'))
    .replaceAll('{{oversize_media}}', facts.oversize.length === 0
      ? '- none'
      : facts.oversize.map((o) => '- ' + o.file + ' (' + Math.ceil(o.bytes / (1024 * 1024)) + ' MiB) — move to storage the client owns').join('\n'))
    .replaceAll('{{inventory}}', facts.rows.length === 0
      ? '- none'
      : facts.rows.map(({ row, owner, action }) => '- ' + row.key + ' | ' + row.subject + ' | ' + owner + ' | ' + action).join('\n'));

export const renderInventory = (facts: DocFacts): string => {
  const lines = ['# Handover inventory', ''];
  for (const { row, owner, action } of facts.rows) {
    lines.push('- ' + row.key + ' | ' + row.subject + ' | ' + row.record + ' | ' + owner + ' | ' + action);
  }
  lines.push('', 'Account transfers, revocations, DNS changes and domain moves are human steps; this export performs none of them.', '');
  return lines.join('\n');
};

export const deployTemplate = (): string => {
  const kit = path.join(import.meta.dir, '..', '..', 'kit', 'deploy-guide.md');
  if (fs.existsSync(kit)) return fs.readFileSync(kit, 'utf8');
  return DEFAULT_TEMPLATE;
};

export interface ReviewData {
  residue: Hit[];
  unlisted: { path: string; source: string }[];
  newFindings: { detail: string }[];
  keptSources: string[];
  agentEdits: FileDiff[];
  changeList: string[];
  rows: { row: Row; owner: Owner; action: string }[];
  zipList: string[];
}

export const printReview = (data: ReviewData, emit: (line: string) => void): void => {
  if (data.residue.length === 0) emit('residue: none');
  else {
    emit('residue: ' + data.residue.length);
    for (const hit of data.residue) emit('  hit ' + hit.file + ': ' + hit.term);
  }
  if (data.unlisted.length === 0) emit('unlisted differences: none');
  else {
    emit('unlisted differences: ' + data.unlisted.length);
    for (const diff of data.unlisted) emit('  unlisted difference ' + diff.path + ' (' + diff.source + ')');
  }
  if (data.newFindings.length === 0) emit('new CSP findings: none');
  else {
    emit('new CSP findings: ' + data.newFindings.length);
    for (const finding of data.newFindings) emit('  CSP finding ' + finding.detail);
  }
  for (const kept of data.keptSources) emit('kept CSP source ' + kept + ' (still requested)');
  emit('agent edits:');
  if (data.agentEdits.length === 0) emit('  none');
  for (const edit of data.agentEdits) {
    emit('  ' + edit.path + ' (' + edit.kind + ')');
    for (const hunk of edit.hunks) emit('    ' + hunk);
  }
  emit('change list:');
  for (const line of data.changeList) emit('  ' + line);
  emit('inventory:');
  for (const { row, owner, action } of data.rows) emit('  row ' + row.key + ' | ' + row.subject + ' | ' + row.record + ' | ' + owner + ' | ' + action);
  emit('zip contents:');
  for (const name of data.zipList) emit('  ' + name);
};
