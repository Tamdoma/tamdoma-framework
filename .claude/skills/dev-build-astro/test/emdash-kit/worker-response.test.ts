import { expect, test } from "bun:test";
import path from "node:path";

// In-process replacement for the workerd-booted worker contract cases
// (cut-heavy-astro-deploy, design criterion 4: the replacement compares
// request/response fixtures through in-process fetch handler calls, it is
// not a copy of the deleted boot cases). The site worker module is bundled
// through Bun.build with the two Cloudflare-only imports stubbed:
// cloudflare:workers (WorkerEntrypoint) and @emdash-cms/cloudflare/worker
// (the Astro handler). The stub handler answers from a table the test
// controls per case, including frozen-headers responses — Response.redirect
// headers are immutable on the real platform, so a wrapper that mutates
// response.headers in place throws instead of stamping them (the workerd
// defect these cases replace).
//
// The fetch handler is exercised exactly as deployed: matchWorkerRedirect
// first, then the slash rule against static-build.json, then wrapResponse
// against security-headers.json, csp-policy.json and canonical-host.json —
// all read from the same fixture files the conversion writes.

const WORKER_ENTRY = path.join(import.meta.dir, "site", "src", "worker.ts");

type AnswerTable = {
  status: number;
  contentType: string;
  headers?: Record<string, string>;
  body?: string;
};

// Answers the stub emdash handler gives, keyed by pathname. Rebuilt per test.
let answers: Record<string, AnswerTable> = {};

const bundle = await Bun.build({
  entrypoints: [WORKER_ENTRY],
  target: "bun",
  plugins: [{
    name: "worker-test-shims",
    setup(build): void {
      build.onResolve({ filter: /^cloudflare:workers$/ }, () => ({
        path: "cloudflare:workers",
        namespace: "shim",
      }));
      build.onResolve({ filter: /^@emdash-cms\/cloudflare\/worker$/ }, () => ({
        path: "@emdash-cms/cloudflare/worker",
        namespace: "shim",
      }));
      build.onLoad({ filter: /.*/, namespace: "shim" }, (args) => {
        if (args.path === "cloudflare:workers") {
          return {
            contents: `
              export class WorkerEntrypoint {
                constructor(ctx, env) { this.ctx = ctx ?? {}; this.env = env ?? {}; }
              }
            `,
            loader: "js",
          };
        }
        return {
          contents: `
            const handler = {
              async fetch(request) {
                const url = new URL(request.url);
                const spec = globalThis.__workerTestAnswers?.[url.pathname] ?? { status: 404, contentType: "text/html" };
                const headers = new Headers({ "Content-Type": spec.contentType });
                for (const [name, value] of Object.entries(spec.headers ?? {})) headers.set(name, value);
                const response = new Response(spec.body ?? "<html></html>", { status: spec.status, headers });
                if (spec.headers && spec.headers["X-Frozen"] === "yes") {
                  // workerd immutable headers: mutation throws. Object.freeze
                  // alone is silent in Bun, so the methods are replaced.
                  const immutable = () => { throw new TypeError("Can't modify immutable headers."); };
                  response.headers.set = immutable;
                  response.headers.append = immutable;
                  response.headers.delete = immutable;
                }
                return response;
              },
            };
            export function createScheduledHandler() {
              return () => {};
            }
            export class PluginBridge {}
            export default handler;
          `,
          loader: "js",
        };
      });
    },
  }],
});
if (!bundle.success) throw new Error(bundle.logs.join("\n"));
const workerSource = await bundle.outputs[0].text();
// The JSON module imports inside the bundle resolve through Bun's loader at
// import time; the fixture files are the conversion outputs the test site
// carries, so the bundle must load with them as-is.
// workerd answers Response.redirect with immutable headers; Bun leaves them
// mutable. Patch the constructor before the bundle loads so a wrapper that
// mutates the redirect's headers in place throws exactly as on the platform.
const platformRedirect = Response.redirect.bind(Response);
Response.redirect = ((url: string | URL, status?: number): Response => {
  const response = platformRedirect(url, status);
  const immutable = (): never => { throw new TypeError("Can't modify immutable headers."); };
  response.headers.set = immutable;
  response.headers.append = immutable;
  response.headers.delete = immutable;
  return response;
}) as typeof Response.redirect;

const moduleUrl = "data:text/javascript;base64," + Buffer.from(workerSource).toString("base64");
const mod = (await import(moduleUrl)) as {
  default: new (ctx?: unknown, env?: unknown) => { fetch(request: Request): Promise<Response> };
};

(globalThis as { __workerTestAnswers?: Record<string, AnswerTable> }).__workerTestAnswers = answers;

function makeWorker(): { fetch(request: Request): Promise<Response> } {
  return new mod.default({}, {});
}

