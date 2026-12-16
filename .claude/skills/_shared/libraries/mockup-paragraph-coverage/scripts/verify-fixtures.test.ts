import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { resolveRepoPathField } from '../../repo-paths';
import { runCoverage } from './lib/coverage-core';
import { extractMockupCorpus } from './lib/mockup-extractor';
import { normalizeText } from './lib/normalizer';
import { CoverageHalt, type CoverageReport, type SentenceReport, type SentenceStatus } from './lib/types';

interface ExpectedSentence {
  text: string;
  status: SentenceStatus;
  reason?: string;
}

interface ExpectedCorpusOccurrence {
  file: string;
  text: string;
  count: number;
}

interface ExpectedFixture {
  status: 'pass' | 'fail' | 'halt';
  mode: 'variant-fan-out' | 'per-page-mockup' | 'mockup-refine';
  failed_files?: string[];
  halt_code?: string;
  skipped_statuses?: string[];
  expected_sentences?: ExpectedSentence[];
  expected_corpus_occurrences?: ExpectedCorpusOccurrence[];
  invented_count?: number;
  checked_files?: string[];
  halt_contains?: string;
  selection?: { file: string };
  producer_inputs?: Record<string, unknown>;
}

const fixtureRoot = '.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures';
const runnerPath = '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts';

function readExpected(path: string): ExpectedFixture {
  return JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
}

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'expected.json'))) return [path];
    return fixtureDirectories(path);
  });
}

function writeHandoffs(path: string, expected: ExpectedFixture): { producerHandoffPath: string; testVerifyHandoffPath: string; producerLogPath: string; logPath: string; seededAssignments: boolean } {
  const producerHandoffPath = join(path, '.tmp', 'producer-handoff.json');
  const testVerifyHandoffPath = join(path, '.tmp', 'test-verify-handoff.json');
  const producerLogPath = join(path, '.tmp', 'producer.log');
  const logPath = join(path, '.tmp', 'coverage-report.json');
  rmSync(join(path, '.tmp'), { force: true, recursive: true });
  mkdirSync(dirname(producerHandoffPath), { recursive: true });

  const mockupsDir = join(path, 'mockups');
  const assignmentsPath = join(mockupsDir, '_variant-assignments.yaml');
  let seededAssignments = false;
  if (expected.mode === 'variant-fan-out' && !existsSync(assignmentsPath)) {
    const variants = readdirSync(mockupsDir)
      .filter((file) => file.endsWith('.html'))
      .sort()
      .map((file) => '  - id: ' + (file.match(/^variant-\d+/)?.[0] ?? file.replace(/\.html$/, '')) + '\n    path: ' + file);
    writeFileSync(assignmentsPath, 'variants:\n' + variants.join('\n') + '\n');
    seededAssignments = true;
  }

  const gateInputs: Record<string, unknown> = {};
  if (expected.selection !== undefined) {
    const statePath = join(path, '.tmp', 'state.md');
    const selectedAbs = join(mockupsDir, expected.selection.file);
    const hash = existsSync(selectedAbs)
      ? createHash('sha256').update(readFileSync(selectedAbs)).digest('hex')
      : 'missing-hash';
    writeFileSync(statePath, [
      '---',
      'selected_artifact_path: ' + expected.selection.file,
      'selected_artifact_hash: ' + hash,
      'selection_log:',
      '  - words: "fixture pick"',
      '    date: "2026-10-07"',
      '    source: batch',
      '---',
      '',
    ].join('\n'));
    gateInputs.state_path = statePath;
  }

  writeFileSync(producerHandoffPath, JSON.stringify({
    subroutines: expected.mode === 'per-page-mockup' ? ['prep/page-planner'] : ['prep/variant-planner'],
    inputs: {
      content_path: join(path, 'content'),
      output_path: join(path, 'mockups'),
      ...(expected.producer_inputs ?? {}),
    },
    outputs: {
      deliverable_dir: join(path, 'mockups'),
      log_path: producerLogPath,
    },
  }, null, 2));
  writeFileSync(testVerifyHandoffPath, JSON.stringify({
    inputs: {
      phase_handoff_path: producerHandoffPath,
      ...gateInputs,
    },
    outputs: {
      log_path: logPath,
    },
  }, null, 2));
  return { producerHandoffPath, testVerifyHandoffPath, producerLogPath, logPath, seededAssignments };
}

