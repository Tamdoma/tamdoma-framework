import { readFileSync } from 'node:fs';

type FieldSet = {
  properties: Record<string, Field>;
  required: string[];
};

type Field = { 'x-script-stamped': true } | {
  'x-script-stamped'?: never;
  description: string;
} & (
  | { type: string | string[] }
  | ({ type: 'object' } & FieldSet)
  | { type: 'array'; items: { type: string } | { $ref: `#/$defs/${string}` } }
  | { enum: string[] }
  | { anyOf: { const: string }[] }
  | { const: string }
);

type EvidenceSchema = FieldSet & { $defs: Record<string, FieldSet> };

export function renderEvidenceDraftContract(schemaPath: string): string {
  const schema: EvidenceSchema = JSON.parse(readFileSync(schemaPath, 'utf8')) as EvidenceSchema;
  const renderFields = (fields: FieldSet, indent: string): string[] =>
    Object.entries(fields.properties).flatMap(([name, field]): string[] => {
      if (field['x-script-stamped']) return [];

      const item = 'items' in field ? field.items : null;
      const entries: FieldSet | null = item !== null && '$ref' in item
        ? schema.$defs[item.$ref.slice('#/$defs/'.length)]
        : 'properties' in field ? field : null;
      const shape: string = item !== null
        ? `array of ${'type' in item ? item.type : 'object'} values`
        : 'type' in field
          ? [field.type].flat().join(' or ')
          : ('enum' in field ? field.enum : 'anyOf' in field ? field.anyOf.map((option): string => option.const) : [field.const])
            .map((value): string => `\`${value}\``)
            .join(' or ');
      const required: string = fields.required.includes(name) ? ', required' : '';

      return [
        `${indent}- \`${name}\` (${shape}${required}): ${field.description}`,
        ...(entries === null ? [] : renderFields(entries, indent + '  ')),
      ];
    });

  return renderFields(schema, '').join('\n');
}
