// Shared spawn dispatcher for the Workers deploy tests: it answers a Wrangler
// argv from the recordings beside its pin file, optionally selects a scenario
// for an ambiguous argv, lets a test inject a replacement answer, and wraps the
// settled answer in a Bun.spawn shape.

import * as path from "node:path";
import { RecordingDeclarationMismatchError, replayRecording, type ReplayResult } from "../../_shared/scripts/recording-replay";

export type WranglerSpawnSpec = { cmd: string[]; stdin?: unknown };

export type Inject = (
  recorded: ReplayResult,
  spec: WranglerSpawnSpec,
) => ReplayResult | Promise<ReplayResult>;

export type CaseSelector = {
  default?: string;
  byPattern?: Record<string, string>;
  queues?: Record<string, string[]>;
};

const REPO_ROOT = path.resolve(import.meta.dir, "..", "..", "..", "..");
const SLOT = /^\{[^}]+\}$/;

// Same rule as cases.json: a {slot} token matches any value, literals must equal.
const patternMatches = (pattern: string, argv: string[]): boolean => {
  const tokens = pattern.split(/\s+/).filter((token) => token.length > 0);
  return tokens.length === argv.length && tokens.every((token, i) => SLOT.test(token) || token === argv[i]);
};

const byPatternCase = (byPattern: Record<string, string>, argv: string[]): string | undefined =>
  Object.entries(byPattern).find(([pattern]) => patternMatches(pattern, argv))?.[1];

const queueCase = (queues: Record<string, string[]>, argv: string[]): string | undefined => {
  for (const [pattern, names] of Object.entries(queues)) {
    if (names.length > 0 && patternMatches(pattern, argv)) return names.shift();
  }
  return undefined;
};

const isUnrecordedCustomDomainAttach = (argv: string[]): boolean =>
  argv[0] === "deploy" &&
  argv[1] === "--config" &&
  argv[2] !== undefined &&
  /^wrangler\.go-live\..*\.jsonc$/.test(path.basename(argv[2]));

const answerFor = (argv: string[], pinFile: string, select?: CaseSelector): ReplayResult => {
  if (isUnrecordedCustomDomainAttach(argv)) {
    return { exit_code: 0, stdout: "{}", stderr: "" }; // unrecorded: custom-domain attach (handoff review 3a)
  }
  const selected =
    (select?.byPattern && byPatternCase(select.byPattern, argv)) ??
    (select?.queues && queueCase(select.queues, argv));
  if (selected !== undefined) return replayRecording({ pinFile, argv, case: selected, repoRoot: REPO_ROOT });
  try {
    return replayRecording({ pinFile, argv, repoRoot: REPO_ROOT });
  } catch (error) {
    if (error instanceof RecordingDeclarationMismatchError) throw error;
    const ambiguous = error instanceof Error && error.message.includes("ambiguous");
    if (!ambiguous || select?.default === undefined) throw error;
    return replayRecording({ pinFile, argv, case: select.default, repoRoot: REPO_ROOT });
  }
};

export const wranglerAnswer = async (
  spec: WranglerSpawnSpec,
  pinFile: string,
  select?: CaseSelector,
  inject?: Inject,
): Promise<ReplayResult> => {
  const answer = answerFor(spec.cmd.slice(1).map(String), pinFile, select);
  return inject ? await inject(answer, spec) : answer;
};

export const wranglerProc = (answer: Promise<ReplayResult>): ReturnType<typeof Bun.spawn> => {
  const settled = Promise.resolve(answer);
  const stream = (field: "stdout" | "stderr"): ReadableStream<Uint8Array> =>
    new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(new TextEncoder().encode((await settled)[field]));
        controller.close();
      },
    });
  return {
    stdout: stream("stdout"),
    stderr: stream("stderr"),
    exited: settled.then((result) => result.exit_code),
  } as ReturnType<typeof Bun.spawn>;
};
