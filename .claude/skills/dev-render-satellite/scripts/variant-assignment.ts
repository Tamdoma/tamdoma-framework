#!/usr/bin/env bun
/**
 * Variant assignment for the satellite renderer (design.md "Variant assignment",
 * verbatim). Five fixed layout slots (header_nav, hero, hierarchy, columns,
 * footer) pick a seeded module id per site. An operator or satellite-review
 * written 07-build/variant-assignment.json is honoured verbatim when
 * structurally valid; anything else halts VARIANT_ASSIGNMENT_INVALID so drift
 * is loud rather than silently rendered.
 *
 * Slot lists validate against the frozen module table of the assignment's own
 * renderer_version (renderers/<version>/modules.json), never the running
 * renderer's table, so an old site's assignment is judged by its own version.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256 as sha256Hex } from '../../../hooks/infrastructure/hash-canonical';

export const VARIANT_SLOTS = ['header_nav', 'hero', 'hierarchy', 'columns', 'footer'] as const;
export type VariantSlot = typeof VARIANT_SLOTS[number];
export type VariantModuleTable = Record<VariantSlot, readonly string[]>;

export interface VariantAssignment {
  _schema_version: '1.0.0';
  site_id: string;
  renderer_version: string;
  source: 'seed' | 'fixture' | 'review';
  slots: Record<VariantSlot, string>;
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
const SELF_DIR = path.dirname(fileURLToPath(import.meta.url));

function halt(code: string, message: string): never {
  throw new VariantAssignmentHalt(code, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Locate renderers/<version>/modules.json for both layouts this file runs in:
 * the source tree (this file sits in scripts/, the skill root is one level up)
 * and the frozen bundle (this file's code sits at renderers/<version>/render.js
 * with modules.json beside it). Caller failures surface as RENDERER_VERSION_UNAVAILABLE.
 */
export function modulesPathFor(version: string): string {
  const sourceLayout = path.join(SELF_DIR, '..', 'renderers', version, 'modules.json');
  if (existsSync(sourceLayout)) return sourceLayout;
  const bundleLayout = path.join(SELF_DIR, '..', version, 'modules.json');
  if (existsSync(bundleLayout)) return bundleLayout;
  halt('RENDERER_VERSION_UNAVAILABLE', 'modules.json missing for renderer ' + version);
}

/**
 * modules.json of the renderer actually running: beside the bundle entry in a
 * frozen dir (SELF_DIR is renderers/<v>/), at the skill root in source
 * (SELF_DIR is scripts/). The frozen copy under renderers/<v>/ wins in source
 * when both exist because Bun's bundle of this file freezes the layout, not
 * the lookup order: SELF_DIR/modules.json only exists inside a frozen dir.
 */
export function ownModulesPath(): string {
  const adjacent = path.join(SELF_DIR, 'modules.json');
  if (existsSync(adjacent)) return adjacent;
  const sourceRoot = path.join(SELF_DIR, '..', 'modules.json');
  if (existsSync(sourceRoot)) {
    const frozen = path.join(SELF_DIR, '..', 'renderers', loadVariantModuleFile(sourceRoot).rendererVersion, 'modules.json');
    return existsSync(frozen) ? frozen : sourceRoot;
  }
  halt('RENDERER_VERSION_UNAVAILABLE', 'no modules.json found beside ' + SELF_DIR);
}

