#!/usr/bin/env bun
/**
 * open-event-items.ts — writes dated open-event items into plan-route deliverables.
 *
 * Usage:
 *   bun open-event-items.ts --deliverable-dir <dir> --handoff <path> [--log <path>] [--date YYYY-MM-DD]
 *
 * Open set (plan D2):
 *   gtm:       arg1 of every customEvent trigger customEventFilter equals-condition
 *              whose arg0 is {{_event}}, minus GTM_BUILDER_EVENTS.
 *   ga4-direct: every goals[].ga4_event minus GA4_DIRECT_BUILDER_EVENTS minus the
 *              name of tracking.custom_events rows with on: 'click'.
 *   Plus one "storefront funnel" item when the raw handoff inputs carry
 *   ecommerce_platform (read before load-handoff's "custom" default).
 *
 * Writes: the whole events section of client-side-tracking.md (config rows then
 * open-item lines), the dated open-item block into notes.md "Follow-up Required"
 * and the log's "Handoff Notes". One marker pair per file; a rerun replaces only
 * the block, appending under the section heading when no markers exist.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export const GTM_BUILDER_EVENTS: readonly string[] = ['page_view', 'cta_click'];
export const GA4_DIRECT_BUILDER_EVENTS: readonly string[] = ['page_view', 'generate_lead', 'cta_click'];

const START = '<!-- open-items-start -->';
const END = '<!-- open-items-end -->';
const BT = String.fromCharCode(96);

interface CliArgs {
  deliverableDir: string;
  handoffPath: string;
  logPath: string | null;
  date: string;
}

interface GoalRow {
  name?: string;
  ga4_event?: string;
}

interface CustomEventRow {
  name?: string;
  selector?: string;
  on?: string;
}

interface AnalyticsConfig {
  container?: { type?: string };
  goals?: GoalRow[];
  tracking?: { custom_events?: CustomEventRow[] };
}

interface DesiredTrigger {
  name?: string;
  type?: string;
  customEventFilter?: Array<{
    type?: string;
    parameter?: Array<{ type?: string; key?: string; value?: string }>;
  }>;
}

interface ConfigEventRow {
  event: string;
  source: string;
  sender: string;
}

function parseArgs(argv: string[]): CliArgs {
  const args: Partial<CliArgs> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i] as string;
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error('OPEN_ITEMS_ARGS: ' + flag + ' requires a value');
    }
    if (flag === '--deliverable-dir') args.deliverableDir = value;
    else if (flag === '--handoff') args.handoffPath = value;
    else if (flag === '--log') args.logPath = value;
    else if (flag === '--date') args.date = value;
    else throw new Error('OPEN_ITEMS_ARGS: unknown flag ' + flag);
    i += 1;
  }
  if (!args.deliverableDir) throw new Error('OPEN_ITEMS_ARGS: --deliverable-dir is required');
  if (!args.handoffPath) throw new Error('OPEN_ITEMS_ARGS: --handoff is required');
  return {
    deliverableDir: args.deliverableDir,
    handoffPath: args.handoffPath,
    logPath: args.logPath ?? null,
    date: args.date ?? new Date().toISOString().slice(0, 10)
  };
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

function readConfig(dir: string): AnalyticsConfig {
  return yaml.load(readFileSync(path.join(dir, 'analytics-config.yaml'), 'utf8')) as AnalyticsConfig;
}

function customEventNames(trigger: DesiredTrigger): string[] {
  const names: string[] = [];
  for (const condition of trigger.customEventFilter ?? []) {
    if (condition.type !== 'equals') continue;
    const params = condition.parameter ?? [];
    const arg0 = params.find((p) => p.key === 'arg0')?.value;
    const arg1 = params.find((p) => p.key === 'arg1')?.value;
    if (arg0 === '{{_event}}' && typeof arg1 === 'string' && arg1.length > 0) names.push(arg1);
  }
  return names;
}

function collectConfigRows(config: AnalyticsConfig, deliverableDir: string): { rows: ConfigEventRow[]; openEvents: string[] } {
  const containerType = config.container?.type ?? '';
  const rows: ConfigEventRow[] = [];
  const openEvents = new Set<string>();
  const seen = new Set<string>();
  const push = (row: ConfigEventRow): void => {
    if (seen.has(row.event)) return;
    seen.add(row.event);
    rows.push(row);
  };

  if (containerType === 'gtm') {
    const builder = new Set<string>(GTM_BUILDER_EVENTS);
    const desired = readJson<{ triggers?: DesiredTrigger[] }>(path.join(deliverableDir, 'gtm-desired-state.json'));
    for (const trigger of desired.triggers ?? []) {
      if (trigger.type !== 'customEvent') continue;
      for (const event of customEventNames(trigger)) {
        const open = !builder.has(event);
        if (open) openEvents.add(event);
        push({ event, source: 'trigger ' + (trigger.name ?? 'customEvent'), sender: open ? 'open item' : 'framework builder' });
      }
    }
    return { rows, openEvents: [...openEvents] };
  }

  if (containerType === 'ga4-direct') {
    const builder = new Set<string>(GA4_DIRECT_BUILDER_EVENTS);
    const bound = new Map<string, string>();
    for (const row of config.tracking?.custom_events ?? []) {
      if (row.on === 'click' && typeof row.name === 'string') bound.set(row.name, 'click binding ' + (row.selector ?? ''));
    }
    for (const goal of config.goals ?? []) {
      const event = goal.ga4_event ?? '';
      if (event.length === 0) continue;
      const binding = bound.get(event);
      let sender = 'open item';
      if (binding !== undefined) sender = binding;
      else if (builder.has(event)) sender = 'framework builder';
      if (sender === 'open item') openEvents.add(event);
      push({ event, source: 'goal ' + (goal.name ?? event), sender });
    }
    for (const [event, sender] of bound) {
      push({ event, source: 'tracking.custom_events', sender });
    }
    return { rows, openEvents: [...openEvents] };
  }

  throw new Error('OPEN_ITEMS_CONTAINER: container.type ' + JSON.stringify(containerType) + ' is not gtm or ga4-direct');
}

function openLine(name: string, date: string): string {
  return '- **' + name + '** — open item: no framework builder sends this event; closes when a builder pushes it to the site dataLayer (run date ' + date + ').';
}

function storefrontLine(platform: string, date: string): string {
  return '- **storefront funnel** — open item: platform ' + BT + platform + BT + '; owner: none established; closes with an operator-approved storefront event build (run date ' + date + ').';
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
}

function replaceOrAppend(text: string, heading: string, blockLines: string[]): string {
  const block = [START, ...blockLines, END].join('\n');
  const hasStart = text.includes(START);
  const hasEnd = text.includes(END);
  if (hasStart && hasEnd) {
    return text.replace(new RegExp(escapeRegExp(START) + '[\\s\\S]*?' + escapeRegExp(END)), block);
  }
  if (hasStart || hasEnd) {
    throw new Error('OPEN_ITEMS_MARKERS: unbalanced open-items markers');
  }
  const lines = text.split('\n');
  const headingIndex = lines.findIndex((line) => line.trim() === heading);
  if (headingIndex === -1) {
    const base = text.endsWith('\n') ? text : text + '\n';
    return base + '\n' + heading + '\n\n' + block + '\n';
  }
  const rest = lines.slice(headingIndex + 1);
  const nextHeading = rest.findIndex((line) => line.startsWith('## '));
  const body = nextHeading === -1 ? rest : rest.slice(0, nextHeading);
  const tail = nextHeading === -1 ? [] : rest.slice(nextHeading);
  const kept = body.join('\n').replace(/\n+$/, '');
  const head = lines.slice(0, headingIndex + 1).join('\n');
  return head + '\n' + (kept ? kept + '\n' : '') + '\n' + block + '\n' + (tail.length ? '\n' + tail.join('\n') : '');
}

function trackingSection(rows: ConfigEventRow[], itemLines: string[]): string[] {
  const lines: string[] = [];
  if (rows.length > 0) {
    lines.push('| Event | Config source | Sender |');
    lines.push('|-------|---------------|--------|');
    for (const row of rows) {
      lines.push('| ' + BT + row.event + BT + ' | ' + row.source + ' | ' + row.sender + ' |');
    }
    lines.push('');
  }
  return [...lines, ...itemLines];
}

export function run(args: CliArgs): void {
  const dir = args.deliverableDir;
  const config = readConfig(dir);
  const handoff = readJson<{ inputs?: Record<string, unknown> }>(args.handoffPath);
  const { rows, openEvents } = collectConfigRows(config, dir);

  const itemLines = [...new Set(openEvents.map((name) => openLine(name, args.date)))];
  const platform = handoff.inputs?.ecommerce_platform;
  if (typeof platform === 'string' && platform.length > 0) {
    itemLines.push(storefrontLine(platform, args.date));
  }

  const trackingPath = path.join(dir, 'client-side-tracking.md');
  writeFileSync(trackingPath, replaceOrAppend(readFileSync(trackingPath, 'utf8'), '## DataLayer Events Required', trackingSection(rows, itemLines)));

  const notesPath = path.join(dir, 'notes.md');
  writeFileSync(notesPath, replaceOrAppend(readFileSync(notesPath, 'utf8'), '## Follow-up Required', itemLines));

  if (args.logPath !== null) {
    writeFileSync(args.logPath, replaceOrAppend(readFileSync(args.logPath, 'utf8'), '## Handoff Notes', itemLines));
  }
}

if (import.meta.main) {
  run(parseArgs(process.argv.slice(2)));
}
