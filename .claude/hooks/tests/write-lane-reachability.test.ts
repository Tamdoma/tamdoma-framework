
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { WriteLaneContract, WriteLaneEvaluator } from '../validation/validate-write-lane-reachability';
import { afterAll, test, expect } from 'bun:test';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('write-lane-reachability-');
const tempRoot = project.root;
for (const subtree of [['skills'], ['workspaces'], ['schemas'], ['workflow'], ['extensions'], ['browser-packs']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { preWriteValidation } = require('../index') as typeof import('../index');
const {
  getSkillContract,
  getSkillByExactName,
  getSkillByName,
  getSkillRegistry,
  invalidateCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { decideSkillOutputPath } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { TEST_SPEC_ROOT_ENV } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { classifySpecBashMutation } = require('../validation/classify-spec-bash-mutation') as typeof import('../validation/classify-spec-bash-mutation');
const { validateYamlFrontmatter } = require('../validation/validate-yaml-frontmatter') as typeof import('../validation/validate-yaml-frontmatter');
const { validatePlaceholders } = require('../validation/validate-placeholders') as typeof import('../validation/validate-placeholders');
const {
  checkSkillWriteLanes,
  evaluateLiveWriteLaneProbe,
  scanLiveWriteLaneReachability
} = require('../validation/validate-write-lane-reachability') as typeof import('../validation/validate-write-lane-reachability');

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

const RESUME_CONTRACT: WriteLaneContract = {
  name: 'admin-create-resume-state',
  category: 'administration',
  outputType: 'log',
  produces: [
    { key: 'resume_state_path', output_path_pattern: '/.spec/workspaces/[workspace]/orchestrator/resume-state.md' },
    { key: 'workspace_state_path', output_path_pattern: '/.spec/workspaces/[workspace]/orchestrator/state.md' }
  ]
};

const allowEvaluator: WriteLaneEvaluator = () => ({ allowed: true });
const VALID_RESUME_STATE = `---
_schema_version: "1.0.0"
prepared_at: "2026-07-15T10:00:00.000Z"
source_state_evidence: {}
last_green_verdicts: []
next_phase_handoff_path: .spec/workspaces/website/orchestrator/handoffs/next.json
next_phase_handoff_digest: sha256:${'a'.repeat(64)}
next_phase_dispatch_cue: Ask the operator before dispatch.
open_items_register: []
operator_authorizations_carried_forward: []
mini_blueprints_completed: []
---

# Resume State`;
const VALID_WORKSPACE_STATE = `---
_schema_version: "1.1.1"
mode: blueprint
workflow_state: awaiting_operator_resume
phase: parked
active_agent: null
blocked: false
last_updated: "2026-07-15T10:00:00.000Z"
---

# State`;

function heredoc(content: string, target: string): string {
  return `cat <<'EOF' > ${target}\n${content}\nEOF`;
}

const INTERPRETER_HEREDOC_SEPARATOR_COMMANDS = [
  "node <<'NODE'\nrequire('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x');\nNODE",
  "node <<'NODE'\ntrue && require('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x')\nNODE",
  "node <<'NODE'\nfalse || require('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x')\nNODE",
  "node <<'NODE'\nrequire('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x') | 0\nNODE"
];
const INTERPRETER_HEREDOC_OWNER_COMMANDS = [
  "node \\\n <<'NODE'\nrequire('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x');\nNODE",
  "if node <<'NODE'\nrequire('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x');\nNODE\nthen\n  echo done\nfi",
  "cat <<'TXT'\n\"\nTXT\nnode <<'NODE'\nrequire('fs').writeFileSync('.spec/design/homepage/wireframe.md', 'x');\nNODE"
];
const INTERPRETER_HEREDOC_EDGE_COMMANDS = [
  "node <<'FIRST' <<'SECOND'\nconsole.log('safe')\nFIRST\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nSECOND",
  "case \"$x\" in x) node <<'NODE'\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE\n;; esac"
];
const INTERPRETER_HEREDOC_DELIMITER_COMMANDS = [
  "node <<'NODE'\nconsole.log('safe')\n\tNODE\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "node <<'NODE'\nconsole.log('safe')\nNODE \nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "node <<\\NODE\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "node <<N\"O\"'DE'\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "node <<-'NODE'\nconsole.log('safe')\n\tNODE \nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\n\tNODE"
];
const WRAPPED_INTERPRETER_STDIN_COMMANDS = [
  "time node <<'NODE'\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "exec node <<'NODE'\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "printf \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\" | time -p node"
];
const INTERPRETER_HERE_STRING = "node <<< \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"";
const EXPLICIT_STDIN_INTERPRETER_COMMANDS = [
  "node 0<<< \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "node 0<<'NODE'\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE"
];
const NON_STDIN_INTERPRETER_REDIRECTIONS = [
  "node 3<<< \"console.log('.spec/user/notes.md')\"",
  "node 3<<'NODE'\nconsole.log('.spec/user/notes.md')\nNODE",
  "3<<< \"console.log('.spec/user/notes.md')\" node",
  "3<<'NODE' node\nconsole.log('.spec/user/notes.md')\nNODE",
  "{input}<<< \"console.log('.spec/user/notes.md')\" node",
  "2&>/dev/null node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "{sink}&>>/dev/null node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\""
];
const LEADING_REDIRECTION_INTERPRETER_COMMANDS = [
  "0<<< \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\" node",
  "0<<'NODE' node\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "0<<'NODE' \\\n node\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "0<< \\\n'NODE' node\nrequire('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\nNODE",
  "2>/dev/null time -p node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "2>/dev/null time -- node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "&>/dev/null node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "&>>/dev/null node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "{sink}>/dev/null time -p node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\""
];
const BACKGROUND_INTERPRETER_COMMANDS = [
  "echo ok & node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "echo ok & 0<<< \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\" node",
  "echo foo\\\n# & node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "echo foo\\ \\\n# & node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "echo foo\\;\\\n# & node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "echo ok\nnode -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"",
  "echo ok\n0<<< \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\" node",
  "( node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\" )",
  "{ node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"; }",
  "if true; then node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\"; fi",
  "case \"$x\" in x) node -e \"require('fs').writeFileSync('.spec/workspaces/website/orchestrator/foo.md', 'x')\";; esac"
];
const SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER = `cat <<'#' > .spec/orchestrator/state.md
---
${'# '}
_schema_version: "1.1.0"
_created_with: test-write-lane-reachability
last_updated: "2026-07-15T10:00:00.000Z"
workspace: null
---

# State
#`;
const INVALID_SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER = `cat <<'#' > .spec/orchestrator/state.md
---
${'# '}
_schema_version: [
---
#`;
const VALID_ROOT_STATE = `---
_schema_version: "1.1.0"
_created_with: test-write-lane-reachability
last_updated: "2026-07-15T10:00:00.000Z"
workspace: null
---

# State`;
const SCHEMA_EFFECTIVE_STDIN_CASES = [
  {
    command: `cat <<'GOOD' <<'BAD' > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD
---
_schema_version: [
---
BAD`,
    allowed: false,
    code: 'spec-bash-write-blocked',
    message: 'Invalid YAML'
  },
  {
    command: `cat <<'GOOD' < payload.yaml > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: false,
    code: 'spec-bash-write-unresolved',
    message: 'not reconstructable'
  },
  {
    command: `cat < payload.yaml <<'GOOD' > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  },
  {
    command: `cat <<'GOOD' $(cat < payload.yaml) > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  },
  {
    command: `cat <<'GOOD' $((1 < 2)) > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  },
  {
    command: "cat <<'GOOD' `cat < payload.yaml` > .spec/orchestrator/state.md\n" + VALID_ROOT_STATE + '\nGOOD',
    allowed: true,
    code: null,
    message: null
  },
  {
    command: `cat <<'GOOD' <(printf x) > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  },
  {
    command: `cat <<'GOOD' >(cat < payload.yaml) > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  },
  {
    command: `cat <<'GOOD' \${x:-<payload.yaml} > .spec/orchestrator/state.md
${VALID_ROOT_STATE}
GOOD`,
    allowed: true,
    code: null,
    message: null
  }
] as const;
const QUOTED_HEREDOC_LIKE_SCRIPT_ARGUMENT = 'python analyze.py "<<EOF\n.spec/user/data.md\nEOF\n"';
const QUOTED_HERE_STRING_LIKE_SCRIPT_ARGUMENT = 'node analyze.js "<<< .spec/workspaces/website/orchestrator/foo.md"';
const COMMENTED_BACKGROUND_INTERPRETER = 'echo ok # & node -e ".spec/workspaces/website/orchestrator/foo.md"';
const COMMENTED_EVEN_BACKSLASH_INTERPRETER = 'echo foo\\\\\n# & node -e ".spec/workspaces/website/orchestrator/foo.md"';
const COMMENTED_WHITESPACE_CONTINUATION = 'echo ok \\\n# & node -e ".spec/workspaces/website/orchestrator/foo.md"';

console.log('Write Lane Reachability Tests');
console.log('================================');
console.log('');

test('explicit-workspace spec core allows resume and state paths', () => {
  expect(decideSpecPath('.spec/workspaces/website/orchestrator/resume-state.md', 'website').allowed, 'Expected workspace resume-state to allow').toBe(true);
  expect(decideSpecPath('.spec/orchestrator/resume-state.md', 'website').allowed, 'Expected root resume-state to allow').toBe(true);
  expect(decideSpecPath('.spec/workspaces/website/orchestrator/state.md', 'website').allowed, 'Expected workspace state to allow').toBe(true);
  expect(decideSpecPath('.spec/schema.md', 'website').allowed, 'Expected derived blueprint schema to allow').toBe(true);
  expect(decideSpecPath('.spec/shared/infrastructure/partner.yaml', 'website').allowed, 'Expected partner identity to allow').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/foo.md', 'website').allowed, 'Expected unknown orchestrator path to block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/../foo.md', 'website').allowed, 'Expected traversal to block').toBe(true);
});

test('root patch archive exposes only flat patch and placeholder lanes', () => {
  for (const path of ['.spec/patches/local.patch', '.spec/patches/.gitkeep']) {
    const result = decideSpecPath(path, 'website');
    expect(result.allowed && result.advisory === undefined, `Expected root patch lane to allow silently: ${path}`).toBe(true);
  }

  for (const path of ['.spec/patches/nested/local.patch', '.spec/workspaces/website/patches/local.patch']) {
    const result = decideSpecPath(path, 'website');
    expect(!result.allowed && result.message.includes('Malformed framework-owned patches path'), `Expected malformed patch lane to block: ${path}`).toBe(true);
  }

  const legacy = decideSpecPath('.spec/learnings/corrections.md', 'website');
  expect(legacy.allowed && legacy.advisory?.includes('ADVISORY') === true, 'Expected retired learnings path to default-allow with advisory').toBe(true);
});

test('contract-bound log lane allows only exact canonical owner', () => {
  invalidateCache();
  const valid = decideSkillOutputPath(
    '.spec/workspaces/website/logs/administration/admin-create-resume-state/recovery.md',
    'website'
  );
  expect(!valid.blocked, 'Expected canonical resume-state log to allow').toBe(true);
  for (const path of [
    '.spec/workspaces/website/logs/admin/admin-create-resume-state/recovery.md',
    '.spec/workspaces/website/administration/logs/admin-create-resume-state/recovery.md',
    '.spec/workspaces/website/logs/administration/unknown-skill/recovery.md',
    '.spec/workspaces/website/logs/administration/admin-launch-workspace/recovery.md'
  ]) {
    expect(decideSkillOutputPath(path, 'website').blocked, `Expected ${path} to block`).toBe(true);
  }
  expect(getSkillByName('admin-launch-workspace')?.resolvedFromAlias === 'admin-launch-workspace', 'Expected alias-aware lookup fixture').toBe(true);
  expect(getSkillByExactName('admin-launch-workspace') === null, 'Expected exact lookup to reject alias').toBe(true);
});

test('artifact-typed contracts authorize canonical logs while malformed contracts do not', () => {
  const artifact = decideSkillOutputPath(
    '.spec/workspaces/website/logs/architecture/arch-create-ia/run.md',
    'website'
  );
  expect(!artifact.blocked, 'Expected artifact-typed skill canonical log to allow').toBe(true);
  const malformed = decideSkillOutputPath(
    '.spec/workspaces/website/logs/administration/admin-create-resume-state/run.md',
    'website',
    () => null
  );
  expect(malformed.blocked, 'Expected malformed registry entry to block').toBe(true);
  for (const path of [
    '.spec/workspaces/website/deliverables/architecture/arch-create-ia/output.md',
    '.spec/workspaces/website/qa/testing/2026-07-15-run.md',
    '.spec/workspaces/website/browser-automation/runs/run/manifest.json'
  ]) {
    expect(decideSkillOutputPath(path, 'website').blocked, `Expected existing guarded output to remain blocked: ${path}`).toBe(true);
  }
});

test('malformed skill frontmatter cannot grant a log lane', () => {
  const fixtureDir = path.join(tempRoot, '.claude', 'skills', 'test-malformed-log-contract');
  fs.mkdirSync(fixtureDir, { recursive: true });
  fs.writeFileSync(path.join(fixtureDir, 'SKILL.md'), '---\nname: test-malformed-log-contract\noutput-type: log\nbroken: [\n---\n', 'utf8');
  try {
    invalidateCache();
    const skill = getSkillByExactName('test-malformed-log-contract');
    expect(skill?.outputType === null, `Expected malformed fallback outputType null, got ${skill?.outputType}`).toBe(true);
    const result = decideSkillOutputPath(
      '.spec/workspaces/website/logs/testing/test-malformed-log-contract/2026-07-15-run.md',
      'website'
    );
    expect(result.blocked, 'Expected malformed-frontmatter skill path to block').toBe(true);
  } finally {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
    invalidateCache();
  }
});

test('pure checker exposes all four violation codes', () => {
  const unmaterializable = checkSkillWriteLanes([{
    ...RESUME_CONTRACT,
    outputType: null,
    produces: [{ key: 'bad', output_path_pattern: '/.spec/[slug]/file.md' }]
  }], allowEvaluator);
  expect(unmaterializable.violations[0]?.code === 'DECLARATION_UNMATERIALIZABLE', 'Expected unmaterializable declaration').toBe(true);
  const reasons = ['path-rejected', 'direct-log-missing', 'authority-only'] as const;
  const expected = ['PATH_ALLOWLIST_REJECTED', 'DIRECT_LOG_CONTRACT_MISSING', 'AUTHORITY_ONLY_DEAD_END'];
  reasons.forEach((reason, index) => {
    const result = checkSkillWriteLanes(
      [{ ...RESUME_CONTRACT, produces: index === 0 ? RESUME_CONTRACT.produces : null }],
      (probe) => probe.kind === (index === 0 ? 'declared-output' : 'direct-log')
        ? { allowed: false, reason }
        : { allowed: true }
    );
    expect(result.violations.some((entry) => entry.code === expected[index]), `Expected ${expected[index]}`).toBe(true);
  });
});

test('live direct-log evaluator requires both ordered Write decisions', () => {
  const invalidFilename = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/fixture.md',
    contract: RESUME_CONTRACT
  });
  expect(!invalidFilename.allowed && invalidFilename.reason === 'path-rejected', 'Expected spec-path rejection to fail the direct-log probe').toBe(true);

  const invalidContract = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/2026-07-15-fixture.md',
    contract: { ...RESUME_CONTRACT, outputType: 'artifact' }
  });
  expect(invalidContract.allowed, 'Expected artifact-typed contract to pass the direct-log probe').toBe(true);

  const malformedContract = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/2026-07-15-fixture.md',
    contract: { ...RESUME_CONTRACT, outputType: null }
  });
  expect(!malformedContract.allowed && malformedContract.reason === 'direct-log-missing', 'Expected malformed contract to fail the direct-log probe').toBe(true);
});

