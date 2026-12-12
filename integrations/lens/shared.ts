import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'node-html-parser';
import { exchangeAgentSession } from '../_internal/auth';
import { describeError, describeHttpError } from '../_internal/errors';
import type { ExchangePayloadBuilderInput, IntegrationContext, ResolveArtifactIdInput } from '../_internal/types';
import { LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_MAX_FILE_BYTES } from './mockup-types';

export { LENS_MOCKUP_MAX_FILE_BYTES };

type AnnotationStatus = 'open' | 'resolved';
type AnnotationTargetType = 'element' | 'text' | 'page';

export interface LensAnnotation {
  id: string;
  pageUrl: string;
  pageTitle: string | null;
  targetType: AnnotationTargetType;
  target: Record<string, unknown>;
  comment: string;
  status: AnnotationStatus;
  createdAt: number;
  updatedAt: number;
  resolvedAt: number | null;
}

export interface LensProject {
  id: string;
  name: string;
  primaryHost: string | null;
  openCount: number;
  annotationsUpdatedAt: number | null;
}

export interface LensProjectResponse {
  id: string;
  name: string;
  primary_host: string | null;
  open_count: number;
  annotations_updated_at: number | null;
}

export interface LensAnnotationResponse {
  id: string;
  page_url: string;
  page_title: string | null;
  target_type: AnnotationTargetType;
  target_json: string;
  comment: string;
  status: AnnotationStatus;
  created_at: number;
  updated_at: number;
  resolved_at: number | null;
}

export function lensProjectRoute(projectId: string, suffix = ''): string {
  return `/projects/${encodeURIComponent(projectId)}${suffix}`;
}

export function parseLensProject(raw: LensProjectResponse): LensProject {
  return {
    id: raw.id,
    name: raw.name,
    primaryHost: raw.primary_host ?? null,
    openCount: raw.open_count,
    annotationsUpdatedAt: raw.annotations_updated_at ?? null
  };
}

function parseAnnotationTarget(annotationId: string, targetJson: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(targetJson);
  } catch (error) {
    throw new Error(
      `Lens annotation "${annotationId}" carries invalid target_json: ${describeError(error)}`
    );
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Lens annotation "${annotationId}" carries a non-object target_json`);
  }
  return parsed as Record<string, unknown>;
}

export interface LensClientImages {
  id: string;
  pageUrl: string;
  status: AnnotationStatus;
  urls: string[];
}

function replacementImageUrl(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  const url = (value as Record<string, unknown>).url;
  return typeof url === 'string' ? url : null;
}

export function lensClientImages(annotation: LensAnnotation): LensClientImages | null {
  const plural = Array.isArray(annotation.target.replacement_images)
    ? annotation.target.replacement_images.flatMap((entry: unknown): string[] => {
        const url = replacementImageUrl(entry);
        return url === null ? [] : [url];
      })
    : [];
  const singular = replacementImageUrl(annotation.target.replacement_image);
  const urls = singular === null ? plural : [...plural, singular];
  return urls.length === 0 ? null : { id: annotation.id, pageUrl: annotation.pageUrl, status: annotation.status, urls };
}

export function parseLensAnnotation(raw: LensAnnotationResponse): LensAnnotation {
  return {
    id: raw.id,
    pageUrl: raw.page_url,
    pageTitle: raw.page_title ?? null,
    targetType: raw.target_type,
    target: parseAnnotationTarget(raw.id, raw.target_json),
    comment: raw.comment,
    status: raw.status,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    resolvedAt: raw.resolved_at ?? null
  };
}

function normalizePath(basePath: string, suffix: string): string {
  const left = basePath.replace(/\/+$/, '');
  const right = suffix.startsWith('/') ? suffix : `/${suffix}`;
  return `${left}${right}`;
}

export function getProjectIdEnvName(profile: string, settings: Record<string, unknown>): string {
  const raw = settings.project_id_env;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const value = (raw as Record<string, unknown>)[profile];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  throw new Error(`Lens config is missing settings.project_id_env for profile "${profile}"`);
}

export function getLensProjectId(profile: string, settings: Record<string, unknown>, envValues: Record<string, string>): string {
  const envName = getProjectIdEnvName(profile, settings);
  const value = envValues[envName];
  if (!value || !value.trim()) {
    throw new Error(`Missing required Lens project id env var: ${envName}`);
  }
  return value.trim();
}

export function resolveLensArtifactId(input: ResolveArtifactIdInput): string {
  return getLensProjectId(input.profile, input.settings, input.envValues);
}

export function buildLensExchangePayload(input: ExchangePayloadBuilderInput): Record<string, unknown> {
  return {
    apiKey: input.apiKey,
    requestedScopes: input.scopes,
    ttlSec: 900
  };
}

export interface LensApiKeyReveal {
  hasActiveKey: boolean;
  keyPrefix: string;
  keyLast4: string;
  createdAt: number;
  oneTimeApiKey: string | null;
}

export function parseLensApiKeyReveal(raw: unknown, route: string): LensApiKeyReveal {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Lens api-key response for ${route} is invalid: expected object`);
  }

  const response = raw as Record<string, unknown>;
  if (typeof response.hasActiveKey !== 'boolean') {
    throw new Error(`Lens api-key response for ${route} is invalid: expected boolean hasActiveKey`);
  }
  if (typeof response.keyPrefix !== 'string') {
    throw new Error(`Lens api-key response for ${route} is invalid: expected string keyPrefix`);
  }
  if (typeof response.keyLast4 !== 'string') {
    throw new Error(`Lens api-key response for ${route} is invalid: expected string keyLast4`);
  }
  if (typeof response.createdAt !== 'number') {
    throw new Error(`Lens api-key response for ${route} is invalid: expected number createdAt`);
  }
  if (response.oneTimeApiKey !== null && typeof response.oneTimeApiKey !== 'string') {
    throw new Error(`Lens api-key response for ${route} is invalid: expected string or null oneTimeApiKey`);
  }

  return {
    hasActiveKey: response.hasActiveKey,
    keyPrefix: response.keyPrefix,
    keyLast4: response.keyLast4,
    createdAt: response.createdAt,
    oneTimeApiKey: response.oneTimeApiKey
  };
}

