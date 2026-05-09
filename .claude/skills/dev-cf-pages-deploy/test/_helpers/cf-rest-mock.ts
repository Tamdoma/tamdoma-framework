export const installCfRestMock = (status: string = "active"): typeof fetch => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.cloudflare.com")) {
      return new Response(JSON.stringify({ success: true, result: { status } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return originalFetch(input);
  }) as typeof fetch;
  return originalFetch;
};
