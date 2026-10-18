// Live proof for media-range under grant G3b: one disposable
// probe-<YYYYMMDD>-mediarange-<n> Worker on tamdoma-primary, deployed through
// five versions (assets-only, review-on probe, review-off probe, upload probe,
// planted 200-for-Range), deleted with an authenticated absence read.
// Run: bun --env-file=<framework>/.env media-range-live.ts [--report <path>]
// Prints results and identifiers only, never secret values.
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { checkMediaRange } from "../../scripts/deploy-core";
import { DeployHalt } from "../../scripts/libraries/halt-codes";

const accountId = process.env.TAMDOMA_CF_ACCOUNT_ID ?? "";
const token = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (accountId === "" || token === "") {
  console.error("TAMDOMA_CF_ACCOUNT_ID or TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN missing");
  process.exit(1);
}

const reportFlag = process.argv.indexOf("--report");
const reportPath = path.resolve(
  reportFlag === -1
    ? path.join(import.meta.dir, "out", "report.json")
    : process.argv[reportFlag + 1] ?? "",
);

const repoRoot = path.resolve(import.meta.dir, "../../../../..");
const kitDir = path.join(repoRoot, ".claude/skills/dev-cf-workers-deploy/kit");
const fixturePath = path.join(
  repoRoot,
  ".claude/hooks/tests/fixtures/mockup-video/delivery/assets/videos/tour/intro-clip-f91f0815.mp4",
);
const wranglerVersion = (
  await readFile(path.join(repoRoot, ".claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt"), "utf8")
).trim();
const nonce = crypto.randomUUID().slice(0, 8);
const mediaLength = (await Bun.file(fixturePath).arrayBuffer()).byteLength;
if (mediaLength !== 624577) throw new Error(`fixture length ${mediaLength} != the brief's 624577 bytes`);
const scratch = await mkdtemp(path.join(os.tmpdir(), "media-range-live-"));
const siteDir = path.join(scratch, "site");
const stageDir = path.join(scratch, "stage");
await mkdir(siteDir, { recursive: true });
await mkdir(stageDir, { recursive: true });

const redact = (text: string): string => text.replaceAll(accountId, "<account>");
const logEntries: Array<Record<string, unknown>> = [];
const log = (entry: Record<string, unknown>): void => {
  logEntries.push(entry);
  console.log(JSON.stringify(entry));
};

const wrangler = (args: string[]): { code: number; out: string } => {
  const result = spawnSync(process.execPath, ["x", `wrangler@${wranglerVersion}`, ...args], {
    cwd: scratch,
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      CLOUDFLARE_ACCOUNT_ID: accountId,
      CLOUDFLARE_API_TOKEN: token,
      WRANGLER_SEND_METRICS: "false",
    },
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  return { code: result.status ?? -1, out: redact(`${result.stdout}\n${result.stderr}`) };
};

// External fetches retry transient socket failures with a warning, then
// surface the last error. HTTP statuses are never retried. The response body
// is fully buffered inside the retry scope so a socket reset during body
// consumption (arrayBuffer/text by any caller, including checkMediaRange's
// internal reads) is retried too.
const withRetry = async <T>(label: string, fn: () => Promise<T>, attempts = 4): Promise<T> => {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      last = error;
      log({ step: "retry-warning", label, attempt: i + 1, error: error instanceof Error ? error.message : String(error) });
      if (i < attempts - 1) await Bun.sleep(2000 * (i + 1));
    }
  }
  throw last;
};
const liveFetch = (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]): Promise<Response> =>
  withRetry(`fetch ${String(input)}`, async () => {
    // Connection: close gives every request a fresh socket: a pooled
    // keep-alive connection can be half-dead across rapid requests to the
    // same hostname (observed as ECONNRESET during body reads) and a retry on
    // the same pooled socket would repeat it.
    const headers = new Headers(init?.headers);
    headers.set("connection", "close");
    const res = await fetch(input, { ...init, headers });
    const body = await res.arrayBuffer();
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  });

