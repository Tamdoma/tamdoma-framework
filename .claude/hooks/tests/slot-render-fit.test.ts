import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { makeSizeFitCopy, pinCopyEnv } from './fixtures/size-fit/size-fit-copy';

const copyModule = async <M>(relPath: string): Promise<M> =>
  import(path.join(copyRoot, '.claude', relPath)) as Promise<M>;

let rule: typeof import('../infrastructure/enforcement/rules/handoff-schema')['default'];
let normalizeInvocation: typeof import('../infrastructure/enforcement/normalize')['normalizeInvocation'];
let claimSlotDispatch: typeof import('../infrastructure/hook-state')['claimSlotDispatch'];
let releaseSlotDispatch: typeof import('../infrastructure/hook-state')['releaseSlotDispatch'];
let resolveDispatchIdentity: typeof import('../infrastructure/hook-state')['resolveDispatchIdentity'];
let setTestSpecRoot: typeof import('../infrastructure/paths')['setTestSpecRoot'];
let resetTestSpecRoot: typeof import('../infrastructure/paths')['resetTestSpecRoot'];
let buildContext: typeof import('../../skills/_shared/scripts/context-build')['buildContext'];
let buildSlotRender: typeof import('../../skills/_shared/scripts/context-build')['buildSlotRender'];
let PAGE_COUNT: typeof import('../../skills/_shared/scripts/context-pages')['PAGE_COUNT'];
let pageBodies: typeof import('../../skills/_shared/scripts/context-pages')['pageBodies'];

let copyRoot: string;
let cleanup: () => void;
let restoreEnv: () => void;
let specRoot: string;

beforeAll(async () => {
  const copy = makeSizeFitCopy();
  copyRoot = copy.copyRoot;
  cleanup = copy.cleanup;
  specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-render-fit-'));
  restoreEnv = pinCopyEnv(copyRoot, specRoot);
  rule = (await copyModule<typeof import('../infrastructure/enforcement/rules/handoff-schema')>(
    path.join('hooks', 'infrastructure', 'enforcement', 'rules', 'handoff-schema.ts'),
  )).default;
  normalizeInvocation = (await copyModule<typeof import('../infrastructure/enforcement/normalize')>(
    path.join('hooks', 'infrastructure', 'enforcement', 'normalize.ts'),
  )).normalizeInvocation;
  const hookState = await copyModule<typeof import('../infrastructure/hook-state')>(
    path.join('hooks', 'infrastructure', 'hook-state.ts'),
  );
  claimSlotDispatch = hookState.claimSlotDispatch;
  releaseSlotDispatch = hookState.releaseSlotDispatch;
  resolveDispatchIdentity = hookState.resolveDispatchIdentity;
  const paths = await copyModule<typeof import('../infrastructure/paths')>(
    path.join('hooks', 'infrastructure', 'paths.ts'),
  );
  setTestSpecRoot = paths.setTestSpecRoot;
  resetTestSpecRoot = paths.resetTestSpecRoot;
  const contextBuild = await copyModule<typeof import('../../skills/_shared/scripts/context-build')>(
    path.join('skills', '_shared', 'scripts', 'context-build.ts'),
  );
  buildContext = contextBuild.buildContext;
  buildSlotRender = contextBuild.buildSlotRender;
  const contextPages = await copyModule<typeof import('../../skills/_shared/scripts/context-pages')>(
    path.join('skills', '_shared', 'scripts', 'context-pages.ts'),
  );
  PAGE_COUNT = contextPages.PAGE_COUNT;
  pageBodies = contextPages.pageBodies;
  setTestSpecRoot(specRoot);
});

test('claimed slot refuses a render over ten pages even when worker context fits', () => {
  const slot: string = 'meta-batch-slot-1';
  const worker: string = 'size-fit-batch';
  const session: string = 'slot-render-fit';
  const spec: string = path.join(specRoot, 'spec.md');
  const handoffPath: string = path.join(specRoot, 'handoff.json');
  fs.writeFileSync(spec, '# spec\n');
  const items: { unit_id: string; unit_type: string; spec_path: string }[] = [];
  const handoff = {
    $schema: 'handoff-v1', id: 'slot-render-fit', skill: worker, mode: 'direct',
    inputs: { business_data_path: '.spec/shared/business/' },
    outputs: { log_path: '/.spec/fit/log.md', deliverable_dir: '/.spec/fit/d' },
    work: { items }, user_confirmation: { proceed: true },
  };
  for (let n: number = 1; n <= 2000; n++) {
    items.push({ unit_id: 'u' + n, unit_type: 'service-page', spec_path: spec });
    fs.writeFileSync(handoffPath, JSON.stringify(handoff, null, 2));
    const context = buildContext({ skillName: worker, handoffPath: '/.spec/handoff.json' });
    const render = buildSlotRender(slot, '/.spec/handoff.json');
    if (context.status === 'fail') throw new Error(context.reason);
    if (render.status === 'fail') throw new Error(render.reason);
    const contextCut = pageBodies(context.text);
    const renderCut = pageBodies(render.text);
    if (contextCut.status === 'fail' || renderCut.status === 'fail') throw new Error('fixture line exceeds page budget');
    if (renderCut.bodies.length <= PAGE_COUNT) continue;
    expect(renderCut.bodies.length).toBeGreaterThan(PAGE_COUNT);
    expect(contextCut.bodies.length).toBeLessThanOrEqual(PAGE_COUNT);
    console.log('slot render crossed the page limit at item', n);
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
  throw new Error('size-fit-batch fixture never crossed the slot render limit');
});

afterAll(() => {
  restoreEnv();
  resetTestSpecRoot();
  cleanup();
  fs.rmSync(specRoot, { recursive: true, force: true });
});
