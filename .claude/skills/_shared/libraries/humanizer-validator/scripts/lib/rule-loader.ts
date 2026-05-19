import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { ValidatorHalt, type RuleAdapter } from './types';

export function loadRules(ruleDirectory: string, selectedRuleIds: string[]): RuleAdapter[] {
  const files = readdirSync(ruleDirectory).filter((file) => file.endsWith('.yaml')).sort();
  const selected = new Set(selectedRuleIds);
  const rules = files
    .map((file) => yaml.load(readFileSync(join(ruleDirectory, file), 'utf8')) as RuleAdapter)
    .filter((rule) => selected.size === 0 || selected.has(rule.rule_id));
  for (const rule of rules) {
    if (rule.severity === 'density-capped' && rule.binds_to_pass === 1 && rule.threshold.state !== 'seeded') {
      throw new ValidatorHalt('VALIDATOR_RUNTIME_FAIL', `Blocking density rule ${rule.rule_id} is not seeded`);
    }
  }
  return rules;
}
