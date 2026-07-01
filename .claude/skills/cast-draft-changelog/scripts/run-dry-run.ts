#!/usr/bin/env bun

import { preflight } from './preflight';
import { renderBody, renderChangelog, renderDocument } from './render-changelog';
import { assertClaimsSourced, reconcileProof } from './reconcile';
import { applyAndCheckLinks } from './link-check';
import { runHumanizer } from './humanizer-wrapper';
import { readHandoff, type HandoffEnvelope, type RenderedChangelog } from './lib/types';

export function runDryRun(handoff: HandoffEnvelope): RenderedChangelog {
  preflight(handoff);
  const proof = reconcileProof(handoff);
  const rendered = renderChangelog(handoff);
  assertClaimsSourced(rendered.claims, proof);
  const linkResult = applyAndCheckLinks(handoff, rendered.claims, proof);
  const changelog = { ...rendered, claims: linkResult.claims, bodyMarkdown: renderBody(linkResult.claims), canonicalDomain: linkResult.canonicalDomain, deployGateNote: linkResult.deployGateNote };
  const bodyMarkdown = renderDocument(changelog).split('<!-- METADATA -->')[0];
  runHumanizer(bodyMarkdown);
  return changelog;
}

if (import.meta.main) {
  console.log(renderDocument(runDryRun(readHandoff(Bun.argv[2] || ''))));
}