function getLensPartnerApiKey(ctx: IntegrationContext): string {
  const raw = ctx.config.profiles?.[ctx.profile]?.credentials.partner_api_key_env;
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error(`Lens config is missing profiles.${ctx.profile}.credentials.partner_api_key_env`);
  }
  const envName = raw.trim();
  const value = ctx.envValues[envName];
  if (!value || !value.trim()) {
    throw new Error(`Missing required Lens partner key env var: ${envName}`);
  }
  return value.trim();
}

export async function exchangeLensPartnerSession(ctx: IntegrationContext, scopes: string[]): Promise<string> {
  const exchange = await exchangeAgentSession({
    baseUrl: ctx.baseUrl!,
    basePath: ctx.basePath!,
    apiKey: getLensPartnerApiKey(ctx),
    scopes,
    settings: ctx.settings,
    profile: ctx.profile,
    envValues: ctx.envValues,
    config: ctx.config,
    buildExchangePayload: buildLensExchangePayload
  });
  return exchange.agentToken;
}

export function buildLensKeyResult(
  action: 'mint-key' | 'rotate-key',
  reveal: LensApiKeyReveal,
  storeAsEnvVar: string
): Record<string, unknown> {
  return {
    ok: true,
    action,
    hasActiveKey: reveal.hasActiveKey,
    keyPrefix: reveal.keyPrefix,
    keyLast4: reveal.keyLast4,
    minted: reveal.oneTimeApiKey !== null,
    revealed: reveal.oneTimeApiKey !== null,
    storeAsEnvVar
  };
}

export function printLensKeyReveal(oneTimeApiKey: string, storeAsEnvVar: string): void {
  console.log(
    [
      '================ LENS PROJECT API KEY — SHOWN ONCE ================',
      oneTimeApiKey,
      `Store this value as ${storeAsEnvVar} in the root .env now.`,
      'It cannot be retrieved again; rotation is the only remedy.',
      '==================================================================='
    ].join('\n')
  );
}