test('resume-state declaration inventory is complete', () => {
  invalidateCache();
  const contract = getSkillContract('admin-create-resume-state');
  const keys = new Set(contract?.produces?.map((entry) => entry.key) ?? []);
  expect(keys.has('resume_state_path'), 'Expected resume_state_path declaration').toBe(true);
  expect(keys.has('workspace_state_path'), 'Expected workspace_state_path declaration').toBe(true);
});

test('live declaration keys have unique producers', () => {
  invalidateCache();
  const producersByKey = new Map<string, string[]>();
  for (const skill of getSkillRegistry().skills) {
    for (const declaration of skill.produces ?? []) {
      producersByKey.set(declaration.key, [...(producersByKey.get(declaration.key) ?? []), skill.name]);
    }
  }
  const duplicates = [...producersByKey].filter(([, producers]) => producers.length > 1);
  expect(duplicates.length === 0, `Expected unique declaration keys, got ${JSON.stringify(duplicates)}`).toBe(true);
  expect(producersByKey.get('workspace_state_path')?.[0] === 'admin-create-resume-state', 'Expected resume skill to own workspace_state_path').toBe(true);
  expect(producersByKey.get('blueprint_workspace_state_path')?.[0] === 'admin-select-blueprint', 'Expected blueprint skill to own blueprint_workspace_state_path').toBe(true);
});

