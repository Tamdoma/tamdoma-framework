#!/usr/bin/env bun

// Pure decision: which packets of one plan may execute concurrently. No filesystem, no process, no
// clock — the answer is a function of the parsed packets alone, so "can these two run at once?" is
// settled by a parse rather than by the supervising session's judgement.
//
// Serial is the default and the complete fallback. Two packets are eligible only when their
// mechanically extracted edit-path sets are provably disjoint; every other shape — an overlap, an
// unenumerated checklist, a declared ordering dependency, or the concurrency cap — serializes and
// says which of those it was. A packet whose enumeration is missing is serialized, never refused:
// refusing would take a plan the serial lane can still execute and make it unexecutable.

import type { ExecutionPacketId, ExecutionPackets } from './execution-packet-codec';
import { executionPacketEditPaths } from './execution-packet-codec';

export const PACKET_PARALLEL_PLAN_PROTOCOL = 'packet-parallel-plan/v1';

// Two children per lane. Fixed rather than configured: the value that makes the merge-back window
// small enough to reason about is the same value the seed measured against, and a knob here would be
// a second way to be wrong about disjointness.
export const PACKET_PARALLEL_CONCURRENCY_CAP = 2;

export const PACKET_SERIAL_REASONS = [
  'overlapping-paths',
  'declared-dependency',
  'unenumerated',
  'concurrency-cap'
] as const;

export type PacketSerialReason = (typeof PACKET_SERIAL_REASONS)[number];

export interface PacketPathSet {
  id: ExecutionPacketId;
  paths: readonly string[];
}

export interface PacketSerialEntry {
  id: ExecutionPacketId;
  reason: PacketSerialReason;
  // The reason in the terms the operator reads it in: the contested paths, the declared dependency,
  // or the cap. Always populated, because a serialization nobody can explain reads as a bug.
  detail: string;
}

export interface PacketParallelPlan {
  protocol: typeof PACKET_PARALLEL_PLAN_PROTOCOL;
  concurrencyCap: number;
  pathSets: readonly PacketPathSet[];
  // Every group the lane may dispatch, in packet id order. A group of one is a serial packet and
  // carries its reason in `serial`.
  groups: readonly (readonly ExecutionPacketId[])[];
  serial: readonly PacketSerialEntry[];
}

interface PacketEntry {
  id: ExecutionPacketId;
  paths: readonly string[];
  after: readonly ExecutionPacketId[];
}

// A named directory permits its descendants (`skills/implement-issue/SKILL.md` step 3), so two
// packets contest whenever either path covers the other. Equality is the degenerate case.
function covers(owner: string, candidate: string): boolean {
  return owner === candidate || candidate.startsWith(`${owner}/`);
}

export function sharedPaths(left: readonly string[], right: readonly string[]): readonly string[] {
  return [
    ...new Set(
      left.flatMap((entry) =>
        right
          .filter((other) => covers(entry, other) || covers(other, entry))
          .map((other) => [entry, other])
          .flat()
      )
    )
  ].sort();
}

function soloReason(entry: PacketEntry): PacketSerialEntry | undefined {
  if (entry.after.length > 0)
    return {
      id: entry.id,
      reason: 'declared-dependency',
      detail: `consumes the output of ${entry.after.join(', ')}`
    };
  return entry.paths.length === 0
    ? { id: entry.id, reason: 'unenumerated', detail: 'checklist enumerates no edit-authorized path' }
    : undefined;
}

function groupEntries(entries: readonly PacketEntry[]): readonly (readonly PacketEntry[])[] {
  const groups: PacketEntry[][] = [];
  let open: PacketEntry[] = [];
  for (const entry of entries) {
    const eligible =
      soloReason(entry) === undefined &&
      open.length > 0 &&
      open.length < PACKET_PARALLEL_CONCURRENCY_CAP &&
      open.every((member) => sharedPaths(member.paths, entry.paths).length === 0);
    if (eligible) {
      open.push(entry);
      continue;
    }
    if (open.length > 0) groups.push(open);
    open = soloReason(entry) === undefined ? [entry] : [];
    if (open.length === 0) groups.push([entry]);
  }
  if (open.length > 0) groups.push(open);
  return groups;
}

// Why a packet ended up alone, decided after grouping because the answer depends on its neighbours:
// a contested path with either adjacent packet is the overlap, and everything else is the cap.
function loneReason(entry: PacketEntry, neighbours: readonly PacketEntry[]): PacketSerialEntry {
  const contested = neighbours
    .map((neighbour) => ({ neighbour, paths: sharedPaths(neighbour.paths, entry.paths) }))
    .find((candidate) => candidate.paths.length > 0);
  return contested === undefined
    ? {
        id: entry.id,
        reason: 'concurrency-cap',
        detail: `no disjoint partner within a cap of ${PACKET_PARALLEL_CONCURRENCY_CAP}`
      }
    : {
        id: entry.id,
        reason: 'overlapping-paths',
        detail: `shares ${contested.paths.join(', ')} with ${contested.neighbour.id}`
      };
}

export function planPacketParallelism(packets: ExecutionPackets): PacketParallelPlan {
  const entries: readonly PacketEntry[] = packets.packets.map((packet) => ({
    id: packet.id,
    paths: executionPacketEditPaths(packet),
    after: packet.after
  }));
  const groups = groupEntries(entries);
  const serial = groups.flatMap((group, position): PacketSerialEntry[] => {
    if (group.length !== 1) return [];
    const entry = group[0];
    return [
      soloReason(entry) ??
        loneReason(
          entry,
          [groups[position - 1], groups[position + 1]].flatMap((sibling) => sibling ?? [])
        )
    ];
  });
  return {
    protocol: PACKET_PARALLEL_PLAN_PROTOCOL,
    concurrencyCap: PACKET_PARALLEL_CONCURRENCY_CAP,
    pathSets: entries.map((entry) => ({ id: entry.id, paths: entry.paths })),
    groups: groups.map((group) => group.map((entry) => entry.id)),
    serial
  };
}
