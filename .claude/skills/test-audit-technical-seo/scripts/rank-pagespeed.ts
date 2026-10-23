import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { FORM_FACTORS, type FieldSlot, type LabSlot, STRATEGIES, parsePagespeedFile } from '../../../../integrations/pagespeed/shared';

const RULES_PATH = path.join(import.meta.dir, '..', 'data', 'cwv-thresholds.yaml');

const FIELD_TO_RULE: Record<string, string> = {
  largest_contentful_paint: 'LCP',
  interaction_to_next_paint: 'INP',
  cumulative_layout_shift: 'CLS'
};

const LAB_TO_RULE: Record<string, string> = {
  'largest-contentful-paint': 'LCP',
  'cumulative-layout-shift': 'CLS'
};

type Band = 'good' | 'needs_improvement' | 'poor';

interface RuleLimits {
  unit: string;
  good: number;
  poor: number;
}

interface RulesFile {
  source: string[];
  checked: string;
  percentile: number;
  metrics: Record<string, RuleLimits>;
}

function loadRules(): RulesFile {
  const raw = yaml.load(fs.readFileSync(RULES_PATH, 'utf8')) as RulesFile;
  if (raw === null || typeof raw !== 'object' || raw.metrics === null || typeof raw.metrics !== 'object') {
    throw new Error(`Invalid CWV rule file: ${RULES_PATH}`);
  }
  return raw;
}

function bandFor(value: number, limits: RuleLimits): Band {
  if (value <= limits.good) return 'good';
  if (value > limits.poor) return 'poor';
  return 'needs_improvement';
}

function bandFieldSlot(slot: FieldSlot, source: string, rules: RulesFile): void {
  if (slot.status !== 'measured') return;
  for (const [metricId, metric] of Object.entries(slot.metrics)) {
    const ruleName = FIELD_TO_RULE[metricId];
    if (ruleName === undefined) continue;
    const banded = metric as unknown as { band: Band; source: string };
    banded.band = bandFor(metric.p75, rules.metrics[ruleName]!);
    banded.source = source;
  }
}

function bandLabSlot(slot: LabSlot, rules: RulesFile): void {
  if (slot.status !== 'measured') return;
  for (const [metricId, metric] of Object.entries(slot.metrics)) {
    const ruleName = LAB_TO_RULE[metricId];
    if (ruleName === undefined) continue;
    const banded = metric as unknown as { band: Band; source: string };
    banded.band = bandFor(metric.value, rules.metrics[ruleName]!);
    banded.source = 'lab';
  }
}

export function rankPagespeed(runDir: string): void {
  const inputPath = path.join(runDir, 'pagespeed.json');
  const file = parsePagespeedFile(fs.readFileSync(inputPath, 'utf8'));
  const rules = loadRules();

  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      bandLabSlot(entry.lab[strategy], rules);
    }
    for (const formFactor of FORM_FACTORS) {
      bandFieldSlot(entry.field[formFactor], 'field', rules);
    }
  }
  for (const slots of Object.values(file.origin_field)) {
    for (const formFactor of FORM_FACTORS) {
      bandFieldSlot(slots[formFactor], 'field, site-wide', rules);
    }
  }

  const ranked = { ...file, rules: { source: rules.source, checked: rules.checked } };
  const outPath = path.join(runDir, 'pagespeed-ranked.json');
  const tmpPath = `${outPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(ranked, null, 2));
  fs.renameSync(tmpPath, outPath);
}

function main(): void {
  const runDir = process.argv[2];
  if (typeof runDir !== 'string' || runDir === '') {
    throw new Error('Usage: bun rank-pagespeed.ts <run folder>');
  }
  rankPagespeed(runDir);
}

if (import.meta.main) {
  main();
}
