import { afterAll, beforeAll, expect, test } from "bun:test";
import { cp, rm } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./helpers/index";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import {
  assertImportPlanExecutable,
  assertImportPlanMapped,
  assertImportReceiptVerified,
  parseEmdashHeaders,
  runSiteImport,
} from "../scripts/import";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const EXPORT = path.join(HERE, "..", "scripts", "export.ts");
const IMPORT = path.join(HERE, "..", "scripts", "import.ts");
const NEG = path.join(HERE, "negative", "import");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U7 Import Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u7-import.invalid";

let scratchRoot = "";
let projectDir = "";
let packagePath = "";
let evidenceDir = "";
let targetCounter = 0;

interface Target {
  origin: string;
  token: string;
  stop: () => Promise<void>;
}

async function pollOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + 180000;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) throw new Error("test server never answered at " + origin);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

function run(script: string, args: string[], extraEnv: Record<string, string> = {}): { exitCode: number | null; out: string } {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...extraEnv },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

async function startTarget(projectRoot: string = projectDir): Promise<Target> {
  const port = await freePort();
  const server = await startLocalEmDash({
    projectPath: projectRoot,
    port,
    localId: "emdash-dst-" + Date.now().toString(36) + "-" + String(targetCounter++),
  });
  await pollOrigin(server.origin);
  const bypass = (await (await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1&content=0")).json()) as {
    data: { token: string };
  };
  return { origin: server.origin, token: bypass.data.token, stop: server.stop };
}

function authHeaders(token: string): Record<string, string> {
  return { Authorization: "Bearer " + token, "Content-Type": "application/json" };
}

async function authorEntry(origin: string, token: string, slug: string): Promise<string> {
  const auth = authHeaders(token);
  const list = (await (await fetch(origin + "/_emdash/api/content/pages?limit=100", { headers: auth })).json()) as {
    data: { items: Array<{ slug: string; id: string }> };
  };
  const homeRef = list.data.items.find((e) => e.slug === "home");
  if (homeRef === undefined) throw new Error("no home entry to clone for " + slug);
  const homeFull = (await (await fetch(origin + "/_emdash/api/content/pages/" + homeRef.id, { headers: auth })).json()) as {
    data: { item: { data: Record<string, unknown> } };
  };
  const created = await fetch(origin + "/_emdash/api/content/pages", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ data: { ...homeFull.data.item.data, title: "Authored " + slug }, slug }),
  });
  const createdText = await created.text();
  expect(created.status).toBe(201);
  const id = (JSON.parse(createdText) as { data: { item: { id: string } } }).data.item.id;
  const full = (await (await fetch(origin + "/_emdash/api/content/pages/" + id, { headers: auth })).json()) as {
    data: { _rev: string };
  };
  const published = await fetch(origin + "/_emdash/api/content/pages/" + id + "/publish", {
    method: "POST",
    headers: { ...auth, "X-EmDash-Request": "1" },
    body: JSON.stringify({ _rev: full.data._rev }),
  });
  expect(published.status).toBe(200);
  return id;
}

