import fs from 'node:fs';
import path from 'node:path';
import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import {
  FORM_FACTORS,
  type FieldSlot,
  type FormFactor,
  LAB_METRIC_IDS,
  type LabMetricValue,
  type LabOpportunity,
  type LabSampleAttempt,
  type LabSampleSlot,
  type LabSlot,
  type LcpDiagnosis,
  type PagespeedFile,
  type PagespeedSamplesFile,
  RETRIED_STATUSES,
  STRATEGIES,
  type SlotStatus,
  type Strategy,
  getPagespeedRuntime,
  listEligibleUrls,
  originOf,
  parsePagespeedFile,
  parsePagespeedSamplesFile,
  redact,
  representativeSample,
  runDirFor,
  spreadOfSamples
} from '../shared';

const PSI_ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const CRUX_ENDPOINT = 'https://chromeuxreport.googleapis.com/v1/records:queryRecord';
const RETRY_WAITS_MS = [10_000, 30_000, 60_000];
const CRUX_MIN_INTERVAL_MS = 500;
// Six calls of ~13 s each stay under the lowest published PSI per-user limit (60 per 100 s).
const LAB_CONCURRENCY = 6;
const HOLD_REASONS: ReadonlySet<string> = new Set(['API_KEY_INVALID', 'SERVICE_DISABLED', 'PERMISSION_DENIED']);
const CRUX_METRIC_IDS = ['largest_contentful_paint', 'interaction_to_next_paint', 'cumulative_layout_shift'];

class HoldError extends Error {}

type CallOutcome =
  | { kind: 'response'; status: number; body: string }
  | { kind: 'quota' }
  | { kind: 'failed'; status_code: number; reason: string };

interface GoogleError {
  code: number | null;
  status: string | null;
  message: string;
  reasons: string[];
  domains: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeGoogleError(body: string): GoogleError | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || !isRecord(parsed.error)) {
    return null;
  }
  const error = parsed.error;
  const reasons: string[] = [];
  if (Array.isArray(error.details)) {
    for (const detail of error.details) {
      if (isRecord(detail) && typeof detail.reason === 'string') {
        reasons.push(detail.reason);
      }
    }
  }
  const domains: string[] = [];
  if (Array.isArray(error.errors)) {
    for (const item of error.errors) {
      if (isRecord(item) && typeof item.domain === 'string') {
        domains.push(item.domain);
      }
    }
  }
  return {
    code: typeof error.code === 'number' ? error.code : null,
    status: typeof error.status === 'string' ? error.status : null,
    message: typeof error.message === 'string' ? error.message : body.slice(0, 500),
    reasons,
    domains
  };
}

function holdReasonFor(body: string): string | null {
  const error = describeGoogleError(body);
  if (!error) {
    return null;
  }
  const reason = error.reasons.find((candidate) => HOLD_REASONS.has(candidate));
  if (reason) {
    return reason;
  }
  return error.status !== null && HOLD_REASONS.has(error.status) ? error.status : null;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function apiErrorReason(body: string, apiKey: string): string {
  const error = describeGoogleError(body);
  const summary = error === null ? body.slice(0, 500) : `${error.status ?? 'HTTP_ERROR'} ${error.message}`;
  return redact(summary.slice(0, 500), apiKey);
}

interface QuotaStop {
  isStopped: () => boolean;
  publish: () => void;
}

async function callApi(
  apiLabel: string,
  requestUrl: string,
  apiKey: string,
  init?: RequestInit,
  quotaStop?: QuotaStop
): Promise<CallOutcome> {
  const runtime = getPagespeedRuntime();
  const safeUrl = redact(requestUrl, apiKey);
  for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt += 1) {
    // A retry waking after the pass already stopped makes no new request.
    if (attempt > 0 && quotaStop?.isStopped() === true) {
      return { kind: 'quota' };
    }
    let response: Response;
    try {
      response = await runtime.fetch(requestUrl, init);
    } catch (error) {
      if (attempt < RETRY_WAITS_MS.length) {
        const wait = RETRY_WAITS_MS[attempt]!;
        console.warn({ event: 'pagespeed_retry', api: apiLabel, url: safeUrl, status: 'network', wait_ms: wait });
        await runtime.sleep(wait);
        continue;
      }
      return { kind: 'failed', status_code: 0, reason: redact(describeError(error), apiKey) };
    }
    const body = await response.text();
    const holdReason = holdReasonFor(body);
    if (holdReason !== null) {
      const error = describeGoogleError(body);
      throw new HoldError(
        `${apiLabel} reported ${holdReason}: ${redact(error?.message ?? body.slice(0, 500), apiKey)}`
      );
    }
    if (response.status === 429 || response.status >= 500) {
      if (attempt < RETRY_WAITS_MS.length) {
        const wait = RETRY_WAITS_MS[attempt]!;
        console.warn({ event: 'pagespeed_retry', api: apiLabel, url: safeUrl, status: response.status, wait_ms: wait });
        await runtime.sleep(wait);
        continue;
      }
      if (response.status === 429) {
        // The stop is published at classification, inside this same
        // continuation, so no sibling retry can wake in between and fire.
        quotaStop?.publish();
        return { kind: 'quota' };
      }
      return { kind: 'failed', status_code: response.status, reason: apiErrorReason(body, apiKey) };
    }
    return { kind: 'response', status: response.status, body };
  }
  return { kind: 'failed', status_code: 0, reason: 'retry loop exited unexpectedly' };
}