test('live repository has no unreachable declared write lanes', () => {
  invalidateCache();
  const result = scanLiveWriteLaneReachability();
  expect(result.violations.length === 0, `Expected no live violations, got ${JSON.stringify(result.violations, null, 2)}`).toBe(true);
});

test('mapped schema load failures block with original context', () => {
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    VALID_RESUME_STATE,
    () => { throw new Error('fixture schema read failed'); }
  );
  expect(!result.allowed, 'Expected mapped schema load failure to block').toBe(true);
  expect(result.message.includes('resume-state.schema.yaml'), 'Expected mapped schema name in diagnostic').toBe(true);
  expect(result.message.includes('fixture schema read failed'), 'Expected original schema error in diagnostic').toBe(true);
});

test('unmatched consumer spec paths allow with catalog-derived advisory', () => {
  for (const path of [
    '.spec/design/homepage/wireframe.md',
    '.spec/misc/notes.txt',
    '.spec/designs/anything.md',
    '.spec/workspaces/website/scratch.md'
  ]) {
    const result = decideSpecPath(path, 'website');
    expect(result.allowed, `Expected unmatched consumer path to allow: ${path}`).toBe(true);
    expect(result.advisory?.includes('user/[path]') === true, `Expected user lane advisory: ${path}`).toBe(true);
  }

  const root = decideSpecPath('.spec/design/homepage/wireframe.md', 'website');
  expect(root.advisory?.includes('.spec/[category]/deliverables/') === true, 'Expected relevant root catalog lanes').toBe(true);
  const workspace = decideSpecPath('.spec/workspaces/website/scratch.md', 'website');
  expect(workspace.advisory?.includes('.spec/workspaces/[workspace]/deliverables/') === true, 'Expected workspace catalog lanes').toBe(true);
  expect(workspace.advisory?.includes('.spec/workspaces/website/user/[path]') === true, 'Expected active workspace user recommendation').toBe(true);
  const nearAgent = decideSpecPath('.spec/designs/anything.md', 'website');
  expect(nearAgent.advisory?.includes('Did you mean agent "design"') === true, 'Expected advisory-only agent-distance suggestion').toBe(true);
  expect(decideSpecPath('.spec/schema.md', 'website').advisory === undefined, 'Expected exact structured path to stay silent').toBe(true);
});

test('framework patch documentation stays bound to reachable lanes and snapshot update recovery', () => {
  const factorySkill = fs.readFileSync(
    path.join(sourceRoot, '.claude', 'skills', 'admin-factory-update', 'SKILL.md'),
    'utf8',
  );

  expect(factorySkill.includes('bun run framework:update'), 'Expected factory update entry to name the snapshot command').toBe(true);
  expect(factorySkill.includes('/seed-issue'), 'Expected factory update recovery to name the seed-issue path').toBe(true);
  expect(decideSpecPath('.spec/patches/lowercase-name.patch', 'website').allowed, 'Expected the documented patch lane example to be writable').toBe(true);
  expect(decideSpecPath('.spec/user/framework-patch-bootstrap.patch', 'website').allowed, 'Expected the bootstrap patch to remain writable through the root user lane').toBe(true);
});

test('catalog guidance preserves family-specific gitkeep lanes', () => {
  const rootQa = decideSpecPath('.spec/testing/qa/not-valid.txt', 'website');
  const workspaceQa = decideSpecPath('.spec/workspaces/website/qa/testing/not-valid.txt', 'website');
  const rootDeliverables = decideSpecPath('.spec/testing/deliverables/not-valid.txt', 'website');
  const workspaceDeliverables = decideSpecPath('.spec/workspaces/website/deliverables/testing/not-valid.txt', 'website');
  expect(rootQa.message.includes('.spec/[category]/qa/[skill?]/.gitkeep'), 'Expected root QA gitkeep guidance').toBe(true);
  expect(workspaceQa.message.includes('.spec/workspaces/[workspace]/qa/[category]/[skill?]/.gitkeep'), 'Expected workspace QA gitkeep guidance').toBe(true);
  expect(rootDeliverables.message.includes('.spec/[category]/deliverables/[skill?]/.gitkeep'), 'Expected root deliverables gitkeep guidance').toBe(true);
  expect(workspaceDeliverables.message.includes('.spec/workspaces/[workspace]/deliverables/[category]/[skill?]/.gitkeep'), 'Expected workspace deliverables gitkeep guidance').toBe(true);
  for (const path of [
    '.spec/testing/qa/.gitkeep',
    '.spec/testing/deliverables/.gitkeep',
    '.spec/workspaces/website/qa/testing/.gitkeep',
    '.spec/workspaces/website/deliverables/testing/.gitkeep'
  ]) {
    const result = decideSpecPath(path, 'website');
    expect(result.allowed && result.advisory === undefined, `Expected exact gitkeep lane to allow silently: ${path}`).toBe(true);
  }
});

test('framework-family catalog guidance stays within the requested scope', () => {
  const root = decideSpecPath('.spec/orchestrator/not-valid.md', 'website').message;
  const workspace = decideSpecPath('.spec/workspaces/website/orchestrator/not-valid.md', 'website').message;
  expect(root.includes('  - .spec/orchestrator/(state|decisions).md'), 'Expected root orchestrator guidance').toBe(true);
  expect(!root.includes('.spec/workspaces/[workspace]/orchestrator/'), 'Expected root guidance to omit workspace lanes').toBe(true);
  expect(workspace.includes('  - .spec/workspaces/[workspace]/orchestrator/(state|decisions).md'), 'Expected workspace orchestrator guidance').toBe(true);
  expect(!workspace.includes('  - .spec/orchestrator/'), 'Expected workspace guidance to omit root lanes').toBe(true);
  expect(root.includes('.spec/user/[path]') && workspace.includes('.spec/workspaces/website/user/[path]'), 'Expected scope-specific user recommendations').toBe(true);
});