// selftest-in-core: fixtures run on a temp copy. writeHandoffs creates and
// deletes .tmp inside the fixture dir; against a committed dir that write
// races parallel members snapshotting or copying the tree.
function assertFixture(sourcePath: string): void {
  const scratch = mkdtempSync(join(tmpdir(), 'mockup-coverage-'));
  const path = join(scratch, 'fixture');
  try {
    cpSync(sourcePath, path, { recursive: true });
    const expected = readExpected(path);
    const { testVerifyHandoffPath, producerLogPath, logPath, seededAssignments } = writeHandoffs(path, expected);
    const reportPath = join(path, 'mockups', '_coverage-report.json');
    try {
      const report = runCoverage(testVerifyHandoffPath);
    const actualFailedFiles = report.failed_files.map((file) => file.replace(/\\/g, '/').split('/').pop()).sort();
    const expectedFailedFiles = (expected.failed_files ?? []).sort();
    const actualSkipped = Array.from(new Set(report.skipped.map((sentence) => sentence.status))).sort();
    const expectedSkipped = (expected.skipped_statuses ?? []).sort();
    const actualInvented = report.reports.reduce((count, fileReport) => count + fileReport.invented.length, 0);
    const failures: string[] = [];
    if (expected.status !== report.status) failures.push(`status ${report.status} != expected ${expected.status}`);
    if (expected.mode !== report.mode) failures.push(`mode ${report.mode} != expected ${expected.mode}`);
    if (JSON.stringify(actualFailedFiles) !== JSON.stringify(expectedFailedFiles)) {
      failures.push(`failed_files [${actualFailedFiles.join(', ')}] != expected [${expectedFailedFiles.join(', ')}]`);
    }
    if (JSON.stringify(actualSkipped) !== JSON.stringify(expectedSkipped)) {
      failures.push(`skipped [${actualSkipped.join(', ')}] != expected [${expectedSkipped.join(', ')}]`);
    }
    failures.push(...expectedSentencesMismatches(report, expected.expected_sentences));
      failures.push(...expectedCorpusOccurrencesMismatches(path, expected.expected_corpus_occurrences));
    if (expected.invented_count !== undefined && actualInvented !== expected.invented_count) {
      failures.push(`invented count ${actualInvented} != expected ${expected.invented_count}`);
    }
    if (expected.checked_files !== undefined) {
      const actualChecked = report.checked_files.map((file) => file.replace(/\\/g, '/').split('/').pop()).sort();
      if (JSON.stringify(actualChecked) !== JSON.stringify([...expected.checked_files].sort())) {
        failures.push(`checked_files [${actualChecked.join(', ')}] != expected [${expected.checked_files.join(', ')}]`);
      }
    }
    if (!existsSync(reportPath)) failures.push(`missing report file ${reportPath}`);
    if (existsSync(producerLogPath)) failures.push(`producer log_path ${producerLogPath} must not be written`);
    if (existsSync(logPath)) failures.push(`log_path ${logPath} must not be written`);
    if (failures.length > 0) throw new Error(failures.join('; '));
  } catch (error) {
    if (error instanceof CoverageHalt) {
      if (expected.status !== 'halt' || expected.halt_code !== error.code) {
        throw new Error(`halt ${error.code} (${error.message}) != expected ${expected.status}${expected.halt_code === undefined ? '' : `/${expected.halt_code}`}`);
      }
      if (expected.halt_contains !== undefined && !error.message.includes(expected.halt_contains)) {
        throw new Error(`halt message "${error.message}" missing "${expected.halt_contains}"`);
      }
      if (existsSync(producerLogPath)) throw new Error(`producer log_path ${producerLogPath} must not be written`);
      if (existsSync(logPath)) throw new Error(`log_path ${logPath} must not be written`);
      return;
    }
    throw error;
    } finally {
      rmSync(join(path, '.tmp'), { force: true, recursive: true });
      rmSync(reportPath, { force: true });
      if (seededAssignments) rmSync(join(path, 'mockups', '_variant-assignments.yaml'), { force: true });
    }
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
}

function expectedSentencesMismatches(report: CoverageReport, expected: ExpectedSentence[] | undefined): string[] {
  if (expected === undefined) return [];
  const actual = report.reports.flatMap((fileReport) => fileReport.sentences).map(sentenceExpectation).sort();
  const wanted = expected.map((sentence) => JSON.stringify(sentence)).sort();
  if (JSON.stringify(actual) === JSON.stringify(wanted)) return [];
  return [`expected_sentences [${actual.join(', ')}] != wanted [${wanted.join(', ')}]`];
}

function sentenceExpectation(sentence: SentenceReport): string {
  return JSON.stringify({
    text: sentence.text,
    status: sentence.status,
    reason: sentence.reason,
  });
}

function expectedCorpusOccurrencesMismatches(path: string, expected: ExpectedCorpusOccurrence[] | undefined): string[] {
  if (expected === undefined) return [];
  return expected.flatMap((occurrence) => {
    const corpus = extractMockupCorpus(join(path, 'mockups', occurrence.file));
    const actual = occurrenceCount(corpus.normalized_text, normalizeText(occurrence.text));
    return actual === occurrence.count ? [] : [`corpus occurrence "${occurrence.text}" count ${actual} != expected ${occurrence.count}`];
  });
}

function occurrenceCount(haystack: string, needle: string): number {
  let count = 0;
  let offset = 0;
  while (offset < haystack.length) {
    const index = haystack.indexOf(needle, offset);
    if (index === -1) return count;
    count += 1;
    offset = index + needle.length;
  }
  return count;
}

for (const path of fixtureDirectories(fixtureRoot)) {
  test(path, () => assertFixture(path));
}

test('cli prints one-line coverage summary and writes report under deliverable dir', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'mockup-coverage-cli-'));
  const path = join(scratch, 'basic');
  try {
    cpSync(join(fixtureRoot, 'known-pass', 'basic'), path, { recursive: true });
    const { testVerifyHandoffPath } = writeHandoffs(path, readExpected(path));
    const reportPath = join(path, 'mockups', '_coverage-report.json');
    const result = spawnSync('bun', [runnerPath, '--handoff', testVerifyHandoffPath], { encoding: 'utf8' });
    if (result.status !== 0) {
      throw new Error(`exit ${result.status}: ${result.stderr}`);
    }
    if (!/^COVERAGE pass matched=\d+ missing=0 invented=\d+$/.test(result.stdout.trim())) {
      throw new Error(`stdout "${result.stdout.trim()}" does not match the coverage summary line`);
    }
    if (!existsSync(reportPath)) throw new Error(`missing report file ${reportPath}`);
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});