export interface VariantModuleFile {
  rendererVersion: string;
  moduleTable: VariantModuleTable;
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

/** Load the frozen module table published for renderer <version>. */
export function loadVariantModuleTable(version: string): VariantModuleTable {
  const { rendererVersion, moduleTable } = loadVariantModuleFile(modulesPathFor(version));
  if (rendererVersion !== version) {
    halt('RENDERER_MODULES_MALFORMED', 'modules.json renderer_version ' + rendererVersion + ' is not ' + version);
  }
  return moduleTable;
}

export const VARIANT_MODULES: VariantModuleTable = loadVariantModuleFile(ownModulesPath()).moduleTable;

export function variantAssignmentPath(siteRoot: string): string {
  return path.join(siteRoot, '07-build', 'variant-assignment.json');
}

/** Deterministic per-slot pick: sha256(site_id|seed|slot|version) mod module count. */
export function seededAssignment(siteId: string, seed: string, rendererVersion: string): VariantAssignment {
  const moduleTable = loadVariantModuleTable(rendererVersion);
  const slots = {} as Record<VariantSlot, string>;
  for (const slot of VARIANT_SLOTS) {
    const modules = moduleTable[slot];
    const digest = sha256Hex(siteId + '|' + seed + '|' + slot + '|' + rendererVersion);
    slots[slot] = modules[Number.parseInt(digest.slice(0, 8), 16) % modules.length] as string;
  }
  return {
    _schema_version: SCHEMA_VERSION,
    site_id: siteId,
    renderer_version: rendererVersion,
    source: 'seed',
    slots
  };
}

/**
 * Strict parse of the site's 07-build/variant-assignment.json. site_id must match
 * the site root's directory name; every slot must be in the frozen module table
 * of the file's own renderer_version, never the running renderer's table.
 */
export async function parseVariantAssignment(siteRoot: string): Promise<VariantAssignment> {
  const filePath = variantAssignmentPath(siteRoot);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    halt('VARIANT_ASSIGNMENT_INVALID', filePath + ': ' + (error as Error).message);
  }
  if (!isRecord(raw)) halt('VARIANT_ASSIGNMENT_INVALID', filePath + ': assignment file is not a JSON object');
  const file = raw as Record<string, unknown>;
  if (file._schema_version !== SCHEMA_VERSION) halt('VARIANT_ASSIGNMENT_INVALID', '_schema_version must be ' + SCHEMA_VERSION);
  const siteName = path.basename(siteRoot);
  if (file.site_id !== siteName) halt('VARIANT_ASSIGNMENT_INVALID', 'site_id ' + String(file.site_id) + ' does not match site root ' + siteName);
  if (typeof file.renderer_version !== 'string' || file.renderer_version.length === 0) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'renderer_version missing');
  }
  const rendererVersion = file.renderer_version;
  if (file.source !== 'seed' && file.source !== 'fixture' && file.source !== 'review') {
    halt('VARIANT_ASSIGNMENT_INVALID', 'source must be seed|fixture|review, got ' + String(file.source));
  }
  const slots = file.slots;
  if (!isRecord(slots)) halt('VARIANT_ASSIGNMENT_INVALID', 'slots missing');
  const keys = Object.keys(slots);
  if (keys.length !== VARIANT_SLOTS.length || !VARIANT_SLOTS.every((slot) => keys.includes(slot))) {
    halt('VARIANT_ASSIGNMENT_INVALID', 'slots must name exactly: ' + VARIANT_SLOTS.join(', '));
  }
  const table = loadVariantModuleTable(rendererVersion);
  for (const slot of VARIANT_SLOTS) {
    const picked = slots[slot];
    if (typeof picked !== 'string' || !(table[slot] as readonly string[]).includes(picked)) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'slot ' + slot + ' module ' + String(picked) + ' is not in renderer ' + rendererVersion + ' modules.json');
    }
  }
  return file as unknown as VariantAssignment;
}

/**
 * Resolve the effective assignment for a site render: use the written file when
 * one exists (it must target the running renderer version), otherwise derive
 * the seeded assignment and persist it for operator inspection.
 */
export async function resolveVariantAssignment(input: {
  siteId: string;
  siteRoot: string;
  seed: string;
}): Promise<{ assignment: Record<VariantSlot, string>; wroteAssignment: boolean }> {
  const { rendererVersion } = loadVariantModuleFile(ownModulesPath());
  const filePath = variantAssignmentPath(input.siteRoot);
  if (existsSync(filePath)) {
    const file = await parseVariantAssignment(input.siteRoot);
    if (file.site_id !== input.siteId) {
      halt('VARIANT_ASSIGNMENT_INVALID', 'site_id ' + file.site_id + ' does not match ' + input.siteId);
    }
    if (file.renderer_version !== rendererVersion) {
      halt(
        'VARIANT_ASSIGNMENT_INVALID',
        'variant-assignment.json renderer_version ' + file.renderer_version + ' does not match renderer ' + rendererVersion + ' for site ' + input.siteId + ' (pin the old renderer or request renderer_upgrade)'
      );
    }
    return { assignment: file.slots, wroteAssignment: false };
  }
  const seeded = seededAssignment(input.siteId, input.seed, rendererVersion);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(seeded, null, 2) + '\n');
  return { assignment: seeded.slots, wroteAssignment: true };
}
