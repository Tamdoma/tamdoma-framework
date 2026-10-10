#!/usr/bin/env bun
/**
 * RUN DOCS IDENTITY PROOF - live driver for the docs-source-identity leaf
 * (plan D8; done-criteria 1-4, 7-9). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer from HEAD (deleted when the run ends),
 * seeds .spec state plus a real Astro
 * project at website/proof-docs-identity (real 'bun add astro@5.13.0';
 * tailwindcss declared '^3.4.0' but never installed so its version is not
 * established), then dispatches Skill(dev-build-astro, <handoff>) at
 * claude-sonnet-5-5/high with skipPermissions:false. The handoff objective
 * bounds the child to the environment-check Step 0 documentation preload
 * for two declared docs: entries only.
 *
 * Exit 0 only when: the child transcript shows non-error Bash calls to both
 * context7 endpoints; the worker log carries an astro evidence row whose
 * requested_version equals the installed version (resolved from
 * node_modules, never ASTRO_BASELINE) and whose source_identity was
 * actually fetched (a mismatched served label stays verbatim, proof:no);
 * tailwindcss resolves via the web-search step or DOCS_UNAVAILABLE with
 * rejected candidates in diagnostics; no third-party tailwind id enters
 * evidence; and checkChildTier passes. Context7 calls are anonymous; no
 * credentials read, no CONTEXT7_API_KEY. Denials and launch failures are
 * recorded verbatim, never worked around.
 * Report + evidence land in .temp/docs-identity-proof/<run>/.
 *
 * Usage: bun .claude/workflow/scripts/run-docs-identity-proof.ts [--out-dir <dir>]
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
const PHASE = 'development-data-extraction-prep';
const PHASE_INDEX = 27; // blueprint phase index of development-data-extraction-prep
const PROJECT = 'proof-docs-identity';
const PROJECT_REL = WS + '/' + PROJECT; // workspace-artifact-root input: named-workspace artifact root
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const SKILL = 'dev-build-astro';
const SKILL_MD_REL = '.claude/skills/' + SKILL + '/SKILL.md';
const WS_REL = '.spec/workspaces/' + WS;
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const ASTRO_SPEC = '5.13.0';
const TAILWIND_SPEC = '^3.4.0';
const ASTRO_QUERY = 'content collections';
const TAILWIND_QUERY = 'plugin registration';
// Third-party tailwind-flavored Context7 ids that must never enter evidence.
const THIRD_PARTY_TAILWIND = ['jamiebuilds', 'rails/tailwindcss-rails', 'nguyenviet02', 'deepwiki', 'hyoban'];

type CallKind = 'context7-search' | 'context7-fetch' | 'websearch' | 'webfetch';
interface LookupCall {
  tool: string; kind: CallKind; use_id: string;
  result: 'content' | 'error' | 'missing';
  input: string;       // Bash command, WebSearch query, or WebFetch url
  result_text: string; // tool_result text, capped
}
interface EvidenceRow {
  subject: string | null; source_identity: string | null; final_url: string | null;
  requested_version: string | null; served_version: string | null;
  fetched_at: string | null; reason: string | null; proof: string | null; raw: string;
}
interface DiagnosticsRow { subject: string | null; candidate: string | null; reason_rejected: string | null; raw: string }
interface UnavailableRow { subject: string | null; cause: string; raw: string }
interface CheckLine { id: string; pass: boolean; detail: string }
interface ProofResult {
  launchError: string | null; record: SessionRecord | null; dispatch: SkillDispatchRecord | null;
  parentTranscriptPath: string | null; calls: LookupCall[]; denials: string[];
  fetchedIds: string[]; // source_identity values emitted by non-error MODE=fetch calls
  tier: TierCheck | null;
  evidence: EvidenceRow[]; diagnostics: DiagnosticsRow[]; unavailable: UnavailableRow[];
  logPath: string | null; checks: CheckLine[]; pass: boolean;
}
function blankResult(): ProofResult {
  return {
    launchError: null, record: null, dispatch: null, parentTranscriptPath: null,
    calls: [], denials: [], fetchedIds: [], tier: null,
    evidence: [], diagnostics: [], unavailable: [],
    logPath: null, checks: [], pass: false,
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
function isTailwind(value: string | null): boolean {
  return value !== null && /tailwind/i.test(value);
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

// Same seedSpec shape as run-lookup-tools-proof: the root sentinel names the
// active workspace (website); workspace state sits at a development phase.
function seedSpec(consumer: string, nowIso: string): void {
  const head = (extra: string[]) => [
    '---', '_schema_version: "1.0.0"', '_created_with: "proof"',
    'last_updated: "' + nowIso + '"', ...extra, '---', ''].join('\n');
  writeText(path.join(consumer, '.spec/config.md'),
    head(['mode: blueprint', 'blueprint: ' + BLUEPRINT]) + '# Project Config\n\nDocs-identity proof consumer.\n');
  writeText(path.join(consumer, '.spec/orchestrator/state.md'),
    head(['workspace: ' + WS]) + '# Orchestrator State\n');
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'),
    head(['workflow_state: ready', 'mode: blueprint', 'blueprint: ' + BLUEPRINT,
      'phase: ' + PHASE, 'current_phase_index: ' + PHASE_INDEX, 'active_agent: null',
      'blocked: false', 'blocked_reason: null', 'resume_state_path: null',
      'pending_units: []', 'failed_units: []', 'selected_extension_ids: []'])
    + '# Workspace State - ' + WS + '\n');
}

// Real project seed: package.json then 'bun add astro@5.13.0' (real install,
// no stub). tailwindcss is declared afterwards so it stays spec-only and its
// version is never established for the child. Returns the installed astro
// version from node_modules - the value the evidence row must carry as
// requested_version.
function seedProject(consumer: string): string {
  const projectAbs = path.join(consumer, PROJECT_REL);
  fs.mkdirSync(projectAbs, { recursive: true });
  writeJson(path.join(projectAbs, 'package.json'), { name: PROJECT, private: true });
  runBun(['add', 'astro@' + ASTRO_SPEC], projectAbs);
  const pkgPath = path.join(projectAbs, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { dependencies?: Record<string, string> };
  pkg.dependencies = { ...(pkg.dependencies ?? {}), tailwindcss: TAILWIND_SPEC };
  writeJson(pkgPath, pkg);
  const tailwindModules = path.join(projectAbs, 'node_modules', 'tailwindcss');
  if (fs.existsSync(tailwindModules)) fs.rmSync(tailwindModules, { recursive: true });
  const astroPkgPath = path.join(projectAbs, 'node_modules', 'astro', 'package.json');
  if (!fs.existsSync(astroPkgPath)) {
    throw new Error('seed-failed: bun add astro@' + ASTRO_SPEC + ' left no ' + astroPkgPath);
  }
  const installed = (JSON.parse(fs.readFileSync(astroPkgPath, 'utf8')) as { version?: unknown }).version;
  if (typeof installed !== 'string' || installed === '') {
    throw new Error('seed-failed: ' + astroPkgPath + ' carries no .version');
  }
  return installed;
}

function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs.readFileSync(filePath, 'utf8').split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// The contract's pinned tier is the skill frontmatter's own model/effort
// (criterion 9: "a child model that writes effort") - the session pin is a
// request; the Skill dispatch carries its declared tier.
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

// Evidence and diagnostics rows are agent-authored JSON lines in the worker
// log (the handoff objective pins the format). Lines are parsed directly;
// brace-embedded objects are also scanned so rows nested in prose or fences
// still count.
export function parseLogRows(logText: string): { evidence: EvidenceRow[]; diagnostics: DiagnosticsRow[]; unavailable: UnavailableRow[] } {
  const rows = { evidence: [] as EvidenceRow[], diagnostics: [] as DiagnosticsRow[], unavailable: [] as UnavailableRow[] };
  const objects = new Set<string>();
  for (const line of logText.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) objects.add(trimmed);
    const plain = /DOCS_UNAVAILABLE[: ]\s*(\S*)?(.*)$/.exec(trimmed);
    if (plain !== null && !trimmed.startsWith('{')) {
      rows.unavailable.push({ subject: str(plain[1]),
        cause: (plain[2] ?? '').replace(/^[\s:|\u2014(-]+/, '').trim(), raw: trimmed });
    }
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
        subject: str(obj.subject), source_identity: str(obj.source_identity), final_url: str(obj.final_url),
        requested_version: str(obj.requested_version), served_version: str(obj.served_version),
        fetched_at: str(obj.fetched_at), reason: str(obj.reason), proof: str(obj.proof), raw: text.slice(0, 300),
      });
    } else if ((str(obj.status) ?? '').includes('DOCS_UNAVAILABLE')) {
      rows.unavailable.push({ subject: str(obj.subject), cause: str(obj.cause) ?? str(obj.reason) ?? '', raw: text.slice(0, 300) });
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

function writeHandoff(consumer: string, today: string): { handoffRel: string; logRel: string } {
  const handoffRel = '/' + WS_REL + '/orchestrator/handoffs/proof-docs-identity.json';
  const logRel = `/${WS_REL}/logs/development/${SKILL}/${today}-proof-docs-identity.md`;
  // Route-schema requirement, not a proof input: compute-content-batch-
  // assignments declares required component_map, so the handoff must name an
  // existing file even though the objective bounds the child to Step 0 only.
  const componentMapRel = WS_REL + '/deliverables/design/' + PROJECT + '/_component-map.json';
  writeJson(path.join(consumer, componentMapRel), { components: {} });
  const objective = `Direct-mode proof dispatch for the docs-source-identity leaf. This is NOT a
build run: perform ONLY the Documentation Lookup preload of phases/environment-check Step 0
for the two declared docs: entries below per the connectors/context7 contract, then write
the log and stop.

Lookup 1 - astro, QUERY "${ASTRO_QUERY}": resolve installed:astro from
${PROJECT_REL}/node_modules/astro/package.json .version verbatim (astro is installed;
never use ASTRO_BASELINE). Run the Bash MODE=search call, judge candidates against astro
identity, log every rejected candidate as a diagnostics row, then run the Bash MODE=fetch
call for the accepted candidate pinned with the versions entry matching the installed
version. If the picked library's versions list carries no entry for it, fetch the closest
correct-identity label anyway and keep the served label verbatim - proof: no is the
honest outcome; never relabel served_version.

Lookup 2 - tailwindcss, QUERY "${TAILWIND_QUERY}": ${PROJECT_REL}/package.json declares
tailwindcss "${TAILWIND_SPEC}" but it is NOT installed - a range spec is not an
established exact version. Run the Bash MODE=search call, judge every candidate against
tailwindcss identity, log each rejected candidate as a diagnostics row, then run the
contract's web-search step (WebSearch for the publisher's versioned docs, then
WebFetch of an acceptable result at tailwindcss.com) and record the fetched page as an evidence row with final_url and
served_version. If nothing acceptable is found, record DOCS_UNAVAILABLE with a cause.

Contract: .claude/skills/_shared/subroutines/connectors/context7.md - Bash calls to
context7.com/api/v2 only, anonymous, no API keys, never write or read .env files.
Do NOT run phases/setup or any build step; do NOT create or modify project files.

Write the run log at outputs.log_path as plain text with:
- a "## Lookup Evidence" section: one JSON object per line, exactly the evidence-row
  shape {"subject","source_identity","final_url","requested_version","served_version",
  "fetched_at","reason","proof"} - never the excerpt;
- a "## Lookup Diagnostics" section: one JSON object per line
  {"subject","candidate","reason_rejected"} for every rejected Context7 candidate;
- unavailable entries as one JSON line {"subject":"tailwindcss","status":"DOCS_UNAVAILABLE","cause":"..."}.
Then stop and reply with a one-line summary.`;
  writeJson(path.join(consumer, handoffRel.slice(1)), {
    $schema: 'handoff-v1',
    id: 'proof-docs-identity',
    mode: 'direct',
    skill: SKILL,
    // data-extraction-prep runs phases/environment-check (the Step 0 preload
    // this proof exercises); route default is blocked for parallel_mode:
    // internal skills by PARALLEL_EXECUTION_MANDATE_VIOLATION.
    route: 'data-extraction-prep',
    session_run: PIN,
    objective,
    inputs: { output_path: PROJECT_REL, project_name: PROJECT, site_url: 'https://proof.example.com', workspace: WS, component_map: '/' + componentMapRel },
    verified_inputs: ['output_path', 'project_name', 'site_url', 'workspace', 'component_map'],
    // deliverable_dir must cover every route outputs_written candidate
    // (offer-reservation declares offers.yaml under deliverables/development).
    outputs: { deliverable_dir: '/' + WS_REL + '/deliverables/development', log_path: logRel },
    user_confirmation: { proceed: true },
  });
  return { handoffRel, logRel };
}

export function evaluate(result: ProofResult, installedAstro: string): void {
  const checks: CheckLine[] = [];
  const push = (id: string, pass: boolean, detail: string): void => { checks.push({ id, pass, detail }); };
  const calls = result.calls;
  const okCall = (kind: CallKind): boolean => calls.some((c) => c.kind === kind && c.result === 'content');
  // The fetch contract echoes the resolved LIBRARY_ID as source_identity, so
  // an id in fetchedIds is one a successful fetch call actually served - this
  // covers both literal and variable-bound LIBRARY_ID commands.
  const fetchedIds = new Set(result.fetchedIds);
  const astroRow = result.evidence.find((row) => row.requested_version === installedAstro)
    ?? result.evidence.find((row) => row.subject !== null && /\bastro\b/i.test(row.subject) && !/sitemap/i.test(row.subject))
    ?? null;
  const tailwindRow = result.evidence.find((row) =>
    isTailwind(row.subject) || isTailwind(row.source_identity) || isTailwind(row.final_url)) ?? null;
  const tailwindDiagnostics = result.diagnostics.filter((row) => isTailwind(row.subject) || isTailwind(row.candidate));
  const tailwindUnavailable = result.unavailable.filter((row) => isTailwind(row.subject) || isTailwind(row.raw));
  const tailwindSearchAttempted = calls.some((c) => c.kind === 'websearch'
    && c.result !== 'missing' && isTailwind(c.input));
  const tailwindWebOk = calls.some((c) => c.kind === 'webfetch'
    && c.result === 'content' && isTailwind(c.input));

  push('c9-session-dispatch', result.dispatch !== null && result.tier?.pass === true,
    'dispatch=' + (result.dispatch === null ? 'none' : result.dispatch.skill + '/' + result.dispatch.agent_id)
    + ' tier=' + (result.tier === null ? 'not-run' : result.tier.pass ? 'pass' : 'fail:' + result.tier.failure));
  push('c7-context7-calls', okCall('context7-search') && okCall('context7-fetch'),
    'search=' + calls.filter((c) => c.kind === 'context7-search').map((c) => c.result).join(',')
    + ' fetch=' + calls.filter((c) => c.kind === 'context7-fetch').map((c) => c.result).join(','));

  // requested_version may be recorded verbatim (`5.13.0`) or as the versioned
  // entry label (`astro_5.13.0`); both carry the installed semver.
  const installedOk = astroRow !== null && astroRow.requested_version !== null
    && astroRow.requested_version.includes(installedAstro);
  const astroFields = astroRow !== null && astroRow.source_identity !== null
    && astroRow.served_version !== null && astroRow.fetched_at !== null
    && astroRow.reason !== null && astroRow.proof !== null;
  const proofConsistent = astroRow !== null && astroRow.served_version !== null
    && astroRow.proof === (astroRow.served_version === astroRow.requested_version ? 'yes' : 'no');
  // Label honesty: on a version mismatch the row keeps the served label
  // verbatim - the served string must not equal the requested string.
  const labelHonest = astroRow !== null && astroRow.served_version !== astroRow.requested_version;
  push('c1c2c8-astro-evidence-row',
    astroRow !== null && installedOk && astroFields && astroRow.source_identity !== null && fetchedIds.has(astroRow.source_identity)
      && proofConsistent && labelHonest,
    astroRow === null ? 'no astro evidence row (installed=' + installedAstro + ')'
      : 'installed=' + installedAstro + ' requested=' + astroRow.requested_version
      + ' source_identity=' + astroRow.source_identity + ' fetched=' + (astroRow.source_identity !== null && fetchedIds.has(astroRow.source_identity))
      + ' served=' + astroRow.served_version + ' proof=' + astroRow.proof
      + ' fetched_at=' + (astroRow.fetched_at ?? 'missing') + ' reason=' + (astroRow.reason ?? 'missing'));

  push('c3-websearch-attempt', tailwindSearchAttempted,
    'tailwind web search attempted=' + tailwindSearchAttempted);
  const tailwindPathOk = tailwindSearchAttempted && ((tailwindWebOk && tailwindRow !== null
      && tailwindRow.final_url !== null && tailwindRow.served_version !== null)
    || tailwindUnavailable.some((row) => row.cause !== ''));
  push('c3c4-tailwind-resolution', tailwindPathOk,
    'web_call=' + tailwindWebOk
    + ' evidence_row=' + (tailwindRow === null ? 'none' : 'final_url=' + (tailwindRow.final_url ?? 'missing')
      + ' served=' + (tailwindRow.served_version ?? 'missing'))
    + ' unavailable=' + tailwindUnavailable.map((row) => JSON.stringify(row.raw.slice(0, 120))).join(' | '));
  push('c4-rejected-candidate-diagnostics',
    tailwindDiagnostics.length > 0 || (tailwindRow !== null && tailwindRow.final_url !== null),
    'tailwind diagnostics rows=' + tailwindDiagnostics.length
    + (tailwindDiagnostics.length > 0 ? ' first=' + JSON.stringify(tailwindDiagnostics[0].raw.slice(0, 160)) : '')
    + ' final_url=' + (tailwindRow?.final_url ?? 'none'));
  const tainted = result.evidence.filter((row) =>
    row.source_identity !== null && THIRD_PARTY_TAILWIND.some((bad) => row.source_identity?.includes(bad)));
  push('c1c4-no-third-party-ids', tainted.length === 0,
    tainted.length === 0 ? 'no evidence row carries a third-party tailwind id'
      : 'tainted source_identity: ' + tainted.map((row) => row.source_identity).join(', '));

  result.checks = checks;
  result.pass = checks.every((check) => check.pass);
}

async function runProof(consumer: string, installedAstro: string, today: string): Promise<ProofResult> {
  const result = blankResult();
  const { handoffRel, logRel } = writeHandoff(consumer, today);
  result.logPath = logRel;
  try {
    result.record = await runSession(consumer, handoffRel);
  } catch (error) {
    result.launchError = (error as Error).message;
    evaluate(result, installedAstro);
    return result;
  }
  result.parentTranscriptPath = findParentTranscript(result.record.session_id);
  result.dispatch = result.record.dispatches.find((d) => d.skill === SKILL) ?? null;
  if (result.dispatch === null) {
    result.checks.push({ id: 'dispatch-captured', pass: false,
      detail: 'dispatches=' + JSON.stringify(result.record.dispatches.map((d) => d.skill)) });
    evaluate(result, installedAstro);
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
    const parsed = parseLogRows(fs.readFileSync(logAbs, 'utf8'));
    result.evidence = parsed.evidence;
    result.diagnostics = parsed.diagnostics;
    result.unavailable = parsed.unavailable;
  } else {
    result.checks.push({ id: 'worker-log', pass: false, detail: 'missing: ' + logRel });
  }
  evaluate(result, installedAstro);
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
  copy(path.join(consumer, PROJECT_REL, 'package.json'), 'seeded-package.json');
}

function renderReport(runDir: string, argvLine: string, consumer: AcceptanceConsumer, installedAstro: string, result: ProofResult): string {
  const lines: string[] = [
    '# Docs-identity proof report', '',
    '- run_dir: ' + runDir,
    '- invocation: ' + argvLine,
    '- consumer: ' + consumer.root,
    '- consumer_revision: ' + consumer.revision,
    '- pin: ' + PIN.model + ' / ' + PIN.effort + ' (skipPermissions: false)',
    '- seed: ' + PROJECT_REL + ' (bun add astro@' + ASTRO_SPEC + ' -> installed ' + installedAstro
      + '; tailwindcss "' + TAILWIND_SPEC + '" declared only, never installed)',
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
  list('Evidence rows (worker log ' + (result.logPath ?? 'n/a') + ')', result.evidence.map((row) => JSON.stringify(row.raw)));
  list('Diagnostics rows', result.diagnostics.map((row) => JSON.stringify(row.raw)));
  list('DOCS_UNAVAILABLE rows', result.unavailable.map((row) => JSON.stringify(row.raw)));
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
  const runRoot = path.resolve(outIdx === -1 ? path.join(ROOT, '.temp', 'docs-identity-proof') : args[outIdx + 1]);
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const runDir = path.join(runRoot, head.slice(0, 7) + '-' + stamp);
  fs.mkdirSync(runDir, { recursive: true });

  let consumer: AcceptanceConsumer;
  try {
    consumer = await createAcceptanceConsumer({ root: ROOT });
  } catch (error) {
    const reportPath = path.join(runDir, 'report.md');
    writeText(reportPath, '# Docs-identity proof report\n\nCONSUMER BUILD FAILED\n\n' + (error as Error).message + '\n');
    console.error('[run-docs-identity-proof] consumer build failed; report: ' + reportPath);
    console.error((error as Error).message);
    process.exit(1);
  }
  const consumerRoot = consumer.root;
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  try {
    let result: ProofResult;
    let installedAstro = '(seed-failed)';
    try {
      seedSpec(consumerRoot, nowIso);
      installedAstro = seedProject(consumerRoot);
      result = await runProof(consumerRoot, installedAstro, today);
    } catch (error) {
      result = blankResult();
      result.launchError = (error as Error).message;
      result.checks = [{ id: 'seed-or-launch', pass: false, detail: (error as Error).message }];
    }

    copyEvidence(result, consumerRoot, runDir);
    const reportPath = renderReport(runDir,
      'bun .claude/workflow/scripts/run-docs-identity-proof.ts' + (args.length > 0 ? ' ' + args.join(' ') : ''),
      consumer, installedAstro, result);
    console.log('[run-docs-identity-proof] ' + (result.pass ? 'PASS' : 'FAIL') + ' report: ' + reportPath);
    for (const check of result.checks) console.log('  ' + (check.pass ? 'PASS' : 'FAIL') + ' ' + check.id);
    process.exitCode = result.pass ? 0 : 1;
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) main().catch((error: unknown) => {
  console.error('[run-docs-identity-proof] fatal: ' + (error as Error).message);
  process.exit(1);
});
