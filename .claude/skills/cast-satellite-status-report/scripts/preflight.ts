#!/usr/bin/env bun

import { accessSync, constants, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { foundationSchemaPaths, skillDataPath } from './lib/paths';
import { haltCodes, StatusHalt } from './lib/halt-codes';
import { readHandoff, resolvePaths, type StatusHandoff } from './lib/state-types';

// Module instance serves errorsText only; each schema version compiles on its
// own instance (see validateJson).
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

const schemaValidators = new Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>();
const readSchemaValidators = new Map<string, { writerMtimeMs: number; writerSize: number; readMtimeMs: number; readSize: number; validate: ValidateFunction }>();

export function preflight(handoff: StatusHandoff): void {
  const paths = resolvePaths(handoff);
  validateNetworkConfig(paths.networkConfigPath);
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

// The status report only reads six config leaves, so it validates against the
// read schema: frozen-era documents keep their extra keys and their own
// _schema_version, while a dropped read field still halts.
function validateNetworkConfig(documentPath: string): void {
  const document = readJsonDocument(documentPath, haltCodes.invalidNetworkConfig);
  const writerPath = foundationSchemaPaths().networkConfig;
  const readPath = skillDataPath('status-read.schema.json');
  const writerStat = statSync(writerPath);
  const readStat = statSync(readPath);
  let entry = readSchemaValidators.get(readPath);
  if (!entry
    || entry.writerMtimeMs !== writerStat.mtimeMs || entry.writerSize !== writerStat.size
    || entry.readMtimeMs !== readStat.mtimeMs || entry.readSize !== readStat.size) {
    // The read schema refs the writer schema's absolute $id, so both files
    // compile on the same fresh instance.
    const compiler = new Ajv2020({ strict: false, allErrors: true });
    addFormats(compiler);
    compiler.addSchema(JSON.parse(readFileSync(writerPath, 'utf8')) as object);
    entry = {
      writerMtimeMs: writerStat.mtimeMs,
      writerSize: writerStat.size,
      readMtimeMs: readStat.mtimeMs,
      readSize: readStat.size,
      validate: compiler.compile(JSON.parse(readFileSync(readPath, 'utf8')) as object)
    };
    readSchemaValidators.set(readPath, entry);
  }
  if (!entry.validate(document)) throw new StatusHalt(haltCodes.invalidNetworkConfig, `${documentPath}:${ajv.errorsText(entry.validate.errors)}`);
}

function validateJson(documentPath: string, schemaPath: string, haltCode: string): void {
  const document = readJsonDocument(documentPath, haltCode);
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

function readJsonDocument(documentPath: string, haltCode: string): object {
  if (!existsSync(documentPath)) throw new StatusHalt(haltCodes.missingInput, documentPath);
  try {
    return JSON.parse(readFileSync(documentPath, 'utf8')) as object;
  } catch (error) {
    if (error instanceof SyntaxError) throw new StatusHalt(haltCode, `${documentPath}:${error.message}`);
    throw error;
  }
}

if (import.meta.main) {
  preflight(readHandoff(Bun.argv[2] || ''));
  console.log(JSON.stringify({ status: 'ok' }));
}
