import type { GitEvidence, GitEvidenceRequest } from './session-rotation-codec';

export interface HandoffFile {
  date: string;
  name: string;
  session: number;
}

export function highestRootHandoff(names: readonly string[]): HandoffFile | null {
  const parsed = names.flatMap((name): HandoffFile[] => {
    const match = /^HANDOFF-(\d{4}-\d{2}-\d{2})-session(\d+)\.md$/.exec(name);
    if (match === null) return [];
    return [{ date: match[1], name, session: Number(match[2]) }];
  });
  return parsed.sort((left, right) => right.session - left.session || right.name.localeCompare(left.name))[0] ?? null;
}

// A control root that has never rotated has no predecessor; the empty case is
// session zero, so the first rotation targets session one.
export function expectedSuccessorPath(predecessor: HandoffFile | null, localDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate))
    throw new Error(`Expected local YYYY-MM-DD date, got ${JSON.stringify(localDate)}`);
  return `HANDOFF-${localDate}-session${(predecessor?.session ?? 0) + 1}.md`;
}

function addingCommits(raw: string, expectedPath: string): readonly string[] {
  let commit: string | null = null;
  const commits: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith('commit:')) {
      commit = line.slice('commit:'.length).trim();
      continue;
    }
    if (commit !== null && line === `A\t${expectedPath}`) commits.push(commit);
  }
  return commits;
}

export function evaluateGitEvidence(request: GitEvidenceRequest): GitEvidence {
  if (request.mergeBase.trim() !== request.baselineHead)
    return {
      kind: 'failed',
      observedHead: request.observedHead,
      reason: 'baseline is not an ancestor of observed HEAD'
    };
  const commits = addingCommits(request.addLog, request.expectedPath);
  if (commits.length === 0)
    return {
      kind: 'pending',
      observedHead: request.observedHead,
      reason: 'expected successor add commit not observed'
    };
  if (commits.length > 1)
    return {
      kind: 'failed',
      observedHead: request.observedHead,
      reason: 'multiple add commits observed for expected successor'
    };
  if (!request.pathExists)
    return {
      kind: 'failed',
      observedHead: request.observedHead,
      reason: 'expected successor is absent at observed HEAD'
    };
  return { kind: 'verified', observedHead: request.observedHead, addingCommit: commits[0] };
}
