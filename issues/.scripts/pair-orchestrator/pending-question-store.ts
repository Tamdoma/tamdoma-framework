import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import { BoundaryParseError } from './command-boundaries';
import type { PendingQuestionMarker } from './pending-question-codec';
import {
  PENDING_QUESTION_DIRECTORY,
  PENDING_QUESTION_FILE_EXTENSION,
  parsePendingQuestionMarker,
  pendingQuestionFileName,
  pendingQuestionPaneId,
  renderPendingQuestionMarker
} from './pending-question-codec';

export function pendingQuestionDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...PENDING_QUESTION_DIRECTORY.split('/'));
}

export function pendingQuestionMarkerPath(controlRoot: string, paneId: string): string {
  return path.join(pendingQuestionDirectory(controlRoot), pendingQuestionFileName(paneId));
}

export interface PendingQuestionMarkerFailure {
  filePath: string;
  paneId: string | undefined;
  error: BoundaryParseError;
}

export interface PendingQuestionMarkerScan {
  markers: readonly PendingQuestionMarker[];
  failures: readonly PendingQuestionMarkerFailure[];
}

export function pendingQuestionFailureField(failure: PendingQuestionMarkerFailure): string {
  return failure.error.source.slice(failure.filePath.length + 1);
}

export function pendingQuestionFailureWarning(failure: PendingQuestionMarkerFailure): string {
  const reason = failure.error.message;
  return JSON.stringify({
    kind: 'pending-question-marker-refused',
    path: failure.filePath,
    field: pendingQuestionFailureField(failure),
    reason
  });
}

function missingPath(error: unknown): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT';
}

function removedMarker(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as NodeJS.ErrnoException).code;
  return code === 'ENOENT';
}

function markerEntries(directory: string): readonly string[] {
  try {
    return fs.readdirSync(directory).filter((entry) => entry.endsWith(PENDING_QUESTION_FILE_EXTENSION));
  } catch (error) {
    if (missingPath(error)) return [];
    throw error;
  }
}

function readMarker(
  directory: string,
  entry: string,
  readFile: (filePath: string) => string
): PendingQuestionMarker | PendingQuestionMarkerFailure | null {
  const filePath = path.join(directory, entry);
  let paneId: string | undefined;
  try {
    paneId = pendingQuestionPaneId(entry, filePath);
    return parsePendingQuestionMarker(readFile(filePath), filePath, entry);
  } catch (error) {
    if (removedMarker(error)) return null;
    if (!(error instanceof BoundaryParseError)) throw error;
    return { filePath, paneId, error };
  }
}

export function readPendingQuestionMarkers(
  controlRoot: string,
  readFile: (filePath: string) => string = (filePath) => fs.readFileSync(filePath, 'utf8')
): PendingQuestionMarkerScan {
  const directory = pendingQuestionDirectory(controlRoot);
  const results = markerEntries(directory).map((entry) => readMarker(directory, entry, readFile));
  return {
    markers: results.filter((result): result is PendingQuestionMarker => result !== null && !('error' in result)),
    failures: results.filter((result): result is PendingQuestionMarkerFailure => result !== null && 'error' in result)
  };
}

export function openPendingQuestionMarker(request: { controlRoot: string; marker: PendingQuestionMarker }): string {
  const filePath = pendingQuestionMarkerPath(request.controlRoot, request.marker.pane_id);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderPendingQuestionMarker(request.marker), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
  return filePath;
}

export interface PendingQuestionCloseResult {
  outcome: 'closed' | 'absent';
  paneId: string;
  filePath: string;
}

export function closePendingQuestionMarker(request: {
  controlRoot: string;
  paneId: string;
}): PendingQuestionCloseResult {
  const filePath = pendingQuestionMarkerPath(request.controlRoot, request.paneId);
  try {
    fs.unlinkSync(filePath);
    return { outcome: 'closed', paneId: request.paneId, filePath };
  } catch (error) {
    if (!missingPath(error)) throw error;
    return { outcome: 'absent', paneId: request.paneId, filePath };
  }
}
