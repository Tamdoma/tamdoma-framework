#!/usr/bin/env bun

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const motion = require('../index.js') as {
  MOTION_SELECTOR: string;
  MotionVocabularyInputError: new (...args: never[]) => Error;
  VISIBLE_CLASS: string;
  DELAY_ATTRIBUTE: string;
  REDUCED_MOTION_QUERY: string;
  FAILURE_CODES: { CONTRACT_DRIFT: string };
  analyzeMockupHtml(records: SourceRecord[]): Finding[];
  analyzeAstroSource(records: SourceRecord[]): Finding[];
  extractObserverContract(source: string): {
    selector?: string;
    visibleClass?: string;
    delayAttribute?: string;
    reducedMotionQuery?: string;
  };
};

interface SourceRecord {
  path: string;
  kind: string;
  content: string;
  baseLine: number;
  baseColumn: number;
}

interface Finding {
  code: string;
  line: number;
  column: number;
}

interface CorpusCase {
  name: string;
  kind: string;
  source: string;
  expectedCodes: string[];
  expectedLine?: number;
  expectedColumn?: number;
}

interface CheckFailure {
  name: string;
  message: string;
}

const rootIndex = process.argv.indexOf('--root');
const sourceRoot = resolve(rootIndex === -1 ? '.' : process.argv[rootIndex + 1]);
const libraryRoot = join(sourceRoot, '.claude/skills/_shared/libraries/motion-vocabulary');
const corpus = JSON.parse(readFileSync(join(libraryRoot, 'fixtures/corpus.json'), 'utf8')) as CorpusCase[];

const failures: CheckFailure[] = [];
const record = (name: string, check: () => void): void => {
  try {
    check();
  } catch (error) {
    failures.push({ name, message: error instanceof Error ? error.message : String(error) });
  }
};

for (const fixture of corpus) {
  record(`corpus/${fixture.name}`, () => {
    const records = [{ path: `${fixture.name}.${fixture.kind}`, kind: fixture.kind, content: fixture.source, baseLine: 1, baseColumn: 1 }];
    let findings: Finding[];
    try {
      findings = fixture.kind === 'astro' ? motion.analyzeAstroSource(records) : motion.analyzeMockupHtml(records);
    } catch (error) {
      if (!(error instanceof motion.MotionVocabularyInputError)) throw error;
      const diagnostic = error as Error & { code: string; line: number; column: number };
      findings = [{ code: diagnostic.code, line: diagnostic.line, column: diagnostic.column }];
    }
    const actualCodes = findings.map((finding) => finding.code).sort();
    const expectedCodes = [...fixture.expectedCodes].sort();
    if (JSON.stringify(actualCodes) !== JSON.stringify(expectedCodes)) {
      throw new Error(`expected ${expectedCodes.join(',') || 'pass'}, got ${actualCodes.join(',') || 'pass'}`);
    }
    if (fixture.expectedLine !== undefined) {
      const finding = findings[0];
      if (finding.line !== fixture.expectedLine || finding.column !== fixture.expectedColumn) {
        throw new Error(`expected ${fixture.expectedLine}:${fixture.expectedColumn}, got ${finding.line}:${finding.column}`);
      }
    }
  });
}

for (const malformed of [
  { kind: 'html', source: '<style>.reveal { opacity: 0; </style>', parser: 'postcss', code: 'MOTION_CSS_PARSE_ERROR' },
  {
    kind: 'html',
    source: "<style>[data-animate] { opacity: 0; transition: opacity .2s; }</style><script>const = ;</script>",
    parser: 'babel',
    code: 'MOTION_JS_PARSE_ERROR'
  }
]) {
  record(`malformed/${malformed.parser}`, () => {
    const fixturePath = `malformed-${malformed.kind}.html`;
    let diagnostic: (Error & { code?: string; parser?: string; file?: string; line?: number; column?: number }) | null = null;
    try {
      motion.analyzeMockupHtml([{ path: fixturePath, kind: malformed.kind, content: malformed.source, baseLine: 1, baseColumn: 1 }]);
    } catch (error) {
      if (error instanceof Error) diagnostic = error;
    }
    if (diagnostic === null
      || diagnostic.code !== malformed.code
      || diagnostic.parser !== malformed.parser
      || diagnostic.file !== fixturePath
      || diagnostic.line !== 1
      || diagnostic.column === undefined
      || diagnostic.column < 1) {
      throw new Error(`malformed ${malformed.parser} fixture did not return the expected typed diagnostic`);
    }
  });
}

