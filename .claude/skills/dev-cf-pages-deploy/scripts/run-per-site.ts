import { readJsonFile } from "./libraries/atomic-write";
import { runPerSiteDeploy } from "./deploy-core";
import { runShutdownDeploy } from "./shutdown-core";
import path from "path";

type HandoffPeek = { inputs?: { mode?: unknown } };

if (import.meta.main) {
  const handoffPath = path.resolve(process.argv[2]);
  const peeked = await readJsonFile<HandoffPeek>(handoffPath);
  if (peeked.inputs?.mode !== undefined) {
    await runShutdownDeploy(handoffPath);
  } else {
    await runPerSiteDeploy(handoffPath);
  }
}
