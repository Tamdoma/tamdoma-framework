#!/usr/bin/env bun

import { escapeHtml } from './lib/escape';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff, type NetworkState } from './lib/state-types';

export function renderMaintenanceBlock(state: NetworkState): string {
  const items = [...state.sites]
    .sort((left, right) => left.site_id.localeCompare(right.site_id))
    .map((site) => `<li><strong>${escapeHtml(site.site_id)}</strong>: ${escapeHtml(site.drip_summary)}. Next: ${escapeHtml(site.next_recommended_action)}</li>`)
    .join('');
  return `<section id="section-maintenance"><h2>Maintenance Suggestions</h2><ul>${items}</ul></section>`;
}

if (import.meta.main) {
  console.log(renderMaintenanceBlock(gatherNetworkState(readHandoff(Bun.argv[2] || ''))));
}
