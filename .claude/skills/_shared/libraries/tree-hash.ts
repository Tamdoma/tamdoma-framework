import { createHash } from "crypto";
import { readdirSync, readFileSync } from "fs";
import { readdir, readFile, stat } from "fs/promises";
import path from "path";

const toPosix = (value: string): string => value.split(path.sep).join("/");

const excluded = (relativePath: string, exclusions: string[]): boolean =>
  exclusions.some((pattern) => {
    if (pattern.endsWith("*")) return relativePath.startsWith(pattern.slice(0, -1));
    if (pattern.includes("*")) {
      const [prefix, suffix] = pattern.split("*", 2);
      return relativePath.startsWith(prefix) && relativePath.endsWith(suffix);
    }
    return relativePath === pattern || relativePath.endsWith(`/${pattern}`);
  });

export const listFiles = async (rootPath: string, exclusions: string[]): Promise<string[]> => {
  const visit = async (dirPath: string): Promise<string[]> => {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const nested = await Promise.all(entries.map(async (entry): Promise<string[]> => {
      const absolutePath = path.join(dirPath, entry.name);
      const relativePath = toPosix(path.relative(rootPath, absolutePath));
      if (excluded(relativePath, exclusions)) return [];
      if (entry.isDirectory()) return visit(absolutePath);
      if (entry.isFile()) return [absolutePath];
      return [];
    }));
    return nested.flat();
  };

  return (await visit(rootPath)).sort((left, right) => toPosix(path.relative(rootPath, left)).localeCompare(toPosix(path.relative(rootPath, right))));
};

export const treeHash = async (distPath: string, exclusions: string[]): Promise<string> => {
  const files = await listFiles(distPath, exclusions);
  const chunks = await Promise.all(files.map(async (filePath): Promise<string> => {
    const bytes = await readFile(filePath);
    const digest = createHash("sha256").update(bytes).digest("hex");
    return `${toPosix(path.relative(distPath, filePath))}\u0000${digest}`;
  }));
  return hashChunks(chunks);
};

// Synchronous twin for sync callers (the status-report gather path); the byte
// format must stay identical to treeHash.
export const listFilesSync = (rootPath: string, exclusions: string[]): string[] => {
  const visit = (dirPath: string): string[] =>
    readdirSync(dirPath, { withFileTypes: true }).flatMap((entry) => {
      const absolutePath = path.join(dirPath, entry.name);
      const relativePath = toPosix(path.relative(rootPath, absolutePath));
      if (excluded(relativePath, exclusions)) return [];
      if (entry.isDirectory()) return visit(absolutePath);
      if (entry.isFile()) return [absolutePath];
      return [];
    });
  return visit(rootPath).sort((left, right) => toPosix(path.relative(rootPath, left)).localeCompare(toPosix(path.relative(rootPath, right))));
};

export const treeHashSync = (distPath: string, exclusions: string[]): string =>
  hashChunks(listFilesSync(distPath, exclusions).map((filePath): string => {
    const digest = createHash("sha256").update(readFileSync(filePath)).digest("hex");
    return `${toPosix(path.relative(distPath, filePath))}\u0000${digest}`;
  }));

const hashChunks = (chunks: string[]): string =>
  createHash("sha256").update(chunks.join("\n")).digest("hex");

export const directoryExists = async (targetPath: string): Promise<boolean> =>
  stat(targetPath).then((value) => value.isDirectory());
