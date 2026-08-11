import {
  REVIEW_RUNTIME_URL as RUNTIME_URL,
  REVIEW_WIDGET_URL as WIDGET_URL,
  reconcilePolicy
} from './review-csp-contract.ts';

export { RUNTIME_URL, WIDGET_URL, reconcilePolicy };

const parsePolicyList = (policyListText) => policyListText.split(',').map((policy) => policy.trim());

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
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('text/html')) return response;

    const html = await response.text();
    const reviewResponse = new Response(html, response);
    const enforcedPolicyList = reviewResponse.headers.get('content-security-policy');
    if (enforcedPolicyList !== null) {
      // Fetch combines repeated CSP fields with commas; CSP uses commas only as policy separators.
      reviewResponse.headers.set('content-security-policy', parsePolicyList(enforcedPolicyList).map(reconcilePolicy).join(', '));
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
