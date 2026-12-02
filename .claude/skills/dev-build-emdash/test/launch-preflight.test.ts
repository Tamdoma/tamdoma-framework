import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { CodedError, assertEmdashPin, runLaunch, runLaunchPreflight } from "../scripts/launch-core";
import { runEmdashPreflight } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { ResolvedEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { copyFixture } from "./helpers/index";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const originalLog = console.log;

const SENDER_ENV = "TEST_EMDASH_SENDER_DOMAIN";
const ADMIN_ENV = "TEST_EMDASH_ADMIN_EMAIL";
const FOOTER_ENV = "TEST_EMDASH_FOOTER_LABEL";
const SENDER_VALUE = "mail.u2-preflight.invalid";
const ADMIN_VALUE = "admin@u2-preflight.invalid";
const FOOTER_VALUE = "U2 Preflight Footer";

const scratchRoots: string[] = [];

// captureHalt pattern copied from dev-cf-workers-deploy/test/emdash-profile.test.ts:103.
const captureCoded = async (run: () => Promise<unknown> | unknown): Promise<CodedError> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof CodedError) return error;
    throw error;
  }
  throw new Error("expected CodedError, call succeeded");
};

const captureHalt = async (run: () => Promise<unknown> | unknown): Promise<DeployHalt> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof DeployHalt) return error;
    throw error;
  }
  throw new Error("expected DeployHalt, call succeeded");
};

afterEach(async () => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  console.log = originalLog;
  while (scratchRoots.length > 0) {
    const root = scratchRoots.pop() as string;
    detachRm(root);
  }
});

interface CompleteFixture {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
  compositionMapsDir: string;
}

const setupCompleteFixture = async (): Promise<CompleteFixture> => {
  const projectRoot = await copyFixture("fixture", os.tmpdir());
  scratchRoots.push(path.dirname(projectRoot));
  const registryPath = path.join(projectRoot, "inputs", "deploy-registry.json");
  const deployConfigPath = path.join(projectRoot, "inputs", "deploy.yaml");
  const evidenceDir = path.join(projectRoot, "evidence");
  await mkdir(evidenceDir, { recursive: true });

  // Complete fixture: clear runtime/review, keep empty custom_domains as in
  // the committed pre-go-live fixture, and give the registry all three keys.
  const deployRaw = loadYaml(await readFile(deployConfigPath, "utf8")) as Record<string, unknown>;
  const worker = deployRaw["worker"] as Record<string, unknown>;
  delete worker["runtime"];
  delete deployRaw["review"];
  await writeFile(deployConfigPath, dumpYaml(deployRaw, { lineWidth: 120, noRefs: true }));

  const registry = JSON.parse(await readFile(registryPath, "utf8")) as {
    accounts: Array<{ emdash?: Record<string, string> }>;
  };
  const emdash = registry.accounts[0]?.emdash ?? {};
  emdash["email_sender_domain_env"] = SENDER_ENV;
  emdash["admin_email_env"] = ADMIN_ENV;
  emdash["footer_label_env"] = FOOTER_ENV;
  if (registry.accounts[0] !== undefined) registry.accounts[0].emdash = emdash;
  await writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n");

  process.env[SENDER_ENV] = SENDER_VALUE;
  process.env[ADMIN_ENV] = ADMIN_VALUE;
  process.env[FOOTER_ENV] = FOOTER_VALUE;
  const compositionMapsDir = path.join(projectRoot, "inputs", "composition-maps");
  return { projectRoot, registryPath, deployConfigPath, evidenceDir, compositionMapsDir };
};

/** Breaks mirroring negative/write-profile/CONVERT_UNFIT: computed siteTitle,
 * no site-chrome.json, a tsconfig @data alias into src/data, one forms entry. */
