/**
 * heading-only-ref leaf: the shared binding resolver honours the explicit
 * heading-only ref form `<source>#<slug>@heading` — the heading unit alone,
 * never its nested content — on every consumer path: checkBinding's own
 * resolution loop, resolvePropValues, and the N:1 slice check.
 *
 * Cases use in-test markdown inventories like the composition-spine stage-5
 * blocks; the Gate 12/13 boundary case runs the real
 * check-candidate-bindings.js CLI over a tmpdir mini-fixture.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';
import bindingResolution from '../../skills/_shared/libraries/binding-resolution/index.js';

const { buildInventory, checkBinding, resolvePropValues } = candidateBinding as {
  buildInventory: (sources: { id: string; markdown: string; landingCopy?: boolean }[]) => {
    units: { id: string; kind: string; source_ref: string; localId?: string; slug?: string; level?: number; role?: string; text?: string; container?: string }[];
    relations: { kind: string; from: string; to: string }[];
    sources: string[];
  };
  checkBinding: (
    binding: Record<string, unknown>,
    inventory: { units: unknown[] },
    componentProps: Record<string, unknown>,
    page: { slug: string; routes: string[] },
    options: { producer?: string; siblings?: Record<string, unknown>[] },
  ) => { page: string; consumerId: string; target: string; rule: string; producer: string }[];
  resolvePropValues: (
    binding: Record<string, unknown>,
    inventory: { units: unknown[] },
    componentProps: Record<string, unknown>,
  ) => { values: Record<string, any>; units: Record<string, any> };
};

const { parseRef, resolveRefTargets } = bindingResolution as {
  parseRef: (ref: string) => { source: string; frag: string | null; headingOnly?: boolean };
  resolveRefTargets: (
    ref: string,
    inventory: { units: { id: string; kind: string; source_ref: string }[] },
  ) => { units: { id: string }[]; missing: boolean };
};

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const PRODUCER: string = 'design-create-compositions';
const PAGE: { slug: string; routes: string[] } = { slug: 'service-a', routes: ['/service-a/'] };

const STEPS_MD: string = '## How It Works\n\n1. Call the crew\n2. Clear the line\n3. Test the flow';

function stepsInventory() {
  return buildInventory([{ id: 'steps', markdown: STEPS_MD }]);
}

function headingStepsBinding(source: string = 'steps') {
  return {
    consumer_id: 'process',
    sources: [source],
    component: 'comp-section-steps',
    props: {
      heading: { ref: source + '#how-it-works@heading' },
      steps: { ref: source + '#how-it-works' },
    },
    shown: ['heading', 'steps'],
  };
}

describe('heading-only ref form', () => {
  test('parseRef strips one trailing @heading and keeps every other frag byte', () => {
    expect(parseRef('steps#how-it-works@heading')).toEqual({
      source: 'steps', frag: 'how-it-works', headingOnly: true,
    });
    expect(parseRef('steps#how-it-works@other')).toEqual({
      source: 'steps', frag: 'how-it-works@other',
    });
    expect(parseRef('steps@heading')).toEqual({ source: 'steps@heading', frag: null });
    expect(parseRef('steps#slug@heading@heading')).toEqual({
      source: 'steps', frag: 'slug@heading', headingOnly: true,
    });
  });

  test('a heading-only heading prop plus a steps prop over the same section passes with heading text alone', () => {
    const inventory = stepsInventory();
    const binding = headingStepsBinding();
    const findings = checkBinding(binding, inventory,
      { heading: { shape: 'scalar' }, steps: { shape: 'array' } }, PAGE,
      { producer: PRODUCER, siblings: [] });
    expect(findings, JSON.stringify(findings)).toEqual([]);
    const resolved = resolvePropValues(binding, inventory,
      { heading: { shape: 'scalar' }, steps: { shape: 'array' } });
    expect(resolved.values.heading).toBe('How It Works');
  });

  test('heading-only ref inside an ordered ref list claims only the heading', () => {
    const inventory = stepsInventory();
    const resolved = resolveRefTargets('steps#how-it-works@heading', inventory);
    expect(resolved.missing).toBe(false);
    expect(resolved.units.map((unit) => unit.id)).toEqual(['steps#how-it-works']);
    const binding = {
      consumer_id: 'process',
      sources: ['steps'],
      component: 'comp-section-steps',
      props: {
        title: { ref: ['steps#how-it-works@heading', 'steps#how-it-works'] },
      },
      shown: ['title'],
    };
    const findings = checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [] });
    expect(findings, JSON.stringify(findings)).toEqual([]);
    const { values } = resolvePropValues(binding, inventory, {});
    expect(values.title).toBe('How It Works\nCall the crew\nClear the line\nTest the flow');
  });

  test('Gate 12/13 CLI accepts the heading-only binding and reports no findings', () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'heading-only-gate-'));
    try {
      fs.mkdirSync(path.join(root, 'writer'), { recursive: true });
      fs.writeFileSync(path.join(root, 'writer', 'service-a.md'),
        '---\nslug: service-a\nroute: /service-a/\n---\n\n# Service A\n\n' +
        '<!-- section: process -->\n\n' + STEPS_MD + '\n\n<!-- /section -->\n');
      fs.mkdirSync(path.join(root, 'components'), { recursive: true });
      fs.writeFileSync(path.join(root, 'components', 'SectionSteps.astro'),
        'interface Props { heading: string; steps: string[]; }');
      fs.writeFileSync(path.join(root, 'component-map.json'), JSON.stringify({
        components: {
          'comp-section-steps': { astroComponent: 'components/SectionSteps.astro', status: 'matched' },
        },
      }));
      fs.writeFileSync(path.join(root, 'composition.json'), JSON.stringify({
        $schema: 'composition-v1',
        page: '/service-a/',
        sections: [{
          order: 1,
          component: 'comp-section-steps',
          content_source: 'process',
          shape: 'process-steps',
          binding: headingStepsBinding('process'),
        }],
      }));
      const args: string[] = [
        path.join(ROOT, '.claude', 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        path.join(root, 'composition.json'),
        path.join(root, 'writer'),
        path.join(root, 'component-map.json'),
        root,
        '-',
        '--component-root', root,
      ];
      const gate12 = spawnSync('bun', args, { cwd: ROOT, encoding: 'utf8' });
      expect(gate12.status, gate12.stderr + gate12.stdout).toBe(0);
      const gate13 = spawnSync('bun', [...args, '--phone', '555-010-0100'],
        { cwd: ROOT, encoding: 'utf8' });
      expect(gate13.status, gate13.stderr + gate13.stdout).toBe(0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('plain refs keep their slice meaning', () => {
  test('plain heading ref still expands to the section slice and joins heading + steps', () => {
    const inventory = stepsInventory();
    const resolved = resolveRefTargets('steps#how-it-works', inventory);
    expect(resolved.missing).toBe(false);
    expect(resolved.units.map((unit) => unit.id)).toEqual([
      'steps#how-it-works', 'steps#ordered-step-1', 'steps#ordered-step-2', 'steps#ordered-step-3',
    ]);
    const binding = {
      consumer_id: 'process', sources: ['steps'], component: 'Steps',
      props: { blocks: { ref: 'steps#how-it-works' } }, shown: ['blocks'],
    };
    const { values } = resolvePropValues(binding, inventory, {});
    expect(values.blocks).toBe('How It Works\nCall the crew\nClear the line\nTest the flow');
    expect(checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [] })).toEqual([]);
  });

  test('label-role headings still parse, claim and resolve through a plain ref', () => {
    const inventory = buildInventory([{
      id: 'landing-page',
      markdown: '# Landing Page Copy: Offer\n\n## Hero Section\n\nHook line one.\n\n## Proof Section\n\nProof body.',
      landingCopy: true,
    }]);
    const hero = inventory.units.find((unit) => unit.id === 'landing-page#hero-section');
    expect(hero).toBeDefined();
    expect(hero?.role).toBe('label');
    const resolved = resolveRefTargets('landing-page#hero-section', inventory);
    expect(resolved.units.map((unit) => unit.id)).toEqual([
      'landing-page#hero-section', 'landing-page#paragraph-1',
    ]);
    const binding = {
      consumer_id: 'hero', sources: ['landing-page'], component: 'Hero',
      props: { copy: { ref: ['landing-page#hero-section', 'landing-page#proof-section'] } },
      shown: ['copy'],
    };
    expect(checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [] })).toEqual([]);
  });

  test('a bare source ref still claims every unit of the source', () => {
    const inventory = stepsInventory();
    const resolved = resolveRefTargets('steps', inventory);
    expect(resolved.missing).toBe(false);
    expect(resolved.units.map((unit) => unit.id)).toEqual([
      'steps#how-it-works', 'steps#ordered-step-1', 'steps#ordered-step-2', 'steps#ordered-step-3',
    ]);
  });
});

describe('heading-only ref guards', () => {
  test('a heading-only ref to a non-heading fails as an unresolved ref', () => {
    const inventory = stepsInventory();
    const binding = {
      consumer_id: 'process', sources: ['steps'], component: 'Steps',
      props: { heading: { ref: 'steps#ordered-step-1@heading' },
        steps: { ref: 'steps#how-it-works' } },
      shown: ['heading', 'steps'],
    };
    const findings = checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [] });
    expect(findings.some((finding) =>
      finding.rule === 'unresolved-ref' && finding.target === 'steps#ordered-step-1@heading')).toBe(true);
  });

  test('a heading-only ref matching more than one heading fails as an unresolved ref', () => {
    const inventory = buildInventory([{
      id: 'doc',
      markdown: '## How It Works\n\nBody one.\n\n## How It Works\n\nBody two.',
    }]);
    const binding = {
      consumer_id: 'doc', sources: ['doc'], component: 'Doc',
      props: { heading: { ref: 'doc#how-it-works@heading' } },
      shown: ['heading'],
    };
    const findings = checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [] });
    expect(findings.some((finding) =>
      finding.rule === 'unresolved-ref' && finding.target === 'doc#how-it-works@heading')).toBe(true);
  });

  test('Gate 12 CLI refuses two writer sections resolving to one consumer ID with id-collision', () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-consumer-collision-'));
    try {
      fs.mkdirSync(path.join(root, 'writer'), { recursive: true });
      fs.writeFileSync(path.join(root, 'writer', 'home.md'),
        '---\nslug: home\nroute: /\n---\n\n' +
        '<!-- section: hub -->\n\n### Alpha\n\nA body.\n\n### Beta\n\nB body.\n\n<!-- /section -->\n');
      fs.writeFileSync(path.join(root, 'component-map.json'), JSON.stringify({
        components: { 'comp-section-content': {} },
      }));
      const section = (order: number, ref: string): Record<string, unknown> => ({
        order,
        component: 'comp-section-content',
        shape: 'body-prose',
        content_source: 'hub',
        binding: {
          consumer_id: 'hub',
          component: 'comp-section-content',
          sources: ['hub'],
          props: { items: { ref } },
          shown: ['items'],
        },
      });
      fs.writeFileSync(path.join(root, 'composition.json'), JSON.stringify({
        $schema: 'composition-v1',
        pageType: 'CUSTOM',
        page: '/',
        slug: 'home',
        sections: [section(1, 'hub#alpha'), section(2, 'hub#beta')],
      }));
      const gate = spawnSync('bun', [
        path.join(ROOT, '.claude', 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        path.join(root, 'composition.json'),
        path.join(root, 'writer'),
        path.join(root, 'component-map.json'),
        root,
        '-',
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(gate.status, gate.stderr + gate.stdout).toBe(1);
      expect(gate.stdout + gate.stderr).toContain('id-collision');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('a heading-only ref to a unique H2 on a shared source passes the N:1 check', () => {
    const inventory = buildInventory([{
      id: 'shared',
      markdown: '## How It Works\n\nIntro line.\n\n### Slice One\n\nSlice body.\n\n### Slice Two\n\nOther body.',
    }]);
    const sibling = {
      consumer_id: 'slice-two', sources: ['shared'], component: 'Slice',
      props: { body: { ref: 'shared#slice-two' } }, shown: ['body'],
    };
    const binding = {
      consumer_id: 'process', sources: ['shared'], component: 'Steps',
      props: {
        heading: { ref: 'shared#how-it-works@heading' },
        body: { ref: 'shared#slice-one' },
      },
      shown: ['heading', 'body'],
    };
    const findings = checkBinding(binding, inventory, {}, PAGE,
      { producer: PRODUCER, siblings: [sibling] });
    expect(findings.filter((finding) =>
      finding.rule === 'n1-unresolved' || finding.rule === 'unresolved-ref'),
      JSON.stringify(findings)).toEqual([]);
  });
});
