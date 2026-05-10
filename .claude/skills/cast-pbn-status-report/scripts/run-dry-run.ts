#!/usr/bin/env bun

import { preflight } from './preflight';
import { gatherNetworkState } from './gather-network-state';
import { assembleHtml, renderFragments } from './assemble-html';
import { postRender } from './post-render';
import { readHandoff, type StatusHandoff } from './lib/state-types';

export function runDryRun(handoff: StatusHandoff): string {
  preflight(handoff);
  const state = gatherNetworkState(handoff);
  const html = assembleHtml(handoff, state, renderFragments(state));
  postRender(html);
  return html;
}

if (import.meta.main) {
  console.log(runDryRun(readHandoff(Bun.argv[2] || '')));
}
