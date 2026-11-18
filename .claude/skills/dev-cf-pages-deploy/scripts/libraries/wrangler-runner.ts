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

export const assertWranglerVersion = async (expected: string): Promise<void> => {
  const root = wranglerRoot();
  const probe = await resolveWrangler({ root, expected, env: { PATH: process.env.PATH } });
  if (probe.status === "missing") {
    halt("WRANGLER_NOT_INSTALLED", `project-local wrangler not found at ${probe.bin}; run bun install --frozen-lockfile --cwd ${root}`, "validation/preflight", { wrangler_bin: probe.bin });
  }
  if (probe.status === "failed") {
    halt("WRANGLER_VERSION_MISMATCH", redact(probe.stderr || `wrangler --version exited ${probe.exitCode}`), "validation/preflight", { exit_code: probe.exitCode });
  }
  if (probe.status === "mismatch") {
    halt("WRANGLER_VERSION_MISMATCH", `expected ${expected}, got ${probe.reported}; run bun install --frozen-lockfile --cwd ${root}`, "validation/preflight", { expected, actual: probe.reported });
  }
};
