import {
  doubleQuotedHeredocPart,
  escapedHeredocPart,
  heredocBodyAt,
  heredocDelimiterStart,
  heredocDelimiterWord,
  heredocLineAt,
  heredocMarkerAt,
  singleQuotedHeredocPart,
  splitShellSegmentsWithSpans,
  type HeredocBody,
  type HeredocDelimiter,
  type HeredocLine,
  type HeredocMarker,
  type HeredocWordPart,
  type ShellSegmentSpan,
} from '../infrastructure/browser-policy';
import * as fs from 'fs';
import * as path from 'path';
import { repoRoot } from '../infrastructure/paths';
import { decideSpecPath, normalizePath, escapeRegex } from './validate-spec-path';
import { getSchemaForPath, validateYamlFrontmatter } from './validate-yaml-frontmatter';
import { decideBusinessWrite, hasBusinessSymlinkComponent, isBusinessAncestorOrSelf, resolveBusinessRealPath } from './business-write-gate';

export interface SpecBashMutationResult {
  allowed: boolean;
  code?: 'spec-bash-write' | 'spec-bash-write-blocked' | 'spec-bash-write-unresolved' | 'user-phase-write' | 'extension-selection-invalid';
  message?: string;
}

interface MutationTarget {
  kind: 'literal' | 'copy-move';
  path: string;
  content: string | null;
}

interface SimpleCommand {
  executable: string;
  arguments: string[];
}

interface CopyMoveArguments {
  targetDirectory: string | null;
  operands: string[];
}

interface TargetDirectoryOption {
  value: string | null;
  nextIndex: number;
}

interface ShellQuoteState {
  quote: '"' | "'" | null;
  escaped: boolean;
}

interface StdinRedirectionGroup {
  bodyStart: number;
  markers: HeredocDelimiter[];
  effectiveMarkerIndex: number | null;
}

export const READ_ONLY_COMMANDS: readonly string[] = ['cat', 'ls', 'head', 'tail', 'wc', 'stat', 'file', 'diff', 'grep', 'rg', 'jq', 'echo', 'printf', 'test', '[', 'true'] as const;
export const TRUSTED_RUNNERS: readonly string[] = ['bun', 'node'] as const;
export const TRUSTED_RUNNER_ROOT = '.claude/';

const ALLOW: SpecBashMutationResult = { allowed: true };
const SPEC_PATH_SIGNAL = /\.spec[\\/]/;
const TARGETED_WRITE_COMMANDS = ['tee', 'cp', 'mv'] as const;
type TargetedWriteCommand = typeof TARGETED_WRITE_COMMANDS[number];
const INTERPRETER_EXECUTION_FLAGS: Readonly<Record<string, RegExp>> = {
  powershell: /^-c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?$/i,
  pwsh: /^-c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?$/i,
  python: /^-[^-]*c$/i,
  python3: /^-[^-]*c$/i,
  bash: /^-[^-]*c[^-]*$/i,
  sh: /^-[^-]*c[^-]*$/i,
  node: /^(?:-[ep].*|--(?:eval|print)(?:=.*)?)$/i
};

function block(code: SpecBashMutationResult['code'], message: string): SpecBashMutationResult {
  return { allowed: false, code, message };
}

function unquote(value: string): string {
  const first = value[0];
  return (first === '"' || first === "'") && value[value.length - 1] === first
    ? value.slice(1, -1)
    : value;
}

function shellTokens(value: string): string[] {
  return value.match(/(?:[^\s"'\\$`]|\\.|"[^"]*"|'[^']*'|`(?:\\.|[^`\\])*`|\$(?!\()|\$\((?:[^()"'\\]|\\.|"[^"]*"|'[^']*'|\([^)]*\))*\))+/g) ?? [];
}

function scanShellQuote(character: string, state: ShellQuoteState): { state: ShellQuoteState; literal: boolean } {
  if (state.escaped) return { state: { quote: state.quote, escaped: false }, literal: true };
  if (character === '\\' && state.quote !== "'") {
    return { state: { quote: state.quote, escaped: true }, literal: true };
  }
  if (state.quote !== null) {
    return { state: { quote: character === state.quote ? null : state.quote, escaped: false }, literal: true };
  }
  return character === '"' || character === "'"
    ? { state: { quote: character, escaped: false }, literal: true }
    : { state, literal: false };
}

function firstUnquotedShellOperator(value: string): number {
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < value.length; index++) {
    const character = value[index]!;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (!scanned.literal && (character === '<' || character === '>')) return index;
  }
  return -1;
}

interface TeeTokenPart {
  argument: string | null;
  consumesNext: boolean;
}

function teeTokenPart(value: string): TeeTokenPart {
  const operatorIndex = firstUnquotedShellOperator(value);
  if (operatorIndex < 0) return { argument: value, consumesNext: false };
  const prefix = value.slice(0, operatorIndex);
  const operator = value.slice(operatorIndex).match(/^(?:<<<|<<-?|<>|<&|>>|>\||>&|<|>)/)![0];
  return {
    argument: /^\d*$/.test(prefix) ? null : prefix,
    consumesNext: value.length === operatorIndex + operator.length
  };
}

function executableName(value: string): string {
  const normalized = unquote(value).replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1).replace(/\.exe$/i, '').toLowerCase();
}

function parsedCommand(tokens: string[]): SimpleCommand | null {
  const executableIndex = tokens.findIndex((token) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(token));
  return executableIndex < 0
    ? null
    : { executable: tokens[executableIndex], arguments: tokens.slice(executableIndex + 1) };
}

function commandPayload(arguments_: string[]): string[] | null {
  let index = 0;
  while (arguments_[index] === '-p') index++;
  if (arguments_[index] === '--') index++;
  const executable = arguments_[index];
  return executable && !executable.startsWith('-') ? arguments_.slice(index) : null;
}

function envOptionWidth(token: string): number | null {
  if (!token.startsWith('-')) return null;
  if (/^(?:-i|--ignore-environment|-0|--null)$/.test(token)) return 1;
  if (/^(?:-u|--unset|-C|--chdir)$/.test(token)) return 2;
  if (/^(?:--unset|--chdir)=/.test(token)) return 1;
  return -1;
}

function envPayload(arguments_: string[]): string[] | null {
  let index = 0;
  while (index < arguments_.length) {
    const token = arguments_[index]!;
    if (token === '--') return arguments_.slice(index + 1);
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) {
      index++;
      continue;
    }
    const optionWidth = envOptionWidth(token);
    if (optionWidth === null) return arguments_.slice(index);
    if (optionWidth < 0) return null;
    index += optionWidth;
  }
  return null;
}

function simpleCommandFromTokens(initialTokens: string[]): SimpleCommand | null {
  let tokens = initialTokens;
  while (tokens.length > 0) {
    const command = parsedCommand(tokens);
    if (!command) return null;
    const name = executableName(command.executable);
    if (name !== 'command' && name !== 'env') return command;
    const payload = name === 'command' ? commandPayload(command.arguments) : envPayload(command.arguments);
    if (!payload) return null;
    tokens = payload;
  }
  return null;
}

function simpleCommand(segment: string): SimpleCommand | null {
  return simpleCommandFromTokens(shellTokens(segment.trim()));
}

function redirectionFreeTokens(tokens: string[]): string[] {
  const commandTokens: string[] = [];
  for (let index = 0; index < tokens.length;) {
    const redirection = tokens[index]!.match(/^(?:&>>|&>|(?:\d+|\{[A-Za-z_][A-Za-z0-9_]*\})?(?:<<<|<<-?|<>|<&|>>|>\||>&|<|>))(.*)$/);
    if (!redirection) {
      commandTokens.push(tokens[index]!);
      index++;
      continue;
    }
    index += redirection[1] ? 1 : 2;
  }
  return commandTokens;
}

function execPayload(arguments_: string[]): string[] | null {
  let index = 0;
  while (index < arguments_.length) {
    const argument = unquote(arguments_[index]!);
    if (argument === '--') return arguments_.slice(index + 1);
    if (argument === '-a') {
      if (arguments_[index + 1] === undefined) return null;
      index += 2;
      continue;
    }
    if (/^-[cl]+$/.test(argument)) {
      index++;
      continue;
    }
    return argument.startsWith('-') ? null : arguments_.slice(index);
  }
  return null;
}

function timePayload(arguments_: string[]): string[] | null {
  let index = 0;
  while (unquote(arguments_[index] ?? '') === '-p') index++;
  if (unquote(arguments_[index] ?? '') === '--') index++;
  return arguments_[index] === undefined ? null : arguments_.slice(index);
}

function interpreterOwnerTokens(segment: string): string[] {
  const owner = segment
    .trimStart()
    .replace(/^(?:(?:if|then|elif|else|while|until|do)\b\s*|[!{]\s+|\(\s*)+/, '');
  const tokens = shellTokens(owner);
  if (tokens[0] !== 'case') return tokens;
  const caseKeyword = tokens.indexOf('in', 1);
  const patternEnd = tokens.findIndex((token, index) => index > caseKeyword && token.endsWith(')'));
  return caseKeyword >= 0 && patternEnd >= 0 ? tokens.slice(patternEnd + 1) : tokens;
}

function interpreterCommand(segment: string): SimpleCommand | null {
  let command = simpleCommandFromTokens(redirectionFreeTokens(interpreterOwnerTokens(segment)));
  while (command) {
    const executable = executableName(command.executable);
    if (INTERPRETER_EXECUTION_FLAGS[executable]) return command;
    const payload = executable === 'exec'
      ? execPayload(command.arguments)
      : executable === 'time'
        ? timePayload(command.arguments)
        : null;
    if (!payload) return null;
    command = simpleCommandFromTokens(redirectionFreeTokens(payload));
  }
  return null;
}

function interpreterOptionWidth(executable: string, argument: string): number {
  if ((executable === 'node' && /^(?:-r|--require)$/.test(argument))
    || ((executable === 'python' || executable === 'python3') && /^(?:-W|-X)$/.test(argument))
    || ((executable === 'bash' || executable === 'sh') && /^(?:-O|-o)$/.test(argument))) return 2;
  return 1;
}

function isInterpreterEntrypoint(executable: string, argument: string): boolean {
  if ((executable === 'powershell' || executable === 'pwsh') && /^-(?:f|fi|fil|file)$/i.test(argument)) return true;
  return (executable === 'python' || executable === 'python3') && argument === '-m';
}

function containsNestedInterpreter(segment: string): boolean {
  const command = interpreterCommand(segment);
  if (!command) return false;
  const executable = executableName(command.executable);
  const executionFlag = INTERPRETER_EXECUTION_FLAGS[executable];
  if (!executionFlag) return false;
  for (let index = 0; index < command.arguments.length;) {
    const argument = unquote(command.arguments[index]!);
    if (argument === '--' || isInterpreterEntrypoint(executable, argument)) return false;
    if (argument === '-') return true;
    if (executionFlag.test(argument)) return true;
    if (!argument.startsWith('-')) return false;
    index += interpreterOptionWidth(executable, argument);
  }
  return false;
}

function commandSubstitutionEnd(value: string, start: number): number {
  let state: ShellQuoteState = { quote: null, escaped: false };
  let depth = 1;
  for (let index = start + 2; index < value.length; index++) {
    const character = value[index]!;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (scanned.literal) continue;
    if (character === '(') depth++;
    if (character !== ')') continue;
    depth--;
    if (depth === 0) return index;
  }
  return -1;
}

function opensCommandSubstitution(character: string, next: string | undefined, state: ShellQuoteState): boolean {
  return !state.escaped && state.quote !== "'" && character === '$' && next === '(';
}

function backtickSubstitutionEnd(value: string, start: number): number {
  let escaped = false;
  for (let index = start + 1; index < value.length; index++) {
    const character = value[index]!;
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === '\\') {
      escaped = true;
      continue;
    }
    if (character === '`') return index;
  }
  return -1;
}

function parameterExpansionEnd(value: string, start: number): number {
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = start + 2; index < value.length; index++) {
    const character = value[index]!;
    const expansionEnd = inputExpansionEnd(value, index, state);
    if (expansionEnd < 0) return -1;
    if (expansionEnd > index) {
      index = expansionEnd;
      continue;
    }
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (!scanned.literal && character === '}') return index;
  }
  return -1;
}

