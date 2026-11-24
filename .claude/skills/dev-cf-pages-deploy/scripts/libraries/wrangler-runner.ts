import { spawnSync } from "child_process";
import { existsSync, rmSync } from "fs";
import path from "path";
import { ResolvedCloudflareAccount, WranglerInvocation } from "./contracts";
import { HaltCode, halt } from "./halt-codes";
import { redact } from "../../../_shared/libraries/secret-env";
import { resolveWrangler, wranglerBin, wranglerRoot } from "../../../_shared/libraries/wrangler-bin";

export type WranglerRunner = {
  invocations: WranglerInvocation[];
  json<T>(args: string[], phase: string, failureCode?: HaltCode): Promise<T>;
  text(args: string[], phase: string, failureCode?: HaltCode, retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number }): Promise<string>;
};

const quotaExhausted = (value: string): boolean =>
  /quota|too many pages projects|project limit/i.test(value);

// Every wrangler spawn resolves the pinned binary at
// <repoRoot>/.claude/tools/pages-wrangler/node_modules/.bin/wrangler; PATH is
// never consulted for the binary itself (dry run does not touch the
// filesystem at all).
export const createWranglerRunner = (account: ResolvedCloudflareAccount, dryRun: boolean): WranglerRunner => {
  const invocations: WranglerInvocation[] = [];
  const envVarsUsed = ["PATH", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];
  const runOnce = async (args: string[], retryIndex: number): Promise<{ invocation: WranglerInvocation; rawStdout: string }> => {
    if (dryRun) {
      const invocation = { args, exit_code: 0, stdout: "{}", stderr: "", env_vars_used: envVarsUsed, duration_seconds: 0, retry_index: retryIndex };
      invocations.push(invocation);
      return { invocation, rawStdout: "{}" };
    }
    const started = performance.now();
    const proc = Bun.spawn({
      cmd: [wranglerBin(wranglerRoot()), ...args],
      env: {
        PATH: process.env.PATH,
        CLOUDFLARE_API_TOKEN: account.resolved_api_token,
        CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id,
      },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    const invocation = {
      args,
      exit_code: exitCode,
      stdout: redact(stdout),
      stderr: redact(stderr),
      env_vars_used: envVarsUsed,
      duration_seconds: Math.max(0, (performance.now() - started) / 1000),
      retry_index: retryIndex,
    };
    invocations.push(invocation);
    return { invocation, rawStdout: stdout };
  };
  const run = async (
    args: string[],
    phase: string,
    failureCode: HaltCode,
    retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number },
  ): Promise<{ invocation: WranglerInvocation; rawStdout: string }> => {
    const attempts = retry ? retry.retries + 1 : 1;
    let last: { invocation: WranglerInvocation; rawStdout: string } | null = null;
    for (let retryIndex = 0; retryIndex < attempts; retryIndex += 1) {
      last = await runOnce(args, retryIndex);
      if (last.invocation.exit_code === 0) return last;
      const output = `${last.invocation.stderr}\n${last.invocation.stdout}`;
      if (quotaExhausted(output)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", output, phase, { exit_code: last.invocation.exit_code });
      if (!retry || retryIndex === attempts - 1) halt(failureCode, output, phase, { exit_code: last.invocation.exit_code });
      const retryConfig = retry!;
      await Bun.sleep(Math.min(retryConfig.initialBackoffSeconds * 2 ** retryIndex, retryConfig.maxBackoffSeconds) * 1000);
    }
    if (last === null) halt(failureCode, "wrangler did not run", phase);
    if (last === null) throw new Error("unreachable");
    return last;
  };

  return {
    invocations,
    async json<T>(args: string[], phase: string, failureCode: HaltCode = "WRANGLER_PROJECT_FAILED"): Promise<T> {
      const { rawStdout } = await run(args, phase, failureCode);
      return JSON.parse(rawStdout || "{}") as T;
    },
    async text(
      args: string[],
      phase: string,
      failureCode: HaltCode = "WRANGLER_PROJECT_FAILED",
      retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number },
    ): Promise<string> {
      return (await run(args, phase, failureCode, retry)).rawStdout;
    },
  };
};

export const parseWranglerVersion = (stdout: string): string => {
  const match = stdout.match(/\b(\d+\.\d+\.\d+)\b/);
  return match?.[1] ?? stdout.trim();
};

export type WranglerInstallResult = { exitCode: number; output: string };
export type WranglerInstaller = (root: string) => WranglerInstallResult | Promise<WranglerInstallResult>;

// The pinned tool folder self-installs from its own package.json and
// bun.lock: node_modules is rebuilt from the lock every install, and a
// failed install removes it again so the next probe still sees it missing.
// The spawn inherits the process environment (no env key) so proxy and
// registry variables reach it.
const installWranglerTool = (root: string): WranglerInstallResult => {
  const nm = path.join(root, "node_modules");
  try {
    rmSync(nm, { recursive: true, force: true });
  } catch (error) {
    return { exitCode: 1, output: error instanceof Error ? error.message : String(error) };
  }
  const result = spawnSync(process.execPath, ["install", "--frozen-lockfile", "--cwd", root], { encoding: "utf8" });
  if (result.error !== undefined || result.status !== 0) {
    try {
      rmSync(nm, { recursive: true, force: true });
    } catch (error) {
      const removal = error instanceof Error ? error.message : String(error);
      return { exitCode: result.status ?? 1, output: (result.stdout ?? "") + (result.stderr ?? "") + removal };
    }
  }
  return { exitCode: result.status ?? 1, output: (result.stdout ?? "") + (result.stderr ?? "") };
};

export const assertWranglerVersion = async (expected: string, install: WranglerInstaller = installWranglerTool): Promise<void> => {
  const root = wranglerRoot();
  let probe = await resolveWrangler({ root, expected, env: { PATH: process.env.PATH } });
  if (probe.status !== "ok") {
    const manifest = path.join(root, "package.json");
    if (!existsSync(manifest)) {
      if (probe.status === "missing") {
        halt("WRANGLER_NOT_INSTALLED", `project-local wrangler not found at ${probe.bin}; no ${manifest} to install from`, "validation/preflight", { wrangler_bin: probe.bin });
      }
      if (probe.status === "failed") {
        halt("WRANGLER_VERSION_MISMATCH", `${redact(probe.stderr || `wrangler --version exited ${probe.exitCode}`)}; no ${manifest} to install from`, "validation/preflight", { exit_code: probe.exitCode });
      }
      halt("WRANGLER_VERSION_MISMATCH", `expected ${expected}, got ${probe.reported}; no ${manifest} to install from`, "validation/preflight", { expected, actual: probe.reported });
    }
    console.log(`installing wrangler ${expected} into ${root}`);
    const installResult = await install(root);
    const installed = redact(installResult.output);
    probe = await resolveWrangler({ root, expected, env: { PATH: process.env.PATH } });
    if (probe.status === "missing") {
      halt("WRANGLER_NOT_INSTALLED", `expected wrangler ${expected}; no version reported; project-local wrangler not found at ${probe.bin} after self-install; ${installed}; run bun install --frozen-lockfile --cwd ${root}`, "validation/preflight", { wrangler_bin: probe.bin, expected, actual: null });
    }
    if (probe.status === "failed") {
      halt("WRANGLER_VERSION_MISMATCH", `expected wrangler ${expected}; no version reported; ${redact(probe.stderr || `wrangler --version exited ${probe.exitCode}`)}; ${installed}; run bun install --frozen-lockfile --cwd ${root}`, "validation/preflight", { exit_code: probe.exitCode, expected, actual: null });
    }
    if (probe.status === "mismatch") {
      halt("WRANGLER_VERSION_MISMATCH", `expected ${expected}, got ${probe.reported} after self-install; ${installed}; run bun install --frozen-lockfile --cwd ${root}`, "validation/preflight", { expected, actual: probe.reported });
    }
  }
};
