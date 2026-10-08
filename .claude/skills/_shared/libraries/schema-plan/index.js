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
const TOKEN_PATTERN = /[[{]([^\]{}[\]]+)[\]}]/g;
const canonicalToken = (name) => name.trim().toLowerCase().replace(/[\s_]+/g, '-');

const MARKER_PATTERN = /<!--\s*schema-plan:v1\s*-->/g;
const FENCE_PATTERN = /```json[^\S\n]*\n([\s\S]*?)```/;

const fail = (code, message) => ({ error: { code, message } });

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isStringArray = (value) => Array.isArray(value) && value.every((entry) => typeof entry === 'string');

const isStringRecord = (value) =>
  isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string');

// A template's graph array is the authored form: the producer copies its own
// example's entity array verbatim. ids, required_entities,
// required_properties and required_relationships are derived here so the plan
// carries one authority and no descriptor/graph drift is possible.
function typeList(entity) {
  if (typeof entity['@type'] === 'string') return [entity['@type']];
  if (isStringArray(entity['@type']) && entity['@type'].length > 0) return entity['@type'];
  return null;
}

const idKey = (id) => id.split('#').pop();

function parseTemplate(name, value) {
  const field = 'templates.' + name;
  if (!isRecord(value)) {
    return fail('SCHEMA_PLAN_INVALID:' + field, field + ' must be an object');
  }
  for (const key of Object.keys(value)) {
    if (key !== 'graph') {
      return fail(
        'SCHEMA_PLAN_INVALID:' + field,
        field + ' carries only the graph key; ' + JSON.stringify(key) + ' is unknown (templates.<name> = { "graph": [<entity objects>] })'
      );
    }
  }
  if (!Array.isArray(value.graph)) {
    return fail('SCHEMA_PLAN_INVALID:' + field + '.graph', field + '.graph must be an array of entity objects');
  }
  const graph = value.graph.map((entity) => {
    if (!isRecord(entity)) {
      return { error: field + '.graph entries must be objects carrying @type and @id' };
    }
    if (typeList(entity) === null) {
      return { error: field + '.graph entries must carry @type as a string or array of schema.org type names' };
    }
    if (typeof entity['@id'] !== 'string') {
      return { error: field + '.graph entries must carry @id as a string pattern' };
    }
    return { value: entity };
  });
  for (const entry of graph) {
    if (entry.error) return fail('SCHEMA_PLAN_INVALID:' + field + '.graph', entry.error);
  }
  const entities = graph.map((entry) => entry.value);

  const ids = {};
  for (const entity of entities) {
    const key = idKey(entity['@id']);
    if (key in ids && ids[key] !== entity['@id']) {
      return fail(
        'SCHEMA_PLAN_INVALID:' + field,
        field + ' ids collide: ' + JSON.stringify(ids[key]) + ' and ' + JSON.stringify(entity['@id']) + ' share fragment ' + JSON.stringify(key)
      );
    }
    ids[key] = entity['@id'];
  }

  const idPatterns = new Set(entities.map((entity) => entity['@id']));
  const idLinks = (propValue, collect) => {
    if (isRecord(propValue) && idPatterns.has(propValue['@id'])) collect(propValue['@id']);
    if (Array.isArray(propValue)) {
      for (const entry of propValue) {
        if (isRecord(entry) && idPatterns.has(entry['@id'])) collect(entry['@id']);
      }
    }
  };

  const requiredEntities = [];
  const requiredProperties = {};
  const requiredRelationships = [];
  for (const entity of entities) {
    for (const type of typeList(entity)) {
      if (!requiredEntities.includes(type)) requiredEntities.push(type);
    }
    for (const key of Object.keys(entity)) {
      if (key === '@type' || key === '@id') continue;
      for (const type of typeList(entity)) {
        const props = requiredProperties[type] || (requiredProperties[type] = []);
        if (!props.includes(key)) props.push(key);
      }
      const targets = [];
      idLinks(entity[key], (to) => {
        if (!targets.includes(to)) targets.push(to);
      });
      for (const to of targets) {
        requiredRelationships.push({ from: entity['@id'], via: key, to });
      }
    }
  }

  return {
    value: {
      ids,
      required_entities: requiredEntities,
      required_properties: requiredProperties,
      required_relationships: requiredRelationships,
      graph: JSON.parse(JSON.stringify(entities)),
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

module.exports = { parseSchemaPlan, PLAN_FORMAT, PLAN_SCOPES, TOKEN_PATTERN, canonicalToken };
