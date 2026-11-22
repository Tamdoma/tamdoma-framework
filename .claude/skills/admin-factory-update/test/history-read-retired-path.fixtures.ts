#!/usr/bin/env bun
import { existsSync } from "node:fs";
import path from "node:path";
import { cleanupPair, git, publishRelease, runRunnerWithGenesis, setupPair } from "./fixture-harness";

const consumerPath: string = "retired.txt";
const shippedPath: string = "\n" + consumerPath;
const content: string = "matching bytes\n";
const pair: ReturnType<typeof setupPair> = setupPair({
  frameworkUpdate: { [shippedPath]: content },
  consumerExtraFiles: { [shippedPath]: content, [consumerPath]: content },
});
try {
  git(pair.frameworkDir, ["rm", "-q", "--", shippedPath]);
  git(pair.frameworkDir, ["commit", "-qm", "Retire the shipped path"]);
  const incoming: string = publishRelease(pair.frameworkDir);
  const result: ReturnType<typeof runRunnerWithGenesis> = runRunnerWithGenesis(pair.consumerDir, [incoming], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("update failed: " + result.stdout + result.stderr);
  }
  if (!existsSync(path.join(pair.consumerDir, consumerPath))) {
    throw new Error("update removed the consumer-owned file");
  }
  if (existsSync(path.join(pair.consumerDir, shippedPath))) {
    throw new Error("update kept the retired shipped file");
  }
} finally {
  cleanupPair(pair);
}
