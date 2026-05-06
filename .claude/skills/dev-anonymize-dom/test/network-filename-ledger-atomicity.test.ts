import { expect, test } from "bun:test";
import { rm, readFile } from "fs/promises";
import path from "path";
import { readAndAppendLedger } from "../libraries/atomic-ledger";

const workerCode = `
const { pathToFileURL } = await import("url");
const { readAndAppendLedger } = await import(pathToFileURL(process.argv[1]).href);
const ledgerPath = process.argv[2];
const worker = process.argv[3];
for (let round = 0; round < 3; round += 1) {
  await readAndAppendLedger(ledgerPath, [\`\${worker}-\${round}.css\`, \`\${worker}-\${round}.js\`]);
}
`;

test("parallel ledger subprocess appends are atomic and lossless", async () => {
  const ledgerPath = path.join(".temp", "dev-anonymize-dom-tests", `ledger-atomic-${process.pid}-${Date.now()}`, "ledger.json");
  const workerModulePath = path.resolve(import.meta.dir, "../libraries/atomic-ledger.ts");
  await rm(path.dirname(ledgerPath), { recursive: true, force: true });
  const subprocesses = [0, 1, 2, 3].map((index) => Bun.spawn(["bun", "-e", workerCode, workerModulePath, ledgerPath, `worker-${index}`], { stdout: "pipe", stderr: "pipe" }));
  const stderrReads = subprocesses.map((subprocess) => new Response(subprocess.stderr).text());
  const parseAttempts: boolean[] = [];
  while (subprocesses.some((subprocess) => subprocess.exitCode === null)) {
    await readFile(ledgerPath, "utf8")
      .then((content) => {
        JSON.parse(content);
        parseAttempts.push(true);
      })
      .catch(() => undefined);
    await Bun.sleep(10);
  }
  const workerResults = await Promise.all(subprocesses.map(async (subprocess, index) => ({
    index,
    exitCode: await subprocess.exited,
    stderr: await stderrReads[index],
  })));
  expect(workerResults.filter((result) => result.exitCode !== 0)).toEqual([]);
  const ledger = JSON.parse(await readFile(ledgerPath, "utf8")) as { filenames: string[] };
  expect(ledger.filenames).toHaveLength(24);
  expect(parseAttempts.every(Boolean)).toBe(true);
  await expect(readAndAppendLedger(ledgerPath, ["worker-1-1.css"])).rejects.toThrow("NETWORK_FILENAME_COLLISION");
});
