#!/usr/bin/env bun

import { preflight } from './preflight';
import { gatherNetworkState } from './gather-network-state';
import { assembleHtml, renderFragments } from './assemble-html';
import { postRender } from './post-render';
import { atomicWrite } from './atomic-write';
import { stableJson } from './lib/hash';
import { readHandoff, resolvePaths, writeJson, type StatusHandoff, type WriteResult } from './lib/state-types';

export function runPerNetwork(handoff: StatusHandoff): WriteResult {
  preflight(handoff);
  const state = gatherNetworkState(handoff);
  const html = assembleHtml(handoff, state, renderFragments(state));
  postRender(html);
  const result = atomicWrite(handoff, html);
  const paths = resolvePaths(handoff);
  if (paths.logPath !== undefined) writeJson(paths.logPath, { status: 'completed', mode: 'per-network', result });
  return result;
}

if (import.meta.main) {
  const result = runPerNetwork(readHandoff(Bun.argv[2] || ''));
  console.log(stableJson(result));
}
