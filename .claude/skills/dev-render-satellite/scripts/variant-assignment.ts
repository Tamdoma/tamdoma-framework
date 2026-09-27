#!/usr/bin/env bun
/**
 * Variant assignment for the satellite renderer.
 *
 * Five fixed layout slots (header_nav, hero, hierarchy, columns, footer) pick a seeded module id
 * per site. An operator-supplied 07-build/variant-assignment.json (fixture-only contract) is
 * honoured verbatim when present and structurally valid; anything else halts with
 * VARIANT_ASSIGNMENT_INVALID so drift is loud rather than silently rendered.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { sha256 as sha256Hex } from '../../../hooks/infrastructure/hash-canonical';

export type VariantSlot = 'header_nav' | 'hero' | 'hierarchy' | 'columns' | 'footer';

export const VARIANT_SLOTS: readonly VariantSlot[] = ['header_nav', 'hero', 'hierarchy', 'columns', 'footer'];

export type VariantAssignment = Record<VariantSlot, string>;

export interface VariantAssignmentFile {
  _schema_version: string;
  site_id: string;
  seed: string;
  renderer_version: string;
  variant_modules: Record<string, string[]>;
  assignment: Record<string, string>;
  source: 'fixture' | 'seeded';
}

export class VariantAssignmentHalt extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'VariantAssignmentHalt';
  }
}

const SCHEMA_VERSION = '1.0.0';

function halt(code: string, message: string): never {
  throw new VariantAssignmentHalt(code, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface VariantModuleFile {
  rendererVersion: string;
  moduleTable: Record<VariantSlot, string[]>;
}

/** Strict parse of a published modules.json: { renderer_version, variant_modules }. */
export function loadVariantModuleFile(modulesPath: string): VariantModuleFile {
  if (!existsSync(modulesPath)) {
    halt('RENDERER_VERSION_UNAVAILABLE', 'modules.json missing for renderer at ' + modulesPath);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(modulesPath, 'utf8'));
  } catch (error) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json parse failed: ' + (error as Error).message);
  }
  const file = parsed as Record<string, unknown>;
  const rendererVersion = file.renderer_version;
  if (typeof rendererVersion !== 'string' || rendererVersion.length === 0) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json missing renderer_version');
  }
  const table = file.variant_modules;
  if (!isRecord(table)) halt('RENDERER_MODULES_MALFORMED', 'modules.json missing variant_modules object');
  const resolved = {} as Record<VariantSlot, string[]>;
  for (const slot of VARIANT_SLOTS) {
    const ids = table[slot];
    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => typeof id !== 'string')) {
      halt('RENDERER_MODULES_MALFORMED', 'modules.json slot ' + slot + ' needs a non-empty string array');
    }
    resolved[slot] = ids as string[];
  }
  return { rendererVersion, moduleTable: resolved };
}

/** Load the module table published alongside renderer <version>. */
export function loadVariantModuleTable(rendererVersion: string, skillDir: string): Record<VariantSlot, string[]> {
  const modulesPath = path.join(skillDir, 'renderers', rendererVersion, 'modules.json');
  if (!existsSync(modulesPath)) {
    halt('RENDERER_VERSION_UNAVAILABLE', 'modules.json missing for renderer ' + rendererVersion + ' at ' + modulesPath);
  }
  return loadVariantModuleFile(modulesPath).moduleTable;
}

/** Deterministic per-slot pick: sha256(site_id|seed|slot|version) mod module count. */
export function seededAssignment(
  siteId: string,
  seed: string,
  rendererVersion: string,
  moduleTable: Record<VariantSlot, string[]>
): VariantAssignment {
  const assignment = {} as VariantAssignment;
  for (const slot of VARIANT_SLOTS) {
    const modules = moduleTable[slot];
    const digest = sha256Hex(siteId + '|' + seed + '|' + slot + '|' + rendererVersion);
    assignment[slot] = modules[Number.parseInt(digest.slice(0, 8), 16) % modules.length] as string;
  }
  return assignment;
}