function parseLcpDiagnosis(audits: Record<string, unknown>): LcpDiagnosis | null {
  const audit = audits['lcp-breakdown-insight'];
  if (
    !isRecord(audit) ||
    audit.scoreDisplayMode === 'notApplicable' ||
    !isRecord(audit.details) ||
    !Array.isArray(audit.details.items)
  ) {
    return null;
  }
  const items = audit.details.items;
  const nodeItem = items.find((item) => isRecord(item) && item.type === 'node');
  const element =
    nodeItem !== undefined && isRecord(nodeItem)
      ? {
          selector: typeof nodeItem.selector === 'string' ? nodeItem.selector : null,
          snippet: typeof nodeItem.snippet === 'string' ? nodeItem.snippet : null,
          node_label: typeof nodeItem.nodeLabel === 'string' ? nodeItem.nodeLabel : null
        }
      : null;
  const tableItem = items.find((item) => isRecord(item) && item.type === 'table');
  const subparts =
    tableItem !== undefined && isRecord(tableItem) && Array.isArray(tableItem.items)
      ? tableItem.items
          .filter((row) => isRecord(row) && typeof row.subpart === 'string' && typeof row.duration === 'number')
          .map((row) => ({
            subpart: (row as { subpart: string }).subpart,
            duration_ms: (row as { duration: number }).duration
          }))
      : null;
  return { element, subparts };
}

function parsePsiMeasured(body: string, apiKey: string): LabSlot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch (error) {
    throw new HoldError(`PSI 200 response failed schema validation: invalid JSON (${redact(describeError(error), apiKey)})`);
  }
  const root = isRecord(parsed) && isRecord(parsed.lighthouseResult) ? parsed.lighthouseResult : null;
  if (root === null) {
    throw new HoldError('PSI 200 response failed schema validation: missing lighthouseResult');
  }
  const categories = isRecord(root.categories) ? root.categories : null;
  const performance = categories !== null && isRecord(categories.performance) ? categories.performance : null;
  if (performance === null || typeof performance.score !== 'number') {
    throw new HoldError('PSI 200 response failed schema validation: missing categories.performance.score');
  }
  const audits = isRecord(root.audits) ? root.audits : {};
  const metrics: Record<string, LabMetricValue> = {};
  for (const metricId of LAB_METRIC_IDS) {
    const audit = audits[metricId];
    if (!isRecord(audit) || typeof audit.numericValue !== 'number' || typeof audit.numericUnit !== 'string') {
      throw new HoldError(
        `PSI 200 response failed schema validation: audit ${metricId} missing numericValue/numericUnit`
      );
    }
    metrics[metricId] = { value: audit.numericValue, unit: audit.numericUnit };
  }
  if (typeof root.lighthouseVersion !== 'string') {
    throw new HoldError('PSI 200 response failed schema validation: missing lighthouseVersion');
  }
  const runWarnings = Array.isArray(root.runWarnings)
    ? root.runWarnings.filter((warning): warning is string => typeof warning === 'string').map((warning) => redact(warning, apiKey))
    : [];
  const opportunities: LabOpportunity[] = Object.entries(audits)
    .filter(
      ([id, audit]) =>
        !LAB_METRIC_IDS.includes(id) &&
        isRecord(audit) &&
        isRecord(audit.metricSavings) &&
        typeof audit.metricSavings.LCP === 'number'
    )
    .map(([id, audit]) => {
      const source = audit as { metricSavings: { LCP: number }; details?: unknown };
      const urls: string[] = [];
      if (isRecord(source.details) && Array.isArray(source.details.items)) {
        for (const item of source.details.items) {
          if (!isRecord(item) || typeof item.url !== 'string') {
            continue;
          }
          let strippedUrl: URL;
          try {
            strippedUrl = new URL(item.url);
          } catch {
            continue;
          }
          if (strippedUrl.protocol !== 'http:' && strippedUrl.protocol !== 'https:') {
            continue;
          }
          const stripped = strippedUrl.origin + strippedUrl.pathname;
          if (!urls.includes(stripped)) {
            urls.push(stripped);
          }
        }
      }
      return {
        id,
        savings_ms: source.metricSavings.LCP,
        ...(urls.length > 0 ? { urls: urls.slice(0, 3) } : {})
      };
    })
    .sort((left, right) => right.savings_ms - left.savings_ms)
    .slice(0, 5);
  return {
    status: 'measured',
    score: performance.score,
    metrics,
    opportunities,
    run_warnings: runWarnings,
    lighthouse_version: root.lighthouseVersion,
    lcp_diagnosis: parseLcpDiagnosis(audits),
    ...(typeof root.fetchTime === 'string' ? { fetch_time: root.fetchTime } : {})
  };
}

