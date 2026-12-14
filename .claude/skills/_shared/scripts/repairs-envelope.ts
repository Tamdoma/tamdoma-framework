// One boundary parser for the repairs envelope: batch-lane.ts repair and the
// phase-advance repairs_with close both read it here. It validates only the
// required C3 fields; every other top-level key is domain-owned evidence that
// passes through in raw unchanged. Rejections throw
// REPAIRS_ENVELOPE_INVALID:<field> naming repairs[<i>].<field> per entry.
import { readFileSync } from 'node:fs';
import * as yaml from 'js-yaml';

type Unit = Record<string, unknown>;

export interface RepairEntry {
  unit_id: string;
  path: string;
  kind: string;
  items: unknown[];
  group: string | null; // normalized from absent
}

export interface RepairsEnvelope {
  // Absent, empty or null reads as null: a direct parent handoff supplies
  // the batch mode, so the envelope needs no blueprint then.
  blueprint: string | null;
  output_dir: string;
  units_per_batch: number;
  gate_handoff_id: string;
  repairs: RepairEntry[];
  operator_dispositions: { unit_id: string; judgment: string }[];
}

// jq semantics: only null and false are falsy ('' , 0, {} are truthy).
const jqTruthy = (v: unknown): boolean => v !== null && v !== undefined && v !== false;

// jq -r rendering: strings raw, everything else JSON (null/undefined -> 'null').
const jqRender = (v: unknown): string =>
  v === null || v === undefined ? 'null' : typeof v === 'string' ? v : JSON.stringify(v);

const isRecord = (v: unknown): v is Unit => typeof v === 'object' && v !== null && !Array.isArray(v);

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v !== '';

function invalid(field: string): never {
  throw new Error('REPAIRS_ENVELOPE_INVALID:' + field);
}

// units_per_batch, else config.units_per_agent_per_round, else 8.
export const resolveUnitsPerBatch = (envelope: Unit): number => {
  const config: Unit = isRecord(envelope.config) ? envelope.config : {};
  const raw = jqTruthy(envelope.units_per_batch)
    ? envelope.units_per_batch
    : jqTruthy(config.units_per_agent_per_round)
      ? config.units_per_agent_per_round
      : 8;
  const cap = JSON.parse(jqRender(raw)) as unknown;
  if (typeof cap !== 'number' || !Number.isFinite(cap) || cap < 1) {
    throw new Error('invalid units_per_batch: ' + jqRender(raw));
  }
  return cap as number;
};

export const parseRepairsEnvelope = (
  path: string,
): { envelope: RepairsEnvelope; raw: Record<string, unknown> } => {
  let doc: unknown;
  try {
    doc = path.endsWith('.json') ? JSON.parse(readFileSync(path, 'utf8')) : yaml.load(readFileSync(path, 'utf8'));
  } catch {
    invalid(path);
  }
  if (!isRecord(doc)) invalid(path);
  const raw: Unit = doc;

  const blueprint: string | null =
    raw.blueprint === undefined || raw.blueprint === null || raw.blueprint === ''
      ? null
      : nonEmpty(raw.blueprint)
        ? raw.blueprint
        : invalid('blueprint');
  const gate_handoff_id = nonEmpty(raw.gate_handoff_id) ? raw.gate_handoff_id : invalid('gate_handoff_id');

  // output_dir absent, '' or null normalizes to ''; present-but-wrong-typed is rejected.
  const output_dir =
    raw.output_dir === undefined || raw.output_dir === null || raw.output_dir === ''
      ? ''
      : nonEmpty(raw.output_dir)
        ? raw.output_dir
        : invalid('output_dir');
  if (raw.units_per_batch !== undefined && raw.units_per_batch !== null && typeof raw.units_per_batch !== 'number') {
    invalid('units_per_batch');
  }

  if (!Array.isArray(raw.repairs)) invalid('repairs');
  const repairs: RepairEntry[] = (raw.repairs as unknown[]).map((e: unknown, i: number): RepairEntry => {
    if (!isRecord(e)) invalid('repairs[' + i + ']');
    if (!nonEmpty(e.unit_id)) invalid('repairs[' + i + '].unit_id');
    if (!nonEmpty(e.path)) invalid('repairs[' + i + '].path');
    if (!nonEmpty(e.kind)) invalid('repairs[' + i + '].kind');
    if (!Array.isArray(e.items)) invalid('repairs[' + i + '].items');
    const group =
      e.group === undefined || e.group === null
        ? null
        : typeof e.group === 'string'
          ? e.group
          : invalid('repairs[' + i + '].group');
    return { ...e, unit_id: e.unit_id, path: e.path, kind: e.kind, items: e.items, group };
  });

  const dispositionValues: unknown = raw.operator_dispositions;
  if (dispositionValues !== undefined && !Array.isArray(dispositionValues)) invalid('operator_dispositions');
  const operator_dispositions: { unit_id: string; judgment: string }[] =
    ((dispositionValues ?? []) as unknown[]).map((entry: unknown, i: number): { unit_id: string; judgment: string } => {
      if (!isRecord(entry)) invalid('operator_dispositions[' + i + ']');
      if (!nonEmpty(entry.unit_id)) invalid('operator_dispositions[' + i + '].unit_id');
      if (!nonEmpty(entry.judgment)) invalid('operator_dispositions[' + i + '].judgment');
      return { unit_id: entry.unit_id, judgment: entry.judgment };
    });

  return {
    envelope: { blueprint, output_dir, units_per_batch: resolveUnitsPerBatch(raw), gate_handoff_id, repairs, operator_dispositions },
    raw,
  };
};
