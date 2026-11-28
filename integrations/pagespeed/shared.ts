import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { getSeoSiteArtifactRoot } from '../seo-spider/shared';

export type Strategy = 'mobile' | 'desktop';
export type FormFactor = 'PHONE' | 'DESKTOP';
export type SlotStatus = 'pending' | 'measured' | 'page_error' | 'quota_exhausted' | 'api_error' | 'no_data';

export const RETRIED_STATUSES: ReadonlySet<SlotStatus> = new Set<SlotStatus>(['pending', 'quota_exhausted', 'api_error']);
export const STRATEGIES: readonly Strategy[] = ['mobile', 'desktop'];
export const FORM_FACTORS: readonly FormFactor[] = ['PHONE', 'DESKTOP'];
export const LAB_METRIC_IDS: readonly string[] = [
  'largest-contentful-paint',
  'cumulative-layout-shift',
  'total-blocking-time',
  'first-contentful-paint',
  'speed-index'
];

export interface LabMetricValue {
  value: number;
  unit: string;
}

export interface LabOpportunity {
  id: string;
  savings_ms: number;
  urls?: string[];
}

export interface LcpDiagnosis {
  element: null | { selector: string | null; snippet: string | null; node_label: string | null };
  subparts: null | { subpart: string; duration_ms: number }[];
}

export interface LabSlotMeasured {
  status: 'measured';
  score: number;
  metrics: Record<string, LabMetricValue>;
  opportunities: LabOpportunity[];
  run_warnings: string[];
  lighthouse_version: string;
  fetch_time?: string;
  lcp_diagnosis?: LcpDiagnosis | null;
}

export interface LabSlotOther {
  status: Exclude<SlotStatus, 'measured'>;
  reason?: string;
  status_code?: number;
  request_url?: string;
}

export type LabSlot = LabSlotMeasured | LabSlotOther;

export interface CruxMetricValue {
  p75: number;
  histogram: { good: number; needs_improvement: number; poor: number };
}

export interface FieldSlotMeasured {
  status: 'measured';
  metrics: Record<string, CruxMetricValue>;
  collection_period: Record<string, unknown>;
}

export interface FieldSlotOther {
  status: Exclude<SlotStatus, 'measured'>;
  reason?: string;
  status_code?: number;
  request_url?: string;
}

export type FieldSlot = FieldSlotMeasured | FieldSlotOther;

export interface UrlSlots {
  url: string;
  lab: Record<Strategy, LabSlot>;
  field: Record<FormFactor, FieldSlot>;
}

export interface Count {
  expected: number;
  measured: number;
}

export interface FieldCount {
  expected: number;
  measured: number;
  no_data: number;
}

export interface PagespeedFile {
  run_id: string;
  site: string;
  collected: { started: string; ended: string }[];
  counts: {
    lab: Record<Strategy, Count>;
    field: Record<FormFactor, FieldCount>;
    origin_field: Record<FormFactor, FieldCount>;
  };
  processed: boolean;
  full_lab_coverage: boolean;
  urls: UrlSlots[];
  origin_field: Record<string, Record<FormFactor, FieldSlot>>;
}

// One lab slot's recorded attempts in pagespeed-samples.json; counted flags
// which attempts feed the spread and the representative pick.
export interface LabSampleAttempt {
  slot: LabSlot;
  fetch_time: string | null;
  counted: boolean;
}

export interface LabSampleSlot {
  open: boolean;
  attempts: LabSampleAttempt[];
  spread: Record<string, { low: number; high: number }>;
}

export interface PagespeedSamplesFile {
  lab: Record<string, Record<string, LabSampleSlot>>;
}

export interface PagespeedRuntime {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
}

const runtimeState: { override: Partial<PagespeedRuntime> | null } = { override: null };

export function setPagespeedRuntimeForTests(runtime: Partial<PagespeedRuntime> | null): void {
  runtimeState.override = runtime;
}

export function getPagespeedRuntime(): PagespeedRuntime {
  const override = runtimeState.override ?? {};
  return {
    fetch: override.fetch ?? fetch,
    sleep: override.sleep ?? ((ms: number) => Bun.sleep(ms)),
    now: override.now ?? (() => new Date())
  };
}

