import * as fs from 'node:fs';
import * as path from 'node:path';
import { TextDecoder as NodeTextDecoder } from 'node:util';
import {
  IssueMasterSettingsError,
  parseIssuesConfig,
  stampIssueMasterSettings,
  type IssueMasterSettingsStamp
} from '../lifecycle.ts';
import {
  ActivationError,
  FIXER_BEGIN_MARKER,
  FIXER_END_MARKER,
  FileMutationError,
  ISSUE_MASTER_BEGIN_MARKER,
  ISSUE_MASTER_END_MARKER,
  ISSUESYNC_BEGIN_MARKER,
  ISSUESYNC_END_MARKER,
  MarkerValidationError,
  NUDGE_BEGIN_MARKER,
  NUDGE_END_MARKER,
  ProfileInstallError,
  RepoContractError,
  UnsupportedEncodingError,
  UnsupportedPlatformError,
  parseCliMode,
  renderFixerBashManagedBlock,
  renderFixerManagedBlock,
  renderHelp,
  renderIssueMasterManagedBlock,
  renderIssuesyncBashBlock,
  renderIssuesyncPowerShellBlock,
  renderNudgeManagedBlock,
  resolveTargetProfiles,
  usageText,
  type DecodeInput,
  type EncodingKind,
  type ExistingProfile,
  type FileSystemEffects,
  type InstallResult,
  type ManagedBlockDefinition,
  type ManagedRange,
  type NewlineStyle,
  type ProfileRenderContext,
  type ProfileState,
  type TargetProfile
} from './profile-installer';

export const MANAGED_BLOCKS: readonly ManagedBlockDefinition[] = [
  {
    label: 'nudge',
    beginMarker: NUDGE_BEGIN_MARKER,
    endMarker: NUDGE_END_MARKER,
    renderers: { powershell: renderNudgeManagedBlock }
  },
  {
    label: 'issue-master',
    beginMarker: ISSUE_MASTER_BEGIN_MARKER,
    endMarker: ISSUE_MASTER_END_MARKER,
    renderers: { powershell: renderIssueMasterManagedBlock }
  },
  {
    label: 'issuesync',
    beginMarker: ISSUESYNC_BEGIN_MARKER,
    endMarker: ISSUESYNC_END_MARKER,
    renderers: { powershell: renderIssuesyncPowerShellBlock, bash: renderIssuesyncBashBlock }
  },
  {
    label: 'fixer',
    beginMarker: FIXER_BEGIN_MARKER,
    endMarker: FIXER_END_MARKER,
    renderers: { powershell: renderFixerManagedBlock, bash: renderFixerBashManagedBlock }
  }
];

function collectIndices(text: string, marker: string): readonly number[] {
  const indices: number[] = [];
  let fromIndex = 0;
  while (fromIndex <= text.length) {
    const found = text.indexOf(marker, fromIndex);
    if (found === -1) return indices;
    indices.push(found);
    fromIndex = found + marker.length;
  }
  return indices;
}

function extendPastTrailingNewline(text: string, end: number): number {
  if (text.slice(end, end + 2) === '\r\n') return end + 2;
  if (text.slice(end, end + 1) === '\n') return end + 1;
  return end;
}

function isStandaloneMarker(text: string, index: number, marker: string): boolean {
  const end = index + marker.length;
  const startsLine = index === 0 || text[index - 1] === '\n';
  const endsLine = end === text.length || text[end] === '\n' || text.slice(end, end + 2) === '\r\n';
  return startsLine && endsLine;
}

function validateStandaloneMarkers(
  profilePath: string,
  text: string,
  definition: ManagedBlockDefinition,
  indices: { begin: readonly number[]; end: readonly number[] }
): void {
  const markersAreStandalone =
    indices.begin.every((index) => isStandaloneMarker(text, index, definition.beginMarker)) &&
    indices.end.every((index) => isStandaloneMarker(text, index, definition.endMarker));
  if (!markersAreStandalone)
    throw new MarkerValidationError(profilePath, definition.label, 'markers must occupy standalone lines');
}

function duplicateMarkerReason(beginIndices: readonly number[], endIndices: readonly number[]): string {
  const tokens = [
    ...beginIndices.map((index) => ({ kind: 'begin' as const, index })),
    ...endIndices.map((index) => ({ kind: 'end' as const, index }))
  ].sort((left, right) => left.index - right.index);
  return tokens[0].kind === 'begin' && tokens[1].kind === 'begin' ? 'markers are nested' : 'markers are duplicated';
}