export async function lensRequestJson<T>(
  ctx: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  method: string,
  route: string,
  body?: Record<string, unknown>
): Promise<T> {
  const headers: Record<string, string> = {};
  if (ctx.agentToken) {
    headers.authorization = `Bearer ${ctx.agentToken}`;
  }
  if (body) {
    headers['content-type'] = 'application/json';
  }

  const response = await fetch(`${ctx.baseUrl}${normalizePath(ctx.basePath!, route)}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    throw new Error(await describeHttpError(response));
  }

  return response.json() as Promise<T>;
}

export interface LensProvisionedProjectResponse {
  id: string;
  name: string;
  partner_id: string;
  client_slug: string | null;
}

export interface LensProvisionedProject {
  id: string;
  name: string;
  partnerId: string;
  clientSlug: string | null;
}

export function parseLensProvisionedProject(raw: LensProvisionedProjectResponse): LensProvisionedProject {
  return {
    id: raw.id,
    name: raw.name,
    partnerId: raw.partner_id,
    clientSlug: raw.client_slug ?? null
  };
}

export interface LensProjectCreateReveal {
  oneTimeApiKey: string;
  keyPrefix: string;
  keyLast4: string;
  createdAt: number;
}

export function parseLensProjectCreateReveal(raw: unknown, route: string): LensProjectCreateReveal {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Lens project-create apiKey response for ${route} is invalid: expected object`);
  }

  const response = raw as Record<string, unknown>;
  if (typeof response.oneTimeApiKey !== 'string' || !response.oneTimeApiKey) {
    throw new Error(`Lens project-create apiKey response for ${route} is invalid: expected string oneTimeApiKey`);
  }
  if (typeof response.keyPrefix !== 'string') {
    throw new Error(`Lens project-create apiKey response for ${route} is invalid: expected string keyPrefix`);
  }
  if (typeof response.keyLast4 !== 'string') {
    throw new Error(`Lens project-create apiKey response for ${route} is invalid: expected string keyLast4`);
  }
  if (typeof response.createdAt !== 'number') {
    throw new Error(`Lens project-create apiKey response for ${route} is invalid: expected number createdAt`);
  }

  return {
    oneTimeApiKey: response.oneTimeApiKey,
    keyPrefix: response.keyPrefix,
    keyLast4: response.keyLast4,
    createdAt: response.createdAt
  };
}

export interface LensDomainResponse {
  id: string;
  host: string;
  mode: 'exact' | 'subdomain';
  created_at: number;
}

export interface LensDomain {
  id: string;
  host: string;
  mode: 'exact' | 'subdomain';
  createdAt: number;
}

export function parseLensDomain(raw: LensDomainResponse): LensDomain {
  return {
    id: raw.id,
    host: raw.host,
    mode: raw.mode,
    createdAt: raw.created_at
  };
}

export async function createOrFindDomain(
  session: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  projectId: string,
  host: string
): Promise<{ created: boolean; domain: LensDomain }> {
  const route = lensProjectRoute(projectId, '/domains');
  try {
    const payload = await lensProvisioningRequestJson<{ domain: LensDomainResponse }>(session, 'POST', route, {
      host,
      mode: 'exact'
    });
    return { created: true, domain: parseLensDomain(payload.domain) };
  } catch (error) {
    if (!(error instanceof LensHttpError) || error.status !== 409 || error.code !== 'DOMAIN_EXISTS') {
      throw error;
    }
    const listed = await lensProvisioningRequestJson<{ domains: LensDomainResponse[] }>(session, 'GET', route);
    const existing = listed.domains
      .map(parseLensDomain)
      .find((candidate) => candidate.host === host && candidate.mode === 'exact');
    if (!existing) {
      throw new Error(
        `Lens reported DOMAIN_EXISTS for host "${host}" (mode exact) on project ${projectId}, but the domain list does not contain it`
      );
    }
    return { created: false, domain: existing };
  }
}

export interface LensPartnerResponse {
  id: string;
  name: string;
  mockup_host: string | null;
}

export interface LensPartner {
  id: string;
  name: string;
  mockupHost: string | null;
}

export function parseLensPartner(raw: LensPartnerResponse): LensPartner {
  return {
    id: raw.id,
    name: raw.name,
    mockupHost: raw.mockup_host ?? null
  };
}

export type MockupHostnameStatus = 'none' | 'setup_needed' | 'dns_pending' | 'cert_pending' | 'active' | 'failed';

const MOCKUP_HOSTNAME_STATUSES: readonly MockupHostnameStatus[] = [
  'none',
  'setup_needed',
  'dns_pending',
  'cert_pending',
  'active',
  'failed'
];

