#!/usr/bin/env bun

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { readHandoff, resolveWorkspaceRoot, type HandoffEnvelope } from './lib/types';

export function preflight(handoff: HandoffEnvelope): void {
  const workspaceRoot = resolveWorkspaceRoot(handoff.inputs.workspace_root);
  if (!existsSync(workspaceRoot)) throw new ChangelogHalt(haltCodes.missingInput, workspaceRoot);
  if (handoff.inputs.change_narrative === undefined || handoff.inputs.change_narrative.trim().length === 0) {
    throw new ChangelogHalt(haltCodes.missingNarrative, 'Provide change_narrative or invoke through an agent that captures the live session narrative at the boundary.');
  }
}

export function defaultOutputPath(handoff: HandoffEnvelope): string {
  const workspaceRoot = resolveWorkspaceRoot(handoff.inputs.workspace_root);
  const created = handoff.inputs.frozen_date || new Date().toISOString().slice(0, 10);
  const slug = handoff.inputs.slug || slugFromNarrative(handoff.inputs.change_narrative || 'client-changelog');
  return join(workspaceRoot, '.spec', 'broadcasting', 'deliverables', 'client-changelog', `${created}-${slug}.md`);
}

function slugFromNarrative(narrative: string): string {
  const firstWords = narrative.replace(/\[[^\]]+\]/g, ' ').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).slice(0, 6).join('-').toLowerCase();
  return firstWords.length === 0 ? 'client-changelog' : firstWords;
}

if (import.meta.main) {
  preflight(readHandoff(Bun.argv[2] || ''));
  console.log(JSON.stringify({ status: 'ok' }));
}
