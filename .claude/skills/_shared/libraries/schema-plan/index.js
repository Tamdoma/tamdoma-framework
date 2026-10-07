// Single shared reader for the machine schema plan in schema-recommendations.md.
// The plan lives in exactly one HTML-comment-marked fenced json block:
//   <!-- schema-plan:v1 -->
//   ```json
//   { ... }
//   ```
// Prose and unmarked fenced blocks are human documentation and are never read.
// parseSchemaPlan returns { plan } on a valid plan and { error: { code, message } }
// on input failures; it throws only on programmer misuse (non-string input).

const PLAN_FORMAT = 'schema-plan/v1';
const PLAN_SCOPES = Object.freeze(['local', 'national', 'ecommerce']);

const MARKER_PATTERN = /<!--\s*schema-plan:v1\s*-->/g;
const FENCE_PATTERN = /```json[^\S\n]*\n([\s\S]*?)```/;

const fail = (code, message) => ({ error: { code, message } });

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isStringArray = (value) => Array.isArray(value) && value.every((entry) => typeof entry === 'string');

const isStringRecord = (value) =>
  isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string');

function parseRelationships(value, field) {
  if (!Array.isArray(value)) {
    return fail(
      'SCHEMA_PLAN_INVALID:' + field,
      field + ' must be an array of { from, via, to } relationship objects'
    );
  }
  const relationships = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.from !== 'string' || typeof entry.via !== 'string' || typeof entry.to !== 'string') {
      return fail(
        'SCHEMA_PLAN_INVALID:' + field,
        field + ' entries must be objects with string keys from, via, to'
      );
    }
    relationships.push({ from: entry.from, via: entry.via, to: entry.to });
  }
  return { value: relationships };
}

function parseTemplate(name, value) {
  const field = 'templates.' + name;
  if (!isRecord(value)) {
    return fail('SCHEMA_PLAN_INVALID:' + field, field + ' must be an object');
  }
  if (!isStringArray(value['@type'])) {
    return fail('SCHEMA_PLAN_INVALID:' + field + '.@type', field + '.@type must be an array of schema.org type names');
  }
  if (!isStringRecord(value.ids)) {
    return fail('SCHEMA_PLAN_INVALID:' + field + '.ids', field + '.ids must be an object of logical id to @id pattern');
  }
  if (!isStringArray(value.required_entities)) {
    return fail('SCHEMA_PLAN_INVALID:' + field + '.required_entities', field + '.required_entities must be an array of type names');
  }
  if (!isRecord(value.required_properties) ||
      !Object.values(value.required_properties).every(isStringArray)) {
    return fail('SCHEMA_PLAN_INVALID:' + field + '.required_properties', field + '.required_properties must map type names to property name arrays');
  }
  const relationships = parseRelationships(value.required_relationships, field + '.required_relationships');
  if (relationships.error) return relationships;
  return {
    value: {
      '@type': value['@type'].slice(),
      ids: { ...value.ids },
      required_entities: value.required_entities.slice(),
      required_properties: Object.fromEntries(
        Object.entries(value.required_properties).map(([type, props]) => [type, props.slice()])
      ),
      required_relationships: relationships.value,
    },
  };
}

function parseRoutes(value, templates) {
  if (!isRecord(value)) {
    return fail('SCHEMA_PLAN_INVALID:routes', 'routes must be an object mapping /route/ to a binding');
  }
  const routes = {};
  for (const [route, binding] of Object.entries(value)) {
    const field = 'routes.' + route;
    if (!route.startsWith('/')) {
      return fail('SCHEMA_PLAN_INVALID:' + field, 'route keys must start with / (got ' + JSON.stringify(route) + ')');
    }
    if (!isRecord(binding)) {
      return fail('SCHEMA_PLAN_INVALID:' + field, field + ' must be an object with a template key');
    }
    if (typeof binding.template !== 'string' || !(binding.template in templates)) {
      return fail(
        'SCHEMA_PLAN_INVALID:' + field,
        field + '.template ' + JSON.stringify(binding.template) + ' names no template declared in templates'
      );
    }
    if (binding.tokens !== undefined && !isStringRecord(binding.tokens)) {
      return fail('SCHEMA_PLAN_INVALID:' + field + '.tokens', field + '.tokens must map token names to string values');
    }
    routes[route] = { template: binding.template, tokens: { ...binding.tokens } };
  }
  return { value: routes };
}

function parseSchemaPlan(markdown) {
  if (typeof markdown !== 'string') {
    throw new TypeError('parseSchemaPlan(markdown): markdown must be a string, got ' + typeof markdown);
  }

  const markers = [...markdown.matchAll(MARKER_PATTERN)];
  if (markers.length === 0) {
    return fail(
      'SCHEMA_PLAN_MISSING',
      'no <!-- schema-plan:v1 --> marker found: this schema-recommendations.md predates the machine plan (migrate it to emit the marked plan block) or a new producer revision dropped it'
    );
  }
  if (markers.length > 1) {
    return fail(
      'SCHEMA_PLAN_INVALID:marker',
      'found ' + markers.length + ' <!-- schema-plan:v1 --> markers; one artifact carries exactly one plan'
    );
  }

  const afterMarker = markdown.slice(markers[0].index + markers[0][0].length);
  const fence = afterMarker.match(FENCE_PATTERN);
  if (!fence) {
    return fail('SCHEMA_PLAN_PARSE', 'marker found but no fenced json block follows it');
  }

  let raw;
  try {
    raw = JSON.parse(fence[1]);
  } catch (error) {
    return fail('SCHEMA_PLAN_PARSE', 'marked json block is not valid JSON: ' + error.message);
  }

  if (!isRecord(raw) || raw.plan_format !== PLAN_FORMAT) {
    return fail(
      'SCHEMA_PLAN_VERSION_UNKNOWN',
      'plan_format must be ' + PLAN_FORMAT + ', got ' + JSON.stringify(isRecord(raw) ? raw.plan_format : raw)
    );
  }
  if (!PLAN_SCOPES.includes(raw.scope)) {
    return fail(
      'SCHEMA_PLAN_SCOPE_UNKNOWN',
      'scope must be one of ' + PLAN_SCOPES.join(', ') + ', got ' + JSON.stringify(raw.scope)
    );
  }
  if (typeof raw.producer_revision !== 'string' || raw.producer_revision.length === 0) {
    return fail('SCHEMA_PLAN_INVALID:producer_revision', 'producer_revision must be a non-empty string the producer stamps');
  }
  if (!isStringArray(raw.tokens)) {
    return fail('SCHEMA_PLAN_INVALID:tokens', 'tokens must be an array of declared substitution-token names');
  }
  if (!isRecord(raw.templates)) {
    return fail('SCHEMA_PLAN_INVALID:templates', 'templates must be an object of named template graphs');
  }

  const templates = {};
  for (const [name, value] of Object.entries(raw.templates)) {
    const parsed = parseTemplate(name, value);
    if (parsed.error) return parsed;
    templates[name] = parsed.value;
  }

  const routes = parseRoutes(raw.routes, templates);
  if (routes.error) return routes;

  return {
    plan: {
      plan_format: raw.plan_format,
      scope: raw.scope,
      producer_revision: raw.producer_revision,
      tokens: raw.tokens.slice(),
      templates,
      routes: routes.value,
    },
  };
}

module.exports = { parseSchemaPlan, PLAN_FORMAT, PLAN_SCOPES };
