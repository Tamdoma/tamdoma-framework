import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import rule from '../infrastructure/enforcement/rules/handoff-schema';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import { claimSlotDispatch, releaseSlotDispatch, resolveDispatchIdentity } from '../infrastructure/hook-state';
import { resetTestSpecRoot, setTestSpecRoot } from '../infrastructure/paths';
import { buildContext, buildSlotRender } from '../../skills/_shared/scripts/context-build';
import { PAGE_COUNT, pageBodies } from '../../skills/_shared/scripts/context-pages';

const fixtureRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-render-fit-'));
setTestSpecRoot(fixtureRoot);

test('claimed slot refuses a render over ten pages even when worker context fits', () => {
  const slot: string = 'meta-batch-slot-1';
  const worker: string = 'write-batch';
  const session: string = 'slot-render-fit';
  const spec: string = path.join(fixtureRoot, 'spec.md');
  const handoffPath: string = path.join(fixtureRoot, 'handoff.json');
  fs.writeFileSync(spec, '# spec\n');
  const items: { unit_id: string; unit_type: string; spec_path: string }[] = [];
  const handoff = {
    $schema: 'handoff-v1', id: 'slot-render-fit', skill: worker, mode: 'direct',
    inputs: { business_data_path: '.spec/shared/business/' },
    outputs: { log_path: '/.spec/fit/log.md', deliverable_dir: '/.spec/fit/d' },
    work: { items }, user_confirmation: { proceed: true },
  };
  for (let n: number = 1; n <= 2000; n++) {
    items.push({ unit_id: 'u' + n, unit_type: 'buying-guide', spec_path: spec });
    fs.writeFileSync(handoffPath, JSON.stringify(handoff, null, 2));
    const context = buildContext({ skillName: worker, handoffPath: '/.spec/handoff.json' });
    const render = buildSlotRender(slot, '/.spec/handoff.json');
    if (context.status === 'fail') throw new Error(context.reason);
    if (render.status === 'fail') throw new Error(render.reason);
    const contextCut = pageBodies(context.text);
    const renderCut = pageBodies(render.text);
    if (contextCut.status === 'fail' || renderCut.status === 'fail') throw new Error('fixture line exceeds page budget');
    if (renderCut.bodies.length <= PAGE_COUNT) continue;
    expect(contextCut.bodies.length).toBeLessThanOrEqual(PAGE_COUNT);
    claimSlotDispatch({ session_id: session, slot, worker, handoff_path: handoffPath });
    try {
      expect(resolveDispatchIdentity(session, slot)).toBe(worker);
      const invocation = normalizeInvocation('Skill', { skill: slot, args: '/.spec/handoff.json' });
      const result = rule.run(invocation, { phase: 'pre', sessionId: session });
      expect(result.blocks.some((block) => block.message.includes('reason=context-over-limit'))).toBe(true);
      return;
    } finally {
      releaseSlotDispatch(session, slot);
    }
  }
  throw new Error('real write-batch fixture never crossed the slot render limit');
});

afterAll(() => {
  resetTestSpecRoot();
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});
