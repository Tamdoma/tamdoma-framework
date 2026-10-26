// editorial-direction criteria 4, 5 and 6: the page-kind subroutines stop
// prescribing part order, the topic_hub glossary, a closing heading and
// sitemap presentation order while keeping required coverage tokens; home
// and about forbid the site describing itself; the same PART_LABELS the
// assembly part_label_heading check reads names the sections each file lists.

import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PART_LABELS } from '../scripts/page-kind-parts';
import { DIRECTION_SCHEMA } from '../scripts/editorial-direction';

const SKILLS = path.resolve(__dirname, '../../..') + '/skills';
const TARGETED = 'write-satellite-content/subroutines/targeted';
const read = (rel: string): string => fs.readFileSync(path.join(SKILLS, rel), 'utf8');

const KIND_FILES: { kind: string; file: string }[] = Object.keys(PART_LABELS).map((kind) => ({
  kind,
  file: TARGETED + '/page-kind-' + kind + '.md'
}));

// Wording that prescribes order or fixed presentation, banned by criterion 4.
const ORDER_PRESCRIPTIONS: RegExp[] = [
  /use this part order/i,
  /output structure:/i,
  /exist(s)? in order/i,
  /present in order/i,
  /in sitemap order/i,
  /sitemap presentation order/i
];

// Coverage tokens every file must still state. Sentinels, dilutor counts and
// supplied-fact limits are binding by the design's outline-source decision.
const REQUIRED_TOKENS = ['required_sections', 'dilutor_link_count', '[[BODY_LINK_HOST]]'];

describe('page-kind files keep coverage, drop order prescription', () => {
  for (const { kind, file } of KIND_FILES) {
    test(path.basename(file) + ' names its coverage, never its order', () => {
      const text = read(file);
      for (const token of REQUIRED_TOKENS) {
        expect(text.includes(token), file + ' missing coverage token ' + token).toBe(true);
      }
      for (const rule of ORDER_PRESCRIPTIONS) {
        expect(rule.test(text), file + ' still prescribes order: ' + rule.source).toBe(false);
      }
    });
  }

  test('topic_hub keeps child coverage and drops the mandated glossary and sitemap order', () => {
    const hub = read(TARGETED + '/page-kind-topic_hub.md');
    const cluster = read(TARGETED + '/page-kind-topic_cluster.md');
    for (const [name, text] of [['topic_hub', hub], ['topic_cluster', cluster]] as const) {
      expect(text, name + ' must still bind children to the brief').toMatch(/the brief'?s? `?children\[\]`?/);
      expect(text, name + ' must not order children by the sitemap').not.toMatch(/sitemap order|in sitemap order/i);
    }
    expect(hub).not.toMatch(/mandatory glossary|must (include|carry) (a |the )?glossary|always (include|carry) (a |the )?glossary/i);
  });

  test('home and about forbid the page opening with the site describing itself', () => {
    for (const file of ['page-kind-home.md', 'page-kind-about.md']) {
      const text = read(TARGETED + '/' + file);
      expect(text, file + ' must still name site_reason').toContain('site_reason');
      expect(text, file + ' must forbid the self-descriptive opening').toMatch(/never open|never (start|begin) (with|by) (the site|this site|describing)/i);
    }
  });
});

describe('the instructions and the gate read the one direction schema module', () => {
  test('prep.md writes the file the schema accepts', () => {
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    expect(prep).toContain('editorial-direction.json');
    expect(prep).toContain('check-editorial-direction.ts');
    expect(prep).toMatch(/read-only/i);
    const directionKeys = Object.keys(DIRECTION_SCHEMA.properties ?? {});
    for (const key of ['reader_purpose', 'required_facts', 'section_intents', 'site_id']) {
      expect(directionKeys, 'schema must carry ' + key).toContain(key);
      expect(prep, 'prep.md must name ' + key).toContain(key);
    }
  });

  test('page-kind files splice direction and the brief voice fields', () => {
    const quickref = read('write-satellite-content/kit/quickref.md');
    const brief = quickref.slice(quickref.indexOf('## Writing brief'));
    for (const field of ['direction', 'tone_of_voice', 'temperament', 'writing_instructions', 'voice_seed']) {
      expect(brief, 'quickref Writing brief must name ' + field).toContain(field);
    }
    for (const { file } of KIND_FILES) {
      const text = read(file);
      expect(text, file + ' must splice direction.section_intents').toContain('direction.');
    }
  });

  test('the part-label list the docs read is the one assembly enforces', () => {
    for (const { kind, file } of KIND_FILES) {
      const text = read(file);
      const labels = PART_LABELS[kind as keyof typeof PART_LABELS];
      expect(labels, kind + ' needs a label list').toBeDefined();
      for (const label of [...labels.required, ...labels.optional]) {
        expect(text, file + ' must name label ' + label).toContain('`' + label + '`');
      }
    }
  });
});
