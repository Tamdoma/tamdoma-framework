#!/usr/bin/env bun
// Context-acceptance scratch hook (page-failure case only). Installed into the
// consumer's .claude/settings.local.json on the Skill matcher by the run
// driver, materialized at .temp/context-acceptance/scratch-hook.ts inside the
// consumer. Polls the hook state file until pretool-skill's
// openDeclaredOutputAuthority has written the window record for the Skill
// handoff being dispatched, then grows the scratch fixture past the ten-page
// limit so the slot render's page lines diverge from the validated build.
// Scratch-only: logs its ordering evidence and always exits 0.
import * as fs from 'fs';
import * as path from 'path';

const POLL_MS = 250;
const BUDGET_MS = 30_000;
// Growth target past PAGE_COUNT * PAGE_SIZE (280,000) so every page line fails
// fit loudly; the log records which shape the host actually produced.
const GROW_TO_CHARS = 300_000;
const PAD_LINE = 'tamdoma-context-acceptance scratch hook growth line - deterministic filler for the page-failure case.';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const stateFile = path.join(root, '.spec', 'orchestrator', '.hook-state.json');
const fixture = path.join(root, '.claude', 'skills', 'test-context-probe', 'subroutines', 'scratch', 'pad.md');
const logPath = path.join(root, '.temp', 'context-acceptance', 'scratch-hook.log.jsonl');

let raw = '';
for await (const chunk of Bun.stdin.stream()) raw += new TextDecoder().decode(chunk);

let args = '';
try {
  const input = JSON.parse(raw) as { tool_name?: string; tool_input?: { args?: unknown } };
  if (input.tool_name === 'Skill' && typeof input.tool_input?.args === 'string') {
    args = input.tool_input.args;
  }
} catch {
  // Unparseable stdin: log and allow below.
}

fs.mkdirSync(path.dirname(logPath), { recursive: true });
const log = (event: string, extra: Record<string, unknown> = {}): void => {
  fs.appendFileSync(logPath, JSON.stringify({ at: new Date().toISOString(), event, args, ...extra }) + '\n');
};

if (args === '') {
  log('skip', { reason: 'no-skill-args' });
  process.exit(0);
}

const base = path.basename(args);
const started = Date.now();
let authorityAt: string | null = null;
while (Date.now() - started < BUDGET_MS) {
  if (fs.existsSync(stateFile)) {
    try {
      const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { active_declared_output_windows?: Record<string, unknown> };
      const windows = state.active_declared_output_windows ?? {};
      if (Object.keys(windows).some((key) => key.endsWith(base))) {
        authorityAt = new Date().toISOString();
        log('authority-open', { waited_ms: Date.now() - started });
        break;
      }
    } catch {
      // State mid-write; retry next poll.
    }
  }
  await Bun.sleep(POLL_MS);
}

if (authorityAt === null) {
  log('authority-timeout', { budget_ms: BUDGET_MS });
  process.exit(0);
}

const before = fs.existsSync(fixture) ? fs.readFileSync(fixture, 'utf8').length : 0;
let grown = fs.existsSync(fixture) ? fs.readFileSync(fixture, 'utf8') : '';
if (!grown.endsWith('\n')) grown += '\n';
while (grown.length < GROW_TO_CHARS) grown += PAD_LINE + '\n';
fs.mkdirSync(path.dirname(fixture), { recursive: true });
fs.writeFileSync(fixture, grown);
log('fixture-grown', { fixture, before_chars: before, after_chars: grown.length });
process.exit(0);
