import { expect, test } from 'bun:test';
import { PREFIX_TO_CATEGORY } from '../infrastructure/skill-registry';
import { decideSpecPath } from '../validation/validate-spec-path';

const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));

test('forms-declaration can write the canonical offer registry', () => {
  for (const workspace of ['website', 'landing-pages']) {
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/offers.yaml', workspace, LOG_CATEGORIES).allowed).toBe(true);
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/arbitrary.yaml', workspace, LOG_CATEGORIES).allowed).toBe(false);
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/offers.yaml/extra', workspace, LOG_CATEGORIES).allowed).toBe(false);
  }
});