function setAnswers(table: Record<string, AnswerTable>): void {
  for (const key of Object.keys(answers)) delete answers[key];
  Object.assign(answers, table);
}

const SECURITY_HEADERS = JSON.parse(
  await Bun.file(path.join(import.meta.dir, "site", "src", "emdash", "security-headers.json")).text(),
) as Record<string, string>;
const CSP_HEADER = (JSON.parse(
  await Bun.file(path.join(import.meta.dir, "site", "src", "emdash", "csp-policy.json")).text(),
) as { header: string }).header;
const CANONICAL_HOST = (JSON.parse(
  await Bun.file(path.join(import.meta.dir, "site", "src", "emdash", "canonical-host.json")).text(),
) as { host: string }).host;

test("a redirect-table hit answers the redirect status with security headers and the site CSP", async () => {
  // /old.html is the fixture table's file-like source. Response.redirect's
  // headers are immutable on the platform: the wrapper must rebuild, and this
  // case fails when it mutates in place.
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/old.html"));
  expect(response.status).toBe(301);
  expect(response.headers.get("Location")).toBe("https://fixture-static.test/");
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(response.headers.get(name), name).toBe(value);
  }
  expect(response.headers.get("Content-Security-Policy")).toBe(CSP_HEADER);
});

test("the worker survives a frozen-headers upstream answer because wrapResponse copies", async () => {
  // workerd asset responses are immutable across the worker boundary; a
  // wrapper mutating response.headers in place throws and the platform
  // answers 500. The frozen-headers upstream response reproduces exactly
  // that input: this case fails the moment wrapResponse mutates in place.
  setAnswers({ "/frozen": { status: 200, contentType: "text/html", headers: { "X-Frozen": "yes" } } });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/frozen"));
  expect(response.status).toBe(200);
  expect(response.headers.get("X-Content-Type-Options")).toBe(SECURITY_HEADERS["X-Content-Type-Options"]);
  expect(response.headers.get("Content-Security-Policy")).toBe(CSP_HEADER);
});

test("canonical-host html responses carry the merged security headers outside /_emdash", async () => {
  setAnswers({ "/": { status: 200, contentType: "text/html" } });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/"));
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(response.headers.get(name), name).toBe(value);
  }
  expect(response.headers.get("Content-Security-Policy")).toBe(CSP_HEADER);
  expect(response.headers.get("X-Robots-Tag")).toBeNull();
});

test("non-canonical hosts carry noindex", async () => {
  setAnswers({ "/": { status: 200, contentType: "text/html" } });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://preview.example.test/"));
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  expect(CANONICAL_HOST).toBe("fixture-static.test");
});

test("an upstream CSP on /_emdash paths is kept byte-identical and the map stays off", async () => {
  const upstream = "default-src 'none'; script-src 'self' 'unsafe-inline'";
  setAnswers({
    "/_emdash/admin": { status: 200, contentType: "text/html", headers: { "Content-Security-Policy": upstream } },
  });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/_emdash/admin"));
  expect(response.headers.get("Content-Security-Policy")).toBe(upstream);
  expect(response.headers.get("X-Content-Type-Options")).toBeNull();
});

test("a /_emdash response without an upstream CSP gets the site CSP", async () => {
  setAnswers({ "/_emdash/api/ping": { status: 200, contentType: "application/json", body: "{}" } });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/_emdash/api/ping"));
  expect(response.headers.get("Content-Security-Policy")).toBe(CSP_HEADER);
});

test("a never-slash static build never redirects a slashless html page path", async () => {
  // The fixture static-build.json carries trailing_slash never, so /about
  // passes through as answered. slashRedirectLocation's always-branch is
  // pure and covered in worker-redirects.test.ts's table cases.
  setAnswers({ "/about": { status: 200, contentType: "text/html" } });
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/about"));
  expect(response.status).toBe(200);
  expect(response.headers.get("Location")).toBeNull();
});

test("the slash redirect skips non-html, non-200 and extension paths", async () => {
  setAnswers({
    "/style.css": { status: 200, contentType: "text/css" },
    "/missing": { status: 404, contentType: "text/html" },
    "/feed.xml": { status: 200, contentType: "application/xml" },
  });
  const worker = makeWorker();
  for (const [pathname, status] of [["/style.css", 200], ["/missing", 404], ["/feed.xml", 200]] as const) {
    const response = await worker.fetch(new Request("https://fixture-static.test" + pathname));
    expect(response.status, pathname).toBe(status);
  }
});

test("the 410 rule answers 410 with the wrapped headers", async () => {
  const worker = makeWorker();
  const response = await worker.fetch(new Request("https://fixture-static.test/gone"));
  expect(response.status).toBe(410);
  expect(response.headers.get("Content-Security-Policy")).toBe(CSP_HEADER);
});
