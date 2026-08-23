import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  CONTINUITY_DEBT_PATH,
  CONTINUITY_DEBT_PROTOCOL,
  CONTINUITY_DELEGATIONS_PATH,
  CONTINUITY_DELEGATIONS_PROTOCOL,
  type ContinuityCommitClaim,
  type ContinuityDebtItem,
  type ContinuityDelegation,
  parseContinuityCommitClaim,
  parseContinuityDelegations,
  renderContinuityDebt,
  renderContinuityDelegations
} from '../continuity-codec';
import { runCliCore } from '../cli/cli-core';
import { commitContinuityClaim } from '../continuity-commit';
import { assert } from '../repository-discovery';
import { assertThrowsContaining, createFixtureRepo, execGitText, writeFixtureFile } from './fixture-repository';

const COMMIT_BASE_DEBT: ContinuityDebtItem = {
  slug: 'base-debt',
  description: 'The fixture debt row.',
  recorded: '2026-08-19'
};

const COMMIT_BASE_DELEGATION: ContinuityDelegation = {
  quote: 'Release the fixture park.',
  recorded: '2026-08-19',
  scope: 'Fixture release.'
};

const COMMIT_DEBT_ROW: ContinuityDebtItem = {
  slug: 'claimed-debt',
  description: 'The claimed debt row.',
  owner: 'issue:continuity',
  recorded: '2026-08-20'
};

const COMMIT_SECOND_DEBT_ROW: ContinuityDebtItem = {
  slug: 'second-claimed-debt',
  description: 'The second claimed debt row.',
  recorded: '2026-08-20'
};

const COMMIT_DELEGATION_ROW: ContinuityDelegation = {
  quote: 'Authorize the fixture release twice.',
  recorded: '2026-08-20',
  scope: 'Fixture delegation.'
};

function createContinuityFixture(): ReturnType<typeof createFixtureRepo> {
  const fixture = createFixtureRepo();
  writeFixtureFile(
    fixture.root,
    CONTINUITY_DEBT_PATH,
    renderContinuityDebt({ protocol: CONTINUITY_DEBT_PROTOCOL, debt: [COMMIT_BASE_DEBT] })
  );
  writeFixtureFile(
    fixture.root,
    CONTINUITY_DELEGATIONS_PATH,
    renderContinuityDelegations({ protocol: CONTINUITY_DELEGATIONS_PROTOCOL, delegations: [COMMIT_BASE_DELEGATION] })
  );
  execGitText(fixture.root, ['add', '--', CONTINUITY_DEBT_PATH, CONTINUITY_DELEGATIONS_PATH]);
  execGitText(fixture.root, ['commit', '-m', 'continuity fixture']);
  return fixture;
}

function debtDocument(rows: readonly ContinuityDebtItem[]): string {
  return renderContinuityDebt({ protocol: CONTINUITY_DEBT_PROTOCOL, debt: [COMMIT_BASE_DEBT, ...rows] });
}

function delegationsDocument(rows: readonly ContinuityDelegation[]): string {
  return renderContinuityDelegations({
    protocol: CONTINUITY_DELEGATIONS_PROTOCOL,
    delegations: [COMMIT_BASE_DELEGATION, ...rows]
  });
}

function committedPaths(root: string): readonly string[] {
  return execGitText(root, ['show', '--name-only', '--format=', 'HEAD'])
    .split(/\r?\n/)
    .filter((line) => line.length > 0);
}

function assertCommittedPaths(root: string, expected: readonly string[]): void {
  assert(
    JSON.stringify([...committedPaths(root)].sort()) === JSON.stringify([...expected].sort()),
    'expected the commit to contain only claimed paths'
  );
}