// label-sentence-end criteria 1-2 and name-start-checked criteria 1-3: the
// CLI, run as the real process on the fixture, reports MATCHED for both
// spellings in the split mockup and MISSING for the bodyless one, MATCHED for
// a period label split across elements and at page end, and MISSING for a
// bodyless period label and a longer page-end name. A short piece the
// splitter cut inside a name (a title or an initial) is checked as the whole
// joined name: MATCHED in the split mockup when the full name and the
// description render in separate elements with other words between them, and
// MISSING when the title or initial is dropped or borrowed from another
// person on the page. The verdicts are read from the report the CLI writes,
// keyed by mockup file, so no outcome is aggregated away.
test('cli matches a split period label and a page-end label and misses bodyless, wrong-name and dropped-name renders', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'mockup-coverage-split-cli-'));
  const path = join(scratch, 'split-label-body');
  try {
    cpSync(join(fixtureRoot, 'edge', 'split-label-body'), path, { recursive: true });
    const { testVerifyHandoffPath } = writeHandoffs(path, readExpected(path));
    const reportPath = join(path, 'mockups', '_coverage-report.json');
    const result = spawnSync('bun', [runnerPath, '--handoff', testVerifyHandoffPath], { encoding: 'utf8' });
    if (result.status !== 1) {
      throw new Error(`expected exit 1 (variant-02 misses its body), got exit ${result.status}: stdout "${result.stdout.trim()}" stderr "${result.stderr.trim()}"`);
    }
    if (!/^COVERAGE fail matched=\d+ missing=19 invented=\d+$/.test(result.stdout.trim())) {
      throw new Error(`stdout "${result.stdout.trim()}" does not report exactly the nineteen missing sentences`);
    }
    if (!existsSync(reportPath)) throw new Error(`missing report file ${reportPath}`);
    const report = JSON.parse(readFileSync(reportPath, 'utf8')) as CoverageReport;
    const itemStatuses = (mockupName: string, needle: string): string[] => {
      const fileReport = report.reports.find((candidate) => candidate.mockup_file.endsWith(mockupName));
      if (fileReport === undefined) throw new Error(`no report for ${mockupName}`);
      return fileReport.sentences
        .filter((sentence) => sentence.text.includes(needle))
        .map((sentence) => `${sentence.text} => ${sentence.status}`)
        .sort();
    };
    const exactItemStatuses = (mockupName: string, text: string): string[] => {
      const fileReport = report.reports.find((candidate) => candidate.mockup_file.endsWith(mockupName));
      if (fileReport === undefined) throw new Error(`no report for ${mockupName}`);
      return fileReport.sentences
        .filter((sentence) => sentence.text === text)
        .map((sentence) => `${sentence.text} => ${sentence.status}`)
        .sort();
    };
    const wantedSplit = [
      '**Meridian booking note:** rooms open at nine => MATCHED',
      'Meridian booking note: rooms open at nine => MATCHED',
    ];
    const splitStatuses = itemStatuses('variant-01-split.html', 'Meridian booking note');
    if (JSON.stringify(splitStatuses) !== JSON.stringify(wantedSplit)) {
      throw new Error(`split mockup verdicts [${splitStatuses.join(', ')}] != wanted [${wantedSplit.join(', ')}]: both spellings must match when label and body render in separate elements`);
    }
    const wantedBodyless = [
      '**Meridian booking note:** rooms open at nine => MISSING',
      'Meridian booking note: rooms open at nine => MISSING',
    ];
    const bodylessStatuses = itemStatuses('variant-02-bodyless.html', 'Meridian booking note');
    if (JSON.stringify(bodylessStatuses) !== JSON.stringify(wantedBodyless)) {
      throw new Error(`bodyless mockup verdicts [${bodylessStatuses.join(', ')}] != wanted [${wantedBodyless.join(', ')}]: a render keeping the label but dropping the body must miss`);
    }
    const marine = '**Marine G.:** Registered Nurse with decades of care';
    const marineSplit = itemStatuses('variant-01-split.html', 'Marine G.');
    if (JSON.stringify(marineSplit) !== JSON.stringify([`${marine} => MATCHED`])) {
      throw new Error(`split mockup Marine verdicts [${marineSplit.join(', ')}]: a period label rendered as its own element with other words between must match`);
    }
    const marineBodyless = itemStatuses('variant-02-bodyless.html', 'Marine G.');
    if (JSON.stringify(marineBodyless) !== JSON.stringify([`${marine} => MISSING`])) {
      throw new Error(`bodyless mockup Marine verdicts [${marineBodyless.join(', ')}]: a render keeping the period label but dropping its text must miss`);
    }
    const marinePageEnd = itemStatuses('variant-03-page-end.html', 'Marine G.');
    if (JSON.stringify(marinePageEnd) !== JSON.stringify([`${marine} => MATCHED`])) {
      throw new Error(`page-end mockup Marine verdicts [${marinePageEnd.join(', ')}]: a period label that is the last text on the page must match`);
    }
    const marineWrongName = itemStatuses('variant-04-page-end-name.html', 'Marine G.');
    if (JSON.stringify(marineWrongName) !== JSON.stringify([`${marine} => MISSING`])) {
      throw new Error(`page-end-name mockup Marine verdicts [${marineWrongName.join(', ')}]: a page ending in a longer name must miss`);
    }
    // name-start-checked criterion 3: the full joined name in a heading
    // and the description in a separate element, with other words between
    // them, matches for all three writer lines in the split mockup.
    const splitNames: Array<[string, string[]]> = [
      ['dr. smith', ['dr. smith => MATCHED']],
      ['john d. smith', ['john d. smith => MATCHED', 'john d. smith => MATCHED']],
      ['dr. john d. smith', ['dr. john d. smith => MATCHED']],
    ];
    for (const [name, wanted] of splitNames) {
      const actual = exactItemStatuses('variant-01-split.html', name);
      if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
        throw new Error(`split mockup name verdicts for "${name}" [${actual.join(', ')}] != wanted [${wanted.join(', ')}]: the full joined name in a heading and the description in a separate element with other words between must match`);
      }
    }
    const splitTails = itemStatuses('variant-01-split.html', 'Smith:** Registered Nurse in IV therapy');
    const wantedSplitTails = [
      'Smith:** Registered Nurse in IV therapy => MATCHED',
      'Smith:** Registered Nurse in IV therapy => MATCHED',
      'Smith:** Registered Nurse in IV therapy => MATCHED',
    ];
    if (JSON.stringify(splitTails) !== JSON.stringify(wantedSplitTails)) {
      throw new Error(`split mockup description verdicts [${splitTails.join(', ')}] != wanted [${wantedSplitTails.join(', ')}]: the description after each joined name must match in its separate element`);
    }
    // name-start-checked criterion 1: a dropped title misses, also when
    // another doctor is named on the page.
    const droppedTitle = exactItemStatuses('variant-05-dropped.html', 'dr. smith');
    if (JSON.stringify(droppedTitle) !== JSON.stringify(['dr. smith => MISSING'])) {
      throw new Error(`dropped-title mockup verdicts [${droppedTitle.join(', ')}]: a mockup showing only Smith and the description must miss dr. smith`);
    }
    const borrowedTitle = exactItemStatuses('variant-06-borrowed.html', 'dr. smith');
    if (JSON.stringify(borrowedTitle) !== JSON.stringify(['dr. smith => MISSING'])) {
      throw new Error(`borrowed-title mockup verdicts [${borrowedTitle.join(', ')}]: another doctor on the page must not satisfy dr. smith`);
    }
    // name-start-checked criterion 2: a dropped initial misses, and a
    // dropped title beside another person with the title and initial
    // misses the whole joined name.
    const droppedInitial = exactItemStatuses('variant-05-dropped.html', 'john d. smith');
    if (JSON.stringify(droppedInitial) !== JSON.stringify(['john d. smith => MISSING', 'john d. smith => MISSING'])) {
      throw new Error(`dropped-initial mockup verdicts [${droppedInitial.join(', ')}]: a mockup showing John Smith must miss john d. smith`);
    }
    const droppedFullTitle = exactItemStatuses('variant-05-dropped.html', 'dr. john d. smith');
    if (JSON.stringify(droppedFullTitle) !== JSON.stringify(['dr. john d. smith => MISSING'])) {
      throw new Error(`dropped-title mockup verdicts [${droppedFullTitle.join(', ')}]: a mockup showing John Smith must miss dr. john d. smith`);
    }
    const borrowedFullName = exactItemStatuses('variant-06-borrowed.html', 'dr. john d. smith');
    if (JSON.stringify(borrowedFullName) !== JSON.stringify(['dr. john d. smith => MISSING'])) {
      throw new Error(`borrowed-name mockup verdicts [${borrowedFullName.join(', ')}]: another Dr. John D. on the page must not satisfy dr. john d. smith`);
    }
    const borrowedInitialKept = exactItemStatuses('variant-06-borrowed.html', 'john d. smith');
    if (JSON.stringify(borrowedInitialKept) !== JSON.stringify(['john d. smith => MATCHED', 'john d. smith => MATCHED'])) {
      throw new Error(`borrowed-name mockup verdicts [${borrowedInitialKept.join(', ')}]: the rendered John D. Smith heading must match john d. smith`);
    }
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});

