import { halt } from "./errors.mjs";
import { compareStringsByCodeUnit } from "./stable-sort.mjs";

// Leaf 9 coordination: canonical JSON is sorted object keys, original array order,
// no whitespace, and UTF-8 bytes before sha256 hashing.

/**
 * @param {unknown} value
 * @returns {string}
 */
export function canonicalJson(value) {
  return serialize(value);
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function serialize(value) {
  if (value === null) {
    return "null";
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => serialize(item)).join(",")}]`;
  }

  const valueType = typeof value;

  if (valueType === "string") {
    return JSON.stringify(value);
  }

  if (valueType === "number") {
    if (!Number.isFinite(value)) {
      halt("CANONICAL_JSON_NON_JSON_VALUE", { value_type: "number", value });
    }
    return JSON.stringify(value);
  }

  if (valueType === "boolean") {
    return value ? "true" : "false";
  }

  if (valueType === "bigint" || valueType === "symbol" || valueType === "undefined" || valueType === "function") {
    halt("CANONICAL_JSON_NON_JSON_VALUE", { value_type: valueType });
  }

  const entries = Object.entries(/** @type {Record<string, unknown>} */ (value)).sort(([left], [right]) => compareStringsByCodeUnit(left, right));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${serialize(entryValue)}`).join(",")}}`;
}
