import { existsSync } from "node:fs";
import path from "node:path";
import { ResolvedCloudflareAccount, WranglerInvocation } from "./contracts";
import { HaltCode, halt } from "./halt-codes";
import { readSecret, redact } from "../../../_shared/libraries/secret-env";

export type WranglerRunner = {
  invocations: WranglerInvocation[];
  json<T>(args: string[], phase: string, failureCode?: HaltCode): Promise<T>;
  text(args: string[], phase: string, failureCode?: HaltCode, retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number }): Promise<string>;
  secretPut(name: string, envName: string): Promise<void>;
  exportToFile(args: string[], outputPath: string): Promise<void>;
};

const EXPORT_OUTPUT_PLACEHOLDER = "[d1 export output discarded]";

const quotaExhausted = (value: string): boolean =>
  /quota|too many workers|worker limit|script limit/i.test(value);

const wranglerBinPath = (projectRoot: string): string =>
  path.join(projectRoot, "node_modules", ".bin", "wrangler");

export const createWranglerRunner = (account: ResolvedCloudflareAccount, dryRun: boolean, projectRoot: string): WranglerRunner => {
  const invocations: WranglerInvocation[] = [];
  const envVarsUsed = ["PATH", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];
  const spawnOnce = async (
    args: string[],
    phase: string,
    retryIndex: number,
    input?: Blob,
    exportOutputPath?: string,
  ): Promise<{ invocation: WranglerInvocation; rawStdout: string }> => {
    const wranglerBin = wranglerBinPath(projectRoot);
    if (!existsSync(wranglerBin)) {
      halt("WRANGLER_NOT_INSTALLED", `project-local wrangler not found at ${wranglerBin}; add wrangler to the project devDependencies and install`, phase, { wrangler_bin: wranglerBin });
    }
    const started = performance.now();
    const proc = Bun.spawn({
      cmd: [wranglerBin, ...args],
      cwd: projectRoot,
      env: {
        PATH: process.env.PATH,
        CLOUDFLARE_API_TOKEN: account.resolved_api_token,
        CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id,
      },
      stdin: input,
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
      stdout: exportOutputPath !== undefined ? EXPORT_OUTPUT_PLACEHOLDER : redact(stdout),
      stderr: exportOutputPath !== undefined ? EXPORT_OUTPUT_PLACEHOLDER : redact(stderr),
      env_vars_used: envVarsUsed,
      duration_seconds: Math.max(0, (performance.now() - started) / 1000),
      retry_index: retryIndex,
    };
    invocations.push(invocation);
    return { invocation, rawStdout: stdout };
  };
  const runOnce = async (
    args: string[],
    phase: string,
    retryIndex: number,
    input?: Blob,
    exportOutputPath?: string,
  ): Promise<{ invocation: WranglerInvocation; rawStdout: string }> => {
    if (dryRun) {
      const invocation = {
        args,
        exit_code: 0,
        stdout: exportOutputPath !== undefined ? EXPORT_OUTPUT_PLACEHOLDER : "{}",
        stderr: exportOutputPath !== undefined ? EXPORT_OUTPUT_PLACEHOLDER : "",
        env_vars_used: envVarsUsed,
        duration_seconds: 0,
        retry_index: retryIndex,
      };
      invocations.push(invocation);
      return { invocation, rawStdout: "{}" };
    }
    return spawnOnce(args, phase, retryIndex, input, exportOutputPath);
  };
  const run = async (
    args: string[],
    phase: string,
    failureCode: HaltCode,
    retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number },
    input?: Blob,
    exportOutputPath?: string,
  ): Promise<{ invocation: WranglerInvocation; rawStdout: string }> => {
    const attempts = retry ? retry.retries + 1 : 1;
    let last: { invocation: WranglerInvocation; rawStdout: string } | null = null;
    for (let retryIndex = 0; retryIndex < attempts; retryIndex += 1) {
      last = await runOnce(args, phase, retryIndex, input, exportOutputPath);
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
    async json<T>(args: string[], phase: string, failureCode: HaltCode = "WORKER_ESTABLISH_FAILED"): Promise<T> {
      const { rawStdout } = await run(args, phase, failureCode);
      return JSON.parse(rawStdout || "{}") as T;
    },
    async text(
      args: string[],
      phase: string,
      failureCode: HaltCode = "WORKER_ESTABLISH_FAILED",
      retry?: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number },
    ): Promise<string> {
      return (await run(args, phase, failureCode, retry)).rawStdout;
    },
    async secretPut(name: string, envName: string): Promise<void> {
      const secret = readSecret(envName);
      if (!secret.ok) {
        halt("EMDASH_SECRET_ENV_MISSING", `${envName} must be set so the secret value can be piped to wrangler`, "bring_up/secrets", { env_var: envName });
      }
      await run(["secret", "put", name], "bring_up/secrets", "EMDASH_RESOURCE_CREATE_FAILED", undefined, new Blob([secret.value]));
    },
    async exportToFile(args: string[], outputPath: string): Promise<void> {
      await run(args, "bring_up/d1-export", "EMDASH_RESOURCE_CREATE_FAILED", undefined, undefined, outputPath);
      if (!dryRun && !existsSync(path.resolve(projectRoot, outputPath))) {
        halt("EMDASH_RESOURCE_CREATE_FAILED", "wrangler export produced no output file", "bring_up/d1-export", { output_path: outputPath });
      }
    },
  };
};

export const parseWranglerVersion = (stdout: string): string => {
  const match = stdout.match(/\b(\d+\.\d+\.\d+)\b/);
  return match?.[1] ?? stdout.trim();
};

export const assertWranglerVersion = async (expected: string, projectRoot: string): Promise<void> => {
  const wranglerBin = wranglerBinPath(projectRoot);
  if (!existsSync(wranglerBin)) {
    halt("WRANGLER_NOT_INSTALLED", `project-local wrangler not found at ${wranglerBin}; add wrangler to the project devDependencies and install`, "validation/preflight", { wrangler_bin: wranglerBin });
  }
  const proc = Bun.spawn({ cmd: [wranglerBin, "--version"], cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) halt("WRANGLER_VERSION_MISMATCH", redact(stderr || stdout), "validation/preflight", { exit_code: exitCode });
  const actual = parseWranglerVersion(stdout);
  if (actual !== expected) halt("WRANGLER_VERSION_MISMATCH", `expected ${expected}, got ${actual}`, "validation/preflight", { expected, actual });
};