// matcher-owns-label-pair criterion 3, second half: the split label-body rule
// has one definition, in the shared matcher. Render data-extractor.ts had its
// own copy (`labelBodyPair`) plus two spreads passing it into the pair field,
// and types.ts declared the field; this scan fails while any of those survive
// or when the matcher's own copy disappears.
test('the split label-body rule is defined only in the shared matcher', () => {
  const extractor = readFileSync('.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts', 'utf8');
  if (/labelBodyPair/.test(extractor)) {
    throw new Error('data-extractor.ts still carries the pair producer: the split rule must live only in mockup-paragraph-coverage/scripts/lib/matcher.ts');
  }
  if (/\.\.\.\(pair === undefined \? \{\} : \{ pair \}\)/.test(extractor)) {
    throw new Error('data-extractor.ts still spreads pair into paragraphs');
  }
  const types = readFileSync('.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts', 'utf8');
  if (/^\s+pair\?:/m.test(types)) {
    throw new Error('types.ts still declares the WriterSentence pair field');
  }
  const matcher = readFileSync('.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts', 'utf8');
  if (!/function labelBodyPair/.test(matcher)) {
    throw new Error('matcher.ts no longer defines the split label-body rule');
  }
});

// Gate inputs: assignments_path and state_path are read from the test-verify
// (gate) handoff, never from the producer handoff; the gate names the
// mockups-prep handoff.
const fanOutFixture = join(fixtureRoot, 'edge', 'variant-fan-out');

