import { expect, test } from "bun:test";
import type { APIContext } from "astro";
import memoryCache from "astro/cache/memory";
import { createContext } from "astro/middleware";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const siteRoot: string = path.join(import.meta.dir, "site");
// Installing into siteRoot once and leaving node_modules in place avoids a
// mid-suite delete where a later test resolves deps after this file's
// afterAll cleanup removed them. The directory is gitignored.
const installedSiteDependencies: boolean = !existsSync(path.join(siteRoot, "node_modules"));
if (installedSiteDependencies) execFileSync("bun", ["install", "--frozen-lockfile"], { cwd: siteRoot, stdio: "inherit" });

const require = createRequire(import.meta.url);
const astroRoot: string = path.dirname(require.resolve("astro/package.json"));
const { AstroCache, applyCacheHeaders } = await import(path.join(astroRoot, "dist/core/cache/runtime/cache.js")) as {
  AstroCache: new (provider: ReturnType<typeof memoryCache>) => APIContext["cache"];
  applyCacheHeaders: (cache: APIContext["cache"], response: Response, request: Request) => void;
};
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
const { onRequest } = await import("data:text/javascript;base64," + Buffer.from(await bundle.outputs[0].text()).toString("base64")) as { onRequest: (context: APIContext, next: () => Promise<Response>) => Promise<Response> };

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

test("the installed Cloudflare provider emits edge cache headers only for the successful page", async () => {
  const { default: cloudflareCache } = await import(path.join(import.meta.dir, "site/node_modules/@astrojs/cloudflare/dist/cache/provider.js")) as { default: () => ReturnType<typeof memoryCache> };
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
