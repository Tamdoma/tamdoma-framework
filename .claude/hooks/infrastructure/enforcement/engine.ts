/**
 * ENFORCEMENT ENGINE
 *
 * Unified rule engine for hook enforcement.
 * Loads rules from rules/ directory, sorts by priority, executes in order.
 *
 * CRITICAL: Rules execute in priority order (lower number = higher priority).
 * This ensures consistent enforcement behavior across all tool types.
 *
 * Usage:
 *   const { runEnforcement } = require('./engine');
 *   const result = await runEnforcement(invocation, { phase: 'pre', sessionId: null });
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Rule, RuleResult, EnforcementResult, EnforcementContext, NormalizedInvocation } from '../../types';
import { emit } from '../hook-logger';

/**
 * Rule priority definitions
 * Lower numbers execute first (higher priority)
 */
const RULE_PRIORITIES: Readonly<Record<string, number>> = {
  // Critical blocking rules (10-19) - run first
  'pending-log-read': 10,
  'checkpoint-gate': 11,
  'pending-halt': 12,
  'user-phase-gate': 13,
  'verification-gate-failure': 14,
  'browser-path-policy': 18,

  // Schema/contract rules (20-29)
  'handoff-schema': 20,
  'phase-sequence': 21,
  'manifest-enforcement': 23,
  'context-embed': 24,

  // Execution rules (30-39)
  'parallel-execution': 30
};

// Allowlist: only rule IDs present in RULE_PRIORITIES are accepted
const ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES));

/**
 * Load all rules from the rules/ directory
 * Fails closed: any load or integrity problem throws so callers block.
 */
function loadRules(rulesDir?: string): Rule[] {
  const resolvedDir = rulesDir ?? process.env.TAMDOMA_RULES_DIR ?? path.join(__dirname, 'rules');
  const rules: Rule[] = [];

  if (!fs.existsSync(resolvedDir)) {
    throw new Error(`Rules directory does not exist: ${resolvedDir}`);
  }

  const files = fs.readdirSync(resolvedDir).filter(f => f.endsWith('.ts'));

  for (const file of files) {
    const rulePath = path.join(resolvedDir, file);
    // Clear require cache for hot reloading in development
    if (process.env.TAMDOMA_DEV_MODE === 'true') {
      delete require.cache[require.resolve(rulePath)];
    }
    let rule: Rule;
    try {
      const mod = require(rulePath);
      rule = (mod.default || mod) as Rule;
    } catch (e) {
      throw new Error(`Failed to load rule ${file}: ${(e as Error).message}`);
    }

    const ruleId = rule && typeof rule.id === 'string' ? rule.id : '<missing>';
    if (!ALLOWED_RULE_IDS.has(ruleId)) {
      throw new Error(`Rule file ${file} exports unregistered rule id '${ruleId}'`);
    }
    if (typeof rule.run !== 'function') {
      throw new Error(`Rule file ${file} exports rule '${ruleId}' without a run function`);
    }
    if (rules.some(r => r.id === ruleId)) {
      throw new Error(`Duplicate rule id '${ruleId}' loaded from ${file}`);
    }
    rules.push(rule);
  }

  const loadedIds = new Set(rules.map(r => r.id));
  const missing = Object.keys(RULE_PRIORITIES).filter(id => !loadedIds.has(id));
  if (missing.length > 0) {
    throw new Error(`Registered rules missing from ${resolvedDir}: ${missing.join(', ')}`);
  }

  // Sort by priority (lower number = higher priority), then by ID for stable ordering
  rules.sort((a, b) => {
    const priorityA = RULE_PRIORITIES[a.id] ?? 50;
    const priorityB = RULE_PRIORITIES[b.id] ?? 50;
    if (priorityA !== priorityB) return priorityA - priorityB;
    return a.id.localeCompare(b.id); // Stable tie-breaker
  });

  return rules;
}

/**
 * Get rules applicable to a specific tool and phase
 */
