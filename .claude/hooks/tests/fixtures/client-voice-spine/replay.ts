/**
 * Shared replay helpers for the committed client-voice recordings:
 * landing (fixtures/client-voice-spine/landing/<case>/, written by
 * scripts/capture-landing.ts) and website
 * (fixtures/client-voice-spine/website/<case>/, written by
 * scripts/capture-website.ts).
 */
import * as fs from 'fs';
import * as path from 'path';
import { checkChildTier } from '../../../../workflow/scripts/lib/session-trace';
import type { SessionRecord, TierCheck, TranscriptEntry } from '../../../../workflow/scripts/lib/session-trace';

export const landingRoot: string = path.join(import.meta.dir, 'landing');
export const websiteRoot: string = path.join(import.meta.dir, 'website');
export const ecommerceRoot: string = path.join(import.meta.dir, 'ecommerce');
export const WORKSPACE_REL = 'artifacts/workspaces/landing-pages';
export const PROJECT_REL = `${WORKSPACE_REL}/deliverables/writing/landing-page-copy/month-end-close-review`;

export interface Pin { model: string; effort: string }

export interface RecordedSession {
  dir: string;
  session: SessionRecord;
  returnText: string;
  expectedChild: Pin;
}

interface Meta {
  sessions: { label: string; expected_child: Pin }[];
}

export const caseDir = (caseName: string): string => path.join(landingRoot, caseName);

export const readText = (...parts: string[]): string => fs.readFileSync(path.join(...parts), 'utf8');

export const websiteCaseDir = (caseName: string): string => path.join(websiteRoot, caseName);
export const ecommerceCaseDir = (caseName: string): string => path.join(ecommerceRoot, caseName);

/** One recorded session under a case folder holding meta.json and NN-label/ session folders. */
export function sessionAt(recordingDir: string, dirName: string): RecordedSession {
  const dir: string = path.join(recordingDir, dirName);
  const meta = JSON.parse(readText(recordingDir, 'meta.json')) as Meta;
  const label: string = dirName.replace(/^\d+-/, '');
  const expected = meta.sessions.find((s) => s.label === label);
  if (!expected) throw new Error(`meta.json of ${recordingDir} has no session ${label}`);
  return {
    dir,
    session: JSON.parse(readText(dir, 'session.json')) as SessionRecord,
    returnText: readText(dir, 'return.txt'),
    expectedChild: expected.expected_child,
  };
}

export const recordedSession = (caseName: string, dirName: string): RecordedSession => sessionAt(caseDir(caseName), dirName);

/** Every NN-label session folder of a recording, in order. */
export const sessionDirs = (recordingDir: string): string[] =>
  fs.readdirSync(recordingDir).filter((name) => /^\d{2}-/.test(name)).sort();

export function childEntries(rec: RecordedSession): TranscriptEntry[] {
  return readText(rec.dir, 'transcript-child.jsonl')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

/** checkChildTier against the committed child transcript. */
export function tierOf(rec: RecordedSession, expected: Pin): TierCheck {
  const transcriptPath: string = path.join(rec.dir, 'transcript-child.jsonl');
  return checkChildTier(
    { ...rec.session.dispatches[0], child_transcript_path: transcriptPath },
    { path: transcriptPath, entries: childEntries(rec) },
    expected,
  );
}

export interface AllocateRequest { units: { unit_id: string; places: string[] }[]; service_entries: Record<string, string> }

export class AllocateRequestError extends Error {
  override name = 'AllocateRequestError';
}

const ALLOCATE_PIPE = /\|\s*bun\b[^|]*allocate-area-facts\.ts/;
const PRINTF_JSON = /printf\s+'%s'\s+(?:'([^']*)'|"((?:[^"\\]|\\.)*)")\s*$/;
const SHELL_ASSIGN = /(?:^|[;&]\s*)([A-Za-z_]\w*)='([^']*)'(?=\s*(?:;|&&|$))/gm;

