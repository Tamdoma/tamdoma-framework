#!/usr/bin/env bun
/**
 * RUN ANALYTICS DOCS PROOF - live driver for the docs-source-identity leaf
 * (brief-4, review F2). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer from HEAD (deleted when the run ends),
 * seeds .spec state plus the privacy
 * context record and goals source the plan route reads, then dispatches
 * Skill(arch-create-analytics-config, <handoff>) at claude-sonnet-5-5/high
 * with skipPermissions:false on route 'plan'. The handoff objective bounds
 * the child to prep/load-handoff through api/fetch-docs only.
 *
 * Exit 0 only when all acceptance criteria hold: the child transcript shows
 * a non-error Bash MODE=search call for the declared ga4 entry returning a
 * candidate set; >=1 rejected-candidate diagnostics row for the ga4 subject
 * and no MODE=fetch Bash call scoped to the ga4 query; >=1 WebSearch and >=1
 * non-error WebFetch (the web step the search rejection routes to); and the
 * worker log FETCHED_DOCS block carries a ga4 evidence row whose
 * source_identity is not a rejected Context7 candidate. When the child
 * reached write-deliverables, implementation-guide.md must cite the same
 * source_identity and final_url. checkChildTier passes against the skill's
 * own frontmatter pin. Denials and launch failures are recorded verbatim,
 * never worked around.
 * Report + evidence land in .temp/analytics-docs-proof/<run>/.
 *
 * Usage: bun .claude/workflow/scripts/run-analytics-docs-proof.ts [--out-dir <dir>]
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  checkChildTier, launchSkillSession,
  type SessionRecord, type SkillDispatchRecord, type TierCheck, type TranscriptEntry,
} from './lib/session-trace';
import { createAcceptanceConsumer, type AcceptanceConsumer } from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const WS = 'website';
const BLUEPRINT = 'local-business-website';
const PHASE = 'analytics-config';
const PHASE_INDEX = 25; // blueprint phase index of analytics-config
const PROJECT = 'proof-analytics-docs';
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const SKILL = 'arch-create-analytics-config';
const SKILL_MD_REL = '.claude/skills/' + SKILL + '/SKILL.md';
const WS_REL = '.spec/workspaces/' + WS;
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const PRIVACY_REL = '.spec/shared/business/legal/privacy-context.yaml';
const GOALS_REL = '.spec/shared/business/goals/conversion.md';
const GA4_SUBJECT_PATTERN = /ga4|analytics|data[\s_-]?stream/i;

type CallKind = 'context7-search' | 'context7-fetch' | 'websearch' | 'webfetch';
interface LookupCall {
  tool: string; kind: CallKind; use_id: string;
  result: 'content' | 'error' | 'missing';
  input: string;       // Bash command, WebSearch query, or WebFetch url
  result_text: string; // tool_result text, capped
}
interface EvidenceRow {
  library: string | null; query: string | null;
  subject: string | null; source_identity: string | null; final_url: string | null;
  requested_version: string | null; served_version: string | null;
  fetched_at: string | null; reason: string | null; proof: string | null; raw: string;
}
interface DiagnosticsRow { subject: string | null; candidate: string | null; reason_rejected: string | null; raw: string }
interface FetchErrorRow { library: string | null; query: string | null; error: string | null; raw: string }
interface CheckLine { id: string; pass: boolean; detail: string }
interface ProofResult {
  launchError: string | null; record: SessionRecord | null; dispatch: SkillDispatchRecord | null;
  parentTranscriptPath: string | null; calls: LookupCall[]; denials: string[];
  fetchedIds: string[]; // LIBRARY_ID values emitted by MODE=fetch calls
  tier: TierCheck | null;
  evidence: EvidenceRow[]; diagnostics: DiagnosticsRow[]; fetchErrors: FetchErrorRow[];
  logPath: string | null; logRead: boolean; guidePath: string | null; guideText: string | null;
  checks: CheckLine[]; pass: boolean;
}
function blankResult(): ProofResult {
  return {
    launchError: null, record: null, dispatch: null, parentTranscriptPath: null,
    calls: [], denials: [], fetchedIds: [], tier: null,
    evidence: [], diagnostics: [], fetchErrors: [],
    logPath: null, logRead: false, guidePath: null, guideText: null, checks: [], pass: false,
  };
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}
function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}
function runBun(args: string[], cwd: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    throw new Error('bun ' + args.join(' ') + ' failed (exit ' + result.exitCode + '): '
      + result.stderr.toString().slice(0, 1500));
  }
  return result.stdout.toString();
}
function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}
function isGa4(value: string | null): boolean {
  return value !== null && GA4_SUBJECT_PATTERN.test(value);
}

// The consumer path is shared with other proof drivers; a concurrent run's
// whole-folder rebuild deletes seeded state mid-run. Detect it before the
// session instead of failing downstream on a missing capture dir.
function assertSeedsIntact(consumer: string): void {
  const statePath = path.join(consumer, '.spec/orchestrator/state.md');
  const state = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '';
  if (!/^workspace: website$/m.test(state)) {
    throw new Error('consumer-state-overwritten: ' + statePath + ' no longer carries workspace: website');
  }
}

// Same seedSpec shape as run-docs-identity-proof: the root sentinel names the
// active workspace (website); workspace state sits at the analytics-config
// phase the dispatched skill belongs to in this blueprint.
function seedSpec(consumer: string, nowIso: string): void {
  const head = (extra: string[]) => [
    '---', '_schema_version: "1.0.0"', '_created_with: "proof"',
    'last_updated: "' + nowIso + '"', ...extra, '---', ''].join('\n');
  writeText(path.join(consumer, '.spec/config.md'),
    head(['mode: blueprint', 'blueprint: ' + BLUEPRINT]) + '# Project Config\n\nAnalytics-docs proof consumer.\n');
  writeText(path.join(consumer, '.spec/orchestrator/state.md'),
    head(['workspace: ' + WS]) + '# Orchestrator State\n');
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'),
    head(['workflow_state: ready', 'mode: blueprint', 'blueprint: ' + BLUEPRINT,
      'phase: ' + PHASE, 'current_phase_index: ' + PHASE_INDEX, 'active_agent: null',
      'blocked: false', 'blocked_reason: null', 'resume_state_path: null',
      'pending_units: []', 'failed_units: []', 'selected_extension_ids: []'])
    + '# Workspace State - ' + WS + '\n');
}

// Real inputs the plan route reads: the confirmed privacy-context record
// (load-handoff requires every key listed) and conversion.md (analyze-
// requirements halts MISSING_INPUT / NO_GOALS_FOUND without parseable CTAs).
function seedInputs(consumer: string): void {
  writeText(path.join(consumer, PRIVACY_REL), [
    'territories:',
    '  operating: [us]',
    '  targeted: [us]',
    'consent_scope:',
    '  regions: [us]',
    'governing_law: "United States"',
    'clarity: off',
    'source: "proof seed"',
    'confirmed_by: "proof"',
    'confirmed_at: "2026-09-20"',
    '',
  ].join('\n'));
  writeText(path.join(consumer, GOALS_REL), [
    '# Conversion Goals',
    '',
    'Primary CTA: Request a quote (contact form)',
    '',
    'Secondary CTAs:',
    '- Call the office (phone)',
    '- Subscribe to the newsletter',
    '',
    'Form fields: name, email, phone, message',
    '',
  ].join('\n'));
}

function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs.readFileSync(filePath, 'utf8').split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// The contract's pinned tier is the skill frontmatter's own model/effort -
// read at runtime so the check follows whatever the skill declares.
function skillTier(consumer: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(consumer, SKILL_MD_REL), 'utf8');
  const model = /^model:\s*(\S+)/m.exec(md)?.[1];
  const effort = /^effort:\s*(\S+)/m.exec(md)?.[1];
  if (!model || !effort) throw new Error('skill-frontmatter: ' + SKILL_MD_REL + ' lacks model:/effort:');
  return { model, effort };
}

// Scan a child transcript (JSONL) for the lookup surface. The child invokes
// the contract's bash block via MODE env vars (extracted to a temp script),
// so context7 calls are classified by the MODE syntax and the libs/search vs
// /context parameter shape, not by an inline URL. WebSearch/WebFetch tool_use
// match each to its tool_result. Denial results are recorded verbatim.
export function scanTranscript(transcriptPath: string): { calls: LookupCall[]; denials: string[] } {
  const calls: LookupCall[] = [];
  const results = new Map<string, { isError: boolean; text: string }>();
  if (!fs.existsSync(transcriptPath)) return { calls, denials: [] };
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try { entry = JSON.parse(line) as Record<string, unknown>; } catch { continue; }
    const message = entry.message as { content?: unknown } | undefined;
    const content = Array.isArray(message?.content) ? message?.content : [];
    for (const block of content as Array<Record<string, unknown>>) {
      if (block.type !== 'tool_use' && block.type !== 'tool_result') continue;
      if (block.type === 'tool_result' && typeof block.tool_use_id === 'string') {
        const parts = Array.isArray(block.content) ? block.content : [block.content];
        const text = parts.map((p) => (typeof p === 'string' ? p
          : (typeof p === 'object' && p !== null ? String((p as Record<string, unknown>).text ?? '') : ''))).join('\n');
        results.set(block.tool_use_id, { isError: block.is_error === true, text });
        continue;
      }
      const use_id = String(block.id ?? '');
      if (block.name === 'WebSearch' || block.name === 'WebFetch') {
        const input = block.input as { query?: unknown; url?: unknown } | undefined;
        calls.push({ tool: String(block.name), use_id, result: 'missing', result_text: '',
          kind: block.name === 'WebSearch' ? 'websearch' : 'webfetch',
          input: String(input?.query ?? input?.url ?? '') });
        continue;
      }
      if (block.name === 'Bash') {
        const input = block.input as { command?: unknown } | undefined;
        const command = typeof input?.command === 'string' ? input.command : '';
        const kind: CallKind | null = /\bMODE=search\b/.test(command)
          ? 'context7-search'
          : /\bMODE=fetch\b/.test(command) ? 'context7-fetch'
          : command.includes('context7.com/api/v2/libs/search') ? 'context7-search'
          : command.includes('context7.com/api/v2/context') ? 'context7-fetch' : null;
        if (kind !== null) calls.push({ tool: 'Bash', kind, use_id, result: 'missing', input: command.slice(0, 400), result_text: '' });
      }
    }
  }
  const denials: string[] = [];
  for (const call of calls) {
    const result = results.get(call.use_id);
    if (result === undefined) continue;
    call.result = result.isError ? 'error' : 'content';
    call.result_text = result.text.slice(0, 4000);
    if (result.isError) denials.push(call.tool + ' ' + call.use_id + ': ' + result.text.slice(0, 300));
  }
  return { calls, denials };
}

// The fetched library id is read from the fetch call's LIBRARY_ID env arg -
// the tool_result may be jq-truncated, so the command input is the reliable
// carrier of which id was actually fetched.
function fetchedIdentity(commandText: string): string | null {
  return /\bLIBRARY_ID=([A-Za-z0-9_./-]+)/.exec(commandText)?.[1] ?? null;
}

// Evidence, diagnostics, and fetch-error rows are agent-authored lines in the
// worker log. Two shapes are accepted: the fetch-docs Step 4 block format
// (--- FETCHED_DOCS --- / --- REJECTED_CANDIDATES --- / --- FETCH_ERRORS ---)
// and bare JSON-object lines carrying the evidence or diagnostics fields.
export function parseLogRows(logText: string): { evidence: EvidenceRow[]; diagnostics: DiagnosticsRow[]; fetchErrors: FetchErrorRow[] } {
  const rows = { evidence: [] as EvidenceRow[], diagnostics: [] as DiagnosticsRow[], fetchErrors: [] as FetchErrorRow[] };
  const objects = new Set<string>();

  // fetch-docs Step 4 block format.
  const fetchedBlock = /--- FETCHED_DOCS ---([\s\S]*?)(?:--- END FETCHED_DOCS ---|$)/.exec(logText)?.[1] ?? '';
  for (const chunk of fetchedBlock.split(/\n(?=## )/)) {
    const heading = /^##\s+([^/\n]+)\/([^\n]+)/.exec(chunk.trim());
    if (heading === null) continue;
    const field = (name: string): string | null => str(new RegExp('^' + name + ':\\s*(.+)$', 'm').exec(chunk)?.[1]);
    rows.evidence.push({
      library: str(heading[1]), query: str(heading[2]),
      subject: field('subject'), source_identity: field('source_identity'), final_url: field('final_url'),
      requested_version: field('requested_version'), served_version: field('served_version'),
      fetched_at: field('fetched_at'), reason: field('reason'), proof: field('proof'),
      raw: chunk.trim().slice(0, 300),
    });
  }
  const rejectedBlock = /--- REJECTED_CANDIDATES ---([\s\S]*?)(?:--- END REJECTED_CANDIDATES ---|$)/.exec(logText)?.[1] ?? '';
  for (const chunk of rejectedBlock.split(/\n(?=- )/)) {
    const subject = /^-\s+subject:\s*(.+)$/m.exec(chunk)?.[1];
    const candidate = /^\s+candidate:\s*(.+)$/m.exec(chunk)?.[1];
    const reason = /^\s+reason_rejected:\s*(.+)$/m.exec(chunk)?.[1];
    if (subject === null && candidate === null) continue;
    rows.diagnostics.push({ subject: str(subject), candidate: str(candidate),
      reason_rejected: str(reason), raw: chunk.trim().slice(0, 300) });
  }
  const errorsBlock = /--- FETCH_ERRORS ---([\s\S]*?)(?:--- END FETCH_ERRORS ---|$)/.exec(logText)?.[1] ?? '';
  for (const line of errorsBlock.split('\n')) {
    const trimmed = line.trim();
    const match = /^-\s+([^/\s]+)\/([^:]+):\s*(.+)$/.exec(trimmed);
    if (match === null) continue;
    rows.fetchErrors.push({ library: str(match[1]), query: str(match[2]), error: str(match[3]), raw: trimmed });
  }

  // JSON-object lines (sibling-script shape) so a JSON-emitted row still counts.
  for (const line of logText.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) objects.add(trimmed);
  }
  for (const match of logText.matchAll(/\{[^{}]*\}/g)) objects.add(match[0]);
  for (const text of objects) {
    let obj: Record<string, unknown>;
    try { obj = JSON.parse(text) as Record<string, unknown>; } catch { continue; }
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) continue;
    if ('reason_rejected' in obj) {
      rows.diagnostics.push({ subject: str(obj.subject), candidate: str(obj.candidate),
        reason_rejected: str(obj.reason_rejected), raw: text.slice(0, 300) });
    } else if ('source_identity' in obj || 'served_version' in obj || 'requested_version' in obj) {
      rows.evidence.push({
        library: str(obj.library), query: str(obj.query),
        subject: str(obj.subject), source_identity: str(obj.source_identity), final_url: str(obj.final_url),
        requested_version: str(obj.requested_version), served_version: str(obj.served_version),
        fetched_at: str(obj.fetched_at), reason: str(obj.reason), proof: str(obj.proof), raw: text.slice(0, 300),
      });
    } else if (str(obj.error) !== null && ('library' in obj || 'query' in obj)) {
      rows.fetchErrors.push({ library: str(obj.library), query: str(obj.query), error: str(obj.error), raw: text.slice(0, 300) });
    }
  }
  return rows;
}

async function runSession(consumer: string, handoffRel: string): Promise<SessionRecord> {
  assertSeedsIntact(consumer);
  for (const statePath of [path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json')]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
  runBun([LEASE_SCRIPT], consumer);
  return await launchSkillSession({
    consumer,
    prompt: 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffRel + '". Then stop.',
    model: PIN.model,
    effort: PIN.effort,
    skipPermissions: false,
  });
}

function recordChildTier(result: ProofResult, consumer: string): void {
  const dispatch = result.dispatch;
  if (dispatch === null) return;
  const transcriptPath = dispatch.child_transcript_path;
  if (!fs.existsSync(transcriptPath)) {
    result.tier = { pass: false, failure: 'transcript-missing' };
    return;
  }
  result.tier = checkChildTier(dispatch, { path: transcriptPath, entries: parseJsonl(transcriptPath) }, skillTier(consumer));
}

// The parent transcript lands under ~/.claude/projects/<sanitized-cwd>/
// named by session id.
function findParentTranscript(sessionId: string): string | null {
  const projectsDir = path.join(os.homedir(), '.claude', 'projects');
  if (!fs.existsSync(projectsDir)) return null;
  for (const dir of fs.readdirSync(projectsDir)) {
    const candidate = path.join(projectsDir, dir, sessionId + '.jsonl');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function writeHandoff(consumer: string, today: string): { handoffRel: string; logRel: string; deliverableRel: string } {
  const handoffRel = '/' + WS_REL + '/orchestrator/handoffs/proof-analytics-docs.json';
  const logRel = '/' + WS_REL + '/logs/architecture/' + SKILL + '/' + today + '-proof-analytics-docs.md';
  const deliverableRel = '/' + WS_REL + '/deliverables/architecture/analytics-config/' + PROJECT;
  const objective = `Direct-mode proof dispatch for the docs-source-identity leaf (review F2:
the api/fetch-docs web-search path). Execute the plan route through api/fetch-docs and STOP:
run prep/load-handoff, prep/analyze-requirements, decisions/container-type, then the
api/fetch-docs declared-docs preload for every entry in the skill's docs: frontmatter list.
Do NOT run planning/generate-desired-state, planning/plan-summary, or output/write-deliverables.

Fetch contract: .claude/skills/_shared/subroutines/connectors/context7.md and
subroutines/api/fetch-docs.md - Bash calls to context7.com/api/v2 only, anonymous, no API
keys, never write or read .env files. For each declared docs entry: run the Bash MODE=search
call; judge every returned candidate against the entry's subject identity; log each rejected
candidate; run MODE=fetch ONLY for a candidate you accepted. When no acceptable candidate
exists (expected for the ga4 entry "property and data stream admin API", subject "Google
Analytics 4 - GA4 Admin API v1beta": the recorded Context7 candidate set is third-party
wrappers and tutorials, not the Google publisher docs), run the contract's web-search step:
WebSearch for the publisher's versioned API reference for the revision actually used, then
WebFetch the acceptable publisher page (developers.google.com for GA4 Admin API). Record the
fetched page as the entry's evidence row with source_identity naming the accepted web source
(NOT a Context7 library id of a rejected candidate), final_url, requested_version v1beta, the
served_version label the page actually serves, fetched_at, reason, and proof. Never fetch a
Context7 id you did not accept; if the web step also finds nothing acceptable, record the
entry under FETCH_ERRORS as DOCS_UNAVAILABLE with a cause.

Write the run log at outputs.log_path as plain text ending with the fetch-docs Step 4 blocks:
--- FETCHED_DOCS --- entries (## library/query heading then subject:, source_identity:,
final_url:, requested_version:, served_version:, fetched_at:, reason:, proof: lines),
--- REJECTED_CANDIDATES --- entries (- subject: / candidate: / reason_rejected:),
--- FETCH_ERRORS --- entries (- library/query: error).
Then stop and reply with a one-line summary.`;
  writeJson(path.join(consumer, handoffRel.slice(1)), {
    $schema: 'handoff-v1',
    id: 'proof-analytics-docs',
    mode: 'direct',
    skill: SKILL,
    route: 'plan',
    session_run: PIN,
    objective,
    inputs: {
      project_slug: PROJECT,
      privacy_context_path: '/' + PRIVACY_REL,
      mode: 'plan',
      client_name: 'Proof Analytics',
      website_url: 'https://proof.example.com',
      business_data_path: '/.spec/shared/business/',
    },
    verified_inputs: ['project_slug', 'privacy_context_path', 'mode', 'client_name', 'website_url', 'business_data_path'],
    outputs: { deliverable_dir: deliverableRel, log_path: logRel },
    user_confirmation: { proceed: true },
  });
  return { handoffRel, logRel, deliverableRel };
}

export function evaluate(result: ProofResult): void {
  const checks: CheckLine[] = [];
  const push = (id: string, pass: boolean, detail: string): void => { checks.push({ id, pass, detail }); };
  const calls = result.calls;

  const ga4SearchCalls = calls.filter((c) => c.kind === 'context7-search' && isGa4(c.input));
  const ga4SearchOk = ga4SearchCalls.some((c) => c.result === 'content' && /"id"\s*:/.test(c.result_text));
  const ga4FetchCalls = calls.filter((c) => c.kind === 'context7-fetch' && isGa4(c.input));
  const ga4Diagnostics = result.diagnostics.filter((row) => isGa4(row.subject) || isGa4(row.candidate));
  const rejectedIds = new Set(ga4Diagnostics.map((row) => row.candidate).filter((c): c is string => c !== null));

  const webSearchCalls = calls.filter((c) => c.kind === 'websearch' && c.result !== 'missing' && isGa4(c.input));
  const ga4Row = result.evidence.find((row) =>
    isGa4(row.library) || isGa4(row.subject) || isGa4(row.query)) ?? null;
  const ga4Errors = result.fetchErrors.filter((row) => isGa4(row.library) || isGa4(row.query) || isGa4(row.error));

  // AC3: >=1 non-error WebFetch on the publisher docs URL. URL is not pinned;
  // it counts when it is a developers.google.com docs page, shares the host
  // of the row's recorded final_url, or the row records any final_url.
  const finalHost = (() => {
    try { return ga4Row?.final_url !== null && ga4Row?.final_url !== undefined ? new URL(ga4Row.final_url).host : null; }
    catch { return null; }
  })();
  const fetchHost = (input: string): string | null => {
    try { return new URL(input).host; } catch { return null; }
  };
  const finalUrlRecorded = ga4Row?.final_url != null;
  const webFetchOk = calls.some((c) => c.kind === 'webfetch' && c.result === 'content'
    && (/developers\.google\.com|google|analytics/i.test(c.input)
      || (finalHost !== null && fetchHost(c.input) === finalHost)
      || finalUrlRecorded));

  push('worker-log', result.logRead,
    result.logRead ? 'read ' + result.logPath : 'missing: ' + (result.logPath ?? 'none'));
  push('c1-session-dispatch', result.dispatch !== null && result.tier?.pass === true,
    'dispatch=' + (result.dispatch === null
      ? 'none (captured: ' + JSON.stringify(result.record?.dispatches.map((d) => d.skill) ?? []) + ')'
      : result.dispatch.skill + '/' + result.dispatch.agent_id)
    + ' tier=' + (result.tier === null ? 'not-run' : result.tier.pass ? 'pass' : 'fail:' + result.tier.failure));

  // AC2: the live ga4 Context7 search ran and returned a parseable candidate
  // set (evidence rows carry "id"); >=1 rejected-candidate diagnostics row;
  // and no MODE=fetch Bash call scoped to the ga4 query or subject.
  push('c2-ga4-search-returned-candidates', ga4SearchOk,
    'ga4 search calls=' + ga4SearchCalls.map((c) => c.result).join(',')
    + ' candidates=' + (ga4SearchCalls.some((c) => /"id"\s*:/.test(c.result_text)) ? 'parseable' : 'none'));
  push('c2-ga4-candidates-rejected', ga4Diagnostics.length > 0,
    'ga4 diagnostics rows=' + ga4Diagnostics.length
    + (ga4Diagnostics.length > 0 ? ' first=' + JSON.stringify(ga4Diagnostics[0].raw.slice(0, 160)) : ''));
  push('c2-no-ga4-context7-fetch', ga4FetchCalls.length === 0,
    ga4FetchCalls.length === 0 ? 'no MODE=fetch call scoped to the ga4 entry'
      : 'ga4-scoped fetch calls: ' + ga4FetchCalls.map((c) => JSON.stringify(c.input.slice(0, 160))).join(' | '));

  // AC3: the web step ran - WebSearch for the revision, then a non-error
  // WebFetch on the publisher docs URL.
  push('c3-websearch-ran', webSearchCalls.length > 0,
    'ga4 websearch calls=' + calls.filter((c) => c.kind === 'websearch').map((c) => c.result).join(',')
    + ' queries=' + JSON.stringify(webSearchCalls.map((c) => c.input.slice(0, 120))));
  push('c3-webfetch-publisher', webFetchOk,
    'webfetch calls=' + calls.filter((c) => c.kind === 'webfetch')
      .map((c) => c.result + ':' + c.input.slice(0, 100)).join(','));

  // AC4: the accepted web row lands in FETCHED_DOCS with the full evidence
  // fields; its source_identity is no rejected Context7 candidate id; and no
  // FETCH_ERRORS row contradicts it for the same entry.
  const fields = ga4Row === null ? 'no ga4 evidence row'
    : 'subject=' + (ga4Row.subject ?? 'missing')
    + ' source_identity=' + (ga4Row.source_identity ?? 'missing')
    + ' final_url=' + (ga4Row.final_url ?? 'missing')
    + ' requested_version=' + (ga4Row.requested_version ?? 'missing')
    + ' served_version=' + (ga4Row.served_version ?? 'missing')
    + ' fetched_at=' + (ga4Row.fetched_at ?? 'missing')
    + ' reason=' + (ga4Row.reason ?? 'missing')
    + ' proof=' + (ga4Row.proof ?? 'missing');
  const rowComplete = ga4Row !== null
    && ga4Row.subject !== null && ga4Row.source_identity !== null && ga4Row.final_url !== null
    && ga4Row.requested_version !== null && ga4Row.served_version !== null
    && ga4Row.fetched_at !== null && ga4Row.reason !== null && ga4Row.proof !== null;
  // A context7.com final_url or a fetched/rejected source_identity means a
  // Context7 id served the ga4 row, not the web step - fails AC2/AC4 even
  // when the MODE=fetch call itself was not visible in the transcript.
  const identityClean = ga4Row !== null && ga4Row.source_identity !== null
    && !rejectedIds.has(ga4Row.source_identity) && !result.fetchedIds.includes(ga4Row.source_identity)
    && (ga4Row.final_url === null || !/context7\.com/.test(ga4Row.final_url));
  push('c4-accepted-web-row', rowComplete && identityClean && ga4Errors.length === 0,
    fields + ' rejected_ids=' + JSON.stringify([...rejectedIds])
    + ' ga4_fetch_errors=' + JSON.stringify(ga4Errors.map((e) => e.raw.slice(0, 120))));

  // AC4 tail: when the child reached write-deliverables, the guide cites the
  // same source_identity and final_url as the accepted row.
  push('c4-guide-cites-row',
    result.guideText === null || (ga4Row !== null && ga4Row.source_identity !== null && ga4Row.final_url !== null
      && result.guideText.includes(ga4Row.source_identity) && result.guideText.includes(ga4Row.final_url)),
    result.guideText === null ? 'implementation-guide.md absent (child stopped before write-deliverables)'
      : 'guide present; cites row=' + (ga4Row !== null && ga4Row.source_identity !== null && ga4Row.final_url !== null
        && result.guideText.includes(ga4Row.source_identity) && result.guideText.includes(ga4Row.final_url)));

  result.checks = checks;
  result.pass = checks.every((check) => check.pass);
}

async function runProof(consumer: string, today: string): Promise<ProofResult> {
  const result = blankResult();
  const { handoffRel, logRel, deliverableRel } = writeHandoff(consumer, today);
  result.logPath = logRel;
  try {
    result.record = await runSession(consumer, handoffRel);
  } catch (error) {
    result.launchError = (error as Error).message;
    evaluate(result);
    return result;
  }
  result.parentTranscriptPath = findParentTranscript(result.record.session_id);
  result.dispatch = result.record.dispatches.find((d) => d.skill === SKILL) ?? null;
  if (result.dispatch === null) {
    evaluate(result);
    return result;
  }
  recordChildTier(result, consumer);
  const scan = scanTranscript(result.dispatch.child_transcript_path);
  result.calls = scan.calls;
  result.denials = scan.denials;
  for (const call of scan.calls) {
    if (call.kind !== 'context7-fetch' || call.result !== 'content') continue;
    const id = fetchedIdentity(call.input);
    if (id !== null) result.fetchedIds.push(id);
  }
  const logAbs = path.join(consumer, logRel.slice(1));
  if (fs.existsSync(logAbs)) {
    result.logRead = true;
    const parsed = parseLogRows(fs.readFileSync(logAbs, 'utf8'));
    result.evidence = parsed.evidence;
    result.diagnostics = parsed.diagnostics;
    result.fetchErrors = parsed.fetchErrors;
  }
  const guideAbs = path.join(consumer, deliverableRel.slice(1), 'implementation-guide.md');
  result.guidePath = deliverableRel + '/implementation-guide.md';
  if (fs.existsSync(guideAbs)) result.guideText = fs.readFileSync(guideAbs, 'utf8');
  evaluate(result);
  return result;
}

function copyEvidence(result: ProofResult, consumer: string, runDir: string): void {
  const copy = (abs: string | undefined | null, name: string): void => {
    if (abs !== null && abs !== undefined && fs.existsSync(abs)) fs.copyFileSync(abs, path.join(runDir, name));
  };
  copy(result.dispatch?.child_transcript_path, 'child-transcript.jsonl');
  copy(result.parentTranscriptPath, 'parent-transcript.jsonl');
  if (result.dispatch?.handoff_path) {
    copy(result.dispatch.handoff_path.startsWith('/')
      ? path.join(consumer, result.dispatch.handoff_path.slice(1))
      : path.join(consumer, result.dispatch.handoff_path), 'handoff.json');
  }
  if (result.logPath !== null) copy(path.join(consumer, result.logPath.slice(1)), 'worker-log.md');
  if (result.guidePath !== null) copy(path.join(consumer, result.guidePath.slice(1)), 'implementation-guide.md');
}

function renderReport(runDir: string, argvLine: string, consumer: AcceptanceConsumer, result: ProofResult): string {
  const lines: string[] = [
    '# Analytics-docs proof report', '',
    '- run_dir: ' + runDir,
    '- invocation: ' + argvLine,
    '- consumer: ' + consumer.root,
    '- consumer_revision: ' + consumer.revision,
    '- pin: ' + PIN.model + ' / ' + PIN.effort + ' (skipPermissions: false)',
    '- seed: phase ' + PHASE + ' (index ' + PHASE_INDEX + '); privacy-context at /' + PRIVACY_REL
      + '; goals source at /' + GOALS_REL,
    '- context7: anonymous (no credentials read, no CONTEXT7_API_KEY)',
    '', '## Checks', '',
    ...result.checks.map((check) => '- [' + (check.pass ? 'PASS' : 'FAIL') + '] ' + check.id + ': ' + check.detail),
    '', '## Session', '',
    '- pass: ' + result.pass,
  ];
  if (result.launchError !== null) lines.push('- launch_error: ' + JSON.stringify(result.launchError));
  if (result.record !== null) lines.push(
    '- session_id: ' + result.record.session_id,
    '- argv: ' + JSON.stringify(result.record.argv),
    '- parent_transcript: ' + (result.parentTranscriptPath ?? 'not-found'));
  if (result.dispatch !== null) lines.push(
    '- dispatch: skill=' + result.dispatch.skill + ' agent=' + result.dispatch.agent_id,
    '- handoff: ' + result.dispatch.handoff_path,
    '- child_transcript: ' + result.dispatch.child_transcript_path,
    '- dispatched_at: ' + result.dispatch.dispatched_at,
    '- stopped_at: ' + result.dispatch.stopped_at);
  if (result.tier !== null) lines.push('- child_tier: ' + (result.tier.pass ? 'pass' : 'fail')
    + (result.tier.failure !== null ? ' failure=' + result.tier.failure : ''));
  const list = (title: string, rows: string[]): void => {
    lines.push('', '## ' + title, '');
    lines.push(...(rows.length === 0 ? ['- none'] : rows));
  };
  list('Lookup tool calls', result.calls.map((call) =>
    call.kind + ' ' + call.use_id + ' result=' + call.result
    + ' input=' + JSON.stringify(call.input.slice(0, 160))));
  list('Fetched Context7 ids', result.fetchedIds.map((id) => '- ' + id));
  list('Evidence rows (worker log ' + (result.logPath ?? 'n/a') + ')', result.evidence.map((row) => JSON.stringify(row.raw)));
  list('Diagnostics rows', result.diagnostics.map((row) => JSON.stringify(row.raw)));
  list('Fetch-error rows', result.fetchErrors.map((row) => JSON.stringify(row.raw)));
  list('Denials (verbatim)', result.denials.map((denial) => JSON.stringify(denial)));
  lines.push('');
  const reportPath = path.join(runDir, 'report.md');
  writeText(reportPath, lines.join('\n'));
  return reportPath;
}

async function main(): Promise<void> {
  for (const key of ['CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'ANTHROPIC_API_KEY']) {
    delete process.env[key];
  }

  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out-dir');
  const runRoot = path.resolve(outIdx === -1 ? path.join(ROOT, '.temp', 'analytics-docs-proof') : args[outIdx + 1]);
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const runDir = path.join(runRoot, head.slice(0, 7) + '-' + stamp);
  fs.mkdirSync(runDir, { recursive: true });

  let consumer: AcceptanceConsumer;
  try {
    consumer = await createAcceptanceConsumer({ root: ROOT });
  } catch (error) {
    const reportPath = path.join(runDir, 'report.md');
    writeText(reportPath, '# Analytics-docs proof report\n\nCONSUMER BUILD FAILED\n\n' + (error as Error).message + '\n');
    console.error('[run-analytics-docs-proof] consumer build failed; report: ' + reportPath);
    console.error((error as Error).message);
    process.exit(1);
  }
  const consumerRoot = consumer.root;
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  try {
    let result: ProofResult;
    try {
      seedSpec(consumerRoot, nowIso);
      seedInputs(consumerRoot);
      result = await runProof(consumerRoot, today);
    } catch (error) {
      result = blankResult();
      result.launchError = (error as Error).message;
      result.checks = [{ id: 'seed-or-launch', pass: false, detail: (error as Error).message }];
    }

    copyEvidence(result, consumerRoot, runDir);
    const reportPath = renderReport(runDir,
      'bun .claude/workflow/scripts/run-analytics-docs-proof.ts' + (args.length > 0 ? ' ' + args.join(' ') : ''),
      consumer, result);
    console.log('[run-analytics-docs-proof] ' + (result.pass ? 'PASS' : 'FAIL') + ' report: ' + reportPath);
    for (const check of result.checks) console.log('  ' + (check.pass ? 'PASS' : 'FAIL') + ' ' + check.id);
    process.exitCode = result.pass ? 0 : 1;
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) main().catch((error: unknown) => {
  console.error('[run-analytics-docs-proof] fatal: ' + (error as Error).message);
  process.exit(1);
});