export interface LensMockupHostnameResponse {
  status: string;
  hostname: string | null;
  dns_target: string | null;
  mockup_host: string | null;
  hostname_status: string | null;
  ssl_status: string | null;
  last_checked_at: number | null;
  last_error: string | null;
}

export interface LensMockupHostname {
  status: MockupHostnameStatus;
  hostname: string | null;
  dnsTarget: string | null;
  mockupHost: string | null;
  hostnameStatus: string | null;
  sslStatus: string | null;
  lastCheckedAt: number | null;
  lastError: string | null;
}

export function parseLensMockupHostname(raw: LensMockupHostnameResponse, route: string): LensMockupHostname {
  const status = raw.status;
  if (!MOCKUP_HOSTNAME_STATUSES.includes(status as MockupHostnameStatus)) {
    throw new Error(`Lens mockup-hostname response for ${route} is invalid: unexpected status ${JSON.stringify(status)}`);
  }

  return {
    status: status as MockupHostnameStatus,
    hostname: raw.hostname ?? null,
    dnsTarget: raw.dns_target ?? null,
    mockupHost: raw.mockup_host ?? null,
    hostnameStatus: raw.hostname_status ?? null,
    sslStatus: raw.ssl_status ?? null,
    lastCheckedAt: raw.last_checked_at ?? null,
    lastError: raw.last_error ?? null
  };
}

export interface LensReviewLink {
  id: string;
  label: string | null;
  createdAt: number;
  revokedAt: number | null;
  status: 'active' | 'revoked';
  startUrl: string | null;
  url: string | null;
}

export class LensHttpError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly route: string;
  readonly method: string;
  readonly requestBody: Record<string, unknown> | null;

  constructor(params: {
    status: number;
    code: string | null;
    message: string;
    route: string;
    method: string;
    requestBody: Record<string, unknown> | null;
  }) {
    const bodySuffix = params.requestBody ? ` (request body: ${JSON.stringify(params.requestBody)})` : '';
    super(
      `Lens ${params.method} ${params.route} failed with ${params.status}${params.code ? ` ${params.code}` : ''}: ${params.message}${bodySuffix}`
    );
    this.name = 'LensHttpError';
    this.status = params.status;
    this.code = params.code;
    this.route = params.route;
    this.method = params.method;
    this.requestBody = params.requestBody;
  }
}

// Lens list cap: workers/api/src/handlers/annotations.ts `LIMIT 500` (Lens 8b8b402).
export const LENS_ANNOTATIONS_PAGE_CAP = 500;

export type LensPullErrorCode =
  | 'LENS_PULL_INVALID_STATUS'
  | 'LENS_PULL_STAMP_MISMATCH'
  | 'LENS_PULL_PAGE_CAP';

export class LensPullError extends Error {
  readonly code: LensPullErrorCode;
  readonly invalidStatus: string | null;
  readonly listStatus: AnnotationStatus | null;
  readonly cap: number | null;
  readonly annotationsUpdatedAtFirst: number | null;
  readonly annotationsUpdatedAtSecond: number | null;

  constructor(params: {
    code: LensPullErrorCode;
    message: string;
    invalidStatus?: string | null;
    listStatus?: AnnotationStatus | null;
    cap?: number | null;
    annotationsUpdatedAtFirst?: number | null;
    annotationsUpdatedAtSecond?: number | null;
  }) {
    super(`${params.code}: ${params.message}`);
    this.name = 'LensPullError';
    this.code = params.code;
    this.invalidStatus = params.invalidStatus ?? null;
    this.listStatus = params.listStatus ?? null;
    this.cap = params.cap ?? null;
    this.annotationsUpdatedAtFirst = params.annotationsUpdatedAtFirst ?? null;
    this.annotationsUpdatedAtSecond = params.annotationsUpdatedAtSecond ?? null;
  }
}

async function readLensErrorEnvelope(response: Response): Promise<{ code: string | null; message: string }> {
  const fallback = `${response.status} ${response.statusText}`.trim();
  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    try {
      const text = await response.text();
      return { code: null, message: text.trim() || fallback };
    } catch {
      return { code: null, message: fallback };
    }
  }

  if (
    payload &&
    typeof payload === 'object' &&
    'error' in payload &&
    payload.error &&
    typeof payload.error === 'object'
  ) {
    const errorPayload = payload.error as Record<string, unknown>;
    const code = typeof errorPayload.code === 'string' ? errorPayload.code : null;
    const message = typeof errorPayload.message === 'string' ? errorPayload.message : fallback;
    return { code, message };
  }

  return { code: null, message: fallback };
}