function withTemporaryRoot<T>(prefix: string, callback: (root: string) => T): T {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return callback(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertCommitClaimParser(): void {
  withTemporaryRoot('continuity-claim-parser-self-test-', (controlRoot) => {
    const claim = parseContinuityCommitClaim(
      JSON.stringify({
        message: 'rotate continuity',
        debt: [COMMIT_DEBT_ROW],
        delegations: [COMMIT_DELEGATION_ROW],
        companions: [{ path: 'HANDOFF-new.md', state: 'add' }]
      }),
      controlRoot
    );
    assert(claim.message === 'rotate continuity', 'expected the claim message to parse');
    assert(claim.debt?.length === 1 && claim.debt[0].slug === COMMIT_DEBT_ROW.slug, 'expected the debt claim row');
    assert(
      claim.delegations?.length === 1 && claim.delegations[0].quote === COMMIT_DELEGATION_ROW.quote,
      'expected the delegation claim row'
    );
    assert(
      claim.companions?.length === 1 && claim.companions[0].path === 'HANDOFF-new.md',
      'expected the companion claim path'
    );
    const companionOnly = parseContinuityCommitClaim(
      JSON.stringify({
        message: 'rotate without continuity rows',
        companions: [
          { path: 'HANDOFF-new.md', state: 'add' },
          { path: 'HANDOFF-old.md', state: 'delete' }
        ]
      }),
      controlRoot
    );
    assert(
      JSON.stringify([companionOnly.debt, companionOnly.delegations, companionOnly.companions?.length]) ===
        JSON.stringify([undefined, undefined, 2]),
      'expected a companions-only claim to parse'
    );
    const refusals: readonly (readonly [string, readonly string[]])[] = [
      [JSON.stringify({ message: 'missing rows' }), ['at least one debt or delegation row or companion']],
      [JSON.stringify({ message: 'empty debt', debt: [] }), ['at least one row']],
      [JSON.stringify({ message: 'unknown', debt: [COMMIT_DEBT_ROW], extra: true }), ['extra']],
      [JSON.stringify({ message: 'bad row', debt: [{ slug: 'bad' }] }), ['description']],
      [
        JSON.stringify({
          message: 'duplicate companions',
          debt: [COMMIT_DEBT_ROW],
          companions: [
            { path: 'HANDOFF.md', state: 'add' },
            { path: './HANDOFF.md', state: 'delete' }
          ]
        }),
        ['paths to be unique']
      ],
      [
        JSON.stringify({
          message: 'outside',
          debt: [COMMIT_DEBT_ROW],
          companions: [{ path: '../outside.md', state: 'add' }]
        }),
        ['inside the control root']
      ],
      [
        JSON.stringify({
          message: 'bad state',
          debt: [COMMIT_DEBT_ROW],
          companions: [{ path: 'HANDOFF.md', state: 'replace' }]
        }),
        ['add, delete']
      ]
    ];
    for (const [raw, expected] of refusals)
      assertThrowsContaining(() => parseContinuityCommitClaim(raw, controlRoot), expected);
  });
}

function withContinuityFixture(callback: (fixture: ReturnType<typeof createContinuityFixture>) => void): void {
  const fixture = createContinuityFixture();
  try {
    callback(fixture);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function assertRefused(
  fixture: ReturnType<typeof createContinuityFixture>,
  callback: () => void,
  expected: readonly string[]
): void {
  const before = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  assertThrowsContaining(callback, expected);
  assert(execGitText(fixture.root, ['rev-parse', 'HEAD']) === before, 'expected refusal to preserve HEAD');
}

type ContinuityFixture = ReturnType<typeof createContinuityFixture>;

interface CommitRefusal {
  prepare: (fixture: ContinuityFixture) => void;
  claim: ContinuityCommitClaim;
  expected: readonly string[];
}

function assertCommitRefusals(): void {
  const refusals: readonly CommitRefusal[] = [
    {
      prepare: () => undefined,
      claim: {
        message: 'protected debt companion',
        companions: [{ path: CONTINUITY_DEBT_PATH, state: 'add' }]
      },
      expected: ['protected store', CONTINUITY_DEBT_PATH]
    },
    {
      prepare: () => undefined,
      claim: {
        message: 'protected debt delete companion',
        companions: [{ path: CONTINUITY_DEBT_PATH, state: 'delete' }]
      },
      expected: ['protected store', CONTINUITY_DEBT_PATH]
    },
    {
      prepare: () => undefined,
      claim: {
        message: 'protected delegation companion',
        companions: [{ path: CONTINUITY_DELEGATIONS_PATH, state: 'add' }]
      },
      expected: ['protected store', CONTINUITY_DELEGATIONS_PATH]
    },
    {
      prepare: () => undefined,
      claim: {
        message: 'protected delegation delete companion',
        companions: [{ path: CONTINUITY_DELEGATIONS_PATH, state: 'delete' }]
      },
      expected: ['protected store', CONTINUITY_DELEGATIONS_PATH]
    },
    {
      prepare: (fixture) =>
        writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW, COMMIT_SECOND_DEBT_ROW])),
      claim: { message: 'claim one row', debt: [COMMIT_DEBT_ROW] },
      expected: [CONTINUITY_DEBT_PATH, 'line']
    },
    {
      prepare: (fixture) => writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_BASE_DEBT])),
      claim: { message: 'duplicate debt', debt: [COMMIT_BASE_DEBT] },
      expected: ['unique', CONTINUITY_DEBT_PATH]
    },
    {
      prepare: (fixture) =>
        writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW]).replace(/\n/g, '\r\n')),
      claim: { message: 'crlf debt', debt: [COMMIT_DEBT_ROW] },
      expected: [CONTINUITY_DEBT_PATH, 'line 1']
    },
    {
      prepare: (fixture) => fs.rmSync(path.join(fixture.root, CONTINUITY_DEBT_PATH)),
      claim: { message: 'missing debt store', debt: [COMMIT_DEBT_ROW] },
      expected: [CONTINUITY_DEBT_PATH, 'absent from the worktree']
    },
    {
      prepare: (fixture) => writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW])),
      claim: {
        message: 'delete missing predecessor',
        debt: [COMMIT_DEBT_ROW],
        companions: [{ path: 'HANDOFF-missing.md', state: 'delete' }]
      },
      expected: ['contradictory companion state', 'HANDOFF-missing.md']
    }
  ];
  for (const refusal of refusals)
    withContinuityFixture((fixture) => {
      refusal.prepare(fixture);
      assertRefused(fixture, () => commitContinuityClaim(fixture.root, refusal.claim), refusal.expected);
    });
}

