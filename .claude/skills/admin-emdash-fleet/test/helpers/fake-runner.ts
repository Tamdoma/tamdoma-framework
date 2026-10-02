import { writeFileSync } from "node:fs";
import path from "node:path";
import type { WranglerInvocation } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type { WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";

const EXPORT_OUTPUT_PLACEHOLDER = "[d1 export output discarded]";

export type FakeRunner = WranglerRunner & { calls: string[][] };

export type FakeRunnerOptions = {
  respond: (args: string[]) => string | Promise<string>;
  exportBody?: string;
  projectRoot?: string;
};

const record = (args: string[], stdout: string): WranglerInvocation => ({
  args,
  exit_code: 0,
  stdout,
  stderr: "",
  env_vars_used: [],
  duration_seconds: 0,
  retry_index: 0,
});

export const fakeRunner = ({ respond, exportBody = "", projectRoot = process.cwd() }: FakeRunnerOptions): FakeRunner => {
  const invocations: WranglerInvocation[] = [];
  const calls: string[][] = [];
  const run = async (args: string[]): Promise<string> => {
    calls.push(args);
    const stdout = await respond(args);
    invocations.push(record(args, stdout));
    return stdout;
  };
  return {
    invocations,
    calls,
    json: async <T>(args: string[]): Promise<T> => JSON.parse(await run(args)) as T,
    text: (args: string[]) => run(args),
    secretPut: async () => undefined,
    exportToFile: async (args: string[], outputPath: string): Promise<void> => {
      calls.push(args);
      invocations.push(record(args, EXPORT_OUTPUT_PLACEHOLDER));
      writeFileSync(path.resolve(projectRoot, outputPath), exportBody);
    },
  };
};