export async function lensProvisioningRequestJson<T>(
  ctx: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  method: string,
  route: string,
  body?: Record<string, unknown>
): Promise<T> {
  const headers: Record<string, string> = {};
  if (ctx.agentToken) {
    headers.authorization = `Bearer ${ctx.agentToken}`;
  }
  if (body) {
    headers['content-type'] = 'application/json';
  }

  const response = await fetch(`${ctx.baseUrl}${normalizePath(ctx.basePath!, route)}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const { code, message } = await readLensErrorEnvelope(response);
    throw new LensHttpError({
      status: response.status,
      code,
      message,
      route,
      method,
      requestBody: body ?? null
    });
  }

  return response.json() as Promise<T>;
}

export async function lensRequestMultipart<T>(
  ctx: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  route: string,
  form: FormData
): Promise<T> {
  const headers: Record<string, string> = {};
  if (ctx.agentToken) {
    headers.authorization = `Bearer ${ctx.agentToken}`;
  }

  const response = await fetch(`${ctx.baseUrl}${normalizePath(ctx.basePath!, route)}`, {
    method: 'POST',
    headers,
    body: form
  });

  if (!response.ok) {
    const { code, message } = await readLensErrorEnvelope(response);
    throw new LensHttpError({
      status: response.status,
      code,
      message,
      route,
      method: 'POST',
      requestBody: { paths: Array.from(form.keys()) }
    });
  }

  return response.json() as Promise<T>;
}

export const LENS_MOCKUP_MAX_BATCH_FILES = 200;
export const LENS_MOCKUP_MAX_BATCH_BYTES = 50 * 1024 * 1024;

export interface LensMockupFile {
  path: string;
  bytes: number;
  absPath: string;
}

export async function enumerateLocalMockupFiles(dir: string): Promise<LensMockupFile[]> {
  const files: LensMockupFile[] = [];

  async function walk(current: string): Promise<void> {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const absPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(absPath);
      } else if (entry.isFile()) {
        const stats = await fs.stat(absPath);
        files.push({
          path: path.relative(dir, absPath).replace(/\\/g, '/'),
          bytes: stats.size,
          absPath
        });
      }
    }
  }

  await walk(dir);
  return files.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0));
}

export type LensMockupViolation =
  | { kind: 'file'; path: string; reason: string }
  | {
      kind: 'subpath-reference';
      path: string;
      tag: string;
      attribute: string;
      reference: string;
      reason: string;
    };

export const LENS_MOCKUP_URL_ATTRIBUTES = {
  scalar: ['action', 'cite', 'data', 'formaction', 'href', 'poster', 'src'],
  candidateList: ['srcset', 'imagesrcset'],
  whitespaceList: ['ping']
} as const;

export const MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE = 'MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE';

function formatMockupViolation(violation: LensMockupViolation): string {
  if (violation.kind === 'file') {
    return `- kind="file" path=${JSON.stringify(violation.path)} reason=${JSON.stringify(violation.reason)}`;
  }
  return `- kind="subpath-reference" path=${JSON.stringify(violation.path)} tag=${JSON.stringify(violation.tag)} attribute=${JSON.stringify(violation.attribute)} reference=${JSON.stringify(violation.reference)} reason=${JSON.stringify(violation.reason)}`;
}

export class LensMockupSubpathSafetyError extends Error {
  readonly violations: readonly LensMockupViolation[];

  constructor(violations: readonly LensMockupViolation[]) {
    const subpathViolationCount = violations.filter((violation) => violation.kind === 'subpath-reference').length;
    super(
      [
        `${MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE}: upload pre-validation found ${subpathViolationCount} subpath-safety violation(s) (${violations.length} total violation(s))`,
        ...violations.map(formatMockupViolation)
      ].join('\n')
    );
    this.name = 'LensMockupSubpathSafetyError';
    this.violations = violations;
  }
}

function validateMockupFile(file: LensMockupFile): LensMockupViolation[] {
  const reasons: string[] = [];
  const dotIndex = file.path.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.path.slice(dotIndex).toLowerCase() : '';
  if (!(extension in LENS_MOCKUP_CONTENT_TYPES)) {
    reasons.push(`unsupported extension "${extension || '(none)'}" (not in LENS_MOCKUP_CONTENT_TYPES)`);
  }
  if (file.bytes === 0) {
    reasons.push('empty file');
  }
  if (file.bytes > LENS_MOCKUP_MAX_FILE_BYTES) {
    reasons.push(`file is ${file.bytes} bytes, over the ${LENS_MOCKUP_MAX_FILE_BYTES}-byte per-file limit (LENS_MOCKUP_MAX_FILE_BYTES)`);
  }
  if (file.path.split('/').includes('..')) {
    reasons.push('path contains a ".." segment');
  }
  if (/%2f|%5c/i.test(file.path)) {
    reasons.push('path contains an encoded separator');
  }
  if (file.path.includes('\\')) {
    reasons.push('path contains a backslash');
  }
  if (file.path.endsWith('/')) {
    reasons.push('path ends with a slash');
  }
  return reasons.map((reason) => ({ kind: 'file', path: file.path, reason }));
}

function isAsciiWhitespace(character: string): boolean {
  return character === '\t' || character === '\n' || character === '\f' || character === '\r' || character === ' ';
}

function trimAsciiWhitespace(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && isAsciiWhitespace(value[start])) start += 1;
  while (end > start && isAsciiWhitespace(value[end - 1])) end -= 1;
  return value.slice(start, end);
}

function splitAsciiWhitespace(value: string): string[] {
  const tokens: string[] = [];
  let position = 0;
  while (position < value.length) {
    while (position < value.length && isAsciiWhitespace(value[position])) position += 1;
    const start = position;
    while (position < value.length && !isAsciiWhitespace(value[position])) position += 1;
    if (position > start) tokens.push(value.slice(start, position));
  }
  return tokens;
}

function skipSrcsetDescriptor(value: string, start: number): number {
  let position = start;
  let parentheses = 0;
  while (position < value.length) {
    const character = value[position];
    position += 1;
    if (character === '(') parentheses += 1;
    else if (character === ')' && parentheses > 0) parentheses -= 1;
    else if (character === ',' && parentheses === 0) break;
  }
  return position;
}

function tokenizeSrcsetCandidates(value: string): string[] {
  const candidates: string[] = [];
  let position = 0;
  while (position < value.length) {
    while (position < value.length && (isAsciiWhitespace(value[position]) || value[position] === ',')) position += 1;
    const urlStart = position;
    while (position < value.length && !isAsciiWhitespace(value[position])) position += 1;
    let url = value.slice(urlStart, position);
    let hadTrailingComma = false;
    while (url.endsWith(',')) {
      url = url.slice(0, -1);
      hadTrailingComma = true;
    }
    if (url) candidates.push(url);
    if (hadTrailingComma) continue;
    position = skipSrcsetDescriptor(value, position);
  }
  return candidates;
}

function isSingleSlashRootAbsolute(reference: string): boolean {
  return reference.startsWith('/') && !reference.startsWith('//');
}

function referencesForMockupAttribute(attribute: string, value: string): string[] {
  const scalarAttributes = LENS_MOCKUP_URL_ATTRIBUTES.scalar as readonly string[];
  if (scalarAttributes.includes(attribute)) return [trimAsciiWhitespace(value)];
  const candidateListAttributes = LENS_MOCKUP_URL_ATTRIBUTES.candidateList as readonly string[];
  if (candidateListAttributes.includes(attribute)) return tokenizeSrcsetCandidates(value);
  const whitespaceListAttributes = LENS_MOCKUP_URL_ATTRIBUTES.whitespaceList as readonly string[];
  return whitespaceListAttributes.includes(attribute) ? splitAsciiWhitespace(value) : [];
}

function classifyMockupBaseHref(
  filePath: string,
  tag: string,
  attribute: string,
  value: string
): LensMockupViolation | null {
  if (tag !== 'base') return null;
  if (attribute !== 'href') return null;
  const reference = trimAsciiWhitespace(value);
  if (!reference.startsWith('/') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(reference)) return null;
  return {
    kind: 'subpath-reference',
    path: filePath,
    tag,
    attribute,
    reference,
    reason: 'base href can re-root relative references outside the published subpath'
  };
}

function classifyMockupHtmlReferences(filePath: string, html: string): LensMockupViolation[] {
  const violations: LensMockupViolation[] = [];

  for (const element of parse(html).querySelectorAll('*')) {
    const tag = element.tagName.toLowerCase();
    for (const [rawAttribute, value] of Object.entries(element.attributes)) {
      const attribute = rawAttribute.toLowerCase();
      for (const reference of referencesForMockupAttribute(attribute, value)) {
        if (isSingleSlashRootAbsolute(reference)) {
          violations.push({
            kind: 'subpath-reference',
            path: filePath,
            tag,
            attribute,
            reference,
            reason: 'single-slash root-absolute reference is not prefix-compatible'
          });
        }
      }
      const baseHrefViolation = classifyMockupBaseHref(filePath, tag, attribute, value);
      if (baseHrefViolation) violations.push(baseHrefViolation);
    }
  }
  return violations;
}

function compareMockupViolations(left: LensMockupViolation, right: LensMockupViolation): number {
  const leftFields = [
    left.path,
    left.kind,
    left.kind === 'subpath-reference' ? left.tag : '',
    left.kind === 'subpath-reference' ? left.attribute : '',
    left.kind === 'subpath-reference' ? left.reference : '',
    left.reason
  ];
  const rightFields = [
    right.path,
    right.kind,
    right.kind === 'subpath-reference' ? right.tag : '',
    right.kind === 'subpath-reference' ? right.attribute : '',
    right.kind === 'subpath-reference' ? right.reference : '',
    right.reason
  ];
  for (let index = 0; index < leftFields.length; index++) {
    if (leftFields[index] < rightFields[index]) return -1;
    if (leftFields[index] > rightFields[index]) return 1;
  }
  return 0;
}

export async function validateMockupFiles(files: readonly LensMockupFile[]): Promise<LensMockupViolation[]> {
  const violations: LensMockupViolation[] = [];
  for (const file of files) {
    const fileViolations = validateMockupFile(file);
    violations.push(...fileViolations);
    if (file.path.toLowerCase().endsWith('.html') && fileViolations.length === 0) {
      violations.push(...classifyMockupHtmlReferences(file.path, await fs.readFile(file.absPath, 'utf8')));
    }
  }
  return violations.sort(compareMockupViolations);
}

export function splitUploadBatches(
  files: readonly LensMockupFile[],
  maxFiles: number,
  maxBytes: number
): LensMockupFile[][] {
  const batches: LensMockupFile[][] = [];
  let current: LensMockupFile[] = [];
  let currentBytes = 0;
  for (const file of files) {
    if (current.length > 0 && (current.length >= maxFiles || currentBytes + file.bytes > maxBytes)) {
      batches.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(file);
    currentBytes += file.bytes;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

export interface LensMockupSetDiff {
  toDelete: string[];
  missingRemotely: string[];
  extraRemotely: string[];
}

export function diffMockupSets(local: readonly string[], remote: readonly string[]): LensMockupSetDiff {
  const localSet = new Set(local);
  const remoteSet = new Set(remote);
  const remoteOnly = remote.filter((remotePath) => !localSet.has(remotePath));
  return {
    toDelete: remoteOnly,
    missingRemotely: local.filter((localPath) => !remoteSet.has(localPath)),
    extraRemotely: [...remoteOnly]
  };
}

export async function writeLensCommandArtifact(
  artifactDir: string,
  command: string,
  payload: Record<string, unknown>
): Promise<{ jsonPath: string }> {
  const projectId = typeof payload.projectId === 'string' && payload.projectId ? payload.projectId : null;
  const targetDir = projectId ? path.join(artifactDir, projectId) : artifactDir;
  await fs.mkdir(targetDir, { recursive: true });
  const jsonPath = path.join(targetDir, `${command}.latest.json`);
  await fs.writeFile(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return { jsonPath };
}

function formatTargetSummary(targetType: string, target: Record<string, unknown>): string {
  if (targetType === 'text' && typeof target.quote === 'string' && target.quote.trim()) {
    return target.quote.trim();
  }
  if (targetType === 'element' && typeof target.selector === 'string' && target.selector.trim()) {
    return target.selector.trim();
  }
  if (targetType === 'element' && typeof target.css_selector === 'string' && target.css_selector.trim()) {
    return target.css_selector.trim();
  }
  if (targetType === 'page') {
    return 'Whole page';
  }
  if (typeof target.text === 'string' && target.text.trim()) {
    return target.text.trim();
  }
  return 'No target summary available';
}

function groupAnnotations(annotations: LensAnnotation[]): Map<string, LensAnnotation[]> {
  const grouped = new Map<string, LensAnnotation[]>();
  for (const annotation of annotations) {
    const bucket = grouped.get(annotation.pageUrl) ?? [];
    bucket.push(annotation);
    grouped.set(annotation.pageUrl, bucket);
  }
  for (const entries of grouped.values()) {
    entries.sort((left, right) => {
      if (left.status !== right.status) {
        return left.status === 'open' ? -1 : 1;
      }
      return right.updatedAt - left.updatedAt;
    });
  }
  return grouped;
}

export function buildLensMarkdown(params: {
  profile: string;
  pulledAtIso: string;
  project: LensProject;
  filters: { status: string; url: string | null };
  annotations: LensAnnotation[];
}): string {
  const lines: string[] = [
    '# Lens Annotation Snapshot',
    '',
    '> Non-authoritative view. Use `annotations.latest.json` as the canonical snapshot.',
    '',
    `- Project: ${params.project.name} (${params.project.id})`,
    `- Profile: ${params.profile}`,
    `- Pulled at: ${params.pulledAtIso}`,
    `- Status filter: ${params.filters.status}`,
    `- URL filter: ${params.filters.url ?? 'none'}`,
    ''
  ];

  const groups = groupAnnotations(params.annotations);
  for (const [pageUrl, annotations] of groups.entries()) {
    lines.push(`## ${pageUrl}`);
    lines.push('');
    for (const annotation of annotations) {
      lines.push(`### ${annotation.id}`);
      lines.push(`- Status: ${annotation.status}`);
      lines.push(`- Target: ${formatTargetSummary(annotation.targetType, annotation.target)}`);
      const clientImages = lensClientImages(annotation);
      if (clientImages !== null) {
        lines.push(`- Client images (${clientImages.urls.length}):`);
        for (const url of clientImages.urls) {
          lines.push(`  - ${url}`);
        }
      }
      lines.push('- Target payload:');
      lines.push(...JSON.stringify(annotation.target, null, 2).split('\n').map((line) => `    ${line}`));
      lines.push(`- Comment: ${annotation.comment}`);
      lines.push(`- Created: ${new Date(annotation.createdAt).toISOString()}`);
      lines.push(`- Updated: ${new Date(annotation.updatedAt).toISOString()}`);
      if (annotation.resolvedAt) {
        lines.push(`- Resolved: ${new Date(annotation.resolvedAt).toISOString()}`);
      }
      lines.push('');
    }
  }

  if (params.annotations.length === 0) {
    lines.push('No annotations matched the current filters.');
  }

  return lines.join('\n');
}

export async function writeLensArtifacts(params: {
  artifactDir: string;
  profile: string;
  pulledAtMs: number;
  project: LensProject;
  filters: { status: string; url: string | null };
  annotations: LensAnnotation[];
  source: { apiBaseUrl: string };
}): Promise<{ jsonPath: string; markdownPath: string; pulledAtIso: string }> {
  const pulledAtIso = new Date(params.pulledAtMs).toISOString();
  const snapshot = {
    pulledAtMs: params.pulledAtMs,
    pulledAtIso,
    profile: params.profile,
    source: params.source,
    project: params.project,
    filters: params.filters,
    annotations: params.annotations
  };

  await fs.mkdir(params.artifactDir, { recursive: true });
  const jsonPath = path.join(params.artifactDir, 'annotations.latest.json');
  const markdownPath = path.join(params.artifactDir, 'annotations.latest.md');

  await fs.writeFile(jsonPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  await fs.writeFile(
    markdownPath,
    `${buildLensMarkdown({
      profile: params.profile,
      pulledAtIso,
      project: params.project,
      filters: params.filters,
      annotations: params.annotations
    })}\n`,
    'utf8'
  );

  return { jsonPath, markdownPath, pulledAtIso };
}
