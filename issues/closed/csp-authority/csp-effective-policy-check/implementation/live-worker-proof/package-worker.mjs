import policy from './csp-policy.json';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/dyn') {
      return new Response('tamdoma csp-spine live proof', {
        status: 200,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'content-security-policy': policy.header,
          'x-proof-marker': 'tamdoma-csp-u5-live',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
