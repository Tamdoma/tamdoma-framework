import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import { ChromePlanHalt, parseChromePlan, planChrome, type ChromePlan } from '../scripts/chrome-plan';

const SCHEMA_PATH = join(
  process.cwd(),
  '.claude',
  'skills',
  'arch-plan-satellite-network',
  'schemas',
  'chrome-plan.schema.json'
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateChromePlan = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, 'utf8')) as object);

const ids = (n: number): string[] => Array.from({ length: n }, (_, i) => 'site-' + String(i + 1));
const allAffected = (): boolean => true;
const noPeers = (): ChromePlan | null => null;
const plansFor = (n: number): ChromePlan[] => [...planChrome('net', ids(n), noPeers, allAffected).values()];

const behaviourCounts = (plans: ChromePlan[]): Record<string, number> => {
  const counts: Record<string, number> = { pinned: 0, 'pinned-bar': 0, static: 0 };
  for (const plan of plans) counts[plan.header_behaviour] += 1;
  return counts;
};
const menuCounts = (plans: ChromePlan[]): Record<string, number> => {
  const counts: Record<string, number> = { drawer: 0, overlay: 0, sheet: 0 };
  for (const plan of plans) counts[plan.mobile_menu] += 1;
  return counts;
};

describe('chrome-plan schema', () => {
  test('accepts the contract shape, rejects anything else', () => {
    const good = { _schema_version: '1.0.0', site_id: 's1', header_behaviour: 'pinned-bar', mobile_menu: 'sheet' };
    expect(validateChromePlan(good)).toBe(true);
    expect(validateChromePlan({ ...good, header_behaviour: 'sticky' })).toBe(false);
    expect(validateChromePlan({ ...good, mobile_menu: 'popup' })).toBe(false);
    expect(validateChromePlan({ ...good, _schema_version: '0.9.0' })).toBe(false);
    expect(validateChromePlan({ ...good, site_id: '' })).toBe(false);
    expect(validateChromePlan({ ...good, extra: 1 })).toBe(false);
    expect(validateChromePlan({ site_id: 's1', header_behaviour: 'pinned', mobile_menu: 'drawer' })).toBe(false);
  });
});

describe('parseChromePlan', () => {
  const good: ChromePlan = { _schema_version: '1.0.0', site_id: 's1', header_behaviour: 'static', mobile_menu: 'overlay' };
  test('parses a valid plan', () => {
    expect(parseChromePlan(good, 's1')).toEqual(good);
  });
  test('rejects invalid shapes with CHROME_PLAN_INVALID', () => {
    for (const bad of [null, [], {...good, _schema_version: '2.0.0'}, {...good, site_id: 3}, {...good, header_behaviour: 'sticky'}, {...good, mobile_menu: 'modal'}]) {
      try {
        parseChromePlan(bad, 's1');
        expect.unreachable('expected halt');
      } catch (error) {
        expect(error).toBeInstanceOf(ChromePlanHalt);
        expect((error as ChromePlanHalt).code).toBe('CHROME_PLAN_INVALID');
        expect((error as ChromePlanHalt).siteId).toBe('s1');
      }
    }
  });
  test('rejects a site_id that mismatches the expected site id', () => {
    try {
      parseChromePlan({ ...good, site_id: 'other-site' }, 's1');
      expect.unreachable('expected halt');
    } catch (error) {
      expect(error).toBeInstanceOf(ChromePlanHalt);
      expect((error as ChromePlanHalt).code).toBe('CHROME_PLAN_INVALID');
      expect((error as ChromePlanHalt).siteId).toBe('s1');
    }
  });
});

describe('planChrome quotas', () => {
  test('N=1: no static, pinned wins the odd seat', () => {
    const plans = plansFor(1);
    expect(behaviourCounts(plans)).toEqual({ pinned: 1, 'pinned-bar': 0, static: 0 });
    expect(menuCounts(plans)).toEqual({ drawer: 1, overlay: 0, sheet: 0 });
  });
  test('N=2: no static, even pinned/pinned-bar', () => {
    const plans = plansFor(2);
    expect(behaviourCounts(plans)).toEqual({ pinned: 1, 'pinned-bar': 1, static: 0 });
    expect(menuCounts(plans)).toEqual({ drawer: 1, overlay: 1, sheet: 0 });
  });
  test('N=3: one static, even pinned/pinned-bar', () => {
    const plans = plansFor(3);
    expect(behaviourCounts(plans)).toEqual({ pinned: 1, 'pinned-bar': 1, static: 1 });
    expect(menuCounts(plans)).toEqual({ drawer: 1, overlay: 1, sheet: 1 });
  });
  test('N=5', () => {
    const plans = plansFor(5);
    expect(behaviourCounts(plans)).toEqual({ pinned: 2, 'pinned-bar': 2, static: 1 });
    expect(menuCounts(plans)).toEqual({ drawer: 2, overlay: 2, sheet: 1 });
  });
  test('N=6', () => {
    const plans = plansFor(6);
    expect(behaviourCounts(plans)).toEqual({ pinned: 3, 'pinned-bar': 2, static: 1 });
    expect(menuCounts(plans)).toEqual({ drawer: 2, overlay: 2, sheet: 2 });
  });
  test('N=7 e2e fixture split: static 1, pinned 3, pinned-bar 3; drawer 3, overlay 2, sheet 2', () => {
    const plans = plansFor(7);
    expect(behaviourCounts(plans)).toEqual({ pinned: 3, 'pinned-bar': 3, static: 1 });
    expect(menuCounts(plans)).toEqual({ drawer: 3, overlay: 2, sheet: 2 });
  });
});