function assertSymlinkRefusals(): void {
  withContinuityFixture((fixture) => {
    const externalStore = path.join(fixture.root, 'external-debt.yaml');
    writeFixtureFile(fixture.root, 'external-debt.yaml', debtDocument([COMMIT_DEBT_ROW]));
    fs.rmSync(path.join(fixture.root, CONTINUITY_DEBT_PATH));
    fs.symlinkSync(externalStore, path.join(fixture.root, CONTINUITY_DEBT_PATH), 'file');
    assertRefused(
      fixture,
      () => commitContinuityClaim(fixture.root, { message: 'symlinked debt store', debt: [COMMIT_DEBT_ROW] }),
      ['claimed store is a symlink', CONTINUITY_DEBT_PATH]
    );
  });
  withContinuityFixture((fixture) => {
    const externalCompanion = path.join(fixture.root, 'external-handoff.md');
    writeFixtureFile(fixture.root, 'external-handoff.md', 'linked handoff\n');
    fs.symlinkSync(externalCompanion, path.join(fixture.root, 'HANDOFF-linked.md'), 'file');
    assertRefused(
      fixture,
      () =>
        commitContinuityClaim(fixture.root, {
          message: 'symlinked companion',
          companions: [{ path: 'HANDOFF-linked.md', state: 'add' }]
        }),
      ['companion is a symlink', 'HANDOFF-linked.md']
    );
  });
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, 'HANDOFF-dangling.md', 'old handoff\n');
    execGitText(fixture.root, ['add', '--', 'HANDOFF-dangling.md']);
    execGitText(fixture.root, ['commit', '-m', 'seed dangling handoff']);
    fs.rmSync(path.join(fixture.root, 'HANDOFF-dangling.md'));
    fs.symlinkSync(
      path.join(fixture.root, 'missing-handoff.md'),
      path.join(fixture.root, 'HANDOFF-dangling.md'),
      'file'
    );
    assertRefused(
      fixture,
      () =>
        commitContinuityClaim(fixture.root, {
          message: 'dangling companion',
          companions: [{ path: 'HANDOFF-dangling.md', state: 'delete' }]
        }),
      ['companion is a symlink', 'HANDOFF-dangling.md']
    );
  });
}

function assertCommitAcceptsRows(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW, COMMIT_SECOND_DEBT_ROW]));
    const before = execGitText(fixture.root, ['rev-parse', 'HEAD']);
    const debtResult = commitContinuityClaim(fixture.root, {
      message: 'commit two debt rows',
      debt: [COMMIT_DEBT_ROW, COMMIT_SECOND_DEBT_ROW]
    });
    assert(debtResult.commit !== before, 'expected the multi-row claim to create a commit');
    assert(
      JSON.stringify(debtResult.paths) === JSON.stringify([CONTINUITY_DEBT_PATH]),
      'expected only debt in the path list'
    );
    assertCommittedPaths(fixture.root, [CONTINUITY_DEBT_PATH]);
    writeFixtureFile(
      fixture.root,
      CONTINUITY_DELEGATIONS_PATH,
      delegationsDocument([COMMIT_DELEGATION_ROW, COMMIT_DELEGATION_ROW])
    );
    const delegationResult = commitContinuityClaim(fixture.root, {
      message: 'commit two identical delegations',
      delegations: [COMMIT_DELEGATION_ROW, COMMIT_DELEGATION_ROW]
    });
    const read = parseContinuityDelegations(
      fs.readFileSync(path.join(fixture.root, CONTINUITY_DELEGATIONS_PATH), 'utf8'),
      CONTINUITY_DELEGATIONS_PATH
    );
    assert(
      read.verdict === 'current' && read.document.delegations.length === 3,
      'expected both delegation rows to commit'
    );
    assert(
      delegationResult.paths.length === 1 && delegationResult.paths[0] === CONTINUITY_DELEGATIONS_PATH,
      'expected only delegations in the path list'
    );
  });
}

