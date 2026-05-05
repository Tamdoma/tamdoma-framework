import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const files = (await readdir(testDir)).filter((file) => file.endsWith(".test.mjs")).sort();
let passed = 0;

for (const file of files) {
  const modulePath = path.join(testDir, file);
  const testModule = await import(modulePath);
  await testModule.run();
  passed += 1;
  console.log(`ok ${file}`);
}

console.log(`design-pick-from-pool harness passed ${passed} tests`);
