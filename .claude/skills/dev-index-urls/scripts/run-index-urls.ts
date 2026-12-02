#!/usr/bin/env bun

import { readFileSync } from "node:fs";
import { SecretHalt } from "../../_shared/libraries/secret-env";
import {
  MonkeyIndexerHalt,
  MonkeyIndexerHaltCode,
  MonkeyIndexerRestClient,
  RateLimitSnapshot,
  RequestSummary,
  createMonkeyIndexerRestClient,
} from "./libraries/monkey-indexer-rest";

export type IndexMode = "direct" | "sitemap";

export type IndexRequest = {
  mode: IndexMode;
  urls: string[];
};

export type RunnerHalt = {
  code: MonkeyIndexerHaltCode;
  message: string;
  status: number | null;
  request: RequestSummary | null;
  response_body: string | null;
  remaining_urls?: string[];
};

export type RunnerRateLimit = Pick<RateLimitSnapshot, "remaining_minute" | "remaining_hour" | "remaining_day">;

export type RunnerContract = {
  status: "accepted" | "halted";
  mode: IndexMode;
  input: {
    url_count: number;
    batches: number;
  };
  submitted: string[];
  rejected: number;
  invalid_urls: string[];
  tracking_ids: string[];
  credits_remaining: number;
  rate_limit: RunnerRateLimit;
  secret_refs: ["MONKEY_INDEXER_API_KEY"];
  halt: RunnerHalt | null;
};

const batchSize = 50;
const secretRefs: ["MONKEY_INDEXER_API_KEY"] = ["MONKEY_INDEXER_API_KEY"];
const defaultRateLimit: RateLimitSnapshot = {
  remaining_minute: Number.MAX_SAFE_INTEGER,
  remaining_hour: Number.MAX_SAFE_INTEGER,
  remaining_day: Number.MAX_SAFE_INTEGER,
  reset_minute_seconds: 60,
  reset_hour_seconds: 3600,
  reset_day_seconds: 86400,
};

const batchesFor = (urls: string[]): string[][] =>
  Array.from({ length: Math.ceil(urls.length / batchSize) }, (_, index) => urls.slice(index * batchSize, (index + 1) * batchSize));

const runnerRateLimitFrom = (rateLimit: RateLimitSnapshot): RunnerRateLimit => ({
  remaining_minute: rateLimit.remaining_minute,
  remaining_hour: rateLimit.remaining_hour,
  remaining_day: rateLimit.remaining_day,
});

const emptyContract = (request: IndexRequest, batches: number): RunnerContract => ({
  status: "accepted",
  mode: request.mode,
  input: { url_count: request.urls.length, batches },
  submitted: [],
  rejected: 0,
  invalid_urls: [],
  tracking_ids: [],
  credits_remaining: 0,
  rate_limit: runnerRateLimitFrom(defaultRateLimit),
  secret_refs: secretRefs,
  halt: null,
});

const halted = (contract: RunnerContract, halt: RunnerHalt): RunnerContract => ({
  ...contract,
  status: "halted",
  halt,
});

const haltFrom = (code: MonkeyIndexerHaltCode, message: string, status: number | null, request: RequestSummary | null, responseBody: string | null): RunnerHalt => ({
  code,
  message,
  status,
  request,
  response_body: responseBody,
});

const haltFromError = (error: MonkeyIndexerHalt | SecretHalt): RunnerHalt =>
  error instanceof SecretHalt
    ? haltFrom("MISSING_ENV", error.message, null, null, null)
    : haltFrom(error.code, error.message, error.status, error.request, error.body);

const haltWithRemainingUrls = (halt: RunnerHalt, batches: string[][], index: number): RunnerHalt => ({
  ...halt,
  remaining_urls: batches.slice(index).flat(),
});

const emptyUrlListHalt = (): RunnerHalt => haltFrom("EMPTY_URL_LIST", "urls must be non-empty", null, null, null);

const insufficientCreditsHalt = (available: number, required: number): RunnerHalt =>
  haltFrom("INSUFFICIENT_CREDITS", `available=${available}; required=${required}`, null, { method: "GET", path: "/me" }, null);

const partialRejectHalt = (request: RequestSummary): RunnerHalt =>
  haltFrom("PARTIAL_REJECT", "Monkey Indexer rejected or marked one or more URLs invalid", null, request, null);

const healthHalt = (error: MonkeyIndexerHalt): RunnerHalt =>
  haltFrom("HEALTH_PREFLIGHT_FAILED", error.message, error.status, error.request, error.body);

const rateLimitHalt = (rateLimit: RateLimitSnapshot): RunnerHalt =>
  haltFrom("RATE_LIMITED", `remaining_hour=${rateLimit.remaining_hour}; remaining_day=${rateLimit.remaining_day}`, null, { method: "POST", path: "/submit" }, JSON.stringify(rateLimit));

