#!/usr/bin/env bun

import { escapeHtml, safeHref } from './lib/escape';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff, type NetworkState, type RiskEntry } from './lib/state-types';

const severityRank: Record<RiskEntry['severity'], number> = { attention: 0, accepted: 1, mitigated: 2 };

export function renderRiskRegister(state: NetworkState): string {
  const risks = [...state.risks, ...partialRisk(state)]
    .sort((left, right) => severityRank[left.severity] - severityRank[right.severity] || left.class.localeCompare(right.class));
  const items = risks.map((risk) => {
    const links = risk.evidence.source_links.map((link) => {
      const href = safeHref(`#${link.anchor}`);
      return href.ok ? `<a href="${escapeHtml(href.href)}">${escapeHtml(link.label)}</a>` : escapeHtml(link.label);
    }).join(', ');
    return `<li class="risk risk-${escapeHtml(risk.severity)}" data-risk-class="${escapeHtml(risk.class)}"><strong>${escapeHtml(risk.label)}</strong> <span>${escapeHtml(risk.severity)}</span><p>${escapeHtml(risk.evidence.summary)}</p><p>${links}</p></li>`;
  }).join('');
  return `<section id="section-risk-register"><h2>Risk Register</h2><ul>${items}</ul></section>`;
}

function partialRisk(state: NetworkState): RiskEntry[] {
  if (state.partial_render.sites.length === 0) return [];
  return [{
    class: 'partial_render_active',
    severity: 'attention',
    label: 'Partial render active',
    evidence: {
      summary: `${state.partial_render.sites.length} site cards used fallback rendering.`,
      source_links: state.partial_render.sites.map((site) => ({ label: site.site_id, anchor: `${site.site_id}-card` }))
    }
  }];
}

if (import.meta.main) {
  console.log(renderRiskRegister(gatherNetworkState(readHandoff(Bun.argv[2] || ''))));
}
