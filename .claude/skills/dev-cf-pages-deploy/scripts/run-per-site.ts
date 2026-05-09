import { runPerSiteDeploy } from "./deploy-core";
import path from "path";

if (import.meta.main) {
  await runPerSiteDeploy(path.resolve(process.argv[2]));
}
