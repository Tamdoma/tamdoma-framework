#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import { defaultOutputPath } from './preflight';
import { renderDocument } from './render-changelog';
import { readHandoff, type HandoffEnvelope } from './lib/types';
import { runDryRun } from './run-dry-run';

export interface WriteResult {
  written: boolean;
  output_path: string;
  reason: string;
  renderer_content_hash: string;
}

export function atomicWrite(handoff: HandoffEnvelope): WriteResult {
  const renderedDocument = renderDocument(runDryRun(handoff));
  const nextHash = contentHash(renderedDocument);
  const document = withContentHash(renderedDocument, nextHash);
  const outputPath = defaultOutputPath(handoff);
  if (existsSync(outputPath) && extractHash(readFileSync(outputPath, 'utf8')) === nextHash) {
    return { written: false, output_path: outputPath, reason: 'no-op (content unchanged)', renderer_content_hash: nextHash };
  }
  mkdirSync(dirname(outputPath), { recursive: true });
  const tempPath = `${outputPath}.tmp.${randomUUID()}`;
  writeFileSync(tempPath, document);
  try {
    renameSync(tempPath, outputPath);
  } catch (error) {
    rmSync(tempPath, { force: true });
    throw error;
  }
  return { written: true, output_path: outputPath, reason: 'content changed', renderer_content_hash: nextHash };
}

function withContentHash(document: string, hash: string): string {
  return `${document}_renderer_content_hash: ${hash}\n`;
}

function contentHash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function extractHash(markdown: string): string | null {
  return markdown.match(/_renderer_content_hash: ([a-f0-9]{64})/)?.[1] || null;
}

if (import.meta.main) {
  console.log(JSON.stringify(atomicWrite(readHandoff(Bun.argv[2] || '')), null, 2));
}
