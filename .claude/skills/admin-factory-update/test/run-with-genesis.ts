#!/usr/bin/env bun
// Test-only runner entry (plan D6): runs the same exported updater with a
// caller-chosen genesis so synthetic fixture chains can walk provenance.
// Production genesis stays fixed in the runner; bun run framework:update
// invokes run-factory-update.ts only and cannot reach this entry.
import { runUpdateWithGenesis } from "../scripts/run-factory-update";

const NL: string = String.fromCharCode(10);
const USAGE: string = "usage: run-with-genesis.ts --genesis <sha> [--check] [--overwrite] [<ref>]";

const main = (): void => {
  const argv: string[] = process.argv.slice(2);
  const genesisIdx: number = argv.indexOf("--genesis");
  const genesis: string | undefined = genesisIdx === -1 ? undefined : argv[genesisIdx + 1];
  if (genesis === undefined || !/^[0-9a-f]{40}$/.test(genesis)) {
    process.stderr.write(USAGE + NL);
    process.exit(1);
  }
  // runUpdateWithGenesis parses process.argv.slice(2) itself: rewrite argv
  // with --genesis <sha> stripped and pass the remaining args through.
  const rest: string[] = argv.slice(0, genesisIdx).concat(argv.slice(genesisIdx + 2));
  process.argv = [process.argv[0], process.argv[1], ...rest];
  runUpdateWithGenesis(genesis);
};

try {
  main();
} catch (error) {
  const message: string = error instanceof Error ? error.message : String(error);
  process.stdout.write("Error: " + message + NL);
  process.stderr.write("Error: " + message + NL);
  process.exit(1);
}
