#!/usr/bin/env bun

import { readFileSync } from 'node:fs';
import { escapeForHtmlComment, escapeHtml } from './lib/escape';
import { contentHash } from './lib/hash';
import { iconSprite, type IconsJson } from './lib/sprite';
import { gatherNetworkState } from './gather-network-state';
import { renderMaintenanceBlock } from './render-maintenance-block';
import { renderNetworkHeader } from './render-network-header';
import { renderPerSiteCards } from './render-per-site-card';
import { renderRiskRegister } from './render-risk-register';
import { renderSiteTable } from './render-site-table';
import { skillDataPath } from './lib/paths';
import { readHandoff, rendererSkillVersion, type NetworkState, type RenderFragments, type StatusHandoff } from './lib/state-types';

export function renderFragments(state: NetworkState): RenderFragments {
  const perSiteCards = renderPerSiteCards(state);
  return {
    networkHeader: renderNetworkHeader(state),
    siteTable: renderSiteTable(state),
    perSiteCards,
    maintenance: renderMaintenanceBlock(state),
    riskRegister: renderRiskRegister(state)
  };
}

export function assembleHtml(handoff: StatusHandoff, state: NetworkState, fragments: RenderFragments): string {
  const style = readFileSync(skillDataPath('status.css'), 'utf8').trim();
  const icons = JSON.parse(readFileSync(skillDataPath('icons.json'), 'utf8')) as IconsJson;
  const partialList = state.partial_render.sites.map((site) => site.site_id).join(',');
  const partialMeta = partialList.length === 0 ? '' : ` | partial_render: [${escapeForHtmlComment(partialList)}]`;
  const frozenMeta = handoff.inputs.frozen_time_iso === undefined ? '' : ' | _frozen_time: true';
  const commentBase = `<!-- _generated_at: ${escapeForHtmlComment(state.generated_at)} | _last_refresh_attempt_at: ${escapeForHtmlComment(new Date().toISOString())} | _renderer_skill_version: ${rendererSkillVersion} | _state_model_version: ${state._state_model_version} | _color_scheme: ${escapeForHtmlComment(JSON.stringify(['light', 'dark']))} | _renderer_content_hash: ${'0'.repeat(64)}${frozenMeta}${partialMeta} -->`;
  const banner = state.partial_render.sites.length === 0
    ? ''
    : `<aside role="alert" id="partial-render-banner">Warning: ${state.partial_render.sites.length} sites failed to render. See warning cards below.</aside>`;
  const withoutHash = [
    '<!doctype html>',
    commentBase,
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>',
    escapeHtml(state.network_id),
    ' status</title><style>',
    style,
    '</style></head><body>',
    iconSprite(icons),
    '<main>',
    banner,
    fragments.networkHeader,
    fragments.siteTable,
    fragments.perSiteCards,
    fragments.maintenance,
    fragments.riskRegister,
    '</main></body></html>'
  ].join('');
  const hash = contentHash(withoutHash);
  return withoutHash.replace(`_renderer_content_hash: ${'0'.repeat(64)}`, `_renderer_content_hash: ${hash}`);
}

if (import.meta.main) {
  const handoff = readHandoff(Bun.argv[2] || '');
  const state = gatherNetworkState(handoff);
  console.log(assembleHtml(handoff, state, renderFragments(state)));
}
