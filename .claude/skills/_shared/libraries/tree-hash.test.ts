import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { treeHash } from "./tree-hash";

const roots: string[] = [];

const makeTree = (): string => {
  const root = mkdtempSync(join(tmpdir(), "tree-hash-test-"));
  roots.push(root);
  mkdirSync(join(root, "deep", "nested"), { recursive: true });
  writeFileSync(join(root, "index.html"), "<html>a</html>");
  writeFileSync(join(root, "deep", "page.html"), "<html>b</html>");
  writeFileSync(join(root, "deep", "nested", "asset.bin"), Buffer.from([0, 1, 2, 255]));
  writeFileSync(join(root, "debug.log"), "noise");
  return root;
};

afterAll(() => {
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("same dist at two absolute paths hashes equal", async () => {
  const first = makeTree();
  const second = makeTree();
  expect(first).not.toBe(second);
  expect(await treeHash(first, [])).toBe(await treeHash(second, []));
});

test("exclusions remove matching files from the digest", async () => {
  const first = makeTree();
  const second = makeTree();
  rmSync(join(second, "debug.log"));
  expect(await treeHash(first, ["debug.log"])).toBe(await treeHash(second, []));
  expect(await treeHash(first, [])).not.toBe(await treeHash(second, []));
});
