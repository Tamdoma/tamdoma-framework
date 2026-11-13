// Shared stop and load helper for the writer-owned artifact loaders (sitemap,
// persona, link plan, dilutors). A stop is an ordinary failure: code, file and
// field, never a HALT or MISSING_INPUT question.

import * as fs from 'node:fs';
import type { ErrorObject, ValidateFunction } from 'ajv';

export type ArtifactPrefix = 'SITEMAP' | 'PERSONA' | 'LINK_PLAN' | 'DILUTORS' | 'ELIGIBILITY' | 'TOPIC_FACTS' | 'DIRECTION' | 'TOPIC_OWNERSHIP';

export class ArtifactLoadStop extends Error {
  readonly code: string;
  readonly file: string;
  readonly field: string;

  constructor(code: string, file: string, field: string, detail: string) {
    super(`${code}: file=${file} field=${field}: ${detail}`);
    this.name = 'ArtifactLoadStop';
    this.code = code;
    this.file = file;
    this.field = field;
  }
}

// The instance pointer of a schema error; a missing required property names
// the property itself.
export function schemaErrorField(error: ErrorObject): string {
  return error.keyword === 'required'
    ? `${error.instancePath}/${String(error.params.missingProperty)}`
    : error.instancePath;
}

export function parseWithSchema<T>(value: unknown, file: string, prefix: ArtifactPrefix, validate: ValidateFunction<T>): T {
  if (validate(value)) return value;
  const errors = validate.errors as ErrorObject[];
  throw new ArtifactLoadStop(`${prefix}_INVALID`, file, schemaErrorField(errors[0]), JSON.stringify(errors));
}

export function loadJsonArtifact<T>(file: string, prefix: ArtifactPrefix, parse: (value: unknown, path: string) => T): T {
  if (!fs.existsSync(file)) throw new ArtifactLoadStop(`${prefix}_MISSING`, file, '', 'file is absent');
  const text = fs.readFileSync(file, 'utf8');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new ArtifactLoadStop(`${prefix}_UNREADABLE`, file, '', (error as SyntaxError).message);
  }
  return parse(value, file);
}
