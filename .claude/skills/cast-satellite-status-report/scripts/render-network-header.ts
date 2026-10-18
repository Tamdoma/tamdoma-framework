#!/usr/bin/env bun

import { escapeHtml } from './lib/escape';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff, type NetworkState } from './lib/state-types';

const operatorCommands = [
  '/satellite-status',
  '/satellite-resume',
  '/satellite-approve',
  '/satellite-reject',
  '/satellite-discard',
  '/satellite-publish-cadence',
  '/satellite-republish',
  '/satellite-decommission',
  '/satellite-decommission-stage2',
  '/satellite-decommission-abort',
  '/satellite-mark-handoff',
  '/satellite-help'
];

export function renderNetworkHeader(state: NetworkState): string {
  return [
    '<section id="section-network-header">',
    '<h1>Satellite Network Status</h1>',
    `<p><strong>${escapeHtml(state.network_id)}</strong> is ${escapeHtml(state.network_state)}.</p>`,
    `<p>Teardown: ${escapeHtml(teardownLabel(state.teardown))}</p>`,
    '<nav aria-label="Operator commands">',
    operatorCommands.map((command) => command === '/satellite-help'
      ? `<a href="/satellite-help">${command}</a>`
      : `<span>${command}</span>`).join(''),
    '</nav>',
    '<dl>',
    `<dt>Industry</dt><dd>${escapeHtml(state.config.industry)}</dd>`,
    `<dt>Geography</dt><dd>${escapeHtml(state.config.city)}, ${escapeHtml(state.config.region)}</dd>`,
    `<dt>Package</dt><dd>${state.config.package_size} ${escapeHtml(state.config.package_tier)}</dd>`,
    `<dt>Cross-link mode</dt><dd>${escapeHtml(state.config.cross_link_mode)}</dd>`,
    `<dt>Partial render</dt><dd>${state.partial_render.sites.length}</dd>`,
    `<dt>Generated</dt><dd>${escapeHtml(state.generated_at)}</dd>`,
    '</dl>',
    '</section>'
  ].join('');
}

function teardownLabel(teardown: string | null): string {
  return teardown === null || teardown === 'none' ? 'none' : teardown;
}

if (import.meta.main) {
  console.log(renderNetworkHeader(gatherNetworkState(readHandoff(Bun.argv[2] || ''))));
}