test('protected spec core blocks every high-confidence class', () => {
  const cases = [
    { path: '.spec/workspaces/website/orchestrator/../foo.md', workspace: 'website' },
    { path: '.spec/workspaces/other-ws/notes.md', workspace: 'website' },
    { path: '.spec/workspaces/any/notes.md', workspace: null },
    { path: '.spec/workspaces/website/orchestrator/foo.md', workspace: 'website' },
    { path: '.spec/browser-automation/foo.md', workspace: 'website' },
    { path: '.spec/data-led-pr-campaign/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/patches/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/shared/infrastructure/partner.yaml', workspace: 'website' },
    { path: '.spec/development/deliverables/x.md', workspace: 'website' },
    { path: '.spec/deliverable/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/development/deliverables/x.md', workspace: 'website' },
    { path: '.spec/not-real/deliverables/example/file.md', workspace: 'website' }
  ];
  for (const fixture of cases) {
    const result = decideSpecPath(fixture.path, fixture.workspace);
    expect(!result.allowed, `Expected protected-core block: ${fixture.path}`).toBe(true);
  }
  expect(decideSpecPath('.spec/deliverable/foo.md', 'website').message.includes('should be "deliverables/"'), 'Expected typo correction on protected-core block').toBe(true);
  expect(decideSpecPath('.spec/workspaces/website/development/deliverables/x.md', 'website').message.includes('deliverables-first layout'), 'Expected workspace-layout correction on protected-core block').toBe(true);
});

test('handoff library sidecars are blocked without opening unrelated markdown writes', () => {
  expect(!decideSpecPath('.spec/orchestrator/handoffs/root.libraries.md', null).allowed, 'Expected root sidecar lane to block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/handoffs/workspace.libraries.md', 'website').allowed, 'Expected workspace sidecar lane to block').toBe(true);
  expect(!decideSpecPath('.spec/orchestrator/handoffs/unrelated.md', null).allowed, 'Expected unrelated root markdown block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/handoffs/unrelated.md', 'website').allowed, 'Expected unrelated workspace markdown block').toBe(true);
});

test('workspace namespace boundaries block directly and through Write and Bash hooks', () => {
  const cases = [
    { path: '.spec/workspaces', workspace: 'website' },
    { path: '.spec/workspaces/', workspace: 'website' },
    { path: '.spec/workspaces/website', workspace: 'website' },
    { path: '.spec/workspaces/other-ws', workspace: 'website' }
  ];
  for (const fixture of cases) {
    expect(!decideSpecPath(fixture.path, fixture.workspace).allowed, `Expected namespace path block: ${fixture.path}`).toBe(true);
    const bash = classifySpecBashMutation(`printf bad > ${fixture.path}`, fixture.workspace, null);
    expect(!bash.allowed && bash.code === 'spec-bash-write-blocked', `Expected namespace Bash block: ${fixture.path}`).toBe(true);
  }

  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\n_schema_version: "1.1.0"\nworkspace: website\n---\n');
  try {
    const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
    for (const fixture of cases) {
      const write = spawnSync('bun', ['.claude/hooks/index.ts'], {
        cwd: sourceRoot,
        input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: fixture.path, content: 'fixture' } }),
        encoding: 'utf8',
        env: environment
      });
      expect(write.status === 2, `Expected spawned Write namespace block: ${fixture.path}`).toBe(true);
      const bash = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
        cwd: sourceRoot,
        input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: `printf bad > ${fixture.path}` } }),
        encoding: 'utf8',
        env: environment
      });
      expect(bash.status === 2, `Expected spawned Bash namespace block: ${fixture.path}`).toBe(true);
    }
  } finally {
    fs.rmSync(statePath, { force: true });
    resetWorkspaceCache();
  }
});

test('pre-write pipeline preserves orchestrator-work gate precedence', () => {
  const result = preWriteValidation('.spec/development/deliverables/x.md', 'fixture');
  expect(!result.allowed, 'Expected guarded deliverable bucket to block').toBe(true);
  expect(result.results[0]?.hook === 'orchestrator-work', 'Expected orchestrator-work to answer before spec-path').toBe(true);
  expect(result.results.length === 1, 'Expected pipeline to stop at the first gate').toBe(true);
});

test('spawned Write and Edit hooks emit structured unmatched-path advisory', () => {
  const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  for (const toolName of ['Write', 'Edit']) {
    const toolInput = toolName === 'Write'
      ? { file_path: '.spec/design/homepage/wireframe.md', content: 'fixture' }
      : { file_path: '.spec/design/homepage/wireframe.md', new_content: 'fixture' };
    const result = spawnSync('bun', ['.claude/hooks/index.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
      encoding: 'utf8',
      env: environment
    });
    expect(result.status === 0, `Expected ${toolName} advisory path to allow: ${result.stderr}`).toBe(true);
    expect(result.stdout.includes('hookSpecificOutput'), `Expected ${toolName} structured hook output`).toBe(true);
    expect(result.stdout.includes('additionalContext'), `Expected ${toolName} advisory additionalContext`).toBe(true);
    expect(result.stdout.includes('systemMessage'), `Expected ${toolName} advisory systemMessage`).toBe(true);
    expect(result.stdout.includes('Unmatched .spec/ path is allowed'), `Expected ${toolName} advisory text`).toBe(true);
  }
});

test('Bash classifier shares protected-core decisions and closes stdin interpreters', () => {
  expect(classifySpecBashMutation('printf done > .spec/design/homepage/wireframe.md', 'website', null).allowed, 'Expected arbitrary literal consumer redirect to allow').toBe(true);
  for (const fixture of [
    { command: 'printf bad > .spec/workspaces/website/orchestrator/../foo.md', workspace: 'website' },
    { command: 'printf bad > .spec/workspaces/other-ws/notes.md', workspace: 'website' },
    { command: 'printf bad > .spec/workspaces/any/notes.md', workspace: null },
    { command: 'printf bad > .spec/workspaces/website/orchestrator/foo.md', workspace: 'website' },
    { command: 'printf bad > .spec/browser-automation/foo.md', workspace: 'website' },
    { command: 'printf bad > .spec/deliverable/foo.md', workspace: 'website' }
  ]) {
    const result = classifySpecBashMutation(fixture.command, fixture.workspace, null);
    expect(!result.allowed && result.code === 'spec-bash-write-blocked', `Expected Bash protected-core block: ${fixture.command}`).toBe(true);
  }

  for (const fixture of [
    { command: 'printf bad > .spec/development/deliverables/x.md', workspace: 'website' },
    { command: 'printf bad > .spec/workspaces/website/development/deliverables/x.md', workspace: 'website' }
  ]) {
    const result = classifySpecBashMutation(fixture.command, fixture.workspace, null);
    expect(!result.allowed && result.code === 'spec-bash-write', `Expected guarded allow-list block: ${fixture.command}`).toBe(true);
  }

  for (const command of [
    "printf \"open('.spec/design/homepage/wireframe.md', 'w')\" | python",
    "printf \"open('.spec/design/homepage/wireframe.md', 'w')\" |& python",
    "python - '.spec/design/homepage/wireframe.md'",
    "python <<'PY'\nopen('.spec/design/homepage/wireframe.md', 'w')\nPY",
    "python <<'123'\nopen('.spec/design/homepage/wireframe.md', 'w')\n123",
    "python <<'EOF-MARK'\nopen('.spec/design/homepage/wireframe.md', 'w')\nEOF-MARK",
    ...INTERPRETER_HEREDOC_SEPARATOR_COMMANDS,
    ...INTERPRETER_HEREDOC_OWNER_COMMANDS,
    ...INTERPRETER_HEREDOC_EDGE_COMMANDS,
    ...INTERPRETER_HEREDOC_DELIMITER_COMMANDS,
    ...WRAPPED_INTERPRETER_STDIN_COMMANDS,
    ...EXPLICIT_STDIN_INTERPRETER_COMMANDS,
    ...LEADING_REDIRECTION_INTERPRETER_COMMANDS,
    ...BACKGROUND_INTERPRETER_COMMANDS,
    INTERPRETER_HERE_STRING
  ]) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(!result.allowed && result.code === 'spec-bash-write-unresolved', `Expected stdin interpreter block: ${command}`).toBe(true);
  }
  expect(classifySpecBashMutation('ls .spec/workspaces/website && printf x | python', 'website', null).allowed, 'Expected unrelated compound-command interpreter to remain allowed').toBe(true);
  expect(classifySpecBashMutation('case "$f" in *.md) echo ok;; esac; echo done >> .spec/user/notes.md', 'website', null).allowed, 'Expected consumer case-statement redirect to classify without crashing').toBe(true);
  const protectedCase = classifySpecBashMutation(
    'case "$f" in *.md) echo ok;; esac; echo done >> .spec/workspaces/website/orchestrator/foo.md',
    'website',
    null
  );
  expect(!protectedCase.allowed && protectedCase.code === 'spec-bash-write-blocked', 'Expected protected-core case-statement redirect to return the path-policy block').toBe(true);
});