function isValidDateBucket(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.year === 'number' &&
    typeof value.month === 'number' &&
    typeof value.day === 'number'
  );
}

function p75Number(value: unknown, metricId: string): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isFinite(parsed)) {
    throw new HoldError(`CrUX 200 response failed schema validation: metric ${metricId} missing p75`);
  }
  return parsed;
}

function parseCruxMeasured(body: string, apiKey: string): FieldSlot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch (error) {
    throw new HoldError(`CrUX 200 response failed schema validation: invalid JSON (${redact(describeError(error), apiKey)})`);
  }
  const record = isRecord(parsed) && isRecord(parsed.record) ? parsed.record : null;
  const period = record !== null && isRecord(record.collectionPeriod) ? record.collectionPeriod : null;
  if (period === null || !isValidDateBucket(period.firstDate) || !isValidDateBucket(period.lastDate)) {
    throw new HoldError('CrUX 200 response failed schema validation: missing record collectionPeriod dates');
  }
  const rawMetrics = isRecord(record.metrics) ? record.metrics : {};
  const metrics: Record<string, { p75: number; histogram: { good: number; needs_improvement: number; poor: number } }> = {};
  for (const metricId of CRUX_METRIC_IDS) {
    const metric = rawMetrics[metricId];
    if (metric === undefined) {
      continue;
    }
    if (!isRecord(metric) || !isRecord(metric.percentiles)) {
      throw new HoldError(`CrUX 200 response failed schema validation: metric ${metricId} missing percentiles`);
    }
    const p75 = p75Number(metric.percentiles.p75, metricId);
    const histogram = Array.isArray(metric.histogram) ? metric.histogram : [];
    const densities = histogram.map((bin) => (isRecord(bin) && typeof bin.density === 'number' ? bin.density : Number.NaN));
    if (densities.length < 3 || densities.slice(0, 3).some((density) => !Number.isFinite(density))) {
      throw new HoldError(`CrUX 200 response failed schema validation: metric ${metricId} missing histogram`);
    }
    metrics[metricId] = {
      p75,
      histogram: { good: densities[0]!, needs_improvement: densities[1]!, poor: densities[2]! }
    };
  }
  if (Object.keys(metrics).length === 0) {
    throw new HoldError('CrUX 200 response failed schema validation: record carries no collectable metrics');
  }
  return {
    status: 'measured',
    metrics,
    collection_period: period
  };
}

