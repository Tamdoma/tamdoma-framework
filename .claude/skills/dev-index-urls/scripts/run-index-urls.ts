#!/usr/bin/env bun

import { z } from "zod";
import { readFileSync } from "node:fs";
import { resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import { readHookState } from "../../../hooks/infrastructure/hook-state";
import { SecretHalt } from "../../_shared/libraries/secret-env";
import { IndexerHalt, IndexerHaltCode, RequestSummary } from "./libraries/indexer-transport";
import {
  Indexer,
  IndexingBatch,
  IndexingRecord,
  acquireRecordLock,
  confirmedUrlsOf,
  loadRecord,
  saveRecord,
  sentBatchOf,
} from "./libraries/indexing-record";
import { createMonkeyIndexerRestClient, MonkeyIndexerRestClient } from "./libraries/monkey-indexer-rest";
import { fetchSitemapPageUrls, readCsvUrls } from "./libraries/page-sources";
import { createPrimeIndexerRestClient, PrimeIndexerRestClient } from "./libraries/prime-indexer-rest";

const nonblank = z.string().trim().min(1);
const recordPath = nonblank.transform(resolveRepoPathField);
const sourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("sitemap"), canonical_domain: nonblank, sitemap_url: nonblank.optional() }),
  z.object({ kind: z.literal("csv"), network_id: z.string().regex(/^[a-zA-Z0-9_-]+$/), deploy_log_path: nonblank.optional() }),
  z.object({ kind: z.literal("urls"), urls: z.array(nonblank), project_name: nonblank.optional() }),
]);
const resolutionSchema = z.discriminatedUnion("answer", [
  z.strictObject({ batch_id: nonblank, answer: z.literal("charged"), projectId: nonblank.optional(), tracking_ids: z.array(nonblank).optional() }),
  z.object({ batch_id: nonblank, answer: z.literal("not charged") }),
  z.object({ batch_id: nonblank, answer: z.literal("confirmed_subset"), urls: z.array(nonblank).min(1) }),
]);
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("quote"), record_path: recordPath, indexer: z.string().optional(), source: sourceSchema.optional(), include_paid: z.boolean().optional() }),
  z.object({ action: z.literal("submit"), record_path: recordPath, approved_quote_id: nonblank.optional() }),
  z.object({ action: z.literal("resolve"), record_path: recordPath, resolution: resolutionSchema }),
]);

export type IndexRequest = z.infer<typeof requestSchema>;
type QuoteRequest = Extract<IndexRequest, { action: "quote" }>;

export type RunnerHalt = {
  code: IndexerHaltCode;
  message: string;
  status: number | null;
  request: RequestSummary | null;
  response_body: string | null;
};

export type BatchDisposition = {
  id: string;
  state: string;
  url_count: number;
  project_name?: string;
  credits_remaining?: number;
  rejected_urls?: string[];
  projectId?: string;
  tracking_ids?: string[];
  operator_confirmed?: boolean;
};

export type RunnerOutput = {
  status: "ok" | "halted";
  action: string;
  halt: RunnerHalt | null;
  record_path?: string;
  quote_id?: string | null;
  indexer?: string | null;
  new_pages?: number;
  already_confirmed?: number;
  already_confirmed_urls?: string[];
  requoted_paid?: number;
  duplicates_dropped?: number;
  superseded_quoted?: number;
  cost?: number;
  balance?: number | null;
  batches?: BatchDisposition[];
  batch_id?: string;
  state?: string;
  current_quote_id?: string | null;
  sent_batch?: { id: string; indexer: string; urls: string[]; url_count: number; balance_before: number | null; current_balance: number };
  confirmed_urls?: string[];
  returned_urls?: string[];
};

const batchLimit = (indexer: Indexer): number => (indexer === "prime" ? 500 : 50);

const chunksOf = (urls: string[], size: number): string[][] =>
  Array.from({ length: Math.ceil(urls.length / size) }, (_, index) => urls.slice(index * size, (index + 1) * size));