test('Bash classifier keeps separators inside $(...) unsplit', () => {
  for (const command of [
    'x=$(ls .spec/foo | wc -l); echo $x',
    'x=$(ls .spec/workspaces/website | wc -l)',
    'x=$(ls .spec/workspaces/website && printf done)',
    'x=$(ls .spec/workspaces/website); echo $x'
  ]) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(result.allowed, `Expected $(...) separator shape to classify without throwing: ${command}`).toBe(true);
  }

  const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  const allowed = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'x=$(ls .spec/workspaces/website | head -5); echo $x' } }),
    encoding: 'utf8',
    env: environment
  });
  expect(allowed.status === 0, `Expected spawned hook to allow $(...) pipe shape: ${allowed.stderr}`).toBe(true);

  const blocked = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'echo $(printf bad > .spec/workspaces/website/orchestrator/state.md)' } }),
    encoding: 'utf8',
    env: environment
  });
  expect(blocked.status === 2, `Expected spawned hook to block $(...) spec write: ${blocked.stderr}`).toBe(true);
  expect(blocked.stderr.includes('spec-bash-write-'), 'Expected spec-bash-write-* diagnostic from spawned hook').toBe(true);
});

test('spawned Bash hook blocks interpreter stdin forms with separators and compound owners', () => {
  for (const command of [
    ...INTERPRETER_HEREDOC_SEPARATOR_COMMANDS,
    ...INTERPRETER_HEREDOC_OWNER_COMMANDS,
    ...INTERPRETER_HEREDOC_EDGE_COMMANDS,
    ...INTERPRETER_HEREDOC_DELIMITER_COMMANDS,
    ...WRAPPED_INTERPRETER_STDIN_COMMANDS,
    ...EXPLICIT_STDIN_INTERPRETER_COMMANDS,
    ...LEADING_REDIRECTION_INTERPRETER_COMMANDS,
    ...BACKGROUND_INTERPRETER_COMMANDS,
    INTERPRETER_HERE_STRING
  ]) {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === 2, `Expected spawned heredoc interpreter block: ${command}`).toBe(true);
    expect(result.stderr.includes('spec-bash-write-unresolved'), `Expected unresolved diagnostic: ${command}`).toBe(true);
  }
}, { timeout: 120000 });

test('schema heredoc pseudo-closers retain following content directly and through the hook', () => {
  expect(classifySpecBashMutation(SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER, 'website', null).allowed, 'Expected schema validation to include the valid content after a pseudo-closer').toBe(true);
  const invalid = classifySpecBashMutation(INVALID_SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER, 'website', null);
  expect(!invalid.allowed && invalid.message?.includes('Invalid YAML') === true, 'Expected invalid YAML after a pseudo-closer to block').toBe(true);
  for (const fixture of [
    { command: SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER, status: 0, message: null },
    { command: INVALID_SCHEMA_HEREDOC_AFTER_PSEUDO_CLOSER, status: 2, message: 'Invalid YAML' }
  ]) {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: fixture.command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === fixture.status, `Expected spawned schema heredoc status ${fixture.status}: ${result.stderr}`).toBe(true);
    if (fixture.message !== null) {
      expect(result.stderr.includes(fixture.message), `Expected spawned schema heredoc message: ${fixture.message}`).toBe(true);
    }
  }
});

test('schema writes validate the final effective stdin redirection', () => {
  for (const fixture of SCHEMA_EFFECTIVE_STDIN_CASES) {
    const result = classifySpecBashMutation(fixture.command, 'website', null);
    expect(result.allowed === fixture.allowed, `Expected effective stdin decision: ${fixture.command}`).toBe(true);
    if (!fixture.allowed) {
      expect(result.code === fixture.code, `Expected effective stdin diagnostic code: ${fixture.code}`).toBe(true);
      expect(result.message?.includes(fixture.message) === true, `Expected effective stdin diagnostic: ${fixture.message}`).toBe(true);
    }
  }
});

test('spawned Bash hook validates the final effective stdin redirection', () => {
  for (const fixture of SCHEMA_EFFECTIVE_STDIN_CASES) {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: fixture.command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === (fixture.allowed ? 0 : 2), `Expected spawned effective stdin status: ${result.stderr}`).toBe(true);
    if (fixture.message !== null) expect(result.stderr.includes(fixture.message), `Expected spawned effective stdin diagnostic: ${fixture.message}`).toBe(true);
  }
});

test('Bash classifier allows canonical resume, state, and handoff writes', () => {
  const commands = [
    heredoc(VALID_RESUME_STATE, '.spec/workspaces/website/orchestrator/resume-state.md'),
    heredoc(VALID_WORKSPACE_STATE, '.spec/workspaces/website/orchestrator/state.md'),
    'cp source.json .spec/workspaces/website/orchestrator/handoffs/copied.json',
    'mv source.json .spec/workspaces/website/orchestrator/handoffs/moved.json',
    'cp -t .spec/workspaces/website/orchestrator/handoffs source.json',
    'cp -t.spec/workspaces/website/orchestrator/handoffs source.json',
    'mv --target-directory=.spec/workspaces/website/orchestrator/handoffs source.json',
    '/bin/cp source.json .spec/workspaces/website/orchestrator/handoffs/path-qualified-copy.json',
    '/bin/mv source.json .spec/workspaces/website/orchestrator/handoffs/path-qualified-move.json',
    '\\cp source.json .spec/workspaces/website/orchestrator/handoffs/shell-escaped-copy.json',
    'FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/handoffs/assigned-copy.json',
    'FOO=1 /bin/mv source.json .spec/workspaces/website/orchestrator/handoffs/assigned-move.json',
    'cp -- --target-directory .spec/workspaces/website/orchestrator/foo.md output.txt',
    'cp -- -t .spec/workspaces/website/orchestrator/foo.md output.txt',
    'mv -- --target-directory=.spec/workspaces/website/orchestrator/foo.md output.txt'
  ];
  for (const command of commands) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(result.allowed, `Expected Bash mutation to allow, got ${JSON.stringify(result)}`).toBe(true);
  }
});