function assertCommitScopesStoresAndCompanions(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, 'HANDOFF-old.md', 'old handoff\n');
    execGitText(fixture.root, ['add', '--', 'HANDOFF-old.md']);
    execGitText(fixture.root, ['commit', '-m', 'seed handoff']);
    writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW]));
    writeFixtureFile(fixture.root, CONTINUITY_DELEGATIONS_PATH, delegationsDocument([COMMIT_DELEGATION_ROW]));
    writeFixtureFile(fixture.root, 'HANDOFF-new.md', 'new handoff\n');
    fs.rmSync(path.join(fixture.root, 'HANDOFF-old.md'));
    fs.appendFileSync(path.join(fixture.root, 'issues/config.yaml'), '# unrelated dirty content\n', 'utf8');
    writeFixtureFile(fixture.root, 'staged-unrelated.txt', 'unrelated staged content\n');
    execGitText(fixture.root, ['add', '--', 'staged-unrelated.txt']);
    const claim: ContinuityCommitClaim = {
      message: 'commit continuity rotation',
      debt: [COMMIT_DEBT_ROW],
      delegations: [COMMIT_DELEGATION_ROW],
      companions: [
        { path: 'HANDOFF-new.md', state: 'add' },
        { path: 'HANDOFF-old.md', state: 'delete' }
      ]
    };
    const result = commitContinuityClaim(fixture.root, claim);
    assert(
      JSON.stringify(result.paths) ===
        JSON.stringify([CONTINUITY_DEBT_PATH, CONTINUITY_DELEGATIONS_PATH, 'HANDOFF-new.md', 'HANDOFF-old.md']),
      'expected both stores and both companions in the result'
    );
    assertCommittedPaths(fixture.root, [
      CONTINUITY_DEBT_PATH,
      CONTINUITY_DELEGATIONS_PATH,
      'HANDOFF-new.md',
      'HANDOFF-old.md'
    ]);
    assert(
      execGitText(fixture.root, ['status', '--short', '--', 'issues/config.yaml']).startsWith('M '),
      'expected unrelated dirty tracked content to remain dirty'
    );
    assert(
      execGitText(fixture.root, ['status', '--short', '--', 'staged-unrelated.txt']) === 'A  staged-unrelated.txt',
      'expected unrelated staged content to remain staged'
    );
  });
}

function assertCompanionOnlyCommit(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, 'HANDOFF-old.md', 'old handoff\n');
    execGitText(fixture.root, ['add', '--', 'HANDOFF-old.md']);
    execGitText(fixture.root, ['commit', '-m', 'seed handoff']);
    writeFixtureFile(fixture.root, 'HANDOFF-new.md', 'new handoff\n');
    fs.rmSync(path.join(fixture.root, 'HANDOFF-old.md'));
    const before = execGitText(fixture.root, ['rev-parse', 'HEAD']);
    const result = commitContinuityClaim(fixture.root, {
      message: 'commit rows-free rotation',
      companions: [
        { path: 'HANDOFF-new.md', state: 'add' },
        { path: 'HANDOFF-old.md', state: 'delete' }
      ]
    });
    assert(result.commit !== before, 'expected a companions-only claim to create a commit');
    assert(
      JSON.stringify(result.paths) === JSON.stringify(['HANDOFF-new.md', 'HANDOFF-old.md']),
      'expected a companions-only result to name both handoff paths'
    );
    assertCommittedPaths(fixture.root, ['HANDOFF-new.md', 'HANDOFF-old.md']);
  });
}

function assertCommitLiteralCompanionPath(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, 'HANDOFF1.md', 'clean handoff\n');
    execGitText(fixture.root, ['add', '--', 'HANDOFF1.md']);
    execGitText(fixture.root, ['commit', '-m', 'seed handoff']);
    writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW]));
    writeFixtureFile(fixture.root, 'HANDOFF[1].md', 'literal handoff\n');
    const result = commitContinuityClaim(fixture.root, {
      message: 'commit literal handoff',
      debt: [COMMIT_DEBT_ROW],
      companions: [{ path: 'HANDOFF[1].md', state: 'add' }]
    });
    assertCommittedPaths(fixture.root, [CONTINUITY_DEBT_PATH, 'HANDOFF[1].md']);
    assert(result.paths.includes('HANDOFF[1].md'), 'expected the literal companion path in the result');
    assert(
      execGitText(fixture.root, ['status', '--short', '--', 'HANDOFF1.md']) === '',
      'expected a glob match to stay clean'
    );
  });
}

