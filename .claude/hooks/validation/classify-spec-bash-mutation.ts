import {
  doubleQuotedHeredocPart,
  escapedHeredocPart,
  heredocBodyAt,
  heredocDelimiterStart,
  heredocDelimiterWord,
  heredocLineAt,
  heredocMarkerAt,
  singleQuotedHeredocPart,
  splitShellSegments,
  type HeredocBody,
  type HeredocDelimiter,
  type HeredocLine,
  type HeredocMarker,
  type HeredocWordPart,
} from '../infrastructure/browser-policy';
import * as fs from 'fs';
import * as path from 'path';
import { repoRoot } from '../infrastructure/paths';
import { decideSpecPath, normalizePath, escapeRegex } from './validate-spec-path';
import { getSchemaForPath, validateYamlFrontmatter } from './validate-yaml-frontmatter';

export interface SpecBashMutationResult {
  allowed: boolean;
  code?: 'spec-bash-write' | 'spec-bash-write-blocked' | 'spec-bash-write-unresolved';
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
  segment: string,
  isSeparator: (segment: string, index: number) => boolean
): string[] {
  const segments: string[] = [];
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
        segments.push(segment.slice(segmentStart, index));
        segmentStart = index + 1;
        atWordStart = true;
        continue;
      }
      atWordStart = /[\s;&|()<>]/.test(character);
      continue;
    }
    atWordStart = wordStartAfterLiteral(atWordStart, character, wasEscaped);
  }
  segments.push(segment.slice(segmentStart));
  return segments;
}

function commandSegments(command: string): string[] {
  return splitShellSegments(command)
    .flatMap((segment) => splitAdditionalSegments(segment, isBackgroundSeparator));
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
  const token = tokens[index]!;
  const shortTarget = token.match(/^-[A-Za-z]*t(.*)$/);
  if (shortTarget) {
    const attached = shortTarget[1];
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
  let optionsEnded = false;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]!;
    if (optionsEnded) {
      operands.push(token);
      continue;
    }
    if (token === '--') {
      optionsEnded = true;
      continue;
    }
    const targetOption = targetDirectoryOption(tokens, index);
    if (targetOption) {
      targetDirectory = targetOption.value;
      index = targetOption.nextIndex;
      continue;
    }
    if (token.startsWith('-')) continue;
    operands.push(token);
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

function shellSeparators(command: string, segments: string[]): Array<'pipe' | 'other' | null> {
  const separators: Array<'pipe' | 'other' | null> = [null];
  let offset = 0;
  for (let index = 0; index < segments.length - 1; index++) {
    offset += segments[index]!.length;
    const separator = command.slice(offset).match(/^(?:\r?\n|&&|\|\||;;|;|\||&)/)![0];
    separators.push(separator === '|' ? 'pipe' : 'other');
    offset += separator.length;
  }
  return separators;
}

function hasPipeConnectedInterpreter(command: string, segments: string[]): boolean {
  const separators = shellSeparators(command, segments);
  return segments.some((segment, index) => {
    const interpreterSegment = segment.replace(/^\s*&\s*/, '');
    return index > 0
      && separators[index] === 'pipe'
      && isInterpreterCommand(interpreterSegment)
      && (SPEC_PATH_SIGNAL.test(interpreterSegment) || SPEC_PATH_SIGNAL.test(segments[index - 1]!));
  });
}

function hasOpaqueInterpreter(command: string): boolean {
  const heredocScan = scanInterpreterHeredocs(command);
  if (heredocScan.blocked) return true;
  const segments = splitShellSegments(heredocScan.commandText)
    .flatMap((segment) => splitAdditionalSegments(segment, isInterpreterSeparator));
  return segments.some((segment) => SPEC_PATH_SIGNAL.test(segment) && containsNestedInterpreter(segment))
    || segments.some(hasInterpreterHereString)
    || hasPipeConnectedInterpreter(heredocScan.commandText, segments);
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

function decideTarget(target: MutationTarget, workspace: string | null): SpecBashMutationResult {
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