test('Bash classifier blocks invalid, traversal, unresolved, and opaque mutations', () => {
  const commands = [
    'printf bad > .spec/workspaces/website/orchestrator/foo.md',
    'printf bad > .spec/workspaces/website/orchestrator/../foo.md',
    heredoc('---\n_schema_version: "1.0.0"\n---', '.spec/workspaces/website/orchestrator/resume-state.md'),
    'cp source.md .spec/workspaces/website/orchestrator/resume-state.md',
    'printf bad>.spec/workspaces/website/orchestrator/foo.md',
    'printf bad 1>.spec/workspaces/website/orchestrator/foo.md',
    'cp -t .spec/workspaces/website/orchestrator source.json',
    'cp -t.spec/workspaces/website/orchestrator source.json',
    'mv -t.spec/workspaces/website/orchestrator source.json',
    'cp --target-directory .spec/workspaces/website/orchestrator source.json',
    'mv --target-directory=.spec/workspaces/website/orchestrator source.json',
    '/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    '/bin/mv source.json .spec/workspaces/website/orchestrator/foo.md',
    '/usr/bin/tee output.txt .spec/workspaces/website/orchestrator/foo.md <<< bad',
    '/usr/bin/tee .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-first.md .spec/workspaces/website/orchestrator/foo.md <<< bad',
    'tee output.txt < input.txt .spec/workspaces/website/orchestrator/foo.md',
    'printf x | /usr/bin/tee output.txt <<< input .spec/workspaces/website/orchestrator/foo.md',
    'case "$f" in *.md) echo ok;; esac; echo done >> .spec/workspaces/website/orchestrator/foo.md',
    '\\cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'pwsh -Command "Set-Content .spec/workspaces/website/orchestrator/state.md x"',
    'node -e "writeFileSync(\'.spec/workspaces/website/orchestrator/foo.md\', \'x\')"',
    'node -r fs -e "writeFileSync(\'.spec/workspaces/website/orchestrator/foo.md\', \'x\')"',
    'python -u -c "open(\'.spec/workspaces/website/orchestrator/foo.md\', \'w\')"',
    'pwsh -NoProfile -Command "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 /bin/mv source.json .spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 /usr/bin/tee .spec/workspaces/website/orchestrator/foo.md <<< bad',
    'FOO=1 python -c "open(\'.spec/workspaces/website/orchestrator/foo.md\', \'w\')"',
    'FOO="a b" /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    "FOO='a b' python -c \"open('.spec/workspaces/website/orchestrator/foo.md', 'w')\"",
    'FOO=$(echo x) /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'env FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'command /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'echo $(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)',
    'pwsh -c "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'powershell.exe -NoProfile -c "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'bash -c "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'bash -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'sh -c "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'sh -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'echo `/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`',
    'FOO=`echo x` /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'printf bad > ".spec/workspaces/website/orchestrator/foo.md"',
    'printf x > "$TARGET/.spec/workspaces/website/orchestrator/state.md"',
    'printf ok > .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-ok.md && printf bad > .spec/workspaces/website/orchestrator/foo.md'
  ];
  for (const command of commands) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(!result.allowed, `Expected Bash mutation to block: ${command}`).toBe(true);
  }
});

test('Bash classifier blocks guarded skill-output writes', () => {
  const commands = [
    'printf done > .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-run.md',
    'tee .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-tee.md <<< done',
    'printf done>.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-compact.md',
    'printf done 1>.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-fd.md',
    '/usr/bin/tee .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-qualified-tee.md <<< done',
    'FOO=1 /usr/bin/tee .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-assigned-tee.md <<< done',
    'cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md',
    "sed -i 's/a/a/' .spec/workspaces/website/deliverables/writing/pages/probe.md",
    '( cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md )',
    "cd .spec/workspaces/website/deliverables/writing/pages && cat > not-found.md <<'EOF'\nx\nEOF",
    "perl -pi -e 's/a/a/' .spec/workspaces/website/deliverables/writing/pages/probe.md",
    'truncate -s 0 .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'install /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md',
    "find .spec/workspaces/website/deliverables -name '*.md' -delete",
    "sed -n 'w .spec/workspaces/website/deliverables/writing/pages/out.md' /tmp/in",
    'sort -o .spec/workspaces/website/deliverables/writing/pages/out.md /tmp/in',
    'awk \'BEGIN{print "x" > ".spec/workspaces/website/deliverables/writing/pages/out.md"}\'',
    'echo "$(cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md)"',
    'python -c "open(\'.spec/workspaces/website/deliverables/writing/pages/p.md\',\'w\')"',
    'printf x > .spec/workspaces/website/qa/testing/out.md',
    'printf x >> .spec/workspaces/website/deliverables/writing/pages/out.md',
    'cd /tmp > .spec/workspaces/website/deliverables/writing/pages/proj/p.md',
    'cd /tmp 2> .spec/workspaces/website/deliverables/writing/pages/proj/p.md',
    'cd /tmp >> .spec/workspaces/website/deliverables/writing/pages/proj/p.md',
    'cd > .spec/workspaces/website/deliverables/writing/pages/proj/p.md',
    'bun .claude/../x.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'bun sub/.claude/x.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'bun /tmp/evil/.claude/s.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    "sed -i 's/a/a/' .spec/administration/../administration/deliverables/x.md",
    "perl -pi -e 's/a/a/' .spec/administration/../administration/deliverables/x.md",
    'truncate -s 0 .spec/administration/../administration/deliverables/x.md',
    'install /tmp/x .spec/administration/../administration/deliverables/x.md'
  ];
  for (const command of commands) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(!result.allowed, `Expected guarded write to block: ${command}`).toBe(true);
    expect(result.code === 'spec-bash-write', `Expected spec-bash-write code: ${command} got ${JSON.stringify(result)}`).toBe(true);
  }
  const relative = classifySpecBashMutation('printf x > page.md', 'website', path.join(sourceRoot, '.spec/workspaces/website/deliverables/writing/pages'));
  expect(!relative.allowed, `Expected relative guarded write to block, got ${JSON.stringify(relative)}`).toBe(true);
  expect(relative.code === 'spec-bash-write', `Expected spec-bash-write code for relative write, got ${JSON.stringify(relative)}`).toBe(true);
  const failedCd = classifySpecBashMutation('cd /nonexistent-dir-xyz; cat > f.md', 'website', path.join(sourceRoot, '.spec/workspaces/website/deliverables/writing/pages'));
  expect(!failedCd.allowed, `Expected failed-cd guarded write to block, got ${JSON.stringify(failedCd)}`).toBe(true);
  expect(failedCd.code === 'spec-bash-write', `Expected spec-bash-write code for failed-cd write, got ${JSON.stringify(failedCd)}`).toBe(true);
});

test('spawned Bash hook blocks compact, option-addressed, path-qualified, assignment-prefixed, multi-target, and node-e bypasses', () => {
  const commands = [
    'printf bad>.spec/workspaces/website/orchestrator/foo.md',
    'printf bad 1>.spec/workspaces/website/orchestrator/foo.md',
    'cp -t .spec/workspaces/website/orchestrator source.json',
    'cp -t.spec/workspaces/website/orchestrator source.json',
    'mv -t.spec/workspaces/website/orchestrator source.json',
    'cp --target-directory=.spec/workspaces/website/orchestrator source.json',
    '/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    '/bin/mv source.json .spec/workspaces/website/orchestrator/foo.md',
    '/usr/bin/tee output.txt .spec/workspaces/website/orchestrator/foo.md <<< bad',
    '/usr/bin/tee .spec/workspaces/website/logs/administration/admin-create-resume-state/2026-07-15-first.md .spec/workspaces/website/orchestrator/foo.md <<< bad',
    'tee output.txt < input.txt .spec/workspaces/website/orchestrator/foo.md',
    'printf x | /usr/bin/tee output.txt <<< input .spec/workspaces/website/orchestrator/foo.md',
    '\\cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'node -e "writeFileSync(\'.spec/workspaces/website/orchestrator/foo.md\', \'x\')"',
    'node -r fs -e "writeFileSync(\'.spec/workspaces/website/orchestrator/foo.md\', \'x\')"',
    'python -u -c "open(\'.spec/workspaces/website/orchestrator/foo.md\', \'w\')"',
    'pwsh -NoProfile -Command "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 /bin/mv source.json .spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 /usr/bin/tee .spec/workspaces/website/orchestrator/foo.md <<< bad',
    'FOO=1 python -c "open(\'.spec/workspaces/website/orchestrator/foo.md\', \'w\')"',
    'FOO="a b" /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    "FOO='a b' python -c \"open('.spec/workspaces/website/orchestrator/foo.md', 'w')\"",
    'FOO=$(echo x) /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'env FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'command /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'echo $(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)',
    'pwsh -c "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'powershell.exe -NoProfile -c "Set-Content .spec/workspaces/website/orchestrator/foo.md x"',
    'bash -c "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'bash -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'sh -c "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'sh -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"',
    'echo `/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`',
    'FOO=`echo x` /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md',
    'printf bad > ".spec/workspaces/website/orchestrator/foo.md"'
  ];
  for (const command of commands) {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === 2, `Expected spawned Bash hook to block: ${command}`).toBe(true);
    expect(result.stderr.includes('spec-bash-write-'), `Expected structured Bash mutation diagnostic: ${command}`).toBe(true);
  }
});