function commandSubstitutions(value: string): string[] {
  const substitutions: string[] = [];
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < value.length; index++) {
    const character = value[index]!;
    if (opensCommandSubstitution(character, value[index + 1], state)) {
      const end = commandSubstitutionEnd(value, index);
      if (end < 0) return substitutions;
      substitutions.push(value.slice(index + 2, end));
      index = end;
      continue;
    }
    if (!state.escaped && state.quote !== "'" && character === '`') {
      const end = backtickSubstitutionEnd(value, index);
      if (end < 0) return substitutions;
      substitutions.push(value.slice(index + 1, end));
      index = end;
      continue;
    }
    state = scanShellQuote(character, state).state;
  }
  return substitutions;
}

function inputRedirectionFileDescriptor(segment: string, operatorIndex: number): number {
  if (/(?:^|[\s;&|()])\{[A-Za-z_][A-Za-z0-9_]*\}$/.test(segment.slice(0, operatorIndex))) return -1;
  let start = operatorIndex;
  while (start > 0 && /\d/.test(segment[start - 1]!)) start--;
  if (start === operatorIndex) return 0;
  const standalone = start === 0 || /[\s;&|(){}]/.test(segment[start - 1]!);
  return standalone ? Number(segment.slice(start, operatorIndex)) : 0;
}

function inputExpansionEnd(segment: string, index: number, state: ShellQuoteState): number {
  const character = segment[index]!;
  if (opensCommandSubstitution(character, segment[index + 1], state)) {
    return commandSubstitutionEnd(segment, index);
  }
  if (state.escaped) return index;
  if (state.quote === "'") return index;
  if (character === '$' && segment[index + 1] === '{') return parameterExpansionEnd(segment, index);
  if (character === '`') return backtickSubstitutionEnd(segment, index);
  if (state.quote !== null) return index;
  return /^[<>]\($/.test(segment.slice(index, index + 2))
    ? commandSubstitutionEnd(segment, index)
    : index;
}

function isBackgroundSeparator(segment: string, index: number): boolean {
  return segment[index] === '&'
    && segment.slice(0, index).trim().length > 0
    && !/[&|<>]/.test(segment[index - 1] ?? '')
    && !/[&>]/.test(segment[index + 1] ?? '');
}

function isInterpreterSeparator(segment: string, index: number): boolean {
  return segment[index] === '\n' || isBackgroundSeparator(segment, index);
}

function wordStartAfterLiteral(atWordStart: boolean, character: string, wasEscaped: boolean): boolean {
  if (character === '\\' && !wasEscaped) return atWordStart;
  return wasEscaped && character === '\n' ? atWordStart : false;
}

function splitAdditionalSegments(
  span: ShellSegmentSpan,
  isSeparator: (segment: string, index: number) => boolean
): ShellSegmentSpan[] {
  const segment = span.text;
  const segments: ShellSegmentSpan[] = [];
  let segmentStart = 0;
  let atWordStart = true;
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < segment.length; index++) {
    const character = segment[index]!;
    const expansionEnd = inputExpansionEnd(segment, index, state);
    if (expansionEnd < 0) return segments;
    if (expansionEnd > index) {
      atWordStart = false;
      index = expansionEnd;
      continue;
    }
    const wasEscaped = state.escaped;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (!scanned.literal) {
      if (character === '#' && atWordStart) {
        const newline = segment.indexOf('\n', index + 1);
        index = newline < 0 ? segment.length : newline - 1;
        continue;
      }
      if (isSeparator(segment, index)) {
        segments.push({ text: segment.slice(segmentStart, index), separator: segment[index]! });
        segmentStart = index + 1;
        atWordStart = true;
        continue;
      }
      atWordStart = /[\s;&|()<>]/.test(character);
      continue;
    }
    atWordStart = wordStartAfterLiteral(atWordStart, character, wasEscaped);
  }
  segments.push({ text: segment.slice(segmentStart), separator: span.separator });
  return segments;
}

function commandSegments(command: string): string[] {
  return splitShellSegmentsWithSpans(command)
    .flatMap((span) => splitAdditionalSegments(span, isBackgroundSeparator))
    .map((span) => span.text);
}

function stdinRedirectionGroup(segment: string): StdinRedirectionGroup | null {
  const markers: HeredocDelimiter[] = [];
  let effectiveMarkerIndex: number | null = null;
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < segment.length; index++) {
    const character = segment[index]!;
    const expansionEnd = inputExpansionEnd(segment, index, state);
    if (expansionEnd < 0) return null;
    if (expansionEnd > index) {
      index = expansionEnd;
      continue;
    }
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (scanned.literal) continue;
    if (character === '\n') return { bodyStart: index + 1, markers, effectiveMarkerIndex };
    if (character !== '<') continue;
    const affectsStdin = inputRedirectionFileDescriptor(segment, index) === 0;
    const marker = heredocMarkerAt(segment, index);
    if (marker) {
      markers.push({ delimiter: marker.delimiter, stripTabs: marker.stripTabs });
      if (affectsStdin) effectiveMarkerIndex = markers.length - 1;
      index = marker.end - 1;
      continue;
    }
    if (affectsStdin) effectiveMarkerIndex = null;
    const operator = segment.slice(index).match(/^(?:<<<|<&|<>|<)/)![0];
    index += operator.length - 1;
  }
  return null;
}

function effectiveStdinContent(segment: string): string | null {
  const group = stdinRedirectionGroup(segment);
  if (!group) return null;
  let bodyStart = group.bodyStart;
  let effectiveContent: string | null = null;
  for (let index = 0; index < group.markers.length; index++) {
    const marker = group.markers[index]!;
    const body = heredocBodyAt(segment, bodyStart, marker);
    if (!body) return null;
    if (index === group.effectiveMarkerIndex) effectiveContent = body.content;
    bodyStart = body.end;
  }
  return effectiveContent;
}

interface OutputRedirectionPart {
  path: string | null;
  consumesNext: boolean;
}

function outputRedirectionPart(token: string): OutputRedirectionPart | null {
  const operatorIndex = firstUnquotedShellOperator(token);
  if (operatorIndex < 0 || token[operatorIndex] !== '>') return null;
  const operator = token.slice(operatorIndex).match(/^>>?(?![>&|])/);
  if (!operator) return null;
  const path = token.slice(operatorIndex + operator[0].length);
  return { path: path || null, consumesNext: path.length === 0 };
}

function redirectionTargets(segment: string): MutationTarget[] {
  const targets: MutationTarget[] = [];
  const tokens = shellTokens(segment);
  for (let index = 0; index < tokens.length; index++) {
    const part = outputRedirectionPart(tokens[index]!);
    if (!part) continue;
    const target = part.path ?? tokens[index + 1] ?? null;
    if (part.consumesNext) index++;
    if (target) targets.push({ kind: 'literal', path: unquote(target), content: effectiveStdinContent(segment) });
  }
  return targets;
}

function commandTokens(segment: string, command: TargetedWriteCommand): string[] | null {
  const parsed = simpleCommand(segment);
  return parsed && executableName(parsed.executable) === command ? parsed.arguments : null;
}

function targetDirectoryOption(tokens: string[], index: number): TargetDirectoryOption | null {
  const rawToken: string = tokens[index]!;
  const token: string = unquote(rawToken);
  const shortTarget: RegExpMatchArray | null = token.match(/^-[A-Za-z]*t(.*)$/);
  if (shortTarget) {
    const attached: string = shortTarget[1]!;
    return attached
      ? { value: attached, nextIndex: index }
      : { value: tokens[index + 1] ?? null, nextIndex: index + 1 };
  }
  if (token === '--target-directory') {
    return { value: tokens[index + 1] ?? null, nextIndex: index + 1 };
  }
  return token.startsWith('--target-directory=')
    ? { value: token.slice('--target-directory='.length) || null, nextIndex: index }
    : null;
}

function copyMoveArguments(tokens: string[]): CopyMoveArguments {
  const operands: string[] = [];
  let targetDirectory: string | null = null;
  let optionsEnded: boolean = false;
  for (let index: number = 0; index < tokens.length; index++) {
    const rawToken: string = tokens[index]!;
    const token: string = unquote(rawToken);
    if (optionsEnded) {
      operands.push(rawToken);
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    const targetOption: TargetDirectoryOption | null = targetDirectoryOption(tokens, index);
    if (targetOption) {
      targetDirectory = targetOption.value;
      index = targetOption.nextIndex;
      continue;
    }
    if (token.startsWith('-')) continue;
    operands.push(rawToken);
  }
  return { targetDirectory, operands };
}

function basename(value: string): string {
  const normalized = unquote(value).replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1);
}

