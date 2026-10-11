import { expect, test } from 'bun:test';
import { decideSpecPath } from '../validation/validate-spec-path';

test('forms-declaration can write the canonical offer registry', () => {
  for (const workspace of ['website', 'landing-pages']) {
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/offers.yaml', workspace).allowed).toBe(true);
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/arbitrary.yaml', workspace).allowed).toBe(false);
    expect(decideSpecPath('.spec/workspaces/' + workspace + '/deliverables/development/offers.yaml/extra', workspace).allowed).toBe(false);
  }
});
