import { halt } from "./libraries/setup-halt-codes";
import { runSetup } from "./setup-core";

const handoffPath = Bun.argv[2];
if (handoffPath === undefined) halt("INVALID_HANDOFF", "missing handoff path", "validation/preflight");

await runSetup(handoffPath);
