#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { issueDir, parseIssueState, parseSeriesState, readConfig, writeYaml } from './config-state-codec';
import { issuePostureYamlFields } from './creation-gate-policy';
import { EXECUTION_PACKET_CONTRACT_GENERATIONS } from './lifecycle-model';
import { issueStateTailYamlFields } from './issue-state-fields-codec';
import { validateIssueDependencies } from './issue-dependencies';
import type { ExecutionPacketContractGeneration } from './lifecycle-model';
import type { RunStatusTarget } from './repository-discovery';
import { normalizeRepoPath } from './run-status-protocol';

export function readExecutionPacketContractGeneration(target: RunStatusTarget): ExecutionPacketContractGeneration {
  const stateFilePath = path.join(target.controlRoot, target.resolved.stateFilePath);
  const stateRepoPath = target.resolved.stateFilePath;
  const raw = fs.readFileSync(stateFilePath, 'utf8');
  const packetContract =
    target.resolved.target === 'issue'
      ? parseIssueState(raw, stateRepoPath).packet_contract
      : (() => {
          const state = parseSeriesState(raw, stateRepoPath);
          const leaf = state.leaves[target.resolved.leaf];
          if (leaf === undefined)
            throw new Error(`Expected ${target.resolved.series}:${target.resolved.leaf} in ${stateRepoPath}`);
          return leaf.packet_contract;
        })();
  return packetContract ?? EXECUTION_PACKET_CONTRACT_GENERATIONS[0];
}

export function writeIssueDependencies(execRoot: string, slug: string, dependsOn: readonly string[]): void {
  const config = readConfig(execRoot);
  validateIssueDependencies(path.join(execRoot, config.issues_root), slug, dependsOn);
  const stateFilePath = path.join(execRoot, issueDir(config, slug, execRoot), 'state.yaml');
  const stateRepoPath = normalizeRepoPath(path.relative(execRoot, stateFilePath));
  const current = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateRepoPath);
  const updated = { ...current, depends_on: dependsOn.length === 0 ? undefined : dependsOn };
  writeYaml(stateFilePath, {
    slug: updated.slug,
    phase: updated.phase,
    created: updated.created,
    ...(updated.seed_path === undefined ? {} : { seed_path: updated.seed_path }),
    ...(updated.phases === undefined ? {} : { phases: updated.phases }),
    ...issuePostureYamlFields(updated),
    ...issueStateTailYamlFields(updated)
  });
  const written = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateRepoPath);
  if (JSON.stringify(written) !== JSON.stringify(updated))
    throw new Error(`Issue dependency write drifted for ${slug}`);
}