for (const offsetFixture of [
  { name: 'frontmatter', source: "---\nconst = ;\n---\n<style>[data-animate] { opacity: 0; transition: opacity .2s; } [data-animate].shown { opacity: 1; }</style>", expectedLine: 2, expectedColumn: 7 },
  { name: 'script', source: "<style>[data-animate] { opacity: 0; transition: opacity .2s; } [data-animate].shown { opacity: 1; }</style>\n<main>\n<script>\nconst = ;\n</script>\n</main>", expectedLine: 4, expectedColumn: 7 }
]) {
  record(`offset/${offsetFixture.name}`, () => {
    try {
      motion.analyzeAstroSource([{ path: `${offsetFixture.name}-offset.astro`, kind: 'astro', content: offsetFixture.source, baseLine: 1, baseColumn: 1 }]);
      throw new Error(`${offsetFixture.name} offset fixture did not throw`);
    } catch (error) {
      const diagnostic = error as Error & { line?: number; column?: number };
      if (diagnostic.line !== offsetFixture.expectedLine || diagnostic.column !== offsetFixture.expectedColumn) {
        throw new Error(`expected ${offsetFixture.expectedLine}:${offsetFixture.expectedColumn}, got ${diagnostic.line}:${diagnostic.column}`);
      }
    }
  });
}

const observerPaths = [
  '.claude/skills/dev-build-astro/kit/pattern-motion-observer.js',
  '.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js'
];
for (const observerPath of observerPaths) {
  record(`observer/${observerPath}`, () => {
    const contract = motion.extractObserverContract(readFileSync(join(sourceRoot, observerPath), 'utf8'));
    if (contract.selector !== motion.MOTION_SELECTOR
      || contract.visibleClass !== motion.VISIBLE_CLASS
      || contract.delayAttribute !== motion.DELAY_ATTRIBUTE
      || contract.reducedMotionQuery !== motion.REDUCED_MOTION_QUERY) {
      throw new Error(`${motion.FAILURE_CODES.CONTRACT_DRIFT}:${observerPath}`);
    }
  });
}

record('observer/const-document-alias-selector', () => {
  const driver = ".querySelectorAll(motionSelector).forEach((element) => element.classList.add('motion-visible'));";
  const literal = motion.extractObserverContract(`const motionSelector = '[data-animate]'; document${driver}`);
  const alias = motion.extractObserverContract(`const motionSelector = '[data-animate]'; const d = document; d${driver}`);
  if (literal.selector !== motion.MOTION_SELECTOR || alias.selector !== literal.selector) {
    throw new Error(`expected alias selector ${literal.selector}, got ${alias.selector ?? 'none'}`);
  }
});

for (const skill of ['dev-build-astro', 'dev-create-pitch']) {
  record(`canonical-kit/${skill}`, () => {
    const cssPath = join(sourceRoot, `.claude/skills/${skill}/kit/pattern-motion-styles.css`);
    const observerPath = join(sourceRoot, `.claude/skills/${skill}/kit/pattern-motion-observer.js`);
    const findings = motion.analyzeAstroSource([
      { path: cssPath, kind: 'css', content: readFileSync(cssPath, 'utf8'), baseLine: 1, baseColumn: 1 },
      { path: observerPath, kind: 'js', content: readFileSync(observerPath, 'utf8'), baseLine: 1, baseColumn: 1 }
    ]);
    if (findings.length > 0) throw new Error(`${skill} canonical kit shape failed: ${JSON.stringify(findings)}`);
  });
}

const driftRoot = join(libraryRoot, 'fixtures/drift');
for (const fixture of readdirSync(driftRoot)) {
  record(`drift/${fixture}`, () => {
    const fixturePath = join(driftRoot, fixture);
    const expected = JSON.parse(readFileSync(join(fixturePath, 'expected-error.json'), 'utf8')) as { error: string };
    const contract = motion.extractObserverContract(readFileSync(join(fixturePath, 'observer.js'), 'utf8'));
    const actual = contract.selector === motion.MOTION_SELECTOR
      && contract.visibleClass === motion.VISIBLE_CLASS
      && contract.delayAttribute === motion.DELAY_ATTRIBUTE
      && contract.reducedMotionQuery === motion.REDUCED_MOTION_QUERY
      ? null
      : motion.FAILURE_CODES.CONTRACT_DRIFT;
    if (actual !== expected.error) throw new Error(`expected ${expected.error}, got ${actual ?? 'pass'}`);
  });
}