/** A double-quoted printf argument with its \" escapes undone and $NAME / ${NAME} replaced by single-quoted assignments earlier in the command. */
function expandDoubleQuoted(argument: string, before: string): string {
  const vars: Map<string, string> = new Map([...before.matchAll(SHELL_ASSIGN)].map((m): [string, string] => [m[1], m[2]]));
  return argument.replace(/\\(["\\$`])/g, '$1').replace(/\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*))/g, (whole: string, braced: string | undefined, bare: string | undefined): string => {
    const name: string = braced ?? (bare as string);
    const value = vars.get(name);
    if (value === undefined) throw new AllocateRequestError(`printf argument uses $${name}, which no NAME='...' line before it sets`);
    return value;
  });
}

/** The request JSON a recorded session piped into allocate-area-facts.ts, read from the printf argument. Runs nothing. */
export function allocateRequestOf(rec: RecordedSession): AllocateRequest {
  // Claude Code copies earlier tool calls into api-request-blob lines; the call itself is the assistant line.
  const commands: string[] = childEntries(rec)
    .filter((entry) => (entry as { type?: string }).type === 'assistant')
    .flatMap((entry) => {
      const content = (entry as { message?: { content?: unknown } }).message?.content;
      return Array.isArray(content) ? (content as { type: string; name?: string; input?: { command?: string } }[]) : [];
    })
    .filter((block) => block.type === 'tool_use' && block.name === 'Bash' && ALLOCATE_PIPE.test(block.input?.command ?? ''))
    .map((block) => block.input?.command as string);
  if (commands.length !== 1) {
    throw new AllocateRequestError(`${rec.dir}: expected 1 Bash call piping into allocate-area-facts.ts, got ${commands.length}`);
  }
  const before: string = commands[0].split(ALLOCATE_PIPE)[0];
  const argument = PRINTF_JSON.exec(before);
  if (argument === null) throw new AllocateRequestError(`${rec.dir}: no printf '%s' '<json>' feeds the allocate-area-facts.ts pipe`);
  return JSON.parse(argument[1] ?? expandDoubleQuoted(argument[2], before.slice(0, argument.index))) as AllocateRequest;
}

// Retired writing mechanics: no writer context may carry them. Every literal is
// joined from parts so absence greps over the repo do not match this file.
const joined = (...parts: string[]): string => parts.join('');

/** Deleted files and subroutine ids, matched as case-insensitive substrings. */
export const RETIRED_PATH_TOKENS: readonly string[] = [
  joined('seo-conversion-', 'blueprint'),
  joined('humanizer-seo-', 'reconciliation'),
  joined('humanizer-contract/', 'INDEX'),
  joined('principles-', 'write'),
  joined('seo-conversion-', 'manual'),
  joined('page-section-', 'intelligence'),
  joined('competitor-', 'analysis'),
  joined('entity-', 'extraction'),
  joined('blueprint-', 'application'),
  joined('paragraph-', 'validation'),
  joined('cta-', 'vectorization'),
];

/**
 * Retired names, matched as case-insensitive words: the brief list plus the
 * deleted blueprint's principle names. None is excluded: a grep of
 * .claude/skills outside fixtures finds these names only in leak guards,
 * sibling-owned rule files and meta-create-skill's description mechanics.
 */
export const RETIRED_NAMES: readonly string[] = [
  joined('SP', 'O'),
  joined('Trojan Hor', 'se'),
  joined('Russian Do', 'll'),
  joined('Citation Nug', 'get'),
  joined('Entity Anchor', 'ing'),
  joined('Burs', 'ty'),
  joined('Token Proxim', 'ity'),
  joined('Simulated Specific', 'ity'),
  joined('Double Du', 'ty'),
  joined('vectori', 'zed'),
  joined('12 princip', 'les'),
  joined('professional neu', 'tral'),
  joined('45 wor', 'ds'),
  joined('21+ wor', 'ds'),
  joined('Context Inject', 'ion'),
  joined('Vector Sp', 'ace'),
  joined('Semantic Cluster', 'ing'),
  joined('SPO Integr', 'ity'),
  joined('Trojan Horse Strat', 'egy'),
  joined('Russian Doll Lo', 'gic'),
  joined('Information Ga', 'in'),
  joined('Double Duty Ru', 'le'),
  joined('Conversion Pattern Integrat', 'ion'),
  joined('Technical Hyg', 'iene'),
  joined('Chunking Proto', 'col'),
];

/** A word cap such as "40 words" or "40-60 words". */
export const RETIRED_WORD_CAP: RegExp = /\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i;