const haltFromError = (error: IndexerHalt | SecretHalt): RunnerHalt =>
  error instanceof SecretHalt
    ? { code: "MISSING_ENV", message: error.message, status: null, request: null, response_body: null }
    : { code: error.code, message: error.message, status: error.status, request: error.request, response_body: error.body };

const halted = (action: string, halt: RunnerHalt, extra: Partial<RunnerOutput> = {}): RunnerOutput => ({
  status: "halted",
  action,
  halt,
  ...extra,
});

const plainHalt = (code: IndexerHaltCode, message: string, request: RequestSummary | null = null): RunnerHalt => ({
  code,
  message,
  status: null,
  request,
  response_body: null,
});

const warnForExpiringToken = (expiresAt: string | null | undefined): void => {
  if (expiresAt === undefined || expiresAt === null) return;
  const expiryMs = Date.parse(expiresAt);
  if (Number.isFinite(expiryMs) && expiryMs - Date.now() < 86_400_000) {
    console.error(JSON.stringify({ level: "warn", event: "monkey_indexer_token_expiring", expires_at: expiresAt, secret_refs: ["MONKEY_INDEXER_API_KEY"] }));
  }
};

const monkeyClient = (): MonkeyIndexerRestClient => createMonkeyIndexerRestClient();
const primeClient = (): PrimeIndexerRestClient => createPrimeIndexerRestClient();

const balanceOf = async (indexer: Indexer): Promise<number> => {
  if (indexer === "prime") return primeClient().balance();
  const me = await monkeyClient().me();
  warnForExpiringToken(me.token?.expires_at);
  return me.credits.available;
};

// A sent batch stops every later run before any POST or write, and the stop
// shows that batch with its balance before and its indexer's current balance.
const sentStop = async (action: string, recordPath: string, batch: IndexingBatch): Promise<RunnerOutput> => {
  const currentBalance = await balanceOf(batch.indexer);
  return halted(
    action,
    plainHalt(
      "SENT_BATCH_UNRESOLVED",
      `batch ${batch.id} (${batch.indexer}, ${batch.urls.length} pages) is sent and unresolved; resolve it before any new quote or submit`,
      { method: "GET", path: batch.indexer === "prime" ? "/balance" : "/me" },
    ),
    {
      record_path: recordPath,
      sent_batch: {
        id: batch.id,
        indexer: batch.indexer,
        urls: batch.urls,
        url_count: batch.urls.length,
        balance_before: batch.balance_before,
        current_balance: currentBalance,
      },
    },
  );
};

const supersedeQuoted = (record: IndexingRecord): number => {
  let count = 0;
  for (const batch of record.batches) {
    if (batch.state === "quoted") {
      batch.state = "superseded";
      count += 1;
    }
  }
  return count;
};

const resolveSourceUrls = async (request: QuoteRequest): Promise<{ urls: string[]; projectNameBase: string | undefined }> => {
  const source = request.source;
  if (source === undefined) throw new IndexerHalt("INVALID_INPUT", null, "quote requires a source", { method: "GET", path: "/quote" });
  if (source.kind === "urls") return { urls: source.urls, projectNameBase: source.project_name };
  if (source.kind === "sitemap") {
    const { urls, host } = await fetchSitemapPageUrls(source.canonical_domain, source.sitemap_url);
    return { urls, projectNameBase: `Website - ${host}` };
  }
  if (!source.deploy_log_path) throw new IndexerHalt("INVALID_INPUT", null, "CSV quote requires deploy_log_path", { method: "GET", path: "/csv" });
  const { urls, clientName } = readCsvUrls(source.network_id, source.deploy_log_path, request.record_path);
  const trimmed = clientName?.trim();
  return { urls, projectNameBase: trimmed ? `PBN - ${trimmed}` : undefined };
};

