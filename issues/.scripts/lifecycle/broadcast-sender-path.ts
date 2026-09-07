import * as fs from 'node:fs';
import * as path from 'node:path';

export function broadcastSenderCandidates(controlRoot: string, homeDirectory: string): readonly string[] {
  const entry: readonly string[] = ['broadcast-issue', 'scripts', 'discord-send.ts'];
  return [
    path.join(controlRoot, 'skills', ...entry),
    ...[
      ['.claude', 'skills'],
      ['.codex', 'skills'],
      ['.pi', 'agent', 'skills']
    ].map((root: string[]): string => path.join(homeDirectory, ...root, ...entry))
  ];
}

export function senderSecretStorePath(senderPath: string): string {
  return path.join(path.dirname(path.dirname(senderPath)), '.env');
}

export function resolveBroadcastSender(
  controlRoot: string,
  homeDirectory: string
):
  | { readonly kind: 'resolved'; readonly senderPath: string }
  | { readonly kind: 'unresolved'; readonly probedPaths: readonly string[] } {
  const candidates: readonly string[] = broadcastSenderCandidates(controlRoot, homeDirectory);
  const present: readonly string[] = candidates.filter((candidate: string): boolean => fs.existsSync(candidate));
  const senderPath: string | undefined =
    present.find((candidate: string): boolean => fs.existsSync(senderSecretStorePath(candidate))) ?? present[0];
  return senderPath === undefined ? { kind: 'unresolved', probedPaths: candidates } : { kind: 'resolved', senderPath };
}
