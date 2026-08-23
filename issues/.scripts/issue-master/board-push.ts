import * as fs from 'node:fs';
import * as path from 'node:path';
import { readConfig } from '../lifecycle';
import { boardChangedCount, boardHeader, renderBoard } from './board-render';
import { boardPushKnobs, evaluateBoardPush, type BoardPushDecision } from './board-policy';
import type { BoardPushState } from './board-model';
import { parseBoardPushState, writeBoardPushState } from './board-model';
import { BOARD_FILE_NAME, collectBoardRows, defaultBoardSourceEffects } from './board-sources';
import { livenessStatePath, readLivenessExtension, updateLivenessExtension } from './liveness-persistence';
import { ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY } from './board-model';
import type { JsonValue } from './liveness-model';

// Returns the repo-relative path of a freshly rendered board when the trigger policy says the
// operator is owed one, and null otherwise. Every write happens before the caller commits the
// wake, so a board is never promised in a prompt that was not sent.
export function decideBoardPush(controlRoot: string, workspaceId: string, unhealthy: boolean): string | null {
  const effects = defaultBoardSourceEffects(controlRoot);
  const rows = collectBoardRows(controlRoot, workspaceId, effects);
  const observedAt = effects.now();
  const previous = parseBoardPushState(readBoardExtensions(controlRoot, workspaceId));
  const decision = evaluateBoardPush(previous, rows, {
    knobs: boardPushKnobs(readConfig(controlRoot).orchestrator),
    nowMs: Date.parse(observedAt),
    observedAt,
    unhealthy,
    working: rows.some((row) => row.slots.includes('working'))
  });
  return finalizeBoardPush(
    decision,
    () => {
      const directory = path.dirname(livenessStatePath(controlRoot, workspaceId));
      const file = path.join(directory, BOARD_FILE_NAME);
      fs.writeFileSync(
        file,
        renderBoard(
          boardHeader(observedAt, effects.readCommit(controlRoot), boardChangedCount(previous.rows, rows)),
          rows,
          previous.rows
        ),
        'utf8'
      );
      return path.relative(controlRoot, file).replaceAll('\\', '/');
    },
    (nextState) =>
      updateLivenessExtension(
        controlRoot,
        workspaceId,
        ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY,
        () => writeBoardPushState({}, nextState)[ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]
      )
  );
}

export function finalizeBoardPush(
  decision: BoardPushDecision,
  renderArtifact: () => string,
  persist: (state: BoardPushState) => void
): string | null {
  if (decision.kind === 'hold') {
    persist(decision.nextState);
    return null;
  }
  const boardPath = renderArtifact();
  persist(decision.nextState);
  return boardPath;
}

function readBoardExtensions(controlRoot: string, workspaceId: string): Readonly<Record<string, JsonValue>> {
  const value = readLivenessExtension(controlRoot, workspaceId, ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY);
  return value === undefined ? {} : { [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: value };
}