async function runPsiSlot(url: string, strategy: Strategy, apiKey: string, quotaStop?: QuotaStop): Promise<LabSlot | 'quota'> {
  const requestUrl =
    PSI_ENDPOINT +
    '?url=' +
    encodeURIComponent(url) +
    '&strategy=' +
    strategy +
    '&category=performance&key=' +
    apiKey;
  const outcome = await callApi('PSI', requestUrl, apiKey, undefined, quotaStop);
  if (outcome.kind === 'quota') {
    return 'quota';
  }
  if (outcome.kind === 'failed') {
    return {
      status: 'api_error',
      status_code: outcome.status_code,
      reason: outcome.reason,
      request_url: redact(requestUrl, apiKey)
    };
  }
  if (outcome.status === 200) {
    return parsePsiMeasured(outcome.body, apiKey);
  }
  if (outcome.status === 400) {
    const error = describeGoogleError(outcome.body);
    if (error?.domains.includes('lighthouse')) {
      return { status: 'page_error', reason: redact(error.message, apiKey) };
    }
  }
  return {
    status: 'api_error',
    status_code: outcome.status,
    reason: apiErrorReason(outcome.body, apiKey),
    request_url: redact(requestUrl, apiKey)
  };
}

async function runCruxSlot(
  target: { url: string } | { origin: string },
  formFactor: FormFactor,
  apiKey: string
): Promise<FieldSlot | 'quota'> {
  const requestUrl = `${CRUX_ENDPOINT}?key=${apiKey}`;
  const body = JSON.stringify({ ...target, formFactor });
  const outcome = await callApi('CrUX', requestUrl, apiKey, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body
  });
  if (outcome.kind === 'quota') {
    return 'quota';
  }
  if (outcome.kind === 'failed') {
    return {
      status: 'api_error',
      status_code: outcome.status_code,
      reason: outcome.reason,
      request_url: redact(requestUrl, apiKey)
    };
  }
  if (outcome.status === 404) {
    const error = describeGoogleError(outcome.body);
    if (error !== null && error.status === 'NOT_FOUND') {
      return { status: 'no_data' };
    }
  }
  if (outcome.status === 200) {
    return parseCruxMeasured(outcome.body, apiKey);
  }
  return {
    status: 'api_error',
    status_code: outcome.status,
    reason: apiErrorReason(outcome.body, apiKey),
    request_url: redact(requestUrl, apiKey)
  };
}

function everySlot(file: PagespeedFile, visit: (status: SlotStatus) => void): void {
  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      visit(entry.lab[strategy].status);
    }
    for (const formFactor of FORM_FACTORS) {
      visit(entry.field[formFactor].status);
    }
  }
  for (const slots of Object.values(file.origin_field)) {
    for (const formFactor of FORM_FACTORS) {
      visit(slots[formFactor].status);
    }
  }
}

function anySampleSlotOpen(samples: PagespeedSamplesFile): boolean {
  return Object.values(samples.lab).some((perStrategy) =>
    Object.values(perStrategy).some((slot) => slot.open)
  );
}

function refreshSummary(file: PagespeedFile, samples: PagespeedSamplesFile): void {
  const lab: Record<Strategy, { expected: number; measured: number }> = {
    mobile: { expected: 0, measured: 0 },
    desktop: { expected: 0, measured: 0 }
  };
  const field: Record<FormFactor, { expected: number; measured: number; no_data: number }> = {
    PHONE: { expected: 0, measured: 0, no_data: 0 },
    DESKTOP: { expected: 0, measured: 0, no_data: 0 }
  };
  const originField: Record<FormFactor, { expected: number; measured: number; no_data: number }> = {
    PHONE: { expected: 0, measured: 0, no_data: 0 },
    DESKTOP: { expected: 0, measured: 0, no_data: 0 }
  };
  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      lab[strategy].expected += 1;
      if (entry.lab[strategy].status === 'measured') {
        lab[strategy].measured += 1;
      }
    }
    for (const formFactor of FORM_FACTORS) {
      field[formFactor].expected += 1;
      if (entry.field[formFactor].status === 'measured') {
        field[formFactor].measured += 1;
      }
      if (entry.field[formFactor].status === 'no_data') {
        field[formFactor].no_data += 1;
      }
    }
  }
  for (const slots of Object.values(file.origin_field)) {
    for (const formFactor of FORM_FACTORS) {
      originField[formFactor].expected += 1;
      if (slots[formFactor].status === 'measured') {
        originField[formFactor].measured += 1;
      }
      if (slots[formFactor].status === 'no_data') {
        originField[formFactor].no_data += 1;
      }
    }
  }
  file.counts = { lab, field, origin_field: originField };
  let retried = false;
  let labUnmeasured = false;
  everySlot(file, (status) => {
    if (RETRIED_STATUSES.has(status)) {
      retried = true;
    }
  });
  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      if (entry.lab[strategy].status !== 'measured') {
        labUnmeasured = true;
      }
    }
  }
  file.processed = !retried && !anySampleSlotOpen(samples);
  file.full_lab_coverage = !labUnmeasured;
}

