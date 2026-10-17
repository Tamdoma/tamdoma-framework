// Persona loader: the one reader and pre-write check for 01-persona/persona.json.

import { loadJsonArtifact, parseWithSchema } from '../../_shared/libraries/artifact-contract';
import { personaSchemaValidator, type Persona } from './generate-persona';

export function parsePersona(value: unknown, file: string): Persona {
  return parseWithSchema(value, file, 'PERSONA', personaSchemaValidator());
}

export function loadPersona(file: string): Persona {
  return loadJsonArtifact(file, 'PERSONA', parsePersona);
}
