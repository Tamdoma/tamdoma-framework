import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, mkdirSync as ensureDir } from "node:fs";
import { dirname, join } from "node:path";
import { IndexerHalt } from "./indexer-transport";

export type Indexer = "prime" | "monkey";
export type BatchState = "quoted" | "sent" | "confirmed" | "superseded";

export type IndexingBatch = {
  id: string;
  indexer: Indexer;
  state: BatchState;
  urls: string[];
  quote_id: string;
  balance_before: number | null;
  projectId?: string;
  tracking_ids?: string[];
  operator_confirmed?: boolean;
};

export type IndexingRecord = {
  current_quote_id: string | null;
  direct: boolean;
  batches: IndexingBatch[];
};

const recordSummary = { method: "GET" as const, path: "/record" };

const unparseable = (detail: string): IndexerHalt => new IndexerHalt("RECORD_UNPARSEABLE", null, detail, recordSummary);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const parseBatch = (value: unknown): IndexingBatch => {
  if (!isRecord(value)) throw unparseable("batch is not an object");
  const { id, indexer, state, urls, quote_id, balance_before, projectId, tracking_ids, operator_confirmed } = value;
  if (typeof id !== "string" || id.length === 0) throw unparseable("batch.id missing");
  if (indexer !== "prime" && indexer !== "monkey") throw unparseable(`batch ${id}: indexer invalid`);
  if (state !== "quoted" && state !== "sent" && state !== "confirmed" && state !== "superseded") throw unparseable(`batch ${id}: state invalid`);
  if (!Array.isArray(urls) || !urls.every((url): url is string => typeof url === "string")) throw unparseable(`batch ${id}: urls invalid`);
  if (typeof quote_id !== "string" || quote_id.length === 0) throw unparseable(`batch ${id}: quote_id missing`);
  if (balance_before !== null && balance_before !== undefined && typeof balance_before !== "number") throw unparseable(`batch ${id}: balance_before invalid`);
  if (projectId !== undefined && typeof projectId !== "string") throw unparseable(`batch ${id}: projectId invalid`);
  if (tracking_ids !== undefined && (!Array.isArray(tracking_ids) || !tracking_ids.every((entry): entry is string => typeof entry === "string"))) throw unparseable(`batch ${id}: tracking_ids invalid`);
  if (operator_confirmed !== undefined && typeof operator_confirmed !== "boolean") throw unparseable(`batch ${id}: operator_confirmed invalid`);
  return {
    id,
    indexer,
    state,
    urls,
    quote_id,
    balance_before: typeof balance_before === "number" ? balance_before : null,
    ...(typeof projectId === "string" ? { projectId } : {}),
    ...(Array.isArray(tracking_ids) ? { tracking_ids: tracking_ids as string[] } : {}),
    ...(operator_confirmed === true ? { operator_confirmed: true } : {}),
  };
};

export const emptyRecord = (): IndexingRecord => ({ current_quote_id: null, direct: false, batches: [] });

export const loadRecord = (recordPath: string): IndexingRecord => {
  if (!existsSync(recordPath)) return emptyRecord();
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(recordPath, "utf8")) as unknown;
  } catch {
    throw unparseable(`record at ${recordPath} cannot be parsed`);
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.batches)) throw unparseable(`record at ${recordPath} has no batches array`);
  const current = parsed.current_quote_id;
  if (current !== null && current !== undefined && typeof current !== "string") throw unparseable("current_quote_id invalid");
  return {
    current_quote_id: typeof current === "string" ? current : null,
    direct: parsed.direct === true,
    batches: parsed.batches.map(parseBatch),
  };
};

// Atomic write: temp file beside the record, then rename over it.
export const saveRecord = (recordPath: string, record: IndexingRecord): void => {
  ensureDir(dirname(recordPath), { recursive: true });
  const tempPath = join(dirname(recordPath), `.indexing-record-${process.pid}-${Math.floor(Math.random() * 1e9)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  renameSync(tempPath, recordPath);
};

const lockAttempts = 50;
const lockRetryMs = 100;

// Exclusive lock directory held across the network I/O a claim covers, so
// two concurrent paid runs on one record make one POST. Bounded: a lock
// that cannot be taken halts naming the lock instead of waiting forever.
export const acquireRecordLock = async (recordPath: string): Promise<() => void> => {
  const lockPath = `${recordPath}.lock`;
  ensureDir(dirname(recordPath), { recursive: true });
  for (let attempt = 0; attempt < lockAttempts; attempt += 1) {
    try {
      mkdirSync(lockPath);
      return () => rmSync(lockPath, { recursive: true, force: true });
    } catch {
      if (attempt === lockAttempts - 1) {
        throw new IndexerHalt("LOCK_TIMEOUT", null, `record lock ${lockPath} could not be taken`, { method: "GET", path: "/record" });
      }
      await Bun.sleep(lockRetryMs);
    }
  }
  throw new Error("Unreachable: lock loop exhausted without returning");
};

export const sentBatchOf = (record: IndexingRecord): IndexingBatch | null =>
  record.batches.find((batch) => batch.state === "sent") ?? null;

export const confirmedUrlsOf = (record: IndexingRecord): Set<string> =>
  new Set(record.batches.filter((batch) => batch.state === "confirmed").flatMap((batch) => batch.urls));
