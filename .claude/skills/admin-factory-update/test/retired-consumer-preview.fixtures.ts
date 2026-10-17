#!/usr/bin/env bun
import {
  assertTreeUnchanged,
  cleanupPair,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const pair: ReturnType<typeof setupPair> = setupPair({
  marker: "release",
  frameworkBase: { "shared/retired.md": "shipped\n" },
  frameworkUpdate: { "shared/retired.md": null },
  consumerExtraFiles: {
    "shared/retired.md": "consumer edited\n",
    "consumer-only/note.md": "consumer authored\n",
  },
});
try {
  const before: ReturnType<typeof snapshotInventory> = snapshotInventory(pair.consumerDir);
  const result: ReturnType<typeof runRunnerWithGenesis> = runRunnerWithGenesis(pair.consumerDir, ["--check"], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("preview failed: " + result.exitCode + " stdout=" + result.stdout + " stderr=" + result.stderr);
  }
  const lines: string[] = result.stdout.split("\n");
  if (!lines.includes("unresolved-retired: shared/retired.md")) {
    throw new Error("edited shipped path missing from preview: " + result.stdout);
  }
  if (lines.some((line: string): boolean => line.includes("consumer-only/note.md"))) {
    throw new Error("never-shipped consumer path classified as retired: " + result.stdout);
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
} finally {
  cleanupPair(pair);
}
process.stdout.write("retired-consumer-preview-ok\n");
