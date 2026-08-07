export const RUNTIME_URL = 'https://lens.tamdoma.ai/widget-runtime.js';
export const WIDGET_URL = 'https://lens.tamdoma.ai/widget.js';
export const SCRIPT_ORIGIN = 'https://lens.tamdoma.ai';
export const STYLESHEET_ORIGIN = 'https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev';
export const API_ORIGIN = 'https://tamdoma-lens-api-production.withered-silence-050f.workers.dev';

const REQUIREMENTS = [
  { chain: ['script-src-elem', 'script-src', 'default-src'], base: 'script-src', origin: SCRIPT_ORIGIN },
  { chain: ['style-src-elem', 'style-src', 'default-src'], base: 'style-src', origin: STYLESHEET_ORIGIN },
  { chain: ['connect-src', 'default-src'], base: 'connect-src', origin: API_ORIGIN }
];

const parseDirectives = (policyText) => policyText.split(';').map((raw, index) => {
  const match = /^(\s*)([A-Za-z0-9-]+)([\s\S]*?)(\s*)$/.exec(raw);
  return match === null ? null : {
    index,
    name: match[2].toLowerCase(),
    sources: match[3].trim().split(/\s+/).filter(Boolean)
  };
});

const widenedSources = (sources, origin) => {
  const withoutNone = sources.filter((source) => source.toLowerCase() !== "'none'");
  return withoutNone.some((source) => source.toLowerCase() === origin.toLowerCase())
    ? withoutNone
    : [...withoutNone, origin];
};

const replaceDirectiveSources = (raw, sources) => {
  const match = /^(\s*)([A-Za-z0-9-]+)[\s\S]*?(\s*)$/.exec(raw);
  return `${match[1]}${match[2]}${sources.length === 0 ? '' : ` ${sources.join(' ')}`}${match[3]}`;
};

const appendDirective = (policyText, directive) => policyText.trimEnd().endsWith(';')
  ? `${policyText} ${directive}`
  : `${policyText}; ${directive}`;

export const reconcilePolicy = (policyText) => {
  const originalDirectives = parseDirectives(policyText);
  let output = policyText;
  for (const requirement of REQUIREMENTS) {
    const governing = requirement.chain
      .map((name) => originalDirectives.find((directive) => directive?.name === name))
      .find((directive) => directive !== undefined);
    if (governing === undefined) continue;
    const sources = widenedSources(governing.sources, requirement.origin);
    if (governing.name === 'default-src') {
      output = appendDirective(output, `${requirement.base} ${sources.join(' ')}`);
      continue;
    }
    const outputSegments = output.split(';');
    outputSegments[governing.index] = replaceDirectiveSources(outputSegments[governing.index], sources);
    output = outputSegments.join(';');
  }
  return output;
};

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
