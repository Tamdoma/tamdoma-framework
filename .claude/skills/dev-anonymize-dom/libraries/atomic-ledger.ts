import { mkdir, open, readFile, rename, rm, writeFile } from "fs/promises";
import path from "path";
import { haltCollision } from "./halt";

export const LEDGER_LOCK_TIMEOUT_SECONDS = 30;

type Ledger = {
  filenames: string[];
};

const readLedger = async (ledgerPath: string): Promise<Ledger> =>
  readFile(ledgerPath, "utf8")
    .then((content) => JSON.parse(content) as Ledger)
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return { filenames: [] };
      throw error;
    });

const acquireLock = async (lockPath: string): Promise<() => Promise<void>> => {
  const startedAt = Date.now();
  while (Date.now() - startedAt < LEDGER_LOCK_TIMEOUT_SECONDS * 1000) {
    try {
      const handle = await open(lockPath, "wx");
      await handle.close();
      return async (): Promise<void> => {
        await rm(lockPath, { force: true });
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "EEXIST") throw error;
      await Bun.sleep(25);
    }
  }
  throw new Error("LEDGER_LOCK_TIMEOUT");
};

export const readAndAppendLedger = async (ledgerPath: string, ownFilenames: string[]): Promise<Ledger> => {
  await mkdir(path.dirname(ledgerPath), { recursive: true });
  const lockPath = `${ledgerPath}.lock`;
  const release = await acquireLock(lockPath);
  try {
    const current = await readLedger(ledgerPath);
    const currentSet = new Set(current.filenames);
    const collision = ownFilenames.find((filename) => currentSet.has(filename));
    if (collision) haltCollision(collision);

    const merged = { filenames: [...current.filenames, ...ownFilenames].sort() };
    const tempPath = `${ledgerPath}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tempPath, `${JSON.stringify(merged, null, 2)}\n`);
    const handle = await open(tempPath, "r+");
    await handle.sync();
    await handle.close();
    await rename(tempPath, ledgerPath);
    return merged;
  } finally {
    await release();
  }
};