test('spawned Bash hook blocks guarded log writes', () => {
  const commands = [
    '/usr/bin/tee .spec/administration/logs/admin-create-resume-state/2026-07-15-qualified-tee.md <<< done',
    'FOO=1 /usr/bin/tee .spec/administration/logs/admin-create-resume-state/2026-07-15-assigned-tee.md <<< done'
  ];
  for (const command of commands) {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === 2, `Expected spawned Bash hook to block: ${command}`).toBe(true);
    expect(result.stderr.includes('spec-bash-write'), `Expected spec-bash-write diagnostic: ${command}`).toBe(true);
  }
});

test('spawned Bash hook blocks relative writes under a guarded cwd', () => {
  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\n_schema_version: "1.1.0"\nworkspace: website\n---\n');
  try {
    const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'printf x > page.md' }, cwd: path.join(tempRoot, '.spec/workspaces/website/deliverables/writing/pages') }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(result.status === 2, `Expected spawned guarded-cwd write to block: ${result.stderr}`).toBe(true);
    expect(result.stderr.includes('spec-bash-write'), 'Expected spec-bash-write diagnostic for guarded cwd').toBe(true);
  } finally {
    fs.rmSync(statePath, { force: true });
    resetWorkspaceCache();
  }
});

test('Bash classifier leaves ordinary and non-mutating mentions unchanged', () => {
  for (const command of [
    'echo hello',
    'ls .spec/workspaces/website',
    'pwsh -Command "Get-Date"',
    'printf x > output.txt && ls .spec/workspaces/website',
    'echo python -c .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt <<< .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt<<< .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt<.spec/workspaces/website/orchestrator/foo.md',
    '/usr/bin/tee output.txt<.spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 echo .spec/workspaces/website/orchestrator/foo.md',
    'env FOO=1 echo .spec/workspaces/website/orchestrator/foo.md',
    'command echo .spec/workspaces/website/orchestrator/foo.md',
    'echo $(printf .spec/workspaces/website/orchestrator/foo.md)',
    "echo '$(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)'",
    "FOO='$(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)' echo done",
    'python script.py -c .spec/workspaces/website/orchestrator/foo.md',
    'python -- script.py -c .spec/workspaces/website/orchestrator/foo.md',
    'pwsh -File script.ps1 -c .spec/workspaces/website/orchestrator/foo.md',
    'pwsh -- -c .spec/workspaces/website/orchestrator/foo.md',
    'node script.js -e .spec/workspaces/website/orchestrator/foo.md',
    'bash script.sh -c .spec/workspaces/website/orchestrator/foo.md',
    'sh -- script.sh -c .spec/workspaces/website/orchestrator/foo.md',
    "echo '`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`'",
    'echo \\`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md\\`',
    "FOO='`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`' echo done",
    'echo "literal > .spec/workspaces/website/orchestrator/foo.md"',
    QUOTED_HEREDOC_LIKE_SCRIPT_ARGUMENT,
    QUOTED_HERE_STRING_LIKE_SCRIPT_ARGUMENT,
    COMMENTED_BACKGROUND_INTERPRETER,
    COMMENTED_EVEN_BACKSLASH_INTERPRETER,
    COMMENTED_WHITESPACE_CONTINUATION,
    ...NON_STDIN_INTERPRETER_REDIRECTIONS
  ]) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(result.allowed, `Expected non-mutation to allow: ${command}`).toBe(true);
  }
});

test('Bash classifier allows guarded read-only and trusted-runner commands', () => {
  const commands = [
    'cat .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'grep -n x .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'jq .a .spec/workspaces/website/deliverables/writing/pages/probe.json',
    'grep x .spec/workspaces/website/deliverables/writing/pages/probe.md > /tmp/out.txt',
    'bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'bun ./.claude/skills/x/s.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'node .claude/hooks/x.ts .spec/workspaces/website/deliverables/writing/pages/probe.md',
    'cat .spec/administration/../administration/deliverables/x.md',
    'grep -n x .spec/administration/../administration/deliverables/x.md'
  ];
  for (const command of commands) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(result.allowed, `Expected guarded read to allow, got ${JSON.stringify(result)}: ${command}`).toBe(true);
  }
  expect(classifySpecBashMutation('echo hello', 'website', null).allowed, 'Expected echo hello to allow').toBe(true);
  const escapedCd = classifySpecBashMutation('cd /tmp; cat > f.md', 'website', path.join(sourceRoot, '.spec/workspaces/website/deliverables/writing/pages'));
  expect(escapedCd.allowed, `Expected escaped-cd write to allow, got ${JSON.stringify(escapedCd)}`).toBe(true);
});

test('spawned Bash hook allows canonical assignment-prefixed writes, post-terminator operands, and non-executed interpreter text', () => {
  const commands = [
    '/bin/cp source.json .spec/orchestrator/handoffs/path-qualified-copy.json',
    '/bin/mv source.json .spec/orchestrator/handoffs/path-qualified-move.json',
    '/usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-qualified-tee.json <<< done',
    '\\cp source.json .spec/orchestrator/handoffs/shell-escaped-copy.json',
    'echo python -c .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt <<< .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt<<< .spec/workspaces/website/orchestrator/foo.md',
    'tee output.txt<.spec/workspaces/website/orchestrator/foo.md',
    '/usr/bin/tee output.txt<.spec/workspaces/website/orchestrator/foo.md',
    'FOO=1 /bin/cp source.json .spec/orchestrator/handoffs/assigned-copy.json',
    'FOO=1 /bin/mv source.json .spec/orchestrator/handoffs/assigned-move.json',
    'FOO=1 /usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-assigned-tee.json <<< done',
    'FOO=1 echo .spec/workspaces/website/orchestrator/foo.md',
    'env FOO=1 echo .spec/workspaces/website/orchestrator/foo.md',
    'command echo .spec/workspaces/website/orchestrator/foo.md',
    'echo $(printf .spec/workspaces/website/orchestrator/foo.md)',
    "echo '$(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)'",
    "FOO='$(/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md)' echo done",
    'python script.py -c .spec/workspaces/website/orchestrator/foo.md',
    'python -- script.py -c .spec/workspaces/website/orchestrator/foo.md',
    'pwsh -File script.ps1 -c .spec/workspaces/website/orchestrator/foo.md',
    'pwsh -- -c .spec/workspaces/website/orchestrator/foo.md',
    'node script.js -e .spec/workspaces/website/orchestrator/foo.md',
    'bash script.sh -c .spec/workspaces/website/orchestrator/foo.md',
    'sh -- script.sh -c .spec/workspaces/website/orchestrator/foo.md',
    "echo '`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`'",
    'echo \\`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md\\`',
    "FOO='`/bin/cp source.json .spec/workspaces/website/orchestrator/foo.md`' echo done",
    'echo "literal > .spec/workspaces/website/orchestrator/foo.md"',
    QUOTED_HEREDOC_LIKE_SCRIPT_ARGUMENT,
    QUOTED_HERE_STRING_LIKE_SCRIPT_ARGUMENT,
    COMMENTED_BACKGROUND_INTERPRETER,
    COMMENTED_EVEN_BACKSLASH_INTERPRETER,
    COMMENTED_WHITESPACE_CONTINUATION,
    ...NON_STDIN_INTERPRETER_REDIRECTIONS,
    'case "$f" in *.md) echo ok;; esac; echo done >> .spec/user/notes.md',
    'cp -- --target-directory .spec/workspaces/website/orchestrator/foo.md output.txt',
    'cp -- -t .spec/workspaces/website/orchestrator/foo.md output.txt',
    'mv -- --target-directory=.spec/workspaces/website/orchestrator/foo.md output.txt'
  ];
  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\n_schema_version: "1.1.0"\nworkspace: website\n---\n');
  try {
    for (const command of commands) {
      const result = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
        cwd: sourceRoot,
        input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
      });
      expect(result.status === 0, `Expected spawned Bash hook to allow: ${command}; stderr=${result.stderr}`).toBe(true);
    }
  } finally {
    fs.rmSync(statePath, { force: true });
    resetWorkspaceCache();
  }
}, { timeout: 120000 });

