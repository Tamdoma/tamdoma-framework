import { readFile } from "node:fs/promises";
import path from "node:path";
import { halt } from "./errors.mjs";

/**
 * @param {string} repoRoot
 * @param {string} name
 * @returns {Promise<Record<string, unknown>>}
 */
export async function loadSkillSchema(repoRoot, name) {
  const schemaPath = path.join(repoRoot, ".claude", "skills", "design-pick-from-pool", "schemas", name);
  return JSON.parse(await readFile(schemaPath, "utf8"));
}

/**
 * @param {unknown} value
 * @param {Record<string, unknown>} schema
 * @param {string} code
 * @param {Record<string, unknown>} details
 * @returns {void}
 */
export function assertSchema(value, schema, code, details = {}) {
  const error = validateSchemaValue(value, schema, schema, "$");
  if (error) {
    halt(code, { ...details, validation_error: error });
  }
}

/**
 * @param {unknown} value
 * @param {Record<string, unknown>} schema
 * @param {Record<string, unknown>} root
 * @param {string} valuePath
 * @returns {string | null}
 */
function validateSchemaValue(value, schema, root, valuePath) {
  const resolvedSchema = resolveRef(schema, root);
  const enumValues = /** @type {unknown[] | undefined} */ (resolvedSchema.enum);
  if (enumValues && !enumValues.some((entry) => JSON.stringify(entry) === JSON.stringify(value))) {
    return `${valuePath} must be one of ${enumValues.map((entry) => JSON.stringify(entry)).join(", ")}`;
  }
  if (Object.hasOwn(resolvedSchema, "const") && JSON.stringify(value) !== JSON.stringify(resolvedSchema.const)) {
    return `${valuePath} must equal ${JSON.stringify(resolvedSchema.const)}`;
  }
  if (resolvedSchema.type && !matchesType(value, resolvedSchema.type)) {
    return `${valuePath} must be ${Array.isArray(resolvedSchema.type) ? resolvedSchema.type.join(" or ") : resolvedSchema.type}`;
  }

  if (typeof value === "string") {
    const error = validateString(value, resolvedSchema, valuePath);
    if (error) {
      return error;
    }
  }
  if (typeof value === "number") {
    const error = validateNumber(value, resolvedSchema, valuePath);
    if (error) {
      return error;
    }
  }
  if (Array.isArray(value)) {
    const error = validateArray(value, resolvedSchema, root, valuePath);
    if (error) {
      return error;
    }
  }
  if (isPlainObject(value)) {
    const error = validateObject(value, resolvedSchema, root, valuePath);
    if (error) {
      return error;
    }
  }

  return null;
}

/**
 * @param {Record<string, unknown>} schema
 * @param {Record<string, unknown>} root
 * @returns {Record<string, unknown>}
 */
function resolveRef(schema, root) {
  if (typeof schema.$ref !== "string") {
    return schema;
  }
  return schema.$ref.split("/").slice(1).reduce((current, segment) => {
    return /** @type {Record<string, unknown>} */ (current[segment]);
  }, root);
}

/**
 * @param {unknown} value
 * @param {unknown} type
 * @returns {boolean}
 */
function matchesType(value, type) {
  const types = Array.isArray(type) ? type : [type];
  return types.some((entry) => {
    if (entry === "array") {
      return Array.isArray(value);
    }
    if (entry === "integer") {
      return Number.isInteger(value);
    }
    if (entry === "number") {
      return typeof value === "number" && Number.isFinite(value);
    }
    if (entry === "object") {
      return isPlainObject(value);
    }
    if (entry === "null") {
      return value === null;
    }
    return typeof value === entry;
  });
}

/**
 * @param {string} value
 * @param {Record<string, unknown>} schema
 * @param {string} valuePath
 * @returns {string | null}
 */
function validateString(value, schema, valuePath) {
  if (typeof schema.minLength === "number" && value.length < schema.minLength) {
    return `${valuePath} length must be at least ${schema.minLength}`;
  }
  if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
    return `${valuePath} length must be at most ${schema.maxLength}`;
  }
  if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) {
    return `${valuePath} must match ${schema.pattern}`;
  }
  if (schema.format === "date-time" && Number.isNaN(Date.parse(value))) {
    return `${valuePath} must be date-time`;
  }
  return null;
}

/**
 * @param {number} value
 * @param {Record<string, unknown>} schema
 * @param {string} valuePath
 * @returns {string | null}
 */
function validateNumber(value, schema, valuePath) {
  if (typeof schema.minimum === "number" && value < schema.minimum) {
    return `${valuePath} must be at least ${schema.minimum}`;
  }
  if (typeof schema.maximum === "number" && value > schema.maximum) {
    return `${valuePath} must be at most ${schema.maximum}`;
  }
  return null;
}

/**
 * @param {unknown[]} value
 * @param {Record<string, unknown>} schema
 * @param {Record<string, unknown>} root
 * @param {string} valuePath
 * @returns {string | null}
 */
function validateArray(value, schema, root, valuePath) {
  if (typeof schema.minItems === "number" && value.length < schema.minItems) {
    return `${valuePath} must contain at least ${schema.minItems} items`;
  }
  if (!isPlainObject(schema.items)) {
    return null;
  }
  for (const [index, item] of value.entries()) {
    const error = validateSchemaValue(item, schema.items, root, `${valuePath}[${index}]`);
    if (error) {
      return error;
    }
  }
  return null;
}

/**
 * @param {Record<string, unknown>} value
 * @param {Record<string, unknown>} schema
 * @param {Record<string, unknown>} root
 * @param {string} valuePath
 * @returns {string | null}
 */
function validateObject(value, schema, root, valuePath) {
  const required = Array.isArray(schema.required) ? schema.required : [];
  for (const key of required) {
    if (!Object.hasOwn(value, String(key))) {
      return `${valuePath}.${String(key)} is required`;
    }
  }

  const properties = isPlainObject(schema.properties) ? schema.properties : {};
  for (const [key, propertySchema] of Object.entries(properties)) {
    if (Object.hasOwn(value, key) && isPlainObject(propertySchema)) {
      const error = validateSchemaValue(value[key], propertySchema, root, `${valuePath}.${key}`);
      if (error) {
        return error;
      }
    }
  }

  const additionalProperties = schema.additionalProperties;
  const extraKeys = Object.keys(value).filter((key) => !Object.hasOwn(properties, key));
  if (additionalProperties === false && extraKeys.length > 0) {
    return `${valuePath}.${extraKeys[0]} is not allowed`;
  }
  if (isPlainObject(additionalProperties)) {
    for (const key of extraKeys) {
      const error = validateSchemaValue(value[key], additionalProperties, root, `${valuePath}.${key}`);
      if (error) {
        return error;
      }
    }
  }
  return null;
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
