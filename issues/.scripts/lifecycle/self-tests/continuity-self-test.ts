import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  CONTINUITY_DEBT_PATH,
  CONTINUITY_DELEGATIONS_PATH,
  type ContinuityDebtDocument,
  type ContinuityDelegationsDocument,
  type ContinuityRead,
  parseContinuityDebt,
  parseContinuityDebtRowParams,
  parseContinuityDelegations,
  renderContinuityDebt,
  renderContinuityDelegations
} from '../continuity-codec';
import { runContinuityCommitSelfTests } from './continuity-commit-self-test';
import { appendContinuityDebtRow, appendContinuityDelegationRow } from '../continuity-store';
import { assert } from '../repository-discovery';
import { assertThrowsContaining, writeFixtureFile } from './fixture-repository';

function withTemporaryRoot<T>(prefix: string, callback: (root: string) => T): T {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return callback(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const DELEGATIONS_FIXTURE = [
  'protocol: continuity-delegations/v1',
  'delegations:',
  '  - quote: I also give you the permission to release the parks',
  "    recorded: '2026-08-16'",
  '    scope: Park release.',
  '  - quote: I authorize',
  "    recorded: '2026-08-17'",
  '    scope: Synthesis exception.',
  ''
].join('\n');

const DEBT_FIXTURE = [
  'protocol: continuity-debt/v1',
  'debt:',
  '  - slug: driver-silent-non-dispatch-wedge',
  '    description: Watch host holds the lock and journals nothing.',
  '    owner: issue:supervision-self-healing',
  "    recorded: '2026-08-16'",
  '  - slug: wake-pass-zero-byte-journals',
  '    description: Wake passes leave their journal files empty.',
  "    recorded: '2026-08-17'",
  ''
].join('\n');

function assertDelegationsRoundTrip(): void {
  const read = parseContinuityDelegations(DELEGATIONS_FIXTURE, 'fixture-delegations.yaml');
  assert(read.verdict === 'current', 'expected the delegations fixture to read as current');
  if (read.verdict !== 'current') return;
  assert(read.document.delegations.length === 2, 'expected two seeded delegations');
  assert(
    JSON.stringify(read.document.delegations.map((delegation) => delegation.quote)) ===
      JSON.stringify(['I also give you the permission to release the parks', 'I authorize']),
    'expected operator quotes to survive verbatim'
  );
  assert(
    renderContinuityDelegations(read.document) === DELEGATIONS_FIXTURE,
    'expected a byte-stable delegations round trip'
  );
}

function assertDebtRoundTrip(): void {
  const read = parseContinuityDebt(DEBT_FIXTURE, 'fixture-debt.yaml');
  assert(read.verdict === 'current', 'expected the debt fixture to read as current');
  if (read.verdict !== 'current') return;
  assert(
    read.document.debt[0].owner === 'issue:supervision-self-healing' && read.document.debt[1].owner === undefined,
    'expected owned and unowned debt rows to round-trip'
  );
  assert(renderContinuityDebt(read.document) === DEBT_FIXTURE, 'expected a byte-stable debt round trip');
}

function assertUnsupportedFuture(): void {
  type FutureRead = { verdict: 'current' } | { verdict: 'unsupported-future'; protocol: string };
  const cases: readonly {
    parse: (raw: string, filePath: string) => FutureRead;
    raw: string;
    filePath: string;
    protocol: string;
  }[] = [
    {
      parse: parseContinuityDelegations,
      raw: 'protocol: continuity-delegations/v2\ndelegations: invalid-in-v1\nfuture_key: true\n',
      filePath: 'future-delegations.yaml',
      protocol: 'continuity-delegations/v2'
    },
    {
      parse: parseContinuityDebt,
      raw: 'protocol: continuity-debt/v9\ndebt: invalid-in-v1\nfuture_key: true\n',
      filePath: 'future-debt.yaml',
      protocol: 'continuity-debt/v9'
    }
  ];
  for (const testCase of cases) {
    const read = testCase.parse(testCase.raw, testCase.filePath);
    assert(
      read.verdict === 'unsupported-future' && read.protocol === testCase.protocol,
      'expected a newer continuity protocol to read as unsupported-future'
    );
  }
}

function assertParserRefusals<Document>(
  parse: (raw: string, filePath: string) => ContinuityRead<Document>,
  filePath: string,
  refusals: readonly (readonly [string, readonly string[]])[]
): void {
  for (const [raw, expected] of refusals) assertThrowsContaining(() => parse(raw, filePath), expected);
}

function assertRefusals(): void {
  assertParserRefusals<ContinuityDelegationsDocument>(parseContinuityDelegations, 'invalid-delegations.yaml', [
    [JSON.stringify({ protocol: 'continuity-delegations/v1', delegations: [], extra: true }), ['extra']],
    [JSON.stringify({ protocol: 'token-ledger/v1', delegations: [] }), ['continuity-delegations family']],
    [JSON.stringify({ protocol: 'continuity-delegations/v0', delegations: [] }), ['continuity-delegations/v1']],
    [
      JSON.stringify({
        protocol: 'continuity-delegations/v1',
        delegations: [{ quote: 'Release it.', recorded: '2026-08-16' }]
      }),
      ['scope']
    ],
    [
      JSON.stringify({
        protocol: 'continuity-delegations/v1',
        delegations: [{ recorded: '2026-08-16', scope: 'Park release.' }]
      }),
      ['quote']
    ],
    [
      JSON.stringify({
        protocol: 'continuity-delegations/v1',
        delegations: [{ quote: 'Release it.', recorded: 'yesterday', scope: 'Park release.' }]
      }),
      ['recorded']
    ],
    [
      JSON.stringify({
        protocol: 'continuity-delegations/v1',
        delegations: [{ quote: 'Release it.', recorded: '2026-08-16', scope: 'Park release.', note: 'x' }]
      }),
      ['note']
    ]
  ]);
  assertParserRefusals<ContinuityDebtDocument>(parseContinuityDebt, 'invalid-debt.yaml', [
    [JSON.stringify({ protocol: 'continuity-debt/v1', debt: [], extra: true }), ['extra']],
    [
      JSON.stringify({
        protocol: 'continuity-debt/v1',
        debt: [{ slug: 'Not A Slug', description: 'x', recorded: '2026-08-16' }]
      }),
      ['slug']
    ],
    [
      JSON.stringify({
        protocol: 'continuity-debt/v1',
        debt: [{ slug: 'a', description: '', recorded: '2026-08-16' }]
      }),
      ['description']
    ],
    [
      JSON.stringify({
        protocol: 'continuity-debt/v1',
        debt: [
          { slug: 'a', description: 'x', recorded: '2026-08-16' },
          { slug: 'a', description: 'y', recorded: '2026-08-16' }
        ]
      }),
      ['unique']
    ]
  ]);
}

function assertSeededStore<Document>(
  root: string,
  repoPath: string,
  parse: (raw: string, filePath: string) => ContinuityRead<Document>,
  render: (document: Document) => string
): void {
  const filePath = path.join(root, repoPath);
  assert(fs.existsSync(filePath), `expected tracked continuity store ${repoPath}`);
  const raw = fs.readFileSync(filePath, 'utf8');
  const read = parse(raw, repoPath);
  assert(read.verdict === 'current', `expected ${repoPath} to use its current protocol`);
  if (read.verdict !== 'current') return;
  assert(raw === render(read.document), `expected ${repoPath} to equal its canonical rendering`);
}

function assertSeededStoresParse(): void {
  const root = path.resolve(__dirname, '..', '..', '..', '..');
  assertSeededStore(root, CONTINUITY_DELEGATIONS_PATH, parseContinuityDelegations, renderContinuityDelegations);
  assertSeededStore(root, CONTINUITY_DEBT_PATH, parseContinuityDebt, renderContinuityDebt);
}

// The reproduction from the seed: a description carrying `: ` is exactly what a hand-appended row
// leaves unquoted, and what then breaks a later gate's strict parse. Through the verb it round-trips.
function assertWriterVerbQuotesScalars(): void {
  withTemporaryRoot('continuity-writer-self-test-', (root) => {
    const description = 'issue:statusline-bridge-writer token-ledger.yaml lacks rows: the writer never fires.';
    const appended = appendContinuityDebtRow({
      controlRoot: root,
      row: { slug: 'colon-scalar-repro', description, owner: 'issue:continuity', recorded: '2026-08-19' }
    });
    assert(appended.repoPath === CONTINUITY_DEBT_PATH && appended.rows === 1, 'expected one debt row to land');
    const written = fs.readFileSync(path.join(root, CONTINUITY_DEBT_PATH), 'utf8');
    const reread = parseContinuityDebt(written, CONTINUITY_DEBT_PATH);
    assert(reread.verdict === 'current', 'expected the verb-written debt store to re-read as current');
    if (reread.verdict !== 'current') return;
    assert(reread.document.debt[0].description === description, 'expected the colon-bearing description to survive');
    const second = appendContinuityDebtRow({
      controlRoot: root,
      row: { slug: 'canonical-second-row', description: 'A second canonical row.', recorded: '2026-08-19' }
    });
    assert(second.rows === 2, 'expected two successive canonical debt appends to succeed');
    assertThrowsContaining(
      () =>
        appendContinuityDebtRow({
          controlRoot: root,
          row: { slug: 'colon-scalar-repro', description: 'again', recorded: '2026-08-19' }
        }),
      ['duplicate debt slug']
    );
    const delegation = appendContinuityDelegationRow({
      controlRoot: root,
      row: { quote: 'Release it: once only.', recorded: '2026-08-19', scope: 'Block-cap release.' }
    });
    assert(delegation.repoPath === CONTINUITY_DELEGATIONS_PATH && delegation.rows === 1, 'expected one delegation row');
    const delegations = parseContinuityDelegations(
      fs.readFileSync(path.join(root, CONTINUITY_DELEGATIONS_PATH), 'utf8'),
      CONTINUITY_DELEGATIONS_PATH
    );
    assert(delegations.verdict === 'current', 'expected the verb-written delegations store to re-read as current');
    assertThrowsContaining(
      () => parseContinuityDebtRowParams('{"slug":"Not A Slug","description":"x","recorded":"2026-08-19"}', 'params'),
      ['slug']
    );
  });
}

function assertWriterRefusesNonCanonicalBytes(): void {
  withTemporaryRoot('continuity-writer-drift-self-test-', (root) => {
    writeFixtureFile(
      root,
      CONTINUITY_DEBT_PATH,
      [
        'protocol: continuity-debt/v1',
        'debt:',
        '  - slug: non-canonical-scalar',
        "    description: 'Canonical scalar rendered without quotes'",
        "    recorded: '2026-08-19'",
        ''
      ].join('\n')
    );
    const filePath = path.join(root, CONTINUITY_DEBT_PATH);
    const before = fs.readFileSync(filePath, 'utf8');
    assertThrowsContaining(
      () =>
        appendContinuityDebtRow({
          controlRoot: root,
          row: { slug: 'drift-follow-up', description: 'A follow-up row.', recorded: '2026-08-19' }
        }),
      [
        CONTINUITY_DEBT_PATH,
        'at-rest bytes differ from canonical render',
        'bun issues/.scripts/lifecycle.ts continuity-normalize',
        'hand editing'
      ]
    );
    assert(fs.readFileSync(filePath, 'utf8') === before, 'expected canonical-drift refusal to preserve file bytes');
  });
}

function assertFreshControlRootAppend(): void {
  withTemporaryRoot('continuity-writer-fresh-self-test-', (root) => {
    const filePath = path.join(root, CONTINUITY_DELEGATIONS_PATH);
    assert(!fs.existsSync(filePath), 'expected the fresh control root to have no delegations store');
    const appended = appendContinuityDelegationRow({
      controlRoot: root,
      row: { quote: 'Release the park.', recorded: '2026-08-19', scope: 'Park release.' }
    });
    assert(appended.rows === 1, 'expected the first append into a missing store to succeed');
  });
}

// A syntax fault names the file, the line, and the remedy instead of surfacing as a bare parser
// exception at whichever gate happens to read the file next.
function assertSyntaxErrorNamesFileAndLine(): void {
  assertThrowsContaining(
    () =>
      parseContinuityDebt(
        "protocol: continuity-debt/v1\ndebt:\n  - slug: a\n    description: broke: this\n    recorded: '2026-08-19'\n",
        CONTINUITY_DEBT_PATH
      ),
    ['YAML syntax error', CONTINUITY_DEBT_PATH, 'line 4', 'writer verb']
  );
}

export function runContinuitySelfTests(): void {
  assertDelegationsRoundTrip();
  assertDebtRoundTrip();
  assertUnsupportedFuture();
  assertRefusals();
  runContinuityCommitSelfTests();
  assertWriterVerbQuotesScalars();
  assertWriterRefusesNonCanonicalBytes();
  assertFreshControlRootAppend();
  assertSyntaxErrorNamesFileAndLine();
  assertSeededStoresParse();
}