describe('planChrome peer reservation', () => {
  test('peers reserve seats before affected sites fill in config order', () => {
    // U7 fixture shape: peer holds static + sheet; six affected fill the rest.
    const peerPlan = (siteId: string): ChromePlan | null =>
      siteId === 'peer-1'
        ? { _schema_version: '1.0.0', site_id: 'peer-1', header_behaviour: 'static', mobile_menu: 'sheet' }
        : null;
    const affected = new Set(ids(6));
    const plans = planChrome('net', [...ids(6), 'peer-1'], peerPlan, (id) => affected.has(id));
    expect(plans.size).toBe(6);
    expect(plans.has('peer-1')).toBe(false);
    const values = [...plans.values()];
    expect(behaviourCounts(values)).toEqual({ pinned: 3, 'pinned-bar': 3, static: 0 });
    expect(menuCounts(values)).toEqual({ drawer: 3, overlay: 2, sheet: 1 });
    // Fill order: static seats first (none left), then pinned/pinned-bar
    // alternating from pinned; menus cycle drawer, overlay, sheet.
    expect(values.map((plan) => plan.header_behaviour)).toEqual(['pinned', 'pinned-bar', 'pinned', 'pinned-bar', 'pinned', 'pinned-bar']);
    expect(values.map((plan) => plan.mobile_menu)).toEqual(['drawer', 'overlay', 'sheet', 'drawer', 'overlay', 'drawer']);
  });

  test('a peer without a recorded plan reserves nothing', () => {
    const affected = new Set(['site-1']);
    const plans = planChrome('net', ['site-1', 'old-peer'], () => null, (id) => affected.has(id));
    expect(plans.get('site-1')).toEqual({
      _schema_version: '1.0.0', site_id: 'site-1', header_behaviour: 'pinned', mobile_menu: 'drawer'
    });
  });

  test('peer set exceeding a header quota halts CHROME_MIX_IMPOSSIBLE naming value, quota and peers', () => {
    const peers = (siteId: string): ChromePlan | null =>
      ({ _schema_version: '1.0.0', site_id: siteId, header_behaviour: 'static', mobile_menu: 'drawer' });
    try {
      planChrome('net-x', ['affected-1', 'peer-a', 'peer-b'], peers, (id) => id === 'affected-1');
      expect.unreachable('expected halt');
    } catch (error) {
      expect(error).toBeInstanceOf(ChromePlanHalt);
      const halt = error as ChromePlanHalt;
      expect(halt.code).toBe('CHROME_MIX_IMPOSSIBLE');
      expect(halt.message).toContain('header_behaviour static');
      expect(halt.message).toContain('quota 1');
      expect(halt.message).toContain('peer-a');
      expect(halt.message).toContain('peer-b');
    }
  });

  test('peer set exceeding a menu quota halts CHROME_MIX_IMPOSSIBLE', () => {
    const headers: Record<string, ChromePlan['header_behaviour']> = {
      'peer-a': 'pinned', 'peer-b': 'pinned', 'peer-c': 'static'
    };
    const peers = (siteId: string): ChromePlan | null =>
      ({ _schema_version: '1.0.0', site_id: siteId, header_behaviour: headers[siteId] as ChromePlan['header_behaviour'], mobile_menu: 'sheet' });
    try {
      planChrome('net-y', ['peer-a', 'peer-b', 'peer-c', 'affected-1'], peers, (id) => id === 'affected-1');
      expect.unreachable('expected halt');
    } catch (error) {
      const halt = error as ChromePlanHalt;
      expect(halt.code).toBe('CHROME_MIX_IMPOSSIBLE');
      expect(halt.message).toContain('mobile_menu sheet');
      expect(halt.message).toContain('quota 1');
      expect(halt.message).toContain('peer-a');
      expect(halt.message).toContain('peer-b');
      expect(halt.message).toContain('peer-c');
    }
  });
});

describe('planChrome determinism', () => {
  test('two runs on identical inputs return identical plans', () => {
    const sites = [...ids(8), 'peer-1', 'peer-2'];
    const affected = new Set(ids(8));
    const peerMap = new Map<string, ChromePlan>([
      ['peer-1', { _schema_version: '1.0.0', site_id: 'peer-1', header_behaviour: 'static', mobile_menu: 'sheet' }],
      ['peer-2', { _schema_version: '1.0.0', site_id: 'peer-2', header_behaviour: 'pinned', mobile_menu: 'drawer' }]
    ]);
    const run = (): ChromePlan[] =>
      [...planChrome('net', sites, (id) => peerMap.get(id) ?? null, (id) => affected.has(id)).values()];
    expect(run()).toEqual(run());
  });
});
