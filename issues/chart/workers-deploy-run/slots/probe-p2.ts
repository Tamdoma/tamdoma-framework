// P2 headers probe (workers-deploy-run needs sheet, approved 2026-10-16).
// Run: bun --env-file=<framework .env> p2.ts  (prints results, never secret values)
import path from "node:path";
import { writeFileSync, appendFileSync, copyFileSync, readFileSync } from "node:fs";

const FW = "/home/ivan/Work/infra/tamdoma/framework";
const LIB = `${FW}/.claude/skills/dev-cf-workers-deploy/scripts/libraries`;
const { load } = await import(`${FW}/node_modules/js-yaml/index.js`);
const { resolveAccount } = await import(`${LIB}/env-resolver.ts`);
const { createCfRestClient } = await import(`${LIB}/cf-rest.ts`);
const { redact } = await import(`${FW}/.claude/skills/_shared/libraries/secret-env/index.ts`);
const { collectContributions, toPolicyFile } = await import(`${FW}/.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`);

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SITE = path.join(HERE, "p2-site");
const LOG = path.join(HERE, "p2-log.jsonl");
const NAME = "wdr-headers-probe-20261016";
const BASE = `https://${NAME}.withered-silence-050f.workers.dev`;
const WRANGLER = path.join(HERE, "p1-site/node_modules/.bin/wrangler");

const log = (step: string, data: Record<string, unknown>): void => {
  const line = redact(JSON.stringify({ at: new Date().toISOString(), step, ...data }));
  console.log(line);
  appendFileSync(LOG, line + "\n");
};

const registry = load(readFileSync(`${FW}/.spec/shared/infrastructure/deploy-accounts.yaml`, "utf8"));
const account = resolveAccount(registry, { account_label: "tamdoma-primary" });
const cf = createCfRestClient(account, false);
const env = { PATH: process.env.PATH ?? "", CLOUDFLARE_API_TOKEN: account.resolved_api_token, CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id };

const csp: string = toPolicyFile(collectContributions({ project: SITE, analytics: null, forms: null, fontDelivery: null, embeds: [] })).header;
const headersFile = [
  "/*",
  `  Content-Security-Policy: ${csp}`,
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  X-Frame-Options: DENY",
  "",
  "https://:version.:subdomain.workers.dev/*",
  "  X-Robots-Tag: noindex",
  "",
].join("\n");
writeFileSync(path.join(SITE, "public/_headers"), headersFile);
writeFileSync(path.join(SITE, "public/index.html"), `<!doctype html><html><head><title>wdr headers probe</title></head><body><p>wdr headers probe</p></body></html>\n`);
writeFileSync(path.join(SITE, "public/style.css"), "p{color:#333}\n");

const plainConfig = { name: NAME, compatibility_date: "2026-09-01", assets: { directory: "./public", not_found_handling: "404-page" } };
const reviewConfig = {
  ...plainConfig,
  main: "./lens-review-worker.mjs",
  assets: { ...plainConfig.assets, binding: "ASSETS", run_worker_first: true },
};

const wrangler = async (args: string[]): Promise<{ code: number; out: string }> => {
  const proc = Bun.spawn({ cmd: [WRANGLER, ...args], cwd: SITE, env, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { code, out: redact(out + err) };
};

const WATCHED = ["content-security-policy", "x-content-type-options", "referrer-policy", "x-frame-options", "x-robots-tag", "content-type"];
const read = async (step: string, url: string, expectText: string | null): Promise<void> => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const response = await fetch(url, { headers: { "cache-control": "no-cache" } });
    const body = await response.text();
    if (response.status === 200 && (expectText === null || body.includes(expectText))) {
      const headers = Object.fromEntries(WATCHED.map((name) => [name, response.headers.get(name)]));
      log(step, {
        url,
        attempt,
        status: response.status,
        csp_equals_rendered: headers["content-security-policy"] === csp,
        csp_has_lens: (headers["content-security-policy"] ?? "").includes("lens.tamdoma.ai"),
        widget_injected: body.includes("lens.tamdoma.ai/widget.js"),
        headers: { ...headers, "content-security-policy": headers["content-security-policy"] === null ? null : "present" },
      });
      return;
    }
    await Bun.sleep(5000);
  }
  log(step, { url, error: "no 200 with expected body after 20 attempts" });
};

const previewUrl = (output: string): string | null =>
  output.match(/https:\/\/[a-z0-9-]+-wdr-headers-probe-20261016\.withered-silence-050f\.workers\.dev/)?.[0] ?? null;

const phase = async (label: string, config: object, expectText: string | null): Promise<void> => {
  writeFileSync(path.join(SITE, "wrangler.jsonc"), JSON.stringify(config, null, 2));
  const deploy = await wrangler(["deploy"]);
  log(`${label}.deploy`, { code: deploy.code, tail: deploy.out.split("\n").slice(-8).join("\n") });
  if (deploy.code !== 0) throw new Error(`${label} deploy failed`);
  await read(`${label}.workers_dev.html`, `${BASE}/`, expectText);
  await read(`${label}.workers_dev.css`, `${BASE}/style.css`, null);
  const upload = await wrangler(["versions", "upload"]);
  const url = previewUrl(upload.out);
  log(`${label}.versions_upload`, { code: upload.code, preview_url: url, tail: url === null ? upload.out.split("\n").slice(-10).join("\n") : undefined });
  if (url !== null) {
    await read(`${label}.version_url.html`, `${url}/`, expectText);
    await read(`${label}.version_url.css`, `${url}/style.css`, null);
  }
};

let created = false;
try {
  const exists = (await cf.listWorkerScripts()).some((s: { id: string }) => s.id === NAME);
  log("precheck", { worker_exists: exists, rendered_headers_lines: headersFile.split("\n").length });
  if (exists) throw new Error("fixture name already in use; stop");
  created = true;
  await phase("plain", plainConfig, "wdr headers probe");
  copyFileSync(`${FW}/.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`, path.join(SITE, "lens-review-worker.mjs"));
  copyFileSync(`${FW}/integrations/lens/review-csp-contract.ts`, path.join(SITE, "review-csp-contract.ts"));
  await phase("review", reviewConfig, "lens.tamdoma.ai/widget.js");
} catch (error) {
  log("error", { message: redact((error as Error).message) });
} finally {
  if (created) {
    const del = await wrangler(["delete", "--name", NAME, "--force"]);
    log("cleanup.worker.delete", { code: del.code, tail: del.out.split("\n").slice(-4).join("\n") });
    const present = (await cf.listWorkerScripts()).some((s: { id: string }) => s.id === NAME);
    log("cleanup.worker.readback", { present });
    const gone = await fetch(`${BASE}/`);
    log("cleanup.url.readback", { status: gone.status });
  }
}