const scriptStatus = async (scriptName: string): Promise<{ status: number; codes: number[] }> => {
  const res = await liveFetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${scriptName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text();
  const codes = res.headers.get("content-type")?.includes("json")
    ? ((JSON.parse(text).errors ?? []) as Array<{ code: number }>).map((e) => e.code)
    : [];
  return { status: res.status, codes };
};

const today = new Date().toISOString().slice(0, 10).replaceAll("-", "");
let workerName = "";
for (let n = 1; n <= 9; n++) {
  const candidate = `probe-${today}-mediarange-${n}`;
  const before = await scriptStatus(candidate);
  if (before.status === 404) {
    workerName = candidate;
    log({ step: "pre-absence", name: candidate, ...before });
    break;
  }
  log({ step: "name-taken", name: candidate, ...before });
}
if (workerName === "") throw new Error("no free probe-<YYYYMMDD>-mediarange-<n> name under the grant target pattern");

// Probe entry: delegates to the unchanged kit entry, marks every response with
// x-probe-worker and records each ASSETS fetch's cf-cache-status in order.
const probeEntry = (kitEntry: string): string => `import kitEntry from ${JSON.stringify(kitEntry)};
export default {
  async fetch(request, env) {
    const assetsCache = [];
    const probeEnv = {
      ...env,
      ASSETS: {
        fetch: async (input) => {
          const r = await env.ASSETS.fetch(input);
          assetsCache.push(r.headers.get("cf-cache-status"));
          return r;
        },
      },
    };
    const response = await kitEntry.fetch(request, probeEnv);
    const out = new Response(response.body, response);
    out.headers.set("x-probe-worker", "1");
    out.headers.set("x-probe-assets-cache", JSON.stringify(assetsCache));
    return out;
  },
};
`;

const plantedEntry = `export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
`;

const stageFiles: Record<string, string> = {
  "probe-review-on.mjs": probeEntry("./lens-review-worker.mjs"),
  "probe-review-off.mjs": probeEntry("./media-worker.mjs"),
  "probe-upload.mjs": probeEntry("./upload-worker.mjs"),
  "planted.mjs": plantedEntry,
};
const kitCopies = [
  "lens-review-worker.mjs",
  "media-worker.mjs",
  "media-range.mjs",
  "upload-worker.mjs",
  "upload-settings.json",
];
const kitSha: Record<string, string> = {};
for (const name of kitCopies) {
  const bytes = await readFile(path.join(kitDir, name));
  kitSha[name] = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  await writeFile(path.join(stageDir, name), bytes);
}
const contractBytes = await readFile(path.join(repoRoot, "integrations/lens/review-csp-contract.ts"));
kitSha["review-csp-contract.ts"] = createHash("sha256").update(contractBytes).digest("hex").slice(0, 16);
await writeFile(path.join(stageDir, "review-csp-contract.ts"), contractBytes);
for (const [name, source] of Object.entries(stageFiles)) await writeFile(path.join(stageDir, name), source);
const kitRevision = spawnSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();

// Site: two HTML pages, per-config sentinels (readiness never touches a case
// path) and one untouched MP4 copy per config x case.
const HTML_PAGE = "<!doctype html><html><body><h1>probe</h1></body></html>\n";
await mkdir(path.join(siteDir, "about"), { recursive: true });
await writeFile(path.join(siteDir, "index.html"), HTML_PAGE);
await writeFile(path.join(siteDir, "about/index.html"), HTML_PAGE);

type Case = { name: string; method: "GET" | "HEAD"; range: string | null; status: number; contentRange: string | null; slice: [number, number] | null };
const cases: Case[] = [
  { name: "get-full", method: "GET", range: null, status: 200, contentRange: null, slice: null },
  { name: "range-bounded", method: "GET", range: "bytes=0-1023", status: 206, contentRange: `bytes 0-1023/${mediaLength}`, slice: [0, 1023] },
  { name: "range-open", method: "GET", range: "bytes=1000-", status: 206, contentRange: `bytes 1000-${mediaLength - 1}/${mediaLength}`, slice: [1000, mediaLength - 1] },
  { name: "range-suffix", method: "GET", range: "bytes=-500", status: 206, contentRange: `bytes ${mediaLength - 500}-${mediaLength - 1}/${mediaLength}`, slice: [mediaLength - 500, mediaLength - 1] },
  { name: "range-unsat", method: "GET", range: "bytes=99999999-", status: 416, contentRange: `bytes */${mediaLength}`, slice: null },
  { name: "head-range", method: "HEAD", range: "bytes=0-1023", status: 206, contentRange: `bytes 0-1023/${mediaLength}`, slice: [0, 1023] },
  { name: "head-full", method: "HEAD", range: null, status: 200, contentRange: null, slice: null },
];
const workerConfigs = ["review-on", "review-off", "upload"] as const;
const caseConfigs = ["assets-only", ...workerConfigs] as const;
for (const config of caseConfigs) {
  for (const c of cases) {
    const dir = path.join(siteDir, "media", config, c.name);
    await mkdir(dir, { recursive: true });
    await copyFile(fixturePath, path.join(dir, "intro-clip.mp4"));
  }
}

// Checker repo: checkMediaRange reads media under public/ at a commit.
const checkerRepo = path.join(scratch, "checker-repo");
await mkdir(path.join(checkerRepo, "public"), { recursive: true });
const copyTree = async (from: string, to: string): Promise<void> => {
  const { readdir } = await import("node:fs/promises");
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await mkdir(dst, { recursive: true });
      await copyTree(src, dst);
    } else await copyFile(src, dst);
  }
};
await copyTree(siteDir, path.join(checkerRepo, "public"));
const gitIn = (args: string[]): void => {
  const result = spawnSync("git", args, { cwd: checkerRepo, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args[0]} failed in checker repo: ${redact(result.stderr)}`);
};
gitIn(["init", "--quiet"]);
gitIn(["add", "public"]);
gitIn(["-c", "user.email=probe@media-range-live", "-c", "user.name=media-range-live", "commit", "--quiet", "-m", "probe site"]);
const checkerSha = spawnSync("git", ["rev-parse", "HEAD"], { cwd: checkerRepo, encoding: "utf8" }).stdout.trim();

const uploadSettings = JSON.parse(await readFile(path.join(kitDir, "upload-settings.json"), "utf8")) as {
  uploadPath: string;
  downloadPrefix: string;
};
const { MEDIA_ROUTE_PATTERNS } = (await import(path.join(stageDir, "media-range.mjs"))) as {
  MEDIA_ROUTE_PATTERNS: string[];
};

type DeployConfig = { name: string; compatibility_date: string; assets: { directory: string; binding?: string; run_worker_first?: string[] | boolean }; main?: string; workers_dev: boolean };
const deployConfigs: Record<string, DeployConfig> = {
  "assets-only": {
    name: workerName, compatibility_date: "2026-10-01", workers_dev: true,
    assets: { directory: siteDir },
  },
  "review-on": {
    name: workerName, compatibility_date: "2026-10-01", workers_dev: true,
    main: path.join(stageDir, "probe-review-on.mjs"),
    assets: { directory: siteDir, binding: "ASSETS", run_worker_first: true },
  },
  "review-off": {
    name: workerName, compatibility_date: "2026-10-01", workers_dev: true,
    main: path.join(stageDir, "probe-review-off.mjs"),
    assets: { directory: siteDir, binding: "ASSETS", run_worker_first: MEDIA_ROUTE_PATTERNS },
  },
  upload: {
    name: workerName, compatibility_date: "2026-10-01", workers_dev: true,
    main: path.join(stageDir, "probe-upload.mjs"),
    assets: {
      directory: siteDir,
      binding: "ASSETS",
      run_worker_first: [uploadSettings.uploadPath, `${uploadSettings.downloadPrefix}*`, ...MEDIA_ROUTE_PATTERNS],
    },
  },
  planted: {
    name: workerName, compatibility_date: "2026-10-01", workers_dev: true,
    main: path.join(stageDir, "planted.mjs"),
    assets: { directory: siteDir, binding: "ASSETS", run_worker_first: MEDIA_ROUTE_PATTERNS },
  },
};

const deploy = async (config: string): Promise<string> => {
  await writeFile(path.join(siteDir, "sentinel.txt"), `ok:${config}:${nonce}\n`);
  const configPath = path.join(scratch, `wrangler-${config}.json`);
  await writeFile(configPath, JSON.stringify(deployConfigs[config], null, 2));
  const dep = wrangler(["deploy", "--config", configPath]);
  const version = dep.out.match(/Current Version ID: (\S+)/)?.[1] ?? null;
  const url = dep.out.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/)?.[0];
  log({ step: `deploy-${config}`, code: dep.code, version });
  if (dep.code !== 0 || url === undefined) throw new Error(`deploy ${config} failed: ${dep.out.slice(-1500)}`);
  versions[config] = version;
  return url;
};

const waitLive = async (url: string, config: string): Promise<void> => {
  const want = `ok:${config}:${nonce}`;
  for (let i = 0; i < 24; i++) {
    const res = await liveFetch(`${url}/sentinel.txt`, { redirect: "manual" });
    if (res.status === 200 && (await res.text()).trim() === want) {
      // One colo serving the new sentinel does not prove every colo switched
      // versions: observed marker-less 200s on later requests raced rollout.
      // Wait for propagation before touching case paths.
      log({ step: "ready", config, tries: i + 1 });
      await Bun.sleep(20000);
      log({ step: "settled", config });
      return;
    }
    await Bun.sleep(5000);
  }
  throw new Error(`sentinel for ${config} never reached the expected deployment`);
};

type Row = {
  repeat: "cold" | "warm";
  status: number;
  content_range: string | null;
  accept_ranges: string | null;
  bytes: number;
  bytes_equal: boolean | null;
  marker: boolean;
  client_cache: string | null;
  assets_cache: Array<string | null>;
  expect_status: number;
  expect_content_range: string | null;
  status_ok: boolean;
  content_range_ok: boolean;
  bytes_ok: boolean;
};

const fixtureBytes = new Uint8Array(await Bun.file(fixturePath).arrayBuffer());

const requestCase = async (url: string, c: Case, config: string, repeat: "cold" | "warm"): Promise<Row> => {
  const p = `/media/${config}/${c.name}/intro-clip.mp4`;
  const res = await liveFetch(`${url}${p}`, {
    method: c.method,
    redirect: "manual",
    headers: c.range === null ? {} : { Range: c.range },
  });
  const got = new Uint8Array(await res.arrayBuffer());
  const assetsCacheHeader = res.headers.get("x-probe-assets-cache");
  const assetsCache = assetsCacheHeader === null ? [] : (JSON.parse(assetsCacheHeader) as Array<string | null>);
  const sliceOf = c.slice === null ? null : fixtureBytes.subarray(c.slice[0], c.slice[1] + 1);
  // An unsatisfiable range answers 416 with an empty body; a no-slice GET
  // expects the full fixture, a sliced GET the exact window, any HEAD no body.
  const bytesEqual =
    c.method === "HEAD" || (c.slice === null && c.status === 416)
      ? got.length === 0
      : sliceOf === null
        ? got.length === fixtureBytes.length && got.every((b, i) => b === fixtureBytes[i])
        : got.length === sliceOf.length && got.every((b, i) => b === sliceOf[i]);
  return {
    repeat,
    status: res.status,
    content_range: res.headers.get("content-range"),
    accept_ranges: res.headers.get("accept-ranges"),
    bytes: got.length,
    bytes_equal: bytesEqual,
    marker: res.headers.get("x-probe-worker") !== null,
    client_cache: res.headers.get("cf-cache-status"),
    assets_cache: assetsCache,
    expect_status: c.status,
    expect_content_range: c.contentRange,
    status_ok: res.status === c.status,
    content_range_ok: res.headers.get("content-range") === c.contentRange,
    bytes_ok: bytesEqual,
  };
};

const runChecker = async (baseUrl: string): Promise<{ outcome: string; detail: string }> => {
  try {
    // checkMediaRange's parameter is Bun's fetch type (carries preconnect);
    // the retry wrapper only narrows the call signature, so cast it back.
    const evidence = await checkMediaRange(
      checkerRepo,
      checkerSha,
      baseUrl,
      "validation/media-range",
      liveFetch as typeof fetch,
    );
    return { outcome: evidence.status, detail: `status ${evidence.status}` };
  } catch (error) {
    if (error instanceof DeployHalt) return { outcome: error.code, detail: `${error.code}: ${error.message}` };
    throw error;
  }
};

const versions: Record<string, string | null> = {};
const configReports: Record<string, { url: string; cases: Record<string, Row[]>; markers: Record<string, boolean>; checker?: { outcome: string; detail: string } }> = {};
const fatal: string[] = [];
let absence: { status: number; codes: number[] } = { status: 0, codes: [] };
let deleteCode = -1;
let deployAttempted = false;

const evaluate = (): { c1: { verdict: string; detail: string }; c2: { verdict: string; detail: string }; c3: { verdict: string; detail: string }; c4: { verdict: string; detail: string }; c5: { verdict: string; detail: string }; c6: { verdict: string; detail: string } } => {
  const rows = (config: string): Row[] => Object.values(configReports[config]?.cases ?? {}).flat();
  const bad = (config: string): string[] =>
    Object.entries(configReports[config]?.cases ?? {}).flatMap(([name, rs]) =>
      rs.flatMap((r, i) => (r.status_ok && r.content_range_ok && r.bytes_ok ? [] : [`${name}[${i}]:${r.status}`])),
    );

  const baselineRows = rows("assets-only");
  const baselineDeviations = baselineRows.filter((r) => !(r.status === 200 && r.content_range === null));
  const c1 = {
    verdict:
      baselineRows.length === 0
        ? "fail"
        : baselineDeviations.length === 0
          ? "pass"
          : "deviated",
    detail:
      baselineRows.length === 0
        ? "assets-only config never ran"
        : baselineDeviations.length === 0
          ? "all baseline cases answered 200 with no Content-Range"
          : `baseline deviations recorded: ${baselineDeviations.map((r) => `${r.status}/${r.content_range}`).join(", ")}`,
  };

  const workerBad = workerConfigs.flatMap((config) => bad(config).map((s) => `${config}:${s}`));
  const missingAcceptRanges = workerConfigs.flatMap((config) =>
    rows(config)
      .filter((r) => r.status === 200 && r.accept_ranges !== "bytes")
      .map(() => `${config}:200-without-accept-ranges`),
  );
  const missingConfigs = workerConfigs.filter((c) => rows(c).length === 0);
  const c2 = {
    verdict: workerBad.length === 0 && missingAcceptRanges.length === 0 && missingConfigs.length === 0 ? "pass" : "fail",
    detail:
      workerBad.length === 0 && missingAcceptRanges.length === 0 && missingConfigs.length === 0
        ? "every worker config served the expected range windows, bytes and statuses"
        : [...missingConfigs.map((c) => `${c}:no-rows`), ...workerBad, ...missingAcceptRanges].slice(0, 10).join("; "),
  };

  const markerFail: string[] = [];
  for (const config of workerConfigs) {
    for (const r of rows(config)) if (!r.marker) markerFail.push(`${config}:media-marker-missing`);
  }
  for (const [config, want] of [["review-on", true], ["review-off", false], ["upload", false]] as const) {
    for (const [page, got] of Object.entries(configReports[config]?.markers ?? {})) {
      if (got !== want) markerFail.push(`${config}:${page}-marker=${got}`);
    }
  }
  const c3 = {
    verdict: markerFail.length === 0 ? "pass" : "fail",
    detail: markerFail.length === 0 ? "marker routing matched expectations on media and HTML" : markerFail.slice(0, 10).join("; "),
  };

  const coldRows = workerConfigs.flatMap((config) => rows(config).filter((r) => r.repeat === "cold"));
  const missRows = coldRows.filter((r) => r.assets_cache[0] === "MISS");
  const c4 = {
    verdict: missRows.length > 0 ? "pass" : "fail",
    detail:
      missRows.length > 0
        ? `cold coverage proven for ${missRows.length}/${coldRows.length} first requests (first ASSETS fetch MISS); cf-cache-status is probabilistic`
        : "cold coverage unproven: no first ASSETS fetch recorded MISS",
  };

  const checkerOk =
    configReports["review-off"]?.checker?.outcome === "checked"
    && configReports["assets-only"]?.checker?.outcome === "MEDIA_RANGE_FAILED"
    && configReports["planted"]?.checker?.outcome === "MEDIA_RANGE_FAILED";
  const c5 = {
    verdict: checkerOk ? "pass" : "fail",
    detail: `review-off=${configReports["review-off"]?.checker?.outcome ?? "not-run"} assets-only=${configReports["assets-only"]?.checker?.outcome ?? "not-run"} planted=${configReports["planted"]?.checker?.outcome ?? "not-run"}`,
  };

  const c6 = {
    verdict: !deployAttempted || (absence.status === 404 && absence.codes.includes(10007)) ? "pass" : "fail",
    detail: `delete exit ${deleteCode}; absence read status ${absence.status} codes ${absence.codes.join(",")}`,
  };
  return { c1, c2, c3, c4, c5, c6 };
};

const writeReport = async (): Promise<void> => {
  const criteria = evaluate();
  const report = {
    script_name: workerName,
    kit_revision: kitRevision,
    kit_sha256: kitSha,
    media_length: mediaLength,
    grant: "G3b (tamdoma-primary, probe-<YYYYMMDD>-mediarange-<n>, 5 deploys, delete+absence)",
    versions,
    configs: configReports,
    fatal,
    log: logEntries,
    checker: {
      assets_only: configReports["assets-only"]?.checker?.outcome ?? "not-run",
      review_off: configReports["review-off"]?.checker?.outcome ?? "not-run",
      planted: configReports["planted"]?.checker?.outcome ?? "not-run",
    },
    absence,
    criteria,
  };
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  log({ step: "report", path: reportPath });
};

try {
  for (const config of ["assets-only", "review-on", "review-off", "upload", "planted"] as const) {
    deployAttempted = true;
    const url = await deploy(config);
    await waitLive(url, config);
    const report: { url: string; cases: Record<string, Row[]>; markers: Record<string, boolean>; checker?: { outcome: string; detail: string } } = { url, cases: {}, markers: {} };
    configReports[config] = report;
    if (config !== "planted") {
      for (const c of cases) {
        const cold = await requestCase(url, c, config, "cold");
        const warm = await requestCase(url, c, config, "warm");
        report.cases[c.name] = [cold, warm];
      }
      for (const page of ["/", "/about/"]) {
        const res = await liveFetch(`${url}${page}`, { redirect: "manual" });
        await res.arrayBuffer();
        report.markers[page] = res.headers.get("x-probe-worker") !== null;
      }
    }
    if (config === "assets-only" || config === "review-off" || config === "planted") {
      report.checker = await runChecker(url);
      log({ step: `checker-${config}`, ...report.checker });
    }
  }
} catch (error) {
  fatal.push(error instanceof Error ? error.message : String(error));
  log({ step: "fatal", error: redact(error instanceof Error ? error.message : String(error)) });
} finally {
  if (deployAttempted) {
    const del = wrangler(["delete", "--name", workerName, "--force"]);
    deleteCode = del.code;
    log({ step: "delete", code: del.code });
    absence = await scriptStatus(workerName);
    log({ step: "absence", ...absence });
  }
  await writeReport();
  await rm(scratch, { recursive: true, force: true });
}

const criteria = evaluate();
const failed = Object.values(criteria).filter((c) => c.verdict === "fail");
for (const [name, c] of Object.entries(criteria)) log({ step: `criterion-${name}`, ...c });
if (fatal.length > 0 || failed.length > 0) {
  console.error(`media-range-live: FAIL (${[...fatal, ...failed.map((c) => c.detail)].join("; ").slice(0, 500)})`);
  process.exit(1);
}
log({ step: "done", verdict: "pass" });