beforeAll(async () => {
  const wallStart = Date.now();
  projectDir = await copyFixture("fixture", os.tmpdir());
  scratchRoot = path.dirname(projectDir);
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  evidenceDir = path.join(scratchRoot, "evidence");
  const exported = run(EXPORT, ["--project", projectDir, "--evidence-dir", evidenceDir]);
  expect(exported.exitCode).toBe(0);
  packagePath = path.join(projectDir, ".emdash", "site-package.emdash");
  expect(existsSync(packagePath)).toBe(true);
  console.log("import setup wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

afterAll(async () => {
  if (scratchRoot !== "") await rm(scratchRoot, { recursive: true, force: true });
});

test("local-to-local import verifies and resolves every entry", async () => {
  const wallStart = Date.now();
  const target = await startTarget();
  try {
    const receipt = await runSiteImport({ projectRoot: projectDir, siteUrl: target.origin, packagePath, token: target.token });
    expect(receipt.state).toBe("complete");
    expect(receipt.verification).toBe("verified");
    expect(receipt.receiptDigestValid).toBe(true);
    // The seed+PUT package carries one principal (the media uploader), so
    // the mapping path runs; the [] skip path is covered by the media-less
    // test below.
    expect(receipt.principals.length).toBe(1);
    const users = (await (await fetch(target.origin + "/_emdash/api/admin/users?limit=100", {
      headers: authHeaders(target.token),
    })).json()) as { data: { items: Array<{ id: string; role: number }> } };
    const adminId = (users.data.items.find((u) => u.role === 50) as { id: string }).id;
    expect(receipt.mappedAnalyzeArgv).not.toBeNull();
    expect(receipt.mappedAnalyzeArgv as string[]).toContain(receipt.principals[0] + "=" + adminId);
    expect(receipt.principalMappings[receipt.principals[0] as string]).toBe(adminId);
    expect(JSON.stringify(receipt.plan["transformations"])).not.toContain("principal_unmapped");
    expect(receipt.firstAnalyzeArgv).toContain("--analyze");
    expect(receipt.confirmArgv).toContain("--plan");
    expect(receipt.confirmArgv).toContain("--confirm");
    expect(receipt.confirmArgv.some((a) => a === "--map-principal" || a.startsWith("--map-principal="))).toBe(false);
    const conversion = JSON.parse(readFileSync(path.join(evidenceDir, "conversion-receipt.json"), "utf8")) as { packageDigest: string };
    expect(receipt.packageDigest).toBe(conversion.packageDigest);
    expect(JSON.stringify(receipt)).not.toContain(target.token);

    expect(receipt.counts["entry"]).toBe(5);
    expect(receipt.counts["redirect"]).toBe(2);
    const entryIds = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "entry-ids.json"), "utf8")) as {
      home: string;
      site: string;
      offers: Record<string, string>;
    };
    expect(receipt.resolvedEntries).toContainEqual({ collection: "pages", id: entryIds.home });
    expect(receipt.resolvedEntries).toContainEqual({ collection: "site", id: entryIds.site });
    for (const entry of receipt.resolvedEntries) {
      const res = await fetch(target.origin + "/_emdash/api/content/" + entry.collection + "/" + entry.id, {
        headers: authHeaders(target.token),
      });
      expect(res.status).toBe(200);
    }
  } finally {
    await target.stop();
  }
  console.log("local-to-local wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

test("media-less package skips mapping with principals [] recorded", async () => {
  const wallStart = Date.now();
  const variantDir = await copyFixture("fixture", os.tmpdir());
  const variantRoot = path.dirname(variantDir);
  try {
    const homePath = path.join(variantDir, "src", "data", "pages", "home.json");
    const homeDoc = JSON.parse(readFileSync(homePath, "utf8")) as { sections: { gallery: { images: unknown[] } } };
    homeDoc.sections.gallery.images = [];
    await Bun.write(homePath, JSON.stringify(homeDoc, null, 2) + "\n");
    const profile = run(WRITE_PROFILE, [
      "--project", variantDir,
      "--deploy-config", path.join(variantDir, "inputs", "deploy.yaml"),
      "--analytics-config", path.join(variantDir, "inputs", "analytics-config.yaml"),
      "--registry", path.join(variantDir, "inputs", "deploy-registry.json"),
    ]);
    expect(profile.exitCode).toBe(0);
    const seed = run(BUILD_SEED, [
      "--project", variantDir,
      "--composition-maps", path.join(variantDir, "inputs", "composition-maps"),
      "--redirect-map", path.join(variantDir, "inputs", "approved-redirect-map.json"),
    ]);
    expect(seed.exitCode).toBe(0);
    const fill = run(FILL_LOCAL, ["--project", variantDir]);
    expect(fill.exitCode).toBe(0);
    const variantEvidence = path.join(variantRoot, "evidence");
    const exported = run(EXPORT, ["--project", variantDir, "--evidence-dir", variantEvidence]);
    expect(exported.exitCode).toBe(0);
    const target = await startTarget(variantDir);
    try {
      const receipt = await runSiteImport({
        projectRoot: variantDir,
        siteUrl: target.origin,
        packagePath: path.join(variantDir, ".emdash", "site-package.emdash"),
        token: target.token,
      });
      expect(receipt.state).toBe("complete");
      expect(receipt.verification).toBe("verified");
      expect(receipt.receiptDigestValid).toBe(true);
      expect(receipt.principals).toEqual([]);
      expect(receipt.mappedAnalyzeArgv).toBeNull();
      expect(receipt.principalMappings).toEqual({});
      expect(receipt.confirmArgv).toContain("--confirm");
    } finally {
      await target.stop();
    }
  } finally {
    await rm(variantRoot, { recursive: true, force: true });
  }
  console.log("skip path wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

test("authored entry covers the mapping path; =none analyze fails PRINCIPAL_UNMAPPED", async () => {
  const wallStart = Date.now();
  const sourcePort = await freePort();
  const source = await startLocalEmDash({ projectPath: projectDir, port: sourcePort, localId: "emdash-src" });
  try {
    await pollOrigin(source.origin);
    const bypass = (await (await fetch(source.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as {
      data: { token: string };
    };
    await authorEntry(source.origin, bypass.data.token, "authored-probe");
  } finally {
    await source.stop();
  }
  const backup = packagePath + ".backup-a";
  await cp(packagePath, backup);
  try {
    const reexport = run(EXPORT, ["--project", projectDir, "--evidence-dir", path.join(scratchRoot, "evidence-b")]);
    expect(reexport.exitCode).toBe(0);

    const usersTarget = await startTarget();
    let packagePrincipal = "";
    let adminId = "";
    try {
      const users = (await (await fetch(usersTarget.origin + "/_emdash/api/admin/users?limit=100", {
        headers: authHeaders(usersTarget.token),
      })).json()) as { data: { items: Array<{ id: string; role: number }> } };
      const admins = users.data.items.filter((u) => u.role === 50);
      expect(admins.length).toBe(1);
      adminId = (admins[0] as { id: string }).id;

      const first = Bun.spawnSync(
        [process.execPath, "x", "emdash", "site", "import", packagePath, "--url", usersTarget.origin, "--analyze", "--json"],
        { cwd: projectDir, stdout: "pipe", stderr: "pipe", env: { ...process.env, EMDASH_TOKEN: usersTarget.token } },
      );
      expect(first.exitCode).toBe(0);
      const firstPlan = (JSON.parse(first.stdout.toString()) as { plan: { principals: Array<{ id: string }> } }).plan;
      expect(firstPlan.principals.length).toBeGreaterThan(0);
      packagePrincipal = firstPlan.principals[0]?.id as string;

      const unmapped = Bun.spawnSync(
        [process.execPath, "x", "emdash", "site", "import", packagePath, "--url", usersTarget.origin, "--analyze", "--map-principal", packagePrincipal + "=none", "--json"],
        { cwd: projectDir, stdout: "pipe", stderr: "pipe", env: { ...process.env, EMDASH_TOKEN: usersTarget.token } },
      );
      expect(unmapped.exitCode).toBe(0);
      const unmappedPlan = (JSON.parse(unmapped.stdout.toString()) as { plan: Record<string, unknown> }).plan;
      expect(JSON.stringify(unmappedPlan)).toContain("principal_unmapped");
      expect(() => assertImportPlanMapped(unmappedPlan, [packagePrincipal], adminId)).toThrow("PRINCIPAL_UNMAPPED");
    } finally {
      await usersTarget.stop();
    }

    const target = await startTarget();
    try {
      const targetUsers = (await (await fetch(target.origin + "/_emdash/api/admin/users?limit=100", {
        headers: authHeaders(target.token),
      })).json()) as { data: { items: Array<{ id: string; role: number }> } };
      const targetAdmin = (targetUsers.data.items.find((u) => u.role === 50) as { id: string }).id;
      const receipt = await runSiteImport({ projectRoot: projectDir, siteUrl: target.origin, packagePath, token: target.token });
      expect(receipt.state).toBe("complete");
      expect(receipt.verification).toBe("verified");
      expect(receipt.receiptDigestValid).toBe(true);
      expect(receipt.principals).toEqual([packagePrincipal]);
      expect(receipt.mappedAnalyzeArgv).not.toBeNull();
      expect(receipt.mappedAnalyzeArgv as string[]).toContain("--map-principal");
      expect(receipt.mappedAnalyzeArgv as string[]).toContain(packagePrincipal + "=" + targetAdmin);
      expect(receipt.principalMappings[packagePrincipal]).toBe(targetAdmin);
      const decisions = receipt.plan["decisions"] as { principalMappings: Record<string, string> };
      expect(decisions.principalMappings[packagePrincipal]).toBe(targetAdmin);
      expect(JSON.stringify(receipt.plan["transformations"])).not.toContain("principal_unmapped");
      expect(receipt.confirmArgv.some((a) => a === "--map-principal" || a.startsWith("--map-principal="))).toBe(false);
      expect(JSON.stringify(receipt)).not.toContain(target.token);
    } finally {
      await target.stop();
    }
  } finally {
    await cp(backup, packagePath);
    await rm(backup, { force: true });
  }
  console.log("mapping path wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

test("TARGET_NOT_EMPTY guard fails before analyze and deletes nothing", async () => {
  const target = await startTarget();
  try {
    const body = JSON.parse(readFileSync(path.join(NEG, "TARGET_NOT_EMPTY", "redirect.json"), "utf8")) as Record<string, unknown>;
    const created = await fetch(target.origin + "/_emdash/api/redirects", {
      method: "POST",
      headers: authHeaders(target.token),
      body: JSON.stringify(body),
    });
    expect(created.status).toBe(201);
    await expect(
      runSiteImport({ projectRoot: projectDir, siteUrl: target.origin, packagePath: "/nonexistent-guard-probe.emdash", token: target.token }),
    ).rejects.toThrow("TARGET_NOT_EMPTY");
    const list = (await (await fetch(target.origin + "/_emdash/api/redirects?limit=100", {
      headers: authHeaders(target.token),
    })).json()) as { data: { items: unknown[] } };
    expect(list.data.items.length).toBe(1);
  } finally {
    await target.stop();
  }
}, 300000);

test("TARGET_NOT_EMPTY when the target holds content without redirects", async () => {
  // Servers on one project run sequentially: two concurrent astro dev share
  // .emdash/wrangler.local.jsonc and astro dev stop kills the wrong one.
  const sourcePort = await freePort();
  const source = await startLocalEmDash({ projectPath: projectDir, port: sourcePort, localId: "emdash-src" });
  let shape: Record<string, unknown> = {};
  try {
    await pollOrigin(source.origin);
    const srcBypass = (await (await fetch(source.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as {
      data: { token: string };
    };
    const list = (await (await fetch(source.origin + "/_emdash/api/content/pages?limit=100", {
      headers: authHeaders(srcBypass.data.token),
    })).json()) as { data: { items: Array<{ slug: string; id: string }> } };
    const homeRef = list.data.items.find((e) => e.slug === "home") as { id: string };
    const homeFull = (await (await fetch(source.origin + "/_emdash/api/content/pages/" + homeRef.id, {
      headers: authHeaders(srcBypass.data.token),
    })).json()) as { data: { item: { data: Record<string, unknown> } } };
    shape = homeFull.data.item.data;
  } finally {
    await source.stop();
  }
  const target = await startTarget();
  try {
    const created = await fetch(target.origin + "/_emdash/api/content/pages", {
      method: "POST",
      headers: authHeaders(target.token),
      body: JSON.stringify({ data: { ...shape, title: "Blocked probe" }, slug: "blocked-probe" }),
    });
    expect(created.status).toBe(201);
    await expect(
      runSiteImport({ projectRoot: projectDir, siteUrl: target.origin, packagePath, token: target.token }),
    ).rejects.toThrow("TARGET_NOT_EMPTY");
  } finally {
    await target.stop();
  }
}, 300000);

test("IMPORT_BLOCKED on bogus package against an empty target", async () => {
  const target = await startTarget();
  try {
    await expect(
      runSiteImport({
        projectRoot: projectDir,
        siteUrl: target.origin,
        packagePath: path.join(NEG, "IMPORT_BLOCKED", "bogus.emdash"),
        token: target.token,
      }),
    ).rejects.toThrow("IMPORT_BLOCKED");
  } finally {
    await target.stop();
  }
}, 300000);

test("ENTRY_ID_MISSING on bogus entry ids", async () => {
  const entryIdsPath = path.join(projectDir, "src", "emdash", "entry-ids.json");
  const original = readFileSync(entryIdsPath, "utf8");
  await cp(path.join(NEG, "ENTRY_ID_MISSING", "files"), projectDir, { recursive: true });
  const target = await startTarget();
  try {
    await expect(
      runSiteImport({ projectRoot: projectDir, siteUrl: target.origin, packagePath, token: target.token }),
    ).rejects.toThrow("ENTRY_ID_MISSING");
  } finally {
    await target.stop();
    await Bun.write(entryIdsPath, original);
  }
}, 300000);

test("IMPORT_NOT_VERIFIED and IMPORT_BLOCKED validators plus header parsing", () => {
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: false })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "failed", receipt: { verification: "verified" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "mismatch" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: true })).not.toThrow();
  expect(() => assertImportPlanExecutable({ blockers: [{ code: "target_not_empty" }] })).toThrow("IMPORT_BLOCKED");
  expect(() => assertImportPlanExecutable({ blockers: [] })).not.toThrow();
  expect(parseEmdashHeaders(undefined)).toEqual({});
  expect(parseEmdashHeaders("CF-Access-Client-Id: abc\nCF-Access-Client-Secret: def\n")).toEqual({
    "CF-Access-Client-Id": "abc",
    "CF-Access-Client-Secret": "def",
  });
});

test("CLI success writes import-receipt.json with both argvs and no token", async () => {
  const target = await startTarget();
  try {
    const cliEvidence = path.join(scratchRoot, "evidence-cli-ok");
    const headerSecret = "Header-Secret-u7-probe-12345";
    const result = run(
      IMPORT,
      ["--project", projectDir, "--url", target.origin, "--package", packagePath, "--evidence-dir", cliEvidence],
      { EMDASH_TOKEN: target.token, EMDASH_HEADERS: "X-Probe-Secret: " + headerSecret },
    );
    expect(result.out).not.toContain(target.token);
    expect(result.out).not.toContain(headerSecret);
    expect(result.exitCode).toBe(0);
    const receiptPath = path.join(cliEvidence, "import-receipt.json");
    expect(existsSync(receiptPath)).toBe(true);
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8")) as {
      verification: string;
      receiptDigestValid: boolean;
      firstAnalyzeArgv: string[];
      confirmArgv: string[];
    };
    expect(receipt.verification).toBe("verified");
    expect(receipt.receiptDigestValid).toBe(true);
    expect(receipt.firstAnalyzeArgv).toContain("--analyze");
    expect(receipt.confirmArgv).toContain("--confirm");
    expect(receipt.confirmArgv.some((a) => a === "--map-principal" || a.startsWith("--map-principal="))).toBe(false);
    expect(JSON.stringify(receipt)).not.toContain(target.token);
    expect(JSON.stringify(receipt)).not.toContain("Header-Secret-u7-probe-12345");
  } finally {
    await target.stop();
  }
}, 300000);

test("CLI reads EMDASH_TOKEN, fails coded, and never prints it", async () => {
  const target = await startTarget();
  try {
    const body = JSON.parse(readFileSync(path.join(NEG, "TARGET_NOT_EMPTY", "redirect.json"), "utf8")) as Record<string, unknown>;
    const created = await fetch(target.origin + "/_emdash/api/redirects", {
      method: "POST",
      headers: authHeaders(target.token),
      body: JSON.stringify(body),
    });
    expect(created.status).toBe(201);
    const cliEvidence = path.join(scratchRoot, "evidence-cli");
    const result = run(
      IMPORT,
      ["--project", projectDir, "--url", target.origin, "--package", packagePath, "--evidence-dir", cliEvidence],
      { EMDASH_TOKEN: target.token },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.out).toContain("TARGET_NOT_EMPTY");
    expect(result.out).not.toContain(target.token);
    expect(existsSync(path.join(cliEvidence, "import-receipt.json"))).toBe(false);
  } finally {
    await target.stop();
  }
}, 300000);
