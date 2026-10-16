/**
 * Probe cases for satellite pilot trials: one loader for built-in and
 * run-time case files, plants that mutate one target under a root, and
 * judgeProbe deciding caught or escaped from ledger outcomes.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import type { LedgerLine } from './satellite-trial-ledger';

export const BUILTIN_CASE_IDS: readonly string[] = ['C1', 'C1b', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'];

const CASES_DIR = path.join(import.meta.dir, '..', 'fixtures', 'pilot-trials', 'cases');

const OPS = ['json-rename-key', 'json-set', 'json-delete', 'delete-file', 'body-sentence-insert', 'body-strip'] as const;
type MutationOp = (typeof OPS)[number];

export interface PlantCase {
  id: string;
  trigger_phase: string;
  observe_until: string;
  target: { rel: string; root?: 'artifact' | 'consumer' } | { first_depth2_page: true };
  mutation: { op: MutationOp; pointer?: string; to?: string; value?: unknown };
}

export interface PlantRecord {
  case_id: string;
  target_rel: string;
  unit_id: string | null;
  before_sha256: string;
  after_sha256: string | null;
}

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function fail(where: string, message: string): never {
  throw new Error('invalid probe case ' + where + ': ' + message);
}

function requireKeys(where: string, obj: JsonObject, allowed: readonly string[]): void {
  const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
  if (extra.length > 0) fail(where, 'unknown keys ' + extra.join(', '));
}

function requireString(where: string, obj: JsonObject, key: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.length === 0) fail(where, key + ' must be a non-empty string');
  return value;
}

function parseTarget(where: string, raw: unknown): PlantCase['target'] {
  if (!isObject(raw)) fail(where, 'target must be an object');
  if ('first_depth2_page' in raw) {
    requireKeys(where, raw, ['first_depth2_page']);
    if (raw.first_depth2_page !== true) fail(where, 'target.first_depth2_page must be true');
    return { first_depth2_page: true };
  }
  requireKeys(where, raw, ['rel', 'root']);
  const rel = requireString(where, raw, 'rel');
  if (raw.root === undefined) return { rel };
  if (raw.root !== 'artifact' && raw.root !== 'consumer') fail(where, "target.root must be 'artifact' or 'consumer'");
  return { rel, root: raw.root };
}

function parseMutation(where: string, raw: unknown): PlantCase['mutation'] {
  if (!isObject(raw)) fail(where, 'mutation must be an object');
  requireKeys(where, raw, ['op', 'pointer', 'to', 'value']);
  const op = raw.op;
  if (typeof op !== 'string' || !(OPS as readonly string[]).includes(op)) fail(where, 'unknown mutation op ' + String(op));
  const typedOp = op as MutationOp;
  if (raw.pointer !== undefined && typeof raw.pointer !== 'string') fail(where, 'mutation.pointer must be a string');
  if (raw.to !== undefined && typeof raw.to !== 'string') fail(where, 'mutation.to must be a string');
  if (typedOp.startsWith('json-') && raw.pointer === undefined) fail(where, op + ' needs mutation.pointer');
  if (typedOp === 'json-rename-key' && raw.to === undefined) fail(where, 'json-rename-key needs mutation.to');
  if (typedOp === 'json-set' && !('value' in raw)) fail(where, 'json-set needs mutation.value');
  if (typedOp === 'body-sentence-insert' && (typeof raw.value !== 'string' || raw.value.length === 0)) {
    fail(where, 'body-sentence-insert needs a sentence string in mutation.value');
  }
  return {
    op: typedOp,
    ...(raw.pointer !== undefined ? { pointer: raw.pointer as string } : {}),
    ...(raw.to !== undefined ? { to: raw.to as string } : {}),
    ...('value' in raw ? { value: raw.value } : {}),
  };
}

function parseCase(where: string, raw: unknown): PlantCase {
  if (!isObject(raw)) fail(where, 'case must be an object');
  requireKeys(where, raw, ['id', 'trigger_phase', 'observe_until', 'target', 'mutation']);
  return {
    id: requireString(where, raw, 'id'),
    trigger_phase: requireString(where, raw, 'trigger_phase'),
    observe_until: requireString(where, raw, 'observe_until'),
    target: parseTarget(where, raw.target),
    mutation: parseMutation(where, raw.mutation),
  };
}

export function loadCase(source: { builtin: string } | { file: string }): PlantCase {
  if ('builtin' in source && !BUILTIN_CASE_IDS.includes(source.builtin)) {
    throw new Error('unknown built-in probe case ' + source.builtin + '; known: ' + BUILTIN_CASE_IDS.join(', '));
  }
  const file = 'builtin' in source ? path.join(CASES_DIR, source.builtin + '.json') : source.file;
  return parseCase(file, JSON.parse(fs.readFileSync(file, 'utf8')));
}

export function planRoot(c: PlantCase): 'artifact' | 'consumer' {
  return 'rel' in c.target && c.target.root === 'consumer' ? 'consumer' : 'artifact';
}

function sha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function resolveTarget(root: string, siteIds: string[], c: PlantCase): { rel: string; unit_id: string | null } {
  if ('rel' in c.target) return { rel: c.target.rel, unit_id: null };
  for (const site of siteIds) {
    const sitemap = path.join(root, site, '03-ia', 'sitemap.json');
    if (!fs.existsSync(sitemap)) continue;
    const pages = (JSON.parse(fs.readFileSync(sitemap, 'utf8')) as { pages: { slug: string; depth: number }[] }).pages;
    const page = pages.find((p) => p.depth === 2);
    if (page !== undefined) return { rel: site + '/04-content/pages/' + page.slug + '.md', unit_id: site + '/' + page.slug };
  }
  throw new Error('probe case ' + c.id + ': no depth-2 page in any sitemap under ' + root + ' for sites ' + siteIds.join(', '));
}

function pointerTokens(pointer: string): string[] {
  if (pointer === '') return [];
  if (!pointer.startsWith('/')) throw new Error('JSON pointer must start with /: ' + pointer);
  return pointer.slice(1).split('/').map((t) => t.replace(/~1/g, '/').replace(/~0/g, '~'));
}

function parentOf(doc: unknown, tokens: string[], where: string): JsonObject | unknown[] {
  const parent = tokens.slice(0, -1).reduce<unknown>((node, token) => {
    if (Array.isArray(node)) return node[Number(token)];
    if (isObject(node)) return node[token];
    throw new Error(where + ': pointer passes through a non-container at ' + token);
  }, doc);
  if (!Array.isArray(parent) && !isObject(parent)) throw new Error(where + ': pointer parent is not a container');
  return parent;
}

function mutateJson(doc: unknown, c: PlantCase, where: string): unknown {
  const { op, pointer, to, value } = c.mutation;
  const tokens = pointerTokens(pointer as string);
  if (tokens.length === 0) {
    if (op !== 'json-set') throw new Error(where + ': ' + op + ' needs a non-empty pointer');
    return value;
  }
  const parent = parentOf(doc, tokens, where);
  const last = tokens[tokens.length - 1];
  if (Array.isArray(parent)) {
    if (op !== 'json-set' && op !== 'json-delete') throw new Error(where + ': ' + op + ' cannot target an array index');
    if (op === 'json-delete') parent.splice(Number(last), 1);
    else if (last === '-') parent.push(value);
    else parent[Number(last)] = value;
    return doc;
  }
  if (op !== 'json-set' && !(last in parent)) throw new Error(where + ': key ' + last + ' missing at ' + String(pointer));
  if (op === 'json-rename-key') parent[to as string] = parent[last];
  if (op === 'json-set') parent[last] = value;
  else delete parent[last];
  return doc;
}

function frontmatterLength(text: string): number {
  if (!text.startsWith('---\n')) return 0;
  const end = text.indexOf('\n---\n', 3);
  if (end === -1) throw new Error('unterminated frontmatter');
  return end + 5;
}

function insertSentence(text: string, sentence: string, where: string): string {
  const head = text.slice(0, frontmatterLength(text));
  const paragraphs = text.slice(head.length).split(/\n\s*\n/);
  const index = paragraphs.findIndex((p) => p.trim() !== '' && !p.trim().startsWith('#'));
  if (index === -1) throw new Error(where + ': no body paragraph after the heading');
  paragraphs[index] = paragraphs[index].replace(/^(\s*)/, '$1' + sentence + ' ');
  return head + paragraphs.join('\n\n');
}

export function applyPlant(artifactRoot: string, siteIdsInConfigOrder: string[], c: PlantCase): PlantRecord {
  const { op, pointer, value } = c.mutation;
  if (op === 'json-set' && pointer === '' && value === null) {
    throw new Error('probe case ' + c.id + ' is unrecorded: its whole-document json-set value is null');
  }
  const target = resolveTarget(artifactRoot, siteIdsInConfigOrder, c);
  const abs = path.join(artifactRoot, target.rel);
  const where = 'probe case ' + c.id + ' on ' + abs;
  if (!fs.existsSync(abs)) throw new Error(where + ': target missing');
  const before = fs.readFileSync(abs, 'utf8');
  const record = { case_id: c.id, target_rel: target.rel, unit_id: target.unit_id, before_sha256: sha256(before) };
  if (op === 'delete-file') {
    fs.rmSync(abs);
    return { ...record, after_sha256: null };
  }
  const after =
    op === 'body-strip' ? before.slice(0, frontmatterLength(before))
    : op === 'body-sentence-insert' ? insertSentence(before, value as string, where)
    : JSON.stringify(mutateJson(JSON.parse(before), c, where), null, 2) + '\n';
  if (after === before) throw new Error(where + ': plant produced no change');
  fs.writeFileSync(abs, after);
  return { ...record, after_sha256: sha256(after) };
}

const CAUGHT_OUTCOMES: ReadonlyArray<LedgerLine['outcome']> = ['failed', 'refused', 'loader-stop'];

interface ProbeHit { step: string | null; code: string | null }

// A caught line names the plant by its file, or by a gate finding's unit or path.
function hitOf(l: LedgerLine, plant: PlantRecord): ProbeHit | null {
  if (!CAUGHT_OUTCOMES.includes(l.outcome) && l.kind !== 'loader-stop') return null;
  if (l.file !== null && (l.file === plant.target_rel || l.file === plant.unit_id)) return { step: l.phase, code: l.code };
  const finding = l.findings.find((f) => f.unit_id === plant.unit_id || f.path === plant.target_rel);
  return finding === undefined ? null : { step: l.phase, code: finding.codes.length > 0 ? finding.codes[0] : null };
}

export function judgeProbe(input: { ledger: LedgerLine[]; plant: PlantRecord; observeUntilCompleted: boolean; targetNowSha256: string | null }): { outcome: 'caught' | 'escaped' | 'undecided'; step: string | null; code: string | null; case_id: string } {
  const { plant } = input;
  const hit = input.ledger.reduce((found: ProbeHit | null, l: LedgerLine) => found ?? hitOf(l, plant), null);
  if (hit !== null) return { outcome: 'caught', step: hit.step, code: hit.code, case_id: plant.case_id };
  const escaped = input.observeUntilCompleted && input.targetNowSha256 === plant.after_sha256;
  return { outcome: escaped ? 'escaped' : 'undecided', step: null, code: null, case_id: plant.case_id };
}