function persist(file: PagespeedFile, filePath: string, samples: PagespeedSamplesFile): void {
  refreshSummary(file, samples);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(file, null, 2));
  fs.renameSync(tmpPath, filePath);
}

function persistSamples(samples: PagespeedSamplesFile, samplesPath: string): void {
  const tmpPath = `${samplesPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(samples, null, 2));
  fs.renameSync(tmpPath, samplesPath);
}

// The pagespeed.json value a sampled slot projects: the representative sample
// while any sample counted, else the last recorded attempt (always page_error
// there, since api_error and quota are never recorded).
function projectLabSlot(sampleSlot: LabSampleSlot): LabSlot {
  const representative = representativeSample(sampleSlot);
  return representative ?? sampleSlot.attempts[sampleSlot.attempts.length - 1]!.slot;
}

interface ApiStats {
  attempted: number;
  measured: number;
  apiErrors: { status_code: number; reason: string }[];
}

function recordSlot(stats: ApiStats, slot: LabSlot | FieldSlot): void {
  if (slot.status === 'measured') {
    stats.measured += 1;
  }
  if (slot.status === 'api_error') {
    stats.apiErrors.push({ status_code: slot.status_code ?? 0, reason: slot.reason ?? '' });
  }
}

function checkIdenticalFailure(apiLabel: string, stats: ApiStats): void {
  if (stats.attempted === 0 || stats.measured > 0 || stats.apiErrors.length !== stats.attempted) {
    return;
  }
  const first = stats.apiErrors[0]!;
  const identical = stats.apiErrors.every(
    (entry) => entry.status_code === first.status_code && entry.reason === first.reason
  );
  if (identical) {
    throw new HoldError(
      apiLabel +
        ' failed for every attempted slot with identical api_error ' +
        first.status_code +
        ' ' +
        first.reason
    );
  }
}

// Waits for every task, so none keeps writing after a failure, then rethrows the first failure.
async function settleAllOrThrow(tasks: Promise<void>[]): Promise<void> {
  const results = await Promise.allSettled(tasks);
  const rejected = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');
  if (rejected !== undefined) {
    throw rejected.reason;
  }
}

// Runs work over items with at most size in flight; a failure stops new items from starting.
async function runPool<T>(items: readonly T[], size: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  let failed = false;
  const worker = async (): Promise<void> => {
    while (!failed && next < items.length) {
      const item = items[next]!;
      next += 1;
      await work(item).catch((error: unknown) => {
        failed = true;
        throw error;
      });
    }
  };
  await settleAllOrThrow(Array.from({ length: Math.min(size, items.length) }, worker));
}

async function labPass(
  file: PagespeedFile,
  apiKey: string,
  filePath: string,
  samples: PagespeedSamplesFile,
  samplesPath: string
): Promise<void> {
  const stats: ApiStats = { attempted: 0, measured: 0, apiErrors: [] };
  // An API error ends sampling for its slot this run, even if the sidecar stays open.
  const doneThisRun = new Set<string>();
  const slotEligible = (entry: PagespeedFile['urls'][number], strategy: Strategy): boolean => {
    if (doneThisRun.has(`${entry.url}#${strategy}`)) {
      return false;
    }
    const sampleSlot = samples.lab[entry.url]?.[strategy];
    return sampleSlot === undefined ? RETRIED_STATUSES.has(entry.lab[strategy].status) : sampleSlot.open;
  };
  const stopForQuota = (): void => {
    for (const entry of file.urls) {
      for (const strategy of STRATEGIES) {
        const sampleSlot = samples.lab[entry.url]?.[strategy];
        if (slotEligible(entry, strategy)) {
          entry.lab[strategy] = sampleSlot === undefined ? { status: 'quota_exhausted' } : projectLabSlot(sampleSlot);
        } else if (entry.lab[strategy].status === 'api_error' && sampleSlot !== undefined) {
          entry.lab[strategy] = representativeSample(sampleSlot) ?? entry.lab[strategy];
        }
      }
    }
    persist(file, filePath, samples);
  };
  for (;;) {
    const roundUrls = file.urls.filter((entry) => STRATEGIES.some((strategy) => slotEligible(entry, strategy)));
    if (roundUrls.length === 0) {
      break;
    }
    let quotaHit = false;
    // A URL's mobile and desktop calls run in turn, never at the same time.
    await runPool(roundUrls, LAB_CONCURRENCY, async (entry) => {
      for (const strategy of STRATEGIES) {
        if (quotaHit || !slotEligible(entry, strategy)) {
          continue;
        }
        const key = `${entry.url}#${strategy}`;
        stats.attempted += 1;
        const result = await runPsiSlot(entry.url, strategy, apiKey, { isStopped: () => quotaHit, publish: () => {
          quotaHit = true;
        } });
        if (result === 'quota') {
          quotaHit = true;
          return;
        }
        if (result.status === 'api_error') {
          doneThisRun.add(key);
          entry.lab[strategy] = result;
          recordSlot(stats, result);
          persist(file, filePath, samples);
          continue;
        }
        // measured or page_error: one recorded attempt.
        const perUrl = samples.lab[entry.url];
        const priorAttempts: LabSampleAttempt[] = perUrl?.[strategy]?.attempts ?? [];
        const fetchTime = result.status === 'measured' ? (result.fetch_time ?? null) : null;
        const counted =
          result.status === 'measured' &&
          (fetchTime === null || !priorAttempts.some((attempt) => attempt.counted && attempt.fetch_time === fetchTime));
        const attempts: LabSampleAttempt[] = [...priorAttempts, { slot: result, fetch_time: fetchTime, counted }];
        // Duplicate extras are uncounted measured attempts; page_error
        // attempts count toward the 5 but spend no duplicate budget.
        const extras = attempts.filter((attempt) => !attempt.counted && attempt.slot.status === 'measured').length;
        const sampleSlot: LabSampleSlot = {
          open: attempts.length - extras < 5 && extras < 2,
          attempts,
          spread: spreadOfSamples(attempts)
        };
        const nextSamples: PagespeedSamplesFile = {
          lab: { ...samples.lab, [entry.url]: { ...perUrl, [strategy]: sampleSlot } }
        };
        persistSamples(nextSamples, samplesPath);
        samples.lab = nextSamples.lab;
        entry.lab[strategy] = projectLabSlot(sampleSlot);
        recordSlot(stats, result);
        persist(file, filePath, samples);
      }
    });
    if (quotaHit) {
      stopForQuota();
      return;
    }
  }
  checkIdenticalFailure('PageSpeed Insights', stats);
}

