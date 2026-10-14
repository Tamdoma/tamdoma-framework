#!/usr/bin/env bun

// Entry for plan D1/D2/D3: diff the current run against the promoted prior
// pack. Usage: diff-vs-prior-run.ts --manifest <run>/manifest.json
// Writes <run>/analysis/diff.json atomically and prints the same RunDiff on
// stdout.

import { join } from "node:path";
import { writeJsonAtomic } from "./lib/pull-rebuild";
import { DiffRefusal, diffRunRoot, diffVsPriorRun } from "./lib/run-diff";

const parseArgs = (argv: string[]): { manifestPath: string } => {
  let manifestPath: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--manifest") {
      const value = argv[index + 1];
      if (value === undefined) throw new DiffRefusal("USAGE", "--manifest requires a value");
      if (manifestPath !== undefined) throw new DiffRefusal("USAGE", "duplicate argument: --manifest");
      manifestPath = value;
      index += 1;
    } else {
      throw new DiffRefusal("USAGE", `unexpected argument: ${arg}`);
    }
  }
  if (manifestPath === undefined) throw new DiffRefusal("USAGE", "required: --manifest <path>");
  return { manifestPath };
};

const main = (): void => {
  const { manifestPath } = parseArgs(process.argv.slice(2));
  const diff = diffVsPriorRun(manifestPath);
  writeJsonAtomic(join(diffRunRoot(manifestPath), "analysis", "diff.json"), diff);
  process.stdout.write(`${JSON.stringify(diff, null, 2)}\n`);
};

try {
  main();
} catch (error) {
  if (error instanceof DiffRefusal) {
    process.stderr.write(`${error.code}: ${error.detail}\n`);
    process.exit(1);
  }
  throw error;
}