/** Strict parse of a written variant-assignment.json; halts VARIANT_ASSIGNMENT_INVALID on any drift. */
export function parseVariantAssignment(
  raw: unknown,
  expected: { siteId: string; rendererVersion: string; moduleTable: Record<VariantSlot, string[]> }
): VariantAssignmentFile {
  if (!isRecord(raw)) halt('VARIANT_ASSIGNMENT_INVALID', 'assignment file is not a JSON object');
  const file = raw as Record<string, unknown>;
  if (file._schema_version !== SCHEMA_VERSION) halt('VARIANT_ASSIGNMENT_INVALID', '_schema_version must be ' + SCHEMA_VERSION);
  if (file.site_id !== expected.siteId) halt('VARIANT_ASSIGNMENT_INVALID', 'site_id ' + String(file.site_id) + ' does not match ' + expected.siteId);
  if (typeof file.seed !== 'string' || file.seed.length === 0) halt('VARIANT_ASSIGNMENT_INVALID', 'seed missing');
  if (file.renderer_version !== expected.rendererVersion) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'renderer_version ' + String(file.renderer_version) + ' does not match ' + expected.rendererVersion);
  }
  const modules = file.variant_modules;
  if (!isRecord(modules)) halt('VARIANT_ASSIGNMENT_INVALID', 'variant_modules missing');
  const assignment = file.assignment;
  if (!isRecord(assignment)) halt('VARIANT_ASSIGNMENT_INVALID', 'assignment missing');
  const keys = Object.keys(assignment);
  if (keys.length !== VARIANT_SLOTS.length || !VARIANT_SLOTS.every((slot) => keys.includes(slot))) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'assignment must name exactly: ' + VARIANT_SLOTS.join(', '));
  }
  for (const slot of VARIANT_SLOTS) {
    const picked = assignment[slot];
    const allowed = modules[slot];
    if (typeof picked !== 'string' || !Array.isArray(allowed) || !allowed.includes(picked)) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'slot ' + slot + ' module ' + String(picked) + ' is not in its modules.json list');
    }
  }
  if (file.source !== 'fixture' && file.source !== 'seeded') {
    halt('VARIANT_ASSIGNMENT_INVALID', 'source must be fixture|seeded, got ' + String(file.source));
  }
  return file as unknown as VariantAssignmentFile;
}

/**
 * Resolve the effective assignment for a site: use a fixture-authored file when one exists,
 * otherwise derive the seeded assignment and persist it for operator inspection.
 */
export function resolveVariantAssignment(input: {
  siteId: string;
  seed: string;
  modulesPath: string;
  buildDir: string;
}): { assignment: VariantAssignment; source: 'fixture' | 'seeded'; rendererVersion: string; wroteAssignment: boolean } {
  const { rendererVersion, moduleTable } = loadVariantModuleFile(input.modulesPath);
  const assignmentPath = path.join(input.buildDir, 'variant-assignment.json');
  if (existsSync(assignmentPath)) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(assignmentPath, 'utf8'));
    } catch (error) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'existing variant-assignment.json is unparseable: ' + (error as Error).message);
    }
    const file = parseVariantAssignment(raw, { siteId: input.siteId, rendererVersion, moduleTable });
    return { assignment: file.assignment as VariantAssignment, source: file.source, rendererVersion, wroteAssignment: false };
  }
  const assignment = seededAssignment(input.siteId, input.seed, rendererVersion, moduleTable);
  const file: VariantAssignmentFile = {
    _schema_version: SCHEMA_VERSION,
    site_id: input.siteId,
    seed: input.seed,
    renderer_version: rendererVersion,
    variant_modules: moduleTable,
    assignment,
    source: 'seeded'
  };
  mkdirSync(input.buildDir, { recursive: true });
  writeFileSync(assignmentPath, JSON.stringify(file, null, 2) + '\n');
  return { assignment, source: 'seeded', rendererVersion, wroteAssignment: true };
}