const applyUnfitBreaks = async (projectRoot: string): Promise<void> => {
  const layoutPath = path.join(projectRoot, "src", "layouts", "BaseLayout.astro");
  const layout = await readFile(layoutPath, "utf8");
  await writeFile(layoutPath, layout.replace("const siteTitle = 'Fixture Site';", "const siteTitle = String('Fixture' + ' Site');"));
  await rm(path.join(projectRoot, "src", "data", "shared", "site-chrome.json"));
  await writeFile(
    path.join(projectRoot, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { paths: { "@data/*": ["./src/data/*"] } } }, null, 2) + "\n",
  );
  await writeFile(
    path.join(projectRoot, "src", "components", "Badge.astro"),
    '---\nimport data from "@data/pages/home.json";\n---\n<p>{data.meta.title}</p>\n',
  );
  const formsDir = path.join(projectRoot, "deliverables", "development", "forms");
  await mkdir(formsDir, { recursive: true });
  await writeFile(path.join(formsDir, "forms.yaml"), "forms:\n  - name: contact\n");
};

test("AC1 env: missing registry key and empty env value halt naming the variable", async () => {
  const fix = await setupCompleteFixture();

  // Missing registry key halts naming the key, never a value.
  const registry = JSON.parse(await readFile(fix.registryPath, "utf8")) as {
    accounts: Array<{ emdash?: Record<string, string> }>;
  };
  if (registry.accounts[0]?.emdash !== undefined) delete registry.accounts[0].emdash["admin_email_env"];
  await writeFile(fix.registryPath, JSON.stringify(registry, null, 2) + "\n");
  const missing = await captureCoded(() => runLaunchPreflight(fix));
  expect(missing.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(missing.message).toContain("admin_email_env");
  expect(missing.message).not.toContain(SENDER_VALUE);
  expect(missing.message).not.toContain(ADMIN_VALUE);
  expect(missing.message).not.toContain(FOOTER_VALUE);

  // Empty env value halts naming the variable, never the value.
  const restored = JSON.parse(await readFile(fix.registryPath, "utf8")) as {
    accounts: Array<{ emdash?: Record<string, string> }>;
  };
  if (restored.accounts[0]?.emdash !== undefined) restored.accounts[0].emdash["admin_email_env"] = ADMIN_ENV;
  await writeFile(fix.registryPath, JSON.stringify(restored, null, 2) + "\n");
  process.env[ADMIN_ENV] = "";
  const empty = await captureCoded(() => runLaunchPreflight(fix));
  expect(empty.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(empty.message).toContain(ADMIN_ENV);
  expect(empty.message).not.toContain(ADMIN_VALUE);
  expect(empty.message).not.toContain(SENDER_VALUE);
  expect(empty.message).not.toContain(FOOTER_VALUE);
});

test("AC1 brand: missing logo or favicon halts naming the missing file", async () => {
  const fix = await setupCompleteFixture();
  const brandDir = path.join(fix.projectRoot, "public", "images", "brand");

  // The preflight's own logo.* / favicon.* filename check is deleted: its
  // brandDir assertion was the only writer of that message, so the outdated
  // assertions change with the decision as their reason. Convert-fit is the
  // one logo and favicon rule: a missing logo.src file halts with its
  // BRAND_FILE_MISSING finding and no second launch finding.
  await rm(path.join(brandDir, "logo.svg"), { force: true });
  const noLogo = await captureCoded(() => runLaunchPreflight(fix));
  expect(noLogo.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(noLogo.message).toContain("BRAND_FILE_MISSING");
  expect((noLogo.message.match(/BRAND_FILE_MISSING/g) ?? []).length).toBe(1);
  expect(noLogo.message).toContain("public/images/brand/logo.svg is missing");
  expect(noLogo.message).not.toContain(brandDir);

  // A logo.src naming an existing file under /images/brand not called logo.*
  // raises no logo finding.
  await writeFile(path.join(brandDir, "brandmark.svg"), "<svg></svg>\n");
  const chromePath = path.join(fix.projectRoot, "src", "data", "shared", "site-chrome.json");
  const chrome = JSON.parse(await readFile(chromePath, "utf8")) as { logo?: { src?: string } };
  if (chrome.logo !== undefined) chrome.logo.src = "/images/brand/brandmark.svg";
  await writeFile(chromePath, JSON.stringify(chrome, null, 2) + "\n");
  const renamed = await runLaunchPreflight(fix);
  expect(renamed.callbackUrl).toContain("https://");

  // A missing favicon gets convert-fit's finding once, not the deleted
  // filename halt.
  await rm(path.join(brandDir, "favicon.svg"), { force: true });
  const noFavicon = await captureCoded(() => runLaunchPreflight(fix));
  expect(noFavicon.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(noFavicon.message).toContain("BRAND_FILE_MISSING");
  expect((noFavicon.message.match(/BRAND_FILE_MISSING/g) ?? []).length).toBe(1);
  expect(noFavicon.message).toContain("favicon.svg");
  expect(noFavicon.message).not.toContain(brandDir);
});

test("AC1 import guard: verified launch.json halts pointing to L10, rerun passes with runtime emdash", async () => {
  const fix = await setupCompleteFixture();
  await writeFile(
    path.join(fix.evidenceDir, "launch.json"),
    JSON.stringify({ version: 1, import: { verification: "verified" } }, null, 2) + "\n",
  );
  const halted = await captureCoded(() => runLaunchPreflight(fix));
  expect(halted.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(halted.message).toContain("L10");
  expect(halted.message.toLowerCase()).toContain("join");

  // Rerun passes once prep has written worker.runtime: emdash.
  const deployRaw = loadYaml(await readFile(fix.deployConfigPath, "utf8")) as Record<string, unknown>;
  const worker = deployRaw["worker"] as Record<string, unknown>;
  worker["runtime"] = "emdash";
  await writeFile(fix.deployConfigPath, dumpYaml(deployRaw, { lineWidth: 120, noRefs: true }));
  const logs: string[] = [];
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  const result = await runLaunchPreflight(fix);
  expect(result.callbackUrl).toContain("https://");
  expect(logs.join("\n")).toContain("https://");
});

test("AC2 static pass: no emdash packages, no Cloudflare API, no OAuth reads", async () => {
  const fix = await setupCompleteFixture();
  const pkg = JSON.parse(await readFile(path.join(fix.projectRoot, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  expect(pkg.dependencies?.["emdash"]).toBeUndefined();
  expect(pkg.dependencies?.["@emdash-cms/cloudflare"]).toBeUndefined();

  process.env["EMDASH_OAUTH_GITHUB_CLIENT_ID"] = "SENTINEL-GARBAGE-ID-u2";
  process.env["EMDASH_OAUTH_GITHUB_CLIENT_SECRET"] = "SENTINEL-GARBAGE-SECRET-u2";
  const fetchCalls: string[] = [];
  const spy = (async (input: Parameters<typeof fetch>[0]): Promise<Response> => {
    fetchCalls.push(typeof input === "string" ? input : String(input));
    throw new Error("fetch must not be called in preflight");
  }) as typeof fetch;
  (spy as unknown as { preconnect: unknown }).preconnect = (originalFetch as unknown as { preconnect: unknown }).preconnect;
  globalThis.fetch = spy;

  const logs: string[] = [];
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  const result = await runLaunchPreflight(fix);
  expect(result.callbackUrl).toBe(
    "https://fixture-static-site.fixture-subdomain.workers.dev/_emdash/api/auth/oauth/github/callback",
  );
  expect(fetchCalls.length).toBe(0);
  const out = logs.join("\n");
  expect(out).not.toContain("SENTINEL-GARBAGE-ID-u2");
  expect(out).not.toContain("SENTINEL-GARBAGE-SECRET-u2");
});

test("AC3 complete: deploy.yaml byte-identical, preflight.json reports config, prints callback and verified-email note", async () => {
  const fix = await setupCompleteFixture();
  // Review block present -> preflight.json reports its existing mode.
  const deployRaw = loadYaml(await readFile(fix.deployConfigPath, "utf8")) as Record<string, unknown>;
  deployRaw["review"] = { mode: "on", wrapper_path: "src/review-wrapper.ts" };
  await writeFile(fix.deployConfigPath, dumpYaml(deployRaw, { lineWidth: 120, noRefs: true }));
  const configBefore = await readFile(fix.deployConfigPath, "utf8");

  const logs: string[] = [];
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  const result = await runLaunchPreflight(fix);

  const expectedCallback =
    "https://fixture-static-site.fixture-subdomain.workers.dev/_emdash/api/auth/oauth/github/callback";
  expect(result.callbackUrl).toBe(expectedCallback);
  expect(result.evidencePath).toBe(path.join(fix.evidenceDir, "preflight.json"));
  expect(result.deployConfigPath).toBe(fix.deployConfigPath);

  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);

  expect(existsSync(result.evidencePath)).toBe(true);
  const evidenceRaw = await readFile(result.evidencePath, "utf8");
  const evidence = JSON.parse(evidenceRaw) as { runtime?: string; reviewMode?: string };
  expect(evidence.runtime).toBe("static");
  expect(evidence.reviewMode).toBe("on");
  expect(evidenceRaw).toContain(expectedCallback);
  expect(evidenceRaw).not.toContain(SENDER_VALUE);
  expect(evidenceRaw).not.toContain(ADMIN_VALUE);
  expect(evidenceRaw).not.toContain(FOOTER_VALUE);

  const out = logs.join("\n");
  expect(out).toContain(expectedCallback);
  expect(out.toLowerCase()).toContain("verified email");
  expect(out).toContain(ADMIN_ENV);
  expect(out).not.toContain(ADMIN_VALUE);
  expect(out).not.toContain(SENDER_VALUE);
  expect(out).not.toContain(FOOTER_VALUE);
});

test("AC3 review absent stays absent and reviewMode is omitted", async () => {
  const fix = await setupCompleteFixture();
  const configBefore = await readFile(fix.deployConfigPath, "utf8");
  const logs: string[] = [];
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  const result = await runLaunchPreflight(fix);
  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);
  const evidence = JSON.parse(await readFile(result.evidencePath, "utf8")) as {
    runtime?: string;
    reviewMode?: string;
  };
  expect(evidence.runtime).toBe("static");
  expect(evidence.reviewMode).toBeUndefined();
});

test("conversion failing after a passing preflight leaves deploy.yaml byte-identical", async () => {
  const fix = await setupCompleteFixture();
  const configBefore = await readFile(fix.deployConfigPath, "utf8");
  const logs: string[] = [];
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  await runLaunchPreflight(fix);
  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);

  await applyUnfitBreaks(fix.projectRoot);
  const proc = Bun.spawnSync([
    process.execPath,
    path.join(import.meta.dir, "..", "scripts", "write-profile.ts"),
    "--project", fix.projectRoot,
    "--deploy-config", fix.deployConfigPath,
    "--analytics-config", path.join(fix.projectRoot, "inputs", "analytics-config.yaml"),
    "--registry", fix.registryPath,
    "--composition-maps", fix.compositionMapsDir,
  ], { stdout: "pipe", stderr: "pipe", env: { ...process.env } });
  expect(proc.exitCode).toBe(1);
  expect(proc.stdout.toString() + "\n" + proc.stderr.toString()).toContain("CONVERT_UNFIT");
  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);
});

test("fit check: findings refuse once, deploy config and evidence byte-unchanged", async () => {
  const fix = await setupCompleteFixture();
  await applyUnfitBreaks(fix.projectRoot);
  const configBefore = await readFile(fix.deployConfigPath, "utf8");
  const evidenceBefore = (await readdir(fix.evidenceDir)).sort();
  const error = await captureCoded(() => runLaunchPreflight(fix));
  expect(error.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(error.message).toContain("SITETITLE_MISSING");
  expect(error.message).toContain("SHARED_DATA_MISSING");
  expect(error.message).toContain("DATA_IMPORT_REMAINS");
  expect(error.message).toContain("Badge.astro");
  expect(error.message).toContain("FORMS_DECLARED");
  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);
  expect((await readdir(fix.evidenceDir)).sort()).toEqual(evidenceBefore);
});

test("d1-location: an intake worker.emdash.location outside the six hints is refused at the launch boundary", async () => {
  const fix = await setupCompleteFixture();
  // The copied fixture's [slug].astro imports comp-hero-location, which the composition
  // map's declared comp-hero replacement drops: the launch fit gate refuses it (red at
  // base). Dropping it keeps this refusal at the location boundary.
  const slugPath = path.join(fix.projectRoot, "src", "pages", "locations", "[slug].astro");
  const slugSource = await readFile(slugPath, "utf8");
  await writeFile(slugPath, slugSource.replace(/import CompHeroLocation[^\n]*\n/, "").replace(/<CompHeroLocation[^/]*\/>\n/, ""));
  const deployRaw = loadYaml(await readFile(fix.deployConfigPath, "utf8")) as Record<string, unknown>;
  (deployRaw["worker"] as Record<string, unknown>)["emdash"] = { location: "moon" };
  await writeFile(fix.deployConfigPath, dumpYaml(deployRaw, { lineWidth: 120, noRefs: true }));
  const configBefore = await readFile(fix.deployConfigPath, "utf8");

  const error = await captureCoded(() => runLaunchPreflight(fix));

  expect(error.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  expect(error.message).toContain("worker.emdash.location");
  expect(await readFile(fix.deployConfigPath, "utf8")).toBe(configBefore);
});

test("AC4 pin: exact equal passes, range or unequal halts EMDASH_PIN_INVALID", async () => {
  const writePkg = async (deps: Record<string, string>): Promise<string> => {
    const root = await mkdtemp(path.join(os.tmpdir(), "pin-"));
    scratchRoots.push(root);
    const projectRoot = path.join(root, "proj");
    await mkdir(projectRoot, { recursive: true });
    await writeFile(projectRoot + "/package.json", JSON.stringify({ dependencies: deps }, null, 2) + "\n");
    return projectRoot;
  };

  const exact = await writePkg({ emdash: "1.2.3", "@emdash-cms/cloudflare": "1.2.3" });
  expect(assertEmdashPin(exact)).toEqual({ emdash: "1.2.3", cloudflare: "1.2.3" });

  const older = await writePkg({ emdash: "0.9.0", "@emdash-cms/cloudflare": "0.9.0" });
  expect(assertEmdashPin(older)).toEqual({ emdash: "0.9.0", cloudflare: "0.9.0" });

  const ranged = await writePkg({ emdash: "^1.2.3", "@emdash-cms/cloudflare": "^1.2.3" });
  const rangeHalt = await captureCoded(() => assertEmdashPin(ranged));
  expect(rangeHalt.code).toBe("EMDASH_PIN_INVALID");

  const unequal = await writePkg({ emdash: "1.2.3", "@emdash-cms/cloudflare": "1.2.4" });
  const unequalHalt = await captureCoded(() => assertEmdashPin(unequal));
  expect(unequalHalt.code).toBe("EMDASH_PIN_INVALID");
});

const SENDER_DOMAIN = "mail.u2-preflight.invalid";
const SECRET_ENV = "TEST_U2_PREENV_SECRET";

const stubPreflightClient = (overrides: Partial<CfRestClient> = {}): CfRestClient =>
  ({
    accountSubscriptions: async () => [
      { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
      { rate_plan: { id: "images_v2_basic" }, product: { name: "prod_stream" }, state: "Paid" },
    ],
    listWorkerScripts: async () => [],
    listD1Databases: async () => [],
    listR2Buckets: async () => [],
    listKvNamespaces: async () => [],
    listAccessApps: async () => [],
    listAccessServiceTokens: async () => [],
    zoneByName: async () => "zone-1",
    listEmailSendingSubdomains: async () => [{ name: SENDER_DOMAIN, enabled: true }],
    ...overrides,
  }) as unknown as CfRestClient;

const stubAccount = (overrides: Partial<ResolvedEmdashAccount> = {}): ResolvedEmdashAccount => ({
  senderDomain: SENDER_DOMAIN,
  workerSecretEnvs: [SECRET_ENV],
  ...overrides,
});

test("AC5 L4: empty secret env halts EMDASH_SECRET_ENV_MISSING", async () => {
  process.env[SECRET_ENV] = "";
  const halt = await captureHalt(() => runEmdashPreflight(stubPreflightClient(), stubAccount(), "/unused"));
  expect(halt.code).toBe("EMDASH_SECRET_ENV_MISSING");
  expect(halt.message).toContain(SECRET_ENV);
  expect(halt.message).not.toContain(SENDER_DOMAIN);
});

test("AC5 L4: sender not listed as enabled halts EMDASH_SENDER_DOMAIN_INVALID", async () => {
  process.env[SECRET_ENV] = "u2-secret-value";
  const client = stubPreflightClient({ listEmailSendingSubdomains: async () => [] });
  const halt = await captureHalt(() => runEmdashPreflight(client, stubAccount(), "/unused"));
  expect(halt.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
  expect(halt.message).not.toContain(SENDER_DOMAIN);
  expect(halt.message).not.toContain("u2-secret-value");
});
test("AC6 U4: failed runEmdashPreflight calls neither openGate nor runPrep", async () => {
  const projectRoot = await copyFixture("fixture", os.tmpdir());
  scratchRoots.push(path.dirname(projectRoot));
  const registryPath = path.join(projectRoot, "inputs", "deploy-registry.json");
  const deployConfigPath = path.join(projectRoot, "inputs", "deploy.yaml");
  const evidenceDir = path.join(projectRoot, "evidence-short");
  const handoffDir = path.join(projectRoot, "handoffs-short");
  const registryJson = JSON.parse(await readFile(registryPath, "utf8")) as { accounts: Array<Record<string, unknown>> };
  const account = registryJson.accounts[0] as Record<string, unknown>;
  account["cf_account_id_env"] = "TEST_SHORT_CF_ID";
  account["cf_api_token_env"] = "TEST_SHORT_CF_TOKEN";
  const emdashBlock = account["emdash"] as Record<string, unknown>;
  emdashBlock["email_sender_domain_env"] = "TEST_SHORT_SENDER";
  await writeFile(registryPath, JSON.stringify(registryJson));
  process.env["TEST_SHORT_CF_ID"] = "short-id";
  process.env["TEST_SHORT_CF_TOKEN"] = "short-token";
  process.env["TEST_SHORT_SENDER"] = "mail.short.invalid";
  let openCalls = 0;
  let prepCalls = 0;
  const deps = {
    runEmdashPreflight: async () => { throw new CodedError("PREFLIGHT_FAIL", "short fail"); },
    openGate: async () => { openCalls += 1; throw new Error("unexpected open"); },
    proveGate: async () => { throw new Error("unexpected prove"); },
    closeGate: async () => { throw new Error("unexpected close"); },
    runPrep: async () => { prepCalls += 1; return {}; },
    runBringUp: async () => { throw new Error("unexpected bringup"); },
    runSiteImport: async () => { throw new Error("unexpected import"); },
    claimSetup: async () => { throw new Error("unexpected claim"); },
    createCfRestClient: () => ({}) as unknown as CfRestClient,
    fetch: globalThis.fetch,
    sleep: async () => {},
    commitExactFiles: async () => { throw new Error("unexpected commit"); },
  } as unknown as Parameters<typeof runLaunch>[1];
  let code = "";
  try {
    await runLaunch({ projectRoot, registryPath, deployConfigPath, evidenceDir, handoffDir, conversionReceiptPath: path.join(projectRoot, "nope.json") }, deps);
  } catch (error: unknown) {
    if (error instanceof CodedError) code = error.code;
    else throw error;
  }
  expect(code).toBe("PREFLIGHT_FAIL");
  expect(openCalls).toBe(0);
  expect(prepCalls).toBe(0);
});
