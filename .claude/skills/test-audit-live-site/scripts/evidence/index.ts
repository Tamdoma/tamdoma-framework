// Assembles every evidence row for one run folder.

import { answerRows } from './answers';
import { loadRun } from './load';
import { pageEvidenceRows } from './pages';
import { recordEvidenceRows } from './records';
import type { EvidenceRow, RunData } from './load';

export function buildRows(run: RunData): EvidenceRow[] {
	return [...answerRows(run), ...pageEvidenceRows(run), ...recordEvidenceRows(run)];
}

export function buildEvidenceRows(runDir: string): EvidenceRow[] {
	return buildRows(loadRun(runDir));
}