function withFanOutCopy(run: (path: string, plan: string) => void): void {
  const scratch = mkdtempSync(join(tmpdir(), 'mockup-coverage-gate-'));
  const path = join(scratch, 'fixture');
  try {
    cpSync(fanOutFixture, path, { recursive: true });
    const plan = join(path, 'plan', '_variant-assignments.yaml');
    mkdirSync(dirname(plan), { recursive: true });
    writeFileSync(plan, 'variants:\n  - id: variant-01\n    path: variant-01-clean.html\n');
    run(path, plan);
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
}

function writeJson(path: string, value: unknown): string {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2));
  return path;
}

function prepHandoff(path: string, extraInputs: Record<string, unknown>): string {
  return writeJson(join(path, '.tmp', 'prep-handoff.json'), {
    subroutines: ['prep/variant-planner'],
    inputs: { content_path: join(path, 'content'), output_path: join(path, 'mockups'), ...extraInputs },
    outputs: { deliverable_dir: join(path, 'mockups') },
  });
}

function finalizeHandoff(path: string, plan: string, content: { content_path?: string } = {}): string {
  return writeJson(join(path, '.tmp', 'finalize-handoff.json'), {
    phase: 'mockups-finalize',
    scope: 'finalize',
    inputs: {
      assignments_path: plan,
      output_path: join(path, 'mockups'),
      master_handoff_path: join(path, '.tmp', 'prep-handoff.json'),
      design_system_path: join(path, 'tokens'),
      ...content,
    },
    outputs: { deliverable_dir: join(path, 'mockups'), log_path: join(path, '.tmp', 'finalize.log') },
  });
}

