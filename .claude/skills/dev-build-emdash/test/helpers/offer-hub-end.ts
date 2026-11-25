/**
 * offer-hub-end.ts -- harness helpers for the end-offer tests.
 *
 * startEndHub prepares the real hub from offer-hub.ts and overlays the ended
 * offer's fixture: spring-sale gets a second real variant (beta) and its
 * disclaimer and privacy pages (the hub fixture has neither). The overlay is
 * written into the prepared project before launch, then every route is
 * fetched once so the tests start from a hub that really serves them. A first
 * browser pass over every route follows: a cold Vite dev server loads
 * different assets on its first browser visit, which would read as a change
 * between two captureSite runs.
 *
 * startCountingProxy sits in front of the real server and records every API
 * request, so the tests can inspect request order and the absence of DELETE.
 *
 * startKitWorker runs the project's real src/worker.ts (the kit worker) under
 * the pinned workerd, with the EmDash adapter stubbed (worker-response.test.ts
 * pattern): astro dev does not run the custom Worker, so only this proves an
 * off_site redirect. The pinned toolchain is installed from the kit test
 * site's package.json and bun.lock into a temp dir.
 */
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { captureSite } from "../../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import { launchHub, prepareHub, FIRST_OFFER, WORKSPACE, type OfferHub, type PreparedHub } from "./offer-hub";

const KIT_TEST_SITE = path.resolve(import.meta.dir, "..", "..", "..", "dev-build-astro", "test", "emdash-kit", "site");
const ADMIN_API = "/_emdash/api";

export const ENDED_OFFER = FIRST_OFFER;
export const ADDED_VARIANT = "beta";
export const DISCLAIMER_ROUTE = "/" + ENDED_OFFER + "/disclaimer";
export const PRIVACY_ROUTE = "/privacy";

const VARIANTS_SOURCE = `export const variants: Record<string, { heading: string; ctaText: string; ctaHref: string }> = {
  alt: {
    heading: 'Spring Sale alternate headline',
    ctaText: 'Claim the alternate offer',
    ctaHref: '/spring-sale?ref=alt'
  },
  beta: {
    heading: 'Spring Sale beta headline',
    ctaText: 'Claim the beta offer',
    ctaHref: '/spring-sale?ref=beta'
  }
};
`;

const legalPage = (title: string): string => `---
export const prerender = true;
---
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>${title}</title></head>
  <body><h1>${title}</h1><p>Fixture legal page for the end-offer tests.</p></body>
</html>
`;

export async function startEndHub(): Promise<OfferHub> {
  const prepared: PreparedHub = await prepareHub();
  try {
    await writeFile(path.join(prepared.projectDir, "src", "offers", ENDED_OFFER, "variants.ts"), VARIANTS_SOURCE);
    await writeFile(path.join(prepared.projectDir, "src", "pages", ENDED_OFFER, "disclaimer.astro"), legalPage("Spring Sale disclaimer"));
    await writeFile(path.join(prepared.projectDir, "src", "pages", "privacy.astro"), legalPage("Privacy policy"));
    const { server, stop } = await launchHub(prepared, "emdash-src");
    try {
      const bypass = (await (await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as { data: { token: string } };
      const hub: OfferHub = { origin: server.origin, token: bypass.data.token, projectDir: prepared.projectDir, evidenceDir: prepared.evidenceDir, deployEvidenceDir: prepared.deployEvidenceDir, workspace: WORKSPACE, compositionMaps: prepared.compositionMaps, stop };
      const added: string[] = [DISCLAIMER_ROUTE, PRIVACY_ROUTE, "/" + ENDED_OFFER + "/v/" + ADDED_VARIANT];
      for (const route of added) {
        const res: Response = await fetch(hub.origin + route);
        if (res.status !== 200) {
          throw new Error("overlay route " + route + " answered " + String(res.status) + ": " + (await res.text()).slice(0, 500));
        }
        await res.arrayBuffer();
      }
      const sitemap: string = await (await fetch(hub.origin + "/sitemap.xml")).text();
      const listed: string[] = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match): string => new URL(match[1] as string).pathname);
      await captureSite({ baseUrl: hub.origin, routes: [...new Set<string>([...listed, ...added])] });
      return hub;
    } catch (error: unknown) {
      await stop();
      throw error;
    }
  } catch (error: unknown) {
    await rm(prepared.root, { recursive: true, force: true });
    throw error;
  }
}

