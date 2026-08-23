import { parseIssuesConfig } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

export function runQualityConfigSelfTests(): void {
  const prefix =
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n';
  assert(parseIssuesConfig(prefix, 'absent-quality.yaml').quality === undefined, 'expected absent quality config');
  assert(
    parseIssuesConfig(`${prefix}quality:\n  analyzed_scopes: [src]\n`, 'quality.yaml').quality?.analyzed_scopes[0] ===
      'src',
    'expected quality scope round-trip'
  );
  for (const fixture of [
    'quality:\n  analyzed_scopes: []\n',
    'quality:\n  analyzed_scopes: [1]\n',
    'quality:\n  analyzed_scopes: [/src]\n',
    'quality:\n  analyzed_scopes: [../src]\n',
    'quality:\n  analyzed_scopes: [src]\n  extra: true\n'
  ]) {
    assertThrowsContaining(() => parseIssuesConfig(`${prefix}${fixture}`, 'invalid-quality.yaml'), ['quality']);
  }
}