function assertContinuityCommitCli(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(fixture.root, CONTINUITY_DEBT_PATH, debtDocument([COMMIT_DEBT_ROW]));
    writeFixtureFile(fixture.root, CONTINUITY_DELEGATIONS_PATH, delegationsDocument([COMMIT_DELEGATION_ROW]));
    writeFixtureFile(fixture.root, 'HANDOFF-cli.md', 'CLI handoff\n');
    fs.appendFileSync(path.join(fixture.root, 'issues/config.yaml'), '# unrelated CLI dirt\n', 'utf8');
    const claim: ContinuityCommitClaim = {
      message: 'commit continuity through CLI',
      debt: [COMMIT_DEBT_ROW],
      delegations: [COMMIT_DELEGATION_ROW],
      companions: [{ path: 'HANDOFF-cli.md', state: 'add' }]
    };
    const logs: string[] = [];
    const exitCode = runCliCore(['continuity-commit', JSON.stringify(claim)], fixture.root, (message) =>
      logs.push(message)
    );
    assert(exitCode === 0 && logs.length === 1, 'expected continuity-commit CLI to emit one success result');
    const result = JSON.parse(logs[0]) as { commit: string; paths: readonly string[] };
    assert(result.commit === execGitText(fixture.root, ['rev-parse', 'HEAD']), 'expected CLI output commit SHA');
    assert(
      JSON.stringify(result.paths) ===
        JSON.stringify([CONTINUITY_DEBT_PATH, CONTINUITY_DELEGATIONS_PATH, 'HANDOFF-cli.md']),
      'expected CLI output to name both stores and the companion'
    );
    assertCommittedPaths(fixture.root, [CONTINUITY_DEBT_PATH, CONTINUITY_DELEGATIONS_PATH, 'HANDOFF-cli.md']);
    assert(
      execGitText(fixture.root, ['status', '--short', '--', 'issues/config.yaml']) === 'M issues/config.yaml',
      'expected unrelated CLI dirt to remain uncommitted'
    );
  });
}

function assertContinuityCommitCliRefusesMalformedClaim(): void {
  withContinuityFixture((fixture) => {
    assertRefused(
      fixture,
      () =>
        runCliCore(
          ['continuity-commit', JSON.stringify({ message: 'malformed claim', debt: [{ slug: 'bad slug' }] })],
          fixture.root
        ),
      ['continuity-commit.params.debt[0].slug']
    );
  });
}

function assertContinuityNormalizeCli(): void {
  withContinuityFixture((fixture) => {
    writeFixtureFile(
      fixture.root,
      CONTINUITY_DEBT_PATH,
      debtDocument([]).replace('description: The fixture debt row.', "description: 'The fixture debt row.'")
    );
    writeFixtureFile(
      fixture.root,
      CONTINUITY_DELEGATIONS_PATH,
      delegationsDocument([]).replace('quote: Release the fixture park.', "quote: 'Release the fixture park.'")
    );
    const logs: string[] = [];
    const exitCode = runCliCore(['continuity-normalize'], fixture.root, (message) => logs.push(message));
    assert(exitCode === 0 && logs.length === 1, 'expected continuity-normalize CLI to emit one result');
    const result = JSON.parse(logs[0]) as { changedPaths: readonly string[] };
    assert(
      JSON.stringify(result.changedPaths) === JSON.stringify([CONTINUITY_DEBT_PATH, CONTINUITY_DELEGATIONS_PATH]),
      'expected continuity-normalize to report both changed stores'
    );
    const debt = fs.readFileSync(path.join(fixture.root, CONTINUITY_DEBT_PATH), 'utf8');
    const delegations = fs.readFileSync(path.join(fixture.root, CONTINUITY_DELEGATIONS_PATH), 'utf8');
    assert(debt === debtDocument([]), 'expected continuity-normalize to render canonical debt bytes');
    assert(
      delegations === delegationsDocument([]),
      'expected continuity-normalize to render canonical delegation bytes'
    );
  });
}

export function runContinuityCommitSelfTests(): void {
  assertCommitClaimParser();
  assertCommitRefusals();
  assertSymlinkRefusals();
  assertCommitAcceptsRows();
  assertCommitScopesStoresAndCompanions();
  assertCompanionOnlyCommit();
  assertCommitLiteralCompanionPath();
  assertContinuityCommitCli();
  assertContinuityCommitCliRefusesMalformedClaim();
  assertContinuityNormalizeCli();
}