export function redact(text: string, apiKey: string): string {
  let result = text.replace(/[?&]key=[^&\s"'\\]*/g, '');
  if (apiKey.length > 0) {
    result = result.split(apiKey).join('[redacted]');
  }
  return result;
}

function pagespeedError(detail: string): Error {
  return new Error(`Invalid pagespeed file: ${detail}`);
}

function samplesError(detail: string): Error {
  return new Error(`Invalid pagespeed samples file: ${detail}`);
}

type ValidationErrorFactory = (detail: string) => Error;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const SLOT_STATUSES: ReadonlySet<string> = new Set([
  'pending',
  'measured',
  'page_error',
  'quota_exhausted',
  'api_error',
  'no_data'
]);

function requireSlotStatus(value: unknown, label: string, throwError: ValidationErrorFactory): SlotStatus {
  if (typeof value !== 'string' || !SLOT_STATUSES.has(value)) {
    throw throwError(`${label} has missing or unknown status`);
  }
  return value as SlotStatus;
}

function requireRecord(value: unknown, label: string, throwError: ValidationErrorFactory): Record<string, unknown> {
  if (!isRecord(value)) {
    throw throwError(`${label} must be an object`);
  }
  return value;
}

function requireString(value: unknown, label: string, throwError: ValidationErrorFactory): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw throwError(`${label} must be a non-empty string`);
  }
  return value;
}

function requireNumber(value: unknown, label: string, throwError: ValidationErrorFactory): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw throwError(`${label} must be a number`);
  }
  return value;
}

function requireArray(value: unknown, label: string, throwError: ValidationErrorFactory): unknown[] {
  if (!Array.isArray(value)) {
    throw throwError(`${label} must be an array`);
  }
  return value;
}

function validateLabSlot(value: unknown, label: string, throwError: ValidationErrorFactory): LabSlot {
  const slot = requireRecord(value, label, throwError);
  const status = requireSlotStatus(slot.status, `${label}.status`, throwError);
  if (status !== 'measured') {
    return slot as unknown as LabSlot;
  }
  requireNumber(slot.score, `${label}.score`, throwError);
  const metrics = requireRecord(slot.metrics, `${label}.metrics`, throwError);
  for (const [metricName, metricValue] of Object.entries(metrics)) {
    const metric = requireRecord(metricValue, `${label}.metrics.${metricName}`, throwError);
    requireNumber(metric.value, `${label}.metrics.${metricName}.value`, throwError);
    requireString(metric.unit, `${label}.metrics.${metricName}.unit`, throwError);
  }
  requireArray(slot.opportunities, `${label}.opportunities`, throwError);
  requireArray(slot.run_warnings, `${label}.run_warnings`, throwError);
  requireString(slot.lighthouse_version, `${label}.lighthouse_version`, throwError);
  return slot as unknown as LabSlot;
}

function validateFieldSlot(value: unknown, label: string, throwError: ValidationErrorFactory): FieldSlot {
  const slot = requireRecord(value, label, throwError);
  const status = requireSlotStatus(slot.status, `${label}.status`, throwError);
  if (status !== 'measured') {
    return slot as unknown as FieldSlot;
  }
  const metrics = requireRecord(slot.metrics, `${label}.metrics`, throwError);
  const metricEntries = Object.entries(metrics);
  if (metricEntries.length === 0) {
    throw throwError(`${label}.metrics must carry at least one metric`);
  }
  for (const [metricName, metricValue] of metricEntries) {
    const metric = requireRecord(metricValue, `${label}.metrics.${metricName}`, throwError);
    requireNumber(metric.p75, `${label}.metrics.${metricName}.p75`, throwError);
    const histogram = requireRecord(metric.histogram, `${label}.metrics.${metricName}.histogram`, throwError);
    requireNumber(histogram.good, `${label}.metrics.${metricName}.histogram.good`, throwError);
    requireNumber(histogram.needs_improvement, `${label}.metrics.${metricName}.histogram.needs_improvement`, throwError);
    requireNumber(histogram.poor, `${label}.metrics.${metricName}.histogram.poor`, throwError);
  }
  const period = requireRecord(slot.collection_period, `${label}.collection_period`, throwError);
  requireRecord(period.firstDate, `${label}.collection_period.firstDate`, throwError);
  requireRecord(period.lastDate, `${label}.collection_period.lastDate`, throwError);
  return slot as unknown as FieldSlot;
}

