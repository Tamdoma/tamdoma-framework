// Operator-run capture command for recorded Wrangler answers
// (recording-replay leaf, capture plan 3a). No test or CI path imports it.
//
// --list prints every declared case and resource for a pin and exits without
// env reads, network calls or writes. Live mode refuses without --live,
// --identity, --probe-prefix, --token-env, --account-env and --wrangler-bin,
// refuses a resource name outside the run's probe prefix, verifies the
// wrangler bin reports the pinned version, runs the declared argv, writes the
// new capture under <case>/.capture-<ts>/ with a diff summary (replaces the
// recording only with --replace), then runs the declared cleanup and an
// authenticated absence read-back through the Cloudflare API.

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { requestCf } from "../libraries/cf-transport/index";
import type { CaseDeclaration, CaseFile, DeclarationsFile } from "./recording-replay";

export type CaptureOptions = {
  repoRoot?: string;
  declarationsRoot?: string; // test seam: a directory holding cases.json
  print?: (line: string) => void;
  noWriteDir?: string; // caller-observed directory proving list mode writes nothing
};

type CaptureArgs = {
  pin?: string;
  case?: string;
  list: boolean;
  live: boolean;
  identity?: string;
  probePrefix?: string;
  tokenEnv?: string;
  accountEnv?: string;
  wranglerBin?: string;
  replace: boolean;
  rediff?: string;
};

const parseArgs = (args: string[]): CaptureArgs => {
  const out: CaptureArgs = { list: false, live: false, replace: false };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === "--pin") out.pin = args[++i];
    else if (a === "--case") out.case = args[++i];
    else if (a === "--list") out.list = true;
    else if (a === "--live") out.live = true;
    else if (a === "--identity") out.identity = args[++i];
    else if (a === "--probe-prefix") out.probePrefix = args[++i];
    else if (a === "--token-env") out.tokenEnv = args[++i];
    else if (a === "--account-env") out.accountEnv = args[++i];
    else if (a === "--wrangler-bin") out.wranglerBin = args[++i];
    else if (a === "--replace") out.replace = true;
    else if (a === "--rediff") out.rediff = args[++i];
    else throw new Error(`recording-capture: unknown argument ${a}`);
  }
  return out;
};

const pinBaseOf = (pinFile: string): string => path.basename(pinFile);

const declarationsForPin = (
  recordingsRoot: string,
  pinBase: string,
): Array<{ dir: string; decl: DeclarationsFile }> => {
  const out: Array<{ dir: string; decl: DeclarationsFile }> = [];
  if (!fs.existsSync(recordingsRoot)) return out;
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === "cases.json") {
        const decl = JSON.parse(fs.readFileSync(full, "utf-8")) as DeclarationsFile;
        if (pinBaseOf(decl.pin_file) === pinBase) out.push({ dir, decl });
      }
    }
  };
  walk(recordingsRoot);
  return out;
};

const requireFlag = (value: string | undefined, flag: string): string => {
  if (value === undefined || value === "") {
    throw new Error(`recording-capture: live mode requires ${flag}`);
  }
  return value;
};

const substitute = (pattern: string[], slots: Record<string, string>): string[] =>
  pattern.map((token) => {
    const m = /^\{([^}]+)\}$/.exec(token);
    return m ? (slots[m[1]] ?? token) : token;
  });

