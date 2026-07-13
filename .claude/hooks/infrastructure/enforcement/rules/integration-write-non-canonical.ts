import * as fs from 'fs';
import * as path from 'path';
import Ajv2020 from 'ajv/dist/2020';
import { LENS_WRITE_COMMANDS } from '../../../../../integrations/lens/write-commands';
import { splitShellSegments } from '../../browser-policy';
import { makeRuleResult, pushBlock } from '../../hook-logger';
import { resolveInRepo, resolveRepoPathField } from '../../paths';
import { validatePathSecurity } from '../../path-security';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

const HANDOFF_SCHEMA_PATH = '.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json';
const COMMAND_OWNER: Readonly<Record<string, string>> = {
  'ensure-project': 'connectors/provision',
  'ensure-domain': 'connectors/provision',
  'ensure-mockup-host': 'connectors/provision',
  'refresh-mockup-host': 'connectors/provision',
  'rotate-key': 'connectors/provision',
  'upload': 'connectors/publish',
  'ensure-review-link': 'connectors/publish',
  'resolve': 'connectors/resolve'
};

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

interface ConnectorHandoff {
  $schema: 'handoff-v1';
  subroutines?: string[];
  inputs: { [key: string]: JsonValue };
  outputs: { log_path: string };
}

interface LensWriteInvocation {
  command: string;
  flags: Readonly<Record<string, string | true>>;
}

const handoffSchema = JSON.parse(fs.readFileSync(resolveInRepo(HANDOFF_SCHEMA_PATH), 'utf8')) as object;
const validateHandoff = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false }).compile<ConnectorHandoff>(handoffSchema);

function tokenizeShellSegment(segment: string): string[] {
  const tokens: string[] = [];
  let token = '';
  let quote: '"' | "'" | null = null;
  const pushToken = (): void => {
    if (token !== '') tokens.push(token);
    token = '';
  };
  const trimmed = segment.trim();
  for (let index = 0; index < trimmed.length; index += 1) {
    const character = trimmed[index]!;
    if (character === '\\' && quote === '"' && ['"', '\\', '$', '`'].includes(trimmed[index + 1] ?? '')) {
      token += trimmed[index + 1]!;
      index += 1;
      continue;
    }
    if (quote !== null) {
      if (character === quote) quote = null;
      else token += character;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (/\s/.test(character)) {
      pushToken();
      continue;
    }
    token += character;
  }
  pushToken();
  return tokens;
}

function parseFlags(tokens: string[]): Readonly<Record<string, string | true>> {
  const flags: Record<string, string | true> = {};
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (!token.startsWith('--')) continue;
    const equalsIndex = token.indexOf('=');
    if (equalsIndex > 2) {
      flags[token.slice(2, equalsIndex)] = token.slice(equalsIndex + 1);
      continue;
    }
    const next = tokens[index + 1];
    if (!next || next.startsWith('--')) {
      flags[token.slice(2)] = true;
      continue;
    }
    flags[token.slice(2)] = next;
    index += 1;
  }
  return flags;
}

function classifyLensWrite(segment: string): LensWriteInvocation | null {
  const tokens = tokenizeShellSegment(segment);
  if (tokens[0] !== 'bun') return null;
  const commandIndex = tokens[1] === 'run' && tokens[2] === 'integration' && tokens[3] === 'lens'
    ? 4
    : tokens[1]?.replace(/\\/g, '/') === 'integrations/_runner.ts' && tokens[2] === 'lens'
      ? 3
      : -1;
  if (commandIndex < 0) return null;
  const command = tokens[commandIndex];
  if (!command || !LENS_WRITE_COMMANDS.includes(command)) return null;
  return { command, flags: parseFlags(tokens.slice(commandIndex + 1)) };
}

function block(result: RuleResult, command: string, owner: string, message: string): void {
  pushBlock(
    result,
    'integration-write-non-canonical',
    `${message} Lens write "${command}" must use dev-lens-connector ${owner} with its current handoff path; this validates the structural connector lane, not caller identity or operator proof.`,
    { command, requiredSubroutine: owner }
  );
}

function comparablePath(value: string): string {
  const resolved = path.resolve(resolveRepoPathField(value));
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function loadValidatedHandoff(
  write: LensWriteInvocation,
  result: RuleResult,
  owner: string
): ConnectorHandoff | null {
  const handoffFlag = write.flags['connector-handoff'];
  if (typeof handoffFlag !== 'string' || handoffFlag.trim() === '') {
    block(result, write.command, owner, 'Missing --connector-handoff <path>.');
    return null;
  }
  const securityError = validatePathSecurity(handoffFlag, 'connector-handoff');
  if (securityError) {
    block(result, write.command, owner, securityError);
    return null;
  }
  const handoffPath = resolveRepoPathField(handoffFlag);
  let handoffText: string;
  try {
    handoffText = fs.readFileSync(handoffPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    block(result, write.command, owner, `Cannot read connector handoff "${handoffFlag}": ${message}.`);
    return null;
  }
  let handoffValue: JsonValue;
  try {
    handoffValue = JSON.parse(handoffText) as JsonValue;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    block(result, write.command, owner, `Connector handoff "${handoffFlag}" is not valid JSON: ${message}.`);
    return null;
  }
  if (!validateHandoff(handoffValue)) {
    block(result, write.command, owner, `Connector handoff "${handoffFlag}" fails lens-connector-handoff.schema.json: ${JSON.stringify(validateHandoff.errors)}.`);
    return null;
  }
  return handoffValue;
}

function validateResolveManifest(write: LensWriteInvocation, handoff: ConnectorHandoff, result: RuleResult): void {
  const owner = 'connectors/resolve';
  const handoffFlag = write.flags['connector-handoff'];
  const manifestFlag = write.flags['applied-annotations'];
  if (typeof manifestFlag !== 'string' || manifestFlag.trim() === '') {
    block(result, write.command, owner, 'Resolve is missing --applied-annotations <path>.');
    return;
  }
  const handoffManifest = handoff.inputs.applied_annotations_path;
  if (typeof handoffManifest !== 'string') {
    block(result, write.command, owner, `Connector handoff "${handoffFlag}" lacks inputs.applied_annotations_path.`);
    return;
  }
  if (comparablePath(manifestFlag) !== comparablePath(handoffManifest)) {
    block(
      result,
      write.command,
      owner,
      `Resolve manifest mismatch: --applied-annotations="${manifestFlag}" but handoff inputs.applied_annotations_path="${handoffManifest}".`
    );
  }
}

function validateWriteInvocation(write: LensWriteInvocation, result: RuleResult): void {
  const owner = COMMAND_OWNER[write.command]!;
  const handoff = loadValidatedHandoff(write, result, owner);
  if (!handoff) return;
  if (!handoff.subroutines?.includes(owner)) {
    block(result, write.command, owner, `Connector handoff "${write.flags['connector-handoff']}" does not select owning subroutine ${owner}.`);
    return;
  }
  if (write.command === 'resolve') validateResolveManifest(write, handoff, result);
}

const rule: Rule = {
  id: 'integration-write-non-canonical',
  appliesTo: { tools: ['Bash'], phase: 'pre' },
  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    for (const segment of splitShellSegments(invocation.command ?? '')) {
      const write = classifyLensWrite(segment);
      if (!write) continue;
      validateWriteInvocation(write, result);
      if (result.blocks.length > 0) return result;
    }
    return result;
  }
};

export { classifyLensWrite };
export default rule;
