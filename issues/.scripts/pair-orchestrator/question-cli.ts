import * as path from 'path';
import { normalizeRepoPath, readConfig, resolveControlRoot } from '../lifecycle';
import {
  PENDING_QUESTION_PROTOCOL,
  parsePendingQuestionMarker,
  renderPendingQuestionMarker,
  type PendingQuestionMarker
} from './pending-question-codec';
import {
  closePendingQuestionMarker,
  openPendingQuestionMarker,
  pendingQuestionMarkerPath
} from './pending-question-store';

const QUESTION_USAGE =
  'Usage: pair-orchestrator.ts question open --pane <id> --question <id> | question close --pane <id>';

function parseQuestionOpenArgs(argv: readonly string[]): { paneId: string; questionId: string } {
  if (
    argv.length !== 4 ||
    argv[0] !== '--pane' ||
    argv[1].length === 0 ||
    argv[2] !== '--question' ||
    argv[3].length === 0
  )
    throw new Error(QUESTION_USAGE);
  return { paneId: argv[1], questionId: argv[3] };
}

function parseQuestionCloseArgs(argv: readonly string[]): string {
  if (argv.length !== 2 || argv[0] !== '--pane' || argv[1].length === 0) throw new Error(QUESTION_USAGE);
  return argv[1];
}

function runQuestionOpen(argv: readonly string[], controlRoot: string): void {
  const { paneId, questionId } = parseQuestionOpenArgs(argv);
  const marker: PendingQuestionMarker = {
    protocol: PENDING_QUESTION_PROTOCOL,
    pane_id: paneId,
    question_id: questionId,
    opened_at: new Date().toISOString()
  };
  const filePath = pendingQuestionMarkerPath(controlRoot, paneId);
  parsePendingQuestionMarker(renderPendingQuestionMarker(marker), filePath);
  openPendingQuestionMarker({ controlRoot, marker });
  console.log(
    JSON.stringify({
      outcome: 'opened',
      paneId,
      questionId,
      filePath: normalizeRepoPath(path.relative(controlRoot, filePath))
    })
  );
}

function runQuestionClose(argv: readonly string[], controlRoot: string): void {
  const paneId = parseQuestionCloseArgs(argv);
  const result = closePendingQuestionMarker({ controlRoot, paneId });
  console.log(
    JSON.stringify({
      ...result,
      filePath: normalizeRepoPath(path.relative(controlRoot, result.filePath))
    })
  );
}

export function runQuestionCli(argv: readonly string[], execRoot: string): Promise<number> {
  return Promise.resolve().then(() => {
    const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
    const [verb, ...args] = argv;
    if (verb === 'open') runQuestionOpen(args, controlRoot);
    else if (verb === 'close') runQuestionClose(args, controlRoot);
    else throw new Error(QUESTION_USAGE);
    return 0;
  });
}
