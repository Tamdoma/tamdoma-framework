#!/usr/bin/env bun

import { escapeForIdAttribute, escapeHtml, safeHref } from './lib/escape';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff, type NetworkState, type SiteLifecycleState } from './lib/state-types';

export function renderSiteTable(state: NetworkState): string {
  const rows = [...state.sites].sort((left, right) => left.site_id.localeCompare(right.site_id)).map((site) => {
    const id = escapeForIdAttribute(site.site_id);
    const live = site.live_url === null ? 'not live' : renderUrl(site.live_url);
    return [
      `<tr id="${id}-row">`,
      `<td><a href="#${id}-card">${escapeHtml(site.site_id)}</a></td>`,
      `<td>${escapeHtml(site.site_type)}</td>`,
      `<td>${escapeHtml(site.business_name)}</td>`,
      `<td>${escapeHtml(site.domain_name || 'not purchased')}</td>`,
      `<td>${escapeHtml(site.account)}</td>`,
      `<td><svg class="icon"><use href="#${iconForState(site.current_state)}"></use></svg>${escapeHtml(site.current_state)}</td>`,
      `<td>${live}</td>`,
      `<td>${escapeHtml(site.audit_status)}</td>`,
      `<td>${escapeHtml(site.halt_reason || '')}</td>`,
      '</tr>'
    ].join('');
  }).join('');
  return `<section id="section-site-table"><h2>Sites</h2><table><thead><tr><th>Site</th><th>Type</th><th>Persona</th><th>Domain</th><th>Account</th><th>State</th><th>Live URL</th><th>Audit</th><th>Halt</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function renderUrl(value: string): string {
  const href = safeHref(value);
  return href.ok ? `<a href="${escapeHtml(href.href)}">${escapeHtml(value)}</a>` : escapeHtml(href.text);
}

function iconForState(state: SiteLifecycleState): string {
  if (state === 'halted' || state === 'aborted') return 'icon-cross';
  if (state === 'handed_off' || state === 'live') return 'icon-check';
  return 'icon-info';
}

if (import.meta.main) {
  console.log(renderSiteTable(gatherNetworkState(readHandoff(Bun.argv[2] || ''))));
}
