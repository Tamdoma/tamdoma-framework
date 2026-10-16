import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { replay } from "./fake-runner";
import type { ReplayResult } from "../../../_shared/scripts/recording-replay";

const storeDir: string = process.argv[2];
const args: string[] = process.argv.slice(3);

const answer = (): ReplayResult => {
  if (args[0] === "r2" && args[1] === "object" && args[2] === "get") {
    const stored: string = path.join(storeDir, args[3]);
    return existsSync(stored)
      ? replay(args, { case: "p3-r2-object-get", fileContents: { "files/object": readFileSync(stored, "utf8") } })
      : replay(args, { case: "p3-r2-object-get-absent" });
  }
  const result: ReplayResult = replay(args);
  if (result.exit_code === 0 && args[0] === "r2" && args[1] === "object" && args[2] === "put") {
    const stored: string = path.join(storeDir, args[3]);
    mkdirSync(path.dirname(stored), { recursive: true });
    copyFileSync(args[args.indexOf("--file") + 1], stored);
  }
  return result;
};

const result: ReplayResult = answer();
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exit(result.exit_code);
