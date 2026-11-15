import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { IntegrationCommandResult, IntegrationContext } from '../_internal/types';

export const API_HOST = 'https://api.dataforseo.com';
export const API_VERSION = 'v3';
export const REQUEST_TIMEOUT_MS = 300_000;
export const CONCURRENCY = 1;
export const RETRY_WAITS_MS = [10_000, 30_000, 60_000] as const;

const LOGIN_ENV = 'DATAFORSEO_LOGIN';
const PASSWORD_ENV = 'DATAFORSEO_PASSWORD';
const ACCOUNT_WIDE_CODES: ReadonlySet<number> = new Set([40100, 40200, 40203, 40210]);

export class DataforseoInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataforseoInputError';
  }
}

export class DataforseoMissingEnvError extends Error {
  readonly env: string;

  constructor(env: string) {
    super(`Missing DataForSEO credential env var: ${env}`);
    this.name = 'DataforseoMissingEnvError';
    this.env = env;
  }
}

export class DataforseoBatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataforseoBatchError';
  }
}

export class DataforseoMaxCostError extends DataforseoBatchError {
  readonly maxCost: number;
  readonly spend: number;

  constructor(maxCost: number, spend: number) {
    super(`dataforseo paid batch stopped: spend $${spend} would exceed --max-cost $${maxCost}`);
    this.name = 'DataforseoMaxCostError';
    this.maxCost = maxCost;
    this.spend = spend;
  }
}

export class DataforseoApiError extends DataforseoBatchError {
  readonly url: string;
  readonly requestBody: string;
  readonly httpStatus: number | null;
  readonly taskStatus: number | null;
  readonly responseBody: string;

  constructor(params: {
    message: string;
    url: string;
    requestBody: string;
    httpStatus: number | null;
    taskStatus: number | null;
    responseBody: string;
  }) {
    super(params.message);
    this.name = 'DataforseoApiError';
    this.url = params.url;
    this.requestBody = params.requestBody;
    this.httpStatus = params.httpStatus;
    this.taskStatus = params.taskStatus;
    this.responseBody = params.responseBody;
  }
}

export interface DataforseoRuntime {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
  nonce: () => string;
}

const runtimeState: { override: Partial<DataforseoRuntime> | null } = { override: null };

export function setDataforseoRuntimeForTests(runtime: Partial<DataforseoRuntime> | null): void {
  runtimeState.override = runtime;
}

