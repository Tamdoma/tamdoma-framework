#!/usr/bin/env bun
/**
 * PRETOOL BASH LEASE HOOK
 *
 * PreToolUse hook for Bash tool.
 *
 * Refreshes the session lease and refuses forked selection-writer calls.
 */

import { readHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';
import { repoRoot } from '../infrastructure/paths';
import { canonicalTail, declaringWorkerCandidates } from '../infrastructure/worker-scope';
import type { WorkerRuleCandidate } from '../infrastructure/worker-scope';

// ---------------------------------------------------------------------------
// Worker command rule (research-worker-commands)
//
// A bound worker whose dispatch candidates declare worker_contract.commands
// runs only the declared entries: fixed words plus typed slots, matched slot
// for slot, from the repository root. The lexer is POSIX quoting minus every
// expansion and metacharacter: space and tab separate words, a raw newline is
// refused outside quotes (bash executes what follows as a second command),
// backslash-newline continues the line, single quotes are literal, adjacent
// quoted parts join into one word.
// ---------------------------------------------------------------------------

type EntrySlot =
  | { kind: 'fixed'; word: string }
  | { kind: 'text' }
  | { kind: 'url' }
  | { kind: 'args' };

function parseCommandEntry(entry: string): EntrySlot[] {
  return entry.split(/\s+/).filter((token) => token !== '').map((token): EntrySlot => {
    if (token === '<args>') return { kind: 'args' };
    if (token === '<text>') return { kind: 'text' };
    if (token === '<url>') return { kind: 'url' };
    return { kind: 'fixed', word: token };
  });
}

type LexResult = { ok: true; words: string[] } | { ok: false; reason: string };

function lexWorkerCommand(command: string): LexResult {
  const words: string[] = [];
  let current: string = '';
  let hasCurrent: boolean = false;
  let quote: 'none' | 'single' | 'double' = 'none';
  for (let i = 0; i < command.length; i++) {
    const ch: string = command[i];
    if (quote === 'single') {
      if (ch === "'") quote = 'none';
      else current += ch;
      continue;
    }
    if (quote === 'double') {
      if (ch === '"') { quote = 'none'; continue; }
      if (ch === '$' || ch === '`' || ch === '\\') {
        return { ok: false, reason: `"${ch}" inside double quotes` };
      }
      current += ch;
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      if (hasCurrent) { words.push(current); current = ''; hasCurrent = false; }
      continue;
    }
    if (ch === '\n') return { ok: false, reason: 'newline outside quotes' };
    if (ch === '\\') {
      if (command[i + 1] === '\n') { i++; continue; }
      return { ok: false, reason: 'backslash outside quotes' };
    }
    if (ch === "'") { quote = 'single'; hasCurrent = true; continue; }
    if (ch === '"') { quote = 'double'; hasCurrent = true; continue; }
    if (';&|<>(){}$`*?['.includes(ch)) {
      return { ok: false, reason: `"${ch}" outside quotes` };
    }
    if ((ch === '~' || ch === '#') && !hasCurrent) {
      return { ok: false, reason: `word-leading "${ch}"` };
    }
    current += ch;
    hasCurrent = true;
  }
  if (quote !== 'none') return { ok: false, reason: 'unterminated quote' };
  if (hasCurrent) words.push(current);
  return { ok: true, words };
}

function urlSchemeOk(word: string): boolean {
  const match: RegExpExecArray | null = /^[A-Za-z][A-Za-z0-9+.-]*:/.exec(word);
  if (match === null) return false;
  const scheme: string = match[0].slice(0, -1).toLowerCase();
  return scheme === 'http' || scheme === 'https';
}

// The words must match one declared entry slot for slot: a fixed word is
// byte-equal, <text> takes any one word, <url> takes one word whose scheme is
// http or https in any case, and <args> takes the rest (possibly empty).
function entryMatchesWords(slots: EntrySlot[], words: string[]): boolean {
  let wi: number = 0;
  for (const slot of slots) {
    if (slot.kind === 'args') return true;
    if (wi >= words.length) return false;
    const word: string = words[wi];
    if (slot.kind === 'fixed' && word !== slot.word) return false;
    if (slot.kind === 'url' && !urlSchemeOk(word)) return false;
    wi++;
  }
  return wi === words.length;
}

function refuseCommand(code: string, message: string, skill: string | null, session: string | null, attempt: string | null, command: string): never {
  exitBlock({
    rule: 'bash-lease',
    code,
    skill,
    session,
    attempt,
    file: null,
    diagnostic: message + ' command=' + command
  }, message);
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  // Prevents a forked agent from running scripts that write selection or
  // checkpoint state: select-mockup.ts sets the selected artifact, its hash
  // and the selection log on state.md and retires the other variants;
  // approve-checkpoint.ts resolves the open checkpoint gate. Accepts the main
  // session running the scripts, and a fork running any other Bash command.
  const command: string = hookData.toolInput.command as string;
  const selectionWriter = /(select-mockup|approve-checkpoint)\.ts/.exec(command);
  const attempt: string | null = typeof hookData.raw.tool_use_id === 'string' ? hookData.raw.tool_use_id : null;
  if (hookData.agentId && selectionWriter) {
    const message: string = '[tamdoma][BLOCK][selection-writer] ' + selectionWriter[1] + '.ts refuses forked callers (agent_id present). Use the Read or Grep tool to read the file.';
    exitBlock({
      rule: 'bash-lease',
      code: 'selection-writer',
      skill: null,
      session: hookData.sessionId,
      attempt,
      file: null,
      diagnostic: message + ' command=' + command
    }, message);
  }

  // Worker command rule: a bound worker whose candidates declare commands
  // runs only declared entries from the repository root. The hook is a
  // Bash/Monitor matcher entry; both tools take the same check.
  if (hookData.agentId !== null && hookData.sessionId !== null) {
    let candidates: WorkerRuleCandidate[];
    try {
      candidates = declaringWorkerCandidates(hookData.sessionId, hookData.agentId);
    } catch (error) {
      const message: string = '[tamdoma][BLOCK][worker-command-lookup-failed] Bash/Monitor refused: running-skill lookup failed: ' + (error instanceof Error ? error.message : String(error)) + ' command=' + command;
      refuseCommand('worker-command-lookup-failed', message, null, hookData.sessionId, attempt, command);
    }
    if (candidates!.length > 0) {
      const skills: string = candidates!.map((candidate) => candidate.dispatch.skill).join(',');
      let cwdOk: boolean = false;
      try {
        cwdOk = hookData.cwd !== null && canonicalTail(hookData.cwd) === canonicalTail(repoRoot());
      } catch {
        cwdOk = false;
      }
      if (!cwdOk) {
        const message: string = '[tamdoma][BLOCK][worker-command-cwd] Declaring worker commands run from the repository root cwd=' + (hookData.cwd ?? 'absent') + ' root=' + repoRoot() + ' skills=' + skills + ' command=' + command;
        refuseCommand('worker-command-cwd', message, skills, hookData.sessionId, attempt, command);
      }
      const lexed: LexResult = lexWorkerCommand(command);
      if (!lexed.ok) {
        const message: string = '[tamdoma][BLOCK][worker-command-lexer] Declaring worker command refuses ' + lexed.reason + ' skills=' + skills + ' command=' + command;
        refuseCommand('worker-command-lexer', message, skills, hookData.sessionId, attempt, command);
      }
      const words: string[] = (lexed as { ok: true; words: string[] }).words;
      for (const candidate of candidates!) {
        const entries: EntrySlot[][] = candidate.contract.commands.map(parseCommandEntry);
        if (!entries.some((slots) => entryMatchesWords(slots, words))) {
          const message: string = '[tamdoma][BLOCK][worker-command-undeclared] Command matches no declared worker_contract entry skills=' + skills + ' command=' + command;
          refuseCommand('worker-command-undeclared', message, candidate.dispatch.skill, hookData.sessionId, attempt, command);
        }
      }
    }
  }

  exitAllow();
}

main();
