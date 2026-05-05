function missingRequiredFields(schema, value, path) {
  return schema.required
    .filter((field) => !(field in value))
    .map((field) => `SCHEMA_REQUIRED:${path}.${field}`);
}

function extraFields(schema, value, path) {
  return schema.additionalProperties === false
    ? Object.keys(value)
      .filter((field) => !(field in schema.properties))
      .map((field) => `SCHEMA_ADDITIONAL:${path}.${field}`)
    : [];
}

function constErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([, propertySchema]) => Object.hasOwn(propertySchema, 'const'))
    .filter(([field, propertySchema]) => value[field] !== propertySchema.const)
    .map(([field]) => `SCHEMA_CONST:${path}.${field}`);
}

function enumErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([, propertySchema]) => Array.isArray(propertySchema.enum))
    .filter(([field, propertySchema]) => !propertySchema.enum.includes(value[field]))
    .map(([field]) => `SCHEMA_ENUM:${path}.${field}`);
}

function typeErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([field]) => Object.hasOwn(value, field))
    .filter(([field, propertySchema]) => !matchesType(propertySchema.type, value[field]))
    .map(([field]) => `SCHEMA_TYPE:${path}.${field}`);
}

function stringConstraintErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([field, propertySchema]) => Object.hasOwn(value, field) && typeof value[field] === 'string' && propertySchema.type === 'string')
    .flatMap(([field, propertySchema]) => {
      const fieldPath = `${path}.${field}`;
      const minLengthErrors = typeof propertySchema.minLength === 'number' && value[field].length < propertySchema.minLength
        ? [`SCHEMA_MIN_LENGTH:${fieldPath}`]
        : [];
      const patternErrors = typeof propertySchema.pattern === 'string' && !new RegExp(propertySchema.pattern).test(value[field])
        ? [`SCHEMA_PATTERN:${fieldPath}`]
        : [];
      return [...minLengthErrors, ...patternErrors];
    });
}

function numberConstraintErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([field, propertySchema]) => Object.hasOwn(value, field) && typeof value[field] === 'number' && typeof propertySchema.minimum === 'number')
    .filter(([field, propertySchema]) => value[field] < propertySchema.minimum)
    .map(([field]) => `SCHEMA_MINIMUM:${path}.${field}`);
}

function arrayConstraintErrors(schema, value, path) {
  return Object.entries(schema.properties)
    .filter(([field, propertySchema]) => Object.hasOwn(value, field) && Array.isArray(value[field]) && typeof propertySchema.minItems === 'number')
    .filter(([field, propertySchema]) => value[field].length < propertySchema.minItems)
    .map(([field]) => `SCHEMA_MIN_ITEMS:${path}.${field}`);
}

export function validateImageManifestAgainstSchema(schema, manifest) {
  return [
    ...validateObject(schema, manifest, 'manifest'),
    ...validateObject(schema.properties._library_version, manifest._library_version, 'manifest._library_version'),
    ...manifest.pages.flatMap((page, pageIndex) => [
      ...validateObject(schema.$defs.page, page, `manifest.pages.${pageIndex}`),
      ...page.slots.flatMap((slot, slotIndex) => validateSlot(schema, slot, `manifest.pages.${pageIndex}.slots.${slotIndex}`))
    ])
  ];
}

function validateObject(schema, value, path) {
  return [
    ...missingRequiredFields(schema, value, path),
    ...extraFields(schema, value, path),
    ...constErrors(schema, value, path),
    ...enumErrors(schema, value, path),
    ...typeErrors(schema, value, path),
    ...stringConstraintErrors(schema, value, path),
    ...numberConstraintErrors(schema, value, path),
    ...arrayConstraintErrors(schema, value, path)
  ];
}

function validateSlot(schema, slot, path) {
  const ogCardErrors = slot.slot_id === 'og_card' && !Object.hasOwn(slot, 'text_safe_area')
    ? [`SCHEMA_REQUIRED:${path}.text_safe_area`]
    : [];
  return [
    ...validateObject(schema.$defs.slot, slot, path),
    ...validateObject(schema.$defs.dimensions, slot.dimensions_target, `${path}.dimensions_target`),
    ...validateObject(schema.$defs.dimensions, slot.dimensions_min, `${path}.dimensions_min`),
    ...(Object.hasOwn(slot, 'text_safe_area') ? validateObject(schema.$defs.safe_area, slot.text_safe_area, `${path}.text_safe_area`) : []),
    ...ogCardErrors
  ];
}

function matchesType(type, value) {
  if (typeof type !== 'string') {
    return true;
  }
  if (type === 'array') {
    return Array.isArray(value);
  }
  if (type === 'integer') {
    return Number.isInteger(value);
  }
  if (type === 'number') {
    return typeof value === 'number';
  }
  if (type === 'object') {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
  return typeof value === type;
}