/** Raw admin read outside EmDashApi (it has no redirect read): the redirects the hub holds. */
export interface HubRedirect {
  id: string;
  source: string;
  destination: string;
  type: number;
  groupName: string | null;
}

export async function listHubRedirects(hub: OfferHub): Promise<HubRedirect[]> {
  const res: Response = await fetch(hub.origin + ADMIN_API + "/redirects", { headers: { Authorization: "Bearer " + hub.token } });
  const body = (await res.json()) as { data: { items: HubRedirect[] } };
  if (!res.ok) throw new Error("GET /redirects answered " + String(res.status));
  return body.data.items;
}

export interface CountingProxy {
  /** Point EmDashApi here. */
  url: string;
  /** `METHOD /path` of every request that reached the real server, in order. Tests may push their own markers. */
  log: string[];
  stop: () => void;
}

export function startCountingProxy(targetOrigin: string): CountingProxy {
  const log: string[] = [];
  const server = Bun.serve({
    port: 0,
    fetch: async (request: Request): Promise<Response> => {
      const url: URL = new URL(request.url);
      log.push(request.method + " " + url.pathname + url.search);
      const headers: Headers = new Headers(request.headers);
      headers.delete("host");
      const forwarded: Response = await fetch(targetOrigin + url.pathname + url.search, {
        method: request.method,
        headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
        redirect: "manual",
      });
      const out: Headers = new Headers(forwarded.headers);
      out.delete("content-encoding");
      out.delete("content-length");
      return new Response(await forwarded.arrayBuffer(), { status: forwarded.status, headers: out });
    },
  });
  return { url: "http://127.0.0.1:" + String(server.port), log, stop: () => void server.stop(true) };
}

export interface KitWorker {
  origin: string;
  stop: () => Promise<void>;
}

interface MiniflareHandle {
  ready: Promise<URL>;
  dispose: () => Promise<void>;
}

/** The real project worker.ts bundled with @emdash-cms/cloudflare/worker stubbed; the real matcher and the project's real table stay live. */
async function bundleProjectWorker(projectDir: string): Promise<string> {
  const bundle = await Bun.build({
    entrypoints: [path.join(projectDir, "src", "worker.ts")],
    target: "browser",
    format: "esm",
    // cloudflare:workers is a runtime module workerd provides; bundling must
    // leave it external exactly as wrangler's own bundling does.
    external: ["cloudflare:workers"],
    plugins: [
      {
        name: "stub-emdash-worker",
        setup(build) {
          build.onResolve({ filter: /^@emdash-cms\/cloudflare\/worker$/ }, () => ({ path: "adapter-stub", namespace: "stub" }));
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents:
              'export default { fetch: async () => new Response("adapter-stub") };\n' +
              "export function createScheduledHandler() { return async () => {}; }\n" +
              "export class PluginBridge {}",
          }));
        },
      },
    ],
  });
  if (!bundle.success) throw new Error("project worker bundle failed: " + bundle.logs.join("\n"));
  return bundle.outputs[0]!.text();
}

export async function startKitWorker(projectDir: string): Promise<KitWorker> {
  const toolchain: string = await mkdtemp(path.join(os.tmpdir(), "end-offer-workerd-"));
  try {
    await cp(path.join(KIT_TEST_SITE, "package.json"), path.join(toolchain, "package.json"));
    await cp(path.join(KIT_TEST_SITE, "bun.lock"), path.join(toolchain, "bun.lock"));
    const install = Bun.spawnSync([process.execPath, "install", "--frozen-lockfile"], { cwd: toolchain, stdout: "pipe", stderr: "pipe" });
    if (install.exitCode !== 0) throw new Error("pinned toolchain install exited " + String(install.exitCode) + ": " + install.stderr.toString());
    const { Miniflare, convertV4MiniflareOptions } = createRequire(path.join(toolchain, "package.json"))("miniflare") as {
      Miniflare: new (options: object) => MiniflareHandle;
      convertV4MiniflareOptions: (options: Record<string, unknown>) => object;
    };
    const mf: MiniflareHandle = new Miniflare(
      convertV4MiniflareOptions({ script: await bundleProjectWorker(projectDir), modules: true, compatibilityDate: "2026-09-01" }),
    );
    const origin: URL = await mf.ready;
    return {
      origin: origin.origin,
      stop: async () => {
        try {
          await mf.dispose();
        } finally {
          await rm(toolchain, { recursive: true, force: true });
        }
      },
    };
  } catch (error: unknown) {
    await rm(toolchain, { recursive: true, force: true });
    throw error;
  }
}
