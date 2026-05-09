import { createHash } from "crypto";
import { readdir, readFile, stat } from "fs/promises";
import path from "path";

const listFiles = async (root: string): Promise<string[]> => {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listFiles(fullPath);
    if (entry.isFile()) return [fullPath];
    return [];
  }));
  return nested.flat().sort((left, right) => left.localeCompare(right));
};

const isExcluded = (relativePath: string, exclusions: string[]): boolean =>
  exclusions.some((exclusion) => {
    if (exclusion.endsWith("*")) return relativePath.startsWith(exclusion.slice(0, -1));
    return relativePath === exclusion || relativePath.startsWith(`${exclusion}/`);
  });

export const treeHash = async (root: string, exclusions: string[] = []): Promise<string> => {
  await stat(root);
  const hash = createHash("sha256");
  for (const filePath of await listFiles(root)) {
    const relative = path.relative(root, filePath).replace(/\\/g, "/");
    if (isExcluded(relative, exclusions)) continue;
    hash.update(relative);
    hash.update("\0");
    hash.update(await readFile(filePath));
    hash.update("\0");
  }
  return hash.digest("hex");
};
