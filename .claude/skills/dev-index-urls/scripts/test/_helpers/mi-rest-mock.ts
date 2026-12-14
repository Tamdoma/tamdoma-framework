export type RecordedRequest = {
  url: string;
  method: string;
  authorization: string | null;
  body: string | null;
};

export type MiMockRoute = (request: RecordedRequest) => Response | undefined;

export type RateLimitFixture = {
  remaining_minute?: number;
  remaining_hour?: number;
  remaining_day?: number;
  reset_minute_seconds?: number;
  reset_hour_seconds?: number;
  reset_day_seconds?: number;
};

const defaultRateLimit: Required<RateLimitFixture> = {
  remaining_minute: 100,
  remaining_hour: 1000,
  remaining_day: 10000,
  reset_minute_seconds: 0,
  reset_hour_seconds: 3600,
  reset_day_seconds: 86400,
};

export const jsonResponse = (data: object, options: { status?: number; rateLimit?: RateLimitFixture; success?: boolean; message?: string } = {}): Response => {
  const rateLimit = { ...defaultRateLimit, ...(options.rateLimit ?? {}) };
  return new Response(JSON.stringify({
    success: options.success ?? ((options.status ?? 200) < 400),
    message: options.message ?? "ok",
    data,
  }), {
    status: options.status ?? 200,
    headers: {
      "X-RateLimit-Remaining-Minute": String(rateLimit.remaining_minute),
      "X-RateLimit-Remaining-Hour": String(rateLimit.remaining_hour),
      "X-RateLimit-Remaining-Day": String(rateLimit.remaining_day),
      "X-RateLimit-Reset-Minute": String(rateLimit.reset_minute_seconds),
      "X-RateLimit-Reset-Hour": String(rateLimit.reset_hour_seconds),
      "X-RateLimit-Reset-Day": String(rateLimit.reset_day_seconds),
    },
  });
};

const authorizationHeader = (headers: HeadersInit | undefined): string | null => {
  if (headers instanceof Headers) return headers.get("Authorization");
  if (Array.isArray(headers)) return headers.find(([key]) => key.toLowerCase() === "authorization")?.[1] ?? null;
  return headers?.Authorization ?? headers?.authorization ?? null;
};

// The recorded live success reply (#1053 probes): no `errors` field.
const submitData = (body: string | null): object => {
  const payload = JSON.parse(body ?? "{}") as { urls?: string[] };
  const urls = payload.urls ?? [];
  return {
    submitted: urls.length,
    rejected: 0,
    invalid_urls: [],
    tracking_ids: urls.map((_, index) => `01JTEST${index.toString().padStart(18, "0")}`),
    credits_remaining: 100 - urls.length,
  };
};

export const installMiFetchMock = (requests: RecordedRequest[], route?: MiMockRoute): void => {
  const fetchMock = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request: RecordedRequest = {
      url: String(input),
      method: init?.method ?? "GET",
      authorization: authorizationHeader(init?.headers),
      body: typeof init?.body === "string" ? init.body : null,
    };
    requests.push(request);
    const routed = route?.(request);
    if (routed !== undefined) return routed;
    const path = new URL(request.url).pathname.replace(/^\/api\/v1/, "") || "/";
    if (path === "/") return jsonResponse({ ok: true });
    if (path === "/me") return jsonResponse({ credits: { balance: 1000, reserved: 0, available: 1000 }, rate_limit: { remaining_minute: 100, remaining_day: 10000 }, token: { expires_at: "2099-01-01T00:00:00.000Z" } });
    if (path === "/submit") return jsonResponse(submitData(request.body));
    if (path === "/submissions") return jsonResponse({ submissions: [] });
    return jsonResponse({ error: "missing route monkey-secret" }, { status: 500 });
  };
  globalThis.fetch = Object.assign(fetchMock, { preconnect: globalThis.fetch.preconnect });
};