const runQuote = async (request: QuoteRequest): Promise<RunnerOutput> => {
  const release = await acquireRecordLock(request.record_path);
  try {
    const record = loadRecord(request.record_path);
    const sent = sentBatchOf(record);
    if (sent !== null) return await sentStop("quote", request.record_path, sent);

    const indexer = request.indexer;
    if (indexer !== "prime" && indexer !== "monkey" && indexer !== "none") {
      return halted("quote", plainHalt("INVALID_INDEXER", `indexer must be one of prime, monkey, none; got ${indexer ?? "missing"}`), {
        record_path: request.record_path,
      });
    }

    record.direct = request.source?.kind === "urls" || request.source === undefined;
    const quoteId = `q-${crypto.randomUUID()}`;
    if (indexer === "none") {
      const superseded = supersedeQuoted(record);
      record.current_quote_id = quoteId;
      saveRecord(request.record_path, record);
      return {
        status: "ok",
        action: "quote",
        halt: null,
        record_path: request.record_path,
        quote_id: quoteId,
        indexer: "none",
        new_pages: 0,
        already_confirmed: 0,
        requoted_paid: 0,
        duplicates_dropped: 0,
        superseded_quoted: superseded,
        cost: 0,
        balance: null,
        batches: [],
      };
    }

    const { urls: pageUrls, projectNameBase } = await resolveSourceUrls(request);
    if (pageUrls.length === 0) return halted("quote", plainHalt("EMPTY_URL_LIST", "urls must be non-empty"));
    if (indexer === "prime" && projectNameBase === undefined) {
      return halted(
        "quote",
        plainHalt("INVALID_INPUT", "Prime quote requires a project name: source.project_name for Direct Mode, client.name in the bound network config for a CSV quote"),
        { record_path: request.record_path },
      );
    }
    if (!record.direct && request.include_paid) return halted("quote", plainHalt("INVALID_INPUT", "include_paid is Direct Mode only"));
    const distinct = [...new Set(pageUrls)];
    const confirmed = confirmedUrlsOf(record);
    const alreadyConfirmed = distinct.filter((url) => confirmed.has(url));
    const requoted = request.include_paid === true ? alreadyConfirmed : [];
    const toSubmit = request.include_paid === true ? distinct : distinct.filter((url) => !confirmed.has(url));

    const counts = {
      new_pages: toSubmit.length - requoted.length,
      already_confirmed: alreadyConfirmed.length,
      ...(record.direct ? { already_confirmed_urls: alreadyConfirmed } : {}),
      requoted_paid: requoted.length,
      duplicates_dropped: pageUrls.length - distinct.length,
    };
    const balance = await balanceOf(indexer);
    const cost = toSubmit.length;
    if (cost > balance) {
      // A balance halt leaves nothing spendable: earlier quoted batches are
      // superseded first, then the run halts (D8).
      const superseded = supersedeQuoted(record);
      record.current_quote_id = null;
      saveRecord(request.record_path, record);
      return halted(
        "quote",
        plainHalt("INSUFFICIENT_CREDITS", `available=${balance}; required=${cost}`, { method: "GET", path: indexer === "prime" ? "/balance" : "/me" }),
        {
          record_path: request.record_path,
          indexer,
          ...counts,
          superseded_quoted: superseded,
          cost,
          balance,
        },
      );
    }

    const superseded = supersedeQuoted(record);
    const batches: IndexingBatch[] = chunksOf(toSubmit, batchLimit(indexer)).map((urls, index) => ({
      id: `${quoteId}-b${index + 1}`,
      indexer,
      state: "quoted",
      urls,
      quote_id: quoteId,
      balance_before: null,
      ...(indexer === "prime" && projectNameBase !== undefined
        ? { project_name: index === 0 ? projectNameBase : `${projectNameBase} - part ${index + 1}` }
        : {}),
    }));
    record.batches.push(...batches);
    record.current_quote_id = quoteId;
    saveRecord(request.record_path, record);
    return {
      status: "ok",
      action: "quote",
      halt: null,
      record_path: request.record_path,
      quote_id: quoteId,
      indexer,
      ...counts,
      superseded_quoted: superseded,
      cost,
      balance,
      batches: batches.map(dispositionOf),
    };
  } finally {
    release();
  }
};