function gateHandoff(path: string, phaseHandoffPath: string, extraInputs: Record<string, unknown>): string {
  return writeJson(join(path, '.tmp', 'gate-handoff.json'), {
    inputs: { phase_handoff_path: phaseHandoffPath, ...extraInputs },
    outputs: { log_path: join(path, '.tmp', 'gate.log') },
  });
}

function coverageHalt(run: () => unknown): CoverageHalt {
  try {
    run();
  } catch (error) {
    if (error instanceof CoverageHalt) return error;
    throw error;
  }
  throw new Error('expected a CoverageHalt; coverage returned a report');
}

test('gate assignments_path declares the active set the gate checks', () => {
  withFanOutCopy((path, plan) => {
    const report = runCoverage(gateHandoff(path, prepHandoff(path, {}), { assignments_path: plan }));
    const checked = report.checked_files.map((file) => file.replace(/\\/g, '/').split('/').pop());
    if (JSON.stringify(checked) !== JSON.stringify(['variant-01-clean.html'])) {
      throw new Error(`checked_files [${checked.join(', ')}] != expected [variant-01-clean.html]`);
    }
  });
});

test('a canonical gate state_path narrows coverage to the selected variant', (): void => {
  withFanOutCopy((path: string, plan: string): void => {
    writeFileSync(plan, 'variants:\n  - {id: variant-01, path: variant-01-clean.html}\n  - {id: variant-02, path: variant-02-bold.html}\n');
    const stateField: string = '/.spec/workspaces/website/orchestrator/state.md';
    const statePath: string = resolveRepoPathField(stateField);
    mkdirSync(dirname(statePath), { recursive: true });
    writeFileSync(statePath, '---\nselected_artifact_path: variant-01-clean.html\n---\n');

    const gatePath: string = gateHandoff(path, prepHandoff(path, {}), { assignments_path: plan, state_path: stateField });
    const report: CoverageReport = runCoverage(gatePath);
    expect(report.checked_files).toEqual([join(path, 'mockups', 'variant-01-clean.html')]);
  });
});