async function fieldPass(
  file: PagespeedFile,
  apiKey: string,
  filePath: string,
  samples: PagespeedSamplesFile
): Promise<void> {
  const stats: ApiStats = { attempted: 0, measured: 0, apiErrors: [] };
  const runtime = getPagespeedRuntime();
  let quota = false;
  let calls = 0;
  const pace = async (): Promise<void> => {
    if (calls > 0) {
      await runtime.sleep(CRUX_MIN_INTERVAL_MS);
    }
    calls += 1;
  };
  const runSlot = async (
    target: { url: string } | { origin: string },
    formFactor: FormFactor
  ): Promise<FieldSlot> => {
    await pace();
    stats.attempted += 1;
    const result = await runCruxSlot(target, formFactor, apiKey);
    if (result === 'quota') {
      quota = true;
      return { status: 'quota_exhausted' };
    }
    recordSlot(stats, result);
    return result;
  };
  for (const entry of file.urls) {
    for (const formFactor of FORM_FACTORS) {
      const slot = entry.field[formFactor];
      if (!RETRIED_STATUSES.has(slot.status)) {
        continue;
      }
      entry.field[formFactor] = quota ? { status: 'quota_exhausted' } : await runSlot({ url: entry.url }, formFactor);
      persist(file, filePath, samples);
    }
  }
  for (const [origin, slots] of Object.entries(file.origin_field)) {
    for (const formFactor of FORM_FACTORS) {
      const slot = slots[formFactor];
      if (!RETRIED_STATUSES.has(slot.status)) {
        continue;
      }
      slots[formFactor] = quota ? { status: 'quota_exhausted' } : await runSlot({ origin }, formFactor);
      persist(file, filePath, samples);
    }
  }
  checkIdenticalFailure('Chrome UX Report', stats);
}