export function parsePagespeedFile(json: string): PagespeedFile {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (error) {
    throw pagespeedError(`could not parse JSON: ${(error as Error).message}`);
  }
  const file = requireRecord(raw, 'root', pagespeedError);
  requireString(file.run_id, 'run_id', pagespeedError);
  requireString(file.site, 'site', pagespeedError);
  const collected = requireArray(file.collected, 'collected', pagespeedError);
  for (const entry of collected) {
    const span = requireRecord(entry, 'collected entry', pagespeedError);
    requireString(span.started, 'collected.started', pagespeedError);
    requireString(span.ended, 'collected.ended', pagespeedError);
  }
  const counts = requireRecord(file.counts, 'counts', pagespeedError);
  for (const [groupName, groupValue] of Object.entries(counts)) {
    const group = requireRecord(groupValue, `counts.${groupName}`, pagespeedError);
    for (const [bucketName, bucketValue] of Object.entries(group)) {
      const bucket = requireRecord(bucketValue, `counts.${groupName}.${bucketName}`, pagespeedError);
      requireNumber(bucket.expected, `counts.${groupName}.${bucketName}.expected`, pagespeedError);
      requireNumber(bucket.measured, `counts.${groupName}.${bucketName}.measured`, pagespeedError);
    }
  }
  if (typeof file.processed !== 'boolean' || typeof file.full_lab_coverage !== 'boolean') {
    throw pagespeedError('processed and full_lab_coverage must be booleans');
  }
  const urls = requireArray(file.urls, 'urls', pagespeedError);
  for (let index = 0; index < urls.length; index += 1) {
    const entry = requireRecord(urls[index], `urls[${index}]`, pagespeedError);
    requireString(entry.url, `urls[${index}].url`, pagespeedError);
    const lab = requireRecord(entry.lab, `urls[${index}].lab`, pagespeedError);
    for (const strategy of STRATEGIES) {
      validateLabSlot(lab[strategy], `urls[${index}].lab.${strategy}`, pagespeedError);
    }
    const field = requireRecord(entry.field, `urls[${index}].field`, pagespeedError);
    for (const formFactor of FORM_FACTORS) {
      validateFieldSlot(field[formFactor], `urls[${index}].field.${formFactor}`, pagespeedError);
    }
  }
  const originField = requireRecord(file.origin_field, 'origin_field', pagespeedError);
  for (const [origin, slots] of Object.entries(originField)) {
    const perOrigin = requireRecord(slots, `origin_field.${origin}`, pagespeedError);
    for (const formFactor of FORM_FACTORS) {
      validateFieldSlot(perOrigin[formFactor], `origin_field.${origin}.${formFactor}`, pagespeedError);
    }
  }
  return file as unknown as PagespeedFile;
}

export function parsePagespeedSamplesFile(json: string): PagespeedSamplesFile {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (error) {
    throw samplesError(`could not parse JSON: ${(error as Error).message}`);
  }
  const file = requireRecord(raw, 'root', samplesError);
  const lab = requireRecord(file.lab, 'lab', samplesError);
  for (const [url, strategies] of Object.entries(lab)) {
    const perStrategy = requireRecord(strategies, `lab.${url}`, samplesError);
    for (const [strategy, slotValue] of Object.entries(perStrategy)) {
      const label = `lab.${url}.${strategy}`;
      if (!STRATEGIES.includes(strategy as Strategy)) {
        throw samplesError(`${label} is not a valid strategy`);
      }
      const slot = requireRecord(slotValue, label, samplesError);
      if (typeof slot.open !== 'boolean') {
        throw samplesError(`${label}.open must be a boolean`);
      }
      const attempts = requireArray(slot.attempts, `${label}.attempts`, samplesError);
      for (let index = 0; index < attempts.length; index += 1) {
        const attemptLabel = `${label}.attempts[${index}]`;
        const attempt = requireRecord(attempts[index], attemptLabel, samplesError);
        validateLabSlot(attempt.slot, `${attemptLabel}.slot`, samplesError);
        if (attempt.fetch_time !== null && typeof attempt.fetch_time !== 'string') {
          throw samplesError(`${attemptLabel}.fetch_time must be a string or null`);
        }
        if (typeof attempt.counted !== 'boolean') {
          throw samplesError(`${attemptLabel}.counted must be a boolean`);
        }
      }
      const spread = requireRecord(slot.spread, `${label}.spread`, samplesError);
      for (const [metricName, rangeValue] of Object.entries(spread)) {
        const range = requireRecord(rangeValue, `${label}.spread.${metricName}`, samplesError);
        requireNumber(range.low, `${label}.spread.${metricName}.low`, samplesError);
        requireNumber(range.high, `${label}.spread.${metricName}.high`, samplesError);
      }
    }
  }
  return file as unknown as PagespeedSamplesFile;
}