const spawnWrangler = async (
  bin: string,
  argv: string[],
  env: Record<string, string>,
): Promise<{ exitCode: number; stdout: string; stderr: string }> => {
  const proc = Bun.spawn({
    cmd: [bin, ...argv],
    env,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
};

// Volatile tokens that differ run to run without changing the answer: the
// wrangler log filename timestamp, the update-available version banner, and
// the underscore form wrangler derives from dashed resource names (the
// r2_buckets binding in bucket-create output).
const normalize = (text: string, names: string[]): string => {
  let out = text;
  for (const name of names) {
    out = out.split(name).join("<name>").split(name.replaceAll("-", "_")).join("<name>");
  }
  return out
    .replace(/wrangler-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_\d{3}\.log/g, "wrangler-<ts>.log")
    .replace(/update available [\d.]+/g, "update available <v>");
};

export const runCapture = async (args: string[], opts: CaptureOptions = {}): Promise<number> => {
  const parsed = parseArgs(args);
  const repoRoot = opts.repoRoot ?? process.cwd();
  const print = opts.print ?? ((line: string) => process.stdout.write(`${line}\n`));

  const pinRel = parsed.pin ?? "";
  const pinPath = path.isAbsolute(pinRel) ? pinRel : path.join(repoRoot, pinRel);
  const recordingsRoot = opts.declarationsRoot
    ?? (pinRel ? path.join(path.dirname(pinPath), "recordings") : "");

  const declSets: Array<{ dir: string; decl: DeclarationsFile }> = opts.declarationsRoot
    ? [
        {
          dir: opts.declarationsRoot,
          decl: JSON.parse(
            fs.readFileSync(path.join(opts.declarationsRoot, "cases.json"), "utf-8"),
          ) as DeclarationsFile,
        },
      ]
    : declarationsForPin(recordingsRoot, pinBaseOf(pinRel));

  if (parsed.rediff !== undefined) {
    // Rewrite a stored capture's diff.txt with the current normalization.
    // Reads the recording and the capture dir only; no network, no other writes.
    const name = requireFlag(parsed.case, "--case");
    const sel = declSets
      .flatMap((s) => s.decl.cases.map((c) => ({ dir: s.dir, c })))
      .find((x) => x.c.name === name);
    if (!sel) throw new Error(`recording-capture: no declared case ${name}`);
    const caseDir = path.join(sel.dir, name);
    const captureDir = parsed.rediff;
    const existing = JSON.parse(fs.readFileSync(path.join(caseDir, "case.json"), "utf-8")) as CaseFile;
    const captured = JSON.parse(fs.readFileSync(path.join(captureDir, "case.json"), "utf-8")) as CaseFile;
    const recordedNames = (sel.c.resources ?? []).map((r) => {
      const i = sel.c.argv.indexOf(`{${r.slot}}`);
      return i >= 0 ? existing.argv[i] : "";
    });
    const capturedNames = (sel.c.resources ?? []).map((r) => {
      const i = sel.c.argv.indexOf(`{${r.slot}}`);
      return i >= 0 ? captured.argv[i] : "";
    });
    const lines: string[] = [];
    const compare = (label: string, a: string, b: string): void => {
      lines.push(`${label}: ${a === b ? "MATCH" : "DIFFER"}`);
      if (a !== b) lines.push(`--- recorded ---\n${a}\n--- captured ---\n${b}\n--- end ---`);
    };
    lines.push(`exit_code: ${existing.exit_code === captured.exit_code ? `MATCH (${captured.exit_code})` : `DIFFER recorded=${existing.exit_code} captured=${captured.exit_code}`}`);
    compare(
      "stdout",
      normalize(fs.readFileSync(path.join(caseDir, "stdout.txt"), "utf-8"), recordedNames),
      normalize(fs.readFileSync(path.join(captureDir, "stdout.txt"), "utf-8"), capturedNames),
    );
    compare(
      "stderr",
      normalize(fs.readFileSync(path.join(caseDir, "stderr.txt"), "utf-8"), recordedNames),
      normalize(fs.readFileSync(path.join(captureDir, "stderr.txt"), "utf-8"), capturedNames),
    );
    const text = lines.join("\n") + "\n";
    fs.writeFileSync(path.join(captureDir, "diff.txt"), text);
    print(text.trimEnd());
    return 0;
  }

  if (parsed.list) {
    for (const { dir, decl } of declSets) {
      print(`declarations ${dir} (tool ${decl.tool}, version ${decl.version}, pin ${decl.pin_file})`);
      for (const c of decl.cases) {
        print(`case ${c.name}: argv=${JSON.stringify(c.argv)} runnable=${c.runnable === true}`);
        for (const r of c.resources ?? []) {
          print(`  resource ${r.kind} slot=${r.slot} ${r.name ?? r.label ?? "(generated)"}`);
        }
        if (c.cleanup_argv) print(`  cleanup argv=${JSON.stringify(c.cleanup_argv)}`);
      }
    }
    return 0;
  }

  if (!parsed.live) {
    throw new Error(
      "recording-capture: refusing a capture run without --live; live is the only mode that mutates an account",
    );
  }
  const identity = requireFlag(parsed.identity, "--identity");
  const probePrefix = requireFlag(parsed.probePrefix, "--probe-prefix");
  const caseName = requireFlag(parsed.case, "--case");

  const selected: { dir: string; decl: DeclarationsFile; c: CaseDeclaration } | undefined = declSets
    .flatMap((s) => s.decl.cases.map((c) => ({ dir: s.dir, decl: s.decl, c })))
    .find((x) => x.c.name === caseName);
  if (!selected) throw new Error(`recording-capture: no declared case ${caseName} under ${recordingsRoot}`);
  if (selected.c.runnable !== true) {
    throw new Error(`recording-capture: case ${caseName} is not declared runnable`);
  }

  // Prefix refusal runs before any env or binary requirement: a resource
  // outside the probe prefix never reaches an account.
  const slots: Record<string, string> = {};
  for (const resource of selected.c.resources ?? []) {
    const generated = `${probePrefix}-${resource.label ?? resource.slot}`;
    const name = resource.name ?? generated;
    if (!name.startsWith(probePrefix)) {
      throw new Error(
        `recording-capture: resource name ${name} lacks the run probe prefix ${probePrefix}`,
      );
    }
    slots[resource.slot] = name;
  }

  const tokenEnv = requireFlag(parsed.tokenEnv, "--token-env");
  const accountEnv = requireFlag(parsed.accountEnv, "--account-env");
  const wranglerBin = requireFlag(parsed.wranglerBin, "--wrangler-bin");
  const token = process.env[tokenEnv];
  const accountId = process.env[accountEnv];
  if (!token || !accountId) {
    throw new Error(
      `recording-capture: ${!token ? tokenEnv : accountEnv} is absent or empty in the environment`,
    );
  }
  const pinVersion = fs.readFileSync(pinPath, "utf-8").trim();

  const versionCheck = await spawnWrangler(wranglerBin, ["--version"], { PATH: process.env.PATH ?? "" });
  const versionMatch = /(\d+\.\d+\.\d+)/.exec(`${versionCheck.stdout}\n${versionCheck.stderr}`);
  if (!versionMatch || versionMatch[1] !== pinVersion) {
    throw new Error(
      `recording-capture: wrangler bin reports ${versionMatch?.[1] ?? "no version"} but pin ${pinRel} holds ${pinVersion}`,
    );
  }

  const wranglerEnv = {
    PATH: process.env.PATH ?? "",
    CLOUDFLARE_API_TOKEN: token,
    CLOUDFLARE_ACCOUNT_ID: accountId,
  };

  const caseDir = path.join(selected.dir, caseName);
  const argv = substitute(selected.c.argv, slots);
  print(`capture ${caseName}: ${wranglerBin} ${argv.join(" ")}`);
  const run = await spawnWrangler(wranglerBin, argv, wranglerEnv);

  // Sanitization: one format-preserving replacement map per run over every
  // captured stream (token, account id, home path). Probe names stay, as in
  // the 2026-10-16 run.
  const sanitize = (text: string): string =>
    text.split(token).join("<token>").split(accountId).join("<account-id>").split(os.homedir()).join("/home/user");
  const stdout = sanitize(run.stdout);
  const stderr = sanitize(run.stderr);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const captureDir = path.join(caseDir, `.capture-${stamp}`);
  fs.mkdirSync(captureDir, { recursive: true });
  fs.writeFileSync(path.join(captureDir, "stdout.txt"), stdout);
  fs.writeFileSync(path.join(captureDir, "stderr.txt"), stderr);
  fs.writeFileSync(
    path.join(captureDir, "case.json"),
    JSON.stringify(
      {
        case: caseName,
        tool: selected.decl.tool,
        version: pinVersion,
        pin_file: selected.decl.pin_file,
        argv,
        scenario: selected.c.name,
        exit_code: run.exitCode,
        files_written: [],
      },
      null,
      2,
    ) + "\n",
  );
  fs.writeFileSync(
    path.join(captureDir, "meta.json"),
    JSON.stringify(
      {
        capture_date: stamp.slice(0, 10),
        captured_at: new Date().toISOString(),
        capture_command: `recording-capture.ts --pin ${pinRel} --case ${caseName}`,
        identity_label: identity,
        normalization: {
          method: "one replacement map per run (token, account-id, home-path); volatile-token for diff",
          kinds: ["token", "account-id", "home-path", "volatile-token"],
        },
      },
      null,
      2,
    ) + "\n",
  );

  // Diff summary against the existing recording, normalized.
  const existing: CaseFile = JSON.parse(
    fs.readFileSync(path.join(caseDir, "case.json"), "utf-8"),
  ) as CaseFile;
  // The recorded name for each slot sits at the slot's argv position in the
  // existing recording.
  const recordedNames = (selected.c.resources ?? []).map((r) => {
    const i = selected.c.argv.indexOf(`{${r.slot}}`);
    return i >= 0 ? existing.argv[i] : "";
  });
  const diffLines: string[] = [];
  const same = (label: string, a: string, b: string): void => {
    diffLines.push(`${label}: ${a === b ? "MATCH" : "DIFFER"}`);
    if (a !== b) diffLines.push(`--- recorded ---\n${a}\n--- captured ---\n${b}\n--- end ---`);
  };
  diffLines.push(`exit_code: ${existing.exit_code === run.exitCode ? `MATCH (${run.exitCode})` : `DIFFER recorded=${existing.exit_code} captured=${run.exitCode}`}`);
  same(
    "stdout",
    normalize(fs.readFileSync(path.join(caseDir, "stdout.txt"), "utf-8"), recordedNames),
    normalize(stdout, Object.values(slots)),
  );
  same(
    "stderr",
    normalize(fs.readFileSync(path.join(caseDir, "stderr.txt"), "utf-8"), recordedNames),
    normalize(stderr, Object.values(slots)),
  );
  const diffText = diffLines.join("\n") + "\n";
  fs.writeFileSync(path.join(captureDir, "diff.txt"), diffText);
  print(`capture written to ${captureDir}`);
  print(diffText.trimEnd());

  if (parsed.replace) {
    for (const f of ["case.json", "stdout.txt", "stderr.txt", "meta.json"]) {
      fs.copyFileSync(path.join(captureDir, f), path.join(caseDir, f));
    }
    print(`replaced recording ${caseDir}`);
  }

  // Cleanup: declared cleanup_argv, then an authenticated absence read-back.
  const cleanupArgv = substitute(selected.c.cleanup_argv ?? [], slots);
  if (cleanupArgv.length > 0) {
    const cleanup = await spawnWrangler(wranglerBin, cleanupArgv, wranglerEnv);
    if (cleanup.exitCode !== 0) {
      print(`cleanup FAILED (owner ${identity}): ${cleanupArgv.join(" ")} exited ${cleanup.exitCode}`);
      throw new Error(
        `recording-capture: cleanup failed for ${Object.values(slots).join(", ")} (owner ${identity}): ${sanitize(cleanup.stderr).slice(0, 400)}`,
      );
    }
  }

  const buckets = await requestCf<{ buckets: Array<{ name: string }> }>({
    auth: { apiToken: token, baseUrl: "https://api.cloudflare.com/client/v4" },
    path: `/accounts/${accountId}/r2/buckets`,
    init: { method: "GET" },
    operation: `recording-capture absence read-back (${identity})`,
    dryRun: false,
    dryRunResult: { buckets: [] },
  });
  const leftovers = buckets.result.buckets.filter((b) =>
    Object.values(slots).includes(b.name) || b.name.startsWith(probePrefix),
  );
  if (leftovers.length > 0) {
    throw new Error(
      `recording-capture: absence read-back still lists ${leftovers.map((b) => b.name).join(", ")} (owner ${identity})`,
    );
  }
  print(`absence confirmed: no ${probePrefix} bucket remains (identity ${identity})`);
  return run.exitCode;
};

if (import.meta.main) {
  runCapture(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      process.stderr.write(`${(error as Error).message}\n`);
      process.exit(1);
    });
}