function getApplicableRules(tool: string, phase: string): Rule[] {
  const allRules = loadRules();

  return allRules.filter(rule => {
    if (!rule.appliesTo) return false;

    const toolsMatch = !rule.appliesTo.tools ||
      rule.appliesTo.tools.includes(tool) ||
      rule.appliesTo.tools.includes('*');

    const phaseMatch = !rule.appliesTo.phase ||
      rule.appliesTo.phase === phase ||
      rule.appliesTo.phase === '*';

    return toolsMatch && phaseMatch;
  });
}

/**
 * Run enforcement rules for an invocation
 */
function makeEnforcementResult(): EnforcementResult {
  return {
    allowed: true,
    blocks: [],
    warnings: [],
    notices: [],
    updatedInput: null,
    blockedBy: null
  };
}

function mergeRuleResult(result: EnforcementResult, ruleResult: RuleResult | null | undefined): boolean {
  if (!ruleResult) {
    return false;
  }
  const stopsPipeline = ruleResult.blocks.length > 0 && !ruleResult.continueOnBlock;
  if (ruleResult.blocks.length > 0) {
    result.blocks.push(...ruleResult.blocks);
    result.allowed = false;
  }
  if (stopsPipeline) {
    return true;
  }
  result.warnings.push(...ruleResult.warnings);
  result.notices.push(...ruleResult.notices);
  if (ruleResult.updatedInput && ruleResult.blocks.length === 0) {
    result.updatedInput = ruleResult.updatedInput;
  }
  return false;
}

function blockRuleFailure(result: EnforcementResult, rule: Rule, error: unknown): void {
  const errorMessage = error instanceof Error ? error.message : String(error);
  emit('ERROR', 'enforcement-rule-error', 'Enforcement rule failed', {
    ruleId: rule.id,
    error: errorMessage
  });
  result.blocks.push({
    code: `${rule.id}-error`,
    message: `Rule execution failed: ${errorMessage}`
  });
  result.allowed = false;
}

async function runEnforcement(invocation: NormalizedInvocation, ctx: EnforcementContext): Promise<EnforcementResult> {
  const result = makeEnforcementResult();

  const rules = getApplicableRules(invocation.tool, ctx.phase);

  for (const rule of rules) {
    try {
      const ruleResult = await rule.run(invocation, ctx);
      const stops = mergeRuleResult(result, ruleResult);
      if (!result.allowed && result.blockedBy === null) result.blockedBy = rule.id;
      if (stops) {
        break;
      }
    } catch (error) {
      blockRuleFailure(result, rule, error);
      if (result.blockedBy === null) result.blockedBy = rule.id;
      break;
    }
  }

  return result;
}

/**
 * Format enforcement result for console output
 */
function formatResult(result: EnforcementResult): string {
  const lines: string[] = [];

  for (const block of result.blocks) {
    lines.push(`[tamdoma][BLOCK][${block.code}] ${block.message}`);
  }

  for (const warning of result.warnings) {
    lines.push(`[tamdoma][WARN][${warning.code}] ${warning.message}`);
  }

  for (const notice of result.notices) {
    lines.push(`[tamdoma][NOTICE][${notice.code}] ${notice.message}`);
  }

  return lines.join('\n');
}

/**
 * Get rule priority for a rule ID
 */
function getRulePriority(ruleId: string): number {
  return RULE_PRIORITIES[ruleId] ?? 50;
}

/**
 * List all loaded rules with their priorities
 */
function listRules(): Array<{ id: string; priority: number; appliesTo: Rule['appliesTo'] }> {
  return loadRules().map(rule => ({
    id: rule.id,
    priority: getRulePriority(rule.id),
    appliesTo: rule.appliesTo
  }));
}

export {
  runEnforcement,
  loadRules,
  getApplicableRules,
  formatResult,
  getRulePriority,
  listRules,
  RULE_PRIORITIES
};
