import { expect, test } from 'bun:test';
import fixture from '../../skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/probe-map-drawer.json';
import { runMotionProbe } from '../../skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs';

type LoadState = 'initial' | 'reduced_motion' | 'js_off';
interface UnmappedItem {
  status: string;
  status_reason?: string;
  wait_ms: number;
  loads: Partial<Record<LoadState | `${LoadState}_reason`, string>>;
}
interface MotionRecord { items: UnmappedItem[] }

test('unmapped motion requirements explain every unknown load state', async (): Promise<void> => {
  const map: typeof fixture = { ...fixture, items: fixture.items.filter((item) => item.unmapped === true) };
  const record: MotionRecord = await runMotionProbe(null, 'unused', map);
  const item: UnmappedItem = record.items[0];
  const message: string = JSON.stringify(record);
  expect(item.status, message).toBe('unknown');
  expect(item.status_reason, message).toBe('unmapped');
  expect(item.wait_ms, message).toBe(0);
  const states: readonly LoadState[] = ['initial', 'reduced_motion', 'js_off'];
  for (const state of states) {
    expect(item.loads[state], message).toBe('unknown');
    const reason: string = item.loads[`${state}_reason`] ?? '';
    expect(reason, message).toEqual(expect.any(String));
    expect(reason.length, message).toBeGreaterThan(0);
  }
});
