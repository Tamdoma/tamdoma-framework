import { runTeardown } from "./teardown-core";

if (import.meta.main) {
  await runTeardown(process.argv[2]);
}

