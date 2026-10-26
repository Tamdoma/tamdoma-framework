// Editorial-direction contract: the one schema and loader for
// 04-content/editorial-direction.json. The prep gate, prepare-briefs and
// the instructions' agreement test all read this module.

import Ajv2020 from 'ajv/dist/2020';
import { loadJsonArtifact, parseWithSchema } from '../../_shared/libraries/artifact-contract';

export interface DirectionDoc {
  _schema_version: string;
  site_id: string;
  reader_purpose: string;
  required_facts: string[];
  section_intents: Record<string, string[]>;
}

export const DIRECTION_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  required: ['_schema_version', 'site_id', 'reader_purpose', 'required_facts', 'section_intents'],
  properties: {
    _schema_version: { const: '1.0.0' },
    site_id: { type: 'string', minLength: 1 },
    reader_purpose: { type: 'string', minLength: 1 },
    required_facts: { type: 'array', items: { type: 'string' } },
    section_intents: {
      type: 'object',
      additionalProperties: {
        type: 'array',
        items: { type: 'string', minLength: 1 },
        minItems: 1,
      },
    },
  },
};

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateDirection = ajv.compile<DirectionDoc>(DIRECTION_SCHEMA);

export function parseDirection(value: unknown, file: string): DirectionDoc {
  return parseWithSchema(value, file, 'DIRECTION', validateDirection);
}

export function loadDirection(file: string): DirectionDoc {
  return loadJsonArtifact(file, 'DIRECTION', parseDirection);
}

export function intentsFor(direction: DirectionDoc, kind: string): string[] | undefined {
  return direction.section_intents[kind];
}

export function normalizeFragment(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
