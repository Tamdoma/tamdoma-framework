#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BoundaryParseError } from './command-boundaries';
import {
  PENDING_QUESTION_DIRECTORY,
  PENDING_QUESTION_PROTOCOL,
  parsePendingQuestionMarker,
  pendingQuestionFileName,
  renderPendingQuestionMarker,
  type PendingQuestionMarker
} from './pending-question-codec';
import {
  closePendingQuestionMarker,
  openPendingQuestionMarker,
  pendingQuestionDirectory,
  pendingQuestionMarkerPath,
  readPendingQuestionMarkers
} from './pending-question-store';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const MARKER: PendingQuestionMarker = {
  protocol: PENDING_QUESTION_PROTOCOL,
  pane_id: 'pane/one',
  question_id: 'question-1',
  opened_at: '2026-08-18T10:00:00.000Z'
};

function refusal(action: () => void, pathFragment: string, field: string): void {
  try {
    action();
  } catch (error) {
    assert(error instanceof BoundaryParseError, 'expected the pair-orchestrator boundary error class');
    assert(error.source.includes(pathFragment), `expected refusal source to name ${pathFragment}`);
    assert(error.source.includes(field) || error.message.includes(field), `expected refusal to name ${field}`);
    return;
  }
  throw new Error('expected a pending-question refusal');
}

function runCodecSelfTests(): void {
  const source = path.join(PENDING_QUESTION_DIRECTORY, pendingQuestionFileName(MARKER.pane_id));
  const rendered = renderPendingQuestionMarker(MARKER);
  assert(
    parsePendingQuestionMarker(rendered, source).opened_at === MARKER.opened_at,
    'expected a valid marker to round-trip'
  );
  assert(
    renderPendingQuestionMarker(parsePendingQuestionMarker(rendered, source)) === rendered,
    'expected marker rendering to be byte-stable'
  );
  refusal(() => parsePendingQuestionMarker('{', source), source, 'marker');
  refusal(
    () => parsePendingQuestionMarker(rendered.replace(PENDING_QUESTION_PROTOCOL, 'pending-question/v0'), source),
    source,
    'protocol'
  );
  const mismatchPath = path.join(PENDING_QUESTION_DIRECTORY, 'other.json');
  refusal(() => parsePendingQuestionMarker(rendered, mismatchPath), mismatchPath, 'pane_id');
  refusal(() => parsePendingQuestionMarker(rendered.replace('pane/one', ''), source), source, 'pane_id');
  refusal(
    () => parsePendingQuestionMarker(rendered.replace('question-1', String.raw`question-\n`), source),
    source,
    'question_id'
  );
  refusal(
    () => parsePendingQuestionMarker(rendered.replace(MARKER.opened_at, '2026-08-18T10:00:00Z'), source),
    source,
    'opened_at'
  );
  refusal(() => pendingQuestionFileName(''), PENDING_QUESTION_DIRECTORY, 'pane_id');
}

function runQuestionCliSelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pending-question-cli-'));
  try {
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'issues', 'config.yaml'),
      [
        'issues_root: issues',
        'scripts_dir: issues/.scripts',
        'worktree_root: issues/worktrees',
        'branch_prefix: worktree-',
        'grounding: none',
        ''
      ].join('\n'),
      'utf8'
    );
    runExecFileSync('git', ['init', '--quiet'], { cwd: root, stdio: 'ignore' });
    const env = { ...process.env };
    delete env.HERDR_BIN_PATH;
    delete env.HERDR_PANE_ID;
    delete env.HERDR_WORKSPACE_ID;
    const entry = path.join(import.meta.dir, '..', 'pair-orchestrator.ts');
    const run = (args: readonly string[]): string =>
      runExecFileSync(process.execPath, [entry, 'question', ...args], { cwd: root, encoding: 'utf8', env }).trim();
    assert(
      run(['open', '--pane', 'pane/one', '--question', 'question-1']).includes('"outcome":"opened"'),
      'expected CLI open outcome'
    );
    assert(readPendingQuestionMarkers(root).markers.length === 1, 'expected CLI open to write one marker');
    assert(run(['close', '--pane', 'pane/one']).includes('"outcome":"closed"'), 'expected CLI close outcome');
    assert(run(['close', '--pane', 'pane/one']).includes('"outcome":"absent"'), 'expected CLI absent outcome');
    try {
      run(['close', '--pane', 'pane\n']);
      throw new Error('expected control-character pane refusal');
    } catch (error) {
      assert(String(error).includes('control characters'), 'expected close to refuse control characters');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runStoreSelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pending-question-'));
  try {
    const directory = pendingQuestionDirectory(root);
    const markerPath = pendingQuestionMarkerPath(root, MARKER.pane_id);
    assert(readPendingQuestionMarkers(root).markers.length === 0, 'expected an absent marker directory to be empty');
    openPendingQuestionMarker({ controlRoot: root, marker: MARKER });
    fs.writeFileSync(`${markerPath}.write-old`, '{', 'utf8');
    assert(readPendingQuestionMarkers(root).markers.length === 1, 'expected temporary files to be excluded');
    const siblingMarker: PendingQuestionMarker = { ...MARKER, pane_id: 'pane/two', question_id: 'question-2' };
    openPendingQuestionMarker({ controlRoot: root, marker: siblingMarker });
    let removedDuringRead = false;
    const raced = readPendingQuestionMarkers(root, (filePath) => {
      if (!removedDuringRead && filePath === markerPath) {
        fs.unlinkSync(filePath);
        removedDuringRead = true;
      }
      return fs.readFileSync(filePath, 'utf8');
    });
    assert(removedDuringRead, 'expected the race fixture to remove a marker during the read');
    assert(
      raced.markers.some((marker) => marker.pane_id === siblingMarker.pane_id),
      'expected a sibling marker to survive a concurrent removal'
    );
    try {
      readPendingQuestionMarkers(root, (): never => {
        throw Object.assign(new Error('marker directory replaced'), { code: 'ENOTDIR' });
      });
      throw new Error('expected a per-entry ENOTDIR failure to propagate');
    } catch (error) {
      assert(
        error instanceof Error && error.message === 'marker directory replaced',
        'expected a directory-replacement race to remain a fatal I/O failure'
      );
    }
    openPendingQuestionMarker({ controlRoot: root, marker: MARKER });
    const malformedPath = path.join(directory, pendingQuestionFileName('pane/two'));
    fs.writeFileSync(malformedPath, '{', 'utf8');
    const malformed = readPendingQuestionMarkers(root).failures.find((failure) => failure.filePath === malformedPath);
    assert(malformed?.paneId === 'pane/two', 'expected malformed bodies to associate by filename first');
    const mismatchPath = path.join(directory, 'other.json');
    refusal(
      () => parsePendingQuestionMarker(renderPendingQuestionMarker(MARKER), mismatchPath),
      mismatchPath,
      'pane_id'
    );
    fs.writeFileSync(path.join(directory, 'not-base64!.json'), '{}', 'utf8');
    const badName = readPendingQuestionMarkers(root).failures.find((failure) =>
      failure.filePath.endsWith('not-base64!.json')
    );
    assert(badName?.paneId === undefined, 'expected malformed filenames to have no pane association');
    const closed = closePendingQuestionMarker({ controlRoot: root, paneId: MARKER.pane_id });
    assert(closed.outcome === 'closed' && !fs.existsSync(markerPath), 'expected close to remove the final marker');
    assert(
      closePendingQuestionMarker({ controlRoot: root, paneId: MARKER.pane_id }).outcome === 'absent',
      'expected a second close to report absence'
    );
    fs.rmSync(directory, { recursive: true, force: true });
    fs.writeFileSync(directory, 'not a directory', 'utf8');
    try {
      readPendingQuestionMarkers(root);
      throw new Error('expected directory failures to propagate');
    } catch (error) {
      assert(
        error instanceof Error && error.message.includes('ENOTDIR'),
        'expected the directory failure to propagate'
      );
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function runPendingQuestionSelfTests(): void {
  runCodecSelfTests();
  runQuestionCliSelfTests();
  runStoreSelfTests();
}

if (import.meta.main) {
  runPendingQuestionSelfTests();
  console.log('pending-question: self-test passed');
}
