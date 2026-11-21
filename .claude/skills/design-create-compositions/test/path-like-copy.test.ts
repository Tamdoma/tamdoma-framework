// #749 item 5: a literal prop starting with "..." is copy, not a declared
// reference — looksLikeRef takes /^(\/|\.\.?\/|#)/ so ellipsis-prefixed prose
// stops emitting unresolved-ref while a real bad relative target still fails.
import { expect, test } from 'bun:test';
import { createRequire } from 'node:module';
import * as path from 'node:path';

const require = createRequire(import.meta.url);
const { checkBinding } = require(path.resolve(
  import.meta.dir,
  '..',
  'scripts',
  'lib',
  'candidate-binding.js'
)) as {
  checkBinding: (
    binding: unknown,
    inventory: unknown,
    componentProps: unknown,
    page: unknown,
    producerOrOptions?: unknown
  ) => Array<{ rule: string; target: string }>;
};

const inventory = { sources: [], units: [], relations: [] };
const page = { slug: 'page1', routes: ['/page1/'] };

const binding = (quote: string) => ({
  consumer_id: 'trust',
  sources: [],
  component: 'comp-section-trust',
  props: { quote: { literal: quote } },
  shown: [],
});

test('literal starting with "..." is not a reference', () => {
  const findings = checkBinding(
    binding('...the porch beam took three days'),
    inventory,
    {},
    page
  );
  expect(findings).toEqual([]);
});

test('bad relative target still fails as unresolved-ref', () => {
  const findings = checkBinding(
    binding('./missing'),
    inventory,
    {},
    page
  );
  expect(findings).toContainEqual(
    expect.objectContaining({ rule: 'unresolved-ref', target: 'quote=./missing' })
  );
});
