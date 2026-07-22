#!/usr/bin/env bun

import { emit, exitAllow, readHookStdinJsonResult, writeHookSpecificOutput } from '../infrastructure/hook-logger';

export const LIBRARY_SIDECAR_INSTRUCTION = "If your received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->` and you have a handoff path, read the handoff's `.libraries.md` sibling in full before dispatching to any subroutine.";

async function main(): Promise<void> {
  const stdinResult = await readHookStdinJsonResult();
  if (!stdinResult.ok) {
    emit('WARN', 'subagentstart-input-invalid', 'SubagentStart library hook received invalid stdin JSON', {
      error: stdinResult.error.message
    });
    exitAllow();
  }

  writeHookSpecificOutput('SubagentStart', {
    additionalContext: LIBRARY_SIDECAR_INSTRUCTION
  });
  exitAllow();
}

main();
