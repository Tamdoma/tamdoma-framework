const RUNTIME_URL = 'https://lens.tamdoma.ai/widget-runtime.js';
const WIDGET_URL = 'https://lens.tamdoma.ai/widget.js';

const scriptTag = (src) => `<script src="${src}"></script>`;

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('text/html')) return response;

    const html = await response.text();
    const withRuntime = html.includes(RUNTIME_URL)
      ? new HTMLRewriter()
      : new HTMLRewriter().on('head', {
          element(element) {
            element.append(scriptTag(RUNTIME_URL), { html: true });
          }
        });
    const withWidget = html.includes(WIDGET_URL)
      ? withRuntime
      : withRuntime.on('body', {
          element(element) {
            element.append(scriptTag(WIDGET_URL), { html: true });
          }
        });
    return withWidget.transform(new Response(html, response));
  }
};
