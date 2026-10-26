#!/usr/bin/env bun
/**
 * Restyle preparation for connectors/restyle (D2). Repaints the active
 * published round's gallery index in place: verifies the round's publish.json
 * against the publish directory, generates a new index.html from the
 * presentation through generate-gallery.ts --files (published HTML in
 * files[] order), then installs it atomically and deletes gallery-only
 * paths the new index no longer references. Reviewed bytes are never
 * touched. Every refusal names all offending paths and changes no file.
 */
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { decodeHtml } from '../../../../shared/html-entities';
import {
  readReviewSession,
  REVIEW_DIR_NAME,
  REVIEW_STATE_SCHEMA,
  roundDir,
  roundDirName,
  scanRounds
} from './libraries/review-state';
import {
  classifyRoundFiles,
  collectLocalRefs,
  newerRoundFolders,
  parsePublishJson,
  scanPublishFiles,
  sha256File,
  type PublishJson
} from './libraries/restyle-round';

const PUBLISH_PARENT = '_lens-publish';
const FONT_NOTE = '_font-delivery.json';
const USAGE = 'Usage: bun restyle-prepare.ts --deliverable-dir <dir> --presentation <path> [--title <title>]';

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
  for (const offender of offenders.sort()) console.error(`restyle-prepare: refusing: ${offender}`);
  process.exit(1);
}

function indexTitle(html: string): string | null {
  const match = /<title>([^<]*)<\/title>/i.exec(html);
  return match === null ? null : decodeHtml(match[1]);
}

function writeFileAtomic(filePath: string, content: string): void {
  const tempPath = join(dirname(filePath), `.${Date.now()}-${process.pid}.tmp`);
  writeFileSync(tempPath, content, 'utf8');
  renameSync(tempPath, filePath);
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
  if (!deliverableDir || !args.presentation) {
    console.error(USAGE);
    process.exit(2);
  }

  const offenders: string[] = [];
  const session = readReviewSession(deliverableDir);
  if (session === null) refuse([`${REVIEW_DIR_NAME}/session.json`]);
  if (session.$schema !== REVIEW_STATE_SCHEMA) {
    refuse([`${REVIEW_DIR_NAME}/session.json (${session.$schema} is not a mockup review session)`]);
  }
  const activeRound = session.active_round;
  const reviewRoundDir = roundDir(deliverableDir, activeRound);
  const publishJsonPath = join(reviewRoundDir, 'publish.json');
  const publishDir = join(deliverableDir, PUBLISH_PARENT, roundDirName(activeRound));

  let publish: PublishJson | null = null;
  if (!existsSync(publishJsonPath)) {
    offenders.push(`${REVIEW_DIR_NAME}/${roundDirName(activeRound)}/publish.json`);
  } else {
    try {
      publish = parsePublishJson(readFileSync(publishJsonPath, 'utf8'));
    } catch (error) {
      offenders.push(`${REVIEW_DIR_NAME}/${roundDirName(activeRound)}/publish.json (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  for (const scan of scanRounds(deliverableDir)) {
    if (scan.round > activeRound) offenders.push(`${REVIEW_DIR_NAME}/${roundDirName(scan.round)}`);
  }
  for (const name of newerRoundFolders(join(deliverableDir, PUBLISH_PARENT), activeRound)) {
    offenders.push(`${PUBLISH_PARENT}/${name}`);
  }
  if (offenders.length > 0) refuse(offenders);
  if (!existsSync(publishDir)) {
    refuse([`${PUBLISH_PARENT}/${roundDirName(activeRound)}`]);
  }

  const { classification, offenders: classificationOffenders } = classifyRoundFiles(publish!, publishDir);
  offenders.push(...classificationOffenders);
  const indexPath = join(publishDir, 'index.html');
  if (!existsSync(indexPath)) offenders.push('index.html');
  if (offenders.length > 0) refuse(offenders);
  const variantFiles = publish!.files
    .filter((file) => file.path !== 'index.html' && file.path.toLowerCase().endsWith('.html'))
    .map((file) => file.path);

  const title = args.title ?? indexTitle(readFileSync(indexPath, 'utf8'));
  if (title === null) refuse(['index.html (no <title> element to carry into the restyled gallery)']);

  // Generation happens under the system temp dir: a refusal or failure must
  // change no file inside the deliverable directory.
  const tempDir = mkdtempSync(join(tmpdir(), 'restyle-prepare-'));
  try {
    const filesJson = join(tempDir, 'files.json');
    writeFileSync(filesJson, JSON.stringify(variantFiles), 'utf8');
    const generated = spawnSync('bun', [
      join(import.meta.dir, 'generate-gallery.ts'),
      '--variants-dir', tempDir,
      '--title', title!,
      '--round', String(activeRound),
      '--presentation', resolve(args.presentation),
      '--files', filesJson,
      '--out', join(tempDir, 'index.html')
    ], { encoding: 'utf8' });
    if (generated.status !== 0) {
      process.stderr.write(generated.stderr);
      process.exit(generated.status ?? 1);
    }
    const newIndex = readFileSync(join(tempDir, 'index.html'), 'utf8');
    const refs = collectLocalRefs(newIndex, publishDir, publishDir);
    const allowed: Set<string> = new Set([...publish!.files.map((file) => file.path), ...refs.present, FONT_NOTE]);
    offenders.push(...scanPublishFiles(publishDir).filter((path) => !allowed.has(path)));
    for (const rel of [...refs.missing, ...refs.outside]) offenders.push(rel);
    for (const rel of refs.present) {
      const reviewedHash = classification!.reviewed.get(rel);
      if (reviewedHash !== undefined && sha256File(join(publishDir, rel)) !== reviewedHash) offenders.push(rel);
    }
    if (offenders.length > 0) refuse(offenders);

    const keep = new Set(refs.present);
    const newFontNote = join(tempDir, FONT_NOTE);
    const oldFontNote = join(publishDir, FONT_NOTE);
    writeFileAtomic(indexPath, newIndex);
    if (existsSync(newFontNote)) writeFileAtomic(oldFontNote, readFileSync(newFontNote, 'utf8'));
    else rmSync(oldFontNote, { force: true });
    for (const rel of classification!.galleryOnly) {
      if (rel === FONT_NOTE || keep.has(rel)) continue;
      const abs = join(publishDir, rel);
      if (existsSync(abs)) unlinkSync(abs);
    }
    console.log(JSON.stringify({ ok: true, round: activeRound, index: indexPath }, null, 2));
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}