const dispositionOf = (batch: IndexingBatch): BatchDisposition => ({
  id: batch.id,
  state: batch.state,
  url_count: batch.urls.length,
  ...(batch.project_name !== undefined ? { project_name: batch.project_name } : {}),
  ...(batch.projectId !== undefined ? { projectId: batch.projectId } : {}),
  ...(batch.tracking_ids !== undefined ? { tracking_ids: batch.tracking_ids } : {}),
  ...(batch.operator_confirmed === true ? { operator_confirmed: true } : {}),
});

const runSubmit = async (request: Extract<IndexRequest, { action: "submit" }>): Promise<RunnerOutput> => {
  const release = await acquireRecordLock(request.record_path);
  try {
    const record = loadRecord(request.record_path);
    const sent = sentBatchOf(record);
    if (sent !== null) return await sentStop("submit", request.record_path, sent);

    const approved = record.direct
      ? request.approved_quote_id
      : Object.values(readHookState(true).checkpoint_outcomes ?? {}).find((entry) =>
          entry.phase === "url-indexing-quote" && entry.outcome === "approved" && entry.quote_id === record.current_quote_id
        )?.quote_id;
    if ((!record.direct && request.approved_quote_id !== undefined) || typeof approved !== "string" || approved !== record.current_quote_id) {
      return halted(
        "submit",
        plainHalt("APPROVAL_MISMATCH", "Submit requires approval of the current quote through its original route"),
        { record_path: request.record_path, current_quote_id: record.current_quote_id },
      );
    }

    const quoteBatches = record.batches.filter((batch) => batch.quote_id === approved && batch.state === "quoted");
    const dispositions: BatchDisposition[] = [];
    const unnamedPrime = quoteBatches.find(
      (batch) => batch.indexer === "prime" && (batch.project_name === undefined || batch.project_name.trim() === ""),
    );
    if (unnamedPrime !== undefined) {
      return halted(
        "submit",
        plainHalt("INVALID_INPUT", `batch ${unnamedPrime.id} has no project name; quote again before submitting`),
        { record_path: request.record_path, quote_id: approved, batches: dispositions },
      );
    }

    for (const batch of quoteBatches) {
      let balance: number;
      if (batch.indexer === "monkey") {
        const me = await monkeyClient().me();
        warnForExpiringToken(me.token?.expires_at);
        balance = me.credits.available;
        const { remaining_minute: remainingMinute, remaining_day: remainingDay } = me.rate_limit;
        if (remainingMinute === null || remainingDay === null || remainingMinute < batch.urls.length || remainingDay < batch.urls.length) {
          return halted(
            "submit",
            plainHalt(
              "RATE_LIMITED",
              `remaining_minute=${remainingMinute ?? "missing"}; remaining_day=${remainingDay ?? "missing"}; batch=${batch.urls.length}`,
              { method: "GET", path: "/me" },
            ),
            { record_path: request.record_path, quote_id: approved, batches: dispositions },
          );
        }
      } else {
        balance = await primeClient().balance();
      }
      if (balance < batch.urls.length) {
        return halted(
          "submit",
          plainHalt("INSUFFICIENT_CREDITS", `available=${balance}; required=${batch.urls.length}`, {
            method: "GET",
            path: batch.indexer === "prime" ? "/balance" : "/me",
          }),
          { record_path: request.record_path, quote_id: approved, batches: dispositions },
        );
      }

      // Claim durably before the POST; the lock is held across it, so two
      // concurrent paid runs make one POST and a lost reply leaves `sent`.
      batch.state = "sent";
      batch.balance_before = balance;
      saveRecord(request.record_path, record);

      try {
        if (batch.indexer === "prime") {
          const projectName = batch.project_name;
          if (projectName === undefined || projectName.trim() === "") {
            return halted(
              "submit",
              plainHalt("INVALID_INPUT", `batch ${batch.id} has no project name; quote again before submitting`),
              { record_path: request.record_path, quote_id: approved, batches: dispositions },
            );
          }
          const created = await primeClient().createProject(projectName, batch.urls);
          batch.state = "confirmed";
          batch.projectId = created.projectId;
          saveRecord(request.record_path, record);
          dispositions.push({ ...dispositionOf(batch), credits_remaining: balance - created.creditsDeducted });
          continue;
        }
        const submitted = await monkeyClient().submit(batch.urls);
        if (submitted.rejected === 0 && submitted.invalid_urls.length === 0) {
          if (submitted.submitted !== batch.urls.length || submitted.tracking_ids.length !== batch.urls.length) {
            return halted(
              "submit",
              plainHalt(
                "SERVER_ERROR",
                `submitted/tracking_ids count mismatch; expected=${batch.urls.length}; submitted=${submitted.submitted}; tracking_ids=${submitted.tracking_ids.length}`,
                { method: "POST", path: "/submit" },
              ),
              { record_path: request.record_path, quote_id: approved, batches: dispositions },
            );
          }
          batch.state = "confirmed";
          batch.tracking_ids = submitted.tracking_ids;
          saveRecord(request.record_path, record);
          dispositions.push({ ...dispositionOf(batch), credits_remaining: submitted.credits_remaining });
          continue;
        }
        const agrees =
          submitted.rejected === submitted.invalid_urls.length &&
          new Set(submitted.invalid_urls).size === submitted.invalid_urls.length &&
          submitted.invalid_urls.every((url) => batch.urls.includes(url)) &&
          submitted.submitted === batch.urls.length - submitted.rejected &&
          submitted.tracking_ids.length === batch.urls.length - submitted.rejected;
        if (!agrees) {
          return halted(
            "submit",
            plainHalt(
              "PARTIAL_REJECT",
              `mixed Monkey reply counts disagree; batch=${batch.urls.length}; submitted=${submitted.submitted}; rejected=${submitted.rejected}; invalid=${submitted.invalid_urls.length}; tracking_ids=${submitted.tracking_ids.length}`,
              { method: "POST", path: "/submit" },
            ),
            { record_path: request.record_path, quote_id: approved, batches: dispositions },
          );
        }
        const acceptedUrls = batch.urls.filter((url) => !submitted.invalid_urls.includes(url));
        if (acceptedUrls.length > 0) {
          const accepted: IndexingBatch = {
            ...batch,
            id: batch.id + "-accepted-" + crypto.randomUUID(),
            urls: acceptedUrls,
            state: "confirmed",
            tracking_ids: submitted.tracking_ids,
          };
          record.batches.push(accepted);
          batch.urls = submitted.invalid_urls;
          saveRecord(request.record_path, record);
          dispositions.push(dispositionOf(accepted));
        }
        return halted(
          "submit",
          plainHalt("PARTIAL_REJECT", "Resolve the rejected pages before continuing", { method: "POST", path: "/submit" }),
          { record_path: request.record_path, quote_id: approved, batches: [...dispositions, { ...dispositionOf(batch), rejected_urls: batch.urls, credits_remaining: submitted.credits_remaining }] },
        );
      } catch (error) {
        if (error instanceof IndexerHalt || error instanceof SecretHalt) {
          return halted("submit", haltFromError(error), { record_path: request.record_path, quote_id: approved, batches: dispositions });
        }
        throw error;
      }
    }

    return { status: "ok", action: "submit", halt: null, record_path: request.record_path, quote_id: approved, batches: dispositions };
  } finally {
    release();
  }
};