function emptyFile(runId: string, site: string): PagespeedFile {
  return {
    run_id: runId,
    site,
    collected: [],
    counts: {
      lab: { mobile: { expected: 0, measured: 0 }, desktop: { expected: 0, measured: 0 } },
      field: { PHONE: { expected: 0, measured: 0, no_data: 0 }, DESKTOP: { expected: 0, measured: 0, no_data: 0 } },
      origin_field: { PHONE: { expected: 0, measured: 0, no_data: 0 }, DESKTOP: { expected: 0, measured: 0, no_data: 0 } }
    },
    processed: false,
    full_lab_coverage: false,
    urls: [],
    origin_field: {}
  };
}

function pendingUrlSlots(url: string): PagespeedFile['urls'][number] {
  return {
    url,
    lab: { mobile: { status: 'pending' }, desktop: { status: 'pending' } },
    field: { PHONE: { status: 'pending' }, DESKTOP: { status: 'pending' } }
  };
}

function statusCounts(file: PagespeedFile): Record<string, number> {
  const counts: Record<string, number> = {};
  everySlot(file, (status) => {
    counts[status] = (counts[status] ?? 0) + 1;
  });
  return counts;
}

const collect: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> => {
  const site = typeof ctx.args.site === 'string' ? ctx.args.site.trim() : '';
  if (!site) {
    throw new Error('collect requires --site <site-slug>');
  }
  const run = typeof ctx.args.run === 'string' ? ctx.args.run.trim() : '';
  if (!run) {
    throw new Error('collect requires --run <run-id>');
  }
  const runDir = runDirFor(site, run);
  if (!fs.existsSync(runDir)) {
    throw new Error(`Missing run folder: ${runDir}`);
  }
  const eligible = await listEligibleUrls(runDir);
  if (ctx.apiKey === null) {
    throw new Error('PAGESPEED_API_KEY is not set; add it to .env before running collect');
  }
  const apiKey = ctx.apiKey;
  const runtime = getPagespeedRuntime();
  const started = runtime.now().toISOString();
  const filePath = path.join(runDir, 'pagespeed.json');

  const file = fs.existsSync(filePath) ? parsePagespeedFile(fs.readFileSync(filePath, 'utf8')) : emptyFile(run, site);
  for (const url of eligible) {
    if (!file.urls.some((entry) => entry.url === url)) {
      file.urls.push(pendingUrlSlots(url));
    }
  }
  for (const entry of file.urls) {
    const origin = originOf(entry.url);
    file.origin_field[origin] ??= {
      PHONE: { status: 'pending' },
      DESKTOP: { status: 'pending' }
    };
  }
  const samplesPath = path.join(runDir, 'pagespeed-samples.json');
  const samples: PagespeedSamplesFile = fs.existsSync(samplesPath)
    ? parsePagespeedSamplesFile(fs.readFileSync(samplesPath, 'utf8'))
    : { lab: {} };
  // The sidecar is the source of truth for recorded lab attempts: project each
  // sampled slot into pagespeed.json before any call (the rebuild path).
  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      const sampleSlot = samples.lab[entry.url]?.[strategy];
      if (sampleSlot !== undefined && sampleSlot.attempts.length > 0) {
        entry.lab[strategy] = projectLabSlot(sampleSlot);
      }
    }
  }
  persist(file, filePath, samples);

  let failure: unknown = null;
  try {
    // PSI and CrUX are separate APIs with separate quotas.
    await settleAllOrThrow([labPass(file, apiKey, filePath, samples, samplesPath), fieldPass(file, apiKey, filePath, samples)]);
  } catch (error) {
    failure = error;
  }
  file.collected.push({ started, ended: runtime.now().toISOString() });
  persist(file, filePath, samples);
  if (failure !== null) {
    throw failure;
  }

  return {
    ok: true,
    action: 'collect',
    site,
    run_id: run,
    path: filePath,
    counts: file.counts,
    status_counts: statusCounts(file),
    processed: file.processed,
    full_lab_coverage: file.full_lab_coverage,
    not_fully_covered: !(file.processed && file.full_lab_coverage)
  };
};

export default collect;