export function representativeSample(slot: LabSampleSlot): LabSlot | null {
  const counted = slot.attempts
    .filter((attempt): attempt is LabSampleAttempt & { slot: LabSlotMeasured } =>
      attempt.counted && attempt.slot.status === 'measured'
    )
    .sort((left, right) => left.slot.metrics['largest-contentful-paint'].value - right.slot.metrics['largest-contentful-paint'].value);
  if (counted.length === 0) {
    return null;
  }
  return counted[Math.floor((counted.length - 1) / 2)].slot;
}

export function spreadOfSamples(attempts: LabSampleAttempt[]): Record<string, { low: number; high: number }> {
  const spread: Record<string, { low: number; high: number }> = {};
  for (const attempt of attempts) {
    if (!attempt.counted || attempt.slot.status !== 'measured') {
      continue;
    }
    for (const metricId of LAB_METRIC_IDS) {
      const metric = attempt.slot.metrics[metricId];
      if (metric === undefined) {
        continue;
      }
      const current = spread[metricId];
      if (current === undefined) {
        spread[metricId] = { low: metric.value, high: metric.value };
      } else {
        current.low = Math.min(current.low, metric.value);
        current.high = Math.max(current.high, metric.value);
      }
    }
  }
  return spread;
}

export function parseInternalAllCsv(csv: string): { header: string[]; rows: string[][] } {
  const source = csv.charCodeAt(0) === 0xfeff ? csv.slice(1) : csv;
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;
  let index = 0;
  while (index < source.length) {
    const char = source[index]!;
    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ',') {
      record.push(field);
      field = '';
      index += 1;
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') {
        index += 1;
      }
      record.push(field);
      field = '';
      if (record.length > 1 || record[0] !== '') {
        records.push(record);
      }
      record = [];
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }
  if (field !== '' || record.length > 0) {
    record.push(field);
    if (record.length > 1 || record[0] !== '') {
      records.push(record);
    }
  }
  if (records.length === 0) {
    throw new Error('internal_all.csv is empty');
  }
  return { header: records[0]!, rows: records.slice(1) };
}

export async function listEligibleUrls(runDir: string): Promise<string[]> {
  const csvPath = path.join(runDir, 'raw', 'internal_all.csv');
  if (!fs.existsSync(csvPath)) {
    throw new Error(`Missing crawl export: ${csvPath}`);
  }
  const { header, rows } = parseInternalAllCsv(await fsp.readFile(csvPath, 'utf8'));
  for (const column of ['Address', 'Content Type', 'Status Code']) {
    if (!header.includes(column)) {
      throw new Error(`internal_all.csv is missing required column "${column}"`);
    }
  }
  const addressIndex = header.indexOf('Address');
  const contentTypeIndex = header.indexOf('Content Type');
  const statusIndex = header.indexOf('Status Code');
  const urls: string[] = [];
  for (const row of rows) {
    const contentType = (row[contentTypeIndex] ?? '').toLowerCase();
    if (contentType.startsWith('text/html') && (row[statusIndex] ?? '').trim() === '200') {
      const address = (row[addressIndex] ?? '').trim();
      if (address) urls.push(address);
    }
  }
  return urls;
}

export function originOf(url: string): string {
  return new URL(url).origin;
}

export function runDirFor(site: string, run: string): string {
  return path.join(getSeoSiteArtifactRoot(site), 'crawls', run);
}