const runResolve = async (request: Extract<IndexRequest, { action: "resolve" }>): Promise<RunnerOutput> => {
  const resolution = request.resolution;
  const release = await acquireRecordLock(request.record_path);
  try {
    const record = loadRecord(request.record_path);
    const batch = record.batches.find((entry) => entry.id === resolution.batch_id);
    if (batch === undefined || batch.state !== "sent") {
      return halted("resolve", plainHalt("INVALID_INPUT", `batch ${resolution.batch_id} is not a sent batch`), { record_path: request.record_path });
    }

    if (resolution.answer === "charged") {
      if (resolution.projectId !== undefined && resolution.tracking_ids === undefined && batch.indexer === "prime") {
        batch.projectId = resolution.projectId;
      } else if (resolution.projectId === undefined && resolution.tracking_ids !== undefined && batch.indexer === "monkey" && resolution.tracking_ids.length === batch.urls.length) {
        batch.tracking_ids = resolution.tracking_ids;
      } else if (resolution.projectId !== undefined || resolution.tracking_ids !== undefined) {
        return halted("resolve", plainHalt("INVALID_INPUT", "Provider IDs must match the sent batch"));
      } else {
        batch.operator_confirmed = true;
      }
      batch.state = "confirmed";
      saveRecord(request.record_path, record);
      return { status: "ok", action: "resolve", halt: null, record_path: request.record_path, batch_id: batch.id, state: batch.state, batches: [dispositionOf(batch)] };
    }
    if (resolution.answer === "not charged") {
      batch.state = "quoted";
      batch.balance_before = null;
      saveRecord(request.record_path, record);
      return { status: "ok", action: "resolve", halt: null, record_path: request.record_path, batch_id: batch.id, state: batch.state, batches: [dispositionOf(batch)] };
    }
    if (batch.indexer !== "monkey") {
      return halted("resolve", plainHalt("INVALID_INPUT", "a confirmed subset resolves a Monkey batch only"), { record_path: request.record_path });
    }
    const subset = resolution.urls;
    if (new Set(subset).size !== subset.length || !subset.every((url) => batch.urls.includes(url))) {
      return halted("resolve", plainHalt("INVALID_INPUT", "confirmed subset must name pages of the sent batch"), { record_path: request.record_path });
    }
    const complement = batch.urls.filter((url) => !subset.includes(url));
    const remainder: IndexingBatch = {
      id: `${batch.id}-r1`,
      indexer: batch.indexer,
      state: "quoted",
      urls: complement,
      quote_id: batch.quote_id,
      balance_before: null,
    };
    batch.urls = [...subset];
    batch.state = "confirmed";
    batch.operator_confirmed = true;
    if (complement.length > 0) record.batches.push(remainder);
    saveRecord(request.record_path, record);
    return {
      status: "ok",
      action: "resolve",
      halt: null,
      record_path: request.record_path,
      batch_id: batch.id,
      state: batch.state,
      confirmed_urls: [...subset],
      returned_urls: complement,
      batches: [dispositionOf(batch), ...(complement.length > 0 ? [dispositionOf(remainder)] : [])],
    };
  } finally {
    release();
  }
};