record('timing/zero-candidate-large-tree', () => {
  const largeTree = Array.from({ length: 1500 }, (_, index) => ({
    path: `components/component-${index}.js`,
    kind: 'js',
    content: 'const state = true;',
    baseLine: 1,
    baseColumn: 1
  }));
  const startedAt = performance.now();
  const largeFindings = motion.analyzeAstroSource(largeTree);
  if (largeFindings.length !== 0 || performance.now() - startedAt > 30000) {
    throw new Error('large-tree zero-candidate timing fixture failed');
  }
});

record('timing/candidates-present-large-tree', () => {
  const largeTree = Array.from({ length: 1500 }, (_, index) => ({
    path: `components/component-${index}.js`,
    kind: 'js',
    content: 'const state = true;',
    baseLine: 1,
    baseColumn: 1
  }));
  const candidateTree = [
    ...largeTree,
    {
      path: 'styles/reveal.css',
      kind: 'css',
      content: '[data-animate] { opacity: 0; transition: opacity .2s; } [data-animate].shown { opacity: 1; }',
      baseLine: 1,
      baseColumn: 1
    },
    {
      path: 'scripts/reveal.js',
      kind: 'js',
      content: "document.querySelectorAll('[data-animate]').forEach(element => element.classList.add('shown'));",
      baseLine: 1,
      baseColumn: 1
    }
  ];
  const candidateStartedAt = performance.now();
  const candidateFindings = motion.analyzeAstroSource(candidateTree);
  if (candidateFindings.length !== 0 || performance.now() - candidateStartedAt > 30000) {
    throw new Error('large-tree candidates-present timing fixture failed');
  }
});

const cliScript = join(libraryRoot, 'scripts/run-mockup-coverage.js');
const cliFixture = (name: string): string => join(libraryRoot, 'fixtures/cli', name);

record('cli/json-blocks-beside-reveal', () => {
  const run = spawnSync(process.execPath, [cliScript, cliFixture('json-blocks-beside-reveal.html')], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`expected exit 0, got ${run.status}: ${run.stderr.trim()}`);
  if (!run.stdout.includes('mockup-motion-coverage: ok (1 variants)')) {
    throw new Error(`expected ok summary line, got ${run.stdout.trim()}`);
  }
});

record('cli/record-pass', () => {
  const filePath = cliFixture('json-blocks-beside-reveal.html');
  const run = spawnSync(process.execPath, [cliScript, '--record', filePath], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`expected exit 0, got ${run.status}: ${run.stderr.trim()}`);
  const report = JSON.parse(run.stdout) as { files: { path: string; sha256: string; status: string; findings: unknown[] }[] };
  const entry = report.files.find((file) => file.path === filePath.replace(/\\/g, '/'));
  const expectedHash = createHash('sha256').update(readFileSync(filePath, 'utf8')).digest('hex');
  if (!entry || entry.status !== 'pass' || entry.sha256 !== expectedHash || entry.findings.length !== 0) {
    throw new Error(`record did not bind sha256/status: ${run.stdout.trim()}`);
  }
});

record('cli/record-fail', () => {
  const filePath = cliFixture('reveal-missing-driver.html');
  const run = spawnSync(process.execPath, [cliScript, '--record', filePath], { encoding: 'utf8' });
  if (run.status !== 1) throw new Error(`expected exit 1, got ${run.status}`);
  const report = JSON.parse(run.stdout) as { files: { path: string; sha256: string; status: string; findings: { code: string }[] }[] };
  const entry = report.files.find((file) => file.path === filePath.replace(/\\/g, '/'));
  if (!entry || entry.status !== 'fail' || !entry.findings.some((finding) => finding.code === 'MOTION_HIDE_WITHOUT_DRIVER')) {
    throw new Error(`fail record missing finding: ${run.stdout.trim()}`);
  }
});

record('cli/reveal-attribute-after-style', () => {
  const filePath = cliFixture('reveal-attribute-after-style.html');
  const run = spawnSync(process.execPath, [cliScript, '--record', filePath], { encoding: 'utf8' });
  if (run.status !== 1) throw new Error(`expected exit 1, got ${run.status}`);
  const report = JSON.parse(run.stdout) as { files: { status: string; findings: { code: string }[] }[] };
  if (report.files[0].status !== 'fail' || !report.files[0].findings.some((finding) => finding.code === 'MOTION_TERMINAL_STATE_MISSING')) {
    throw new Error(`hidden declared reveal passed: ${run.stdout.trim()}`);
  }
});

for (const failure of failures) console.log(`FAIL ${failure.name}: ${failure.message}`);
if (failures.length > 0) {
  throw new Error(`motion vocabulary fixture failures: ${failures.map((failure) => failure.name).join(', ')}`);
}
console.log(`PASS motion vocabulary fixtures (${corpus.length} corpus, ${readdirSync(driftRoot).length} drift)`);
