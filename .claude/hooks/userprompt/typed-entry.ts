#!/usr/bin/env bun
/**
 * TYPED ENTRY REFUSAL HOOK
 *
 * UserPromptExpansion hook that refuses a typed slash command when its name
 * resolves, alias included, to a registered skill whose argument-kind is
 * handoff. The Skill pretool is the only path that opens the dispatch record
 * and its declared-output window; a typed entry skips it, so the refusal tells
 * the operator to have the agent dispatch the skill through the Skill tool.
 * Commands that resolve to no skill, or to a skill of any other argument kind,
 * pass unchanged.
 */

import { emit, readHookStdinJsonResult, exitAllow } from '../infrastructure/hook-logger';
import { appendLedgerLine } from '../infrastructure/block-ledger';
import { getSkillRegistry, resolveSkillAlias } from '../infrastructure/skill-registry';

async function main(): Promise<void> {
  const result = await readHookStdinJsonResult();
  if (!result.ok) {
    emit('WARN', 'hook-input-invalid', 'UserPromptExpansion hook input rejected', {
      error: result.error.message
    });
    exitAllow();
  }
  const commandName = String(result.data.raw.command_name ?? '').replace(/^\//, '').trim();
  if (!commandName) {
    exitAllow();
  }
  const skill = getSkillRegistry().nameMap[resolveSkillAlias(commandName)];
  if (!skill || skill.argumentKind !== 'handoff') {
    exitAllow();
  }
  const reason = `Typed /${commandName} resolves to skill ${skill.name}, whose argument kind is handoff. Have the agent dispatch it through the Skill tool instead of typing it as a command.`;
  emit('BLOCK', 'typed-entry', reason, { skill: skill.name, command: commandName });
  const write = appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), {
    source: 'hook', rule: 'typed-entry', code: 'typed-entry',
    skill: skill.name, session: result.data.sessionId, attempt: null, file: null,
    diagnostic: reason
  });
  if (!write.ok) console.error(`[tamdoma][ERROR][block-ledger-write-failed] path=${write.path ?? 'unresolved'} error=${write.error}`);
  console.log(JSON.stringify({ decision: 'block', reason }));
  process.exit(0);
}

main();