export const runIndexRequest = async (request: IndexRequest): Promise<RunnerOutput> => {
  if (request.action === "quote") return runQuote(request);
  if (request.action === "submit") return runSubmit(request);
  return runResolve(request);
};

export const main = async (args = process.argv.slice(2)): Promise<number> => {
  let output: RunnerOutput;
  let action = "unknown";
  try {
    const flagIndex = args.indexOf("--request");
    const requestPath = flagIndex === -1 ? undefined : args[flagIndex + 1];
    if (requestPath === undefined) throw new IndexerHalt("INVALID_INPUT", null, "MISSING_INPUT: --request", { method: "GET", path: "/request" });
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(requestPath, "utf8")) as unknown;
    } catch {
      throw new IndexerHalt("INVALID_INPUT", null, `request file ${requestPath} cannot be read or parsed`, { method: "GET", path: "/request" });
    }
    const parsed = requestSchema.safeParse(raw);
    if (!parsed.success) {
      const problem = parsed.error.issues[0];
      output = halted(action, problem.path[0] === "indexer"
        ? plainHalt("INVALID_INDEXER", "indexer must be one of prime, monkey, none")
        : plainHalt("INVALID_INPUT", problem.path.join(".") + " " + problem.message));
    } else {
      action = parsed.data.action;
      output = await runIndexRequest(parsed.data);
    }
  } catch (error) {
    if (error instanceof IndexerHalt || error instanceof SecretHalt) {
      output = halted(action, haltFromError(error));
    } else {
      throw error;
    }
  }
  console.log(JSON.stringify(output));
  return output.status === "halted" ? 1 : 0;
};

if (import.meta.main) {
  process.exit(await main());
}