export function getDataforseoRuntime(): DataforseoRuntime {
  const override = runtimeState.override ?? {};
  return {
    fetch: override.fetch ?? fetch,
    sleep: override.sleep ?? ((ms: number) => Bun.sleep(ms)),
    now: override.now ?? (() => new Date()),
    nonce: override.nonce ?? (() => randomBytes(4).toString('hex'))
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface DataforseoCredentials {
  login: string;
  password: string;
  header: string;
}

export function dataforseoCredentials(ctx: IntegrationContext): DataforseoCredentials {
  const login = ctx.envValues[LOGIN_ENV]?.trim();
  const password = ctx.apiKey ?? ctx.envValues[PASSWORD_ENV]?.trim();
  if (!login) throw new DataforseoMissingEnvError(LOGIN_ENV);
  if (!password) throw new DataforseoMissingEnvError(ctx.apiKeyEnv ?? PASSWORD_ENV);
  return { login, password, header: `Basic ${Buffer.from(`${login}:${password}`).toString('base64')}` };
}

export function scrubSecrets(text: string, credentials: DataforseoCredentials): string {
  const barePair = Buffer.from(`${credentials.login}:${credentials.password}`).toString('base64');
  return text
    .split(credentials.header)
    .join('[redacted]')
    .split(barePair)
    .join('[redacted]')
    .split(credentials.login)
    .join('[redacted]')
    .split(credentials.password)
    .join('[redacted]');
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

export function fingerprintTask(task: Record<string, unknown>, endpoint?: string): string {
  const material = endpoint ? `${endpoint}\n${canonicalJson(task)}` : canonicalJson(task);
  return createHash('sha256').update(material).digest('hex').slice(0, 16);
}

function manifestStamp(now: Date): string {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return (
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}` +
    `.${pad(now.getUTCMilliseconds(), 3)}`
  );
}

interface ManifestAttempt {
  time: string;
  cost: number | null;
  http_status?: number;
  task_status?: number;
  error?: string;
}

interface ManifestTaskRow {
  task: Record<string, unknown>;
  endpoint: string;
  fingerprint: string;
  file?: string;
  state: 'pending' | 'answered' | 'reused' | 'failed' | 'skipped';
  time?: string;
  http_status?: number;
  task_status?: number;
  cost: number | null;
  attempts: ManifestAttempt[];
  error?: string;
  reused?: boolean;
}

interface Manifest {
  integration: string;
  profile: string;
  created: string;
  totals: { spent: number; highest_single_cost: number | null; cost_state: 'exact' | 'lower_bound' };
  tasks: ManifestTaskRow[];
}

interface PaidSpec {
  command: string;
  endpoint: string;
  allowedFields: ReadonlySet<string>;
  validateTask?: (task: Readonly<Record<string, unknown>>, index: number) => void;
}

export function requireTaskLocation(task: Readonly<Record<string, unknown>>, index: number): void {
  const hasCode = Number.isInteger(task.location_code);
  const hasName = typeof task.location_name === 'string' && task.location_name.trim() !== '';
  if (!hasCode && !hasName) {
    throw new DataforseoInputError(`--input task ${index}: needs location_code or location_name`);
  }
}

function requireStringArg(ctx: IntegrationContext, name: string): string {
  const value = ctx.args[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DataforseoInputError(`Missing required --${name} <value>`);
  }
  return value.trim();
}

export function requireOutDir(ctx: IntegrationContext): string {
  const out = requireStringArg(ctx, 'out');
  let stat: fs.Stats;
  try {
    stat = fs.statSync(out);
  } catch {
    throw new DataforseoInputError(`--out must be an existing directory: ${out}`);
  }
  if (!stat.isDirectory()) {
    throw new DataforseoInputError(`--out must be an existing directory: ${out}`);
  }
  return out;
}

function requireMaxCost(ctx: IntegrationContext): number {
  const raw = ctx.args['max-cost'];
  if (raw === undefined || raw === true) {
    throw new DataforseoInputError('Missing required --max-cost <usd>');
  }
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new DataforseoInputError(`--max-cost must be a positive number: ${String(raw)}`);
  }
  return value;
}

function loadTasks(ctx: IntegrationContext): Record<string, unknown>[] {
  const input = requireStringArg(ctx, 'input');
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (error) {
    throw new DataforseoInputError(
      `--input must be a JSON task list readable at ${input}: ${(error as Error).message}`
    );
  }
  if (!Array.isArray(raw)) {
    throw new DataforseoInputError('--input must hold a JSON array of task objects');
  }
  const tasks: Record<string, unknown>[] = [];
  for (const [index, entry] of raw.entries()) {
    if (!isRecord(entry)) {
      throw new DataforseoInputError(`--input task ${index} must be an object`);
    }
    tasks.push(entry);
  }
  return tasks;
}

function serializeManifest(manifest: Manifest, credentials: DataforseoCredentials): string {
  return scrubSecrets(JSON.stringify(manifest, null, 2), credentials);
}

async function writeManifest(
  outDir: string,
  name: string,
  manifest: Manifest,
  credentials: DataforseoCredentials
): Promise<void> {
  const target = path.join(outDir, name);
  const tmp = `${target}.tmp`;
  await fsp.writeFile(tmp, serializeManifest(manifest, credentials), 'utf8');
  await fsp.rename(tmp, target);
}

interface ParsedBody {
  status_code?: number;
  status_message?: string;
  cost?: number | null;
  tasks?: unknown[];
}

export async function runPaidBatch(
  ctx: IntegrationContext,
  spec: PaidSpec
): Promise<IntegrationCommandResult> {
  const runtime = getDataforseoRuntime();
  const tasks = loadTasks(ctx);
  const outDir = requireOutDir(ctx);
  const maxCost = requireMaxCost(ctx);
  const credentials = dataforseoCredentials(ctx);
  for (const [index, task] of tasks.entries()) {
    for (const field of Object.keys(task)) {
      if (!spec.allowedFields.has(field)) {
        throw new DataforseoInputError(`--input task ${index}: field "${field}" is not allowed for ${spec.endpoint}`);
      }
    }
    spec.validateTask?.(task, index);
  }
  const fingerprints = tasks.map((task) => fingerprintTask(task, spec.endpoint));
  const seen = new Set<string>();
  for (const [index, fp] of fingerprints.entries()) {
    if (seen.has(fp)) {
      throw new DataforseoInputError(`--input holds the same task twice (fingerprint ${fp} at index ${index})`);
    }
    seen.add(fp);
  }

  const manifestName = `manifest-${manifestStamp(runtime.now())}-${runtime.nonce()}.json`;
  const rows: ManifestTaskRow[] = tasks.map((task, index) => ({
    task,
    endpoint: spec.endpoint,
    fingerprint: fingerprints[index]!,
    state: 'pending',
    cost: null,
    attempts: []
  }));
  const manifest: Manifest = {
    integration: ctx.integration,
    profile: ctx.profile,
    created: runtime.now().toISOString(),
    totals: { spent: 0, highest_single_cost: null, cost_state: 'exact' },
    tasks: rows
  };
  try {
    await fsp.writeFile(path.join(outDir, manifestName), serializeManifest(manifest, credentials), {
      encoding: 'utf8', flag: 'wx'
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new DataforseoInputError(
      scrubSecrets(`manifest name ${manifestName} is already taken in ${outDir}`, credentials)
    );
  }

  const totals = manifest.totals;
  let spent = 0;
  let highest: number | null = null;
  let nullCharges = 0;
  let answered = 0;
  let reused = 0;
  let failed = 0;
  let skipped = 0;
  const failures: string[] = [];
  const signatureCounts = new Map<string, number>();

  const recordAttempt = async (
    row: ManifestTaskRow,
    cost: number | null,
    detail: Omit<ManifestAttempt, 'time' | 'cost'>
  ): Promise<void> => {
    if (cost !== null) {
      spent += cost;
      highest = highest === null ? cost : Math.max(highest, cost);
    } else {
      nullCharges += 1;
    }
    totals.spent = spent;
    totals.highest_single_cost = highest;
    totals.cost_state = nullCharges > 0 ? 'lower_bound' : 'exact';
    row.attempts.push({ time: runtime.now().toISOString(), cost, ...detail });
    await writeManifest(outDir, manifestName, manifest, credentials);
  };
  const charged = (): number => spent + nullCharges * (highest ?? 0);

  const label = (task: Record<string, unknown>): string =>
    scrubSecrets(String(task.keyword ?? task.url ?? JSON.stringify(task)), credentials);

  const settle = async (row: ManifestTaskRow): Promise<void> => {
    if (row.state === 'failed') {
      const signature = String(row.task_status ?? row.http_status ?? 'network');
      signatureCounts.set(signature, (signatureCounts.get(signature) ?? 0) + 1);
    }
    await writeManifest(outDir, manifestName, manifest, credentials);
  };

  const apiError = (params: {
    url: string;
    requestBody: string;
    httpStatus: number;
    taskStatus: number | null;
    responseBody: string;
  }): DataforseoApiError =>
    new DataforseoApiError({
      message: scrubSecrets(
        `dataforseo account-wide failure: http ${params.httpStatus}` +
          (params.taskStatus !== null ? ` task ${params.taskStatus}` : ''),
        credentials
      ),
      url: params.url,
      requestBody: scrubSecrets(params.requestBody, credentials),
      httpStatus: params.httpStatus,
      taskStatus: params.taskStatus,
      responseBody: scrubSecrets(params.responseBody, credentials)
    });

  const runTask = async (row: ManifestTaskRow): Promise<void> => {
    const fileName = `${spec.command}-${row.fingerprint}.json`;
    const filePath = path.join(outDir, fileName);
    if (fs.existsSync(filePath)) {
      row.state = 'reused';
      row.reused = true;
      row.file = fileName;
      row.cost = 0;
      reused += 1;
      await settle(row);
      return;
    }

    const requestBody = JSON.stringify([row.task]);
    const url = `${API_HOST}/${API_VERSION}/${spec.endpoint}`;
    for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt += 1) {
      if (highest !== null && charged() + highest > maxCost) {
        row.state = attempt === 0 ? 'skipped' : 'failed';
        row.error = `cap --max-cost $${maxCost}`;
        if (attempt > 0) {
          failed += 1;
          failures.push(`${label(row.task)}: ${row.error}`);
        } else {
          skipped += 1;
          failures.push(`${label(row.task)}: capped before dispatch`);
        }
        await settle(row);
        throw new DataforseoMaxCostError(maxCost, charged());
      }
      let response: Response;
      let bodyText: string;
      try {
        response = await runtime.fetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: credentials.header
          },
          body: requestBody,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        });
        bodyText = await response.text();
      } catch (error) {
        await recordAttempt(row, null, { error: `network ${scrubSecrets((error as Error).message, credentials)}` });
        if (attempt < RETRY_WAITS_MS.length) {
          console.warn({
            event: 'dataforseo_retry',
            url,
            attempt: attempt + 1,
            wait_ms: RETRY_WAITS_MS[attempt]!,
            reason: scrubSecrets((error as Error).message, credentials)
          });
          await runtime.sleep(RETRY_WAITS_MS[attempt]!);
          continue;
        }
        row.state = 'failed';
        row.cost = null;
        row.error = `network ${scrubSecrets((error as Error).message, credentials)}`;
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
        await settle(row);
        return;
      }

      let parsed: ParsedBody | null = null;
      try {
        parsed = JSON.parse(bodyText) as ParsedBody;
      } catch {
        parsed = null;
      }
      const bodyCost = parsed && typeof parsed.cost === 'number' ? parsed.cost : null;

      if (response.status === 401 || response.status === 402) {
        await recordAttempt(row, bodyCost, { http_status: response.status });
        row.state = 'failed';
        row.cost = bodyCost;
        row.http_status = response.status;
        row.error = `http ${response.status}`;
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
        await settle(row);
        throw apiError({ url, requestBody, httpStatus: response.status, taskStatus: null, responseBody: bodyText });
      }
      if (response.status >= 500) {
        await recordAttempt(row, bodyCost, { http_status: response.status });
        if (attempt < RETRY_WAITS_MS.length) {
          console.warn({
            event: 'dataforseo_retry',
            url,
            attempt: attempt + 1,
            wait_ms: RETRY_WAITS_MS[attempt]!,
            status: response.status
          });
          await runtime.sleep(RETRY_WAITS_MS[attempt]!);
          continue;
        }
        row.state = 'failed';
        row.cost = bodyCost;
        row.http_status = response.status;
        row.error = `http ${response.status}`;
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
        await settle(row);
        return;
      }
      if (response.status >= 300 || parsed === null) {
        await recordAttempt(row, bodyCost, { http_status: response.status });
        row.state = 'failed';
        row.cost = bodyCost;
        row.http_status = response.status;
        row.error = parsed === null ? `http ${response.status} unparseable body` : `http ${response.status}`;
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
        await settle(row);
        return;
      }

      const topStatus = typeof parsed.status_code === 'number' ? parsed.status_code : null;
      const tasksOut = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      const first = isRecord(tasksOut[0]) ? tasksOut[0] : null;
      const taskStatus = first && typeof first.status_code === 'number' ? first.status_code : null;
      const failingStatus = topStatus !== null && topStatus !== 20000 ? topStatus : taskStatus !== 20000 ? taskStatus : null;

      if (failingStatus !== null) {
        const retryable = failingStatus >= 50000;
        await recordAttempt(row, bodyCost, { http_status: response.status, task_status: failingStatus });
        if (retryable && attempt < RETRY_WAITS_MS.length) {
          console.warn({
            event: 'dataforseo_retry',
            url,
            attempt: attempt + 1,
            wait_ms: RETRY_WAITS_MS[attempt]!,
            status: failingStatus
          });
          await runtime.sleep(RETRY_WAITS_MS[attempt]!);
          continue;
        }
        row.state = 'failed';
        row.cost = bodyCost;
        row.http_status = response.status;
        row.task_status = failingStatus;
        const statusMessage =
          topStatus !== null && topStatus !== 20000
            ? parsed.status_message
            : first && typeof first.status_message === 'string'
              ? first.status_message
              : '';
        row.error = `${topStatus !== null && topStatus !== 20000 ? 'top' : 'task'} ${failingStatus} ${scrubSecrets(statusMessage ?? '', credentials)}`.trim();
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
        await settle(row);
        if (ACCOUNT_WIDE_CODES.has(failingStatus)) {
          throw apiError({ url, requestBody, httpStatus: response.status, taskStatus: failingStatus, responseBody: bodyText });
        }
        return;
      }

      await recordAttempt(row, bodyCost, { http_status: response.status, task_status: taskStatus ?? undefined });
      row.cost = bodyCost;
      await fsp.writeFile(filePath, scrubSecrets(bodyText, credentials), { encoding: 'utf8', flag: 'wx' });
      row.state = 'answered';
      row.file = fileName;
      row.time = runtime.now().toISOString();
      row.http_status = response.status;
      row.task_status = taskStatus ?? undefined;
      answered += 1;
      await settle(row);
      return;
    }
  };

  let batchError: DataforseoBatchError | null = null;
  for (const row of rows) {
    if (row.state !== 'pending') continue;
    try {
      await runTask(row);
    } catch (error) {
      batchError ??= error instanceof DataforseoBatchError
        ? error
        : new DataforseoBatchError(scrubSecrets(String(error), credentials));
      if (row.state === 'pending') {
        row.state = 'failed';
        row.error = batchError.message;
        failed += 1;
        failures.push(`${label(row.task)}: ${row.error}`);
      }
      break;
    }
    const settled = rows.filter((entry) => entry.state !== 'pending').length;
    if (failed >= 2 && failed === settled && signatureCounts.size === 1) {
      batchError = new DataforseoBatchError(
        `dataforseo ${spec.command}: every task failed the same way (${signatureCounts.keys().next().value})`
      );
      break;
    }
  }
  if (batchError !== null) {
    for (const row of rows) {
      if (row.state === 'pending') {
        row.state = 'skipped';
        row.cost = 0;
        row.error = batchError.message;
        skipped += 1;
      }
    }
    batchError.message = scrubSecrets(`${batchError.message}; ${failures.join('; ')}`, credentials);
  }
  await writeManifest(outDir, manifestName, manifest, credentials);

  if (batchError === null && (failed > 0 || skipped > 0)) {
    batchError = new DataforseoBatchError(
      `dataforseo ${spec.command}: ${failed} failed, ${skipped} skipped: ${failures.join('; ')}`
    );
  }
  if (batchError !== null) {
    throw batchError;
  }
  return {
    ok: true,
    action: spec.command,
    integration: ctx.integration,
    profile: ctx.profile,
    manifest: manifestName,
    answered,
    reused,
    spent: totals.spent,
    cost_state: totals.cost_state,
    tasks: rows.map((row) => ({
      state: row.state,
      cost: row.cost,
      file: row.file,
      fingerprint: row.fingerprint
    }))
  };
}

export async function dataforseoFetch(
  ctx: IntegrationContext,
  method: 'GET' | 'POST',
  endpoint: string,
  body?: unknown
): Promise<{ url: string; status: number; body: string }> {
  const runtime = getDataforseoRuntime();
  const credentials = dataforseoCredentials(ctx);
  const url = `${API_HOST}/${API_VERSION}/${endpoint}`;
  const response = await runtime.fetch(url, {
    method,
    headers: {
      authorization: credentials.header,
      ...(body === undefined ? {} : { 'content-type': 'application/json' })
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  const text = await response.text();
  return { url: scrubSecrets(url, credentials), status: response.status, body: scrubSecrets(text, credentials) };
}