function copyMoveTargets(tokens: string[]): MutationTarget[] {
  const { targetDirectory, operands } = copyMoveArguments(tokens);
  if (targetDirectory) {
    return operands
      .map((source) => ({
        kind: 'copy-move' as const,
        path: `${unquote(targetDirectory).replace(/[\\/]$/, '')}/${basename(source)}`,
        content: null
      }));
  }
  const destination = operands[operands.length - 1];
  return destination ? [{ kind: 'copy-move', path: unquote(destination), content: null }] : [];
}

function teeDestinationTokens(tokens: string[]): string[] {
  const destinations: string[] = [];
  let optionsEnded = false;
  let consumeRedirectionOperand = false;
  for (const token of tokens) {
    if (consumeRedirectionOperand) {
      consumeRedirectionOperand = false;
      continue;
    }
    const part = teeTokenPart(token);
    if (part.argument === '--') optionsEnded = true;
    else if (part.argument && (optionsEnded || !part.argument.startsWith('-'))) destinations.push(part.argument);
    consumeRedirectionOperand = part.consumesNext;
  }
  return destinations;
}

function commandTargets(segment: string, command: TargetedWriteCommand): MutationTarget[] {
  const tokens = commandTokens(segment, command);
  if (!tokens) return [];
  if (command !== 'tee') return copyMoveTargets(tokens);
  return teeDestinationTokens(tokens)
    .map((destination) => ({
      kind: 'literal' as const,
      path: unquote(destination),
      content: effectiveStdinContent(segment)
    }));
}

function mutationTargets(segment: string): MutationTarget[] {
  return [
    ...redirectionTargets(segment),
    ...TARGETED_WRITE_COMMANDS
      .flatMap((command) => commandTargets(segment, command))
  ];
}

function isInterpreterCommand(segment: string): boolean {
  return interpreterCommand(segment) !== null;
}

function shellSegmentAt(command: string, offset: number): string {
  const segments = commandSegments(command);
  let segmentStart = 0;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index]!;
    const segmentEnd = segmentStart + segment.length;
    if (offset < segmentEnd) return segment;
    const separator = command.slice(segmentEnd).match(/^(?:&&|\|\||;;|;|\||&)/);
    if (!separator) throw new Error(`Missing shell separator after segment ${index} at offset ${segmentEnd}`);
    segmentStart = segmentEnd + separator[0].length;
  }
  throw new Error(`No shell segment contains offset ${offset}`);
}

function isInterpreterHeredocOwner(introducer: string): boolean {
  const segments = commandSegments(introducer);
  return isInterpreterCommand(segments[segments.length - 1]!);
}

function hasInterpreterHereString(segment: string): boolean {
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < segment.length; index++) {
    const character = segment[index]!;
    const expansionEnd = inputExpansionEnd(segment, index, state);
    if (expansionEnd < 0) return false;
    if (expansionEnd > index) {
      index = expansionEnd;
      continue;
    }
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (scanned.literal || segment.slice(index, index + 3) !== '<<<') continue;
    if (
      inputRedirectionFileDescriptor(segment, index) === 0
      && isInterpreterHeredocOwner(segment)
      && SPEC_PATH_SIGNAL.test(segment)
    ) return true;
    index += 2;
  }
  return false;
}

interface InterpreterHeredocMarker {
  delimiter: string;
  stripTabs: boolean;
  interpreterOwner: boolean;
  introducerHasSpecPath: boolean;
}

interface InterpreterHeredocGroup {
  bodyStart: number;
  markers: InterpreterHeredocMarker[];
}

function logicalCommandEnd(command: string, start: number): number {
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = start; index < command.length; index++) {
    const character = command[index]!;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (!scanned.literal && character === '\n') return index;
  }
  return -1;
}

function interpreterHeredocGroup(command: string, start: number, commandStart: number): InterpreterHeredocGroup | null {
  const markers: InterpreterHeredocMarker[] = [];
  const lineEnd = logicalCommandEnd(command, start);
  if (lineEnd < 0) return null;
  const logicalCommand = command.slice(commandStart, lineEnd);
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = start; index < lineEnd; index++) {
    const character = command[index]!;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (scanned.literal) continue;
    const marker = heredocMarkerAt(command, index);
    if (!marker) continue;
    const introducer = command.slice(commandStart, marker.end);
    const owner = shellSegmentAt(logicalCommand, index - commandStart);
    markers.push({
      delimiter: marker.delimiter,
      stripTabs: marker.stripTabs,
      interpreterOwner: inputRedirectionFileDescriptor(command, index) === 0
        && isInterpreterHeredocOwner(owner),
      introducerHasSpecPath: SPEC_PATH_SIGNAL.test(introducer)
    });
    index = marker.end - 1;
  }
  return { bodyStart: lineEnd + 1, markers };
}

function evaluateInterpreterHeredocGroup(
  command: string,
  group: InterpreterHeredocGroup
): { blocked: boolean; end: number } | null {
  let bodyStart = group.bodyStart;
  for (const marker of group.markers) {
    const body = heredocBodyAt(command, bodyStart, marker);
    if (!body) return null;
    bodyStart = body.end;
    if (marker.interpreterOwner && (marker.introducerHasSpecPath || SPEC_PATH_SIGNAL.test(body.content))) {
      return { blocked: true, end: bodyStart };
    }
  }
  return { blocked: false, end: bodyStart };
}

interface InterpreterHeredocScan {
  blocked: boolean;
  commandText: string;
}

function scanInterpreterHeredocs(command: string): InterpreterHeredocScan {
  let state: ShellQuoteState = { quote: null, escaped: false };
  let commandStart = 0;
  let retainedStart = 0;
  let commandText = '';
  for (let index = 0; index < command.length; index++) {
    const character = command[index]!;
    const scanned = scanShellQuote(character, state);
    state = scanned.state;
    if (scanned.literal) continue;
    if (character === '\n') {
      commandStart = index + 1;
      continue;
    }
    if (!heredocMarkerAt(command, index)) continue;
    const group = interpreterHeredocGroup(command, index, commandStart);
    if (!group) continue;
    const result = evaluateInterpreterHeredocGroup(command, group);
    if (!result) continue;
    commandText += command.slice(retainedStart, group.bodyStart);
    retainedStart = result.end;
    if (result.blocked) return { blocked: true, commandText };
    commandStart = result.end;
    index = result.end - 1;
    state = { quote: null, escaped: false };
  }
  return { blocked: false, commandText: commandText + command.slice(retainedStart) };
}

function hasPipeConnectedInterpreter(spans: ShellSegmentSpan[]): boolean {
  return spans.some((span, index) => {
    const interpreterSegment = span.text.replace(/^\s*&\s*/, '');
    return index > 0
      && spans[index - 1]!.separator === '|'
      && isInterpreterCommand(interpreterSegment)
      && (SPEC_PATH_SIGNAL.test(interpreterSegment) || SPEC_PATH_SIGNAL.test(spans[index - 1]!.text));
  });
}

function hasOpaqueInterpreter(command: string): boolean {
  const heredocScan = scanInterpreterHeredocs(command);
  if (heredocScan.blocked) return true;
  const spans = splitShellSegmentsWithSpans(heredocScan.commandText)
    .flatMap((span) => splitAdditionalSegments(span, isInterpreterSeparator));
  return spans.some((span) => SPEC_PATH_SIGNAL.test(span.text) && containsNestedInterpreter(span.text))
    || spans.some((span) => hasInterpreterHereString(span.text))
    || hasPipeConnectedInterpreter(spans);
}

function isGuardedPath(normalized: string, workspace: string | null): boolean {
  if (/^\.spec\/[^/]+\/(deliverables|logs|qa)(\/|$)/i.test(normalized)) return true;
  if (!workspace) return false;
  const ws = escapeRegex(workspace);
  if (new RegExp(`^\\.spec/workspaces/${ws}/(deliverables|logs|qa)(/|$)`, 'i').test(normalized)) return true;
  if (new RegExp(`^\\.spec/workspaces/${ws}/[^/]+/(deliverables|logs|qa)(/|$)`, 'i').test(normalized)) return true;
  if (new RegExp(`^\\.spec/workspaces/${ws}/browser-automation(/|$)`, 'i').test(normalized)) return true;
  return false;
}

function resolveTokenToNormalized(token: string, effectiveCwd: string | null): string | null {
  const direct = normalizePath(token);
  if (direct) return path.posix.normalize(direct);
  if (!effectiveCwd) return null;
  const trimmed = token.trim();
  if (!trimmed || trimmed.startsWith('/')) return null;
  const joined = normalizePath(path.join(effectiveCwd, trimmed));
  return joined ? path.posix.normalize(joined) : null;
}

function cdTargetForSegment(segment: string): { isCd: boolean; target: string | null } {
  const cmd = simpleCommandFromTokens(interpreterOwnerTokens(segment));
  if (!cmd || executableName(cmd.executable) !== 'cd') return { isCd: false, target: null };
  let index = 0;
  while (index < cmd.arguments.length) {
    const arg = unquote(cmd.arguments[index]!);
    if (arg === '--') {
      index++;
      break;
    }
    if (arg.startsWith('-') && arg.length > 1 && arg !== '-') {
      index++;
      continue;
    }
    break;
  }
  if (index >= cmd.arguments.length) return { isCd: true, target: null };
  return { isCd: true, target: unquote(cmd.arguments[index]!) };
}

