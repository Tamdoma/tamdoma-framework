import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const REVIEW_STATE_SCHEMA = 'lens-review-state-v1';
export const REVIEW_DIR_NAME = '_lens-review';

export type RoundStatus = 'complete' | 'incomplete';

export interface ReviewLinkState {
  id: string;
  url: string;
  start_url: string;
}

export interface ReviewRoundState {
  round: number;
  status: RoundStatus;
  publish_path?: string;
  annotations_path?: string;
  resolve_path?: string;
}

export interface ReviewSession {
  $schema: typeof REVIEW_STATE_SCHEMA;
  project_id: string;
  client_slug: string;
  mockup_host: string;
  review_link?: ReviewLinkState;
  active_round: number;
  applied_annotations_path?: string;
  rounds: ReviewRoundState[];
}

export function reviewDir(deliverableDir: string): string {
  return join(deliverableDir, REVIEW_DIR_NAME);
}

export function roundDirName(round: number): string {
  return `round-${String(round).padStart(3, '0')}`;
}

export function roundDir(deliverableDir: string, round: number): string {
  return join(reviewDir(deliverableDir), roundDirName(round));
}

function requireString(value: unknown, field: string, filePath: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Review state ${filePath} is invalid: expected non-empty string ${field}`);
  }
  return value;
}

function parseReviewLink(raw: unknown, filePath: string): ReviewLinkState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Review state ${filePath} is invalid: expected object review_link`);
  }
  const record = raw as Record<string, unknown>;
  return {
    id: requireString(record.id, 'review_link.id', filePath),
    url: requireString(record.url, 'review_link.url', filePath),
    start_url: requireString(record.start_url, 'review_link.start_url', filePath)
  };
}

function parseRound(raw: unknown, index: number, filePath: string): ReviewRoundState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Review state ${filePath} is invalid: expected object rounds[${index}]`);
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.round !== 'number' || !Number.isInteger(record.round) || record.round < 1) {
    throw new Error(`Review state ${filePath} is invalid: expected positive integer rounds[${index}].round`);
  }
  if (record.status !== 'complete' && record.status !== 'incomplete') {
    throw new Error(`Review state ${filePath} is invalid: expected complete|incomplete rounds[${index}].status`);
  }
  const round: ReviewRoundState = { round: record.round, status: record.status };
  if (record.publish_path !== undefined) round.publish_path = requireString(record.publish_path, `rounds[${index}].publish_path`, filePath);
  if (record.annotations_path !== undefined) round.annotations_path = requireString(record.annotations_path, `rounds[${index}].annotations_path`, filePath);
  if (record.resolve_path !== undefined) round.resolve_path = requireString(record.resolve_path, `rounds[${index}].resolve_path`, filePath);
  return round;
}

export function parseReviewSession(rawText: string, filePath: string): ReviewSession {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    throw new Error(`Review state ${filePath} is invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Review state ${filePath} is invalid: expected object`);
  }
  const record = parsed as Record<string, unknown>;
  if (record.$schema !== REVIEW_STATE_SCHEMA) {
    throw new Error(`Review state ${filePath} is invalid: expected $schema "${REVIEW_STATE_SCHEMA}"`);
  }
  if (typeof record.active_round !== 'number' || !Number.isInteger(record.active_round) || record.active_round < 0) {
    throw new Error(`Review state ${filePath} is invalid: expected non-negative integer active_round`);
  }
  if (!Array.isArray(record.rounds)) {
    throw new Error(`Review state ${filePath} is invalid: expected array rounds`);
  }
  const session: ReviewSession = {
    $schema: REVIEW_STATE_SCHEMA,
    project_id: requireString(record.project_id, 'project_id', filePath),
    client_slug: requireString(record.client_slug, 'client_slug', filePath),
    mockup_host: requireString(record.mockup_host, 'mockup_host', filePath),
    active_round: record.active_round,
    rounds: record.rounds.map((raw, index) => parseRound(raw, index, filePath))
  };
  if (record.review_link !== undefined) session.review_link = parseReviewLink(record.review_link, filePath);
  if (record.applied_annotations_path !== undefined) {
    session.applied_annotations_path = requireString(record.applied_annotations_path, 'applied_annotations_path', filePath);
  }
  return session;
}

export function readReviewSession(deliverableDir: string): ReviewSession | null {
  const filePath = join(reviewDir(deliverableDir), 'session.json');
  if (!existsSync(filePath)) return null;
  return parseReviewSession(readFileSync(filePath, 'utf8'), filePath);
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  const tempPath = `${filePath}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  renameSync(tempPath, filePath);
}

export function writeReviewSession(deliverableDir: string, session: ReviewSession): string {
  const dir = reviewDir(deliverableDir);
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, 'session.json');
  parseReviewSession(JSON.stringify(session), filePath);
  writeJsonAtomic(filePath, session);
  return filePath;
}

export function writeRoundArtifact(
  deliverableDir: string,
  round: number,
  artifact: 'publish' | 'annotations' | 'resolve',
  payload: unknown
): string {
  const dir = roundDir(deliverableDir, round);
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, `${artifact}.json`);
  writeJsonAtomic(filePath, payload);
  return filePath;
}

export function writeReviewLinkArtifact(deliverableDir: string, link: ReviewLinkState): string {
  const dir = reviewDir(deliverableDir);
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, 'review-link.latest.json');
  writeJsonAtomic(filePath, link);
  return filePath;
}

export interface RoundScan {
  round: number;
  dir: string;
  status: RoundStatus;
  has_publish: boolean;
  has_annotations: boolean;
  has_resolve: boolean;
}

/**
 * Scans round-NNN folders on disk. A round folder without publish.json is
 * reported as status "incomplete" — never repaired or removed.
 */
export function scanRounds(deliverableDir: string): RoundScan[] {
  const dir = reviewDir(deliverableDir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^round-\d{3}$/.test(entry.name))
    .map((entry) => {
      const round = Number.parseInt(entry.name.slice('round-'.length), 10);
      const folder = join(dir, entry.name);
      const hasPublish = existsSync(join(folder, 'publish.json'));
      return {
        round,
        dir: folder,
        status: (hasPublish ? 'complete' : 'incomplete') as RoundStatus,
        has_publish: hasPublish,
        has_annotations: existsSync(join(folder, 'annotations.json')),
        has_resolve: existsSync(join(folder, 'resolve.json'))
      };
    })
    .sort((left, right) => left.round - right.round);
}