function inspectManagedRange(
  profilePath: string,
  text: string,
  definition: ManagedBlockDefinition
): ManagedRange | null {
  const beginIndices = collectIndices(text, definition.beginMarker);
  const endIndices = collectIndices(text, definition.endMarker);
  if (beginIndices.length === 0 && endIndices.length === 0) return null;
  validateStandaloneMarkers(profilePath, text, definition, { begin: beginIndices, end: endIndices });
  if (beginIndices.length === 0 || endIndices.length === 0)
    throw new MarkerValidationError(profilePath, definition.label, 'missing begin/end marker pair');
  if (beginIndices.length !== 1 || endIndices.length !== 1)
    throw new MarkerValidationError(profilePath, definition.label, duplicateMarkerReason(beginIndices, endIndices));
  if (beginIndices[0] > endIndices[0])
    throw new MarkerValidationError(profilePath, definition.label, 'markers are reversed');
  return { start: beginIndices[0], end: extendPastTrailingNewline(text, endIndices[0] + definition.endMarker.length) };
}

function appendManagedBlock(text: string, block: string, newline: NewlineStyle): string {
  if (text.length === 0) return block;
  if (text.endsWith('\n')) return `${text}${block}`;
  return `${text}${newline}${block}`;
}

function upsertManagedBlock(
  definition: ManagedBlockDefinition,
  input: { profilePath: string; text: string; newline: NewlineStyle; block: string }
): string {
  const range = inspectManagedRange(input.profilePath, input.text, definition);
  if (range === null) return appendManagedBlock(input.text, input.block, input.newline);
  return `${input.text.slice(0, range.start)}${input.block}${input.text.slice(range.end)}`;
}

function upsertManagedBlocks(text: string, context: ProfileRenderContext): string {
  let nextText = text;
  for (const definition of MANAGED_BLOCKS) {
    const render = definition.renderers[context.shell];
    if (render === undefined) continue;
    nextText = upsertManagedBlock(definition, {
      profilePath: context.profilePath,
      text: nextText,
      newline: context.newline,
      block: render(context.newline)
    });
  }
  return nextText;
}

function startsWithBytes(raw: Uint8Array, prefix: readonly number[]): boolean {
  if (raw.length < prefix.length) return false;
  for (let index = 0; index < prefix.length; index += 1) {
    if (raw[index] !== prefix[index]) return false;
  }
  return true;
}

function unsupportedBomReason(raw: Uint8Array): string | null {
  if (startsWithBytes(raw, [0xff, 0xfe, 0x00, 0x00])) return 'UTF-32LE BOM is not supported';
  if (startsWithBytes(raw, [0x00, 0x00, 0xfe, 0xff])) return 'UTF-32BE BOM is not supported';
  if (startsWithBytes(raw, [0xfe, 0xff])) return 'UTF-16BE BOM is not supported';
  return null;
}

function decodeText(input: DecodeInput): string {
  try {
    return input.decoder.decode(input.raw);
  } catch {
    throw new UnsupportedEncodingError(input.profilePath, input.reason);
  }
}

function detectNewline(text: string): NewlineStyle {
  const match = text.match(/\r\n|\n/);
  return match?.[0] === '\r\n' ? '\r\n' : '\n';
}

function decodeExistingProfile(profilePath: string, raw: Uint8Array): ExistingProfile {
  const bomReason = unsupportedBomReason(raw);
  if (bomReason !== null) throw new UnsupportedEncodingError(profilePath, bomReason);
  if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
    const text = decodeText({
      decoder: new TextDecoder('utf-8', { fatal: true }),
      raw: raw.slice(3),
      profilePath,
      reason: 'profile is not valid UTF-8 after the BOM'
    });
    return { kind: 'existing', raw, text, encoding: 'utf8-bom', newline: detectNewline(text) };
  }
  if (raw.length >= 2 && raw[0] === 0xff && raw[1] === 0xfe) {
    const text = decodeText({
      decoder: new NodeTextDecoder('utf-16le', { fatal: true }),
      raw: raw.slice(2),
      profilePath,
      reason: 'profile is not valid UTF-16LE after the BOM'
    });
    return { kind: 'existing', raw, text, encoding: 'utf16le', newline: detectNewline(text) };
  }
  const text = decodeText({
    decoder: new TextDecoder('utf-8', { fatal: true }),
    raw,
    profilePath,
    reason: 'profile is not valid UTF-8 and has no supported BOM'
  });
  if (text.includes('\u0000'))
    throw new UnsupportedEncodingError(
      profilePath,
      'profile appears to use an unsupported encoding without a supported BOM'
    );
  return { kind: 'existing', raw, text, encoding: 'utf8', newline: detectNewline(text) };
}

function concatBytes(left: Uint8Array, right: Uint8Array): Uint8Array {
  const joined = new Uint8Array(left.length + right.length);
  joined.set(left, 0);
  joined.set(right, left.length);
  return joined;
}

