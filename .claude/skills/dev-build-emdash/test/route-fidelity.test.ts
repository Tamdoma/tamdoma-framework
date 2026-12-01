import { afterAll, expect, test } from "bun:test";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./helpers/index";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { DEV_BOOT_DEADLINE_MS } from "./helpers/dev-boot";

const HERE = import.meta.dir;
const REPO_ROOT = path.resolve(HERE, "..", "..", "..", "..");
const CONVERT_DOC = path.join(REPO_ROOT, ".claude", "skills", "dev-build-emdash", "subroutines", "convert.md");
const IMPORT_DOC = path.join(REPO_ROOT, ".claude", "skills", "dev-build-emdash", "subroutines", "import.md");
const RUN_GATES = path.join(REPO_ROOT, ".claude", "skills", "dev-build-emdash", "scripts", "run-gates.ts");
const GATE_SCRIPT_EXECUTION = path.join(REPO_ROOT, ".claude", "skills", "dev-build-emdash", "scripts", "gate-script-execution.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "UB Route Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.ub-route.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterAll(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    await rm(parent, { recursive: true, force: true });
  }
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(argv: string[], extraEnv: Record<string, string> = {}): RunResult {
  const proc = Bun.spawnSync(argv, {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...extraEnv },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

/** Every bash block in a subroutine doc, joined on backslash continuations. */
function documentedCommands(docPath: string): string[] {
  const text = readFileSync(docPath, "utf8");
  const blocks = [...text.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1] as string);
  return blocks.map((block) =>
    block
      .split("\n")
      .map((line) => line.trim().replace(/\\\s*$/, ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/** Resolve one documented command line to an argv with <placeholder> tokens substituted. */
function docArgv(command: string, placeholders: Record<string, string>): string[] {
  return command
    .split(" ")
    .filter((token) => token !== "")
    .map((token) => placeholders[token] ?? token)
    .map((token, i) => {
      if (i === 0 && token === "bun") return process.execPath;
      return !path.isAbsolute(token) && token.startsWith(".claude/") ? path.join(REPO_ROOT, token) : token;
    });
}

/** Run one documented command line with <placeholder> tokens substituted. */
function runDocumented(
  command: string,
  placeholders: Record<string, string>,
  extraEnv: Record<string, string> = {},
): RunResult {
  return run(docArgv(command, placeholders), extraEnv);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Browser env for browser-backed steps: dedicated runtime and profile dirs
 * so concurrent workers repinning the shared blepsis runtime cannot
 * collide with this run's Chrome launch. The runtime dir must stay short:
 * per-tab daemon sockets live under it and a long sandbox TMPDIR plus a
 * long dir name overflows the 107-char unix socket path limit
 * (daemon_start_failed).
 */
async function browserEnv(scratchRoot: string): Promise<Record<string, string>> {
  const runtimeRoot: string = path.join(os.tmpdir(), randomBytes(4).toString("base64url").slice(0, 5));
  await mkdir(runtimeRoot, { mode: 0o700 });
  scratchParents.push(runtimeRoot);
  return {
    BLEPSIS_RUNTIME_DIR: runtimeRoot,
    CDP_PROFILE_DIR: path.join(scratchRoot, "chrome-profile"),
  };
}

/** Retry a command on transient shared-machine Chrome launch and daemon failures. */
async function runWithBrowserRetry(
  argv: string[],
  extraEnv: Record<string, string> = {},
  attempts = 3,
): Promise<RunResult> {
  let last = run(argv, extraEnv);
  for (
    let i = 0;
    i < attempts - 1 && (last.out.includes("browser_launch_failed") || last.out.includes("daemon_start_failed"));
    i++
  ) {
    await sleep(5000);
    last = run(argv, extraEnv);
  }
  return last;
}

/** Navigation spec covering every converted route so nav-closure asserts. */
const NAV_SPEC = {
  $schema: "navigation-spec-v1",
  logo: { href: "/", alt: "Fixture" },
  desktop: {
    items: [
      { type: "link", label: "About", href: "/about" },
      {
        type: "dropdown",
        label: "Locations",
        href: null,
        groups: [
          {
            header: "Towns",
            headerClickable: false,
            items: [
              { label: "North Town", href: "/locations/north-town" },
              { label: "South Ville", href: "/locations/south-ville" },
            ],
          },
        ],
      },
    ],
  },
  footer: { columns: [] },
};

test("concurrent browser runs have separate temporary runtime state", async () => {
  const firstScratch: string = await mkdtemp(path.join(os.tmpdir(), "route-first-"));
  const secondScratch: string = await mkdtemp(path.join(os.tmpdir(), "route-second-"));
  scratchParents.push(firstScratch, secondScratch);
  const [first, second]: Record<string, string>[] = await Promise.all([
    browserEnv(firstScratch),
    browserEnv(secondScratch),
  ]);
  expect(first["BLEPSIS_RUNTIME_DIR"]).not.toBe(second["BLEPSIS_RUNTIME_DIR"]);
  for (const env of [first, second]) {
    const runtime: string = env["BLEPSIS_RUNTIME_DIR"];
    expect(path.dirname(runtime)).toBe(os.tmpdir());
    expect(existsSync(runtime)).toBe(true);
    expect(path.join(runtime, "browser-core-" + "0".repeat(32) + ".sock").length).toBeLessThanOrEqual(107);
  }
  expect(first["CDP_PROFILE_DIR"]).toBe(path.join(firstScratch, "chrome-profile"));
  expect(second["CDP_PROFILE_DIR"]).toBe(path.join(secondScratch, "chrome-profile"));
});

// emdash-header-parity criterion 8 (fixed references only; ownership prose
// is judged by human review, not regexes): the convert route doc names the
// generated host file and its deploy-config source.
test("the convert doc names the canonical host file and its config source", async () => {
  const convertDocText = readFileSync(CONVERT_DOC, "utf8");
  expect(convertDocText).toContain("canonical-host.json");
  expect(convertDocText).toContain("worker.canonical_host");
});

test("documented convert and import routes forward gate inputs and land evidence in the resolved dir", async () => {
  const wallStart = Date.now();
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const scratchRoot = path.dirname(projectDir);
  const browser: Record<string, string> = await browserEnv(scratchRoot);
  const inputs = (name: string): string => path.join(projectDir, "inputs", name);

  // Repo-rooted evidence dir under a scratch repo root; tests never write
  // to the real .spec tree.
  const fakeRepoRoot = path.join(scratchRoot, "repo");
  const evidenceDir = path.join(
    fakeRepoRoot,
    ".spec", "workspaces", "ws-test", "deliverables", "development", "emdash", "proj-test",
  );
  await mkdir(evidenceDir, { recursive: true });

  // Composition maps copy carrying a nav spec covering every nav-resident
  // route, so nav-closure asserts the closed graph instead of skipping.
  // Collection detail pages are declared exclusions via the closure intent.
  const mapsDir = path.join(scratchRoot, "composition-maps");
  await cp(inputs("composition-maps"), mapsDir, { recursive: true });
  await writeFile(path.join(mapsDir, "_navigation-spec.json"), JSON.stringify(NAV_SPEC, null, 2) + "\n");
  const closureIntent = {
    schemaVersion: 1,
    routes: [
      { route: "/categories/widgets", reason: "collection detail page, not nav-resident" },
      { route: "/products/widget-a", reason: "collection detail page, not nav-resident" },
    ],
  };
  await writeFile(path.join(projectDir, ".navigation-closure-intent.json"), JSON.stringify(closureIntent, null, 2) + "\n");

  // social-card.ts needs a design-system dir; the test writes a minimal
  // tokens file for it, same shape as crawl-compare.test.ts CARD_TOKENS.
  const designDir = path.join(projectDir, "design-system");
  await mkdir(designDir, { recursive: true });
  await writeFile(path.join(designDir, "tokens.yaml"),
    'meta:\n  project: "Fixture Site"\n  theme_mode: "light"\nsemantic:\n  colors:\n    light:\n      brand:\n        accent: "#985304"\n        onAccent: "#FFFFFF"\n');

  const placeholders: Record<string, string> = {
    "<project_path>": projectDir,
    "<deploy_config_path>": inputs("deploy.yaml"),
    "<analytics_config_path>": inputs("analytics-config.yaml"),
    "<composition_maps_path>": mapsDir,
    "<evidence_dir>": evidenceDir,
    "<design_system_path>": designDir,
  };

  const convertCommands = documentedCommands(CONVERT_DOC);
  expect(convertCommands.length).toBe(7);
  const convertText = convertCommands.join("\n");
  expect(convertText).toContain("--composition-maps-path <composition_maps_path>");
  expect(convertText).toContain("--analytics-config-path <analytics_config_path>");
  expect(convertText).toContain("--evidence-dir <evidence_dir>");



  const docPlaceholders: Record<string, string> = {
    ...placeholders,
    // The doc's trailing note adds --redirect-map when the handoff carries
    // it; this fixture's handoff carries one.
    "<redirect_map_path>": inputs("approved-redirect-map.json"),
  };
  for (const command of convertCommands) {
    const effective = command.includes("build-seed.ts")
      ? command + " --redirect-map <redirect_map_path>"
      : command;
    const step = command.split(" ")[1]?.split("/").pop() ?? command;
    const gateInputs: Record<string, string> = command.includes("run-gates.ts")
      ? { ...docPlaceholders, "<dist_root>": (JSON.parse(readFileSync(path.join(projectDir, ".build-published.json"), "utf8")) as { built_root: string }).built_root }
      : docPlaceholders;
    const argv = docArgv(effective, gateInputs);
    // run-gates drives the browser-backed script-execution gate; isolate
    // its browser runtime/profile for this run (concurrent workers repin
    // the shared runtime pin file and can fail a launch).
    const result = command.includes("run-gates.ts")
      ? await runWithBrowserRetry(argv, browser)
      : run(argv);
    if (result.exitCode !== 0) console.error("step " + step + " failed:\n" + result.out.slice(-3000));
    expect(result.exitCode).toBe(0);
  }

  // F5 control: run-gates against the built dist without the handoff
  // analytics input fails consent with CONSENT_MISSING_CONFIG on the same
  // project. (--dist-root is required today: without it every dist-scoped
  // gate halts DIST_ROOT_MISSING before consent is evaluated.)
  const builtRoot = (JSON.parse(readFileSync(path.join(projectDir, ".build-published.json"), "utf8")) as { built_root: string }).built_root;
  const bare = run([process.execPath, RUN_GATES, "--project", projectDir, "--dist-root", builtRoot]);
  expect(bare.exitCode).toBe(1);
  expect(bare.out).toContain("CONSENT_MISSING_CONFIG");

  // F5: with the forwarded analytics input the script-execution gate is a
  // real run, not the noop path. It needs the same --dist-root the run-gates
  // loop passes; without it the inner verify halts DIST_ROOT_MISSING.
  const scriptExec = await runWithBrowserRetry([
    process.execPath,
    GATE_SCRIPT_EXECUTION,
    projectDir,
    "--analytics-config-path",
    inputs("analytics-config.yaml"),
    "--dist-root",
    builtRoot,
  ], browser);
  expect(scriptExec.exitCode).toBe(0);
  expect(scriptExec.out).toContain("script-execution: ok");
  expect(scriptExec.out).not.toContain("noop");

  // F6: declared deliverables landed in the resolved evidence dir.
  const conversionReceipt = path.join(evidenceDir, "conversion-receipt.json");
  const evidencePageMap = path.join(evidenceDir, "page-entry-map.json");
  expect(existsSync(conversionReceipt)).toBe(true);
  expect(existsSync(evidencePageMap)).toBe(true);
  // The live sitemap gate reads the project-root copy; both must match.
  expect(readFileSync(evidencePageMap, "utf8")).toBe(
    readFileSync(path.join(projectDir, "page-entry-map.json"), "utf8"),
  );

  // F6 guard: the documented import command with the same evidence dir
  // leaves import-receipt.json where targeted/apply-change looks, so it
  // would route stored values to content-fix-plan/content-fix-apply instead of reconverting.
  const importCommands = documentedCommands(IMPORT_DOC);
  expect(importCommands.length).toBe(1);
  const importText = importCommands.join("\n");
  expect(importText).toContain("--evidence-dir <evidence_dir>");
  const packagePath = path.join(projectDir, ".emdash", "site-package.emdash");
  expect(existsSync(packagePath)).toBe(true);
  const port = await freePort();
  const target = await startLocalEmDash({
    deadlineMs: DEV_BOOT_DEADLINE_MS,
    projectPath: projectDir,
    port,
    localId: "emdash-dst-" + Date.now().toString(36),
  });
  try {
    const bypass = (await (await fetch(target.origin + "/_emdash/api/setup/dev-bypass?token=1&content=0")).json()) as {
      data: { token: string };
    };
    const imported = runDocumented(
      importCommands[0] as string,
      {
        ...placeholders,
        "<site>": target.origin,
        "<package>": packagePath,
      },
      { EMDASH_TOKEN: bypass.data.token },
    );
    if (imported.exitCode !== 0) console.error("import failed:\n" + imported.out.slice(-3000));
    expect(imported.exitCode).toBe(0);
    expect(imported.out).not.toContain(bypass.data.token);
    const guardReceipt = path.join(evidenceDir, "import-receipt.json");
    expect(existsSync(guardReceipt)).toBe(true);
    const receipt = JSON.parse(readFileSync(guardReceipt, "utf8")) as { state: string; verification: string };
    expect(receipt.state).toBe("complete");
    expect(receipt.verification).toBe("verified");
  } finally {
    await target.stop();
  }
  console.log("route fidelity wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);
