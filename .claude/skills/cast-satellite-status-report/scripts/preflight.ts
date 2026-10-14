#!/usr/bin/env bun

import { accessSync, constants, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { foundationSchemaPaths } from './lib/paths';
import { haltCodes, StatusHalt } from './lib/halt-codes';
import { readHandoff, resolvePaths, type StatusHandoff } from './lib/state-types';

// Module instance serves errorsText only; each schema version compiles on its
// own instance (see validateJson).
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

const schemaValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>();

export function preflight(handoff: StatusHandoff): void {
  const paths = resolvePaths(handoff);
  validateJson(paths.networkConfigPath, foundationSchemaPaths().networkConfig, haltCodes.invalidNetworkConfig);
  validateJson(paths.ledgerPath, foundationSchemaPaths().ledger, haltCodes.invalidLedger);
  assertOutputDirWritable(paths.outputPath);
}

function assertOutputDirWritable(outputPath: string): void {
  const outputDir = dirname(outputPath);
  try {
    mkdirSync(outputDir, { recursive: true });
    accessSync(outputDir, constants.W_OK);
  } catch (error) {
    if (error instanceof Error) throw new StatusHalt(haltCodes.outputDirNotWritable, outputDir);
    throw error;
  }
}

function validateJson(documentPath: string, schemaPath: string, haltCode: string): void {
  if (!existsSync(documentPath)) throw new StatusHalt(haltCodes.missingInput, documentPath);
  let document: object;
  try {
    document = JSON.parse(readFileSync(documentPath, 'utf8')) as object;
  } catch (error) {
    if (error instanceof SyntaxError) throw new StatusHalt(haltCode, `${documentPath}:${error.message}`);
    throw error;
  }
  const schemaStat = statSync(schemaPath);
  let entry = schemaValidators.get(schemaPath);
  if (!entry || entry.mtimeMs !== schemaStat.mtimeMs || entry.size !== schemaStat.size) {
    const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as object;
    // Fresh instance per schema version: the schemas carry $id, so recompiling
    // a mutated file on a shared instance throws "schema id already exists".
    const compiler = new Ajv2020({ strict: false, allErrors: true });
    addFormats(compiler);
    entry = { mtimeMs: schemaStat.mtimeMs, size: schemaStat.size, validate: compiler.compile(schema) };
    schemaValidators.set(schemaPath, entry);
  }
  if (!entry.validate(document)) throw new StatusHalt(haltCode, `${documentPath}:${ajv.errorsText(entry.validate.errors)}`);
}

if (import.meta.main) {
  preflight(readHandoff(Bun.argv[2] || ''));
  console.log(JSON.stringify({ status: 'ok' }));
}