function encodeUtf16Le(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length * 2);
  for (let index = 0; index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    bytes[index * 2] = codeUnit & 0xff;
    bytes[index * 2 + 1] = codeUnit >> 8;
  }
  return bytes;
}

export function encodeProfileText(text: string, encoding: EncodingKind): Uint8Array {
  if (encoding === 'utf8') return new TextEncoder().encode(text);
  if (encoding === 'utf8-bom') return concatBytes(Uint8Array.from([0xef, 0xbb, 0xbf]), new TextEncoder().encode(text));
  return concatBytes(Uint8Array.from([0xff, 0xfe]), encodeUtf16Le(text));
}

export function bytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function tempPathFor(targetPath: string): string {
  return path.join(path.dirname(targetPath), `.${path.basename(targetPath)}.install-nudge-profile.${process.pid}.tmp`);
}

async function readProfileState(effects: FileSystemEffects, profilePath: string): Promise<ProfileState> {
  try {
    const raw = await effects.readFile(profilePath);
    if (raw === null) return { kind: 'missing', encoding: 'utf8', newline: '\n' };
    return decodeExistingProfile(profilePath, raw);
  } catch (error) {
    if (error instanceof ProfileInstallError) throw error;
    if (error instanceof Error) throw new FileMutationError(profilePath, 'read', error);
    throw error;
  }
}

async function writeUpdatedProfile(effects: FileSystemEffects, profilePath: string, bytes: Uint8Array): Promise<void> {
  const tempPath = tempPathFor(profilePath);
  try {
    await effects.ensureDirectory(path.dirname(profilePath));
    await effects.writeFile(tempPath, bytes);
    await effects.rename(tempPath, profilePath);
  } catch (error) {
    if (error instanceof Error) throw new FileMutationError(profilePath, 'write', error, tempPath);
    throw error;
  }
}

async function installProfile(effects: FileSystemEffects, target: TargetProfile): Promise<InstallResult> {
  const state = await readProfileState(effects, target.path);
  const currentText = state.kind === 'existing' ? state.text : '';
  const nextText = upsertManagedBlocks(currentText, {
    profilePath: target.path,
    newline: state.newline,
    shell: target.shell
  });
  const nextBytes = encodeProfileText(nextText, state.encoding);
  const currentBytes = state.kind === 'existing' ? state.raw : new Uint8Array(0);
  if (bytesEqual(currentBytes, nextBytes)) return { label: target.label, path: target.path, status: 'unchanged' };
  await writeUpdatedProfile(effects, target.path, nextBytes);
  return { label: target.label, path: target.path, status: 'updated' };
}

export async function installProfiles(effects: FileSystemEffects): Promise<readonly InstallResult[]> {
  if (effects.platform !== 'win32') throw new UnsupportedPlatformError(effects.platform);
  const results: InstallResult[] = [];
  for (const target of resolveTargetProfiles(effects.homeDirectory))
    results.push(await installProfile(effects, target));
  return results;
}

export function formatResult(result: InstallResult): string {
  return `${result.status} ${result.label} profile: ${result.path}`;
}

function formatSettingsStamp(stamp: IssueMasterSettingsStamp): string {
  return stamp.status === 'unchanged' ? 'settings: unchanged' : `settings: ${stamp.status} (${stamp.added.join(', ')})`;
}

function stampActivationSettings(effects: FileSystemEffects, repoRoot: string): void {
  const configPath = path.join(repoRoot, 'issues', 'config.yaml');
  if (!fs.existsSync(configPath)) throw new RepoContractError(configPath);
  const config = parseIssuesConfig(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
  if (config.orchestrator === undefined) {
    effects.writeStdout('settings: skipped (no orchestrator block)');
    return;
  }
  effects.writeStdout(formatSettingsStamp(stampIssueMasterSettings(repoRoot)));
}

function isReportableInstallError(error: unknown): error is Error {
  return (
    error instanceof ProfileInstallError ||
    error instanceof ActivationError ||
    error instanceof IssueMasterSettingsError
  );
}

export async function runCli(
  argv: readonly string[],
  effects: FileSystemEffects,
  repoRoot: string,
  selfTest: () => Promise<void>
): Promise<number> {
  const mode = parseCliMode(argv);
  if (mode === 'help') {
    effects.writeStdout(renderHelp());
    return 0;
  }
  if (mode === 'self-test') {
    await selfTest();
    return 0;
  }
  if (mode === 'usage-error') {
    effects.writeStderr(usageText());
    return 2;
  }
  try {
    stampActivationSettings(effects, repoRoot);
    const results = await installProfiles(effects);
    results.forEach((result) => effects.writeStdout(formatResult(result)));
    return 0;
  } catch (error) {
    if (isReportableInstallError(error)) {
      effects.writeStderr(error.message);
      return 1;
    }
    throw error;
  }
}
