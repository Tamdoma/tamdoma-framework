import * as path from 'node:path';
import { flattenDiagnosticMessageText, parseConfigFileTextToJson } from 'typescript';

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export function objectValue(value: JsonValue, source: string): { [key: string]: JsonValue } {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new TypeError(`Expected JSON object in ${source}`);
  return value;
}

export function jsonObject(content: string, source: string): { [key: string]: JsonValue } {
  return objectValue(JSON.parse(content) as JsonValue, source);
}

export function jsoncObject(content: string, source: string): { [key: string]: JsonValue } {
  const parsed = parseConfigFileTextToJson(source, content);
  if (parsed.error !== undefined)
    throw new SyntaxError(`${source}: ${flattenDiagnosticMessageText(parsed.error.messageText, '\n')}`);
  return objectValue(parsed.config as JsonValue, source);
}

export function stringArray(value: JsonValue | undefined, source: string): string[] {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string'))
    throw new TypeError(`Expected string array in ${source}`);
  return value;
}

export function absoluteCompilerPaths(value: JsonValue | undefined, repoRoot: string): { [key: string]: string[] } {
  if (value === undefined) return {};
  const mappings = objectValue(value, 'generated tsconfig compilerOptions.paths');
  return Object.fromEntries(
    Object.entries(mappings).map(([alias, targets]) => [
      alias,
      stringArray(targets, `generated tsconfig compilerOptions.paths.${alias}`).map((target) =>
        path.resolve(repoRoot, target)
      )
    ])
  );
}
