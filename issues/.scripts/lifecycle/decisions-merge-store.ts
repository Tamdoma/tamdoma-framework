#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseAlignmentAgainstPositions } from './alignment-codec';
import { ALIGNMENT_FILE_NAME } from './alignment-codec';
import { parseDecisionTable } from './decision-table-codec';
import type { MergedDecision } from './decisions-merge';
import { DecisionsMergeError, mergeAgreedDecisions, renderMergedDecisions } from './decisions-merge';
import type { RunStatusLocator } from './repository-discovery';
import { normalizeRepoPath } from './run-status-protocol';
import { resolveRunStatusTarget } from './run-status-store';

// The disk half of `decisions-merge.ts`. Both lanes debate in `planning/`, so the alignment artifact
// and the two decision tables always live there whichever phase the merged section is destined for.
//
// Strict by design: this verb is invoked deliberately, so a missing or codec-refused input is
// reported by name rather than answered with an empty section. The packet generator's fail-closed
// read of the same three files is `context-packet-artifacts.ts`.

const PLANNING_FOLDER = 'planning';

export interface MergedDecisionsReport {
  alignmentPath: string;
  decisions: readonly MergedDecision[];
  markdown: string;
}

function readRequired(controlRoot: string, repoPath: string): string {
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) throw new DecisionsMergeError(repoPath, 'to exist before the decisions merge');
  return fs.readFileSync(absolutePath, 'utf8');
}

export function mergeDecisionsForTarget(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): MergedDecisionsReport {
  const target = resolveRunStatusTarget(request);
  const artifactRoot = normalizeRepoPath(path.dirname(target.repoPath));
  const folder = `${artifactRoot}/${PLANNING_FOLDER}`;
  const positions = {
    a: readRequired(target.controlRoot, `${folder}/a.md`),
    b: readRequired(target.controlRoot, `${folder}/b.md`)
  };
  const alignmentPath = `${folder}/${ALIGNMENT_FILE_NAME}`;
  const alignment = parseAlignmentAgainstPositions(
    readRequired(target.controlRoot, alignmentPath),
    alignmentPath,
    positions
  );
  const decisions = mergeAgreedDecisions(
    alignment,
    {
      a: parseDecisionTable(positions.a, `${folder}/a.md`),
      b: parseDecisionTable(positions.b, `${folder}/b.md`)
    },
    alignmentPath
  );
  return { alignmentPath, decisions, markdown: renderMergedDecisions(decisions) };
}
