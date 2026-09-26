import { describe, expect, test } from 'bun:test';
import { classifySpecBashMutation } from '../validation/classify-spec-bash-mutation';

describe('classifySpecBashMutation scan spans', () => {
  test('substitutions with inner separators and guarded paths classify without throwing', () => {
    for (const command of [
      'comm <(ls | sort) && ls .spec/x',
      'diff <(cat .spec/workspaces/website/deliverables/a.md; echo x) <(echo y)',
      'echo $(cat .spec/workspaces/website/deliverables/a.md; echo x)'
    ]) {
      const result = classifySpecBashMutation(command, 'website', null);
      expect(typeof result.allowed, `Expected a result object for: ${command}`).toBe('boolean');
    }
  });

  test('nested substitution does not bypass a guarded write', () => {
    const result = classifySpecBashMutation(
      'comm <(ls | sort) && echo x > .spec/workspaces/website/deliverables/x.md',
      'website',
      null
    );
    expect(result.allowed, 'Expected guarded deliverables write to be blocked').toBe(false);
  });

  test('nested-interpreter block verdict is unchanged', () => {
    const result = classifySpecBashMutation(
      'cat .spec/x | python3 -c "import sys"',
      'website',
      null
    );
    expect(!result.allowed && result.code === 'spec-bash-write-unresolved', 'Expected spec-bash-write-unresolved').toBe(true);
  });
});
