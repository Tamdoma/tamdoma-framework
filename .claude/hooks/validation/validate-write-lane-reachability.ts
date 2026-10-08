import { getSkillRegistry } from '../infrastructure/skill-registry';
import type { ProducesEntry, SkillOutputType } from '../types/contracts';
import { classifyDeclaredBusinessPath, resolveBusinessRealPath } from './business-write-gate';
import { decideSkillOutputPath } from './validate-orchestrator-work';
import { decideSpecPath } from './validate-spec-path';

export type WriteLaneViolationCode =
  | 'DECLARATION_UNMATERIALIZABLE'
  | 'PATH_ALLOWLIST_REJECTED'
  | 'DIRECT_LOG_CONTRACT_MISSING'
  | 'AUTHORITY_ONLY_DEAD_END';

export interface WriteLaneContract {
  name: string;
  category: string;
  outputType: SkillOutputType | null;
  produces: ProducesEntry[] | null;
}

export interface WriteLaneProbe {
  kind: 'declared-output' | 'direct-log';
  path: string;
  contract: WriteLaneContract;
  declaration?: ProducesEntry;
}

export type WriteLaneDecision =
  | { allowed: true }
  | { allowed: false; reason: 'path-rejected' | 'direct-log-missing' | 'authority-only' };

export type WriteLaneEvaluator = (probe: WriteLaneProbe) => WriteLaneDecision;

export interface WriteLaneViolation {
  code: WriteLaneViolationCode;
  skill: string;
  path: string;
  declarationKey?: string;
}

export interface WriteLaneCheckResult {
  violations: WriteLaneViolation[];
}

const FIXTURE_WORKSPACE = 'fixture-workspace';
const FIXTURE_PROJECT = 'fixture-project';

function materializeOutputPath(pattern: string): string | null {
  const normalized = pattern.replace(/^\//, '');
  if (!normalized.startsWith('.spec/')) return normalized;
  const materialized = normalized
    .split('[workspace]').join(FIXTURE_WORKSPACE)
    .split('[project]').join(FIXTURE_PROJECT);
  if (/\[[^\]]+\]/.test(materialized)) return null;
  return materialized.endsWith('/')
    ? `${materialized}fixture.md`
    : materialized;
}

function violationCode(decision: Exclude<WriteLaneDecision, { allowed: true }>): WriteLaneViolationCode {
  if (decision.reason === 'authority-only') return 'AUTHORITY_ONLY_DEAD_END';
  if (decision.reason === 'direct-log-missing') return 'DIRECT_LOG_CONTRACT_MISSING';
  return 'PATH_ALLOWLIST_REJECTED';
}

export function checkSkillWriteLanes(
  contracts: WriteLaneContract[],
  laneEvaluator: WriteLaneEvaluator
): WriteLaneCheckResult {
  const violations = contracts.flatMap((contract): WriteLaneViolation[] => {
    const declarationViolations = (contract.produces ?? []).flatMap((declaration): WriteLaneViolation[] => {
      if (!declaration.output_path_pattern) return [];
      const path = materializeOutputPath(declaration.output_path_pattern);
      if (path === null) {
        return [{
          code: 'DECLARATION_UNMATERIALIZABLE',
          skill: contract.name,
          path: declaration.output_path_pattern,
          declarationKey: declaration.key
        }];
      }
      const decision = laneEvaluator({ kind: 'declared-output', path, contract, declaration });
      return decision.allowed
        ? []
        : [{
            code: violationCode(decision),
            skill: contract.name,
            path,
            declarationKey: declaration.key
          }];
    });

    if (contract.outputType === null) return declarationViolations;
    const logPath = `.spec/workspaces/${FIXTURE_WORKSPACE}/logs/${contract.category}/${contract.name}/2026-07-15-fixture.md`;
    const logDecision = laneEvaluator({ kind: 'direct-log', path: logPath, contract });
    const logViolations: WriteLaneViolation[] = logDecision.allowed
      ? []
      : [{ code: violationCode(logDecision), skill: contract.name, path: logPath }];
    return [...declarationViolations, ...logViolations];
  });

  return { violations };
}

export function evaluateLiveWriteLaneProbe(probe: WriteLaneProbe): WriteLaneDecision {
  if (probe.kind === 'declared-output') {
    if (resolveBusinessRealPath(probe.path).status !== 'outside-root') {
      return classifyDeclaredBusinessPath(probe.path, probe.contract.produces) === 'declared'
        ? { allowed: true }
        : { allowed: false, reason: 'path-rejected' };
    }
    if (!probe.path.startsWith('.spec/')) return { allowed: true };
    return decideSpecPath(probe.path, FIXTURE_WORKSPACE).allowed
      ? { allowed: true }
      : { allowed: false, reason: 'path-rejected' };
  }

  if (!decideSpecPath(probe.path, FIXTURE_WORKSPACE).allowed) {
    return { allowed: false, reason: 'path-rejected' };
  }
  const outputDecision = decideSkillOutputPath(
    probe.path,
    FIXTURE_WORKSPACE,
    (name) => name === probe.contract.name
      ? { category: probe.contract.category, outputType: probe.contract.outputType }
      : null
  );
  return outputDecision.blocked
    ? { allowed: false, reason: 'direct-log-missing' }
    : { allowed: true };
}

export function scanLiveWriteLaneReachability(): WriteLaneCheckResult {
  const contracts = getSkillRegistry().skills.map((skill): WriteLaneContract => ({
    name: skill.name,
    category: skill.category,
    outputType: skill.outputType,
    produces: skill.produces
  }));
  return checkSkillWriteLanes(contracts, evaluateLiveWriteLaneProbe);
}