function effectiveCwdChain(segments: string[], cwd: string | null): (string | null)[] {
  const chain: (string | null)[] = [];
  let current = cwd;
  for (const segment of segments) {
    chain.push(current);
    const cd = cdTargetForSegment(segment);
    if (cd.isCd && cd.target !== null) {
      const target = cd.target;
      if (target !== '-' && !/[$`]/.test(target)) {
        if (target.startsWith('/')) {
          current = target;
        } else if (current) {
          current = path.join(current, target);
        } else {
          current = target;
        }
      }
    }
  }
  return chain;
}

function detectGuarded(segments: string[], workspace: string | null, cwd: string | null): boolean {
  if (cwd) {
    const raw = normalizePath(cwd);
    const normalized = raw ? path.posix.normalize(raw) : null;
    if (normalized && isGuardedPath(normalized, workspace)) return true;
  }
  const chain = effectiveCwdChain(segments, cwd);
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index]!;
    const effective = chain[index]!;
    const cd = cdTargetForSegment(segment);
    if (cd.isCd && cd.target !== null && cd.target !== '-' && !/[$`]/.test(cd.target)) {
      const normalized = resolveTokenToNormalized(cd.target, effective);
      if (normalized && isGuardedPath(normalized, workspace)) return true;
    }
    for (const token of shellTokens(segment)) {
      const normalized = resolveTokenToNormalized(unquote(token), effective);
      if (normalized && isGuardedPath(normalized, workspace)) return true;
    }
  }
  return false;
}

function hasProcessSubstitution(value: string): boolean {
  let state: ShellQuoteState = { quote: null, escaped: false };
  for (let index = 0; index < value.length; index++) {
    const character = value[index]!;
    const next = value[index + 1];
    if (!state.escaped && state.quote === null && (character === '<' || character === '>') && next === '(') return true;
    state = scanShellQuote(character, state).state;
  }
  return false;
}

function isTrustedRunner(command: SimpleCommand, effectiveCwd: string | null): boolean {
  const executable = executableName(command.executable);
  if (!(TRUSTED_RUNNERS as readonly string[]).includes(executable)) return false;
  const first = command.arguments[0];
  if (!first) return false;
  const resolved = path.resolve(effectiveCwd ?? repoRoot(), unquote(first));
  let normalized = resolved.replace(/\\/g, '/');
  const root = repoRoot().replace(/\\/g, '/').replace(/\/+$/, '');
  if (normalized.toLowerCase() === root.toLowerCase()) return false;
  if (!normalized.toLowerCase().startsWith(`${root.toLowerCase()}/`)) return false;
  normalized = normalized.slice(root.length + 1).replace(/^\/+/, '').replace(/^\.\//, '');
  return normalized === '.claude' || normalized.startsWith(TRUSTED_RUNNER_ROOT);
}

function hasMissingRedirectionTarget(segment: string): boolean {
  const tokens = shellTokens(segment);
  for (let index = 0; index < tokens.length; index++) {
    const part = outputRedirectionPart(tokens[index]!);
    if (!part) continue;
    if (part.path) continue;
    if (part.consumesNext && tokens[index + 1] === undefined) return true;
  }
  return false;
}

function decideGuardedCommand(command: string, segments: string[], workspace: string | null, cwd: string | null): SpecBashMutationResult {
  if (commandSubstitutions(command).length > 0) {
    return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
  }
  if (hasProcessSubstitution(command)) {
    return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
  }
  const chain = effectiveCwdChain(segments, cwd);
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index]!;
    const effective = chain[index]!;
    if (segment.trim() === '') continue;
    const parsed = simpleCommandFromTokens(interpreterOwnerTokens(segment));
    if (!parsed) {
      return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
    }
    const executable = executableName(parsed.executable);
    if (executable === 'cd') {
      const cd = cdTargetForSegment(segment);
      if (cd.target !== null) {
        if (cd.target === '-' || /[$`]/.test(cd.target)) {
          return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
        }
        const resolvedCd = cd.target.startsWith('/')
          ? cd.target
          : path.resolve(effective ?? repoRoot(), cd.target);
        let isDirectory = false;
        try {
          isDirectory = fs.statSync(resolvedCd).isDirectory();
        } catch {
          isDirectory = false;
        }
        if (!isDirectory) {
          return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
        }
      }
    } else {
      const readOnly = (READ_ONLY_COMMANDS as readonly string[]).includes(executable);
      const trusted = isTrustedRunner(parsed, effective);
      if (!readOnly && !trusted) {
        return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
      }
    }
    if (hasMissingRedirectionTarget(segment)) {
      return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
    }
    for (const target of redirectionTargets(segment)) {
      if (/[$`]/.test(target.path)) {
        return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
      }
      const normalized = resolveTokenToNormalized(target.path, effective);
      if (normalized && isGuardedPath(normalized, workspace)) {
        return block('spec-bash-write', 'use the Write tool or dispatch a Skill');
      }
    }
  }
  return ALLOW;
}

function decideCommandSubstitutions(command: string, workspace: string | null, cwd: string | null): SpecBashMutationResult {
  for (const substitution of commandSubstitutions(command)) {
    const result = classifySpecBashMutation(substitution, workspace, cwd);
    if (!result.allowed) return result;
  }
  return ALLOW;
}

type ResolvedMutationPath =
  | { ok: true; normalized: string }
  | { ok: false; result: SpecBashMutationResult };

function resolveMutationPath(targetPath: string): ResolvedMutationPath {
  if (/[$`]/.test(targetPath)) {
    return SPEC_PATH_SIGNAL.test(targetPath)
      ? { ok: false, result: block('spec-bash-write-unresolved', `Dynamic .spec mutation destination is not resolvable: ${targetPath}`) }
      : { ok: false, result: ALLOW };
  }
  const normalized = normalizePath(targetPath);
  if (!normalized) {
    return SPEC_PATH_SIGNAL.test(targetPath)
      ? { ok: false, result: block('spec-bash-write-unresolved', `Cannot resolve .spec mutation destination: ${targetPath}`) }
      : { ok: false, result: ALLOW };
  }
  return { ok: true, normalized };
}

function validateSchemaMutation(target: MutationTarget, normalized: string): SpecBashMutationResult {
  const schemaFile = getSchemaForPath(normalized);
  if (!schemaFile) return ALLOW;
  if (target.kind === 'copy-move') {
    return block('spec-bash-write-unresolved', `Schema-bound copy/move destination requires canonical Write/Edit: ${normalized}`);
  }
  if (target.content === null) {
    return block('spec-bash-write-unresolved', `Schema-bound mutation content is not reconstructable: ${normalized}`);
  }
  const schemaDecision = validateYamlFrontmatter(normalized, target.content);
  return schemaDecision.allowed
    ? ALLOW
    : block('spec-bash-write-blocked', schemaDecision.message);
}

function stripTrailingSlashes(s: string): string {
  let out: string = s;
  const slash: string = '/';
  const back: string = String.fromCharCode(92);
  while (out.length > 0) {
    const last: string = out.charAt(out.length - 1);
    if (last === slash || last === back) {
      out = out.slice(0, out.length - 1);
    } else {
      break;
    }
  }
  return out;
}

interface CpBusinessParse {
  targetDirectory: string | null;
  operands: string[];
  hasRecursive: boolean;
  hasLink: boolean;
  hasSymbolicLink: boolean;
}

function parseCpBusiness(tokens: string[]): CpBusinessParse {
  const operands: string[] = [];
  let targetDirectory: string | null = null;
  let hasRecursive: boolean = false;
  let hasLink: boolean = false;
  let hasSymbolicLink: boolean = false;
  let optionsEnded: boolean = false;
  for (let index: number = 0; index < tokens.length; index++) {
    const rawToken: string = tokens[index]!;
    const token: string = unquote(rawToken);
    if (optionsEnded) {
      operands.push(unquote(rawToken));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    const targetOption: TargetDirectoryOption | null = targetDirectoryOption(tokens, index);
    if (targetOption !== null) {
      if (token.startsWith('-') && token.startsWith('--') === false) {
        const letters: string = token.slice(1);
        const tPos: number = letters.indexOf('t');
        if (tPos >= 0) {
          const beforeT: string = letters.slice(0, tPos);
          if (beforeT.includes('r') || beforeT.includes('R') || beforeT.includes('a')) {
            hasRecursive = true;
          }
          if (beforeT.includes('l')) {
            hasLink = true;
          }
          if (beforeT.includes('s')) {
            hasSymbolicLink = true;
          }
        }
      }
      if (targetOption.value !== null) {
        targetDirectory = unquote(targetOption.value);
      } else {
        targetDirectory = null;
      }
      index = targetOption.nextIndex;
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      if (token.startsWith('--')) {
        const flag: string = token;
        if (flag === '--recursive' || flag === '--archive') {
          hasRecursive = true;
        } else {
          if (flag.startsWith('--recursive=') || flag.startsWith('--archive=')) {
            hasRecursive = true;
          }
        }
        if (flag === '--link' || flag.startsWith('--link=')) {
          hasLink = true;
        }
        if (flag === '--symbolic-link' || flag.startsWith('--symbolic-link=')) {
          hasSymbolicLink = true;
        }
        continue;
      } else {
        const letters2: string = token.slice(1);
        if (letters2.includes('r') || letters2.includes('R') || letters2.includes('a')) {
          hasRecursive = true;
        }
        if (letters2.includes('l')) {
          hasLink = true;
        }
        if (letters2.includes('s')) {
          hasSymbolicLink = true;
        }
        continue;
      }
    }
    operands.push(unquote(rawToken));
  }
  return { targetDirectory: targetDirectory, operands: operands, hasRecursive: hasRecursive, hasLink: hasLink, hasSymbolicLink: hasSymbolicLink };
}

interface MkdirBusinessParse {
  hasP: boolean;
  hasInvalidFlag: boolean;
  operands: string[];
}

function parseMkdirBusiness(tokens: string[]): MkdirBusinessParse {
  const operands: string[] = [];
  let hasP: boolean = false;
  let hasInvalidFlag: boolean = false;
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const rawToken: string = tokens[i]!;
    const token: string = unquote(rawToken);
    if (optionsEnded) {
      operands.push(unquote(rawToken));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      if (token.startsWith('--')) {
        const flag: string = token;
        if (flag === '--parents') {
          hasP = true;
        } else {
          hasInvalidFlag = true;
        }
        continue;
      } else {
        const letters: string = token.slice(1);
        for (let j: number = 0; j < letters.length; j++) {
          const ch: string = letters[j]!;
          if (ch === 'p') {
            hasP = true;
          } else {
            hasInvalidFlag = true;
          }
        }
        continue;
      }
    }
    operands.push(unquote(rawToken));
  }
  return { hasP: hasP, hasInvalidFlag: hasInvalidFlag, operands: operands };
}

function parseRmOperands(tokens: string[]): string[] {
  const operands: string[] = [];
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const rawToken: string = tokens[i]!;
    const token: string = unquote(rawToken);
    if (optionsEnded) {
      operands.push(unquote(rawToken));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      continue;
    }
    operands.push(unquote(rawToken));
  }
  return operands;
}

function businessIsRelated(filePath: string): boolean {
  const r = resolveBusinessRealPath(filePath);
  return r.status !== 'outside-root';
}

function businessFirstRelated(paths: string[]): string | null {
  for (const p of paths) {
    if (businessIsRelated(p)) {
      return p;
    }
  }
  return null;
}

function businessGateDeny(filePath: string, operation: 'bash-cp' | 'bash-mkdir' | 'bash-write' | 'bash-delete'): SpecBashMutationResult | null {
  const d = decideBusinessWrite({ filePath: filePath, operation: operation });
  if (d.allowed) {
    return null;
  }
  return block(d.type, d.message);
}

function businessTokenToGatePath(token: string, effectiveCwd: string | null): string | null {
  const direct = resolveBusinessRealPath(token);
  if (direct.status !== 'outside-root') {
    return token;
  }
  const normalized: string | null = resolveTokenToNormalized(token, effectiveCwd);
  if (normalized !== null) {
    const cwdCheck = resolveBusinessRealPath(normalized);
    if (cwdCheck.status !== 'outside-root') {
      return normalized;
    }
  }
  return null;
}

function businessFirstRelatedCwd(paths: string[], effectiveCwd: string | null): string | null {
  for (const p of paths) {
    const gatePath: string | null = businessTokenToGatePath(p, effectiveCwd);
    if (gatePath !== null) {
      return gatePath;
    }
  }
  return null;
}

function findAncestorToken(paths: string[], effectiveCwd: string | null): string | null {
  for (const p of paths) {
    if (isBusinessAncestorOrSelf(p)) {
      return p;
    }
    const normalized: string | null = resolveTokenToNormalized(p, effectiveCwd);
    if (normalized !== null && isBusinessAncestorOrSelf(normalized)) {
      return normalized;
    }
  }
  return null;
}

function absoluteForBusinessToken(token: string, effectiveCwd: string | null): string {
  const trimmed: string = token.trim();
  if (path.isAbsolute(trimmed)) {
    return trimmed;
  }
  const direct: string | null = normalizePath(trimmed);
  if (direct !== null) {
    return path.join(repoRoot(), direct);
  }
  const base: string = effectiveCwd ?? repoRoot();
  return path.resolve(base, trimmed);
}

function hasSymlinkInSource(token: string, effectiveCwd: string | null): boolean {
  const abs: string = absoluteForBusinessToken(token, effectiveCwd);
  try {
    return hasBusinessSymlinkComponent(abs);
  } catch {
    return false;
  }
}

function isOrdinaryFileSource(token: string, effectiveCwd: string | null): boolean {
  const abs: string = absoluteForBusinessToken(token, effectiveCwd);
  try {
    return fs.lstatSync(abs).isFile();
  } catch {
    return false;
  }
}

function mvSourcesForAncestor(args: CopyMoveArguments): string[] {
  if (args.targetDirectory !== null) {
    const out: string[] = [];
    for (const op of args.operands) {
      out.push(unquote(op));
    }
    return out;
  }
  if (args.operands.length <= 1) {
    return [];
  }
  const sources: string[] = [];
  for (let i: number = 0; i < args.operands.length - 1; i++) {
    sources.push(unquote(args.operands[i]!));
  }
  return sources;
}

function parseTruncateOperands(tokens: string[]): string[] {
  const operands: string[] = [];
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      operands.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--size' || token === '--reference') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let consumedNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 's' || ch === 'r') {
          if (j === letters.length - 1) {
            consumedNext = true;
          } else {
            break;
          }
        }
      }
      if (consumedNext) {
        i++;
      }
      continue;
    }
    operands.push(unquote(raw));
  }
  return operands;
}

function parseTouchOperands(tokens: string[]): string[] {
  const operands: string[] = [];
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      operands.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--date' || token === '--reference' || token === '--time') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let consumedNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 'd' || ch === 'r' || ch === 't') {
          if (j === letters.length - 1) {
            consumedNext = true;
          } else {
            break;
          }
        }
      }
      if (consumedNext) {
        i++;
      }
      continue;
    }
    operands.push(unquote(raw));
  }
  return operands;
}

interface LnBusinessParse {
  targetDirectory: string | null;
  operands: string[];
  hasSymbolicLink: boolean;
}

function parseLnTargets(tokens: string[]): LnBusinessParse {
  const operands: string[] = [];
  let targetDirectory: string | null = null;
  let hasSymbolicLink: boolean = false;
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      operands.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    const targetOption: TargetDirectoryOption | null = targetDirectoryOption(tokens, i);
    if (targetOption !== null) {
      if (token.startsWith('-') && token.startsWith('--') === false) {
        const lettersBeforeT: string = token.slice(1);
        const tPos: number = lettersBeforeT.indexOf('t');
        if (tPos >= 0 && lettersBeforeT.slice(0, tPos).includes('s')) {
          hasSymbolicLink = true;
        }
      }
      if (targetOption.value !== null) {
        targetDirectory = unquote(targetOption.value);
      }
      i = targetOption.nextIndex;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--symbolic-link' || token.startsWith('--symbolic-link=')) {
        hasSymbolicLink = true;
      } else if (token === '--suffix') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let consumedNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 's') {
          hasSymbolicLink = true;
          continue;
        }
        if (ch === 'S') {
          if (j === letters.length - 1) {
            consumedNext = true;
          } else {
            break;
          }
        }
      }
      if (consumedNext) {
        i++;
      }
      continue;
    }
    operands.push(unquote(raw));
  }
  return { targetDirectory: targetDirectory, operands: operands, hasSymbolicLink: hasSymbolicLink };
}

function lnBusinessSources(parse: LnBusinessParse): string[] {
  if (parse.targetDirectory !== null || parse.operands.length <= 1) {
    return parse.operands.slice();
  }
  return parse.operands.slice(0, parse.operands.length - 1);
}

interface InstallBusinessParse {
  targetDirectory: string | null;
  operands: string[];
  hasDirectoryMode: boolean;
}

function parseInstallTargets(tokens: string[]): InstallBusinessParse {
  const operands: string[] = [];
  let targetDirectory: string | null = null;
  let hasDirectoryMode: boolean = false;
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      operands.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    const targetOption: TargetDirectoryOption | null = targetDirectoryOption(tokens, i);
    if (targetOption !== null) {
      if (token.startsWith('-') && token.startsWith('--') === false) {
        const lettersBeforeT: string = token.slice(1);
        const tPos: number = lettersBeforeT.indexOf('t');
        if (tPos >= 0 && lettersBeforeT.slice(0, tPos).includes('d')) {
          hasDirectoryMode = true;
        }
      }
      if (targetOption.value !== null) {
        targetDirectory = unquote(targetOption.value);
      }
      i = targetOption.nextIndex;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--directory') {
        hasDirectoryMode = true;
      } else if (token === '--group' || token === '--mode' || token === '--owner' || token === '--suffix' || token === '--strip-program') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let consumedNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 'd') {
          hasDirectoryMode = true;
          continue;
        }
        if (ch === 'g' || ch === 'm' || ch === 'o' || ch === 'S') {
          if (j === letters.length - 1) {
            consumedNext = true;
          } else {
            break;
          }
        }
      }
      if (consumedNext) {
        i++;
      }
      continue;
    }
    operands.push(unquote(raw));
  }
  return { targetDirectory: targetDirectory, operands: operands, hasDirectoryMode: hasDirectoryMode };
}

function lnBusinessDests(parse: LnBusinessParse, effectiveCwd: string | null): string[] {
  if (parse.targetDirectory !== null) {
    const stripped: string = stripTrailingSlashes(parse.targetDirectory);
    const dests: string[] = [];
    for (const src of parse.operands) {
      dests.push(stripped + '/' + basename(src));
    }
    return dests;
  }
  if (parse.operands.length === 0) {
    return [];
  }
  if (parse.operands.length === 1) {
    const srcSingle: string = parse.operands[0]!;
    const base: string = basename(srcSingle);
    if (effectiveCwd === null) {
      return [base];
    }
    return [path.join(effectiveCwd, base)];
  }
  const lastLn: string = parse.operands[parse.operands.length - 1]!;
  return [lastLn];
}

function installBusinessDests(parse: InstallBusinessParse, effectiveCwd: string | null): string[] {
  if (parse.hasDirectoryMode) {
    return parse.operands.slice();
  }
  if (parse.targetDirectory !== null) {
    const stripped: string = stripTrailingSlashes(parse.targetDirectory);
    const dests: string[] = [];
    for (const src of parse.operands) {
      dests.push(stripped + '/' + basename(src));
    }
    return dests;
  }
  if (parse.operands.length === 0) {
    return [];
  }
  if (parse.operands.length === 1) {
    const single: string = parse.operands[0]!;
    return [single];
  }
  const destRaw: string = parse.operands[parse.operands.length - 1]!;
  const sources: string[] = parse.operands.slice(0, parse.operands.length - 1);
  let isDir: boolean = false;
  if (destRaw.endsWith('/') || destRaw.endsWith(String.fromCharCode(92))) {
    isDir = true;
  } else {
    if (sources.length > 1) {
      isDir = true;
    } else {
      const abs: string = absoluteForBusinessToken(destRaw, effectiveCwd);
      try {
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
          isDir = true;
        }
      } catch {
        isDir = false;
      }
    }
  }
  if (isDir) {
    const stripped2: string = stripTrailingSlashes(destRaw);
    const dests2: string[] = [];
    for (const src2 of sources) {
      dests2.push(stripped2 + '/' + basename(src2));
    }
    return dests2;
  }
  return [destRaw];
}

function parseShredOperands(tokens: string[]): string[] {
  const operands: string[] = [];
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      operands.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--iterations' || token === '--size') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let consumedNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 'n' || ch === 's') {
          if (j === letters.length - 1) {
            consumedNext = true;
          } else {
            break;
          }
        }
      }
      if (consumedNext) {
        i++;
      }
      continue;
    }
    operands.push(unquote(raw));
  }
  return operands;
}

function parseDdOfValues(tokens: string[]): string[] {
  const values: string[] = [];
  for (const raw of tokens) {
    const token: string = unquote(raw);
    if (token.startsWith('of=')) {
      const v: string = token.slice('of='.length);
      if (v !== '') {
        values.push(v);
      }
    }
  }
  return values;
}

interface SedBusinessParse {
  hasInPlace: boolean;
  files: string[];
}

function parseSedBusiness(tokens: string[]): SedBusinessParse {
  const files: string[] = [];
  let hasInPlace: boolean = false;
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      files.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('--')) {
      if (token === '--in-place' || token.startsWith('--in-place=')) {
        hasInPlace = true;
      } else if (token === '--expression' || token === '--file' || token === '--line-length') {
        i++;
      }
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let skipNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 'i') {
          hasInPlace = true;
          if (j !== letters.length - 1) {
            break;
          }
        } else if (ch === 'e' || ch === 'f' || ch === 'l') {
          if (j === letters.length - 1) {
            skipNext = true;
          } else {
            break;
          }
        }
      }
      if (skipNext) {
        i++;
      }
      continue;
    }
    files.push(unquote(raw));
  }
  return { hasInPlace: hasInPlace, files: files };
}

interface PerlBusinessParse {
  hasInPlace: boolean;
  files: string[];
}

function parsePerlBusiness(tokens: string[]): PerlBusinessParse {
  const files: string[] = [];
  let hasInPlace: boolean = false;
  let optionsEnded: boolean = false;
  for (let i: number = 0; i < tokens.length; i++) {
    const raw: string = tokens[i]!;
    const token: string = unquote(raw);
    if (optionsEnded) {
      files.push(unquote(raw));
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    if (token.startsWith('--')) {
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      const letters: string = token.slice(1);
      let skipNext: boolean = false;
      for (let j: number = 0; j < letters.length; j++) {
        const ch: string = letters[j]!;
        if (ch === 'i') {
          hasInPlace = true;
          if (j !== letters.length - 1) {
            break;
          }
        } else if (ch === 'e' || ch === 'E' || ch === 'm' || ch === 'M' || ch === 'I' || ch === 'F') {
          if (j === letters.length - 1) {
            skipNext = true;
          } else {
            break;
          }
        }
      }
      if (skipNext) {
        i++;
      }
      continue;
    }
    files.push(unquote(raw));
  }
  return { hasInPlace: hasInPlace, files: files };
}

interface CpBusinessDests {
  dests: string[];
  sources: string[];
}

function cpBusinessDests(parse: CpBusinessParse, effectiveCwd: string | null): CpBusinessDests {
  if (parse.targetDirectory !== null) {
    const targetDir: string = parse.targetDirectory;
    const sources: string[] = parse.operands;
    const stripped: string = stripTrailingSlashes(targetDir);
    const dests: string[] = [];
    for (const src of sources) {
      dests.push(stripped + '/' + basename(src));
    }
    return { dests: dests, sources: sources };
  }
  if (parse.operands.length === 0) {
    return { dests: [], sources: [] };
  }
  if (parse.operands.length === 1) {
    const single: string = parse.operands[0]!;
    return { dests: [single], sources: [] };
  }
  const destRaw: string = parse.operands[parse.operands.length - 1]!;
  const sources2: string[] = parse.operands.slice(0, parse.operands.length - 1);
  let isDir: boolean = false;
  if (destRaw.endsWith('/') || destRaw.endsWith(String.fromCharCode(92))) {
    isDir = true;
  } else {
    if (sources2.length > 1) {
      isDir = true;
    } else {
      const abs: string = absoluteForBusinessToken(destRaw, effectiveCwd);
      try {
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
          isDir = true;
        }
      } catch {
        isDir = false;
      }
    }
  }
  if (isDir) {
    const stripped2: string = stripTrailingSlashes(destRaw);
    const dests2: string[] = [];
    for (const src2 of sources2) {
      dests2.push(stripped2 + '/' + basename(src2));
    }
    return { dests: dests2, sources: sources2 };
  }
  return { dests: [destRaw], sources: sources2 };
}

interface BusinessSegmentDecision {
  isWrite: boolean;
  result: SpecBashMutationResult;
  firstTarget: string | null;
}

function unwrapBusinessCommand(cmd: SimpleCommand | null): SimpleCommand | null {
  let current: SimpleCommand | null = cmd;
  for (let i: number = 0; i < 4 && current !== null; i++) {
    const exe: string = executableName(current.executable);
    const payload: string[] | null = exe === 'exec' ? execPayload(current.arguments) : exe === 'time' ? timePayload(current.arguments) : null;
    if (payload === null) return current;
    const inner: SimpleCommand | null = simpleCommandFromTokens(redirectionFreeTokens(payload));
    if (inner === null) return current;
    current = inner;
  }
  return current;
}

function decideBusinessSegment(segment: string, effectiveCwd: string | null): BusinessSegmentDecision {
  const dollar: string = '$';
  const btCh: string = String.fromCharCode(96);
  const hasSubst: boolean = segment.includes(dollar) || segment.includes(btCh);
  const hasGlob: boolean = segment.includes('*') || segment.includes('?') || segment.includes('[') || segment.includes('{');
  const redir: MutationTarget[] = redirectionTargets(segment);
  const redirPaths: string[] = [];
  for (const t of redir) {
    redirPaths.push(t.path);
  }
  const redirBusiness: string | null = businessFirstRelatedCwd(redirPaths, effectiveCwd);
  const cmd: SimpleCommand | null = unwrapBusinessCommand(simpleCommand(segment));
  if (cmd === null) {
    if (redirBusiness !== null) {
      const denyRedirNull: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRedirNull !== null) {
        return { isWrite: true, result: denyRedirNull, firstTarget: redirBusiness };
      }
      return { isWrite: true, result: ALLOW, firstTarget: redirBusiness };
    }
    const toks: string[] = shellTokens(segment);
    const paths: string[] = [];
    for (const tok of toks) {
      const u: string = unquote(tok);
      paths.push(u);
      if (u.startsWith('--target-directory=')) {
        const v: string = u.slice('--target-directory='.length);
        if (v !== '') {
          paths.push(v);
        }
      }
    }
    const first: string | null = businessFirstRelatedCwd(paths, effectiveCwd);
    if (first !== null) {
      const denyUnp: SpecBashMutationResult | null = businessGateDeny(first, 'bash-write');
      if (denyUnp !== null) {
        return { isWrite: true, result: denyUnp, firstTarget: first };
      }
      return { isWrite: true, result: ALLOW, firstTarget: first };
    }
    return { isWrite: false, result: ALLOW, firstTarget: null };
  }
  const exe: string = executableName(cmd.executable);
  if (exe === 'cp') {
    const parsed: CpBusinessParse = parseCpBusiness(cmd.arguments);
    const ds: CpBusinessDests = cpBusinessDests(parsed, effectiveCwd);
    for (const src of ds.sources) {
      const rr = resolveBusinessRealPath(src);
      if (rr.status === 'rejected') {
        const denySrc: SpecBashMutationResult | null = businessGateDeny(src, 'bash-cp');
        if (denySrc !== null) {
          return { isWrite: true, result: denySrc, firstTarget: src };
        }
      } else {
        const srcNorm: string | null = resolveTokenToNormalized(src, effectiveCwd);
        if (srcNorm !== null) {
          const rr2 = resolveBusinessRealPath(srcNorm);
          if (rr2.status === 'rejected') {
            const denySrc2: SpecBashMutationResult | null = businessGateDeny(srcNorm, 'bash-cp');
            if (denySrc2 !== null) {
              return { isWrite: true, result: denySrc2, firstTarget: srcNorm };
            }
          }
        }
      }
    }
    const firstDestBusiness: string | null = businessFirstRelatedCwd(ds.dests, effectiveCwd);
    const isWriteCp: boolean = firstDestBusiness !== null || redirBusiness !== null;
    if (isWriteCp === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHidden: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHidden !== null) {
          return { isWrite: true, result: denyHidden, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetCp: string = firstDestBusiness !== null ? firstDestBusiness : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForce: SpecBashMutationResult | null = businessGateDeny(firstTargetCp, 'bash-write');
      if (denyForce !== null) {
        return { isWrite: true, result: denyForce, firstTarget: firstTargetCp };
      }
    }
    if (redirBusiness !== null) {
      const denyR: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyR !== null) {
        return { isWrite: true, result: denyR, firstTarget: firstTargetCp };
      }
    }
    if (parsed.hasRecursive) {
      const denyRec: SpecBashMutationResult | null = businessGateDeny(firstTargetCp, 'bash-write');
      if (denyRec !== null) {
        return { isWrite: true, result: denyRec, firstTarget: firstTargetCp };
      }
    }
    if (parsed.hasLink || parsed.hasSymbolicLink) {
      const denyLink: SpecBashMutationResult | null = businessGateDeny(firstTargetCp, 'bash-write');
      if (denyLink !== null) {
        return { isWrite: true, result: denyLink, firstTarget: firstTargetCp };
      }
    }
    if (firstDestBusiness !== null) {
      for (const src of ds.sources) {
        if (hasSymlinkInSource(src, effectiveCwd)) {
          const denySym: SpecBashMutationResult | null = businessGateDeny(firstTargetCp, 'bash-write');
          if (denySym !== null) {
            return { isWrite: true, result: denySym, firstTarget: firstTargetCp };
          }
        }
        if (isOrdinaryFileSource(src, effectiveCwd) === false) {
          const denyOrd: SpecBashMutationResult | null = businessGateDeny(firstTargetCp, 'bash-write');
          if (denyOrd !== null) {
            return { isWrite: true, result: denyOrd, firstTarget: firstTargetCp };
          }
        }
      }
    }
    for (const d of ds.dests) {
      const gateD: string = businessTokenToGatePath(d, effectiveCwd) ?? d;
      const denyD: SpecBashMutationResult | null = businessGateDeny(gateD, 'bash-cp');
      if (denyD !== null) {
        return { isWrite: true, result: denyD, firstTarget: gateD };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetCp };
  }
  if (exe === 'mkdir') {
    const parsedM: MkdirBusinessParse = parseMkdirBusiness(cmd.arguments);
    const firstMkdirBusiness: string | null = businessFirstRelatedCwd(parsedM.operands, effectiveCwd);
    const isWriteM: boolean = firstMkdirBusiness !== null || redirBusiness !== null;
    if (isWriteM === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenM: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenM !== null) {
          return { isWrite: true, result: denyHiddenM, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetM: string = firstMkdirBusiness !== null ? firstMkdirBusiness : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceM: SpecBashMutationResult | null = businessGateDeny(firstTargetM, 'bash-write');
      if (denyForceM !== null) {
        return { isWrite: true, result: denyForceM, firstTarget: firstTargetM };
      }
    }
    if (redirBusiness !== null) {
      const denyRM: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRM !== null) {
        return { isWrite: true, result: denyRM, firstTarget: firstTargetM };
      }
    }
    if (parsedM.hasInvalidFlag || parsedM.hasP === false) {
      if (firstMkdirBusiness !== null) {
        const denyFlag: SpecBashMutationResult | null = businessGateDeny(firstMkdirBusiness, 'bash-write');
        if (denyFlag !== null) {
          return { isWrite: true, result: denyFlag, firstTarget: firstTargetM };
        }
      } else {
        const denyFlag2: SpecBashMutationResult | null = businessGateDeny(firstTargetM, 'bash-write');
        if (denyFlag2 !== null) {
          return { isWrite: true, result: denyFlag2, firstTarget: firstTargetM };
        }
      }
    }
    for (const dir of parsedM.operands) {
      const gateDir: string = businessTokenToGatePath(dir, effectiveCwd) ?? dir;
      const denyDir: SpecBashMutationResult | null = businessGateDeny(gateDir, 'bash-mkdir');
      if (denyDir !== null) {
        return { isWrite: true, result: denyDir, firstTarget: gateDir };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetM };
  }
  if (exe === 'mv') {
    const args: CopyMoveArguments = copyMoveArguments(cmd.arguments);
    const allRaw: string[] = [];
    if (args.targetDirectory !== null) {
      allRaw.push(unquote(args.targetDirectory));
    }
    for (const op of args.operands) {
      allRaw.push(unquote(op));
    }
    const firstMvBusiness: string | null = businessFirstRelatedCwd(allRaw, effectiveCwd);
    const mvSources: string[] = mvSourcesForAncestor(args);
    const mvAncestor: string | null = findAncestorToken(mvSources, effectiveCwd);
    const isWriteMv: boolean = firstMvBusiness !== null || redirBusiness !== null || mvAncestor !== null;
    if (isWriteMv === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenMv: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenMv !== null) {
          return { isWrite: true, result: denyHiddenMv, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetMv: string = firstMvBusiness !== null ? firstMvBusiness : (redirBusiness !== null ? redirBusiness : '.spec/shared/business');
    if (hasSubst || hasGlob) {
      const denyForceMv: SpecBashMutationResult | null = businessGateDeny(firstTargetMv, 'bash-write');
      if (denyForceMv !== null) {
        return { isWrite: true, result: denyForceMv, firstTarget: firstTargetMv };
      }
    }
    if (redirBusiness !== null) {
      const denyRMv: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRMv !== null) {
        return { isWrite: true, result: denyRMv, firstTarget: firstTargetMv };
      }
    }
    if (mvAncestor !== null) {
      const denyAncMv: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
      if (denyAncMv !== null) {
        return { isWrite: true, result: denyAncMv, firstTarget: firstTargetMv };
      }
    }
    if (firstMvBusiness !== null) {
      const denyMv: SpecBashMutationResult | null = businessGateDeny(firstMvBusiness, 'bash-write');
      if (denyMv !== null) {
        return { isWrite: true, result: denyMv, firstTarget: firstTargetMv };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetMv };
  }
  if (exe === 'rm') {
    const ops: string[] = parseRmOperands(cmd.arguments);
    const firstRmBusiness: string | null = businessFirstRelatedCwd(ops, effectiveCwd);
    const rmAncestor: string | null = findAncestorToken(ops, effectiveCwd);
    const isWriteRm: boolean = firstRmBusiness !== null || redirBusiness !== null || rmAncestor !== null;
    if (isWriteRm === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenRm: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-delete');
        if (denyHiddenRm !== null) {
          return { isWrite: true, result: denyHiddenRm, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetRm: string = firstRmBusiness !== null ? firstRmBusiness : (redirBusiness !== null ? redirBusiness : '.spec/shared/business');
    if (hasSubst || hasGlob) {
      const denyForceRm: SpecBashMutationResult | null = businessGateDeny(firstTargetRm, 'bash-delete');
      if (denyForceRm !== null) {
        return { isWrite: true, result: denyForceRm, firstTarget: firstTargetRm };
      }
    }
    if (redirBusiness !== null) {
      const denyRRm: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRRm !== null) {
        return { isWrite: true, result: denyRRm, firstTarget: firstTargetRm };
      }
    }
    if (rmAncestor !== null) {
      const denyAncRm: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-delete');
      if (denyAncRm !== null) {
        return { isWrite: true, result: denyAncRm, firstTarget: firstTargetRm };
      }
    }
    if (firstRmBusiness !== null) {
      const denyRm: SpecBashMutationResult | null = businessGateDeny(firstRmBusiness, 'bash-delete');
      if (denyRm !== null) {
        return { isWrite: true, result: denyRm, firstTarget: firstTargetRm };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetRm };
  }
  if (exe === 'tee') {
    const rawDests: string[] = teeDestinationTokens(cmd.arguments);
    const dests: string[] = [];
    for (const rd of rawDests) {
      dests.push(unquote(rd));
    }
    const firstTeeBusiness: string | null = businessFirstRelatedCwd(dests, effectiveCwd);
    const isWriteTee: boolean = firstTeeBusiness !== null || redirBusiness !== null;
    if (isWriteTee === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenTee: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenTee !== null) {
          return { isWrite: true, result: denyHiddenTee, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetTee: string = firstTeeBusiness !== null ? firstTeeBusiness : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceTee: SpecBashMutationResult | null = businessGateDeny(firstTargetTee, 'bash-write');
      if (denyForceTee !== null) {
        return { isWrite: true, result: denyForceTee, firstTarget: firstTargetTee };
      }
    }
    if (redirBusiness !== null) {
      const denyRTee: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRTee !== null) {
        return { isWrite: true, result: denyRTee, firstTarget: firstTargetTee };
      }
    }
    if (firstTeeBusiness !== null) {
      const denyTee: SpecBashMutationResult | null = businessGateDeny(firstTeeBusiness, 'bash-write');
      if (denyTee !== null) {
        return { isWrite: true, result: denyTee, firstTarget: firstTargetTee };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetTee };
  }
  if (exe === 'truncate') {
    const ops: string[] = parseTruncateOperands(cmd.arguments);
    const firstTrunc: string | null = businessFirstRelatedCwd(ops, effectiveCwd);
    const isWriteTrunc: boolean = firstTrunc !== null || redirBusiness !== null;
    if (isWriteTrunc === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenTrunc: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenTrunc !== null) {
          return { isWrite: true, result: denyHiddenTrunc, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetTrunc: string = firstTrunc !== null ? firstTrunc : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceTrunc: SpecBashMutationResult | null = businessGateDeny(firstTargetTrunc, 'bash-write');
      if (denyForceTrunc !== null) {
        return { isWrite: true, result: denyForceTrunc, firstTarget: firstTargetTrunc };
      }
    }
    if (redirBusiness !== null) {
      const denyRTrunc: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRTrunc !== null) {
        return { isWrite: true, result: denyRTrunc, firstTarget: firstTargetTrunc };
      }
    }
    if (firstTrunc !== null) {
      const denyTrunc: SpecBashMutationResult | null = businessGateDeny(firstTrunc, 'bash-write');
      if (denyTrunc !== null) {
        return { isWrite: true, result: denyTrunc, firstTarget: firstTargetTrunc };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetTrunc };
  }
  if (exe === 'touch') {
    const ops: string[] = parseTouchOperands(cmd.arguments);
    const firstTouch: string | null = businessFirstRelatedCwd(ops, effectiveCwd);
    const isWriteTouch: boolean = firstTouch !== null || redirBusiness !== null;
    if (isWriteTouch === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenTouch: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenTouch !== null) {
          return { isWrite: true, result: denyHiddenTouch, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetTouch: string = firstTouch !== null ? firstTouch : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceTouch: SpecBashMutationResult | null = businessGateDeny(firstTargetTouch, 'bash-write');
      if (denyForceTouch !== null) {
        return { isWrite: true, result: denyForceTouch, firstTarget: firstTargetTouch };
      }
    }
    if (redirBusiness !== null) {
      const denyRTouch: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRTouch !== null) {
        return { isWrite: true, result: denyRTouch, firstTarget: firstTargetTouch };
      }
    }
    if (firstTouch !== null) {
      const denyTouch: SpecBashMutationResult | null = businessGateDeny(firstTouch, 'bash-write');
      if (denyTouch !== null) {
        return { isWrite: true, result: denyTouch, firstTarget: firstTargetTouch };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetTouch };
  }
  if (exe === 'ln') {
    const parsedLn: LnBusinessParse = parseLnTargets(cmd.arguments);
    const lnDests: string[] = lnBusinessDests(parsedLn, effectiveCwd);
    const firstLn: string | null = businessFirstRelatedCwd(lnDests, effectiveCwd);
    let hardSourceBusiness: string | null = null;
    if (parsedLn.hasSymbolicLink === false) {
      const lnSources: string[] = lnBusinessSources(parsedLn);
      hardSourceBusiness = businessFirstRelatedCwd(lnSources, effectiveCwd);
    }
    const isWriteLn: boolean = firstLn !== null || redirBusiness !== null || hardSourceBusiness !== null;
    if (isWriteLn === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenLn: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenLn !== null) {
          return { isWrite: true, result: denyHiddenLn, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetLn: string = firstLn !== null ? firstLn : (redirBusiness !== null ? redirBusiness : (hardSourceBusiness as string));
    if (hardSourceBusiness !== null) {
      const denyHardSrc: SpecBashMutationResult | null = businessGateDeny(hardSourceBusiness, 'bash-write');
      if (denyHardSrc !== null) {
        return { isWrite: true, result: denyHardSrc, firstTarget: firstTargetLn };
      }
    }
    if (hasSubst || hasGlob) {
      const denyForceLn: SpecBashMutationResult | null = businessGateDeny(firstTargetLn, 'bash-write');
      if (denyForceLn !== null) {
        return { isWrite: true, result: denyForceLn, firstTarget: firstTargetLn };
      }
    }
    if (redirBusiness !== null) {
      const denyRLn: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRLn !== null) {
        return { isWrite: true, result: denyRLn, firstTarget: firstTargetLn };
      }
    }
    if (firstLn !== null) {
      const denyLn: SpecBashMutationResult | null = businessGateDeny(firstLn, 'bash-write');
      if (denyLn !== null) {
        return { isWrite: true, result: denyLn, firstTarget: firstTargetLn };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetLn };
  }
  if (exe === 'install') {
    const parsedInst: InstallBusinessParse = parseInstallTargets(cmd.arguments);
    const instDests: string[] = installBusinessDests(parsedInst, effectiveCwd);
    const firstInst: string | null = businessFirstRelatedCwd(instDests, effectiveCwd);
    const isWriteInst: boolean = firstInst !== null || redirBusiness !== null;
    if (isWriteInst === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenInst: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenInst !== null) {
          return { isWrite: true, result: denyHiddenInst, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetInst: string = firstInst !== null ? firstInst : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceInst: SpecBashMutationResult | null = businessGateDeny(firstTargetInst, 'bash-write');
      if (denyForceInst !== null) {
        return { isWrite: true, result: denyForceInst, firstTarget: firstTargetInst };
      }
    }
    if (redirBusiness !== null) {
      const denyRInst: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRInst !== null) {
        return { isWrite: true, result: denyRInst, firstTarget: firstTargetInst };
      }
    }
    if (firstInst !== null) {
      const denyInst: SpecBashMutationResult | null = businessGateDeny(firstInst, 'bash-write');
      if (denyInst !== null) {
        return { isWrite: true, result: denyInst, firstTarget: firstTargetInst };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetInst };
  }
  if (exe === 'shred') {
    const ops: string[] = parseShredOperands(cmd.arguments);
    const firstShred: string | null = businessFirstRelatedCwd(ops, effectiveCwd);
    const shredAncestor: string | null = findAncestorToken(ops, effectiveCwd);
    const isWriteShred: boolean = firstShred !== null || redirBusiness !== null || shredAncestor !== null;
    if (isWriteShred === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenShred: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-delete');
        if (denyHiddenShred !== null) {
          return { isWrite: true, result: denyHiddenShred, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetShred: string = firstShred !== null ? firstShred : (redirBusiness !== null ? redirBusiness : '.spec/shared/business');
    if (hasSubst || hasGlob) {
      const denyForceShred: SpecBashMutationResult | null = businessGateDeny(firstTargetShred, 'bash-delete');
      if (denyForceShred !== null) {
        return { isWrite: true, result: denyForceShred, firstTarget: firstTargetShred };
      }
    }
    if (redirBusiness !== null) {
      const denyRShred: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRShred !== null) {
        return { isWrite: true, result: denyRShred, firstTarget: firstTargetShred };
      }
    }
    if (shredAncestor !== null) {
      const denyAncShred: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-delete');
      if (denyAncShred !== null) {
        return { isWrite: true, result: denyAncShred, firstTarget: firstTargetShred };
      }
    }
    if (firstShred !== null) {
      const denyShred: SpecBashMutationResult | null = businessGateDeny(firstShred, 'bash-delete');
      if (denyShred !== null) {
        return { isWrite: true, result: denyShred, firstTarget: firstTargetShred };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetShred };
  }
  if (exe === 'dd') {
    const ofValues: string[] = parseDdOfValues(cmd.arguments);
    const firstDd: string | null = businessFirstRelatedCwd(ofValues, effectiveCwd);
    const isWriteDd: boolean = firstDd !== null || redirBusiness !== null;
    if (isWriteDd === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        let ofDynamic: boolean = false;
        for (const v of ofValues) {
          if (v.includes(dollar) || v.includes(btCh) || v.includes('*') || v.includes('?') || v.includes('[') || v.includes('{')) {
            ofDynamic = true;
            break;
          }
        }
        if (ofDynamic) {
          const denyHiddenDd: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
          if (denyHiddenDd !== null) {
            return { isWrite: true, result: denyHiddenDd, firstTarget: '.spec/shared/business' };
          }
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetDd: string = firstDd !== null ? firstDd : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceDd: SpecBashMutationResult | null = businessGateDeny(firstTargetDd, 'bash-write');
      if (denyForceDd !== null) {
        return { isWrite: true, result: denyForceDd, firstTarget: firstTargetDd };
      }
    }
    if (redirBusiness !== null) {
      const denyRDd: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRDd !== null) {
        return { isWrite: true, result: denyRDd, firstTarget: firstTargetDd };
      }
    }
    if (firstDd !== null) {
      const denyDd: SpecBashMutationResult | null = businessGateDeny(firstDd, 'bash-write');
      if (denyDd !== null) {
        return { isWrite: true, result: denyDd, firstTarget: firstTargetDd };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetDd };
  }
  if (exe === 'sed') {
    const parsedSed: SedBusinessParse = parseSedBusiness(cmd.arguments);
    if (parsedSed.hasInPlace === false) {
      if (redirBusiness !== null) {
        if (hasSubst || hasGlob) {
          const denyForceSedR: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
          if (denyForceSedR !== null) {
            return { isWrite: true, result: denyForceSedR, firstTarget: redirBusiness };
          }
        }
        const denyRSed: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
        if (denyRSed !== null) {
          return { isWrite: true, result: denyRSed, firstTarget: redirBusiness };
        }
        return { isWrite: true, result: ALLOW, firstTarget: redirBusiness };
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstSed: string | null = businessFirstRelatedCwd(parsedSed.files, effectiveCwd);
    const isWriteSed: boolean = firstSed !== null || redirBusiness !== null;
    if (isWriteSed === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenSed: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenSed !== null) {
          return { isWrite: true, result: denyHiddenSed, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetSed: string = firstSed !== null ? firstSed : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForceSed: SpecBashMutationResult | null = businessGateDeny(firstTargetSed, 'bash-write');
      if (denyForceSed !== null) {
        return { isWrite: true, result: denyForceSed, firstTarget: firstTargetSed };
      }
    }
    if (redirBusiness !== null) {
      const denyRSed2: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRSed2 !== null) {
        return { isWrite: true, result: denyRSed2, firstTarget: firstTargetSed };
      }
    }
    if (firstSed !== null) {
      const denySed: SpecBashMutationResult | null = businessGateDeny(firstSed, 'bash-write');
      if (denySed !== null) {
        return { isWrite: true, result: denySed, firstTarget: firstTargetSed };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetSed };
  }
  if (exe === 'perl') {
    const parsedPerl: PerlBusinessParse = parsePerlBusiness(cmd.arguments);
    if (parsedPerl.hasInPlace === false) {
      if (redirBusiness !== null) {
        if (hasSubst || hasGlob) {
          const denyForcePerlR: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
          if (denyForcePerlR !== null) {
            return { isWrite: true, result: denyForcePerlR, firstTarget: redirBusiness };
          }
        }
        const denyRPerl: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
        if (denyRPerl !== null) {
          return { isWrite: true, result: denyRPerl, firstTarget: redirBusiness };
        }
        return { isWrite: true, result: ALLOW, firstTarget: redirBusiness };
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstPerl: string | null = businessFirstRelatedCwd(parsedPerl.files, effectiveCwd);
    const isWritePerl: boolean = firstPerl !== null || redirBusiness !== null;
    if (isWritePerl === false) {
      if ((hasSubst || hasGlob) && segment.includes('.spec/shared/business')) {
        const denyHiddenPerl: SpecBashMutationResult | null = businessGateDeny('.spec/shared/business', 'bash-write');
        if (denyHiddenPerl !== null) {
          return { isWrite: true, result: denyHiddenPerl, firstTarget: '.spec/shared/business' };
        }
      }
      return { isWrite: false, result: ALLOW, firstTarget: null };
    }
    const firstTargetPerl: string = firstPerl !== null ? firstPerl : (redirBusiness as string);
    if (hasSubst || hasGlob) {
      const denyForcePerl: SpecBashMutationResult | null = businessGateDeny(firstTargetPerl, 'bash-write');
      if (denyForcePerl !== null) {
        return { isWrite: true, result: denyForcePerl, firstTarget: firstTargetPerl };
      }
    }
    if (redirBusiness !== null) {
      const denyRPerl2: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyRPerl2 !== null) {
        return { isWrite: true, result: denyRPerl2, firstTarget: firstTargetPerl };
      }
    }
    if (firstPerl !== null) {
      const denyPerl: SpecBashMutationResult | null = businessGateDeny(firstPerl, 'bash-write');
      if (denyPerl !== null) {
        return { isWrite: true, result: denyPerl, firstTarget: firstTargetPerl };
      }
    }
    return { isWrite: true, result: ALLOW, firstTarget: firstTargetPerl };
  }
  if (redirBusiness !== null) {
    if (hasSubst || hasGlob) {
      const denyForceO: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
      if (denyForceO !== null) {
        return { isWrite: true, result: denyForceO, firstTarget: redirBusiness };
      }
    }
    const denyRO: SpecBashMutationResult | null = businessGateDeny(redirBusiness, 'bash-write');
    if (denyRO !== null) {
      return { isWrite: true, result: denyRO, firstTarget: redirBusiness };
    }
    return { isWrite: true, result: ALLOW, firstTarget: redirBusiness };
  }
  return { isWrite: false, result: ALLOW, firstTarget: null };
}function decideTarget(target: MutationTarget, workspace: string | null): SpecBashMutationResult {
  const resolved = resolveMutationPath(target.path);
  if (!resolved.ok) return resolved.result;
  const { normalized } = resolved;
  const pathDecision = decideSpecPath(normalized, workspace);
  if (!pathDecision.allowed) return block('spec-bash-write-blocked', pathDecision.message);
  return validateSchemaMutation(target, normalized);
}

export function classifySpecBashMutation(
  command: string,
  workspace: string | null,
  cwd: string | null
): SpecBashMutationResult {
  const businessSegments: string[] = commandSegments(command);
  const businessCwdChain: (string | null)[] = effectiveCwdChain(businessSegments, cwd);
  let anyBusinessWrite: boolean = false;
  let firstBusinessTargetOverall: string | null = null;
  for (let segIndex: number = 0; segIndex < businessSegments.length; segIndex++) {
    const seg: string = businessSegments[segIndex]!;
    const segCwd: string | null = businessCwdChain[segIndex]!;
    const dec: BusinessSegmentDecision = decideBusinessSegment(seg, segCwd);
    if (dec.result.allowed === false) {
      return dec.result;
    }
    if (dec.isWrite) {
      anyBusinessWrite = true;
      if (firstBusinessTargetOverall === null && dec.firstTarget !== null) {
        firstBusinessTargetOverall = dec.firstTarget;
      }
    }
  }
  if (businessSegments.length > 1 && anyBusinessWrite && firstBusinessTargetOverall !== null) {
    const denyCompound: SpecBashMutationResult | null = businessGateDeny(firstBusinessTargetOverall, 'bash-write');
    if (denyCompound !== null) {
      return denyCompound;
    }
  }
  if (!SPEC_PATH_SIGNAL.test(command)) {
    if (!cwd) return ALLOW;
    const cwdNormalized = normalizePath(cwd);
    if (!cwdNormalized || !isGuardedPath(cwdNormalized, workspace)) return ALLOW;
  }
  const segments = commandSegments(command);
  const guarded = detectGuarded(segments, workspace, cwd);
  if (guarded) {
    const guardedResult = decideGuardedCommand(command, segments, workspace, cwd);
    if (!guardedResult.allowed) return guardedResult;
  } else {
    const substitutionResult = decideCommandSubstitutions(command, workspace, cwd);
    if (!substitutionResult.allowed) return substitutionResult;
    if (hasOpaqueInterpreter(command)) {
      return block('spec-bash-write-unresolved', 'Opaque nested interpreter references .spec/; use canonical Write/Edit');
    }
  }
  for (const segment of segments) {
    const targets = mutationTargets(segment);
    for (const target of targets) {
      const result = decideTarget(target, workspace);
      if (!result.allowed) return result;
    }
  }
  return ALLOW;
}
