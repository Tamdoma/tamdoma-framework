import { treeHash } from "../../../_shared/libraries/tree-hash";

export const idempotencySnapshot = async (distPath: string): Promise<string> =>
  treeHash(distPath, [".DS_Store", ".git*", "_anonymizer_*"]);
