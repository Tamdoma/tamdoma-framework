const RUNTIME_URL = 'https://lens.tamdoma.ai/widget-runtime.js';
const WIDGET_URL = 'https://lens.tamdoma.ai/widget.js';

const scriptTag = (src) => `<script src="${src}"></script>`;

const removeScript = {
  element(element) {
    element.remove();
  }
};

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('text/html')) return response;

    const html = await response.text();
    return new HTMLRewriter()
      .on(`script[src="${RUNTIME_URL}"]`, removeScript)
      .on(`script[src="${WIDGET_URL}"]`, removeScript)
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
      .transform(new Response(html, response));
  }
};
