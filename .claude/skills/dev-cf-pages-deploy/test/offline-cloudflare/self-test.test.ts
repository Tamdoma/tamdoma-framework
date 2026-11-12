import { describe, expect, test } from "bun:test";
import { mkdir, writeFile } from "fs/promises";
import { readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { fileURLToPath } from "url";
import {
  installOfflineCloudflare,
  readOfflineCalls,
  readOfflineWorkers,
  setOfflineControls,
  type OfflineCloudflare,
  type OfflineControls,
  type OfflineWorld,
} from "./index";

const world: OfflineWorld = {
  account_id: "acc-1",
  zones: [{ name: "example.test", name_servers: ["a.ns.cloudflare.com", "b.ns.cloudflare.com"] }],
  workers: [{ name: "net-worker-1", deployed_version_id: null }],
};

const noKill: OfflineControls = { liveness: {}, kill_parent_after: null };

const freshRoot = (name: string): string => join(tmpdir(), "offline-cf-" + name + "-" + process.pid + "-" + Date.now());

const install = async (name: string, controls: OfflineControls = noKill): Promise<OfflineCloudflare> =>
  installOfflineCloudflare(freshRoot(name), world, controls);

const envFor = (installed: OfflineCloudflare, extra: Record<string, string> = {}): Record<string, string> => ({
  ...process.env,
  CLOUDFLARE_API_TOKEN: "test-token",
  CLOUDFLARE_ACCOUNT_ID: "acc-1",
  ...extra,
});

const wrangler = async (installed: OfflineCloudflare, args: string[], extra: Record<string, string> = {}) => {
  const proc = Bun.spawn({
    cmd: [installed.wrangler_path, ...args],
    env: envFor(installed, extra),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
};

const writeProbe = async (root: string, body: string): Promise<string> => {
  const probePath = join(root, "probe.ts");
  await writeFile(probePath, body);
  return probePath;
};

const REGISTRATION_GUARD = [
  "if (!globalThis[Symbol.for('tamdoma.cloudflare.transport')]) {",
  "  console.error('offline-cloudflare: transport not registered (missing --preload)');",
  "  process.exit(1);",
  "}",
].join("\n");

const runProbe = async (installed: OfflineCloudflare, body: string, options: { preload?: boolean } = {}) => {
  const probePath = await writeProbe(join(installed.bin_dir, ".."), REGISTRATION_GUARD + "\n" + body);
  const cmd = options.preload === false ? ["bun", probePath] : ["bun", "--preload", installed.preload_path, probePath];
  const proc = Bun.spawn({
    cmd,
    env: envFor(installed),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
};

const TRANSPORT_IMPORT = fileURLToPath(new URL("../../../_shared/libraries/cf-transport/index.ts", import.meta.url));
const SPACED_ROOT = join(tmpdir(), "tamdoma spaced root #%+ " + process.pid + "-" + Date.now());
const NETWORK_FIXTURE = fileURLToPath(new URL("../_helpers/network-fixture.ts", import.meta.url));
const OFFLINE_INDEX = fileURLToPath(new URL("./index.ts", import.meta.url));

describe("offline cloudflare seam", () => {
  test("install refuses when state exists and controls rewrite is honored", async () => {
    const installed = await install("refuse");
    await expect(installOfflineCloudflare(join(installed.bin_dir, ".."), world, noKill)).rejects.toThrow("already installed");

    const liveness = { liveness: { "site-1.example.test": { status: 503, html: "down" } }, kill_parent_after: null };
    await setOfflineControls(installed, liveness);
    const probe = await runProbe(installed, [
      'import { cloudflareTransport } from "' + TRANSPORT_IMPORT + '";',
      'const r = await cloudflareTransport().fetch("https://site-1.example.test/");',
      "console.log(r.status);",
    ].join("\n"));
    expect(probe.stdout.trim()).toBe("503");

    await setOfflineControls(installed, { liveness: { "site-1.example.test": { status: 200, html: "<title>up</title>" } }, kill_parent_after: null });
    const probe2 = await runProbe(installed, [
      'import { cloudflareTransport } from "' + TRANSPORT_IMPORT + '";',
      'const r = await cloudflareTransport().fetch("https://site-1.example.test/");',
      "console.log(r.status);",
    ].join("\n"));
    expect(probe2.stdout.trim()).toBe("200");
  });

  test("wrangler version and deploy round-trip", async () => {
    const installed = await install("deploy");
    const version = await wrangler(installed, ["--version"]);
    expect(version.stdout).toContain("4.54.0");
    expect(version.exitCode).toBe(0);

    // whoami has no production caller since account-access; it fails
    // recording-missing rather than replaying the retained refusal recording.
    const whoami = await wrangler(installed, ["whoami", "--json"]);
    expect(whoami.exitCode).not.toBe(0);
    expect(whoami.stderr).toContain("recording-missing");

    const configPath = join(installed.bin_dir, "..", "wrangler.toml");
    await writeFile(configPath, 'name = "net-worker-1"\ncompatibility_date = "2026-06-14"\n');
    const deploy = await wrangler(installed, ["deploy", "--config", configPath]);
    expect(deploy.exitCode).toBe(0);
    const current = deploy.stdout.match(/Current Version ID: (\S+)/);
    expect(current).not.toBeNull();
    const versionId = (current as RegExpMatchArray)[1];

    const workers = await readOfflineWorkers(installed);
    expect(workers).toHaveLength(1);
    expect(workers[0].versions.map((v) => v.id)).toContain(versionId);
    expect(workers[0].deployments).toHaveLength(1);
    expect(workers[0].deployments[0].version_id).toBe(versionId);

    const status = await wrangler(installed, ["deployments", "status", "--name", "net-worker-1", "--json"]);
    const deployment = JSON.parse(status.stdout) as { versions: { version_id: string; percentage: number }[] };
    expect(deployment.versions[0].version_id).toBe(versionId);
  });

  test("version tag round-trips through status and versions view", async () => {
    const installed = await install("tag");
    const configPath = join(installed.bin_dir, "..", "wrangler.toml");
    await writeFile(configPath, 'name = "net-worker-1"\n');

    const upload = await wrangler(installed, ["versions", "upload", "--config", configPath, "--tag", "attempt-1", "--message", "attempt-1"]);
    expect(upload.exitCode).toBe(0);
    const versionId = (upload.stdout.match(/Worker Version ID: (\S+)/) as RegExpMatchArray)[1];

    const deploy = await wrangler(installed, ["versions", "deploy", versionId + "@100%", "--name", "net-worker-1", "--yes", "--message", "attempt-1"]);
    expect(deploy.exitCode).toBe(0);

    const status = await wrangler(installed, ["deployments", "status", "--name", "net-worker-1", "--json"]);
    const deployment = JSON.parse(status.stdout) as { versions: { version_id: string; percentage: number }[] };
    expect(deployment.versions).toEqual([{ version_id: versionId, percentage: 100 }]);

    const view = await wrangler(installed, ["versions", "view", versionId, "--name", "net-worker-1", "--json"]);
    const record = JSON.parse(view.stdout) as { annotations: Record<string, string | null>; metadata: { created_on: string } };
    expect(record.annotations["workers/tag"]).toBe("attempt-1");
    expect(record.metadata.created_on).toBeTruthy();
  });

  test("preload answers api, liveness, doh and pinned; unmatched requests are recorded and fail", async () => {
    const installed = await install("preload");
    const probe = await runProbe(installed, [
      'import { cloudflareTransport } from "' + TRANSPORT_IMPORT + '";',
      "const transport = cloudflareTransport();",
      'const scripts = await transport.fetch("https://api.cloudflare.com/client/v4/accounts/acc-1/workers/scripts");',
      "console.log(JSON.stringify(await scripts.json()));",
      'const zones = await transport.fetch("https://api.cloudflare.com/client/v4/zones?account.id=acc-1&name=example.test");',
      "console.log(JSON.stringify((await zones.json()).result.map((z) => z.name)));",
      'const doh = await transport.queryDns({ hostname: "site-1.example.test", resolvers: ["https://cloudflare-dns.com/dns-query"], types: [1], perRequestCapMs: 5000, fetcher: transport.fetch });',
      "console.log(JSON.stringify(doh.positive.get(1)));",
      'const nx = await transport.queryDns({ hostname: "nowhere.invalid", resolvers: ["https://dns.google/resolve"], types: [1], perRequestCapMs: 5000, fetcher: transport.fetch });',
      "console.log('nx', nx.positive.get(1) === undefined, nx.outcomes[0].outcome.kind);",
      'const pinned = await transport.pinnedFetch("https://site-1.example.test/", "203.0.113.10", {});',
      "console.log('pinned', pinned.status);",
      'console.log(JSON.stringify(await transport.resolveNs("example.test")));',
      'try { await transport.fetch("https://unmatched.example.com/"); } catch (e) { console.log("unmatched-threw"); }',
    ].join("\n"));
    expect(probe.stderr).toBe("");
    expect(probe.exitCode).toBe(0);
    expect(probe.stdout).toContain('"success":true');
    expect(probe.stdout).toContain('"example.test"');
    expect(probe.stdout).toContain("203.0.113.10");
    expect(probe.stdout).toContain("nx true nxdomain");
    expect(probe.stdout).toContain("pinned 200");
    expect(probe.stdout).toContain("a.ns.cloudflare.com");
    expect(probe.stdout).toContain("unmatched-threw");

    const calls = await readOfflineCalls(installed);
    const unmatched = calls.filter((call) => call.unmatched);
    expect(unmatched).toHaveLength(1);
    expect(unmatched.some((call) => call.kind === "fetch" && call.detail.includes("unmatched.example.com"))).toBe(true);
    // DoH queries record as fetch calls against the resolver endpoints; the
    // deleted lookup path never appears, resolveNs still records as dns.
    expect(calls.some((call) => call.kind === "dns" && call.detail.startsWith("lookup"))).toBe(false);
    expect(calls.some((call) => call.kind === "fetch" && call.detail.includes("cloudflare-dns.com/dns-query"))).toBe(true);
    expect(calls.some((call) => call.kind === "fetch" && call.detail.includes("dns.google/resolve"))).toBe(true);
  });

  test("wrangler delete has no production caller and fails recording-missing", async () => {
    const installed = await install("delete");
    const deleted = await wrangler(installed, ["delete", "--name", "net-worker-1"]);
    expect(deleted.exitCode).not.toBe(0);
    expect(deleted.stderr).toContain("recording-missing");
    expect(await readOfflineWorkers(installed)).toHaveLength(1);
  });

  test("argv --preload loads the offline transport from a path with space, #, % and +", async () => {
    const installed = await installOfflineCloudflare(join(SPACED_ROOT, "world"), world, noKill);
    const probe = await runProbe(installed, [
      "console.log('has-preload', typeof globalThis[Symbol.for('tamdoma.cloudflare.transport')] === 'object');",
      "console.log('bun-options', process.env.BUN_OPTIONS === undefined ? 'unset' : 'set');",
      'import { cloudflareTransport } from "' + TRANSPORT_IMPORT + '";',
      "const transport = cloudflareTransport();",
      'const zones = await transport.fetch("https://api.cloudflare.com/client/v4/zones?account.id=acc-1&name=example.test");',
      "console.log(JSON.stringify((await zones.json()).result.map((z) => z.name)));",
      'const doh = await transport.queryDns({ hostname: "site-1.example.test", resolvers: ["https://cloudflare-dns.com/dns-query"], types: [1], perRequestCapMs: 5000, fetcher: transport.fetch });',
      "console.log(JSON.stringify(doh.positive.get(1)));",
      'console.log(JSON.stringify(await transport.resolveNs("example.test")));',
    ].join("\n"));
    expect(probe.stderr).toBe("");
    expect(probe.exitCode).toBe(0);
    expect(probe.stdout).toContain("has-preload true");
    expect(probe.stdout).toContain("bun-options unset");
    expect(probe.stdout).toContain('"example.test"');
    expect(probe.stdout).toContain("203.0.113.10");
    expect(probe.stdout).toContain("a.ns.cloudflare.com");
  });

  test("the probe child refuses when started without the preload", async () => {
    const installed = await install("refusal");
    const probe = await runProbe(installed, [
      'import { cloudflareTransport } from "' + TRANSPORT_IMPORT + '";',
      'await cloudflareTransport().fetch("https://site-1.example.test/");',
    ].join("\n"), { preload: false });
    expect(probe.exitCode).not.toBe(0);
  });

  test("the test spawns pass the preload as argv and never set BUN_OPTIONS", () => {
    expect(readFileSync(NETWORK_FIXTURE, "utf8")).not.toContain("BUN_OPTIONS");
    expect(readFileSync(OFFLINE_INDEX, "utf8")).not.toContain("BUN_OPTIONS");
  });

  test("kill_parent_after kills the spawning deploy process after the command succeeds", async () => {
    const installed = await install("kill", { liveness: {}, kill_parent_after: "versions deploy" });
    const configPath = join(installed.bin_dir, "..", "wrangler.toml");
    await writeFile(configPath, 'name = "net-worker-1"\n');
    await mkdir(join(installed.bin_dir, ".."), { recursive: true });
    await wrangler(installed, ["deploy", "--config", configPath]);

    // The helper is the stub's parent; the stub must kill it, not this test.
    // Upload succeeds (kill targets versions deploy), then deploy succeeds and
    // kills the helper, which must never print its survival marker.
    const helperPath = await writeProbe(join(installed.bin_dir, ".."), [
      'const run = async (args) => {',
      '  const p = Bun.spawn({ cmd: [process.env.WRANGLER_PATH, ...args], env: { ...process.env }, stdout: "pipe", stderr: "pipe" });',
      '  const [stdout, code] = await Promise.all([new Response(p.stdout).text(), p.exited]);',
      "  return { stdout, code };",
      "};",
      'const up = await run(["versions", "upload", "--config", "' + configPath + '", "--tag", "killed-attempt", "--message", "killed-attempt"]);',
      'console.log("upload", up.code, up.stdout.includes("Worker Version ID: "));',
      'const id = up.stdout.match(/Worker Version ID: (\\S+)/)[1];',
      'const dep = await run(["versions", "deploy", id + "@100%", "--name", "net-worker-1", "--yes", "--message", "killed-attempt"]);',
      'console.log("helper-survived-deploy", dep.code);',
    ].join("\n"));
    const proc = Bun.spawn({ cmd: ["bun", helperPath], env: envFor(installed, { WRANGLER_PATH: installed.wrangler_path }), stdout: "pipe", stderr: "pipe" });
    const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
    if (stderr.trim().length > 0) console.error("helper stderr:", stderr);
    expect(stdout).toContain("upload 0");
    expect(stdout).not.toContain("helper-survived-deploy");
    expect(exitCode).not.toBe(0);
    // The kill happened at versions deploy: the call reached the stub, then
    // the helper died. An earlier helper crash records no deploy call.
    const calls = await readOfflineCalls(installed);
    expect(calls.filter((call) => call.detail.startsWith("versions deploy "))).toHaveLength(1);
  });
});
