#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { assertThrowsContaining, fixtureConfigYaml } from './fixture-repository';

export function runModelRoleConfigSelfTests(): void {
  const roles = parseIssuesConfig(fixtureConfigYaml, 'roles-config.yaml').roles;
  if (roles === undefined) throw new Error('Expected roles config');
  assert(
    roles.synthesizer.length === 1 && roles.synthesizer[0].model === 'model-s',
    'expected separate synthesizer seat'
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        fixtureConfigYaml.replace(/ {2}synthesizer:\n[^\n]*\n/, '  synthesizer: []\n'),
        'empty-synth.yaml'
      ),
    ['empty-synth.yaml.roles.synthesizer']
  );
  assert(roles.consultant[0]?.runtime === 'claude', 'expected consultant seat runtime');
  assert(roles.implementer[0]?.effort === 'max', 'expected implementer seat effort');
  assert(roles.docs_lens[0]?.pane.create.tab === 'repo', 'expected durable pane recipe');
  assertThrowsContaining(
    () => parseIssuesConfig(fixtureConfigYaml.replace('  docs_lens:\n', '  documentation:\n'), 'bad-role.yaml'),
    ['bad-role.yaml.roles']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(fixtureConfigYaml.replace('      effort: max\n', '      effort: maximum\n'), 'bad-effort.yaml'),
    ['bad-effort.yaml.roles.implementer.0.effort']
  );
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        fixtureConfigYaml.replace(
          '      pane: {agent_kind: pi,',
          '      agent_name: impl\n      pane: {agent_kind: pi,'
        ),
        'stored-name.yaml'
      ),
    ['stored-name.yaml.roles.implementer.0.agent_name']
  );
}