test('a producer-handoff assignments_path is not a coverage input', () => {
  withFanOutCopy((path, plan) => {
    const halt = coverageHalt(() => runCoverage(gateHandoff(path, prepHandoff(path, { assignments_path: plan }), {})));
    if (halt.code !== 'MISSING_INPUT' || !halt.message.includes('no declared active set')) {
      throw new Error(`halt ${halt.code} (${halt.message}) != MISSING_INPUT no declared active set`);
    }
  });
});

test('a gate handoff naming the finalize handoff halts MISSING_INPUT naming the mockups-prep handoff', () => {
  withFanOutCopy((path, plan) => {
    const halt = coverageHalt(() => runCoverage(gateHandoff(path, finalizeHandoff(path, plan), {})));
    if (halt.code !== 'MISSING_INPUT' || !halt.message.includes('mockups-prep')) {
      throw new Error(`halt ${halt.code} (${halt.message}) != MISSING_INPUT naming mockups-prep`);
    }
  });
});

test('the gate refuses a finalize handoff carrying content_path', (): void => {
  withFanOutCopy((path: string, plan: string): void => {
    const finalizePath: string = finalizeHandoff(path, plan, { content_path: join(path, 'content') });
    const gatePath: string = gateHandoff(path, finalizePath, { assignments_path: plan });
    const halt: CoverageHalt = coverageHalt((): CoverageReport => runCoverage(gatePath));
    expect(halt.code).toBe('MISSING_INPUT');
    expect(halt.message).toContain('mockups-prep');
  });
});

test('a finalize handoff passed directly halts MISSING_INPUT without the gate-only mockups-prep message', () => {
  withFanOutCopy((path, plan) => {
    const halt = coverageHalt(() => runCoverage(finalizeHandoff(path, plan)));
    if (halt.code !== 'MISSING_INPUT' || halt.message.includes('mockups-prep')) {
      throw new Error(`halt ${halt.code} (${halt.message}) != MISSING_INPUT without mockups-prep`);
    }
  });
});
