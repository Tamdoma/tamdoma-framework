#!/usr/bin/env bun
/**
 * Restyle publish.json rewrite for connectors/restyle (D4). Rebuilds
 * files[] for the active round: reviewed entries preserved verbatim and in
 * original relative order, the index.html entry, then current gallery-only
 * entries sorted by path — plus _font-delivery.json when the prep-installed
 * note exists. Every other publish.json key is copied verbatim;
 * session.json and review-link.latest.json are never opened for write.
 * Refuses naming every disk file outside the derived set.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  readReviewSession,
  REVIEW_DIR_NAME,
  roundDirName,
  writeRoundArtifact
} from './libraries/review-state';
import {
  classifyRoundFiles,
  collectLocalRefs,
  parsePublishJson,
  scanPublishFiles,
  sha256File,
  type PublishFileEntry,
  type PublishJson
} from './libraries/restyle-round';

const PUBLISH_PARENT = '_lens-publish';
const FONT_NOTE = '_font-delivery.json';
const USAGE = 'Usage: bun restyle-publish-state.ts --deliverable-dir <dir>';

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--') || value === undefined) {
      throw new Error(`Invalid argument pair: ${key} ${value ?? ''}`);
    }
    args[key.slice(2)] = value;
  }
  return args;
}

function refuse(offenders: string[]): never {
  for (const offender of offenders.sort()) console.error(`restyle-publish-state: refusing: ${offender}`);
  process.exit(1);
}

if (import.meta.main) {
  let args: Record<string, string>;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exit(2);
  }
  const deliverableDir = args['deliverable-dir'];
  if (!deliverableDir) {
    console.error(USAGE);
    process.exit(2);
  }

  const session = readReviewSession(deliverableDir);
  if (session === null) refuse([`${REVIEW_DIR_NAME}/session.json`]);
  const activeRound = session.active_round;
  const publishJsonRel = `${REVIEW_DIR_NAME}/${roundDirName(activeRound)}/publish.json`;
  const publishJsonPath = join(deliverableDir, publishJsonRel);
  if (!existsSync(publishJsonPath)) refuse([publishJsonRel]);
  let publish: PublishJson;
  try {
    publish = parsePublishJson(readFileSync(publishJsonPath, 'utf8'));
  } catch (error) {
    refuse([`${publishJsonRel} (${error instanceof Error ? error.message : String(error)})`]);
  }
  const publishDir = join(deliverableDir, PUBLISH_PARENT, roundDirName(activeRound));
  if (!existsSync(publishDir)) refuse([`${PUBLISH_PARENT}/${roundDirName(activeRound)}`]);

  const { classification, offenders } = classifyRoundFiles(publish!, publishDir);
  if (classification === null || offenders.length > 0) {
    refuse(offenders.length > 0 ? offenders : ['index.html (not recorded in publish.json files[])']);
  }

  const refs: ReturnType<typeof collectLocalRefs> = collectLocalRefs(readFileSync(join(publishDir, 'index.html'), 'utf8'), publishDir, publishDir);
  if (refs.missing.length > 0 || refs.outside.length > 0) refuse([...refs.missing, ...refs.outside]);
  const allowed = new Set<string>([...classification.reviewed.keys(), 'index.html', ...classification.galleryOnly, ...refs.present, FONT_NOTE]);
  const drift = scanPublishFiles(publishDir).filter((path) => !allowed.has(path));
  if (drift.length > 0) refuse(drift);

  const galleryOnlyCurrent = [...new Set([
    ...classification.galleryOnly.filter((path) => existsSync(join(publishDir, path))),
    ...refs.present.filter((path) => path !== 'index.html' && !classification.reviewed.has(path)),
    ...(existsSync(join(publishDir, FONT_NOTE)) ? [FONT_NOTE] : [])
  ])].sort();
  const files: PublishFileEntry[] = [
    ...publish!.files.filter((file) => classification.reviewed.has(file.path)),
    { path: 'index.html', sha256: sha256File(join(publishDir, 'index.html')) },
    ...galleryOnlyCurrent.map((path): PublishFileEntry => ({ path, sha256: sha256File(join(publishDir, path)) }))
  ];
  const written = writeRoundArtifact(deliverableDir, activeRound, 'publish', { ...publish!, files });
  console.log(JSON.stringify({ ok: true, round: activeRound, publish: written, files: files.length }, null, 2));
}