test('enforcement PreToolUse entrypoints block malformed JSON and protocol shapes', () => {
  const scripts = [
    { path: '.claude/hooks/index.ts', toolName: 'Write' },
    { path: '.claude/hooks/pretool/pretool-skill.ts', toolName: 'Skill' },
    { path: '.claude/hooks/pretool/pretool-bash-astro-init.ts', toolName: 'Bash' }
  ];
  for (const script of scripts) {
    const invalidInputs = [
      { input: '{', error: null },
      { input: '{}', error: 'tool name' },
      { input: '42', error: 'root must be an object' },
      { input: '[]', error: 'root must be an object' },
      { input: JSON.stringify({ tool_name: 123, tool_input: {} }), error: 'tool name (tool_name)' },
      { input: JSON.stringify({ tool_name: script.toolName, tool_input: 'invalid' }), error: 'tool input (tool_input)' }
    ];
    for (const invalid of invalidInputs) {
      const result = spawnSync('bun', [script.path], { cwd: sourceRoot, input: invalid.input, encoding: 'utf8' });
      expect(result.status === 2, `Expected malformed stdin to block in ${script.path}, got ${result.status}`).toBe(true);
      expect(result.stderr.includes('hook-input-invalid'), `Expected structured malformed-stdin code from ${script.path}`).toBe(true);
      if (invalid.error) {
        expect(result.stderr.includes(invalid.error), `Expected preserved ${invalid.error} error from ${script.path}`).toBe(true);
      }
    }
  }
});

test('hook stdin aliases preserve precedence and observational readers stay fail-open', () => {
  const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  const snakeCaseWins = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({
      tool_name: 'Bash',
      toolName: 'Read',
      tool_input: { command: 'FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md' },
      toolInput: {}
    }),
    encoding: 'utf8',
    env: environment
  });
  expect(snakeCaseWins.status === 2, 'Expected snake_case hook fields to retain precedence').toBe(true);

  const camelCase = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ toolName: 'Bash', toolInput: { command: 'echo hello' } }),
    encoding: 'utf8',
    env: environment
  });
  expect(camelCase.status === 0, `Expected camelCase hook aliases to remain valid: ${camelCase.stderr}`).toBe(true);

  const observational = spawnSync('bun', ['.claude/hooks/pretool/pretool-read.ts'], {
    cwd: sourceRoot,
    input: '42',
    encoding: 'utf8'
  });
  expect(observational.status === 0, 'Expected nullable observational reader to remain fail-open').toBe(true);

  const userPrompt = spawnSync('bun', ['.claude/hooks/userprompt/userprompt-controls.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ prompt: 'PARALLEL OVERRIDE: ALLOW_SEQUENTIAL' }),
    encoding: 'utf8',
    env: environment
  });
  expect(userPrompt.status === 0, 'Expected tool-less UserPromptSubmit input to remain valid').toBe(true);
  expect(userPrompt.stdout.includes('PARALLEL OVERRIDE accepted'), 'Expected valid UserPromptSubmit input to reach prompt controls').toBe(true);
});

test('enforcement entrypoints block framework resolution failures', () => {
  const invalidRoot = path.join(tempRoot, 'package.json');
  const invalidEnvironment = { ...process.env };
  invalidEnvironment[TEST_SPEC_ROOT_ENV] = invalidRoot;
  const cases = [
    {
      script: '.claude/hooks/index.ts',
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '.spec/orchestrator/state.md', content: 'x' } }),
      code: 'pretool-write-error'
    }
  ];
  for (const fixture of cases) {
    const result = spawnSync('bun', [fixture.script], {
      cwd: sourceRoot,
      input: fixture.input,
      encoding: 'utf8',
      env: { ...invalidEnvironment, CLAUDE_PROJECT_DIR: invalidRoot }
    });
    expect(result.status === 2, `Expected resolution failure to block in ${fixture.script}, got ${result.status}`).toBe(true);
    expect(result.stderr.includes(fixture.code), `Expected ${fixture.code} from ${fixture.script}, got ${result.stderr}`).toBe(true);
  }
});

test('derived root schema is exempt from placeholder enforcement', () => {
  const content = '# Schema\nUpdated [YYYY-MM-DD]\nlorem ipsum\n';
  const rootSchema = path.join(tempRoot, '.spec', 'schema.md');
  const nestedSchema = path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'x', 'schema.md');
  const config = path.join(tempRoot, '.spec', 'config.md');
  expect(validatePlaceholders(nestedSchema, content).allowed, 'Expected nested schema.md to block placeholders').toBe(false);
  expect(validatePlaceholders(config, content).allowed, 'Expected config.md to block placeholders').toBe(false);
  expect(validatePlaceholders(rootSchema, content).allowed, 'Expected root schema.md to allow placeholders').toBe(true);
  expect(preWriteValidation('.spec/schema.md', content).allowed, 'Expected preWriteValidation to allow root schema.md').toBe(true);
});

test('batch-lane module commands pass the guard on guarded workspace paths', () => {
  const lane = 'bun .claude/skills/_shared/scripts/batch-lane.ts';
  const ws = '.spec/workspaces/website';
  const commands = [
    lane + ' create' +
      ' ' + ws + '/deliverables/writing/pages/manifest.yaml' +
      ' ' + ws + '/deliverables/writing/pages/_batch-assignments.yaml' +
      ' ' + ws + '/qa/handoffs' +
      ' write 1' +
      ' ' + ws + '/deliverables/writing/pages/objective.txt' +
      ' ' + ws + '/logs/writing/write-batch' +
      ' content-writing write-batch',
    lane + ' repair' +
      ' ' + ws + '/qa/repairs.yaml' +
      ' ' + ws + '/qa/handoffs' +
      ' write-repair 2' +
      ' ' + ws + '/deliverables/writing/pages/objective.txt' +
      ' ' + ws + '/logs/writing/write-batch' +
      ' content-repair write-batch' +
      ' ' + ws + '/qa/handoffs/gate-content-writing.json',
    lane + ' sync ' + ws + '/deliverables/writing/pages/manifest.yaml'
  ];
  for (const command of commands) {
    const result = classifySpecBashMutation(command, 'website', null);
    expect(result.allowed, 'Expected batch-lane command to pass the guard: ' + command + ' -> ' + JSON.stringify(result)).toBe(true);
  }
});

afterAll(() => {
  cleanupFixture();
});