const submitIntegrityHalt = (message: string): RunnerHalt =>
  haltFrom("SERVER_ERROR", message, null, { method: "POST", path: "/submit" }, null);

const parseRequestFile = (path: string): IndexRequest => {
  const value = JSON.parse(readFileSync(path, "utf8")) as { mode: IndexMode; urls: string[] };
  return value;
};

const argValue = (args: string[], flag: string): string => {
  const index = args.indexOf(flag);
  if (index === -1 || args[index + 1] === undefined) throw new Error(`MISSING_INPUT: ${flag}`);
  return args[index + 1];
};

const warnForExpiringToken = (expiresAt: string | null | undefined): void => {
  if (expiresAt === undefined || expiresAt === null) return;
  const expiryMs = Date.parse(expiresAt);
  if (Number.isFinite(expiryMs) && expiryMs - Date.now() < 86_400_000) {
    console.error(JSON.stringify({ level: "warn", event: "monkey_indexer_token_expiring", expires_at: expiresAt, secret_refs: secretRefs }));
  }
};

const pace = async (rateLimit: RateLimitSnapshot, nextBatchSize: number): Promise<RunnerHalt | null> => {
  if (rateLimit.remaining_hour < nextBatchSize || rateLimit.remaining_day < nextBatchSize) return rateLimitHalt(rateLimit);
  if (rateLimit.remaining_minute < nextBatchSize) await Bun.sleep(Math.max(rateLimit.reset_minute_seconds, 0) * 1000);
  return null;
};

export const runIndexUrls = async (request: IndexRequest): Promise<RunnerContract> => {
  if (request.urls.length === 0) return halted(emptyContract(request, 0), emptyUrlListHalt());
  const batches = batchesFor(request.urls);
  const contract = emptyContract(request, batches.length);
  let currentRateLimit = defaultRateLimit;
  let client: MonkeyIndexerRestClient;
  try {
    client = createMonkeyIndexerRestClient();
  } catch (error) {
    if (error instanceof SecretHalt) return halted(contract, haltFromError(error));
    throw error;
  }

  try {
    const health = await client.health();
    currentRateLimit = health.rateLimit;
    contract.rate_limit = runnerRateLimitFrom(currentRateLimit);
  } catch (error) {
    if (error instanceof MonkeyIndexerHalt) return halted(contract, healthHalt(error));
    throw error;
  }

  try {
    const me = await client.me();
    contract.credits_remaining = me.data.credits.available;
    currentRateLimit = me.rateLimit;
    contract.rate_limit = runnerRateLimitFrom(currentRateLimit);
    warnForExpiringToken(me.data.token?.expires_at);
    if (me.data.credits.available < request.urls.length) {
      return halted(contract, insufficientCreditsHalt(me.data.credits.available, request.urls.length));
    }
  } catch (error) {
    if (error instanceof MonkeyIndexerHalt) return halted(contract, haltFromError(error));
    throw error;
  }

  for (const [index, batch] of batches.entries()) {
    const pacingHalt = await pace(currentRateLimit, batch.length);
    if (pacingHalt !== null) return halted(contract, haltWithRemainingUrls(pacingHalt, batches, index));
    try {
      const submitted = await client.submit(batch);
      currentRateLimit = submitted.rateLimit;
      contract.rate_limit = runnerRateLimitFrom(currentRateLimit);
      const accepted = batch.filter((url) => !submitted.data.invalid_urls.includes(url));
      if (submitted.data.rejected === 0) {
        if (submitted.data.submitted !== accepted.length) {
          return halted(contract, submitIntegrityHalt(`submitted count mismatch; expected=${accepted.length}; actual=${submitted.data.submitted}`));
        }
        if (submitted.data.tracking_ids.length !== accepted.length) {
          return halted(contract, submitIntegrityHalt(`tracking_ids count mismatch; expected=${accepted.length}; actual=${submitted.data.tracking_ids.length}`));
        }
        contract.submitted = [...contract.submitted, ...accepted];
        contract.tracking_ids = [...contract.tracking_ids, ...submitted.data.tracking_ids];
      }
      contract.rejected += submitted.data.rejected;
      contract.invalid_urls = [...contract.invalid_urls, ...submitted.data.invalid_urls];
      contract.credits_remaining = submitted.data.credits_remaining;
    } catch (error) {
      if (error instanceof MonkeyIndexerHalt) return halted(contract, haltWithRemainingUrls(haltFromError(error), batches, index));
      throw error;
    }
  }

  return contract.rejected === 0 && contract.invalid_urls.length === 0
    ? contract
    : halted(contract, partialRejectHalt({ method: "POST", path: "/submit" }));
};

export const main = async (args = process.argv.slice(2)): Promise<number> => {
  const result = await runIndexUrls(parseRequestFile(argValue(args, "--request")));
  console.log(JSON.stringify(result));
  return result.status === "halted" ? 1 : 0;
};

if (import.meta.main) {
  process.exit(await main());
}
