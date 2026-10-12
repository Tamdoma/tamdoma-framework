#!/usr/bin/env bun

// Entry for plan D1: rebuild analysis inputs from raw CSVs on disk.
// Usage: rebuild-analysis-inputs.ts --manifest <run>/manifest.json [--record-pulled-at]

import { dirname } from "node:path";
import { RebuildRefusal, rebuild, writeTargetOutputs } from "./lib/pull-rebuild";

const parseArgs = (argv: string[]): { manifestPath: string; recordPulledAt: boolean } => {
  let manifestPath: string | undefined;
  let recordPulledAt = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--manifest") {
      const value = argv[index + 1];
      if (value === undefined) throw new RebuildRefusal("USAGE", "--manifest requires a value");
      if (manifestPath !== undefined) throw new RebuildRefusal("USAGE", "duplicate argument: --manifest");
      manifestPath = value;
      index += 1;
    } else if (arg === "--record-pulled-at") {
      recordPulledAt = true;
    } else {
      throw new RebuildRefusal("USAGE", `unexpected argument: ${arg}`);
    }
  }
  if (manifestPath === undefined) throw new RebuildRefusal("USAGE", "required: --manifest <path>");
  return { manifestPath, recordPulledAt };
};

const main = (): void => {
  const { manifestPath, recordPulledAt } = parseArgs(process.argv.slice(2));
  const result = rebuild(manifestPath, { recordPulledAt });
  writeTargetOutputs(dirname(manifestPath), result);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
};

try {
  main();
} catch (error) {
  if (error instanceof RebuildRefusal) {
    process.stderr.write(`${error.code}: ${error.detail}\n`);
    process.exit(1);
  }
  throw error;
}
