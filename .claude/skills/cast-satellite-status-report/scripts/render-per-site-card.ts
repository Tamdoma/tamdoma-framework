#!/usr/bin/env bun

import { escapeForIdAttribute, escapeHtml } from './lib/escape';
import { ArtifactValidationError, isRecognizedMalformity } from './lib/halt-codes';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff, type NetworkState, type PartialRenderSite, type SiteState } from './lib/state-types';

export function renderPerSiteCards(state: NetworkState): string {
  const fragments = state.sites.map((site) => renderCardBoundary(state, site));
  return `<section id="section-per-site-cards"><h2>Per-site Detail</h2>${fragments.join('')}</section>`;
}

function renderCardBoundary(state: NetworkState, site: SiteState): string {
  const gatherPartial = state.partial_render.sites.find((entry) => entry.site_id === site.site_id && entry.layer === 'gather');
  if (gatherPartial !== undefined) return fallbackCard(site, gatherPartial);
  try {
    return renderCard(site);
  } catch (error) {
    if (isRecognizedMalformity(error)) {
      const partial: PartialRenderSite = {
        site_id: site.site_id,
        error_class: error.code,
        error_message: error.message,
        source_artifact: site.artifact_root,
        layer: 'render'
      };
      state.partial_render.sites.push(partial);
      return fallbackCard(site, partial);
    }
    throw error;
  }
}

function renderCard(site: SiteState): string {
  if (process.env.NODE_ENV === 'test' && site.business_name === 'trigger-render-malformity') throw new ArtifactValidationError('RENDER_ARTIFACT_MALFORMED', site.artifact_root);
  if (process.env.NODE_ENV === 'test' && site.business_name === 'trigger-typeerror') throw new TypeError('synthetic unrecognized render failure');
  const id = escapeForIdAttribute(site.site_id);
  const open = site.current_state === 'halted' || site.current_state === 'aborted' || site.audit_status === 'fail' || site.audit_status === 'blocked' ? ' open' : '';
  return [
    `<details${open} id="${id}-card">`,
    `<summary>${escapeHtml(site.site_id)} - ${escapeHtml(site.business_name)}</summary>`,
    `<section id="${id}-card-persona"><h3>Persona</h3><p>${escapeHtml(site.biography)}</p><p>${escapeHtml(site.tone)}</p></section>`,
    `<section id="${id}-card-domain"><h3>Domain</h3><p>${escapeHtml(site.domain_name || 'not purchased')}</p></section>`,
    `<section id="${id}-card-deploy"><h3>Deploy</h3><p>${escapeHtml(site.deploy_summary)}</p></section>`,
    `<section id="${id}-card-audit"><h3>Audit</h3><p>${escapeHtml(site.audit_status)}</p></section>`,
    `<section id="${id}-card-drip"><h3>Drip</h3><p>${escapeHtml(site.drip_summary)}</p></section>`,
    renderReviewBlock(id, site),
    `<section id="${id}-card-next"><h3>Next</h3><p>${escapeHtml(site.next_recommended_action)}</p>${site.halt_reason === null ? '' : `<p>${escapeHtml(site.halt_reason)}</p>`}</section>`,
    site.warnings.length === 0 ? '' : `<section id="${id}-card-warnings"><h3>Warnings</h3><ul>${site.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join('')}</ul></section>`,
    '</details>'
  ].join('');
}

function renderReviewBlock(id: string, site: SiteState): string {
  const review = site.review;
  if (review === null) {
    return `<section id="${id}-card-review"><h3>Review</h3><p>no rendered review recorded</p></section>`;
  }
  const failures = review.failures.map((failure) => `<li>${escapeHtml(failure)}</li>`).join('');
  return [
    `<section id="${id}-card-review"><h3>Review</h3><dl>`,
    `<dt>Result</dt><dd>${escapeHtml(review.result)}</dd>`,
    `<dt>Evidence</dt><dd><a href="${escapeHtml(review.evidence_path)}">${escapeHtml(review.evidence_path)}</a></dd>`,
    `<dt>Freshness</dt><dd>${escapeHtml(review.freshness)}</dd>`,
    `<dt>Domain</dt><dd>${escapeHtml(review.domain_name || 'not planned')}</dd>`,
    `</dl>${failures.length === 0 ? '' : `<ul>${failures}</ul>`}<p>The DOM-structure and design-system checks keep their existing thresholds and do not measure appearance. They compare tag sequences and token-input hashes.</p></section>`
  ].join('');
}

function fallbackCard(site: SiteState, partial: PartialRenderSite): string {
  const id = escapeForIdAttribute(site.site_id);
  return `<details open id="${id}-card"><summary>Warning ${escapeHtml(site.site_id)} - render error</summary><pre>render error: ${escapeHtml(partial.error_class)} ${escapeHtml(partial.error_message)}; source: ${escapeHtml(partial.source_artifact)}</pre></details>`;
}

if (import.meta.main) {
  console.log(renderPerSiteCards(gatherNetworkState(readHandoff(Bun.argv[2] || ''))));
}
