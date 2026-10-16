import path from "node:path";
import type { WranglerInvocation } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { DeployHalt, type HaltCode } from "../../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import { replayRecording, type ReplayResult } from "../../../_shared/scripts/recording-replay";

export const EMDASH_PIN = path.resolve(
  import.meta.dir,
  "..",
  "..",
  "..",
  "dev-cf-workers-deploy",
  "data",
  "wrangler-emdash-version.txt",
);

export type FakeRunner = WranglerRunner & { calls: string[][] };

export type ReplayOptions = {
  case?: string;
  fileContents?: Record<string, string>;
  mutate?: (result: ReplayResult) => ReplayResult;
};

// Every Wrangler answer starts from the emdash/ recording for that argv.
// `case` selects the scenario where several share one argv pattern;
// `fileContents` supplies the test world's bytes for file-writing cases and
// `mutate` is the only sanctioned fault injection: it edits the returned
// result in the test, never the recording files.
export const replay = (args: string[], options: ReplayOptions = {}): ReplayResult => {
  const result = replayRecording({ pinFile: EMDASH_PIN, argv: args, case: options.case, fileContents: options.fileContents });
  return options.mutate?.(result) ?? result;
};

const EXPORT_OUTPUT_PLACEHOLDER = "[d1 export output discarded]";

export type FakeRunnerOptions = {
  respond: (args: string[]) => ReplayResult | Promise<ReplayResult>;
  projectRoot?: string;
};

const record = (args: string[], result: ReplayResult): WranglerInvocation => ({
  args,
  exit_code: result.exit_code,
  stdout: result.stdout,
  stderr: result.stderr,
  env_vars_used: [],
  duration_seconds: 0,
  retry_index: 0,
});

// Mirrors the real runner's contract: a non-zero exit halts with the caller's
// failure code and the combined recorded streams. File-writing cases place
// their recorded (or fileContents-overridden) bytes at the argv destination
// inside replay(), so get --file and export --output need no extra work here.
export const fakeRunner = ({ respond }: FakeRunnerOptions): FakeRunner => {
  const invocations: WranglerInvocation[] = [];
  const calls: string[][] = [];
  const run = async (args: string[], phase: string, failureCode: HaltCode): Promise<ReplayResult> => {
    calls.push(args);
    const result = await respond(args);
    invocations.push(record(args, result));
    if (result.exit_code !== 0) {
      throw new DeployHalt(failureCode, `${result.stderr}\n${result.stdout}`, phase, { exit_code: result.exit_code });
    }
    return result;
  };
  return {
    invocations,
    calls,
    json: async <T>(args: string[], phase = "test", failureCode: HaltCode = "WORKER_ESTABLISH_FAILED"): Promise<T> =>
      JSON.parse((await run(args, phase, failureCode)).stdout || "{}") as T,
    text: async (args: string[], phase = "test", failureCode: HaltCode = "WORKER_ESTABLISH_FAILED"): Promise<string> =>
      (await run(args, phase, failureCode)).stdout,
    secretPut: async () => undefined,
    exportToFile: async (args: string[], outputPath: string): Promise<void> => {
      void outputPath;
      calls.push(args);
      const result = await respond(args);
      // The real runner never records the export stream; it can carry presigned URLs.
      invocations.push({ ...record(args, result), stdout: EXPORT_OUTPUT_PLACEHOLDER, stderr: EXPORT_OUTPUT_PLACEHOLDER });
      if (result.exit_code !== 0) {
        throw new DeployHalt("EMDASH_RESOURCE_CREATE_FAILED", `${result.stderr}\n${result.stdout}`, "bring_up/d1-export", { exit_code: result.exit_code });
      }
    },
  };
};
