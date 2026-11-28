import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { FORM_FACTORS, type FieldSlot, type LabOpportunity, type LabSampleSlot, type LabSlot, type LabSlotMeasured, STRATEGIES, parsePagespeedFile, parsePagespeedSamplesFile } from '../../../../integrations/pagespeed/shared';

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

function attachLcpSpread(slot: LabSlot, sampleSlot: LabSampleSlot | undefined, rules: RulesFile): void {
  if (slot.status !== 'measured' || sampleSlot === undefined) return;
  const range = sampleSlot.spread['largest-contentful-paint'];
  if (range === undefined) return;
  const lowBand = bandFor(range.low, rules.metrics['LCP']!);
  const highBand = bandFor(range.high, rules.metrics['LCP']!);
  const banded = slot as unknown as {
    lcp_spread: { low: number; low_band: Band; high: number; high_band: Band };
    slowest_sample_opportunities?: LabOpportunity[];
  };
  banded.lcp_spread = { low: range.low, low_band: lowBand, high: range.high, high_band: highBand };
  if (lowBand === highBand) return;
  let slowest: LabSlotMeasured | null = null;
  let slowestLcp = 0;
  for (const attempt of sampleSlot.attempts) {
    if (!attempt.counted || attempt.slot.status !== 'measured') continue;
    const metric = attempt.slot.metrics['largest-contentful-paint'];
    if (metric === undefined) continue;
    if (slowest === null || metric.value > slowestLcp) {
      slowest = attempt.slot;
      slowestLcp = metric.value;
    }
  }
  if (slowest !== null) {
    banded.slowest_sample_opportunities = slowest.opportunities;
  }
}

export function rankPagespeed(runDir: string): void {
  const inputPath = path.join(runDir, 'pagespeed.json');
  const file = parsePagespeedFile(fs.readFileSync(inputPath, 'utf8'));
  const rules = loadRules();
  const samplesPath = path.join(runDir, 'pagespeed-samples.json');
  const samples = fs.existsSync(samplesPath)
    ? parsePagespeedSamplesFile(fs.readFileSync(samplesPath, 'utf8'))
    : null;

  for (const entry of file.urls) {
    for (const strategy of STRATEGIES) {
      bandLabSlot(entry.lab[strategy], rules);
      attachLcpSpread(entry.lab[strategy], samples?.lab[entry.url]?.[strategy], rules);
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
