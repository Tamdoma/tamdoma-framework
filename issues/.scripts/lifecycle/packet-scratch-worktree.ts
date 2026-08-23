#!/usr/bin/env bun

// Route B of `disjoint-path-parallel-dispatch`: one scratch worktree per concurrent packet child, so
// two write children in the same lane hold two different cwd roots and the subagent extension's
// root-scoped write lease admits both. Repo-local by construction — nothing outside this repository
// changes to make concurrency legal.
//
// Packet-scoped and separate from the issue-scoped worktree machinery (`create-worktree.ts`,
// `merge-branch.ts`): those guard one lifecycle target per branch and gate on a merge release, and a
// packet child is neither. Merge-back is a patch application rather than a `git merge` because the
// lane worktree legitimately carries uncommitted accepted packet work — the same model
// `packet-worktree.ts` snapshots — and a merge would refuse to run against it.
//
// A conflict is never resolved here. With path sets the parallel policy proved disjoint, a conflict
// is proof the enumeration was wrong, so the verb reports the defect and leaves the lane untouched.

import * as path from 'path';
import { runPacketGit, snapshotPacketWorktree, tryPacketGit } from './packet-worktree';
import { provisionWorktreeDependencies } from './worktree-provision';

export const PACKET_SCRATCH_RESULT_PROTOCOL = 'packet-scratch-result/v1';

const PACKET_ID_PATTERN = /^P\d+$/;

export interface PacketScratchLocation {
  branch: string;
  // Absolute path of the scratch worktree, a sibling of the lane worktree so nothing the child
  // writes lands inside the lane's own diff.
  path: string;
}

export type PacketScratchResult =
  | { protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL; outcome: 'created'; branch: string; path: string; head: string }
  | {
      protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL;
      outcome: 'merged';
      branch: string;
      changedFiles: readonly string[];
    }
  | { protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL; outcome: 'unchanged'; branch: string }
  | { protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL; outcome: 'conflict'; branch: string; defect: string }
  | {
      protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL;
      outcome: 'lane-moved';
      branch: string;
      expected: string;
      actual: string;
    }
  | { protocol: typeof PACKET_SCRATCH_RESULT_PROTOCOL; outcome: 'removed'; branch: string };

export function assertPacketId(packetId: string): string {
  if (!PACKET_ID_PATTERN.test(packetId)) throw new Error(`Expected a packet id of the form P<n>, got ${packetId}`);
  return packetId;
}

// One name for both the branch and the directory, derived from the lane slug and the packet id, so
// an abandoned scratch is identifiable without a registry.
export function packetScratchLocation(request: {
  laneRoot: string;
  slug: string;
  packetId: string;
}): PacketScratchLocation {
  const name = `${request.slug}-packet-${assertPacketId(request.packetId).toLowerCase()}`;
  return { branch: `packet-scratch/${name}`, path: path.join(path.dirname(request.laneRoot), name) };
}

export function createPacketScratchWorktree(request: {
  laneRoot: string;
  location: PacketScratchLocation;
}): PacketScratchResult {
  const head = runPacketGit(request.laneRoot, ['rev-parse', 'HEAD']).toString('utf8').trim();
  runPacketGit(request.laneRoot, ['worktree', 'add', '-q', '-b', request.location.branch, request.location.path, head]);
  // The packet child runs its verification commands from this root, so the scratch needs the same
  // locked dependencies the issue worktree got at creation.
  provisionWorktreeDependencies(request.location.path);
  return {
    protocol: PACKET_SCRATCH_RESULT_PROTOCOL,
    outcome: 'created',
    branch: request.location.branch,
    path: request.location.path,
    head
  };
}

function scratchDelta(scratchRoot: string): { baseTree: string; attemptTree: string } {
  return {
    baseTree: runPacketGit(scratchRoot, ['rev-parse', 'HEAD^{tree}']).toString('utf8').trim(),
    attemptTree: snapshotPacketWorktree(scratchRoot).worktreeTree
  };
}

function changedFilesBetween(scratchRoot: string, baseTree: string, attemptTree: string): readonly string[] {
  return runPacketGit(scratchRoot, ['diff', '--no-renames', '--name-only', '-z', baseTree, attemptTree])
    .toString('utf8')
    .split('\0')
    .filter((entry) => entry.length > 0);
}

export function mergeBackPacketScratchWorktree(request: {
  laneRoot: string;
  location: PacketScratchLocation;
}): PacketScratchResult {
  const { laneRoot, location } = request;
  const branch = location.branch;
  const laneHead = runPacketGit(laneRoot, ['rev-parse', 'HEAD']).toString('utf8').trim();
  const scratchHead = runPacketGit(location.path, ['rev-parse', 'HEAD']).toString('utf8').trim();
  // The scratch was cut from the lane head and no packet child commits, so any divergence means
  // something outside this contract moved a branch. Merging over that would be a guess.
  if (laneHead !== scratchHead)
    return {
      protocol: PACKET_SCRATCH_RESULT_PROTOCOL,
      outcome: 'lane-moved',
      branch,
      expected: scratchHead,
      actual: laneHead
    };
  const { baseTree, attemptTree } = scratchDelta(location.path);
  if (baseTree === attemptTree) return { protocol: PACKET_SCRATCH_RESULT_PROTOCOL, outcome: 'unchanged', branch };
  const patch = runPacketGit(location.path, ['diff', '--no-renames', '--binary', baseTree, attemptTree]);
  const applyArguments = ['apply', '--binary', '--whitespace=nowarn'];
  const check = tryPacketGit(laneRoot, [...applyArguments, '--check'], { input: patch });
  if (check.status !== 0)
    return {
      protocol: PACKET_SCRATCH_RESULT_PROTOCOL,
      outcome: 'conflict',
      branch,
      defect: `Scratch ${branch} does not apply cleanly to the lane worktree; the packet's enumerated path set was wrong: ${check.stderr.trim()}`
    };
  runPacketGit(laneRoot, applyArguments, { input: patch });
  return {
    protocol: PACKET_SCRATCH_RESULT_PROTOCOL,
    outcome: 'merged',
    branch,
    changedFiles: changedFilesBetween(location.path, baseTree, attemptTree)
  };
}

export function removePacketScratchWorktree(request: {
  laneRoot: string;
  location: PacketScratchLocation;
}): PacketScratchResult {
  runPacketGit(request.laneRoot, ['worktree', 'remove', '--force', request.location.path]);
  runPacketGit(request.laneRoot, ['branch', '-D', request.location.branch]);
  return { protocol: PACKET_SCRATCH_RESULT_PROTOCOL, outcome: 'removed', branch: request.location.branch };
}
