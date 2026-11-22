import { afterAll, expect, test } from "bun:test";
import type { APIContext } from "astro";
import memoryCache from "astro/cache/memory";
import { createContext } from "astro/middleware";
import { createRequire } from "node:module";
import path from "node:path";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

const require = createRequire(import.meta.url);
// The Cloudflare provider import below resolves inside a per-run fresh root
// so the committed fixture never gains a node_modules tree.
const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site"));
const siteDir: string = siteFx.fixtureDir;
// dispose removes a full site install, about 55,000 files. A loaded disk
// took 163 s for it in a land run.
afterAll((): void => {
  siteFx.dispose();
}, 300_000);
const astroRoot: string = path.dirname(require.resolve("astro/package.json"));
let AstroCache: new (provider: ReturnType<typeof memoryCache>) => APIContext["cache"];
let applyCacheHeaders: (cache: APIContext["cache"], response: Response, request: Request) => void;
let onRequest: (context: APIContext, next: () => Promise<Response>) => Promise<Response>;
try {
  ({ AstroCache, applyCacheHeaders } = await import(path.join(astroRoot, "dist/core/cache/runtime/cache.js")) as {
    AstroCache: typeof AstroCache;
    applyCacheHeaders: typeof applyCacheHeaders;
  });
  const bundle = await Bun.build({
    entrypoints: [path.resolve(import.meta.dir, "../../kit/emdash/pattern-emdash-middleware.ts")],
    target: "bun",
    plugins: [{
      name: "resolve-kit-imports",
      setup(build): void {
        build.onResolve({ filter: /^astro:middleware$/ }, () => ({ path: require.resolve("astro/middleware") }));
        build.onResolve({ filter: /^\.\/emdash\/security-headers\.json$/ }, () => ({ path: path.join(import.meta.dir, "site/src/emdash/security-headers.json") }));
      },
    }],
  });
  if (!bundle.success) throw new Error(bundle.logs.join("\n"));
  ({ onRequest } = await import("data:text/javascript;base64," + Buffer.from(await bundle.outputs[0].text()).toString("base64")) as { onRequest: typeof onRequest });
} catch (error) {
  // bun's test runner drops a module-scope throw after a top-level await
  // before running hooks or process exit handlers, so dispose inline.
  siteFx.dispose();
  throw error;
}

test("the real middleware and Astro cache preserve same-URL draft publication and positive caching", async () => {
  const provider: ReturnType<typeof memoryCache> = memoryCache({});
  const request: Request = new Request("https://cache.invalid/new-page");
  let published: boolean = false;
  let renders: number = 0;
  const read = async (): Promise<Response> => provider.onRequest!({ request, url: new URL(request.url), logger: { info: console.info, warn: console.warn, error: console.error } }, async (): Promise<Response> => {
    const context: APIContext = createContext({ request, defaultLocale: "" });
    const cache: APIContext["cache"] = new AstroCache(provider);
    context.cache = cache;
    cache.set({ maxAge: 300, swr: 86400 });
    const response: Response = await onRequest(context, async (): Promise<Response> => {
      renders += 1;
      return new Response(published ? "published marker" : "not found", { status: published ? 200 : 404 });
    });
    applyCacheHeaders(cache, response, request);
    return response;
  });
  const draft: Response = await read();
  expect(draft.status).toBe(404);
  published = true;
  const live: Response = await read();
  expect(live.status).toBe(200);
  expect(draft.headers.get("Cache-Control")).toBe("no-store");
  expect(draft.headers.get("CDN-Cache-Control")).toBeNull();
  expect(await live.text()).toBe("published marker");
  expect(live.headers.get("X-Astro-Cache")).toBe("MISS");
  const warm: Response = await read();
  expect(warm.status).toBe(200);
  expect(await warm.text()).toBe("published marker");
  expect(warm.headers.get("X-Astro-Cache")).toBe("HIT");
  expect(renders).toBe(2);
});

// emdash-header-parity criterion 5 + the middleware half of the ownership
// move: media still gets one-hour cache, and the security-header merge no
// longer runs here (the Worker wrapper owns it), so a public response must
// not gain the merged map.
test("media routes get one-hour cache and public responses are not merged here", async () => {
  const provider: ReturnType<typeof memoryCache> = memoryCache({});

  const mediaRequest: Request = new Request("https://cache.invalid/_emdash/api/media/file/img.png");
  const mediaContext: APIContext = createContext({ request: mediaRequest, defaultLocale: "" });
  mediaContext.cache = new AstroCache(provider);
  const media: Response = await onRequest(mediaContext, async (): Promise<Response> =>
    new Response("png", { headers: { "Content-Type": "image/png" } }));
  expect(media.headers.get("Cache-Control")).toBe("public, max-age=3600");

  const pageRequest: Request = new Request("https://cache.invalid/about");
  const pageContext: APIContext = createContext({ request: pageRequest, defaultLocale: "" });
  pageContext.cache = new AstroCache(provider);
  const page: Response = await onRequest(pageContext, async (): Promise<Response> =>
    new Response("page", { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  expect(page.headers.get("X-Frame-Options")).toBeNull();
  expect(page.headers.get("X-Content-Type-Options")).toBeNull();
  expect(page.headers.get("Referrer-Policy")).toBeNull();
  expect(page.headers.get("Permissions-Policy")).toBeNull();
});

test("the installed Cloudflare provider emits edge cache headers only for the successful page", async () => {
  const { default: cloudflareCache } = await import(path.join(siteDir, "node_modules/@astrojs/cloudflare/dist/cache/provider.js")) as { default: () => ReturnType<typeof memoryCache> };
  const provider: ReturnType<typeof memoryCache> = cloudflareCache();
  const request: Request = new Request("https://cache.invalid/new-page");
  for (const status of [404, 200]) {
    const context: APIContext = createContext({ request, defaultLocale: "" });
    context.cache = new AstroCache(provider);
    context.cache.set({ maxAge: 300, swr: 86400 });
    const response: Response = await onRequest(context, async (): Promise<Response> => new Response("page", { status }));
    applyCacheHeaders(context.cache, response, request);
    expect(response.headers.get("Cloudflare-CDN-Cache-Control")).toBe(status === 404 ? null : "public, max-age=300, stale-while-revalidate=86400");
    expect(response.headers.get("Cache-Control")).toBe(status === 404 ? "no-store" : null);
  }
});
