#!/usr/bin/env bun

import { readFileSync } from 'node:fs';
import { escapeForHtmlComment, escapeHtml } from './lib/escape';
import { contentHash } from './lib/hash';
import { iconSprite, type IconsJson } from './lib/sprite';
import { readTokens, tokensToCssVars } from './lib/tokens';
import { gatherNetworkState } from './gather-network-state';
import { renderMaintenanceBlock } from './render-maintenance-block';
import { renderNetworkHeader } from './render-network-header';
import { renderPerSiteCards } from './render-per-site-card';
import { renderRiskRegister } from './render-risk-register';
import { renderSiteTable } from './render-site-table';
import { skillDataPath } from './lib/paths';
import { readHandoff, rendererSkillVersion, resolvePaths, type NetworkState, type RenderFragments, type StatusHandoff } from './lib/state-types';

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
  const paths = resolvePaths(handoff);
  const css = tokensToCssVars(readTokens(paths.tokensPath));
  const icons = JSON.parse(readFileSync(skillDataPath('icons.json'), 'utf8')) as IconsJson;
  const partialList = state.partial_render.sites.map((site) => site.site_id).join(',');
  const partialMeta = partialList.length === 0 ? '' : ` | partial_render: [${escapeForHtmlComment(partialList)}]`;
  const frozenMeta = handoff.inputs.frozen_time_iso === undefined ? '' : ' | _frozen_time: true';
  const commentBase = `<!-- _generated_at: ${escapeForHtmlComment(state.generated_at)} | _last_refresh_attempt_at: ${escapeForHtmlComment(new Date().toISOString())} | _renderer_skill_version: ${rendererSkillVersion} | _state_model_version: ${state._state_model_version} | _color_scheme: ${escapeForHtmlComment(JSON.stringify(css.colorScheme))} | _renderer_content_hash: ${'0'.repeat(64)}${frozenMeta}${partialMeta} -->`;
  const banner = state.partial_render.sites.length === 0
    ? ''
    : `<aside role="alert" id="partial-render-banner">Warning: ${state.partial_render.sites.length} sites failed to render. See warning cards below.</aside>`;
  const style = [
    css.lightCss,
    css.darkCss || '',
    'body{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:0;color:var(--ds-color-text,#17202a);background:var(--ds-color-bg,#fff)}',
    'main{max-width:1180px;margin:0 auto;padding:24px}section{margin:24px 0}table{width:100%;border-collapse:collapse}th,td{border:1px solid var(--ds-color-border,#d8dee4);padding:8px;text-align:left}details{border:1px solid var(--ds-color-border,#d8dee4);padding:12px;margin:8px 0}#partial-render-banner{padding:12px;background:#fff4ce;border-bottom:1px solid #e0b400}.icon{width:1em;height:1em;margin-right:4px}'
  ].join('');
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
