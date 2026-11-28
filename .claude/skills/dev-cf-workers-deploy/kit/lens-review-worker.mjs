/* global HTMLRewriter */

import {
  REVIEW_RUNTIME_URL as RUNTIME_URL,
  REVIEW_WIDGET_URL as WIDGET_URL,
  reconcilePolicy,
  reconcilePolicyList
} from './review-csp-contract.ts';
import { isMediaPath, serveMediaRange } from './media-range.mjs';

export { RUNTIME_URL, WIDGET_URL, reconcilePolicy };

const scriptTag = (src) => `<script src="${src}"></script>`;

const removeScript = {
  element(element) {
    element.remove();
  }
};

const reconcileMetaPolicy = {
  element(element) {
    if (element.getAttribute('http-equiv')?.toLowerCase() !== 'content-security-policy') return;
    const content = element.getAttribute('content');
    if (content === null) return;
    element.setAttribute('content', reconcilePolicy(content));
  }
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (isMediaPath(pathname)) return serveMediaRange(request, env);
    // Review HTML must reach every browser fresh: strip the conditional
    // validators so ASSETS never answers 304 (a pre-review copy would hide the
    // toolbar), and mark the rewritten body no-store without an etag (a stored
    // review copy would outlive review mode).
    const headers = new Headers(request.headers);
    headers.delete('if-none-match');
    headers.delete('if-modified-since');
    const response = await env.ASSETS.fetch(new Request(request, { headers }));
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('text/html')) return response;

    const html = await response.text();
    const reviewResponse = new Response(html, response);
    reviewResponse.headers.set('cache-control', 'no-store');
    reviewResponse.headers.delete('etag');
    const enforcedPolicyList = reviewResponse.headers.get('content-security-policy');
    if (enforcedPolicyList !== null) {
      reviewResponse.headers.set('content-security-policy', reconcilePolicyList(enforcedPolicyList));
    }
    return new HTMLRewriter()
      .on(`script[src="${RUNTIME_URL}"]`, removeScript)
      .on(`script[src="${WIDGET_URL}"]`, removeScript)
      .on('meta[http-equiv]', reconcileMetaPolicy)
      .on('head', {
        element(element) {
          element.append(scriptTag(RUNTIME_URL), { html: true });
        }
      })
      .on('body', {
        element(element) {
          element.append(scriptTag(WIDGET_URL), { html: true });
        }
      })
      .transform(reviewResponse);
  }
};
