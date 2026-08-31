// @bun
// issues/.scripts/merge-branch.ts
import * as fs13 from "fs";
import * as os2 from "os";
import * as path16 from "path";

// issues/.scripts/node_modules/js-yaml/dist/js-yaml.mjs
/*! js-yaml 5.2.2 https://github.com/nodeca/js-yaml @license MIT */
var NOT_RESOLVED = Symbol("NOT_RESOLVED");
var MERGE_KEY = Symbol("MERGE_KEY");
function defineScalarTag(tagName, options) {
  return {
    tagName,
    nodeKind: "scalar",
    implicit: options.implicit ?? false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    implicitFirstChars: options.implicitFirstChars ?? null,
    resolve: options.resolve,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => String(data)),
    representTagName: options.representTagName ?? null
  };
}
function defineSequenceTag(tagName, options) {
  const carrierIsResult = options.finalize === undefined;
  return {
    tagName,
    nodeKind: "sequence",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addItem: options.addItem,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? null
  };
}
function defineMappingTag(tagName, options) {
  const carrierIsResult = options.finalize === undefined;
  return {
    tagName,
    nodeKind: "mapping",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addPair: options.addPair,
    has: options.has,
    keys: options.keys,
    get: options.get,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? null
  };
}
var strTag = defineScalarTag("tag:yaml.org,2002:str", {
  resolve: (source) => source,
  identify: (data) => typeof data === "string"
});
var NULL_VALUES$1 = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES$1.indexOf(source) !== -1)
      return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: ["n"],
  resolve: (source, isExplicit) => {
    if (source === "null" || isExplicit && source === "")
      return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var NULL_VALUES = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES.indexOf(source) !== -1)
      return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var TRUE_VALUES$2 = [
  "true",
  "True",
  "TRUE"
];
var FALSE_VALUES$2 = [
  "false",
  "False",
  "FALSE"
];
var boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "t",
    "T",
    "f",
    "F"
  ],
  resolve: (source) => {
    if (TRUE_VALUES$2.indexOf(source) !== -1)
      return true;
    if (FALSE_VALUES$2.indexOf(source) !== -1)
      return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var TRUE_VALUES$1 = ["true"];
var FALSE_VALUES$1 = ["false"];
var boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: ["t", "f"],
  resolve: (source) => {
    if (TRUE_VALUES$1.indexOf(source) !== -1)
      return true;
    if (FALSE_VALUES$1.indexOf(source) !== -1)
      return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var TRUE_VALUES = [
  "true",
  "True",
  "TRUE",
  "y",
  "Y",
  "yes",
  "Yes",
  "YES",
  "on",
  "On",
  "ON"
];
var FALSE_VALUES = [
  "false",
  "False",
  "FALSE",
  "n",
  "N",
  "no",
  "No",
  "NO",
  "off",
  "Off",
  "OFF"
];
var boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "y",
    "Y",
    "n",
    "N",
    "t",
    "T",
    "f",
    "F",
    "o",
    "O"
  ],
  resolve: (source) => {
    if (TRUE_VALUES.indexOf(source) !== -1)
      return true;
    if (FALSE_VALUES.indexOf(source) !== -1)
      return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
var YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$2(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o"))
    return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$2(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN$1.test(source))
      return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN$1.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger$2(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger$2,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
var YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$1(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o"))
    return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN.test(source))
      return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger$1(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlInteger$1,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
function parseYamlInteger(source) {
  let value = source.replace(/_/g, "");
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  if (value.includes(":")) {
    let result = 0;
    for (const part of value.split(":"))
      result = result * 60 + Number(part);
    return sign * result;
  }
  if (value !== "0" && value[0] === "0")
    return sign * parseInt(value, 8);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger(source) {
  if (!YAML_INTEGER_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat$2(source) {
  if (!YAML_FLOAT_PATTERN$1.test(source))
    return NOT_RESOLVED;
  let value = source.toLowerCase();
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0]))
    value = value.slice(1);
  if (value === ".inf")
    return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan")
    return NaN;
  const result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN$1.test(source))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat$2(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat$2,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$2
});
var YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
var YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_FLOAT_EXPLICIT_PATTERN.test(source))
      return NOT_RESOLVED;
    let value = source.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".includes(value[0]))
      value = value.slice(1);
    if (value === ".inf")
      return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (value === ".nan")
      return NaN;
    const result2 = sign * parseFloat(value);
    return Number.isFinite(result2) ? result2 : NOT_RESOLVED;
  }
  if (!YAML_FLOAT_IMPLICIT_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = Number(source);
  if (Number.isFinite(result))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat$1(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlFloat$1,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$1
});
var YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat(source) {
  if (!YAML_FLOAT_PATTERN.test(source))
    return NOT_RESOLVED;
  let value = source.toLowerCase().replace(/_/g, "");
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0]))
    value = value.slice(1);
  if (value === ".inf")
    return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan")
    return NaN;
  let result = 0;
  if (value.includes(":")) {
    for (const part of value.split(":"))
      result = result * 60 + Number(part);
    result *= sign;
  } else
    result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN.test(source))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat
});
var mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
  implicit: true,
  implicitFirstChars: ["<"],
  resolve: (source, isExplicit) => {
    if (source === "<<" || isExplicit && source === "")
      return MERGE_KEY;
    return NOT_RESOLVED;
  }
});
var BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
function resolveYamlBinary(source) {
  const input = source.replace(/\s/g, "");
  if (input.length % 4 !== 0 || !BASE64_PATTERN.test(input))
    return NOT_RESOLVED;
  const binary = atob(input);
  const result = new Uint8Array(binary.length);
  for (let index = 0;index < binary.length; index++)
    result[index] = binary.charCodeAt(index);
  return result;
}
function representYamlBinary(object) {
  let binary = "";
  for (let index = 0;index < object.length; index++)
    binary += String.fromCharCode(object[index]);
  return btoa(binary);
}
var binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
  resolve: resolveYamlBinary,
  identify: (object) => Object.prototype.toString.call(object) === "[object Uint8Array]",
  represent: representYamlBinary
});
var YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
var YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
function resolveYamlTimestamp(source) {
  let match = YAML_DATE_REGEXP.exec(source);
  if (match === null)
    match = YAML_TIMESTAMP_REGEXP.exec(source);
  if (match === null)
    return NOT_RESOLVED;
  const year = +match[1];
  const month = +match[2] - 1;
  const day = +match[3];
  if (!match[4]) {
    const date2 = new Date(Date.UTC(year, month, day));
    if (date2.getUTCFullYear() !== year || date2.getUTCMonth() !== month || date2.getUTCDate() !== day)
      return NOT_RESOLVED;
    return date2;
  }
  const hour = +match[4];
  const minute = +match[5];
  const second = +match[6];
  let fraction = 0;
  if (hour > 23 || minute > 59 || second > 59)
    return NOT_RESOLVED;
  if (match[7]) {
    let value = match[7].slice(0, 3);
    while (value.length < 3)
      value += "0";
    fraction = +value;
  }
  const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day)
    return NOT_RESOLVED;
  if (match[9]) {
    const offsetHour = +match[10];
    const offsetMinute = +(match[11] || 0);
    if (offsetHour > 23 || offsetMinute > 59)
      return NOT_RESOLVED;
    const offset = (offsetHour * 60 + offsetMinute) * 60000;
    date.setTime(date.getTime() - (match[9] === "-" ? -offset : offset));
  }
  return date;
}
var timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
  implicit: true,
  implicitFirstChars: [..."0123456789"],
  resolve: resolveYamlTimestamp,
  identify: (object) => object instanceof Date,
  represent: (object) => object.toISOString()
});
var seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
  create: () => [],
  addItem: (container, item) => {
    container.push(item);
  },
  identify: Array.isArray
});
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data))
    return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
function pick(object, keys) {
  const result = {};
  for (const key of keys)
    if (object[key] !== undefined)
      result[key] = object[key];
  return result;
}
var omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
  create: () => ({
    list: [],
    seen: /* @__PURE__ */ new Set
  }),
  addItem: (carrier, item) => {
    let key;
    if (item instanceof Map) {
      if (item.size !== 1)
        return "cannot resolve an ordered map item";
      key = item.keys().next().value;
    } else if (isPlainObject(item)) {
      const itemKeys = Object.keys(item);
      if (itemKeys.length !== 1)
        return "cannot resolve an ordered map item";
      key = itemKeys[0];
    } else
      return "cannot resolve an ordered map item";
    if (carrier.seen.has(key))
      return "duplicate key in ordered map";
    carrier.seen.add(key);
    carrier.list.push(item);
    return "";
  },
  finalize: (carrier) => carrier.list
});
var pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
  create: () => [],
  addItem: (container, item) => {
    if (item instanceof Map) {
      if (item.size !== 1)
        return "cannot resolve a pairs item";
      container.push(item.entries().next().value);
      return "";
    }
    if (Object.prototype.toString.call(item) !== "[object Object]")
      return "cannot resolve a pairs item";
    const object = item;
    const keys = Object.keys(object);
    if (keys.length !== 1)
      return "cannot resolve a pairs item";
    container.push([keys[0], object[keys[0]]]);
    return "";
  }
});
var mapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map;
    for (const key of Object.keys(o))
      map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    if (key !== null && typeof key === "object")
      return "object-based map does not support complex keys";
    const normalizedKey = String(key);
    if (normalizedKey === "__proto__")
      Object.defineProperty(container, normalizedKey, {
        value,
        enumerable: true,
        configurable: true,
        writable: true
      });
    else
      container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    if (key !== null && typeof key === "object")
      return false;
    return Object.prototype.hasOwnProperty.call(container, String(key));
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => container[String(key)]
});
var setTag = defineMappingTag("tag:yaml.org,2002:set", {
  create: () => /* @__PURE__ */ new Set,
  identify: (data) => data instanceof Set,
  represent: (data) => {
    const map = /* @__PURE__ */ new Map;
    for (const key of data)
      map.set(key, null);
    return map;
  },
  addPair: (container, key, value) => {
    if (value !== null)
      return "cannot resolve a set item";
    container.add(key);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: () => null
});
function createTagDefinitionMap() {
  return {
    scalar: {},
    sequence: {},
    mapping: {}
  };
}
function createTagDefinitionListMap() {
  return {
    scalar: [],
    sequence: [],
    mapping: []
  };
}
function compileTags(tags) {
  const result = [];
  for (const tag of tags) {
    let index = result.length;
    for (let previousIndex = 0;previousIndex < result.length; previousIndex++) {
      const previous = result[previousIndex];
      if (previous.nodeKind === tag.nodeKind && previous.tagName === tag.tagName && previous.matchByTagPrefix === tag.matchByTagPrefix) {
        index = previousIndex;
        break;
      }
    }
    result[index] = tag;
  }
  return result;
}
var Schema = class Schema2 {
  tags;
  implicitScalarTags;
  implicitScalarByFirstChar;
  implicitScalarAnyFirstChar;
  defaultScalarTag;
  defaultSequenceTag;
  defaultMappingTag;
  exact;
  prefix;
  constructor(tags) {
    const compiledTags = compileTags(tags);
    const implicitScalarTags = [];
    const exact = createTagDefinitionMap();
    const prefix = createTagDefinitionListMap();
    for (const tag of compiledTags) {
      if (tag.nodeKind === "scalar" && tag.implicit) {
        if (tag.matchByTagPrefix)
          throw new Error("Implicit scalar tags cannot match by tag prefix");
        implicitScalarTags.push(tag);
      }
      switch (tag.nodeKind) {
        case "scalar":
          if (tag.matchByTagPrefix)
            prefix.scalar.push(tag);
          else
            exact.scalar[tag.tagName] = tag;
          break;
        case "sequence":
          if (tag.matchByTagPrefix)
            prefix.sequence.push(tag);
          else
            exact.sequence[tag.tagName] = tag;
          break;
        case "mapping":
          if (tag.matchByTagPrefix)
            prefix.mapping.push(tag);
          else
            exact.mapping[tag.tagName] = tag;
          break;
      }
    }
    const implicitScalarAnyFirstChar = implicitScalarTags.filter((tag) => tag.implicitFirstChars === null);
    const keys = /* @__PURE__ */ new Set;
    for (const tag of implicitScalarTags)
      if (tag.implicitFirstChars !== null)
        for (const key of tag.implicitFirstChars)
          keys.add(key);
    const implicitScalarByFirstChar = /* @__PURE__ */ new Map;
    for (const key of keys)
      implicitScalarByFirstChar.set(key, implicitScalarTags.filter((tag) => tag.implicitFirstChars === null || tag.implicitFirstChars.indexOf(key) !== -1));
    const defaultScalarTag = exact.scalar["tag:yaml.org,2002:str"];
    if (!defaultScalarTag)
      throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");
    this.tags = compiledTags;
    this.implicitScalarTags = implicitScalarTags;
    this.implicitScalarByFirstChar = implicitScalarByFirstChar;
    this.implicitScalarAnyFirstChar = implicitScalarAnyFirstChar;
    this.defaultScalarTag = defaultScalarTag;
    this.defaultSequenceTag = exact.sequence["tag:yaml.org,2002:seq"];
    this.defaultMappingTag = exact.mapping["tag:yaml.org,2002:map"];
    this.exact = exact;
    this.prefix = prefix;
  }
  withTags(...tags) {
    let flatTags = [];
    for (const tag of tags)
      flatTags = flatTags.concat(tag);
    return new Schema2([...this.tags, ...flatTags]);
  }
};
var FAILSAFE_SCHEMA = new Schema([
  strTag,
  seqTag,
  mapTag
]);
var JSON_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullJsonTag,
  boolJsonTag,
  intJsonTag,
  floatJsonTag
]);
var CORE_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullCoreTag,
  boolCoreTag,
  intCoreTag,
  floatCoreTag
]);
var YAML11_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullYaml11Tag,
  boolYaml11Tag,
  intYaml11Tag,
  floatYaml11Tag,
  timestampTag,
  mergeTag,
  binaryTag,
  omapTag,
  pairsTag,
  setTag
]);
var realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => /* @__PURE__ */ new Map,
  addPair: (container, key, value) => {
    container.set(key, value);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: (container, key) => container.get(key),
  identify: (data) => data instanceof Map || isPlainObject(data),
  represent: (data) => {
    if (data instanceof Map)
      return data;
    const map = /* @__PURE__ */ new Map;
    const obj = data;
    for (const key of Object.keys(obj))
      map.set(key, obj[key]);
    return map;
  }
});
function normalizeKey(key) {
  if (Array.isArray(key)) {
    const array = Array.prototype.slice.call(key);
    for (let index = 0;index < array.length; index++) {
      if (Array.isArray(array[index]))
        return null;
      if (typeof array[index] === "object" && Object.prototype.toString.call(array[index]) === "[object Object]")
        array[index] = "[object Object]";
    }
    return String(array);
  }
  if (typeof key === "object" && Object.prototype.toString.call(key) === "[object Object]")
    return "[object Object]";
  return String(key);
}
var legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map;
    for (const key of Object.keys(o))
      map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    const normalizedKey = normalizeKey(key);
    if (normalizedKey === null)
      return "nested arrays are not supported inside keys";
    if (normalizedKey === "__proto__")
      Object.defineProperty(container, normalizedKey, {
        value,
        enumerable: true,
        configurable: true,
        writable: true
      });
    else
      container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    const normalizedKey = normalizeKey(key);
    return normalizedKey !== null && Object.prototype.hasOwnProperty.call(container, normalizedKey);
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => container[String(key)]
});
var DEFAULT_SNIPPET_OPTIONS = {
  maxLength: 79,
  indent: 1,
  linesBefore: 3,
  linesAfter: 2
};
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  let head = "";
  let tail = "";
  const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return " ".repeat(Math.max(max - string.length, 0)) + string;
}
function makeSnippet(mark, options) {
  if (!mark.buffer)
    return null;
  const opts = {
    ...DEFAULT_SNIPPET_OPTIONS,
    ...options
  };
  const re = /\r?\n|\r|\0/g;
  const lineStarts = [0];
  const lineEnds = [];
  let match;
  let foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0)
      foundLineNo = lineStarts.length - 2;
  }
  if (foundLineNo < 0)
    foundLineNo = lineStarts.length - 1;
  let result = "";
  const lineNoLength = Math.min(mark.line + opts.linesAfter, lineEnds.length).toString().length;
  const maxLineLength = opts.maxLength - (opts.indent + lineNoLength + 3);
  for (let i = 1;i <= opts.linesBefore; i++) {
    if (foundLineNo - i < 0)
      break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo - i], lineEnds[foundLineNo - i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]), maxLineLength);
    result = `${" ".repeat(opts.indent)}${padStart((mark.line - i + 1).toString(), lineNoLength)} | ${line2.str}
${result}`;
  }
  const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += `${" ".repeat(opts.indent)}${padStart((mark.line + 1).toString(), lineNoLength)} | ${line.str}
`;
  result += `${"-".repeat(opts.indent + lineNoLength + 3 + line.pos)}^
`;
  for (let i = 1;i <= opts.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length)
      break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo + i], lineEnds[foundLineNo + i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]), maxLineLength);
    result += `${" ".repeat(opts.indent)}${padStart((mark.line + i + 1).toString(), lineNoLength)} | ${line2.str}
`;
  }
  return result.replace(/\n$/, "");
}
function formatError(exception, compact) {
  let where = "";
  if (!exception.mark)
    return exception.reason;
  if (exception.mark.name)
    where += `in "${exception.mark.name}" `;
  where += `(${exception.mark.line + 1}:${exception.mark.column + 1})`;
  if (!compact && exception.mark.snippet)
    where += `

${exception.mark.snippet}`;
  return `${exception.reason} ${where}`;
}
var YAMLException = class extends Error {
  reason;
  mark;
  constructor(reason, mark) {
    super();
    this.name = "YAMLException";
    this.reason = reason;
    this.mark = mark;
    this.message = formatError(this, false);
    if (Error.captureStackTrace)
      Error.captureStackTrace(this, this.constructor);
  }
  toString(compact) {
    return `${this.name}: ${formatError(this, compact)}`;
  }
};
function throwErrorAt(source, position, message, filename = "") {
  let line = 0;
  let lineStart = 0;
  for (let index = 0;index < position; index++) {
    const ch = source.charCodeAt(index);
    if (ch === 10) {
      line++;
      lineStart = index + 1;
    } else if (ch === 13) {
      line++;
      if (source.charCodeAt(index + 1) === 10)
        index++;
      lineStart = index + 1;
    }
  }
  const mark = {
    name: filename,
    buffer: source,
    position,
    line,
    column: position - lineStart
  };
  mark.snippet = makeSnippet(mark);
  throw new YAMLException(message, mark);
}
var NO_RANGE$3 = -1;
function simpleEscapeSequence(c) {
  switch (c) {
    case 48:
      return "\x00";
    case 97:
      return "\x07";
    case 98:
      return "\b";
    case 116:
      return "\t";
    case 9:
      return "\t";
    case 110:
      return `
`;
    case 118:
      return "\v";
    case 102:
      return "\f";
    case 114:
      return "\r";
    case 101:
      return "\x1B";
    case 32:
      return " ";
    case 34:
      return '"';
    case 47:
      return "/";
    case 92:
      return "\\";
    case 78:
      return "\x85";
    case 95:
      return "\xA0";
    case 76:
      return "\u2028";
    case 80:
      return "\u2029";
    default:
      return "";
  }
}
var simpleEscapeCheck = new Array(256);
var simpleEscapeMap = new Array(256);
for (let i = 0;i < 256; i++) {
  simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
  simpleEscapeMap[i] = simpleEscapeSequence(i);
}
function charFromCodepoint(c) {
  if (c <= 65535)
    return String.fromCharCode(c);
  return String.fromCharCode((c - 65536 >> 10) + 55296, (c - 65536 & 1023) + 56320);
}
function fromHexCode$1(c) {
  if (c >= 48 && c <= 57)
    return c - 48;
  return (c | 32) - 97 + 10;
}
function escapedHexLen$1(c) {
  if (c === 120)
    return 2;
  if (c === 117)
    return 4;
  return 8;
}
function skipFoldedBreaks(input, position, end) {
  let breaks = 0;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10) {
      breaks++;
      position++;
    } else if (ch === 13) {
      breaks++;
      position++;
      if (input.charCodeAt(position) === 10)
        position++;
    } else if (ch === 32 || ch === 9)
      position++;
    else
      break;
  }
  return {
    position,
    breaks
  };
}
function foldedBreaks(count) {
  if (count === 1)
    return " ";
  return `
`.repeat(count - 1);
}
function getPlainValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, captureEnd);
}
function getSingleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 39) {
      result += input.slice(captureStart, position) + "'";
      position += 2;
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getDoubleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 92) {
      result += input.slice(captureStart, position);
      position++;
      const escaped = input.charCodeAt(position);
      if (escaped === 10 || escaped === 13)
        position = skipFoldedBreaks(input, position, end).position;
      else if (escaped < 256 && simpleEscapeCheck[escaped]) {
        result += simpleEscapeMap[escaped];
        position++;
      } else {
        let hexLength = escapedHexLen$1(escaped);
        let hexResult = 0;
        for (;hexLength > 0; hexLength--) {
          position++;
          const digit = fromHexCode$1(input.charCodeAt(position));
          hexResult = (hexResult << 4) + digit;
        }
        result += charFromCodepoint(hexResult);
        position++;
      }
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getBlockValue(input, start, end, indent, chomping, folded) {
  const textIndent = indent < 0 ? 0 : indent;
  const region = input.slice(start, end).replace(/\r\n?/g, `
`);
  const lines = region === "" ? [] : (region.endsWith(`
`) ? region.slice(0, -1) : region).split(`
`);
  let result = "";
  let didReadContent = false;
  let emptyLines = 0;
  let atMoreIndented = false;
  for (const line of lines) {
    let column = 0;
    while (column < textIndent && line.charCodeAt(column) === 32)
      column++;
    if (indent < 0 || column >= line.length) {
      emptyLines++;
      continue;
    }
    const content = line.slice(textIndent);
    const first = content.charCodeAt(0);
    if (folded)
      if (first === 32 || first === 9) {
        atMoreIndented = true;
        result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        result += `
`.repeat(emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent)
          result += " ";
      } else
        result += `
`.repeat(emptyLines);
    else
      result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
    result += content;
    didReadContent = true;
    emptyLines = 0;
  }
  if (chomping === 3)
    result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
  else if (chomping !== 2) {
    if (didReadContent)
      result += `
`;
  }
  return result;
}
function getScalarValue(input, scalar) {
  if (scalar.valueStart === NO_RANGE$3)
    return "";
  const { valueStart, valueEnd } = scalar;
  if (scalar.fast)
    return input.slice(valueStart, valueEnd);
  switch (scalar.style) {
    case 2:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case 3:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case 4:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, false);
    case 5:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, true);
    default:
      return getPlainValue(input, valueStart, valueEnd);
  }
}
var DEFAULT_TAG_HANDLERS = {
  "!": "!",
  "!!": "tag:yaml.org,2002:"
};
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">"))
    return decodeURIComponent(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  const prefix = tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle;
  return decodeURIComponent(prefix) + decodeURIComponent(rawTag.slice(handle.length));
}
var NO_RANGE$2 = -1;
var DEFAULT_CONSTRUCTOR_OPTIONS = {
  filename: "",
  schema: CORE_SCHEMA,
  json: false,
  maxTotalMergeKeys: 1e4,
  maxAliases: -1
};
function eventPosition$1(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE$2)
    return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE$2)
    return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE$2)
    return event.valueStart;
  if ("start" in event)
    return event.start;
  return 0;
}
function throwError$1(state, message) {
  throwErrorAt(state.source, state.position, message, state.filename);
}
function finalizeCollection(state, position, tag, carrier) {
  try {
    return tag.finalize(carrier);
  } catch (error) {
    if (error instanceof YAMLException)
      throw error;
    throwErrorAt(state.source, position, error instanceof Error ? error.message : String(error), state.filename);
  }
}
function lookupTag(exact, prefix, tagName) {
  const exactTag = exact[tagName];
  if (exactTag)
    return exactTag;
  for (const tag of prefix)
    if (tagName.startsWith(tag.tagName))
      return tag;
}
function findExplicitTag(state, exact, prefix, tagName, nodeKind) {
  const tag = lookupTag(exact, prefix, tagName);
  if (tag)
    return tag;
  throwError$1(state, `unknown ${nodeKind} tag !<${tagName}>`);
}
function constructScalar(state, event) {
  const source = getScalarValue(state.source, event);
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const strTag2 = state.schema.defaultScalarTag;
  if (rawTag !== "") {
    if (rawTag === "!")
      return {
        value: source,
        tag: strTag2
      };
    const tagName = tagNameFull(rawTag, state.tagHandlers);
    const scalarTag = lookupTag(state.schema.exact.scalar, state.schema.prefix.scalar, tagName);
    if (scalarTag) {
      const result = scalarTag.resolve(source, true, tagName);
      if (result === NOT_RESOLVED)
        throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      return {
        value: result,
        tag: scalarTag
      };
    }
    const collectionTagDef = lookupTag(state.schema.exact.mapping, state.schema.prefix.mapping, tagName) ?? lookupTag(state.schema.exact.sequence, state.schema.prefix.sequence, tagName);
    if (collectionTagDef) {
      if (source !== "")
        throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      const carrier = collectionTagDef.create(tagName);
      return {
        value: collectionTagDef.carrierIsResult ? carrier : finalizeCollection(state, state.position, collectionTagDef, carrier),
        tag: collectionTagDef
      };
    }
    throwError$1(state, `unknown scalar tag !<${tagName}>`);
  }
  if (event.style === 1) {
    const candidates = state.schema.implicitScalarByFirstChar.get(source.charAt(0)) ?? state.schema.implicitScalarAnyFirstChar;
    for (const tag of candidates) {
      const result = tag.resolve(source, false, tag.tagName);
      if (result !== NOT_RESOLVED)
        return {
          value: result,
          tag
        };
    }
  }
  return {
    value: strTag2.resolve(source, false, strTag2.tagName),
    tag: strTag2
  };
}
function collectionTag(state, event, exact, prefix, defaultTagName, nodeKind) {
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const tagName = rawTag === "" || rawTag === "!" ? defaultTagName : tagNameFull(rawTag, state.tagHandlers);
  return {
    tagName,
    tag: findExplicitTag(state, exact, prefix, tagName, nodeKind)
  };
}
function isMappingTag(tag) {
  return tag.nodeKind === "mapping";
}
function mergeKeys(state, frame, source, sourceTag) {
  for (const sourceKey of sourceTag.keys(source)) {
    if (state.maxTotalMergeKeys !== -1 && ++state.totalMergeKeys > state.maxTotalMergeKeys)
      throwError$1(state, `merge keys exceeded maxTotalMergeKeys (${state.maxTotalMergeKeys})`);
    if (frame.tag.has(frame.value, sourceKey))
      continue;
    const err = frame.tag.addPair(frame.value, sourceKey, sourceTag.get(source, sourceKey));
    if (err)
      throwError$1(state, err);
    (frame.overridable ??= /* @__PURE__ */ new Set).add(sourceKey);
  }
}
function mergeSource(state, frame, source, sourceTag) {
  state.position = frame.keyPosition;
  if (isMappingTag(sourceTag))
    mergeKeys(state, frame, source, sourceTag);
  else if (sourceTag.nodeKind === "sequence" && Array.isArray(source))
    for (const element of source)
      mergeKeys(state, frame, element, frame.tag);
  else
    throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
}
function addMappingValue(state, frame, key, value, tag) {
  state.position = frame.keyPosition;
  if (key === MERGE_KEY) {
    mergeSource(state, frame, value, tag);
    return;
  }
  if (!state.json && frame.tag.has(frame.value, key) && !frame.overridable?.has(key))
    throwError$1(state, "duplicated mapping key");
  const err = frame.tag.addPair(frame.value, key, value);
  if (err)
    throwError$1(state, err);
  frame.overridable?.delete(key);
}
function addValue(state, value, tag) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") {
    frame.value = value;
    frame.hasValue = true;
  } else if (frame.kind === "sequence") {
    if (frame.merge) {
      if (!isMappingTag(tag))
        throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
    }
    const err = frame.tag.addItem(frame.value, value, frame.index++);
    if (err)
      throwError$1(state, err);
  } else if (frame.hasKey) {
    const key = frame.key;
    frame.key = undefined;
    frame.hasKey = false;
    addMappingValue(state, frame, key, value, tag);
  } else {
    frame.key = value;
    frame.keyPosition = state.position;
    frame.hasKey = true;
  }
}
function storeAnchor(state, event, value, tag, isValueFinal) {
  if (event.anchorStart !== NO_RANGE$2) {
    const anchor = {
      value,
      tag,
      isValueFinal
    };
    state.anchors.set(state.source.slice(event.anchorStart, event.anchorEnd), anchor);
    return anchor;
  }
  return null;
}
function constructFromEvents(events, options) {
  const state = {
    ...DEFAULT_CONSTRUCTOR_OPTIONS,
    ...options,
    events,
    documents: [],
    eventIndex: 0,
    position: 0,
    frames: [],
    anchors: /* @__PURE__ */ new Map,
    tagHandlers: Object.create(null),
    totalMergeKeys: 0,
    aliasCount: 0
  };
  while (state.eventIndex < state.events.length) {
    const event = state.events[state.eventIndex++];
    state.position = eventPosition$1(event);
    switch (event.type) {
      case 1:
        state.anchors = /* @__PURE__ */ new Map;
        state.aliasCount = 0;
        state.tagHandlers = Object.create(null);
        for (const directive of event.directives)
          if (directive.kind === "tag")
            state.tagHandlers[directive.handle] = directive.prefix;
        state.frames.push({
          kind: "document",
          position: state.position,
          value: undefined,
          hasValue: false
        });
        break;
      case 4: {
        const { value, tag } = constructScalar(state, event);
        storeAnchor(state, event, value, tag, true);
        addValue(state, value, tag);
        break;
      }
      case 2: {
        const definition = collectionTag(state, event, state.schema.exact.sequence, state.schema.prefix.sequence, "tag:yaml.org,2002:seq", "sequence");
        const value = definition.tag.create(definition.tagName);
        const anchor = storeAnchor(state, event, value, definition.tag, definition.tag.carrierIsResult);
        const parent = state.frames[state.frames.length - 1];
        const merge = parent !== undefined && parent.kind === "mapping" && parent.hasKey && parent.key === MERGE_KEY;
        state.frames.push({
          kind: "sequence",
          position: state.position,
          value,
          tag: definition.tag,
          anchor,
          index: 0,
          merge
        });
        break;
      }
      case 3: {
        const definition = collectionTag(state, event, state.schema.exact.mapping, state.schema.prefix.mapping, "tag:yaml.org,2002:map", "mapping");
        const value = definition.tag.create(definition.tagName);
        const anchor = storeAnchor(state, event, value, definition.tag, definition.tag.carrierIsResult);
        state.frames.push({
          kind: "mapping",
          position: state.position,
          value,
          tag: definition.tag,
          anchor,
          key: undefined,
          keyPosition: state.position,
          hasKey: false,
          overridable: null
        });
        break;
      }
      case 5: {
        if (state.maxAliases !== -1 && ++state.aliasCount > state.maxAliases)
          throwError$1(state, `aliases exceeded maxAliases (${state.maxAliases})`);
        const name = state.source.slice(event.anchorStart, event.anchorEnd);
        const anchor = state.anchors.get(name);
        if (!anchor)
          throwError$1(state, `unidentified alias "${name}"`);
        if (!anchor.isValueFinal)
          throwError$1(state, `recursive alias "${name}" is not supported for tag ${anchor.tag.tagName} because it uses finalize()`);
        addValue(state, anchor.value, anchor.tag);
        break;
      }
      case 6: {
        const frame = state.frames.pop();
        if (frame.kind === "document")
          state.documents.push(frame.value);
        else {
          const value = frame.tag.carrierIsResult ? frame.value : finalizeCollection(state, frame.position, frame.tag, frame.value);
          if (frame.anchor) {
            frame.anchor.value = value;
            frame.anchor.isValueFinal = true;
          }
          addValue(state, value, frame.tag);
        }
        break;
      }
    }
  }
  return state.documents;
}
var NO_RANGE$1 = -1;
var HAS_OWN = Object.prototype.hasOwnProperty;
var CONTEXT_FLOW_IN = 1;
var CONTEXT_FLOW_OUT = 2;
var CONTEXT_BLOCK_IN = 3;
var CONTEXT_BLOCK_OUT = 4;
var PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
var PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
var PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
var NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
var NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
var PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
var PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
var PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
var DEFAULT_PARSER_OPTIONS = {
  filename: "",
  maxDepth: 100
};
function addDocumentEvent(state, explicitStart, explicitEnd) {
  state.events.push({
    type: 1,
    explicitStart,
    explicitEnd,
    directives: state.directives
  });
}
function addSequenceEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: 2,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function addMappingEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: 3,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function insertFlowPairMappingEvent(state, snapshot) {
  state.events.splice(snapshot.eventsLength, 0, {
    type: 3,
    start: snapshot.position,
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1,
    style: 2
  });
}
function addScalarEvent(state, valueStart, valueEnd, anchorStart, anchorEnd, tagStart, tagEnd, style, chomping = 1, indent = -1, fast = false) {
  state.events.push({
    type: 4,
    valueStart,
    valueEnd,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style,
    chomping,
    indent,
    fast
  });
}
function addAliasEvent(state, anchorStart, anchorEnd) {
  state.events.push({
    type: 5,
    anchorStart,
    anchorEnd
  });
}
function addPopEvent(state) {
  state.events.push({ type: 6 });
}
function addEmptyScalarEvent(state) {
  addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, 1);
}
function emptyProperties() {
  return {
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1
  };
}
function snapshotState(state) {
  return {
    position: state.position,
    line: state.line,
    lineStart: state.lineStart,
    lineIndent: state.lineIndent,
    firstTabInLine: state.firstTabInLine,
    eventsLength: state.events.length
  };
}
function restoreState(state, snapshot) {
  state.position = snapshot.position;
  state.line = snapshot.line;
  state.lineStart = snapshot.lineStart;
  state.lineIndent = snapshot.lineIndent;
  state.firstTabInLine = snapshot.firstTabInLine;
  state.events.length = snapshot.eventsLength;
}
function throwError(state, message) {
  throwErrorAt(state.input.slice(0, state.length), state.position, message, state.filename);
}
function isEol(c) {
  return c === 10 || c === 13;
}
function isWhiteSpace(c) {
  return c === 9 || c === 32;
}
function isWsOrEol(c) {
  return isWhiteSpace(c) || isEol(c);
}
function isWsOrEolOrEnd(c) {
  return c === 0 || isWsOrEol(c);
}
function isFlowIndicator(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromDecimalCode(c) {
  return c >= 48 && c <= 57 ? c - 48 : -1;
}
function fromHexCode(c) {
  if (c >= 48 && c <= 57)
    return c - 48;
  const lc = c | 32;
  if (lc >= 97 && lc <= 102)
    return lc - 97 + 10;
  return -1;
}
function escapedHexLen(c) {
  if (c === 120)
    return 2;
  if (c === 117)
    return 4;
  if (c === 85)
    return 8;
  return 0;
}
function isSimpleEscape(c) {
  return c === 48 || c === 97 || c === 98 || c === 116 || c === 9 || c === 110 || c === 118 || c === 102 || c === 114 || c === 101 || c === 32 || c === 34 || c === 47 || c === 92 || c === 78 || c === 95 || c === 76 || c === 80;
}
function consumeLineBreak(state) {
  if (state.input.charCodeAt(state.position) === 10)
    state.position++;
  else {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10)
      state.position++;
  }
  state.line++;
  state.lineStart = state.position;
  state.lineIndent = 0;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments) {
  let lineBreaks = 0;
  let ch = state.input.charCodeAt(state.position);
  let hasSeparation = state.position === state.lineStart || isWsOrEol(state.input.charCodeAt(state.position - 1));
  while (ch !== 0) {
    while (isWhiteSpace(ch)) {
      hasSeparation = true;
      if (ch === 9 && state.firstTabInLine === -1)
        state.firstTabInLine = state.position;
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && hasSeparation && ch === 35)
      do
        ch = state.input.charCodeAt(++state.position);
      while (!isEol(ch) && ch !== 0);
    if (!isEol(ch))
      break;
    consumeLineBreak(state);
    lineBreaks++;
    hasSeparation = true;
    ch = state.input.charCodeAt(state.position);
    while (ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
  }
  return lineBreaks;
}
function testDocumentSeparator(state, position = state.position) {
  const ch = state.input.charCodeAt(position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(position + 1) && ch === state.input.charCodeAt(position + 2)) {
    const following = state.input.charCodeAt(position + 3);
    return following === 0 || isWsOrEol(following);
  }
  return false;
}
function skipUntilLineEnd(state) {
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0 && !isEol(ch))
    ch = state.input.charCodeAt(++state.position);
}
function checkPrintable(state, start, end) {
  if (PATTERN_NON_PRINTABLE.test(state.input.slice(start, end)))
    throwError(state, "the stream contains non-printable characters");
}
function readTagProperty(state, props, inFlow) {
  if (state.input.charCodeAt(state.position) !== 33)
    return false;
  if (props.tagStart !== NO_RANGE$1)
    throwError(state, "duplication of a tag property");
  const start = state.position;
  let isVerbatim = false;
  let isNamed = false;
  let tagHandle = "!";
  let ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  }
  let suffixStart = state.position;
  let tagName;
  if (isVerbatim) {
    while (ch !== 0 && ch !== 62)
      ch = state.input.charCodeAt(++state.position);
    if (ch !== 62)
      throwError(state, "unexpected end of the stream within a verbatim tag");
    tagName = state.input.slice(suffixStart, state.position);
    state.position++;
  } else {
    while (ch !== 0 && !isWsOrEol(ch) && !(inFlow && isFlowIndicator(ch))) {
      if (ch === 33)
        if (!isNamed) {
          tagHandle = state.input.slice(suffixStart - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle))
            throwError(state, "named tag handle cannot contain such characters");
          isNamed = true;
          suffixStart = state.position + 1;
        } else
          throwError(state, "tag suffix cannot contain exclamation marks");
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(suffixStart, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName))
      throwError(state, "tag suffix cannot contain flow indicator characters");
  }
  if (tagName && !(isVerbatim ? PATTERN_TAG_URI.test(tagName) : PATTERN_TAG_SUFFIX.test(tagName)))
    throwError(state, `tag name cannot contain such characters: ${tagName}`);
  if (!isVerbatim && tagHandle !== "!" && tagHandle !== "!!" && !HAS_OWN.call(state.tagHandlers, tagHandle))
    throwError(state, `undeclared tag handle "${tagHandle}"`);
  props.tagStart = start;
  props.tagEnd = state.position;
  return true;
}
function readAnchorProperty(state, props) {
  if (state.input.charCodeAt(state.position) !== 38)
    return false;
  if (props.anchorStart !== NO_RANGE$1)
    throwError(state, "duplication of an anchor property");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position)))
    state.position++;
  if (state.position === start)
    throwError(state, "name of an anchor node must contain at least one character");
  props.anchorStart = start;
  props.anchorEnd = state.position;
  return true;
}
function readAlias(state, props) {
  if (state.input.charCodeAt(state.position) !== 42)
    return false;
  if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1)
    throwError(state, "alias node should not have any properties");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position)))
    state.position++;
  if (state.position === start)
    throwError(state, "name of an alias node must contain at least one character");
  addAliasEvent(state, start, state.position);
  return true;
}
function readFlowScalarBreak(state, nodeIndent) {
  skipSeparationSpace(state, false);
  if (state.lineIndent < nodeIndent)
    throwError(state, "deficient indentation");
}
function readSingleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 39)
    return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2, 1, -1, simple);
      return true;
    }
    if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state))
      throwError(state, "unexpected end of the document within a single quoted scalar");
    else if (ch !== 9 && ch < 32)
      throwError(state, "expected valid JSON character");
    else
      state.position++;
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 34)
    return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 3, 1, -1, simple);
      return true;
    }
    if (ch === 92) {
      simple = false;
      const escaped = state.input.charCodeAt(++state.position);
      if (isEol(escaped))
        readFlowScalarBreak(state, nodeIndent);
      else if (isSimpleEscape(escaped))
        state.position++;
      else {
        let hexLength = escapedHexLen(escaped);
        if (hexLength === 0)
          throwError(state, "unknown escape sequence");
        while (hexLength-- > 0) {
          state.position++;
          if (fromHexCode(state.input.charCodeAt(state.position)) < 0)
            throwError(state, "expected hexadecimal character");
        }
        state.position++;
      }
    } else if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state))
      throwError(state, "unexpected end of the document within a double quoted scalar");
    else if (ch !== 9 && ch < 32)
      throwError(state, "expected valid JSON character");
    else
      state.position++;
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readBlockScalar(state, parentIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  let chomping = 1;
  let indent = -1;
  let detectedIndent = false;
  if (ch !== 124 && ch !== 62)
    return false;
  const style = ch === 124 ? 4 : 5;
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    const current = state.input.charCodeAt(state.position);
    const digit = fromDecimalCode(current);
    if (current === 43 || current === 45) {
      if (chomping !== 1)
        throwError(state, "repeat of a chomping mode identifier");
      chomping = current === 43 ? 3 : 2;
      state.position++;
    } else if (digit >= 0) {
      if (digit === 0)
        throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      if (detectedIndent)
        throwError(state, "repeat of an indentation width identifier");
      indent = parentIndent + digit - 1;
      detectedIndent = true;
      state.position++;
    } else
      break;
  }
  let hadWhitespace = false;
  while (isWhiteSpace(state.input.charCodeAt(state.position))) {
    hadWhitespace = true;
    state.position++;
  }
  if (hadWhitespace && state.input.charCodeAt(state.position) === 35)
    skipUntilLineEnd(state);
  if (isEol(state.input.charCodeAt(state.position)))
    consumeLineBreak(state);
  else if (state.input.charCodeAt(state.position) !== 0)
    throwError(state, "a line break is expected");
  let contentIndent = detectedIndent ? indent : -1;
  let maxLeadingIndent = 0;
  const valueStart = state.position;
  let valueEnd = state.position;
  while (state.input.charCodeAt(state.position) !== 0) {
    const linePosition = state.position;
    let column = 0;
    while (state.input.charCodeAt(linePosition + column) === 32)
      column++;
    const first = state.input.charCodeAt(linePosition + column);
    if (first === 0) {
      if (contentIndent >= 0) {
        if (column > contentIndent)
          valueEnd = linePosition + column;
      } else if (column > 0)
        valueEnd = linePosition + column;
      break;
    }
    if (linePosition === state.lineStart && testDocumentSeparator(state, linePosition))
      break;
    if (!detectedIndent && contentIndent === -1 && isEol(first))
      maxLeadingIndent = Math.max(maxLeadingIndent, column);
    if (!detectedIndent && contentIndent === -1 && !isEol(first)) {
      if (first === 9 && column < parentIndent) {
        state.position = linePosition + column;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (column < maxLeadingIndent) {
        state.position = linePosition + column;
        throwError(state, "bad indentation of a mapping entry");
      }
    }
    if (contentIndent === -1 && first !== 0 && !isEol(first) && column < parentIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    if (!detectedIndent && first !== 0 && !isEol(first) && contentIndent === -1)
      contentIndent = column;
    const requiredIndent = contentIndent === -1 ? parentIndent + 1 : contentIndent;
    if (first !== 0 && !isEol(first) && column < requiredIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    skipUntilLineEnd(state);
    valueEnd = state.position;
    if (isEol(state.input.charCodeAt(state.position))) {
      consumeLineBreak(state);
      valueEnd = state.position;
    }
  }
  checkPrintable(state, valueStart, valueEnd);
  addScalarEvent(state, valueStart, valueEnd, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, style, chomping, contentIndent);
  return true;
}
function canStartPlainScalar(state, nodeContext) {
  const ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  if (ch === 0 || isWsOrEol(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96 || inFlow && isFlowIndicator(ch))
    return false;
  if (ch === 63 || ch === 45) {
    const following = state.input.charCodeAt(state.position + 1);
    if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following))
      return false;
  }
  return true;
}
function readPlainScalar(state, nodeIndent, nodeContext, props) {
  if (!canStartPlainScalar(state, nodeContext))
    return false;
  const start = state.position;
  let end = state.position;
  let ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  let multiline = false;
  while (ch !== 0) {
    if (state.position === state.lineStart && testDocumentSeparator(state))
      break;
    if (ch === 58) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following))
        break;
    } else if (ch === 35) {
      if (isWsOrEol(state.input.charCodeAt(state.position - 1)))
        break;
    } else if (inFlow && isFlowIndicator(ch))
      break;
    else if (isEol(ch)) {
      const savedPosition = state.position;
      const savedLine = state.line;
      const savedLineStart = state.lineStart;
      const savedLineIndent = state.lineIndent;
      skipSeparationSpace(state, false);
      if (state.lineIndent >= nodeIndent) {
        multiline = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      }
      state.position = savedPosition;
      state.line = savedLine;
      state.lineStart = savedLineStart;
      state.lineIndent = savedLineIndent;
      break;
    }
    if (!isWhiteSpace(ch))
      end = state.position + 1;
    ch = state.input.charCodeAt(++state.position);
  }
  if (end === start)
    return false;
  checkPrintable(state, start, end);
  addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1, 1, -1, !multiline);
  return true;
}
function skipFlowSeparationSpace(state, nodeIndent) {
  const startLine = state.line;
  skipSeparationSpace(state, true);
  if (state.line > startLine && state.lineIndent < nodeIndent || state.firstTabInLine !== -1 && state.lineIndent < nodeIndent)
    throwError(state, "deficient indentation");
}
function readFlowCollection(state, nodeIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  const isMapping = ch === 123;
  const start = state.position;
  let readNext = true;
  if (ch !== 91 && ch !== 123)
    return false;
  const terminator = isMapping ? 125 : 93;
  if (isMapping)
    addMappingEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2);
  else
    addSequenceEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2);
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    skipFlowSeparationSpace(state, nodeIndent);
    let ch2 = state.input.charCodeAt(state.position);
    if (ch2 === terminator) {
      state.position++;
      addPopEvent(state);
      return true;
    } else if (!readNext)
      throwError(state, "missed comma between flow collection entries");
    else if (ch2 === 44)
      throwError(state, "expected the node content, but found ','");
    let isPair = false;
    let isExplicitPair = false;
    if (ch2 === 63 && isWsOrEol(state.input.charCodeAt(state.position + 1))) {
      isPair = isExplicitPair = true;
      state.position += 1;
      skipFlowSeparationSpace(state, nodeIndent);
    }
    const entryLine = state.line;
    const entryStart = snapshotState(state);
    const keyWasRead = parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    skipFlowSeparationSpace(state, nodeIndent);
    ch2 = state.input.charCodeAt(state.position);
    if ((isMapping || isExplicitPair || state.line === entryLine) && ch2 === 58) {
      isPair = true;
      state.position++;
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) {
        insertFlowPairMappingEvent(state, entryStart);
        if (!keyWasRead)
          addEmptyScalarEvent(state);
      } else if (!keyWasRead)
        addEmptyScalarEvent(state);
      if (!parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true))
        addEmptyScalarEvent(state);
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping)
        addPopEvent(state);
    } else if (isMapping && isPair) {
      if (!keyWasRead)
        addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
    } else if (isMapping)
      addEmptyScalarEvent(state);
    else if (isPair) {
      insertFlowPairMappingEvent(state, entryStart);
      if (!keyWasRead)
        addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
      addPopEvent(state);
    }
    ch2 = state.input.charCodeAt(state.position);
    if (ch2 === 44) {
      readNext = true;
      state.position++;
    } else
      readNext = false;
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockSequence(state, nodeIndent, props) {
  if (state.firstTabInLine !== -1 || state.input.charCodeAt(state.position) !== 45 || !isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
    return false;
  addSequenceEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
  while (state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const entryLine = state.line;
    state.position++;
    const hadBreak = skipSeparationSpace(state, true) > 0;
    if (state.firstTabInLine !== -1 && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
      throwError(state, "bad indentation of a sequence entry");
    if (hadBreak && state.lineIndent <= nodeIndent)
      addEmptyScalarEvent(state);
    else
      parseNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    skipSeparationSpace(state, true);
    if (state.lineIndent < nodeIndent || state.position >= state.length)
      break;
    if (state.lineIndent > nodeIndent)
      throwError(state, "bad indentation of a sequence entry");
    if (state.line === entryLine && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
      throwError(state, "bad indentation of a sequence entry");
  }
  addPopEvent(state);
  return true;
}
function readBlockMapping(state, nodeIndent, flowIndent, props) {
  let atExplicitKey = false;
  let detected = false;
  let mappingOpened = false;
  let pendingExplicitKey = false;
  if (state.firstTabInLine !== -1)
    return false;
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const following = state.input.charCodeAt(state.position + 1);
    const entryLine = state.line;
    if ((ch === 63 || ch === 58) && isWsOrEolOrEnd(following)) {
      if (!mappingOpened) {
        addMappingEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
        mappingOpened = true;
      }
      if (ch === 63) {
        if (atExplicitKey)
          addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = true;
      } else if (atExplicitKey)
        atExplicitKey = false;
      else {
        addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = false;
      }
      state.position += 1;
      pendingExplicitKey = true;
    } else {
      if (atExplicitKey) {
        addEmptyScalarEvent(state);
        atExplicitKey = false;
      }
      const beforeKey = snapshotState(state);
      if (!parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true))
        break;
      if (state.line === entryLine) {
        ch = state.input.charCodeAt(state.position);
        while (isWhiteSpace(ch))
          ch = state.input.charCodeAt(++state.position);
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!isWsOrEolOrEnd(ch))
            throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          if (!mappingOpened) {
            restoreState(state, beforeKey);
            addMappingEvent(state, beforeKey.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
            mappingOpened = true;
            parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true);
            ch = state.input.charCodeAt(state.position);
            while (isWhiteSpace(ch))
              ch = state.input.charCodeAt(++state.position);
            state.position++;
          }
          detected = true;
          atExplicitKey = false;
          pendingExplicitKey = false;
        } else if (detected)
          throwError(state, "expected ':' after a mapping key");
        else {
          if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
            restoreState(state, beforeKey);
            return false;
          }
          return true;
        }
      } else if (detected)
        throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      else {
        if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
          restoreState(state, beforeKey);
          return false;
        }
        return true;
      }
    }
    if (parseNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, pendingExplicitKey))
      pendingExplicitKey = false;
    if (!atExplicitKey) {
      if (pendingExplicitKey) {
        addEmptyScalarEvent(state);
        pendingExplicitKey = false;
      }
    }
    skipSeparationSpace(state, true);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === entryLine || state.lineIndent > nodeIndent) && ch !== 0)
      throwError(state, "bad indentation of a mapping entry");
    else if (state.lineIndent < nodeIndent)
      break;
  }
  if (!detected)
    return false;
  if (atExplicitKey)
    addEmptyScalarEvent(state);
  if (mappingOpened)
    addPopEvent(state);
  return true;
}
function parseNode(state, parentIndent, nodeContext, allowToSeek, allowCompact, allowPropertyMapping = true) {
  if (state.depth >= state.maxDepth)
    throwError(state, `nesting exceeded maxDepth (${state.maxDepth})`);
  state.depth++;
  let indentStatus = 1;
  let atNewLine = false;
  let hasContent = false;
  let propertyStart = null;
  const props = emptyProperties();
  let allowBlockScalars = nodeContext === CONTEXT_BLOCK_OUT || nodeContext === CONTEXT_BLOCK_IN;
  let allowBlockCollections = allowBlockScalars;
  const allowBlockStyles = allowBlockScalars;
  if (allowToSeek && skipSeparationSpace(state, true)) {
    atNewLine = true;
    if (state.lineIndent > parentIndent)
      indentStatus = 1;
    else if (state.lineIndent === parentIndent)
      indentStatus = 0;
    else
      indentStatus = -1;
  }
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    state.depth--;
    return false;
  }
  if (indentStatus === 1)
    while (true) {
      const ch = state.input.charCodeAt(state.position);
      const propertyState = snapshotState(state);
      if (atNewLine && indentStatus !== 1 && (ch === 33 || ch === 38))
        break;
      if (atNewLine && allowBlockStyles && (props.tagStart !== NO_RANGE$1 || props.anchorStart !== NO_RANGE$1) && (ch === 33 || ch === 38)) {
        const fallbackState = snapshotState(state);
        const flowIndent = parentIndent + 1;
        if (readBlockMapping(state, state.position - state.lineStart, flowIndent, props) && state.events[fallbackState.eventsLength]?.type === 3) {
          state.depth--;
          return true;
        }
        restoreState(state, fallbackState);
      }
      if (atNewLine && (ch === 33 && props.tagStart !== NO_RANGE$1 || ch === 38 && props.anchorStart !== NO_RANGE$1))
        break;
      if (!readTagProperty(state, props, nodeContext === CONTEXT_FLOW_IN) && !readAnchorProperty(state, props))
        break;
      if (propertyStart === null)
        propertyStart = propertyState;
      if (skipSeparationSpace(state, true)) {
        atNewLine = true;
        allowBlockCollections = allowBlockStyles;
        if (state.lineIndent > parentIndent)
          indentStatus = 1;
        else if (state.lineIndent === parentIndent)
          indentStatus = 0;
        else
          indentStatus = -1;
      } else
        allowBlockCollections = false;
    }
  if (allowBlockCollections)
    allowBlockCollections = atNewLine || allowCompact;
  if (indentStatus === 1 || nodeContext === CONTEXT_BLOCK_OUT) {
    const flowIndent = nodeContext === CONTEXT_FLOW_IN || nodeContext === CONTEXT_FLOW_OUT ? parentIndent : parentIndent + 1;
    const blockIndent = state.position - state.lineStart;
    if (indentStatus === 1)
      if (allowBlockCollections && (readBlockSequence(state, blockIndent, props) || readBlockMapping(state, blockIndent, flowIndent, props)) || readFlowCollection(state, flowIndent, props))
        hasContent = true;
      else {
        const ch = state.input.charCodeAt(state.position);
        if (propertyStart !== null && allowPropertyMapping && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62) {
          const fallbackState = snapshotState(state);
          const propertyIndent = propertyStart.position - propertyStart.lineStart;
          restoreState(state, propertyStart);
          if (readBlockMapping(state, propertyIndent, flowIndent, emptyProperties()) && state.events[fallbackState.eventsLength]?.type === 3)
            hasContent = true;
          else
            restoreState(state, fallbackState);
        }
        if (!hasContent && (allowBlockScalars && readBlockScalar(state, flowIndent, props) || readSingleQuotedScalar(state, flowIndent, props) || readDoubleQuotedScalar(state, flowIndent, props) || readAlias(state, props) || readPlainScalar(state, flowIndent, nodeContext, props)))
          hasContent = true;
      }
    else if (indentStatus === 0)
      hasContent = allowBlockCollections && readBlockSequence(state, blockIndent, props);
  }
  allowBlockScalars = allowBlockScalars && !hasContent;
  if (!hasContent && (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1 || allowBlockScalars)) {
    addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
    hasContent = true;
  }
  state.depth--;
  return hasContent || props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1;
}
function readDirective(state) {
  if (state.lineIndent > 0 || state.input.charCodeAt(state.position) !== 37)
    return false;
  state.position++;
  const nameStart = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)))
    state.position++;
  const name = state.input.slice(nameStart, state.position);
  const args = [];
  if (name.length === 0)
    throwError(state, "directive name must not be less than one character in length");
  while (state.input.charCodeAt(state.position) !== 0 && !isEol(state.input.charCodeAt(state.position))) {
    while (isWhiteSpace(state.input.charCodeAt(state.position)))
      state.position++;
    if (state.input.charCodeAt(state.position) === 35 || isEol(state.input.charCodeAt(state.position)) || state.input.charCodeAt(state.position) === 0)
      break;
    const start = state.position;
    while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)))
      state.position++;
    args.push(state.input.slice(start, state.position));
  }
  if (isEol(state.input.charCodeAt(state.position)))
    consumeLineBreak(state);
  if (name === "YAML") {
    if (state.directives.some((directive) => directive.kind === "yaml"))
      throwError(state, "duplication of %YAML directive");
    if (args.length !== 1)
      throwError(state, "YAML directive accepts exactly one argument");
    const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null)
      throwError(state, "ill-formed argument of the YAML directive");
    if (parseInt(match[1], 10) !== 1)
      throwError(state, "unacceptable YAML version of the document");
    state.directives.push({
      kind: "yaml",
      version: args[0]
    });
  } else if (name === "TAG") {
    if (args.length !== 2)
      throwError(state, "TAG directive accepts exactly two arguments");
    const [handle, prefix] = args;
    if (!PATTERN_TAG_HANDLE.test(handle))
      throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    if (HAS_OWN.call(state.tagHandlers, handle))
      throwError(state, `there is a previously declared suffix for "${handle}" tag handle`);
    if (!PATTERN_TAG_PREFIX.test(prefix))
      throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    state.tagHandlers[handle] = prefix;
    state.directives.push({
      kind: "tag",
      handle,
      prefix
    });
  }
  return true;
}
function readDocument(state) {
  state.directives = [];
  state.tagHandlers = Object.create(null);
  let hasDirectives = false;
  skipSeparationSpace(state, true);
  while (readDirective(state)) {
    hasDirectives = true;
    skipSeparationSpace(state, true);
  }
  let explicitStart = false;
  let explicitEnd = false;
  let allowCompact = true;
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 3))) {
    explicitStart = true;
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    allowCompact = state.line > markerLine;
  } else if (hasDirectives)
    throwError(state, "directives end mark is expected");
  const documentEventIndex = state.events.length;
  if (!explicitStart && state.position === state.lineStart && state.input.charCodeAt(state.position) === 46 && testDocumentSeparator(state)) {
    state.position += 3;
    skipSeparationSpace(state, true);
    return;
  }
  addDocumentEvent(state, explicitStart, false);
  if (!parseNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, allowCompact, allowCompact))
    addEmptyScalarEvent(state);
  skipSeparationSpace(state, true);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    explicitEnd = state.input.charCodeAt(state.position) === 46;
    if (explicitEnd) {
      const markerLine = state.line;
      state.position += 3;
      skipSeparationSpace(state, true);
      if (state.line === markerLine && state.position < state.length)
        throwError(state, "end of the stream or a document separator is expected");
    }
  }
  const documentEvent = state.events[documentEventIndex];
  if (documentEvent?.type === 1)
    documentEvent.explicitEnd = explicitEnd;
  addPopEvent(state);
  if (!explicitEnd && state.position < state.length && !(state.position === state.lineStart && testDocumentSeparator(state)))
    throwError(state, "end of the stream or a document separator is expected");
}
function parseEvents(input, options) {
  const length = input.length;
  const state = {
    ...DEFAULT_PARSER_OPTIONS,
    ...options,
    input: `${input}\x00`,
    length,
    position: 0,
    line: 0,
    lineStart: 0,
    lineIndent: 0,
    firstTabInLine: -1,
    depth: 0,
    directives: [],
    tagHandlers: Object.create(null),
    events: []
  };
  const nullpos = input.indexOf("\x00");
  if (nullpos !== -1)
    throwErrorAt(input, nullpos, "null byte is not allowed in input", state.filename);
  if (state.input.charCodeAt(state.position) === 65279)
    state.position++;
  while (state.position < state.length) {
    skipSeparationSpace(state, true);
    if (state.position >= state.length)
      break;
    const documentStart = state.position;
    readDocument(state);
    if (state.position === documentStart)
      throwError(state, "can not read a document");
  }
  return state.events;
}
var DEFAULT_LOAD_OPTIONS = {
  ...DEFAULT_PARSER_OPTIONS,
  ...DEFAULT_CONSTRUCTOR_OPTIONS
};
function loadDocuments(input, options = {}) {
  const opts = {
    ...DEFAULT_LOAD_OPTIONS,
    ...options
  };
  const source = String(input);
  const PARSER_OPT_KEYS = Object.keys(DEFAULT_PARSER_OPTIONS);
  const CONSTRUCTOR_OPT_KEYS = Object.keys(DEFAULT_CONSTRUCTOR_OPTIONS);
  return constructFromEvents(parseEvents(source, pick(opts, PARSER_OPT_KEYS)), {
    ...pick(opts, CONSTRUCTOR_OPT_KEYS),
    source
  });
}
function load(input, options) {
  const documents = loadDocuments(input, options);
  if (documents.length === 0)
    throw new YAMLException("expected a document, but the input is empty");
  if (documents.length === 1)
    return documents[0];
  throw new YAMLException("expected a single document in the stream, but found more");
}
var INVALID = Symbol("INVALID");
var VISIT_BREAK = Symbol("visit:break");
var VISIT_SKIP = Symbol("visit:skip");
var ESCAPE_SEQUENCES = {};
ESCAPE_SEQUENCES[0] = "\\0";
ESCAPE_SEQUENCES[7] = "\\a";
ESCAPE_SEQUENCES[8] = "\\b";
ESCAPE_SEQUENCES[9] = "\\t";
ESCAPE_SEQUENCES[10] = "\\n";
ESCAPE_SEQUENCES[11] = "\\v";
ESCAPE_SEQUENCES[12] = "\\f";
ESCAPE_SEQUENCES[13] = "\\r";
ESCAPE_SEQUENCES[27] = "\\e";
ESCAPE_SEQUENCES[34] = "\\\"";
ESCAPE_SEQUENCES[92] = "\\\\";
ESCAPE_SEQUENCES[133] = "\\N";
ESCAPE_SEQUENCES[160] = "\\_";
ESCAPE_SEQUENCES[8232] = "\\L";
ESCAPE_SEQUENCES[8233] = "\\P";
var DEFAULT_PRESENTER_OPTIONS = {
  indent: 2,
  seqNoIndent: false,
  seqInlineFirst: true,
  sortKeys: false,
  lineWidth: 80,
  flowBracketPadding: false,
  flowSkipCommaSpace: false,
  flowSkipColonSpace: false,
  quoteFlowKeys: false,
  quoteStyle: "single",
  forceQuotes: false,
  tagBeforeAnchor: false
};
var DEFAULT_DUMP_SCHEMA = YAML11_SCHEMA.withTags({
  ...intYaml11Tag,
  resolve: (source, isExplicit, tagName) => {
    const result = intYaml11Tag.resolve(source, isExplicit, tagName);
    return result === NOT_RESOLVED ? intCoreTag.resolve(source, isExplicit, tagName) : result;
  }
}, {
  ...floatYaml11Tag,
  resolve: (source, isExplicit, tagName) => {
    const result = floatYaml11Tag.resolve(source, isExplicit, tagName);
    return result === NOT_RESOLVED ? floatCoreTag.resolve(source, isExplicit, tagName) : result;
  }
});
var DEFAULT_DUMP_OPTIONS = {
  ...DEFAULT_PRESENTER_OPTIONS,
  schema: DEFAULT_DUMP_SCHEMA,
  skipInvalid: false,
  noRefs: false,
  flowLevel: -1,
  transform: () => {}
};

// issues/.scripts/child-process.ts
import {
  execFileSync as nodeExecFileSync,
  spawn as nodeSpawn,
  spawnSync as nodeSpawnSync
} from "child_process";
function isArgumentList(value) {
  return Array.isArray(value);
}
function withWindowsHide(options) {
  return process.platform === "win32" && options?.windowsHide === undefined ? { ...options, windowsHide: true } : options;
}
function runExecFileSync(file, argsOrOptions, options) {
  if (isArgumentList(argsOrOptions)) {
    return nodeExecFileSync(file, argsOrOptions, withWindowsHide(options));
  }
  return nodeExecFileSync(file, withWindowsHide(argsOrOptions ?? options));
}
function runSpawnSync(command, argsOrOptions, options) {
  if (isArgumentList(argsOrOptions)) {
    return nodeSpawnSync(command, argsOrOptions, withWindowsHide(options));
  }
  return nodeSpawnSync(command, withWindowsHide(argsOrOptions ?? options));
}

// issues/.scripts/lifecycle/config-state-codec.ts
import * as fs from "fs";
import * as path2 from "path";

// issues/.scripts/lifecycle/lifecycle-model.ts
var ISSUE_PHASES = [
  "P-draft",
  "P-synth",
  "I-draft",
  "I-synth",
  "I-ready",
  "C-ready",
  "C-fix",
  "D-merge"
];
var ORCHESTRATOR_PHASE_DEPTHS = ["auto", "unified", "split"];
var ISSUE_PHASE_DEPTHS = ["unified", "split"];
var ISSUE_INSPECTOR_ROLES = ["implementer", "judge"];
var ISSUE_MERGE_HOLDS = ["yes", "no"];
var EXECUTION_PACKET_CONTRACT_GENERATIONS = ["execution-packets/v1", "execution-packets/v2"];
var MODEL_ROLES = ["judge", "consultant", "implementer"];
var MODEL_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
var MODEL_ROUTING_TIERS = ["shadow", "implementer", "consultant", "all"];
var CHILD_MODEL_SEATS = ["docs_lens", "delta_verifier", "utility"];
var ORCHESTRATOR_CONTEXT_POLICIES = ["per-step", "per-phase", "ceiling-only"];
var ORCHESTRATOR_HOUSE_RULE_ACTIONS = ["record-debt-and-proceed", "park"];
var RUN_STATUS_BLOCK_SOURCE_STEPS = ["implementation.execute", "repair.execute", "check.review"];
var RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS = ["consult-round", "plan-amendment"];
var RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS = ["operator-decision", "pre-existing-quality-failure"];
var RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS = ["environmental"];
var RUN_STATUS_BLOCK_ROUTE_KINDS = [
  ...RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
  ...RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS,
  ...RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS
];
var RUN_STATUS_BLOCK_ROUTE_TARGETS = ["planning", "implementation"];
var RUN_STATUS_BLOCK_RESOLUTION_ACTIONS = [
  "resume-source",
  "implementation-plan-amended",
  "implementation-plan-amended-mechanical",
  "planning-plan-amended",
  "house-rule-debt",
  "environmental-preflight-cleared",
  "prior-packet-fence-exempted"
];
var RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS = ["pre-existing-quality-failure"];
var RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS = ["house-rule-debt"];
var RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS = ["environmental"];
var RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS = ["environmental-preflight-cleared"];
var RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS = ["implementation-plan-amended-mechanical"];
var RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS = ["prior-packet-fence-exempted"];
var RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS.includes(action));
var RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS.includes(action));
var RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS = RUN_STATUS_BLOCK_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS.includes(kind));
var RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS.includes(action));
var RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS = RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS.includes(kind));
var RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS.includes(action));
var RUN_STATUS_BLOCK_RECOVERY_STEPS = ["fidelity.audit", "implementation.synthesize"];
var RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2000;
var RUN_STATUS_BLOCK_VOCABULARY_V9 = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_RESOLUTION_ACTIONS
};
var RUN_STATUS_BLOCK_VOCABULARY_V8 = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS
};
var RUN_STATUS_BLOCK_VOCABULARY_V7 = {
  routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
  resolutionActions: RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS
};

// issues/.scripts/lifecycle/run-status-model.ts
var RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS = {
  "unified.position.a": ["complete"],
  "unified.position.b": ["complete"],
  "unified.rebuttal.a": ["complete"],
  "unified.rebuttal.b": ["complete"],
  "unified.escalation.classify": ["required", "not-required"],
  "unified.align": ["agree", "contested", "split"],
  "unified.synthesize": ["complete"],
  "planning.position.a": ["complete"],
  "planning.position.b": ["complete"],
  "planning.align": ["agree", "contested"],
  "planning.rebuttal.round1.a": ["complete"],
  "planning.rebuttal.round1.b": ["complete"],
  "planning.rebuttal.round2.classify": ["required", "not-required"],
  "planning.rebuttal.round2.a": ["complete"],
  "planning.rebuttal.round2.b": ["complete"],
  "planning.synthesize": ["complete"],
  "implementation.position.a": ["complete"],
  "implementation.position.b": ["complete"],
  "implementation.rebuttal.round1.classify": ["required", "not-required"],
  "implementation.rebuttal.round1.a": ["complete"],
  "implementation.rebuttal.round1.b": ["complete"],
  "implementation.rebuttal.round2.classify": ["required", "not-required"],
  "implementation.rebuttal.round2.a": ["complete"],
  "implementation.rebuttal.round2.b": ["complete"],
  "implementation.synthesize": ["complete"],
  "fidelity.audit": ["faithful", "drift"],
  "fidelity.repair": ["complete"],
  "implementation.execute": ["complete", "incomplete"],
  "repair.execute": ["complete", "incomplete"]
};
var RUN_STATUS_RECORD_VALUE_OPTIONS = {
  ...RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS,
  "merge.landed": ["detected"],
  "check.overlap": ["sufficient", "insufficient"]
};
var RUN_STATUS_V4_ONLY_RECORD_KEYS = ["implementation.rebuttal.round1.classify"];
var RUN_STATUS_V5_ONLY_RECORD_KEYS = [
  "unified.position.a",
  "unified.position.b",
  "unified.rebuttal.a",
  "unified.rebuttal.b",
  "unified.escalation.classify",
  "unified.synthesize"
];
var RUN_STATUS_ALIGNMENT_RECORD_KEYS = ["unified.align", "planning.align"];
var RUN_STATUS_V6_ONLY_RECORD_KEYS = [...RUN_STATUS_ALIGNMENT_RECORD_KEYS, "check.overlap"];

// issues/.scripts/lifecycle/run-status-protocol.ts
var RUN_STATUS_SLOTS = ["a", "b"];
var RUN_STATUS_RECORD_KEYS = Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS);
var RUN_STATUS_WORKFLOW_RECORD_KEYS = Object.keys(RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS);
var RUN_STATUS_PRE_V6_RECORD_KEYS = RUN_STATUS_RECORD_KEYS.filter((key) => !RUN_STATUS_V6_ONLY_RECORD_KEYS.includes(key));
var RUN_STATUS_PRE_V5_RECORD_KEYS = RUN_STATUS_PRE_V6_RECORD_KEYS.filter((key) => !RUN_STATUS_V5_ONLY_RECORD_KEYS.includes(key));
var RUN_STATUS_PRE_V4_RECORD_KEYS = RUN_STATUS_PRE_V5_RECORD_KEYS.filter((key) => !RUN_STATUS_V4_ONLY_RECORD_KEYS.includes(key));
var EXECUTION_RECORD_KEYS = ["implementation.execute", "repair.execute"];
var FIDELITY_AND_EXECUTION_RECORD_KEYS = [
  "fidelity.audit",
  "fidelity.repair",
  ...EXECUTION_RECORD_KEYS
];
var IMPLEMENTATION_RECORD_KEYS = [
  "implementation.position.a",
  "implementation.position.b",
  "implementation.rebuttal.round1.classify",
  "implementation.rebuttal.round1.a",
  "implementation.rebuttal.round1.b",
  "implementation.rebuttal.round2.classify",
  "implementation.rebuttal.round2.a",
  "implementation.rebuttal.round2.b",
  "implementation.synthesize",
  ...FIDELITY_AND_EXECUTION_RECORD_KEYS
];
var IMPLEMENTATION_AFTER_POSITION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(2);
var IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(3);
var IMPLEMENTATION_AFTER_ROUND_ONE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(5);
var IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(6);
var IMPLEMENTATION_AFTER_ROUND_TWO_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(8);
var PLANNING_AFTER_POSITION_KEYS = [
  "planning.align",
  "planning.rebuttal.round1.a",
  "planning.rebuttal.round1.b",
  "planning.rebuttal.round2.classify",
  "planning.rebuttal.round2.a",
  "planning.rebuttal.round2.b",
  "planning.synthesize",
  ...IMPLEMENTATION_RECORD_KEYS
];
var UNIFIED_RECORD_KEYS = [
  "unified.position.a",
  "unified.position.b",
  "unified.align",
  "unified.rebuttal.a",
  "unified.rebuttal.b",
  "unified.escalation.classify",
  "unified.synthesize",
  ...PLANNING_AFTER_POSITION_KEYS
];
var UNIFIED_AFTER_POSITION_KEYS = UNIFIED_RECORD_KEYS.slice(2);
var UNIFIED_AFTER_ALIGNMENT_KEYS = UNIFIED_RECORD_KEYS.slice(3);
var UNIFIED_AFTER_REBUTTAL_KEYS = UNIFIED_RECORD_KEYS.slice(5);
var UNIFIED_AFTER_CLASSIFICATION_KEYS = UNIFIED_RECORD_KEYS.slice(6);
var PLANNING_AFTER_ALIGNMENT_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(1);
var PLANNING_AFTER_ROUND_ONE_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(3);
var PLANNING_AFTER_CLASSIFICATION_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(4);
var PLANNING_AFTER_ROUND_TWO_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(6);
function invalidationRule(clearedKeys, clearMergeVerdicts = false) {
  return { clearedKeys, clearMergeVerdicts };
}
var RUN_STATUS_RECORD_INVALIDATION_RULES = {
  "unified.position.a": invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
  "unified.position.b": invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
  "unified.align": invalidationRule(UNIFIED_AFTER_ALIGNMENT_KEYS, true),
  "unified.rebuttal.a": invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
  "unified.rebuttal.b": invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
  "unified.escalation.classify": invalidationRule(UNIFIED_AFTER_CLASSIFICATION_KEYS, true),
  "unified.synthesize": invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
  "planning.position.a": invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  "planning.position.b": invalidationRule(PLANNING_AFTER_POSITION_KEYS),
  "planning.align": invalidationRule(PLANNING_AFTER_ALIGNMENT_KEYS),
  "planning.rebuttal.round1.a": invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  "planning.rebuttal.round1.b": invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
  "planning.rebuttal.round2.classify": invalidationRule(PLANNING_AFTER_CLASSIFICATION_KEYS),
  "planning.rebuttal.round2.a": invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  "planning.rebuttal.round2.b": invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
  "planning.synthesize": invalidationRule(IMPLEMENTATION_RECORD_KEYS, true),
  "implementation.position.a": invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  "implementation.position.b": invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
  "implementation.rebuttal.round1.classify": invalidationRule(IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS),
  "implementation.rebuttal.round1.a": invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
  "implementation.rebuttal.round1.b": invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
  "implementation.rebuttal.round2.classify": invalidationRule(IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS),
  "implementation.rebuttal.round2.a": invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
  "implementation.rebuttal.round2.b": invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
  "implementation.synthesize": invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
  "fidelity.audit": invalidationRule(EXECUTION_RECORD_KEYS),
  "fidelity.repair": invalidationRule(["fidelity.audit", ...EXECUTION_RECORD_KEYS]),
  "implementation.execute": invalidationRule([]),
  "repair.execute": invalidationRule([])
};

class YamlContentError extends Error {
  field;
  observed;
  allowed;
  constructor(message, field, observed, allowed) {
    super(message);
    this.field = field;
    this.observed = observed;
    this.allowed = allowed;
  }
}
function branchForSlug(slug, config) {
  return `${config.branch_prefix}${slug}`;
}

class YamlSyntaxError extends Error {
  filePath;
  line;
  column;
  constructor(request) {
    super(`YAML syntax error in ${request.filePath} at line ${request.line} column ${request.column}: ${request.reason}. Rewrite the row through its writer verb; hand-edited control YAML is what produces this.`);
    this.name = "YamlSyntaxError";
    this.filePath = request.filePath;
    this.line = request.line;
    this.column = request.column;
  }
}
function loadYamlMap(raw, filePath) {
  return asMap(loadYamlNode(raw, filePath), filePath);
}
function loadYamlNode(raw, filePath) {
  try {
    return load(raw);
  } catch (error) {
    if (!(error instanceof YAMLException))
      throw error;
    throw new YamlSyntaxError({
      filePath,
      line: (error.mark?.line ?? 0) + 1,
      column: (error.mark?.column ?? 0) + 1,
      reason: error.reason ?? error.message
    });
  }
}
function asMap(value, field) {
  if (value !== null && typeof value === "object" && !Array.isArray(value))
    return value;
  throw new YamlContentError(`Expected ${field} to be a mapping`, field, value);
}
function assertExactKeys(record, allowedKeys, field) {
  const unexpectedKey = Object.keys(record).find((key) => !allowedKeys.includes(key));
  if (unexpectedKey !== undefined)
    throw new YamlContentError(`Unexpected field ${field}.${unexpectedKey}`, `${field}.${unexpectedKey}`);
}
function asString(value, field) {
  if (typeof value === "string")
    return value;
  throw new YamlContentError(`Expected ${field} to be a string`, field, value);
}
function asBoolean(value, field) {
  if (typeof value === "boolean")
    return value;
  throw new Error(`Expected ${field} to be a boolean`);
}
function asPositiveInteger(value, field) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0)
    return value;
  throw new Error(`Expected ${field} to be a positive integer`);
}
function asClosedString(value, field, allowedValues) {
  const raw = asString(value, field);
  if (allowedValues.includes(raw))
    return raw;
  throw new YamlContentError(`Expected ${field} to be one of ${allowedValues.join(", ")}`, field, raw, allowedValues);
}
function asStringArray(value, field) {
  if (Array.isArray(value) && value.every((item) => typeof item === "string"))
    return value;
  throw new Error(`Expected ${field} to be a string array`);
}
function asIssuePhase(value, field) {
  const raw = asString(value, field);
  if (isIssuePhase(raw))
    return raw;
  throw new Error(`Expected ${field} to be one of ${ISSUE_PHASES.join(", ")}`);
}
function isIssuePhase(value) {
  return ISSUE_PHASES.includes(value);
}
function asFullCommit(value, field) {
  const commit = asString(value, field).toLowerCase();
  if (/^[0-9a-f]{40}$/.test(commit))
    return commit;
  throw new YamlContentError(`Expected ${field} to be a full 40-hex commit ID`, field, value);
}
function normalizeRepoPath(value) {
  return value.replace(/\\/g, "/").replace(/^\/+/, "");
}

// issues/.scripts/lifecycle/creation-gate-policy.ts
function parseIssuePosture(record, field) {
  return {
    ...record.inspector_2 === undefined ? {} : { inspector_2: asClosedString(record.inspector_2, `${field}.inspector_2`, ISSUE_INSPECTOR_ROLES) },
    ...record.merge_hold === undefined ? {} : { merge_hold: asClosedString(record.merge_hold, `${field}.merge_hold`, ISSUE_MERGE_HOLDS) }
  };
}
function issuePhasePostureFields(state) {
  return {
    ...state.inspector_2 === undefined ? {} : { inspector_2: state.inspector_2 },
    ...state.drill === undefined ? {} : { drill: state.drill }
  };
}
function resolveIssueMergeHold(posture) {
  return posture ?? "no";
}
function parseOrchestratorHouseRules(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, field);
  return Object.fromEntries(RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS.filter((kind) => record[kind] !== undefined).map((kind) => [
    kind,
    asClosedString(record[kind], `${field}.${kind}`, ORCHESTRATOR_HOUSE_RULE_ACTIONS)
  ]));
}
function parseHouseRuleFields(record, field) {
  return record.house_rules === undefined ? {} : { house_rules: parseOrchestratorHouseRules(record.house_rules, `${field}.house_rules`) };
}

// issues/.scripts/lifecycle/execution-policy.ts
var SOLO = {
  maxChildren: 0,
  allowedChildRoles: [],
  childMaySpawn: false,
  retryFullRole: false,
  contextBoundaryBefore: false,
  contextBoundaryAfter: false
};
var JUDGMENT_CHILD = {
  maxChildren: 1,
  allowedChildRoles: ["bounded-judgment"],
  childMaySpawn: false,
  retryFullRole: false
};
var EXECUTION_POLICIES = {
  seed_import: { ...SOLO, role: "consultant", modelRole: "implementer", verificationMode: "none" },
  unified_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "judge",
    verificationMode: "none"
  },
  unified_rebuttal: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  unified_escalation_classify: {
    ...SOLO,
    role: "consultant",
    modelRole: "implementer",
    verificationMode: "none",
    promotionExempt: true
  },
  unified_align: {
    ...SOLO,
    role: "aligner",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none",
    promotionExempt: true
  },
  unified_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "synthesizer",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none"
  },
  planning_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "judge",
    verificationMode: "none"
  },
  planning_align: {
    ...SOLO,
    role: "aligner",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none",
    promotionExempt: true
  },
  planning_rebuttal_round1: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  planning_rebuttal_round2_classify: {
    ...SOLO,
    role: "consultant",
    modelRole: "implementer",
    verificationMode: "none",
    promotionExempt: true
  },
  planning_rebuttal_round2: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  planning_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "synthesizer",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none"
  },
  implementation_position: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "judge",
    verificationMode: "none"
  },
  implementation_rebuttal_round1_classify: {
    ...SOLO,
    role: "consultant",
    modelRole: "implementer",
    verificationMode: "none",
    promotionExempt: true
  },
  implementation_rebuttal_round1: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  implementation_rebuttal_round2_classify: {
    ...SOLO,
    role: "consultant",
    modelRole: "implementer",
    verificationMode: "none",
    promotionExempt: true
  },
  implementation_rebuttal_round2: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  implementation_synthesize: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "synthesizer",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none"
  },
  fidelity_audit: { ...SOLO, role: "fidelity-auditor", modelRole: "implementer", verificationMode: "none" },
  fidelity_repair: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "fidelity-repairer",
    modelRole: "consultant",
    contextBoundaryAfter: true,
    verificationMode: "none"
  },
  implementation_execute: {
    role: "implementer",
    maxChildren: 1,
    allowedChildRoles: ["bounded-qa", "bounded-delta-verifier"],
    childMaySpawn: false,
    retryFullRole: false,
    modelRole: "implementer",
    contextBoundaryBefore: true,
    contextBoundaryAfter: true,
    verificationMode: "affected",
    promotionExempt: true
  },
  check_review: {
    ...SOLO,
    maxChildren: 3,
    allowedChildRoles: ["bounded-judgment", "bounded-delta-verifier"],
    childMaySpawn: false,
    retryFullRole: false,
    role: "code-reviewer",
    modelRole: "judge",
    slotModelRole: { b: "implementer" },
    contextBoundaryBefore: true,
    verificationMode: "full-required"
  },
  repair_execute: {
    role: "repairer",
    maxChildren: 1,
    allowedChildRoles: ["bounded-delta-verifier"],
    childMaySpawn: false,
    retryFullRole: false,
    modelRole: "implementer",
    contextBoundaryBefore: true,
    contextBoundaryAfter: true,
    verificationMode: "focused"
  },
  block_recovery_consult_round_planning: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  block_recovery_consult_round_implementation: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "consultant",
    verificationMode: "none"
  },
  block_recovery_plan_amendment_planning: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "judge",
    verificationMode: "none"
  },
  block_recovery_plan_amendment_implementation: {
    ...SOLO,
    ...JUDGMENT_CHILD,
    role: "consultant",
    modelRole: "judge",
    verificationMode: "none"
  },
  "merge.execute": {
    ...SOLO,
    role: "merger",
    modelRole: "implementer",
    contextBoundaryAfter: true,
    verificationMode: "none",
    promotionExempt: true
  },
  "merge.shared-logic-hold": {
    ...SOLO,
    role: "merger",
    modelRole: "implementer",
    verificationMode: "none",
    promotionExempt: true
  }
};
function resolveExecutionPolicy(key) {
  return EXECUTION_POLICIES[key];
}

// issues/.scripts/lifecycle/model-role-codec.ts
function parseStepSlotOverride(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["model_role", "effort"], field);
  const override = {
    ...record.model_role === undefined ? {} : { model_role: asClosedString(record.model_role, `${field}.model_role`, MODEL_ROLES) },
    ...record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) }
  };
  if (override.model_role === undefined && override.effort === undefined)
    throw new Error(`Expected ${field} to contain model_role, effort, or both`);
  return override;
}
function parseOrchestratorSteps(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => {
    if (!Object.hasOwn(EXECUTION_POLICIES, key))
      throw new Error(`Expected ${field}.${key} to be a semantic step key`);
    const slots = asMap(entry, `${field}.${key}`);
    assertExactKeys(slots, ["a", "b"], `${field}.${key}`);
    if (slots.a === undefined && slots.b === undefined)
      throw new Error(`Expected ${field}.${key} to override slot a, slot b, or both`);
    return [
      key,
      {
        ...slots.a === undefined ? {} : { a: parseStepSlotOverride(slots.a, `${field}.${key}.a`) },
        ...slots.b === undefined ? {} : { b: parseStepSlotOverride(slots.b, `${field}.${key}.b`) }
      }
    ];
  }));
}
var MAX_ONLY_MODEL = "gpt-5.6-luna";
function maxOnlyModel(model) {
  return model === MAX_ONLY_MODEL || model.endsWith(`/${MAX_ONLY_MODEL}`);
}
function parseModelRoleBinding(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["model", "effort"], field);
  const binding = {
    model: asString(record.model, `${field}.model`),
    ...record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) }
  };
  if (maxOnlyModel(binding.model) && binding.effort !== "max")
    throw new Error(`Expected ${field}.effort to be max: ${binding.model} runs at effort max only`);
  return binding;
}
function parseChildSeats(mapping, field) {
  return Object.fromEntries(CHILD_MODEL_SEATS.filter((seat) => mapping[seat] !== undefined).map((seat) => [
    seat,
    parseModelRoleBinding(mapping[seat], `${field}.${seat}`)
  ]));
}
function parseModelRoles(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => {
    const mapping = asMap(entry, `${field}.${runtime}`);
    assertExactKeys(mapping, [...MODEL_ROLES, ...CHILD_MODEL_SEATS, "merger"], `${field}.${runtime}`);
    return [
      runtime,
      {
        judge: parseModelRoleBinding(mapping.judge, `${field}.${runtime}.judge`),
        consultant: parseModelRoleBinding(mapping.consultant, `${field}.${runtime}.consultant`),
        implementer: parseModelRoleBinding(mapping.implementer, `${field}.${runtime}.implementer`),
        ...parseChildSeats(mapping, `${field}.${runtime}`),
        ...mapping.merger === undefined ? {} : { merger: parseModelRoleBinding(mapping.merger, `${field}.${runtime}.merger`) }
      }
    ];
  }));
}
function parseModelEscalationEntry(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["effort"], field);
  return { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) };
}
function parseModelEscalation(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => [runtime, parseModelEscalationEntry(entry, `${field}.${runtime}`)]));
}
function parseModelRouting(value, field) {
  return asClosedString(value, field, MODEL_ROUTING_TIERS);
}
function parseModelRoleFields(record, field) {
  return {
    ...record.steps === undefined ? {} : { steps: parseOrchestratorSteps(record.steps, `${field}.steps`) },
    ...record.model_roles === undefined ? {} : { model_roles: parseModelRoles(record.model_roles, `${field}.model_roles`) },
    ...record.model_escalation === undefined ? {} : { model_escalation: parseModelEscalation(record.model_escalation, `${field}.model_escalation`) },
    ...record.model_routing === undefined ? {} : { model_routing: parseModelRouting(record.model_routing, `${field}.model_routing`) }
  };
}

// issues/.scripts/lifecycle/quality-config-codec.ts
import * as path from "path";
function parseQuality(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["analyzed_scopes"], field);
  const analyzedScopes = asStringArray(record.analyzed_scopes, `${field}.analyzed_scopes`);
  if (analyzedScopes.length === 0) {
    throw new Error(`Expected ${field}.analyzed_scopes to contain at least one path`);
  }
  for (const scope of analyzedScopes) {
    const normalized = scope.replace(/\\/g, "/");
    if (path.isAbsolute(scope) || /^[A-Za-z]:\//.test(normalized) || normalized.split("/").includes("..")) {
      throw new Error(`Expected ${field}.analyzed_scopes to contain repository-relative non-escaping paths`);
    }
  }
  return { analyzed_scopes: analyzedScopes };
}

// issues/.scripts/lifecycle/model-role-policy.ts
var MODEL_ROLE_RANK = { implementer: 0, consultant: 1, judge: 2 };
function modelRoleRank(modelRole) {
  return MODEL_ROLE_RANK[modelRole];
}
var IMPLEMENTER_STEP_KEYS = Object.keys(EXECUTION_POLICIES).filter((key) => EXECUTION_POLICIES[key].modelRole === "implementer");

// issues/.scripts/lifecycle/model-role-validation.ts
var SLOTS = ["a", "b"];
function assertModelRoleConfiguration(orchestrator, field) {
  assertPromotionFloor(orchestrator, field);
  assertRoutableRuntimes(orchestrator, field);
  assertLaunchableRuntimes(orchestrator, field);
  assertEscalatableRuntimes(orchestrator, field);
}
function assertEscalatableRuntimes(orchestrator, field) {
  Object.keys(orchestrator.model_escalation ?? {}).forEach((runtime) => {
    if (orchestrator.model_roles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_escalation.${runtime} is set`);
  });
}
function assertPromotionFloor(orchestrator, field) {
  Object.entries(orchestrator.steps ?? {}).forEach(([key, override]) => {
    const minimum = resolveExecutionPolicy(key).modelRole;
    SLOTS.forEach((slot) => {
      const configured = override[slot]?.model_role;
      if (configured !== undefined && modelRoleRank(configured) < modelRoleRank(minimum))
        throw new Error(`Expected ${field}.steps.${key}.${slot}.model_role to be ${minimum} or stronger, got ${configured}`);
    });
  });
}
function assertRoutableRuntimes(orchestrator, field) {
  const { slots, model_roles: modelRoles, model_routing: routing } = orchestrator;
  if (routing === undefined || routing === "shadow" || slots === undefined)
    return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar?.[runtime]?.model_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.model_command when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar[runtime].effort_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.effort_command when ${field}.model_routing is ${routing}`);
  });
}
function assertLaunchableRuntimes(orchestrator, field) {
  const { slots, model_roles: modelRoles } = orchestrator;
  if (slots === undefined || modelRoles === undefined)
    return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles[runtime] === undefined)
      return;
    ["model_flag", "effort_flag"].forEach((flag) => {
      if (orchestrator.grammar?.[runtime]?.[flag] === undefined)
        throw new Error(`Expected ${field}.grammar.${runtime}.${flag} when ${field}.model_roles.${runtime} is set`);
    });
  });
}

// issues/.scripts/lifecycle/orchestrator-drill-codec.ts
function parseOptionalOrchestratorDrill(record, field) {
  return record.drill === undefined ? {} : { drill: parseOrchestratorDrill(record.drill, `${field}.drill`) };
}
function parseOrchestratorDrill(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["enabled", "window", "floor"], field);
  const floor = record.floor;
  if (floor !== undefined && (typeof floor !== "number" || !Number.isFinite(floor) || floor < 0 || floor > 1)) {
    throw new Error(`Expected ${field}.floor to be a number between 0 and 1`);
  }
  return {
    ...record.enabled === undefined ? {} : { enabled: asBoolean(record.enabled, `${field}.enabled`) },
    ...record.window === undefined ? {} : { window: asPositiveInteger(record.window, `${field}.window`) },
    ...floor === undefined ? {} : { floor }
  };
}

// issues/.scripts/lifecycle/issue-state-fields-codec.ts
var ISSUE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var SERIES_LEAF_STATE_KEYS = [
  "phase",
  "created",
  "phases",
  "inspector_2",
  "merge_hold",
  "merge_candidate",
  "drill",
  "packet_contract",
  "review_rounds"
];
var ISSUE_STATE_KEYS = ["slug", ...SERIES_LEAF_STATE_KEYS, "seed_path", "depends_on"];
function parseMergeCandidateEvidence(value, field) {
  const record = asMap(value, field);
  const status = asClosedString(record.status, `${field}.status`, ["recorded", "unverifiable"]);
  if (status === "recorded") {
    assertExactKeys(record, ["status", "commit"], field);
    return { status, commit: asFullCommit(record.commit, `${field}.commit`) };
  }
  assertExactKeys(record, ["status", "reason"], field);
  return { status, reason: asClosedString(record.reason, `${field}.reason`, ["branch-ref-missing"]) };
}
function parseDependsOn(value, field) {
  const slugs = asStringArray(value, field);
  if (slugs.length === 0)
    throw new Error(`Expected ${field} to name at least one open issue slug, or be absent`);
  const invalid = slugs.find((slug) => !ISSUE_SLUG_PATTERN.test(slug));
  if (invalid !== undefined)
    throw new Error(`Expected every ${field} entry to be a kebab-case issue slug, got ${invalid}`);
  return slugs;
}
function parsePacketContractField(record, field) {
  return record.packet_contract === undefined ? {} : {
    packet_contract: asClosedString(record.packet_contract, `${field}.packet_contract`, EXECUTION_PACKET_CONTRACT_GENERATIONS)
  };
}
function parseReviewRoundsField(record, field) {
  return record.review_rounds === undefined ? {} : { review_rounds: asPositiveInteger(record.review_rounds, `${field}.review_rounds`) };
}
function reviewRoundsYamlField(state) {
  return state.review_rounds === undefined ? {} : { review_rounds: state.review_rounds };
}

// issues/.scripts/lifecycle/config-state-codec.ts
var __dirname = "D:\\Code\\Tamdoma\\tamdoma-framework\\issues\\.scripts\\lifecycle";
function parseIssuePhaseDepth(value, field) {
  return asClosedString(value, field, ISSUE_PHASE_DEPTHS);
}
function parseSeriesLeaf(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, SERIES_LEAF_STATE_KEYS, field);
  return {
    phase: asIssuePhase(record.phase, `${field}.phase`),
    created: asString(record.created, `${field}.created`),
    ...record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${field}.phases`) },
    ...parseIssuePosture(record, field),
    ...parsePacketContractField(record, field),
    ...parseReviewRoundsField(record, field),
    ...record.merge_candidate === undefined ? {} : {
      merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${field}.merge_candidate`)
    },
    ...record.drill === undefined ? {} : { drill: parseDrillMarker(record.drill, `${field}.drill`) }
  };
}
function parseIssueState(raw, filePath = "state.yaml") {
  const record = loadYamlMap(raw, filePath);
  assertExactKeys(record, ISSUE_STATE_KEYS, filePath);
  return {
    slug: asString(record.slug, `${filePath}.slug`),
    phase: asIssuePhase(record.phase, `${filePath}.phase`),
    created: asString(record.created, `${filePath}.created`),
    ...record.seed_path === undefined ? {} : { seed_path: asString(record.seed_path, `${filePath}.seed_path`) },
    ...record.phases === undefined ? {} : { phases: parseIssuePhaseDepth(record.phases, `${filePath}.phases`) },
    ...parseIssuePosture(record, filePath),
    ...parsePacketContractField(record, filePath),
    ...parseReviewRoundsField(record, filePath),
    ...record.merge_candidate === undefined ? {} : {
      merge_candidate: parseMergeCandidateEvidence(record.merge_candidate, `${filePath}.merge_candidate`)
    },
    ...record.drill === undefined ? {} : { drill: parseDrillMarker(record.drill, `${filePath}.drill`) },
    ...record.depends_on === undefined ? {} : { depends_on: parseDependsOn(record.depends_on, `${filePath}.depends_on`) }
  };
}
function parseDrillMarker(value, field) {
  if (asBoolean(value, field) === true)
    return true;
  throw new Error(`Expected ${field} to be true`);
}
function parseGrounding(value, field) {
  if (value === "none")
    return value;
  const record = asMap(value, field);
  const { index, indexedScopes, docs, surfaces } = parseGroundingFields(record, field);
  const configured = [index, indexedScopes, docs, surfaces].some((entry) => entry !== undefined);
  if (!configured) {
    throw new Error(`Expected ${field} to be none or contain index, indexed_scopes, docs, or surfaces`);
  }
  if (indexedScopes !== undefined && index === undefined) {
    throw new Error(`Expected ${field}.indexed_scopes to require ${field}.index`);
  }
  for (const [name, paths] of [
    ["indexed_scopes", indexedScopes],
    ["docs", docs],
    ["surfaces", surfaces]
  ]) {
    if (paths !== undefined && paths.length === 0) {
      throw new Error(`Expected ${field}.${name} to contain at least one path`);
    }
  }
  return { index, indexed_scopes: indexedScopes, docs, surfaces };
}
function parseGroundingFields(record, field) {
  return {
    ...record.index === undefined ? {} : { index: asString(record.index, `${field}.index`) },
    ...record.indexed_scopes === undefined ? {} : { indexedScopes: asStringArray(record.indexed_scopes, `${field}.indexed_scopes`) },
    ...record.docs === undefined ? {} : { docs: asStringArray(record.docs, `${field}.docs`) },
    ...record.surfaces === undefined ? {} : { surfaces: asStringArray(record.surfaces, `${field}.surfaces`) }
  };
}
function parseBroadcast(value, field) {
  const record = asMap(value, field);
  const discord = asMap(record.discord, `${field}.discord`);
  const webhookEnv = asStringArray(discord.webhook_env, `${field}.discord.webhook_env`);
  if (webhookEnv.length === 0) {
    throw new Error(`Expected ${field}.discord.webhook_env to contain at least one environment variable name`);
  }
  return { discord: { webhook_env: webhookEnv } };
}
var ORCHESTRATOR_GATE_VALUES = {
  park_after_scaffold: ["operator"],
  planning_synth: ["operator", "auto"],
  implementation_synth: ["operator", "auto"],
  implementation_rebuttal: ["always", "auto"],
  merge: ["operator-release", "auto-drain"]
};
var ORCHESTRATOR_GATE_KEYS = Object.keys(ORCHESTRATOR_GATE_VALUES);
function parseOrchestratorGate(record, key, field) {
  const gate = record[key] === undefined ? {} : { [key]: asClosedString(record[key], `${field}.${key}`, ORCHESTRATOR_GATE_VALUES[key]) };
  return gate;
}
function parseOrchestratorGates(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_GATE_KEYS, field);
  return {
    ...parseOrchestratorGate(record, "park_after_scaffold", field),
    ...parseOrchestratorGate(record, "planning_synth", field),
    ...parseOrchestratorGate(record, "implementation_synth", field),
    ...parseOrchestratorGate(record, "implementation_rebuttal", field),
    ...parseOrchestratorGate(record, "merge", field)
  };
}
function parseStringRecord(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => [key, asString(entry, `${field}.${key}`)]));
}
function parseOrchestratorGrammar(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => {
    const grammar = asMap(entry, `${field}.${runtime}`);
    assertExactKeys(grammar, ["invocation", "clear_command", "model_command", "effort_command", "model_flag", "effort_flag"], `${field}.${runtime}`);
    const clearCommand = asString(grammar.clear_command, `${field}.${runtime}.clear_command`);
    if (runtime === "pi" && clearCommand === "/new") {
      throw new Error(`Expected ${field}.${runtime}.clear_command to be /clear, not /new (rotates the pi session)`);
    }
    return [
      runtime,
      {
        invocation: asString(grammar.invocation, `${field}.${runtime}.invocation`),
        clear_command: clearCommand,
        ...grammar.model_command === undefined ? {} : { model_command: asString(grammar.model_command, `${field}.${runtime}.model_command`) },
        ...grammar.effort_command === undefined ? {} : { effort_command: asString(grammar.effort_command, `${field}.${runtime}.effort_command`) },
        ...grammar.model_flag === undefined ? {} : { model_flag: asString(grammar.model_flag, `${field}.${runtime}.model_flag`) },
        ...grammar.effort_flag === undefined ? {} : { effort_flag: asString(grammar.effort_flag, `${field}.${runtime}.effort_flag`) }
      }
    ];
  }));
}
function parseOrchestratorSlot(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["runtime"], field);
  return { runtime: asClosedString(record.runtime, `${field}.runtime`, ["claude", "pi"]) };
}
function parseOrchestratorSlots(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["a", "b"], field);
  return {
    a: parseOrchestratorSlot(record.a, `${field}.a`),
    b: parseOrchestratorSlot(record.b, `${field}.b`)
  };
}
function parseContextCeiling(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, ceiling]) => [
    runtime,
    ceiling === "auto" ? "auto" : asPositiveInteger(ceiling, `${field}.${runtime}`)
  ]));
}
function parseCheckpointContextThreshold(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["claude"], field);
  return {
    claude: asPositiveInteger(record.claude, `${field}.claude`)
  };
}
function parseContextPolicy(value, field) {
  return asClosedString(value, field, ORCHESTRATOR_CONTEXT_POLICIES);
}
function parseOrchestratorEscalation(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["hold_minutes", "repeat_minutes"], field);
  return {
    hold_minutes: asPositiveInteger(record.hold_minutes, `${field}.hold_minutes`),
    repeat_minutes: asPositiveInteger(record.repeat_minutes, `${field}.repeat_minutes`)
  };
}
function parseOrchestratorBoardPush(value, field) {
  const record = asMap(value, field);
  const keys = "threshold age_floor_minutes phase_weight next_step_weight slot_weight queue_weight".split(" ");
  assertExactKeys(record, keys, field);
  return Object.fromEntries(Object.entries(record).map(([key, value2]) => [key, asPositiveInteger(value2, `${field}.${key}`)]));
}
function parsePhaseDepth(value, field) {
  return asClosedString(value, field, ORCHESTRATOR_PHASE_DEPTHS);
}
function parseRebuttalRounds(value, field) {
  if (value === 1 || value === 2 || value === "auto")
    return value;
  throw new Error(`Expected ${field} to be one of 1, 2, auto`);
}
var ORCHESTRATOR_KEYS = "enabled drill house_rules rebuttal_rounds phases gates prompts grammar slots steps model_roles model_escalation model_routing issue_master_context_threshold checkpoint_context_threshold context_ceiling context_policy c_fix_loop_cap escalation board_push".split(" ");
function parseOrchestrator(value, field = "orchestrator") {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_KEYS, field);
  const enabled = record.enabled === undefined ? undefined : asBoolean(record.enabled, `${field}.enabled`);
  const gates = record.gates === undefined ? undefined : parseOrchestratorGates(record.gates, `${field}.gates`);
  const issueMasterContextThreshold = asPositiveInteger(record.issue_master_context_threshold, `${field}.issue_master_context_threshold`);
  const checkpointContextThreshold = parseCheckpointContextThreshold(record.checkpoint_context_threshold, `${field}.checkpoint_context_threshold`);
  const optional = parseOptionalOrchestratorFields(record, field, enabled, gates);
  assertEnabledOrchestratorRequirements(enabled, gates, optional.prompts, field);
  assertModelRoleConfiguration(optional, field);
  return {
    ...optional,
    issue_master_context_threshold: issueMasterContextThreshold,
    checkpoint_context_threshold: checkpointContextThreshold,
    ...record.context_ceiling === undefined ? {} : { context_ceiling: parseContextCeiling(record.context_ceiling, `${field}.context_ceiling`) },
    ...record.c_fix_loop_cap === undefined ? {} : { c_fix_loop_cap: asPositiveInteger(record.c_fix_loop_cap, `${field}.c_fix_loop_cap`) },
    ...record.escalation === undefined ? {} : { escalation: parseOrchestratorEscalation(record.escalation, `${field}.escalation`) }
  };
}
function parseOptionalOrchestratorFields(record, field, enabled, gates) {
  return {
    ...enabled === undefined ? {} : { enabled },
    ...record.rebuttal_rounds === undefined ? {} : { rebuttal_rounds: parseRebuttalRounds(record.rebuttal_rounds, `${field}.rebuttal_rounds`) },
    ...record.phases === undefined ? {} : { phases: parsePhaseDepth(record.phases, `${field}.phases`) },
    ...parseOptionalOrchestratorDrill(record, field),
    ...parseHouseRuleFields(record, field),
    ...gates === undefined ? {} : { gates },
    ...record.prompts === undefined ? {} : { prompts: parseStringRecord(record.prompts, `${field}.prompts`) },
    ...record.grammar === undefined ? {} : { grammar: parseOrchestratorGrammar(record.grammar, `${field}.grammar`) },
    ...record.slots === undefined ? {} : { slots: parseOrchestratorSlots(record.slots, `${field}.slots`) },
    ...parseModelRoleFields(record, field),
    ...record.context_policy === undefined ? {} : { context_policy: parseContextPolicy(record.context_policy, `${field}.context_policy`) },
    ...record.board_push === undefined ? {} : { board_push: parseOrchestratorBoardPush(record.board_push, `${field}.board_push`) }
  };
}
function assertEnabledOrchestratorRequirements(enabled, gates, prompts, field) {
  if (enabled === true && gates?.merge === undefined)
    throw new Error(`Expected ${field}.gates.merge when ${field}.enabled is true; add merge: operator-release`);
  if (enabled === true && prompts?.seed_import === undefined)
    throw new Error(`Expected ${field}.prompts.seed_import when ${field}.enabled is true`);
}
function parseSeriesState(raw, filePath = "state.yaml") {
  const record = loadYamlMap(raw, filePath);
  const leaves = asMap(record.leaves, `${filePath}.leaves`);
  return {
    series: asString(record.series, `${filePath}.series`),
    created: asString(record.created, `${filePath}.created`),
    ...record.seed_path === undefined ? {} : { seed_path: asString(record.seed_path, `${filePath}.seed_path`) },
    leaves: Object.fromEntries(Object.entries(leaves).map(([slug, leaf]) => [slug, parseSeriesLeaf(leaf, `${filePath}.leaves.${slug}`)]))
  };
}
function parseIssuesConfig(raw, filePath = "config.yaml") {
  const record = loadYamlMap(raw, filePath);
  return {
    issues_root: asString(record.issues_root, `${filePath}.issues_root`),
    scripts_dir: asString(record.scripts_dir, `${filePath}.scripts_dir`),
    worktree_root: asString(record.worktree_root, `${filePath}.worktree_root`),
    branch_prefix: asString(record.branch_prefix, `${filePath}.branch_prefix`),
    grounding: parseGrounding(record.grounding, `${filePath}.grounding`),
    ...record.quality === undefined ? {} : { quality: parseQuality(record.quality, `${filePath}.quality`) },
    ...record.broadcast === undefined ? {} : { broadcast: parseBroadcast(record.broadcast, `${filePath}.broadcast`) },
    ...record.orchestrator === undefined ? {} : { orchestrator: parseOrchestrator(record.orchestrator, `${filePath}.orchestrator`) }
  };
}
function readConfig(execRoot) {
  const configPath = path2.join(execRoot, "issues", "config.yaml");
  return parseIssuesConfig(fs.readFileSync(configPath, "utf8"), "issues/config.yaml");
}
function activeIssuesRoot(config) {
  return path2.join(config.issues_root, "open");
}
function issueDir(config, slug) {
  return path2.join(activeIssuesRoot(config), slug);
}
function seriesDir(config, series) {
  return path2.join(activeIssuesRoot(config), series);
}
function normalizeAbsolutePath(value) {
  return value.replace(/\\/g, "/").replace(/\/$/, "");
}
function comparableAbsolutePath(value) {
  const normalized = normalizeAbsolutePath(value);
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}
function markerSlugToLeaf(slug) {
  const match = /^(\d{2})([ps])-(.+)$/.exec(slug);
  if (match === null)
    throw new Error(`Expected marker slug, got ${slug}`);
  return match[3];
}
function isMarkerSlug(value) {
  return /^(\d{2})([ps])-.+$/.test(value);
}
function artifactMarkerSlug(name, form) {
  const slug = form === "file" ? name.replace(/\.md$/, "") : name;
  return isMarkerSlug(slug) ? slug : null;
}
function parseSeriesTableRows(markdown) {
  return markdown.split(/\r?\n/).flatMap((line, lineIndex) => {
    if (!line.trim().startsWith("|") || line.includes("---"))
      return [];
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    return cells[0] === "Order" ? [] : [{ line, cells, lineIndex }];
  });
}
function parseSeriesRows(markdown, filePath) {
  return parseSeriesTableRows(markdown).flatMap(({ line, cells, lineIndex }) => {
    if (cells.length === 5 && isIssuePhase(cells[2]) || cells.length === 4 && isIssuePhase(cells[1])) {
      throw new Error(`Expected state-free SERIES.md row in ${filePath}; re-materialize state-free: ${line}`);
    }
    if (cells.length !== 4)
      return [];
    const artifactMatch = /`(.+?)`/.exec(cells[3]);
    if (artifactMatch === null)
      throw new Error(`Expected artifact path in ${filePath}: ${line}`);
    return [
      {
        leaf: cells[2],
        artifact: artifactMatch[1].replace(/\/$/, ""),
        cells,
        lineIndex
      }
    ];
  });
}

// issues/.scripts/lifecycle/drill-marker.ts
import * as fs2 from "fs";
import * as path3 from "path";
class DrillTargetError extends Error {
}
function statePath(controlRoot, target, config) {
  const root = path3.join(controlRoot, activeIssuesRoot(config));
  return target.target === "issue" ? path3.join(root, target.slug, "state.yaml") : path3.join(root, target.series, "state.yaml");
}
function isDrillTarget(controlRoot, target, config = readConfig(controlRoot)) {
  const filePath = statePath(controlRoot, target, config);
  const repoPath = normalizeRepoPath(path3.relative(controlRoot, filePath));
  const raw = fs2.readFileSync(filePath, "utf8");
  if (target.target === "issue")
    return parseIssueState(raw, repoPath).drill === true;
  const leaf = parseSeriesState(raw, repoPath).leaves[target.leaf];
  if (leaf === undefined)
    throw new Error(`Expected ${target.series}:${target.leaf} in ${repoPath}`);
  return leaf.drill === true;
}
function isMergeHeldTarget(controlRoot, target, config = readConfig(controlRoot)) {
  const filePath = statePath(controlRoot, target, config);
  const repoPath = normalizeRepoPath(path3.relative(controlRoot, filePath));
  const raw = fs2.readFileSync(filePath, "utf8");
  if (target.target === "issue")
    return resolveIssueMergeHold(parseIssueState(raw, repoPath).merge_hold) === "yes";
  const leaf = parseSeriesState(raw, repoPath).leaves[target.leaf];
  if (leaf === undefined)
    throw new Error(`Expected ${target.series}:${target.leaf} in ${repoPath}`);
  return resolveIssueMergeHold(leaf.merge_hold) === "yes";
}
function assertNotDrillTarget(controlRoot, target, operation) {
  if (isDrillTarget(controlRoot, target)) {
    throw new DrillTargetError(`${operation} excludes drill target ${JSON.stringify(target)}`);
  }
}

// issues/.scripts/atomic-rename.ts
import * as fs3 from "fs";
var RENAME_ATTEMPTS = 5;
var RENAME_BACKOFF_MS = 40;
function isTransientRenameError(error) {
  const code = error.code;
  return code === "EPERM" || code === "EACCES";
}
function renameExhausted(from, to, attempts, lastError) {
  return new Error(`atomic rename failed after ${attempts} attempts: ${from} -> ${to}`, { cause: lastError });
}
function renameAtomicSync(from, to, effects) {
  const applied = { rename: fs3.renameSync, sleep: Bun.sleepSync, ...effects };
  for (let attempt = 1;; attempt += 1) {
    try {
      applied.rename(from, to);
      return;
    } catch (error) {
      if (!isTransientRenameError(error))
        throw error;
      if (attempt >= RENAME_ATTEMPTS)
        throw renameExhausted(from, to, attempt, error);
      applied.sleep(RENAME_BACKOFF_MS * attempt);
    }
  }
}

// issues/.scripts/lifecycle/repository-discovery.ts
import * as fs5 from "fs";
import * as path5 from "path";

// issues/.scripts/lifecycle/repository-effects.ts
function readWorktreeList(execRoot) {
  return runExecFileSync("git", ["worktree", "list", "--porcelain"], { cwd: execRoot, encoding: "utf8" });
}
// issues/.scripts/lifecycle/series-discovery.ts
import * as fs4 from "fs";
import * as path4 from "path";
class SeriesInconsistencyError extends Error {
  inconsistency;
  constructor(inconsistencyResult) {
    super(`${inconsistencyResult.reason} ${inconsistencyResult.seriesRoot}: ${inconsistencyResult.message}`);
    this.name = "SeriesInconsistencyError";
    this.inconsistency = inconsistencyResult;
  }
}
function refuseSeriesInconsistency(result) {
  throw new SeriesInconsistencyError(result);
}
function inconsistency(series, seriesRoot, kind, message) {
  return { outcome: "inconsistent", series, seriesRoot, reason: "degraded:series-inconsistent", kind, message };
}
function readSeriesRowsResult(execRoot, series, seriesRoot) {
  const seriesPath = path4.join(execRoot, seriesRoot, "SERIES.md");
  const filePath = `${seriesRoot}/SERIES.md`;
  if (!fs4.existsSync(seriesPath)) {
    return {
      rows: [],
      inconsistency: inconsistency(series, seriesRoot, "missing-index", `Expected series index ${filePath}`)
    };
  }
  const markdown = fs4.readFileSync(seriesPath, "utf8");
  try {
    return { rows: parseSeriesRows(markdown, filePath) };
  } catch (error) {
    if (!(error instanceof Error))
      throw error;
    return { rows: [], inconsistency: inconsistency(series, seriesRoot, "malformed-index", error.message) };
  }
}
function resolveSeriesLeafArtifactResult(execRoot, config, series, leaf) {
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const rowsResult = readSeriesRowsResult(execRoot, series, seriesRoot);
  if (rowsResult.inconsistency !== undefined)
    return rowsResult.inconsistency;
  const rows = rowsResult.rows;
  const row = rows.find((candidate) => candidate.leaf === leaf);
  if (row === undefined)
    return inconsistency(series, seriesRoot, "key-mismatch", `Expected ${series}:${leaf} to appear in SERIES.md`);
  const repoPath = normalizeRepoPath(path4.join(seriesRoot, row.artifact));
  const absolutePath = path4.join(execRoot, repoPath);
  if (!fs4.existsSync(absolutePath))
    return inconsistency(series, seriesRoot, "missing-declared-artifact", `Expected ${series}:${leaf} artifact ${repoPath}`);
  const markerSlug = artifactMarkerSlug(path4.basename(repoPath), fs4.statSync(absolutePath).isDirectory() ? "directory" : "file");
  if (markerSlug === null)
    return inconsistency(series, seriesRoot, "marker-mismatch", `Expected marker artifact for ${series}:${leaf}, got ${repoPath}`);
  const artifact = { leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug };
  if (artifact.leaf !== leaf)
    return inconsistency(series, seriesRoot, "marker-mismatch", `Expected ${series}:${leaf} artifact ${repoPath}, got ${artifact.leaf}`);
  return { outcome: "resolved", seriesRoot, artifact };
}
function discoverSeriesStates(execRoot, config) {
  const issuesRoot = path4.join(execRoot, activeIssuesRoot(config));
  if (!fs4.existsSync(issuesRoot))
    return [];
  return fs4.readdirSync(issuesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path4.join(issuesRoot, entry.name, "state.yaml")).filter((statePath2) => fs4.existsSync(statePath2)).filter((statePath2) => typeof loadYamlMap(fs4.readFileSync(statePath2, "utf8"), normalizeRepoPath(path4.relative(execRoot, statePath2))).series === "string").map((statePath2) => parseSeriesState(fs4.readFileSync(statePath2, "utf8"), normalizeRepoPath(path4.relative(execRoot, statePath2))));
}
// issues/.scripts/lifecycle/repository-discovery.ts
function readIssuePhase(execRoot, slug) {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const stateFilePath = path5.join(controlRoot, issueDir(controlConfig, slug), "state.yaml");
  const stateFileRepoPath = normalizeRepoPath(path5.relative(controlRoot, stateFilePath));
  if (!fs5.existsSync(stateFilePath))
    throw new Error(`Expected issue state ${stateFileRepoPath}`);
  const state = parseIssueState(fs5.readFileSync(stateFilePath, "utf8"), stateFileRepoPath);
  const phase = { target: "issue", slug, phase: state.phase, stateFilePath: stateFileRepoPath };
  return { ...phase, ...issuePhasePostureFields(state), ...reviewRoundsYamlField(state) };
}
function readSeriesLeafPhase(execRoot, series, leaf) {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const stateFilePath = path5.join(controlRoot, seriesDir(controlConfig, series), "state.yaml");
  const stateFileRepoPath = normalizeRepoPath(path5.relative(controlRoot, stateFilePath));
  if (!fs5.existsSync(stateFilePath))
    throw new Error(`Expected series state ${stateFileRepoPath}`);
  const state = parseSeriesState(fs5.readFileSync(stateFilePath, "utf8"), stateFileRepoPath);
  const current = state.leaves[leaf];
  if (current === undefined)
    throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
  const posture = issuePhasePostureFields(current);
  return {
    target: "series",
    series,
    leaf,
    phase: current.phase,
    stateFilePath: stateFileRepoPath,
    ...posture,
    ...reviewRoundsYamlField(current)
  };
}
function parseWorktreePorcelain(execRoot) {
  const raw = readWorktreeList(execRoot);
  const entries = [];
  let current = {};
  for (const line of raw.split(`
`)) {
    if (line.startsWith("worktree ")) {
      current = { path: line.slice("worktree ".length).trim() };
    } else if (line.startsWith("branch ")) {
      current.branch = line.slice("branch ".length).trim();
    } else if (line === "") {
      entries.push(current);
      current = {};
    }
  }
  entries.push(current);
  return entries.filter((entry) => entry.path !== undefined && entry.branch !== undefined);
}
function resolveControlRoot(execRoot, config) {
  const managedRoot = resolveManagedRoot(execRoot, config);
  const candidates = parseWorktreePorcelain(execRoot).filter((entry) => !comparableAbsolutePath(path5.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`));
  if (candidates.length !== 1) {
    throw new Error(`Expected exactly one lifecycle control root ${JSON.stringify({ worktree_root: config.worktree_root, candidates })}`);
  }
  return path5.resolve(candidates[0].path);
}
function resolveManagedRoot(execRoot, config) {
  const execPath = normalizeAbsolutePath(path5.resolve(execRoot));
  const worktreeRoot = normalizeRepoPath(config.worktree_root);
  const worktreeMarker = `/${worktreeRoot}/`;
  const markerIndex = `${execPath}/`.lastIndexOf(worktreeMarker);
  if (markerIndex === -1)
    return normalizeAbsolutePath(path5.resolve(execRoot, config.worktree_root));
  return execPath.slice(0, markerIndex + worktreeMarker.length - 1);
}
function listManagedWorktrees(execRoot, config) {
  const managedRoot = resolveManagedRoot(execRoot, config);
  return parseWorktreePorcelain(execRoot).filter((entry) => comparableAbsolutePath(path5.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`)).filter((entry) => entry.branch.replace("refs/heads/", "").startsWith(config.branch_prefix)).map((entry) => ({
    name: path5.basename(normalizeAbsolutePath(entry.path)),
    path: normalizeRepoPath(path5.relative(execRoot, entry.path)),
    branch: entry.branch.replace("refs/heads/", "")
  }));
}
function resolveManagedWorktree(execRoot, config, name) {
  return listManagedWorktrees(execRoot, config).find((candidate) => candidate.name === name);
}

// issues/.scripts/lifecycle/bootstrap-identity.ts
import * as fs6 from "fs";
import * as path6 from "path";
function discoverSlugIdentityCandidates(controlRoot, config, inputSlug) {
  const lookupSlug = isMarkerSlug(inputSlug) ? markerSlugToLeaf(inputSlug) : inputSlug;
  const standaloneStatePath = path6.join(controlRoot, issueDir(config, lookupSlug), "state.yaml");
  const seriesStates = discoverSeriesStates(controlRoot, config);
  const standaloneIsIssueShaped = fs6.existsSync(standaloneStatePath) && typeof loadYamlMap(fs6.readFileSync(standaloneStatePath, "utf8"), normalizeRepoPath(path6.relative(controlRoot, standaloneStatePath))).slug === "string";
  return {
    inputSlug,
    lookupSlug,
    standaloneStatePath,
    seriesRootMatch: seriesStates.some((seriesState) => seriesState.series === lookupSlug),
    lifecycle: [
      ...standaloneIsIssueShaped ? [{ target: "issue", slug: lookupSlug }] : [],
      ...seriesStates.filter((seriesState) => seriesState.leaves[lookupSlug] !== undefined).map((seriesState) => ({ target: "series", series: seriesState.series, leaf: lookupSlug }))
    ]
  };
}
function renderSlugIdentityRefusal(controlRoot, config, candidates, count) {
  const inputNote = candidates.inputSlug === candidates.lookupSlug ? "" : ` (input ${candidates.inputSlug})`;
  if (count === 0) {
    if (candidates.seriesRootMatch) {
      return `Series root ${candidates.lookupSlug}${inputNote} is a consult container, not a pair target`;
    }
    return `Expected ${candidates.lookupSlug}${inputNote} at ${normalizeRepoPath(path6.relative(controlRoot, candidates.standaloneStatePath))} or as a leaf in a series state under ${normalizeRepoPath(activeIssuesRoot(config))}`;
  }
  const retryCommands = candidates.lifecycle.map((candidate) => candidate.target === "issue" ? `phase issue ${candidate.slug}` : `phase series ${candidate.series} ${candidate.leaf}`).join(", ");
  return `Expected exactly one candidate for ${candidates.lookupSlug}${inputNote}, got ${count}; retry with ${retryCommands}`;
}
function resolveLifecycleCandidate(execRoot, candidates) {
  const candidate = candidates.lifecycle[0];
  return candidate.target === "issue" ? readIssuePhase(execRoot, candidate.slug) : readSeriesLeafPhase(execRoot, candidate.series, candidate.leaf);
}

// issues/.scripts/lifecycle/run-status-boundaries.ts
function resolveSlug(execRoot, slug) {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const controlConfig = readConfig(controlRoot);
  const candidates = discoverSlugIdentityCandidates(controlRoot, controlConfig, slug);
  if (candidates.lifecycle.length !== 1)
    throw new Error(renderSlugIdentityRefusal(controlRoot, controlConfig, candidates, candidates.lifecycle.length));
  return resolveLifecycleCandidate(execRoot, candidates);
}
class RunStatusContentError extends Error {
  diagnostic;
  constructor(diagnostic) {
    super(diagnostic.message);
    this.diagnostic = diagnostic;
  }
}
function runStatusDiagnosticBase(runStatusFilePath, context) {
  return {
    runStatusFilePath,
    stateFilePath: context.stateFilePath,
    phase: context.phase
  };
}
function throwRunStatusContentError(...[runStatusFilePath, context, field, message, observed, allowed]) {
  throw new RunStatusContentError({
    ...runStatusDiagnosticBase(runStatusFilePath, context),
    field,
    message,
    ...observed === undefined ? {} : { observed },
    ...allowed === undefined ? {} : { allowed }
  });
}
function adaptRunStatusContent(runStatusFilePath, context, operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusContentError(runStatusFilePath, context, error.field, error.message, error.observed, error.allowed);
    }
    throw error;
  }
}
function runStatusAsMap(value, field, runStatusFilePath, context) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asMap(value, field));
}
function assertRunStatusExactKeys(...[record, allowedKeys, field, runStatusFilePath, context]) {
  adaptRunStatusContent(runStatusFilePath, context, () => assertExactKeys(record, allowedKeys, field));
}
function runStatusString(value, field, runStatusFilePath, context) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asString(value, field));
}
function runStatusClosedString(...[value, field, allowedValues, runStatusFilePath, context]) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asClosedString(value, field, allowedValues));
}
function runStatusRecordValue(...[key, value, field, runStatusFilePath, context]) {
  return runStatusClosedString(value, field, RUN_STATUS_RECORD_VALUE_OPTIONS[key], runStatusFilePath, context);
}
function runStatusBlockText(value, field, runStatusFilePath, context) {
  const text = runStatusString(value, field, runStatusFilePath, context);
  if (text.trim().length === 0) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be non-empty after trimming`, text);
  }
  if ([...text].length > RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to contain at most ${RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS} Unicode code points`, text);
  }
  return text;
}
function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function isRfc3339Timestamp(value) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
}
function runStatusBlockId(value, field, runStatusFilePath, context) {
  const blockId = runStatusString(value, field, runStatusFilePath, context);
  if (!isUuid(blockId)) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be a UUID`, blockId);
  }
  return blockId;
}
function runStatusBlockTimestamp(value, field, runStatusFilePath, context) {
  const recordedAt = runStatusString(value, field, runStatusFilePath, context);
  if (!isRfc3339Timestamp(recordedAt)) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be an RFC3339 timestamp`, recordedAt);
  }
  return recordedAt;
}
function runStatusBlockClosedString(...[value, field, allowedValues, runStatusFilePath, context]) {
  return runStatusClosedString(value, field, allowedValues, runStatusFilePath, context);
}
function runStatusBlockSourceStep(value, field, runStatusFilePath, context) {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_SOURCE_STEPS, runStatusFilePath, context);
}
function runStatusBlockRouteTarget(value, field, runStatusFilePath, context) {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_ROUTE_TARGETS, runStatusFilePath, context);
}
var RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS = [
  "resume-source",
  "house-rule-debt",
  "environmental-preflight-cleared",
  "prior-packet-fence-exempted"
];
function runStatusBlockResumeStepsForAction(opened, resolutionAction, mode) {
  if (RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS.includes(resolutionAction)) {
    return [opened.source_step];
  }
  if (resolutionAction === "implementation-plan-amended" && mode === "replay") {
    return ["implementation.synthesize", "fidelity.audit"];
  }
  return ["implementation.synthesize"];
}
function assertRunStatusBlockResolution(...[opened, resolved, field, runStatusFilePath, context, mode]) {
  if (resolved.slot !== opened.slot) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.slot`, `Expected ${field}.slot to match the opening slot`, resolved.slot, [opened.slot]);
  }
  if (mode === "record" && opened.route.kind === "environmental" && resolved.resolution_action !== "environmental-preflight-cleared") {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resolution_action`, `Expected ${field}.resolution_action to close an environmental block through the preflight verb`, resolved.resolution_action, ["environmental-preflight-cleared"]);
  }
  if (mode === "record" && opened.route.kind !== "environmental" && resolved.resolution_action === "environmental-preflight-cleared") {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resolution_action`, `Expected ${field}.resolution_action to reserve environmental-preflight-cleared for environmental blocks`, resolved.resolution_action, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => action !== "environmental-preflight-cleared"));
  }
  const expectedResumeSteps = runStatusBlockResumeStepsForAction(opened, resolved.resolution_action, mode);
  if (!expectedResumeSteps.includes(resolved.resume_step)) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resume_step`, `Expected ${field}.resume_step to match the recovery successor matrix`, resolved.resume_step, expectedResumeSteps);
  }
}

// issues/.scripts/lifecycle/run-status-verdict/run-status-block-probe-codec.ts
function runStatusBlockSeconds(value, field, runStatusFilePath, context) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0)
    return value;
  return throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be a non-negative number of seconds`, value);
}
function parseRunStatusBlockProbe(value, field, runStatusFilePath, context) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["duration_seconds", "cutoff_seconds"], field, runStatusFilePath, context);
  return {
    duration_seconds: runStatusBlockSeconds(record.duration_seconds, `${field}.duration_seconds`, runStatusFilePath, context),
    cutoff_seconds: runStatusBlockSeconds(record.cutoff_seconds, `${field}.cutoff_seconds`, runStatusFilePath, context)
  };
}

// issues/.scripts/lifecycle/run-status-verdict/run-status-ledger-codec.ts
function reduceRunStatusBlockLedger(events, onError) {
  const openedById = new Map;
  const unresolvedById = new Set;
  let latestAmendmentRecovery;
  for (const [eventIndex, event] of events.entries()) {
    const field = `${eventIndex}`;
    if (event.event === "opened") {
      if (openedById.has(event.block_id)) {
        onError(field, "Duplicate block_id in blocked ledger", event.block_id);
      }
      openedById.set(event.block_id, event);
      unresolvedById.add(event.block_id);
      continue;
    }
    const opened = openedById.get(event.block_id);
    if (opened === undefined) {
      onError(field, "Resolved block event requires a prior opening", event.block_id);
    }
    if (!unresolvedById.has(event.block_id)) {
      onError(field, "Resolved block event cannot resolve the same block twice", event.block_id);
    }
    unresolvedById.delete(event.block_id);
    if (!RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS.includes(event.resolution_action)) {
      latestAmendmentRecovery = { opened, resolved: event };
    }
  }
  return {
    openedById,
    unresolvedOpenedEvents: events.filter((event) => event.event === "opened" && unresolvedById.has(event.block_id)),
    ...latestAmendmentRecovery === undefined ? {} : { latestAmendmentRecovery }
  };
}
function parseRunStatusBlockRouteForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  const kind = runStatusBlockClosedString(record.kind, `${field}.kind`, vocabulary.routeKinds, runStatusFilePath, context);
  if (kind === "operator-decision") {
    assertRunStatusExactKeys(record, ["kind", "necessity"], field, runStatusFilePath, context);
    return { kind, necessity: runStatusBlockText(record.necessity, `${field}.necessity`, runStatusFilePath, context) };
  }
  if (kind === "pre-existing-quality-failure") {
    assertRunStatusExactKeys(record, ["kind"], field, runStatusFilePath, context);
    return { kind };
  }
  if (kind === "environmental") {
    assertRunStatusExactKeys(record, ["kind", "wall", "failing_check", "probe"], field, runStatusFilePath, context);
    return {
      kind,
      wall: runStatusBlockText(record.wall, `${field}.wall`, runStatusFilePath, context),
      failing_check: runStatusBlockText(record.failing_check, `${field}.failing_check`, runStatusFilePath, context),
      ...record.probe === undefined ? {} : { probe: parseRunStatusBlockProbe(record.probe, `${field}.probe`, runStatusFilePath, context) }
    };
  }
  assertRunStatusExactKeys(record, ["kind", "route_target"], field, runStatusFilePath, context);
  return {
    kind,
    route_target: runStatusBlockRouteTarget(record.route_target, `${field}.route_target`, runStatusFilePath, context)
  };
}
function parseOpenedRunStatusBlockEventForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["event", "block_id", "source_step", "slot", "recorded_at", "blocking_clause", "evidence", "route"], field, runStatusFilePath, context);
  return {
    event: "opened",
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    source_step: runStatusBlockSourceStep(record.source_step, `${field}.source_step`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    blocking_clause: runStatusBlockText(record.blocking_clause, `${field}.blocking_clause`, runStatusFilePath, context),
    evidence: runStatusBlockText(record.evidence, `${field}.evidence`, runStatusFilePath, context),
    route: parseRunStatusBlockRouteForJudge(record.route, `${field}.route`, vocabulary, runStatusFilePath, context)
  };
}
function parseResolvedRunStatusBlockEventForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["event", "block_id", "slot", "recorded_at", "resolution_action", "resume_step"], field, runStatusFilePath, context);
  return {
    event: "resolved",
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    resolution_action: runStatusBlockClosedString(record.resolution_action, `${field}.resolution_action`, vocabulary.resolutionActions, runStatusFilePath, context),
    resume_step: runStatusBlockClosedString(record.resume_step, `${field}.resume_step`, [...RUN_STATUS_BLOCK_SOURCE_STEPS, ...RUN_STATUS_BLOCK_RECOVERY_STEPS], runStatusFilePath, context)
  };
}
function parseRunStatusBlockedLedgerForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["events"], field, runStatusFilePath, context);
  if (!Array.isArray(record.events)) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.events`, `Expected ${field}.events to be an array`, record.events);
  }
  const events = record.events.map((entry, eventIndex) => {
    const eventField = `${field}.events.${eventIndex}`;
    const eventRecord = runStatusAsMap(entry, eventField, runStatusFilePath, context);
    const eventName = runStatusClosedString(eventRecord.event, `${eventField}.event`, ["opened", "resolved"], runStatusFilePath, context);
    return eventName === "opened" ? parseOpenedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context) : parseResolvedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context);
  });
  const reduction = reduceRunStatusBlockLedger(events, (eventIndex, message, observed, allowed) => throwRunStatusContentError(runStatusFilePath, context, `${field}.events.${eventIndex}`, message, observed, allowed));
  for (const [eventIndex, event] of events.entries()) {
    if (event.event === "resolved") {
      const opened = reduction.openedById.get(event.block_id);
      if (opened === undefined)
        throw new Error(`Missing opened block event for ${event.block_id}`);
      assertRunStatusBlockResolution(opened, event, `${field}.events.${eventIndex}`, runStatusFilePath, context, "replay");
    }
  }
  return { events };
}
function parseRunStatusOptionallyBlockedRecordsForJudge(...[value, field, allowed, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, [...allowed.keys, "blocked"], field, runStatusFilePath, context);
  return {
    ...allowed.keys.reduce((records, key) => {
      const entry = record[key];
      return entry === undefined ? records : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
    }, {}),
    ...record.blocked === undefined ? {} : {
      blocked: parseRunStatusBlockedLedgerForJudge(record.blocked, `${field}.blocked`, allowed.blockVocabulary, runStatusFilePath, context)
    }
  };
}
function widenedRunStatusRecordsParserForJudge(blockVocabulary) {
  return (value, field, runStatusFilePath, context) => parseRunStatusOptionallyBlockedRecordsForJudge(value, field, { keys: RUN_STATUS_RECORD_KEYS, blockVocabulary }, runStatusFilePath, context);
}
var parseRunStatusV7RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V7);
var parseRunStatusV8RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V8);
var parseRunStatusV9RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V9);
// issues/.scripts/lifecycle/run-status-verdict/run-status-verdict-policy.ts
var RECOVERY_PHASES = new Set(["I-ready", "C-ready", "C-fix"]);
var RECOVERY_ONLY_STEPS = new Set([
  "implementation.synthesize",
  "fidelity.audit",
  "fidelity.repair",
  "fidelity.operator-direction"
]);
// issues/.scripts/lifecycle/merge-status-effects.ts
function runCommitContainmentCommand(command) {
  return runSpawnSync(command[0], command.slice(1), { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

// issues/.scripts/lifecycle/merge-status-reconciliation.ts
function classifyCommitContainment(request) {
  const command = [
    "git",
    "-C",
    request.controlRoot,
    "merge-base",
    "--is-ancestor",
    request.candidate,
    request.descendant
  ];
  const result = runCommitContainmentCommand(command);
  const base = {
    command,
    candidate: request.candidate,
    descendant: request.descendant,
    target: request.target,
    controlRoot: request.controlRoot,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  };
  if (result.status === 0)
    return { ...base, outcome: "contained", status: 0, signal: null };
  if (result.status === 1)
    return { ...base, outcome: "not-contained", status: 1, signal: null };
  return { ...base, outcome: "command-error" };
}

// issues/.scripts/lifecycle/token-ledger-model.ts
var TOKEN_LEDGER_PROTOCOL_V1 = "token-ledger/v1";

// issues/.scripts/lifecycle/token-ledger-codec.ts
var USAGE_YAML_KEYS = {
  inputTokens: "input_tokens",
  cacheReadTokens: "cache_read_tokens",
  cacheCreationTokens: "cache_creation_tokens",
  outputTokens: "output_tokens"
};
var ROW_V3_KEYS = ["risk_response", "cost_usd"];
var ROW_V4_KEYS = ["outcome"];
var ROW_KEYS = [
  "step",
  "slot",
  "runtime",
  "model",
  "context_tokens",
  ...Object.values(USAGE_YAML_KEYS),
  ...ROW_V3_KEYS,
  ...ROW_V4_KEYS,
  "dispatched_at",
  "verified_at"
];
function tokenLedgerHeader(protocol) {
  return `protocol: ${protocol}
rows:
`;
}
var TOKEN_LEDGER_HEADER = tokenLedgerHeader(TOKEN_LEDGER_PROTOCOL_V1);
var TOKEN_LEDGER_EMPTY_DOCUMENT = `protocol: ${TOKEN_LEDGER_PROTOCOL_V1}
rows: []
`;

// issues/.scripts/lifecycle/token-ledger-aggregate-codec.ts
var TOTALS_KEYS = ["dispatches", "context_tokens", ...Object.values(USAGE_YAML_KEYS)];
// issues/.scripts/lifecycle/boundary-error.ts
class BoundaryParseError extends Error {
  boundary;
  source;
  constructor(boundary, source, message) {
    super(`${boundary} boundary error at ${source}: ${message}`);
    this.name = "BoundaryParseError";
    this.boundary = boundary;
    this.source = source;
  }
}

// issues/.scripts/task-recovery/recovery-model.ts
function taskRecoveryCommits(request) {
  const baseCommit = request.existingBaseCommit ?? request.observedHead;
  return baseCommit === request.observedHead ? { baseCommit } : { baseCommit, headCommit: request.observedHead };
}

// issues/.scripts/verification/verification-model.ts
var VERIFICATION_LEDGER_PROTOCOL = "verification-ledger/v2";
var VERIFICATION_MEMO_LEDGER_PROTOCOL = "verification-ledger/v3";
var VERIFICATION_LEDGER_PROTOCOLS = [VERIFICATION_LEDGER_PROTOCOL, VERIFICATION_MEMO_LEDGER_PROTOCOL];
var HIGHEST_VERIFICATION_LEDGER_VERSION = 3;
var VERIFICATION_DIRECTORY = "issues/run/verification";
var VERIFICATION_LEDGER_EXTENSION = ".json";
var VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;
var VERIFICATION_TIERS = ["focused", "affected", "full"];
var VERIFICATION_FRESHNESS_STATES = ["fresh", "stale"];
var VERIFICATION_STALE_REASONS = [
  "diff-fingerprint-changed",
  "plan-requirements-changed",
  "generated-payload-changed",
  "environment-changed",
  "command-definition-changed",
  "coverage-challenged"
];
var FULL_SUITE_RERUN_REASONS = [
  "environment-changed",
  "prior-output-incomplete",
  "reviewer-requested-reproduction",
  "flake-confirmation",
  "command-definition-changed",
  "diff-changed"
];
var VERIFICATION_REQUIREMENT_SOURCES = ["full-gate", "plan", "risk"];
var ADVISORY_FINDING_ID_PATTERN = /^AQ-[A-Z][A-Z0-9]*-\d{2,}$/;
function verificationLedgerProtocol(ledger) {
  return ledger.certificates.some((certificate) => certificate.coverageHash !== undefined || certificate.revisionFingerprint !== undefined) ? VERIFICATION_MEMO_LEDGER_PROTOCOL : VERIFICATION_LEDGER_PROTOCOL;
}
function assertVerificationCoverage(entry) {
  if (entry.tier === "full" && entry.coveredPaths.length !== 0)
    throw new Error("A full-tier verification entry covers the repository and declares no covered paths");
  if (entry.tier !== "full" && entry.coveredPaths.length === 0)
    throw new Error(`A ${entry.tier}-tier verification entry must declare the paths its command exercises`);
}
function verificationLedger(request) {
  const { revision } = request;
  const commits = taskRecoveryCommits({
    ...request.existingBaseCommit === undefined ? {} : { existingBaseCommit: request.existingBaseCommit },
    observedHead: revision.observedHead
  });
  return {
    protocol: VERIFICATION_LEDGER_PROTOCOL,
    targetKey: request.targetKey,
    ...commits,
    diffFingerprint: revision.diffFingerprint,
    planHash: revision.planHash,
    ...revision.payloadHash === undefined ? {} : { payloadHash: revision.payloadHash },
    changedFiles: revision.changedFiles,
    requirements: [],
    certificates: []
  };
}
function verificationTargetSegment(targetKey) {
  if (targetKey.length === 0)
    throw new Error("Verification target key must be a non-empty string");
  return encodeURIComponent(targetKey);
}
function verificationLedgerRepoPath(targetKey) {
  return `${VERIFICATION_DIRECTORY}/${verificationTargetSegment(targetKey)}/${VERIFICATION_LEDGER_FILE_NAME}`;
}
function verificationLegacyLedgerFileName(targetKey) {
  return `${verificationTargetSegment(targetKey)}${VERIFICATION_LEDGER_EXTENSION}`;
}

// issues/.scripts/verification/verification-requirements.ts
var VERIFICATION_RESET_VERB = "verification.ts reset";
var REQUIREMENT_ID_PATTERN = /^R-(\d{2,})$/;
var FULL_GATE_REQUIREMENT_ID = "R-00";
function assertVerificationRequirementId(id) {
  if (!REQUIREMENT_ID_PATTERN.test(id))
    throw new Error(`Verification requirement id ${JSON.stringify(id)} is malformed`);
  return id;
}

// issues/.scripts/verification/verification-codec.ts
var LEDGER_KEYS = [
  "protocol",
  "targetKey",
  "baseCommit",
  "headCommit",
  "diffFingerprint",
  "planHash",
  "payloadHash",
  "changedFiles",
  "requirements",
  "certificates",
  "qualitySelfCheck"
];
var REQUIREMENT_KEYS = ["id", "command", "cwd", "tier", "source", "coveredPaths", "riskCritical"];
var ENTRY_KEYS = [
  "id",
  "requirementId",
  "command",
  "cwd",
  "tier",
  "purpose",
  "checklistIds",
  "coveredPaths",
  "startedAt",
  "completedAt",
  "exitCode",
  "outputDigest",
  "outputPath",
  "environmentFingerprint",
  "commandDigest",
  "rerunReason",
  "coverageHash",
  "revisionFingerprint",
  "freshness",
  "staleReason"
];
var SELF_CHECK_KEYS = ["standardHash", "measuredAt", "evidencePath", "findingIds"];
var CHANGED_FILE_KEYS = ["path", "contentHash"];
function fail(source, message) {
  throw new BoundaryParseError("verification-ledger", source, message);
}
function objectAt(value, source, allowed) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    fail(source, "expected an object");
  const record = value;
  const unexpected = Object.keys(record).filter((key) => !allowed.includes(key)).sort();
  if (unexpected.length !== 0)
    fail(source, `unexpected fields ${JSON.stringify(unexpected)}`);
  return record;
}
function text(record, key, source) {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0)
    fail(`${source}.${key}`, "expected a non-empty string");
  return value;
}
function optional(record, key, source) {
  return record[key] === undefined ? undefined : text(record, key, source);
}
function member(candidate, allowed, source) {
  const match = allowed.find((option) => option === candidate);
  if (match === undefined)
    fail(source, `expected one of ${allowed.join(", ")}`);
  return match;
}
function strings(record, key, source) {
  const value = record[key];
  if (!Array.isArray(value))
    fail(`${source}.${key}`, "expected an array of strings");
  return value.map((entry, index) => {
    if (typeof entry !== "string" || entry.length === 0)
      fail(`${source}.${key}[${index}]`, "expected a non-empty string");
    return entry;
  });
}
function array(record, key, source) {
  const value = record[key];
  if (!Array.isArray(value))
    fail(`${source}.${key}`, "expected an array");
  return value;
}
function exitCode(record, source) {
  const value = record.exitCode;
  if (typeof value !== "number" || !Number.isInteger(value))
    fail(`${source}.exitCode`, "expected an integer");
  return value;
}
function parseChangedFile(value, source) {
  const record = objectAt(value, source, CHANGED_FILE_KEYS);
  return { path: text(record, "path", source), contentHash: text(record, "contentHash", source) };
}
function parseFreshness(record, source) {
  const freshness = member(text(record, "freshness", source), VERIFICATION_FRESHNESS_STATES, `${source}.freshness`);
  const declared = optional(record, "staleReason", source);
  if (freshness === "fresh") {
    if (declared !== undefined)
      fail(`${source}.staleReason`, "a fresh entry states no stale reason");
    return { freshness };
  }
  if (declared === undefined)
    fail(`${source}.staleReason`, "a stale entry states why it went stale");
  return { freshness, staleReason: member(declared, VERIFICATION_STALE_REASONS, `${source}.staleReason`) };
}
function boolean(record, key, source) {
  const value = record[key];
  if (value === undefined)
    return;
  if (typeof value !== "boolean")
    fail(`${source}.${key}`, "expected a boolean");
  return value;
}
function parseRequirement(value, source) {
  const record = objectAt(value, source, REQUIREMENT_KEYS);
  const tier = member(text(record, "tier", source), VERIFICATION_TIERS, `${source}.tier`);
  const coveredPaths = strings(record, "coveredPaths", source);
  assertVerificationCoverage({ tier, coveredPaths });
  const source_ = member(text(record, "source", source), VERIFICATION_REQUIREMENT_SOURCES, `${source}.source`);
  if (source_ === "full-gate")
    fail(`${source}.source`, "the full-gate requirement is implicit and never stored");
  const riskCritical = boolean(record, "riskCritical", source);
  return {
    id: assertVerificationRequirementId(text(record, "id", source)),
    command: text(record, "command", source),
    cwd: text(record, "cwd", source),
    tier,
    source: source_,
    coveredPaths,
    ...riskCritical === undefined ? {} : { riskCritical }
  };
}
function parseEntry(value, source) {
  const record = objectAt(value, source, ENTRY_KEYS);
  const tier = member(text(record, "tier", source), VERIFICATION_TIERS, `${source}.tier`);
  const coveredPaths = strings(record, "coveredPaths", source);
  assertVerificationCoverage({ tier, coveredPaths });
  const rerunReason = optional(record, "rerunReason", source);
  const requirementId = optional(record, "requirementId", source);
  return {
    id: text(record, "id", source),
    ...requirementId === undefined ? {} : { requirementId: assertVerificationRequirementId(requirementId) },
    command: text(record, "command", source),
    cwd: text(record, "cwd", source),
    tier,
    purpose: text(record, "purpose", source),
    checklistIds: strings(record, "checklistIds", source),
    coveredPaths,
    startedAt: text(record, "startedAt", source),
    completedAt: text(record, "completedAt", source),
    exitCode: exitCode(record, source),
    outputDigest: text(record, "outputDigest", source),
    ...optionalField(record, "outputPath", source),
    ...optionalField(record, "environmentFingerprint", source),
    ...optionalField(record, "commandDigest", source),
    ...rerunReason === undefined ? {} : { rerunReason: member(rerunReason, FULL_SUITE_RERUN_REASONS, `${source}.rerunReason`) },
    ...optionalField(record, "coverageHash", source),
    ...optionalField(record, "revisionFingerprint", source),
    ...parseFreshness(record, source)
  };
}
function optionalField(record, key, source) {
  const value = optional(record, key, source);
  return value === undefined ? {} : { [key]: value };
}
function parseQualitySelfCheck(value, source) {
  const record = objectAt(value, source, SELF_CHECK_KEYS);
  const findingIds = strings(record, "findingIds", source);
  const malformed = findingIds.filter((id) => !ADVISORY_FINDING_ID_PATTERN.test(id));
  if (malformed.length !== 0)
    fail(`${source}.findingIds`, `expected AQ-<DIMENSION>-<NN> ids, got ${JSON.stringify(malformed)}`);
  return {
    standardHash: text(record, "standardHash", source),
    measuredAt: text(record, "measuredAt", source),
    evidencePath: text(record, "evidencePath", source),
    findingIds
  };
}
var LEDGER_VERSION_PATTERN = /^verification-ledger\/v(\d+)$/;
function assertLedgerProtocol(declared, source) {
  const known = VERIFICATION_LEDGER_PROTOCOLS.find((protocol) => protocol === declared);
  if (known !== undefined)
    return known;
  const version = typeof declared === "string" ? LEDGER_VERSION_PATTERN.exec(declared) : null;
  if (version !== null && Number(version[1]) > HIGHEST_VERIFICATION_LEDGER_VERSION)
    fail(`${source}.protocol`, `unsupported-future ${JSON.stringify(declared)}; this reader knows up to ${VERIFICATION_MEMO_LEDGER_PROTOCOL}, so redeploy it rather than treating the store as malformed`);
  return fail(`${source}.protocol`, `expected one of ${VERIFICATION_LEDGER_PROTOCOLS.join(", ")}; archive and restart this store with \`${VERIFICATION_RESET_VERB} <target>\``);
}
function assertCertificateInvariants(request) {
  const { certificates, source } = request;
  const ids = certificates.map((certificate) => certificate.id);
  if (new Set(ids).size !== ids.length)
    fail(`${source}.certificates`, "contains duplicate certificate ids");
  const invalidFullGate = certificates.some((certificate) => certificate.tier === "full" && certificate.requirementId !== FULL_GATE_REQUIREMENT_ID || certificate.tier !== "full" && certificate.requirementId === FULL_GATE_REQUIREMENT_ID);
  if (invalidFullGate)
    fail(`${source}.certificates`, `full-tier certificates must answer ${FULL_GATE_REQUIREMENT_ID}, and only full-tier certificates may answer it`);
  const dangling = certificates.map((certificate) => certificate.requirementId).filter((id) => id !== undefined && id !== FULL_GATE_REQUIREMENT_ID && !request.requirementIds.includes(id));
  if (dangling.length !== 0)
    fail(`${source}.certificates`, `cites unregistered requirement ids ${JSON.stringify([...new Set(dangling)])}`);
  const memoKeyed = certificates.some((certificate) => certificate.coverageHash !== undefined || certificate.revisionFingerprint !== undefined);
  if (request.declared === VERIFICATION_LEDGER_PROTOCOL && memoKeyed)
    fail(`${source}.certificates`, `coverageHash and revisionFingerprint are ${VERIFICATION_MEMO_LEDGER_PROTOCOL} keys and cannot appear under ${VERIFICATION_LEDGER_PROTOCOL}`);
}
function parseVerificationLedger(raw, source) {
  const parsed = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    fail(source, "expected an object");
  const declared = assertLedgerProtocol(parsed.protocol, source);
  const record = objectAt(parsed, source, LEDGER_KEYS);
  const requirements = array(record, "requirements", source).map((requirement, index) => parseRequirement(requirement, `${source}.requirements[${index}]`));
  const requirementIds = requirements.map((requirement) => requirement.id);
  if (new Set(requirementIds).size !== requirementIds.length)
    fail(`${source}.requirements`, "contains duplicate requirement ids");
  const certificates = array(record, "certificates", source).map((entry, index) => parseEntry(entry, `${source}.certificates[${index}]`));
  assertCertificateInvariants({ certificates, requirementIds, declared, source });
  return {
    protocol: verificationLedgerProtocol({ certificates }),
    targetKey: text(record, "targetKey", source),
    baseCommit: text(record, "baseCommit", source),
    ...optionalField(record, "headCommit", source),
    diffFingerprint: text(record, "diffFingerprint", source),
    planHash: text(record, "planHash", source),
    ...optionalField(record, "payloadHash", source),
    changedFiles: array(record, "changedFiles", source).map((file, index) => parseChangedFile(file, `${source}.changedFiles[${index}]`)),
    requirements,
    certificates,
    ...record.qualitySelfCheck === undefined ? {} : { qualitySelfCheck: parseQualitySelfCheck(record.qualitySelfCheck, `${source}.qualitySelfCheck`) }
  };
}
// issues/.scripts/task-recovery/recovery-fingerprint.ts
import { createHash } from "crypto";
import * as fs7 from "fs";
import * as path7 from "path";

// issues/.scripts/task-recovery/recovery-effects.ts
function readRecoveryGitText(worktreePath, args) {
  return runExecFileSync("git", ["-C", worktreePath, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
}
function runRecoveryGitOutput(cwd, args) {
  return runSpawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
}

// issues/.scripts/task-recovery/recovery-fingerprint.ts
var DIFF_FINGERPRINT_ALGORITHM = "sha256";
var ABSENT_CONTENT_DIGEST = "absent";
var NUL = String.fromCharCode(0);
function contentDigest(bytes) {
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(bytes).digest("hex")}`;
}
function diffFingerprint(digests) {
  const canonical = JSON.stringify([...digests].sort((left, right) => left.path.localeCompare(right.path)).map((digest) => [digest.path, digest.contentHash]));
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(canonical, "utf8").digest("hex")}`;
}
function observeChangedFiles(request) {
  return [...new Set(request.effects.listChangedPaths(request.worktreePath))].sort((left, right) => left.localeCompare(right)).map((repoPath) => {
    const bytes = request.effects.readFileBytes(path7.join(request.worktreePath, repoPath));
    return { path: repoPath, contentHash: bytes === undefined ? ABSENT_CONTENT_DIGEST : contentDigest(bytes) };
  });
}
function gitText(worktreePath, args) {
  return readRecoveryGitText(worktreePath, args);
}
function nulSeparated(raw) {
  return raw.split(NUL).filter((entry) => entry.length > 0);
}
function gitOutput(cwd, args) {
  const command = ["-C", cwd, ...args];
  const result = runRecoveryGitOutput(cwd, args);
  if (result.status !== 0) {
    throw new Error(`Git command failed: git ${command.join(" ")}; status ${String(result.status)}; stderr ${JSON.stringify(result.stderr)}`);
  }
  return result.stdout;
}
function observeBaseChangedFiles(request) {
  const baseCommit = gitOutput(request.controlRoot, ["merge-base", "HEAD", request.headCommit]).trim();
  const changedPaths = [
    ...nulSeparated(gitOutput(request.worktreePath, ["diff", "--name-only", "-z", baseCommit, "--"])),
    ...nulSeparated(gitOutput(request.worktreePath, ["ls-files", "-z", "--others", "--exclude-standard"]))
  ];
  return {
    baseCommit,
    digests: observeChangedFiles({
      worktreePath: request.worktreePath,
      effects: { ...nodeRecoveryEvidenceEffects, listChangedPaths: () => changedPaths }
    })
  };
}
var nodeRecoveryEvidenceEffects = {
  listChangedPaths: (worktreePath) => [
    ...nulSeparated(gitText(worktreePath, ["diff", "--name-only", "-z", "HEAD", "--"])),
    ...nulSeparated(gitText(worktreePath, ["ls-files", "-z", "--others", "--exclude-standard"]))
  ],
  readFileBytes: (filePath) => fs7.existsSync(filePath) ? fs7.readFileSync(filePath) : undefined,
  headCommit: (worktreePath) => {
    const head = gitText(worktreePath, ["rev-parse", "HEAD"]).trim();
    if (!/^[0-9a-f]{40}$/i.test(head))
      throw new BoundaryParseError("task-recovery", "git rev-parse HEAD", `invalid HEAD ${JSON.stringify(head)}`);
    return head;
  },
  now: () => new Date().toISOString()
};

// issues/.scripts/quality/maintainer-gate.ts
import * as path8 from "path";

// issues/.scripts/quality/quality-contract.ts
var QUALITY_MAINTAINER_FORMAT_PATHS = ["docs", "issues/config.yaml", "README.md"];
var QUALITY_MAINTAINER_DOCS_PATHS = ["skills/init-issues/scripts/doc-budget-lint.ts"];
var QUALITY_MAINTAINER_SELF_TEST_PATHS = [
  "issues/.scripts/assert-dependency-cruiser-analysis.ts",
  "issues/.scripts/assert-jscpd-analysis.ts",
  "issues/.scripts/auto-commit-if-dirty.ts",
  "issues/.scripts/format-staged-check.ts",
  "issues/.scripts/merge-branch.ts",
  "issues/.scripts/prune-worktree.ts",
  "herdr/plugin.ts",
  "skills/consult-issue/scripts/derive-series-markers.ts",
  "skills/init-issues/scripts/sync-payload.ts",
  "skills/init-issues/scripts/doc-budget-lint.ts"
];
var QUALITY_MAINTAINER_BUILD_PATHS = [
  "herdr/plugin.ts",
  "skills/consult-issue/scripts/derive-series-markers.ts",
  "skills/init-issues/scripts/sync-payload.ts",
  "skills/init-issues/scripts/doc-budget-lint.ts"
];
var QUALITY_PRETTIER_ARGS = ["--print-width", "120", "--single-quote", "--trailing-comma", "none"];

// issues/.scripts/quality/maintainer-gate.ts
var MAINTAINER_STEP_DEFINITIONS = {
  format: {
    paths: QUALITY_MAINTAINER_FORMAT_PATHS,
    shape: "single",
    command: (targets, scriptsDir) => ({
      operation: path8.join(scriptsDir, "node_modules", ".bin", "prettier"),
      args: [...QUALITY_PRETTIER_ARGS, "--check", ...targets]
    })
  },
  docs: {
    paths: QUALITY_MAINTAINER_DOCS_PATHS,
    shape: "per-target",
    command: (targets) => ({ operation: "bun", args: ["--no-install", ...targets] })
  },
  "self-test": {
    paths: QUALITY_MAINTAINER_SELF_TEST_PATHS,
    shape: "per-target",
    command: (targets) => ({ operation: "bun", args: ["--no-install", ...targets, "--self-test"] })
  },
  build: {
    paths: QUALITY_MAINTAINER_BUILD_PATHS,
    shape: "single",
    command: (targets) => ({
      operation: "bun",
      args: ["build", ...targets, "--target", "bun", "--outdir", "issues/run/quality/maintainer-build"]
    })
  }
};
var MAINTAINER_STEP_NAMES = Object.keys(MAINTAINER_STEP_DEFINITIONS);
// issues/.scripts/lifecycle/execution-packet-store.ts
var IMPLEMENTER_CHILD_TASK_HEADER = [
  "You are an implementer child executing exactly one execution packet.",
  "",
  "- Edit, create, or delete only canonical paths that the packet Checklist explicitly instructs you to modify. Ground first and Acceptance paths are read/execute context, not edit authority; Constraints only narrow or forbid. `issues/config.yaml` and `docs/` are legal only when the Checklist explicitly requires modifying them; unnamed paths are forbidden.",
  "- Never edit generated `skills/init-issues/payload/`, `issues/worktrees/`, `node_modules/`, dependency manifests or lockfiles, or dependency directories. Add no dependency.",
  "- Do nothing outside this packet, and never revert a previous packet\u2019s accepted work.",
  "- Exception: paths this packet lists as `Fence-exempt prior-packet paths` may be edited when a required gate or Acceptance command mandates repairing them; repair only \u2014 reverting or removing accepted work remains forbidden.",
  "- Do not stage or commit. Staging or committing is a scope failure.",
  "- On any ambiguity, stop and report it. Never guess.",
  "- Your diff is the only evidence that counts. Your summary is not read as proof of anything."
].join(`
`);

// issues/.scripts/lifecycle/lifecycle-repository.ts
function resolveIssueArtifactOwnership(execRoot, slug) {
  const resolved = resolveSlug(execRoot, slug);
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const config = readConfig(controlRoot);
  if (resolved.target === "issue") {
    return {
      kind: "standalone",
      slug: resolved.slug,
      artifactRoot: normalizeRepoPath(issueDir(config, resolved.slug)),
      sharedArtifactPaths: []
    };
  }
  const seriesRoot = normalizeRepoPath(seriesDir(config, resolved.series));
  const artifactResult = resolveSeriesLeafArtifactResult(controlRoot, config, resolved.series, resolved.leaf);
  if (artifactResult.outcome === "inconsistent")
    refuseSeriesInconsistency(artifactResult);
  return {
    kind: "series-leaf",
    slug: resolved.leaf,
    series: resolved.series,
    seriesRoot,
    artifactRoot: artifactResult.artifact.repoPath,
    sharedArtifactPaths: [`${seriesRoot}/state.yaml`, `${seriesRoot}/SERIES.md`]
  };
}
function isOwnedIssueArtifactPath(ownership, repoPath) {
  const normalizedPath = normalizeRepoPath(repoPath);
  return normalizedPath === ownership.artifactRoot || normalizedPath.startsWith(`${ownership.artifactRoot}/`) || ownership.sharedArtifactPaths.some((sharedPath) => sharedPath === normalizedPath);
}
var ISSUE_MASTER_SCRIPTS_DIR = "${CLAUDE_PROJECT_DIR}/issues/.scripts";
var ISSUE_MASTER_HOOK_TIMEOUT_SECONDS = 120;
var ISSUE_MASTER_SETTINGS_ENTRIES = {
  statusLine: {
    type: "command",
    command: `bun "${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-context-statusline.ts"`
  },
  SessionStart: {
    matcher: "",
    hooks: [
      {
        type: "command",
        command: "bun",
        args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-session-start.ts`],
        timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
      }
    ]
  },
  Stop: {
    matcher: "",
    hooks: [
      {
        type: "command",
        command: "bun",
        args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-stop-hook.ts`],
        timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
      }
    ]
  }
};

// issues/.scripts/lifecycle/artifact-registry-model.ts
function targetComponent(value, field) {
  if (value.includes(":"))
    throw new Error(`${field} must not contain ":"`);
  return value;
}
function artifactTargetKey(target) {
  return target.target === "issue" ? `issue:${targetComponent(target.slug, "target.slug")}` : `series:${targetComponent(target.series, "target.series")}:${targetComponent(target.leaf, "target.leaf")}`;
}

// issues/.scripts/lifecycle/context-packet-policy.ts
var DECISION_SECTIONS = [
  "## Decision Table",
  "## Outside Frame"
];
var INDEPENDENT_POSITION_SECTIONS = [
  "# Position",
  "# Recommended Direction",
  "# Risks",
  "# Simpler Alternative",
  "# Checklist",
  ...DECISION_SECTIONS
];
var OWNED_CONSULTANT_SECTIONS = [
  ...INDEPENDENT_POSITION_SECTIONS,
  "## Rebuttal Addendum",
  "## Addendum Log"
];
var CLASSIFY_DEBATE_SECTIONS = [
  ...DECISION_SECTIONS,
  "## Rebuttal Addendum"
];
var BLOCK_RECOVERY_CONSULT_SECTIONS = [
  ...CLASSIFY_DEBATE_SECTIONS,
  "## Addendum Log"
];

// issues/.scripts/lifecycle/context-packet-steps.ts
function consultantPostconditions(section, recordKey) {
  return [
    `The active slot's own consultant file carries a substantive \`${section}\`.`,
    `One \`status-record\` writes \`${recordKey}\` with the successor derived from live artifacts.`
  ];
}
function alignmentPostconditions(recordKey, values) {
  return [
    "`planning/alignment.yaml` classifies every row pair as `agree`, `conflict`, or `unmatched`, cites the source fork ids, and states an escalation verdict with its reason.",
    `One \`status-record\` writes \`${recordKey}\` with \`${values}\`.`
  ];
}
var CONTEXT_PACKET_STEPS = {
  "unified.position.a": {
    semanticKey: "unified_position",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("# Position", "unified.position.a complete")
  },
  "unified.position.b": {
    semanticKey: "unified_position",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("# Position", "unified.position.b complete")
  },
  "unified.rebuttal.a": {
    semanticKey: "unified_rebuttal",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "unified.rebuttal.a complete")
  },
  "unified.rebuttal.b": {
    semanticKey: "unified_rebuttal",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "unified.rebuttal.b complete")
  },
  "unified.escalation.classify": {
    semanticKey: "unified_escalation_classify",
    slot: "a",
    owner: "a",
    expectedPostconditions: [
      "A debate with no decision-level fork continues into the unified synthesis in the same invocation; a real fork leaves the split lane to run and names the fork in the active `plan.md`.",
      "One `status-record` writes `unified.escalation.classify` with `required` or `not-required`."
    ]
  },
  "unified.align": {
    semanticKey: "unified_align",
    slot: "a",
    owner: "a",
    expectedPostconditions: alignmentPostconditions("unified.align", "agree`, `contested`, or `split")
  },
  "unified.synthesize": {
    semanticKey: "unified_synthesize",
    slot: "a",
    owner: "a",
    expectedPostconditions: [
      "`implementation/plan.md` is one combined brief carrying stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.",
      "The applicable advisory quality standards appear as named execution constraints.",
      "One `status-record` writes `unified.synthesize` with `complete`."
    ]
  },
  "planning.position.a": {
    semanticKey: "planning_position",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("# Position", "planning.position.a complete")
  },
  "planning.position.b": {
    semanticKey: "planning_position",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("# Position", "planning.position.b complete")
  },
  "planning.align": {
    semanticKey: "planning_align",
    slot: "a",
    owner: "a",
    expectedPostconditions: alignmentPostconditions("planning.align", "agree` or `contested")
  },
  "planning.rebuttal.round1.a": {
    semanticKey: "planning_rebuttal_round1",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "planning.rebuttal.round1.a complete")
  },
  "planning.rebuttal.round1.b": {
    semanticKey: "planning_rebuttal_round1",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "planning.rebuttal.round1.b complete")
  },
  "planning.rebuttal.round2.classify": {
    semanticKey: "planning_rebuttal_round2_classify",
    slot: "a",
    owner: "a",
    expectedPostconditions: [
      "No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.",
      "One `status-record` writes `planning.rebuttal.round2.classify` with `required` or `not-required`."
    ]
  },
  "planning.rebuttal.round2.a": {
    semanticKey: "planning_rebuttal_round2",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "planning.rebuttal.round2.a complete")
  },
  "planning.rebuttal.round2.b": {
    semanticKey: "planning_rebuttal_round2",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "planning.rebuttal.round2.b complete")
  },
  "planning.synthesize": {
    semanticKey: "planning_synthesize",
    slot: "a",
    owner: "a",
    expectedPostconditions: [
      "`planning/plan.md` is one coherent decision brief with stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.",
      "`## Review Addendum` and `## Addendum Log` survive the rewrite.",
      "One `status-record` writes `planning.synthesize` with `complete`."
    ]
  },
  "implementation.position.a": {
    semanticKey: "implementation_position",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("# Position", "implementation.position.a complete")
  },
  "implementation.position.b": {
    semanticKey: "implementation_position",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("# Position", "implementation.position.b complete")
  },
  "implementation.rebuttal.round1.a": {
    semanticKey: "implementation_rebuttal_round1",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "implementation.rebuttal.round1.a complete")
  },
  "implementation.rebuttal.round1.classify": {
    semanticKey: "implementation_rebuttal_round1_classify",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "Convergent positions continue into synthesis in the same invocation; a real fork leaves the rebuttal round to run.",
      "One `status-record` writes `implementation.rebuttal.round1.classify` with `required` or `not-required`."
    ]
  },
  "implementation.rebuttal.round1.b": {
    semanticKey: "implementation_rebuttal_round1",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "implementation.rebuttal.round1.b complete")
  },
  "implementation.rebuttal.round2.classify": {
    semanticKey: "implementation_rebuttal_round2_classify",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.",
      "One `status-record` writes `implementation.rebuttal.round2.classify` with `required` or `not-required`."
    ]
  },
  "implementation.rebuttal.round2.a": {
    semanticKey: "implementation_rebuttal_round2",
    slot: "a",
    owner: "a",
    expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "implementation.rebuttal.round2.a complete")
  },
  "implementation.rebuttal.round2.b": {
    semanticKey: "implementation_rebuttal_round2",
    slot: "b",
    owner: "b",
    expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "implementation.rebuttal.round2.b complete")
  },
  "implementation.synthesize": {
    semanticKey: "implementation_synthesize",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "`implementation/plan.md` is one execution brief carrying `## Execution Packets`, each citing an active `D`.",
      "The applicable advisory quality standards appear as named execution constraints.",
      "One `status-record` writes `implementation.synthesize` with `complete`."
    ]
  },
  "fidelity.audit": {
    semanticKey: "fidelity_audit",
    slot: "a",
    owner: "a",
    expectedPostconditions: [
      "Slot A's `## Fidelity Audit` records the verdict, the audited implementation-plan revision, and the mismatch list.",
      "One `status-record` writes `fidelity.audit` with `faithful` or `drift`."
    ]
  },
  "fidelity.repair": {
    semanticKey: "fidelity_repair",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "Every mismatch the audit listed is repaired in `implementation/plan.md`.",
      "One `status-record` writes `fidelity.repair` with `complete`."
    ]
  },
  "implementation.execute": {
    semanticKey: "implementation_execute",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "The worktree carries the plan's checklist items and its listed verification steps have run.",
      "One `status-record` writes `implementation.execute` with `complete` or `incomplete`."
    ]
  },
  "check.review": {
    semanticKey: "check_review",
    slot: null,
    owner: "review-sequence",
    expectedPostconditions: [
      "Findings are reported severity-ordered against the implementation contract.",
      "One `status-verdict` records the reviewing slot as `merge-ready` or `not-yet-merge-ready`."
    ]
  },
  "repair.execute": {
    semanticKey: "repair_execute",
    slot: "b",
    owner: "b",
    expectedPostconditions: [
      "The active `## Review Addendum` repair checklist is satisfied in the worktree.",
      "One `status-record` writes `repair.execute` with `complete` or `incomplete`."
    ]
  },
  "merge.execute": {
    semanticKey: "merge.execute",
    slot: null,
    owner: "merger",
    expectedPostconditions: [
      "The issue branch is merged, the issue folder and managed worktree are cleaned up, and the run stores are cleared."
    ]
  },
  "merge.shared-logic-hold": {
    semanticKey: "merge.shared-logic-hold",
    slot: null,
    owner: "merger",
    expectedPostconditions: ["The hold is reported to the operator; no merge is performed."]
  }
};

// issues/.scripts/verification/verification-freshness.ts
function verificationCovers(coverage, changedPath) {
  if (coverage.tier === "full")
    return true;
  return coverage.coveredPaths.some((prefix) => changedPath === prefix || changedPath.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`));
}
var VERIFICATION_BOOKKEEPING_PATHS = [
  "issues/open/",
  "issues/closed/",
  "issues/continuity/",
  "issues/run/",
  "issues/precedents.md",
  "issues/token-ledger.yaml"
];
function isVerificationBookkeepingPath(changedPath) {
  return VERIFICATION_BOOKKEEPING_PATHS.some((declared) => changedPath === declared || declared.endsWith("/") && changedPath.startsWith(declared));
}
function changedPathsSince(previous, next) {
  const before = new Map(previous.map((digest) => [digest.path, digest.contentHash]));
  const after = new Map(next.map((digest) => [digest.path, digest.contentHash]));
  return [...new Set([...before.keys(), ...after.keys()])].filter((changedPath) => before.get(changedPath) !== after.get(changedPath)).sort((left, right) => left.localeCompare(right));
}
function verificationStaleReason(request) {
  const { entry, ledger, revision } = request;
  const currentCommandDigest = revision.commandDigests?.[entry.command];
  const rules = [
    ["diff-fingerprint-changed", request.changedPaths.some((changedPath) => verificationCovers(entry, changedPath))],
    ["plan-requirements-changed", revision.planRequirementsChanged],
    [
      "generated-payload-changed",
      ledger.payloadHash !== undefined && revision.payloadHash !== undefined && ledger.payloadHash !== revision.payloadHash
    ],
    [
      "environment-changed",
      entry.environmentFingerprint !== undefined && revision.environmentFingerprint !== undefined && entry.environmentFingerprint !== revision.environmentFingerprint
    ],
    [
      "command-definition-changed",
      entry.commandDigest !== undefined && currentCommandDigest !== undefined && entry.commandDigest !== currentCommandDigest
    ],
    ["coverage-challenged", (revision.coverageChallengedEntryIds ?? []).includes(entry.id)]
  ];
  return rules.find(([, triggered]) => triggered)?.[0];
}
var EXPIRY_AUDIT_PATH_LIMIT = 8;
function reviseVerificationLedger(request) {
  const changedPaths = changedPathsSince(request.ledger.changedFiles, request.revision.changedFiles).filter((changedPath) => !isVerificationBookkeepingPath(changedPath));
  const staled = request.ledger.certificates.flatMap((entry) => {
    if (entry.freshness === "stale")
      return [];
    const reason = verificationStaleReason({ entry, ledger: request.ledger, revision: request.revision, changedPaths });
    if (reason === undefined)
      return [];
    const triggering = reason === "diff-fingerprint-changed" ? changedPaths.filter((changedPath) => verificationCovers(entry, changedPath)).slice(0, EXPIRY_AUDIT_PATH_LIMIT) : [];
    return [{ entryId: entry.id, reason, changedPaths: triggering }];
  });
  const reasonById = new Map(staled.map((mark) => [mark.entryId, mark.reason]));
  const certificates = request.ledger.certificates.map((entry) => {
    const reason = reasonById.get(entry.id);
    return reason === undefined ? entry : { ...entry, freshness: "stale", staleReason: reason };
  });
  const rekeyed = verificationLedger({
    targetKey: request.ledger.targetKey,
    revision: request.revision,
    existingBaseCommit: request.ledger.baseCommit
  });
  const selfCheck = request.ledger.qualitySelfCheck !== undefined && request.ledger.diffFingerprint === request.revision.diffFingerprint ? { qualitySelfCheck: request.ledger.qualitySelfCheck } : {};
  return { ledger: { ...rekeyed, requirements: request.ledger.requirements, certificates, ...selfCheck }, staled };
}
function verificationMergeGate(ledger) {
  const full = ledger.certificates.filter((entry) => entry.tier === "full");
  const satisfied = full.find((entry) => entry.freshness === "fresh" && entry.exitCode === 0);
  if (satisfied !== undefined)
    return { kind: "satisfied", entryId: satisfied.id, command: satisfied.command };
  if (full.length === 0)
    return { kind: "blocked", reason: "no-full-entry" };
  return full.some((entry) => entry.freshness === "fresh") ? { kind: "blocked", reason: "failed-full-entry" } : { kind: "blocked", reason: "stale-full-entry" };
}

// issues/.scripts/lifecycle/context-packet-repository.ts
var IMPLEMENTATION_LANE_SLOT = implementationLaneSlot();
function implementationLaneSlot() {
  const slot = CONTEXT_PACKET_STEPS["implementation.execute"].slot;
  if (slot === null)
    throw new Error("Expected implementation.execute to name the implementation lane slot");
  return slot;
}
// issues/.scripts/lifecycle/continuity-codec.ts
var CONTINUITY_DELEGATIONS_PROTOCOL = "continuity-delegations/v1";
var CONTINUITY_DEBT_PROTOCOL = "continuity-debt/v1";

// issues/.scripts/lifecycle/continuity-store.ts
var EMPTY_DEBT_DOCUMENT = `protocol: ${CONTINUITY_DEBT_PROTOCOL}
debt: []
`;
var EMPTY_DELEGATIONS_DOCUMENT = `protocol: ${CONTINUITY_DELEGATIONS_PROTOCOL}
delegations: []
`;
// issues/.scripts/lifecycle.ts
if (false) {}

// issues/.scripts/merge-replay-provenance.ts
import { createHash as createHash3 } from "crypto";
import * as fs8 from "fs";
import * as path10 from "path";

// issues/.scripts/merge-replay-effects.ts
function listMergeReplayNotes(execRoot, ref) {
  return runSpawnSync("git", ["-C", execRoot, "notes", `--ref=${ref}`, "list"], { encoding: "utf8" });
}
function showMergeReplayNote(execRoot, ref, head) {
  return runSpawnSync("git", ["-C", execRoot, "notes", `--ref=${ref}`, "show", head], { encoding: "utf8" });
}
function readMergeReplayNote(execRoot, ref, noteTarget) {
  return runExecFileSync("git", ["-C", execRoot, "notes", `--ref=${ref}`, "show", noteTarget], {
    encoding: "utf8"
  });
}
function inspectMergeReplayObject(execRoot, commitId) {
  return runSpawnSync("git", ["-C", execRoot, "cat-file", "-e", `${commitId}^{commit}`], { encoding: "utf8" });
}
function inspectMergeReplayAncestry(execRoot, ancestor, descendant) {
  return runSpawnSync("git", ["-C", execRoot, "merge-base", "--is-ancestor", ancestor, descendant], {
    encoding: "utf8"
  });
}
function readMergeReplayDiff(execRoot, baseCommit, headCommit) {
  return runExecFileSync("git", ["-C", execRoot, "diff", "--binary", "--full-index", baseCommit, headCommit]);
}
function writeMergeReplayNote(execRoot, ref, head, input) {
  return runExecFileSync("git", ["-C", execRoot, "notes", `--ref=${ref}`, "add", "--force", "-F", "-", head], {
    encoding: "utf8",
    input
  });
}
function readMergeReplayText(execRoot, args) {
  return runExecFileSync("git", ["-C", execRoot, ...args], { encoding: "utf8" });
}

// issues/.scripts/merge-replay-provenance-codec.ts
import { createHash as createHash2 } from "crypto";
import * as path9 from "path";
var MERGE_REPLAY_PROTOCOL = "merge-replay/v1";
var MERGE_REPLAY_NOTES_REF = "refs/notes/merge-replay";
var MERGE_REPLAY_STAGE_PROTOCOL = "merge-replay-stage/v1";
function jsonValue(value, field) {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean")
    return value;
  if (Array.isArray(value))
    return value.map((entry, index) => jsonValue(entry, `${field}[${index}]`));
  if (typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, jsonValue(entry, `${field}.${key}`)]));
  throw new Error(`Expected ${field} JSON value`);
}
function object(value, field) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error(`Expected ${field} object`);
  return value;
}
function exactKeys(record, keys, field) {
  const actual = Object.keys(record).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index]))
    throw new Error(`Unexpected keys in ${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function text2(value, field) {
  if (typeof value !== "string" || value.length === 0)
    throw new Error(`Expected ${field} non-empty string`);
  return value;
}
function normalizedRepoPath(value, field) {
  const candidate = text2(value, field).replace(/\\/g, "/");
  if (candidate.startsWith("/") || path9.posix.normalize(candidate) !== candidate || candidate.split("/").includes(".."))
    throw new Error(`Expected ${field} normalized repository path`);
  return candidate;
}
function commit(value, field) {
  const candidate = text2(value, field).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(candidate))
    throw new Error(`Expected ${field} full commit`);
  return candidate;
}
function digest(value, field) {
  const candidate = text2(value, field).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(candidate))
    throw new Error(`Expected ${field} sha256 digest`);
  return candidate;
}
function date(value, field) {
  const candidate = text2(value, field);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(candidate) || Number.isNaN(Date.parse(candidate)))
    throw new Error(`Expected ${field} ISO date`);
  return candidate;
}
function target(value, field) {
  const record = object(value ?? null, field);
  if (record.target === "issue") {
    exactKeys(record, ["target", "slug"], field);
    return { target: "issue", slug: text2(record.slug, `${field}.slug`) };
  }
  if (record.target === "series") {
    exactKeys(record, ["target", "series", "leaf"], field);
    return {
      target: "series",
      series: text2(record.series, `${field}.series`),
      leaf: text2(record.leaf, `${field}.leaf`)
    };
  }
  throw new Error(`Expected ${field}.target issue or series`);
}
function parsePatch(value, field) {
  const record = object(value ?? null, field);
  exactKeys(record, ["encoding", "sha256", "data"], field);
  if (record.encoding !== "base64")
    throw new Error(`Expected ${field}.encoding base64`);
  if (typeof record.data !== "string")
    throw new Error(`Expected ${field}.data string`);
  const data = record.data;
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))
    throw new Error(`Expected ${field}.data canonical base64`);
  const bytes = Buffer.from(data, "base64");
  if (bytes.toString("base64") !== data)
    throw new Error(`Expected ${field}.data canonical base64`);
  const sha256 = digest(record.sha256, `${field}.sha256`);
  if (createHash2("sha256").update(bytes).digest("hex") !== sha256)
    throw new Error(`Merge replay patch digest does not match ${field}.data`);
  return { encoding: "base64", sha256, data };
}
function parseSource(value, field) {
  const record = object(value ?? null, field);
  exactKeys(record, ["branch", "commit"], field);
  return { branch: text2(record.branch, `${field}.branch`), commit: commit(record.commit, `${field}.commit`) };
}
function parseRecord(value, field) {
  const record = object(value, field);
  exactKeys(record, ["protocol", "recordId", "target", "rootPath", "source", "base", "head", "patch", "recordedAt"], field);
  const parsedTarget = target(record.target, `${field}.target`);
  const targetKey = artifactTargetKey(parsedTarget);
  if (record.protocol !== MERGE_REPLAY_PROTOCOL)
    throw new Error(`Expected ${field}.protocol ${MERGE_REPLAY_PROTOCOL}`);
  const parsed = {
    protocol: MERGE_REPLAY_PROTOCOL,
    recordId: text2(record.recordId, `${field}.recordId`),
    target: parsedTarget,
    rootPath: normalizedRepoPath(record.rootPath, `${field}.rootPath`),
    source: parseSource(record.source, `${field}.source`),
    base: commit(record.base, `${field}.base`),
    head: commit(record.head, `${field}.head`),
    patch: parsePatch(record.patch, `${field}.patch`),
    recordedAt: date(record.recordedAt, `${field}.recordedAt`)
  };
  const expectedId = `${targetKey}|${parsed.head}|${parsed.patch.sha256}`;
  if (parsed.recordId !== expectedId)
    throw new Error(`Expected ${field}.recordId ${expectedId}`);
  return parsed;
}
function stagePhase(record, filePath) {
  const phase = text2(record.phase, `${filePath}.phase`);
  if (phase !== "prepared" && phase !== "landed")
    throw new Error(`Expected ${filePath}.phase prepared or landed`);
  return phase;
}
function stageCompletion(record, filePath, phase) {
  const headCommit = record.headCommit === undefined ? undefined : commit(record.headCommit, `${filePath}.headCommit`);
  const patch = parsePatch(record.patch, `${filePath}.patch`);
  if (phase === "landed" && headCommit === undefined)
    throw new Error(`Landed merge replay stage ${filePath} must carry headCommit`);
  return {
    ...headCommit === undefined ? {} : { headCommit },
    patch
  };
}
function parseMergeReplayStage(value, filePath) {
  const record = object(jsonValue(value, filePath), filePath);
  const requiredKeys = [
    "protocol",
    "target",
    "targetKey",
    "rootPath",
    "branch",
    "sourceCommit",
    "baseCommit",
    "phase",
    "patch",
    "recordedAt"
  ];
  if (Object.keys(record).some((key) => ![...requiredKeys, "headCommit", "patch"].includes(key)))
    throw new Error(`Unexpected keys in ${filePath}`);
  if (record.protocol !== MERGE_REPLAY_STAGE_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol ${MERGE_REPLAY_STAGE_PROTOCOL}`);
  const parsedTarget = target(record.target, `${filePath}.target`);
  const targetKey = text2(record.targetKey, `${filePath}.targetKey`);
  if (artifactTargetKey(parsedTarget) !== targetKey)
    throw new Error(`Expected ${filePath}.targetKey to match target`);
  const phase = stagePhase(record, filePath);
  exactKeys(record, phase === "prepared" ? requiredKeys : [...requiredKeys, "headCommit"], filePath);
  const completion = stageCompletion(record, filePath, phase);
  return {
    protocol: MERGE_REPLAY_STAGE_PROTOCOL,
    target: parsedTarget,
    targetKey,
    rootPath: normalizedRepoPath(record.rootPath, `${filePath}.rootPath`),
    branch: text2(record.branch, `${filePath}.branch`),
    sourceCommit: commit(record.sourceCommit, `${filePath}.sourceCommit`),
    baseCommit: commit(record.baseCommit, `${filePath}.baseCommit`),
    phase,
    ...completion,
    recordedAt: date(record.recordedAt, `${filePath}.recordedAt`)
  };
}
function parseMergeReplayNote(raw, filePath, noteTarget) {
  const parsed = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(record, ["protocol", "records"], filePath);
  if (record.protocol !== MERGE_REPLAY_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol ${MERGE_REPLAY_PROTOCOL}`);
  if (!Array.isArray(record.records) || record.records.length === 0)
    throw new Error(`Expected ${filePath}.records to be non-empty`);
  const records = record.records.map((entry, index) => parseRecord(entry, `${filePath}.records[${index}]`));
  if (records.some((entry) => entry.head !== noteTarget))
    throw new Error(`Merge replay note ${filePath} has a record for another head`);
  const ids = records.map((entry) => entry.recordId);
  if (new Set(ids).size !== ids.length)
    throw new Error(`Duplicate merge replay record identity in ${filePath}`);
  return { protocol: MERGE_REPLAY_PROTOCOL, records };
}

// issues/.scripts/merge-replay-provenance.ts
var MERGE_REPLAY_RUN_DIRECTORY_SEGMENTS = ["run", "merge-replay"];
var MERGE_REPLAY_STAGE_FILE_NAME = "stage.json";
function noteTargetObjects(execRoot) {
  const result = listMergeReplayNotes(execRoot, MERGE_REPLAY_NOTES_REF);
  if (result.status !== 0)
    throw new Error(`Unable to list merge replay notes: ${result.stderr || result.stdout}`);
  return result.stdout.split(/\r?\n/).filter((line) => line.length > 0).map((line) => {
    const fields = line.split(/\s+/);
    if (fields.length !== 2 || !/^[0-9a-f]{40}$/.test(fields[1]))
      throw new Error(`Malformed merge replay note listing row ${JSON.stringify(line)}`);
    return fields[1];
  });
}
function noteRecords(execRoot, head) {
  const args = ["-C", execRoot, "notes", `--ref=${MERGE_REPLAY_NOTES_REF}`, "show", head];
  const result = showMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, head);
  if (result.status === 0)
    return parseMergeReplayNote(result.stdout, `merge replay note ${head}`, head).records;
  if (result.status === 1 && result.stderr === `error: no note found for object ${head}.
`)
    return [];
  throw new Error(`Unable to show merge replay note ${JSON.stringify({
    operation: "git",
    args,
    cwd: execRoot,
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr
  })}`);
}
function reachable(execRoot, commitId, field) {
  const result = inspectMergeReplayObject(execRoot, commitId);
  if (result.status !== 0)
    throw new Error(`Merge replay ${field} commit is not reachable ${commitId}: ${result.stderr || result.stdout}`);
}
function validateReachability(execRoot, record) {
  reachable(execRoot, record.base, "base");
  reachable(execRoot, record.head, "head");
  reachable(execRoot, record.source.commit, "source");
  const result = inspectMergeReplayAncestry(execRoot, record.base, record.head);
  if (result.status !== 0)
    throw new Error(`Merge replay base is not an ancestor of head ${JSON.stringify({ base: record.base, head: record.head })}`);
  const sourceResult = inspectMergeReplayAncestry(execRoot, record.source.commit, record.head);
  if (sourceResult.status !== 0)
    throw new Error(`Merge replay source is not an ancestor of head ${JSON.stringify({ source: record.source.commit, head: record.head })}`);
}
function compareMergeReplayProvenance(left, right) {
  return Date.parse(left.recordedAt) - Date.parse(right.recordedAt) || left.recordId.localeCompare(right.recordId);
}
function readMergeReplayProvenance(execRoot) {
  const records = noteTargetObjects(execRoot).flatMap((noteTarget) => {
    const raw = readMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, noteTarget);
    return [...parseMergeReplayNote(raw, `merge replay note ${noteTarget}`, noteTarget).records];
  });
  const identities = new Set;
  records.forEach((record) => {
    validateReachability(execRoot, record);
    if (identities.has(record.recordId))
      throw new Error(`Duplicate merge replay record identity ${record.recordId}`);
    identities.add(record.recordId);
  });
  return records.sort(compareMergeReplayProvenance);
}
function mergeReplayPatchBytes(record) {
  return Buffer.from(record.patch.data, "base64");
}
function mergeReplayPatchText(record) {
  return mergeReplayPatchBytes(record).toString("utf8");
}
function patchForBytes(bytes) {
  return {
    encoding: "base64",
    sha256: createHash3("sha256").update(bytes).digest("hex"),
    data: bytes.toString("base64")
  };
}
function patchForText(patch) {
  return patchForBytes(Buffer.from(patch, "utf8"));
}
function patchForCommitRange(execRoot, baseCommit, headCommit) {
  const bytes = readMergeReplayDiff(execRoot, baseCommit, headCommit);
  return patchForBytes(Buffer.from(bytes));
}
function mergeReplayDirectory(execRoot, config = readConfig(execRoot)) {
  return path10.join(execRoot, config.issues_root, ...MERGE_REPLAY_RUN_DIRECTORY_SEGMENTS);
}
function mergeReplayTargetDirectory(execRoot, targetKey) {
  return path10.join(mergeReplayDirectory(execRoot), encodeURIComponent(targetKey));
}
function mergeReplayStagePath(execRoot, targetKey) {
  return path10.join(mergeReplayTargetDirectory(execRoot, targetKey), MERGE_REPLAY_STAGE_FILE_NAME);
}
function mergeReplayEntries(directory) {
  return fs8.existsSync(path10.join(directory, MERGE_REPLAY_STAGE_FILE_NAME)) ? ["stage"] : [];
}
function writeStage(execRoot, stage) {
  const filePath = mergeReplayStagePath(execRoot, stage.targetKey);
  fs8.mkdirSync(path10.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs8.writeFileSync(temporaryPath, `${JSON.stringify(stage, null, 2)}
`, "utf8");
  renameAtomicSync(temporaryPath, filePath);
}
function readStage(execRoot, filePath) {
  const parsed = JSON.parse(fs8.readFileSync(filePath, "utf8"));
  return parseMergeReplayStage(parsed, filePath);
}
function createPreparedStage(request, targetKey) {
  const stage = {
    protocol: MERGE_REPLAY_STAGE_PROTOCOL,
    target: request.target,
    targetKey,
    rootPath: normalizedRepoPath(request.rootPath, "rootPath"),
    branch: text2(request.branch, "branch"),
    sourceCommit: commit(request.sourceCommit, "sourceCommit"),
    baseCommit: commit(request.baseCommit, "baseCommit"),
    phase: "prepared",
    patch: typeof request.patch === "string" ? patchForText(request.patch) : patchForBytes(request.patch),
    recordedAt: date(request.recordedAt ?? new Date().toISOString(), "recordedAt")
  };
  reachable(request.execRoot, stage.sourceCommit, "source");
  reachable(request.execRoot, stage.baseCommit, "base");
  return stage;
}
function stageConflicts(existing, stage) {
  return existing.targetKey !== stage.targetKey || existing.rootPath !== stage.rootPath || existing.branch !== stage.branch || existing.sourceCommit !== stage.sourceCommit || existing.baseCommit !== stage.baseCommit || existing.patch.sha256 !== stage.patch.sha256;
}
function stageMergeReplayProvenance(request) {
  const targetKey = artifactTargetKey(request.target);
  const stage = createPreparedStage(request, targetKey);
  const filePath = mergeReplayStagePath(request.execRoot, targetKey);
  if (fs8.existsSync(filePath)) {
    const existing = readStage(request.execRoot, filePath);
    if (existing.phase === "landed")
      throw new Error(`Merge replay stage ${targetKey} is landed and must be finalized before replacement`);
    if (stageConflicts(existing, stage))
      throw new Error(`Merge replay stage conflict ${targetKey}`);
    return existing;
  }
  writeStage(request.execRoot, stage);
  return stage;
}
function recordFromStage(stage, recordedAt) {
  if (stage.phase !== "landed" || stage.headCommit === undefined)
    throw new Error(`Merge replay stage ${stage.targetKey} is not landed`);
  return {
    protocol: MERGE_REPLAY_PROTOCOL,
    recordId: `${stage.targetKey}|${stage.headCommit}|${stage.patch.sha256}`,
    target: stage.target,
    rootPath: stage.rootPath,
    source: { branch: stage.branch, commit: stage.sourceCommit },
    base: stage.baseCommit,
    head: stage.headCommit,
    patch: stage.patch,
    recordedAt
  };
}
function writeNote(execRoot, record) {
  const existing = noteRecords(execRoot, record.head).filter((candidate) => candidate.head === record.head && candidate.recordId !== record.recordId);
  const mergedNote = {
    protocol: MERGE_REPLAY_PROTOCOL,
    records: [...existing, record].sort((left, right) => left.recordId.localeCompare(right.recordId))
  };
  writeMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, record.head, JSON.stringify(mergedNote));
}
function commitIsAncestor(execRoot, ancestor, descendant) {
  const result = inspectMergeReplayAncestry(execRoot, ancestor, descendant);
  if (result.status === 0)
    return true;
  if (result.status === 1)
    return false;
  throw new Error(`Unable to inspect merge replay ancestry ${JSON.stringify({ ancestor, descendant, stderr: result.stderr, stdout: result.stdout })}`);
}
function preparedLandedStage(execRoot, stage, request) {
  if (request.patch !== undefined) {
    const supplied = typeof request.patch === "string" ? patchForText(request.patch) : patchForBytes(request.patch);
    if (stage.patch.sha256 !== supplied.sha256)
      throw new Error(`Staged merge replay patch conflict ${request.targetKey}`);
  }
  const headCommit = commit(request.headCommit, "headCommit");
  return {
    ...stage,
    phase: "landed",
    patch: patchForCommitRange(execRoot, stage.baseCommit, headCommit),
    headCommit
  };
}
function existingLandedStage(execRoot, stage, request) {
  if (request.headCommit !== undefined && stage.headCommit !== request.headCommit.toLowerCase())
    throw new Error(`Staged merge replay head conflict ${JSON.stringify({ stored: stage.headCommit, requested: request.headCommit })}`);
  const headCommit = stage.headCommit;
  if (headCommit === undefined)
    throw new Error(`Landed merge replay stage ${request.targetKey} has no headCommit`);
  return { ...stage, patch: patchForCommitRange(execRoot, stage.baseCommit, headCommit) };
}
function landedStage(execRoot, stage, request) {
  return stage.phase === "prepared" ? preparedLandedStage(execRoot, stage, request) : existingLandedStage(execRoot, stage, request);
}
function earliestLandedHead(execRoot, stage) {
  const currentHead = execGitText(execRoot, ["rev-parse", "HEAD"]);
  if (!commitIsAncestor(execRoot, stage.baseCommit, currentHead))
    return;
  const firstParentDescendants = execGitText(execRoot, [
    "rev-list",
    "--first-parent",
    "--reverse",
    `${stage.baseCommit}..${currentHead}`
  ]);
  const candidates = firstParentDescendants.length === 0 ? [] : firstParentDescendants.split(/\r?\n/);
  const landed = candidates.find((candidate) => commitIsAncestor(execRoot, stage.sourceCommit, candidate));
  if (landed === undefined)
    return;
  if (!commitIsAncestor(execRoot, stage.baseCommit, landed))
    throw new Error(`Merge replay landed head is not descended from staged base ${JSON.stringify({ base: stage.baseCommit, landed })}`);
  if (!commitIsAncestor(execRoot, stage.sourceCommit, landed))
    throw new Error(`Merge replay landed head does not contain staged source ${JSON.stringify({ source: stage.sourceCommit, landed })}`);
  return landed;
}
function isMergeReplayLanded(execRoot, targetKey) {
  const filePath = mergeReplayStagePath(execRoot, targetKey);
  if (!fs8.existsSync(filePath))
    return false;
  const stage = readStage(execRoot, filePath);
  if (stage.phase === "landed") {
    const headCommit = stage.headCommit;
    const currentHead = execGitText(execRoot, ["rev-parse", "HEAD"]);
    return headCommit !== undefined && commitIsAncestor(execRoot, headCommit, currentHead) && commitIsAncestor(execRoot, stage.baseCommit, headCommit) && commitIsAncestor(execRoot, stage.sourceCommit, headCommit);
  }
  return earliestLandedHead(execRoot, stage) !== undefined;
}
function finalizeStagedMergeReplay(request) {
  const filePath = mergeReplayStagePath(request.execRoot, request.targetKey);
  if (!fs8.existsSync(filePath))
    throw new Error(`Expected staged merge replay ${filePath}`);
  const stage = readStage(request.execRoot, filePath);
  const landed = landedStage(request.execRoot, stage, request);
  writeStage(request.execRoot, landed);
  const record = recordFromStage(landed, date(request.recordedAt ?? landed.recordedAt, "recordedAt"));
  validateReachability(request.execRoot, record);
  (request.writeNote ?? writeNote)(request.execRoot, record);
  clearMergeReplay({ controlRoot: request.execRoot, targetKey: request.targetKey });
  return record;
}
function finalizePendingMergeReplay(execRoot) {
  const directory = mergeReplayDirectory(execRoot);
  if (!fs8.existsSync(directory))
    return [];
  return fs8.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).sort((left, right) => left.name.localeCompare(right.name)).filter((entry) => mergeReplayEntries(path10.join(directory, entry.name)).includes("stage")).map((entry) => readStage(execRoot, path10.join(directory, entry.name, MERGE_REPLAY_STAGE_FILE_NAME))).flatMap((stage) => {
    const headCommit = stage.phase === "landed" ? stage.headCommit : earliestLandedHead(execRoot, stage);
    return headCommit === undefined ? [] : [finalizeStagedMergeReplay({ execRoot, targetKey: stage.targetKey, headCommit })];
  });
}
function execGitText(execRoot, args) {
  return readMergeReplayText(execRoot, args).trim();
}
function discardStagedMergeReplay(execRoot, targetKey) {
  clearMergeReplay({ controlRoot: execRoot, targetKey });
}
function clearMergeReplay(request) {
  const directory = mergeReplayTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs8.existsSync(directory))
    return { outcome: "absent", targetKey: request.targetKey, removed: [] };
  const removed = mergeReplayEntries(directory);
  fs8.rmSync(directory, { recursive: true, force: true });
  return { outcome: "cleared", targetKey: request.targetKey, removed };
}

// issues/.scripts/verification.ts
import * as path12 from "path";
// issues/.scripts/task-recovery.ts
if (false) {}

// issues/.scripts/verification/verification-store.ts
import * as fs9 from "fs";
import * as path11 from "path";
function verificationDirectory(controlRoot) {
  return path11.join(controlRoot, ...VERIFICATION_DIRECTORY.split("/"));
}
function verificationTargetDirectory(controlRoot, targetKey) {
  return path11.join(verificationDirectory(controlRoot), verificationTargetSegment(targetKey));
}
function verificationLedgerPath(controlRoot, targetKey) {
  return path11.join(verificationTargetDirectory(controlRoot, targetKey), VERIFICATION_LEDGER_FILE_NAME);
}
function legacyVerificationLedgerPath(controlRoot, targetKey) {
  return path11.join(verificationDirectory(controlRoot), verificationLegacyLedgerFileName(targetKey));
}
function parseLedgerAt(filePath, targetKey) {
  const ledger = parseVerificationLedger(fs9.readFileSync(filePath, "utf8"), path11.basename(filePath));
  if (ledger.targetKey !== targetKey)
    throw new Error(`Verification ledger identity conflict ${JSON.stringify({ filePath, stored: ledger.targetKey, requested: targetKey })}`);
  return ledger;
}
function readVerificationLedger(request) {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  if (fs9.existsSync(filePath))
    return parseLedgerAt(filePath, request.targetKey);
  const legacyPath = legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
  if (!fs9.existsSync(legacyPath))
    return;
  return parseLedgerAt(legacyPath, request.targetKey);
}

// issues/.scripts/verification/verification-effects.ts
import * as os from "os";
function runVerificationCommand(request) {
  const startedAt = new Date().toISOString();
  const result = runSpawnSync(request.command, {
    cwd: request.cwd,
    shell: true,
    windowsHide: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.error !== undefined)
    throw result.error;
  return {
    exitCode: result.status ?? 1,
    output: `${result.stdout}${result.stderr}`,
    startedAt,
    completedAt: new Date().toISOString()
  };
}
function verificationEnvironmentFingerprint() {
  return contentDigest(Buffer.from(JSON.stringify([process.platform, process.arch, process.version, os.release()]), "utf8"));
}

// issues/.scripts/verification/verification-runner.ts
var nodeVerificationRunnerEffects = {
  runCommand: runVerificationCommand,
  environmentFingerprint: verificationEnvironmentFingerprint
};
// issues/.scripts/verification.ts
function readWorktreeBytes(worktreePath, relativePath) {
  const bytes = nodeRecoveryEvidenceEffects.readFileBytes(path12.join(worktreePath, relativePath));
  if (bytes === undefined)
    throw new Error(`${relativePath} is absent in ${worktreePath}`);
  return bytes;
}
function observeRevision(request) {
  const observedHead = nodeRecoveryEvidenceEffects.headCommit(request.worktreePath);
  const changedFiles = observeBaseChangedFiles({
    controlRoot: request.controlRoot,
    worktreePath: request.worktreePath,
    headCommit: observedHead
  }).digests;
  return {
    observedHead,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(readWorktreeBytes(request.worktreePath, request.planPath)),
    ...request.payloadHash === undefined ? {} : { payloadHash: request.payloadHash },
    changedFiles,
    planRequirementsChanged: request.planRequirementsChanged,
    environmentFingerprint: request.environmentFingerprint,
    ...request.commandDigests === undefined ? {} : { commandDigests: request.commandDigests },
    ...request.coverageChallengedEntryIds === undefined ? {} : { coverageChallengedEntryIds: request.coverageChallengedEntryIds }
  };
}
function readRevisionAwareEvidence(request) {
  const revision = observeRevision(request);
  const stored = readVerificationLedger({ controlRoot: request.controlRoot, targetKey: request.targetKey });
  const ledger = stored === undefined ? verificationLedger({ targetKey: request.targetKey, revision }) : reviseVerificationLedger({ ledger: stored, revision }).ledger;
  return { revision, ledger, recorded: stored !== undefined };
}
function readRevisionAwareMergeGate(request) {
  return verificationMergeGate(readRevisionAwareEvidence({
    ...request,
    planRequirementsChanged: false,
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint()
  }).ledger);
}
if (false) {}

// issues/.scripts/merge-branch-self-test.ts
import { createHash as createHash5 } from "crypto";
import * as fs12 from "fs";
import * as path15 from "path";

// issues/.scripts/merge-branch-self-test-gates.ts
import * as fs10 from "fs";
import * as path13 from "path";

// issues/.scripts/merge-branch-self-test-support.ts
function assert2(condition, message) {
  if (!condition)
    throw new Error(message);
}
function assertThrows(callback, expectedMessage) {
  try {
    callback();
  } catch (error) {
    assert2(error instanceof Error && error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

// issues/.scripts/merge-branch-self-test-gates.ts
function prepareReplayFixture(operations, fileName) {
  const { createFixtureRepo, execGitText: execGitText2, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const base = execGitText2(root, ["rev-parse", "HEAD"]);
  const branch = "worktree-clean";
  execGitText2(root, ["checkout", "-b", branch]);
  writeFixtureFile(root, `src/${fileName}.txt`, `${fileName}
`);
  execGitText2(root, ["add", `src/${fileName}.txt`]);
  execGitText2(root, ["commit", "-m", fileName]);
  const source = execGitText2(root, ["rev-parse", branch]);
  const patch = runExecFileSync("git", ["-C", root, "diff", "--binary", "--full-index", base, source]);
  execGitText2(root, ["checkout", baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: "issue", slug: "clean" },
    rootPath: "issues/open/clean",
    branch,
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: "2026-08-14T00:00:00.000Z"
  });
  return { root, baseBranch, base, branch, source };
}
function testHeldTargetRefusal(operations) {
  const { execGitText: execGitText2, runMergeWithGuardEffects, writeFixtureFile } = operations;
  const prepared = prepareReplayFixture(operations, "held");
  writeFixtureFile(prepared.root, "issues/open/clean/state.yaml", `slug: clean
phase: I-ready
created: '2026-05-31T08:17:17+02:00'
merge_hold: yes
`);
  const stagePath = mergeReplayStagePath(prepared.root, "issue:clean");
  const stageBefore = fs10.readFileSync(stagePath, "utf8");
  const headBefore = execGitText2(prepared.root, ["rev-parse", "HEAD"]);
  const sourceBefore = execGitText2(prepared.root, ["rev-parse", prepared.branch]);
  let replayProbeRead = false;
  let gateRead = false;
  const effects = {
    ...operations.guardEffects,
    isMergeReplayLanded: () => {
      replayProbeRead = true;
      return true;
    },
    readMergeGate: () => {
      gateRead = true;
      return { kind: "satisfied", entryId: "held-test", command: "held-test" };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(prepared.root, "clean", effects), "merge hold");
  assert2(!replayProbeRead && !gateRead, "expected the hold refusal before replay and gate reads");
  assert2(fs10.readFileSync(stagePath, "utf8") === stageBefore, "expected hold refusal to preserve prepared replay");
  assert2(execGitText2(prepared.root, ["rev-parse", "HEAD"]) === headBefore, "expected hold refusal to preserve HEAD");
  assert2(execGitText2(prepared.root, ["rev-parse", prepared.branch]) === sourceBefore, "expected hold refusal to preserve the source branch");
  fs10.rmSync(prepared.root, { recursive: true, force: true });
}
function testFailedVerificationGateRefusal(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMergeWithGuardEffects } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  execGitText2(root, ["commit", "--allow-empty", "-m", "failed gate source"]);
  const sourceBefore = execGitText2(root, ["rev-parse", "worktree-clean"]);
  execGitText2(root, ["checkout", baseBranch]);
  const headBefore = execGitText2(root, ["rev-parse", "HEAD"]);
  let gateRead = false;
  const effects = {
    ...operations.guardEffects,
    readMergeGate: () => {
      gateRead = true;
      return { kind: "blocked", reason: "failed-full-entry" };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(root, "clean", effects), verificationLedgerRepoPath("issue:clean"));
  assert2(gateRead, "expected the verification gate to be read");
  assert2(execGitText2(root, ["rev-parse", "HEAD"]) === headBefore, "expected gate refusal to preserve HEAD");
  assert2(execGitText2(root, ["rev-parse", "worktree-clean"]) === sourceBefore, "expected gate refusal to preserve branch");
  assert2(!fs10.existsSync(mergeReplayStagePath(root, "issue:clean")), "expected gate refusal before replay staging");
  fs10.rmSync(root, { recursive: true, force: true });
}
function testMissingManagedWorktree(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMergeWithGuardEffects } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  execGitText2(root, ["commit", "--allow-empty", "-m", "missing worktree source"]);
  execGitText2(root, ["checkout", baseBranch]);
  const headBefore = execGitText2(root, ["rev-parse", "HEAD"]);
  let gateRead = false;
  const effects = {
    ...operations.guardEffects,
    resolveManagedWorktree: () => {
      return;
    },
    readMergeGate: () => {
      gateRead = true;
      throw new Error("verification gate must not be read");
    }
  };
  assertThrows(() => runMergeWithGuardEffects(root, "clean", effects), '"target":"issue:clean","worktree":"clean"');
  assert2(!gateRead, "expected missing worktree refusal before the verification gate");
  assert2(execGitText2(root, ["rev-parse", "HEAD"]) === headBefore, "expected missing worktree to preserve HEAD");
  assert2(!fs10.existsSync(mergeReplayStagePath(root, "issue:clean")), "expected missing worktree before replay staging");
  fs10.rmSync(root, { recursive: true, force: true });
}
function testProductionVerificationGate(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runProductionMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  writeFixtureFile(root, "issues/open/clean/implementation/plan.md", `# Plan

Fixture plan.
`);
  execGitText2(root, ["add", "issues/open/clean/implementation/plan.md"]);
  execGitText2(root, ["commit", "-m", "clean plan"]);
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  execGitText2(root, ["commit", "--allow-empty", "-m", "production gate source"]);
  const sourceBefore = execGitText2(root, ["rev-parse", "worktree-clean"]);
  execGitText2(root, ["checkout", baseBranch]);
  const headBefore = execGitText2(root, ["rev-parse", "HEAD"]);
  const managedWorktreePath = path13.join(root, "issues/worktrees/clean");
  fs10.mkdirSync(path13.dirname(managedWorktreePath), { recursive: true });
  let managedWorktreeAdded = false;
  try {
    execGitText2(root, ["worktree", "add", managedWorktreePath, "worktree-clean"]);
    managedWorktreeAdded = true;
    let thrown;
    try {
      runProductionMerge(root, "clean");
    } catch (error) {
      assert2(error instanceof Error, "expected production gate refusal to throw an Error");
      thrown = error;
    }
    assert2(thrown !== undefined, "expected production verification gate refusal");
    assert2(thrown.message.includes("no-full-entry"), "expected production gate reason");
    assert2(thrown.message.includes(verificationLedgerRepoPath("issue:clean")), "expected production gate ledger path");
    assert2(execGitText2(root, ["rev-parse", "HEAD"]) === headBefore, "expected gate refusal to preserve HEAD");
    assert2(execGitText2(root, ["rev-parse", "worktree-clean"]) === sourceBefore, "expected gate refusal to preserve branch");
    assert2(!fs10.existsSync(mergeReplayStagePath(root, "issue:clean")), "expected gate refusal before replay staging");
  } finally {
    if (managedWorktreeAdded)
      execGitText2(root, ["worktree", "remove", "--force", managedWorktreePath]);
    fs10.rmSync(root, { recursive: true, force: true });
  }
}
function testPreparedReplayRefusal(operations) {
  const { execGitText: execGitText2, runMergeWithGuardEffects } = operations;
  const prepared = prepareReplayFixture(operations, "prepared");
  const stagePath = mergeReplayStagePath(prepared.root, "issue:clean");
  const stageBefore = fs10.readFileSync(stagePath, "utf8");
  const headBefore = execGitText2(prepared.root, ["rev-parse", "HEAD"]);
  let gateRead = false;
  const effects = {
    ...operations.guardEffects,
    readMergeGate: () => {
      gateRead = true;
      return { kind: "blocked", reason: "stale-full-entry" };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(prepared.root, "clean", effects), "stale-full-entry");
  assert2(gateRead, "expected a merely prepared replay to require the gate");
  assert2(fs10.readFileSync(stagePath, "utf8") === stageBefore, "expected prepared replay refusal to preserve the stage");
  assert2(execGitText2(prepared.root, ["rev-parse", "HEAD"]) === headBefore, "expected prepared replay to preserve HEAD");
  fs10.rmSync(prepared.root, { recursive: true, force: true });
}
function testLandedReplayExemption(operations) {
  const { execGitText: execGitText2, runMergeWithGuardEffects, writeFixtureFile } = operations;
  const prepared = prepareReplayFixture(operations, "landed");
  execGitText2(prepared.root, ["merge", prepared.branch, "--no-edit"]);
  const landedHead = execGitText2(prepared.root, ["rev-parse", "HEAD"]);
  writeFixtureFile(prepared.root, "src/after-landing.txt", `after landing
`);
  execGitText2(prepared.root, ["add", "src/after-landing.txt"]);
  execGitText2(prepared.root, ["commit", "-m", "after landing"]);
  let gateRead = false;
  const effects = {
    ...operations.guardEffects,
    resolveManagedWorktree: () => {
      return;
    },
    readMergeGate: () => {
      gateRead = true;
      return { kind: "blocked", reason: "failed-full-entry" };
    }
  };
  const result = runMergeWithGuardEffects(prepared.root, "clean", effects);
  assert2(result.type === "merge-commit" && result.commits === 0, "expected landed replay recovery to succeed");
  assert2(!gateRead, "expected landed replay to be the only verification gate exemption");
  assert2(!fs10.existsSync(mergeReplayStagePath(prepared.root, "issue:clean")), "expected landed replay stage cleanup");
  assert2(readMergeReplayProvenance(prepared.root).some((record) => record.target.target === "issue" && record.target.slug === "clean" && record.head === landedHead), "expected landed replay recovery to record the original landed head");
  fs10.rmSync(prepared.root, { recursive: true, force: true });
}
function testRealManagedWorktreeRecovery(operations) {
  const { execGitText: execGitText2, runMergeWithGuardEffects } = operations;
  const prepared = prepareReplayFixture(operations, "real-managed");
  const managedWorktreePath = path13.join(prepared.root, "issues/worktrees/clean");
  fs10.mkdirSync(path13.dirname(managedWorktreePath), { recursive: true });
  let managedWorktreeAdded = false;
  try {
    execGitText2(prepared.root, ["branch", "worktree-managed", prepared.base]);
    execGitText2(prepared.root, ["worktree", "add", managedWorktreePath, "worktree-managed"]);
    managedWorktreeAdded = true;
    execGitText2(prepared.root, ["merge", prepared.branch, "--no-edit"]);
    const effects = {
      ...operations.guardEffects,
      resolveManagedWorktree
    };
    const result = runMergeWithGuardEffects(prepared.root, "clean", effects);
    assert2(result.type === "merge-commit" && result.commits === 0, "expected real managed-worktree recovery");
  } finally {
    if (managedWorktreeAdded)
      execGitText2(prepared.root, ["worktree", "remove", "--force", managedWorktreePath]);
    fs10.rmSync(prepared.root, { recursive: true, force: true });
  }
}
function testParkedTargetRefusal(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const parkedRoot = createFixtureRepo();
  const parkedBaseBranch = execGitText2(parkedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(parkedRoot, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(parkedRoot, "src/feature.txt", `feature
`);
  execGitText2(parkedRoot, ["add", "src/feature.txt"]);
  execGitText2(parkedRoot, ["commit", "-m", "feature"]);
  execGitText2(parkedRoot, ["checkout", parkedBaseBranch]);
  const parkedHead = execGitText2(parkedRoot, ["rev-parse", "HEAD"]);
  writeFixtureFile(parkedRoot, "issues/open/clean/run-status.yaml", `next_step: merge.park
`);
  assertThrows(() => runMerge(parkedRoot, "clean"), "not released");
  fs10.rmSync(path13.join(parkedRoot, "issues/open/clean/run-status.yaml"));
  assertThrows(() => runMerge(parkedRoot, "clean"), "not released");
  assert2(execGitText2(parkedRoot, ["rev-parse", "HEAD"]) === parkedHead, "expected the parked refusal to leave HEAD unchanged");
}
function testDrillMergeRejection(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  writeFixtureFile(root, "issues/open/clean/state.yaml", `slug: clean
phase: D-merge
created: '2026-05-31T08:17:17+02:00'
drill: true
`);
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(root, "src/feature.txt", `feature
`);
  execGitText2(root, ["add", "src/feature.txt"]);
  execGitText2(root, ["commit", "-m", "drill branch"]);
  execGitText2(root, ["checkout", baseBranch]);
  assertThrows(() => runMerge(root, "clean"), "merge excludes drill target");
  fs10.rmSync(root, { recursive: true, force: true });
}
function runMergeBranchGateSelfTests(operations) {
  testHeldTargetRefusal(operations);
  testFailedVerificationGateRefusal(operations);
  testMissingManagedWorktree(operations);
  testProductionVerificationGate(operations);
  testPreparedReplayRefusal(operations);
  testLandedReplayExemption(operations);
  testRealManagedWorktreeRecovery(operations);
  testParkedTargetRefusal(operations);
  testDrillMergeRejection(operations);
}

// issues/.scripts/merge-replay-provenance-self-test.ts
import assert3 from "assert/strict";
import { createHash as createHash4 } from "crypto";
import * as fs11 from "fs";
import * as path14 from "path";
function testUnrelatedNoteIsolation(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const unreachableCommit = "0".repeat(40);
  const unrelatedObject = execGitText2(root, ["rev-parse", "HEAD^{tree}"]);
  const patchDigest = createHash4("sha256").update(Buffer.alloc(0)).digest("hex");
  writeFixtureFile(root, ".planted-merge-replay-note.json", JSON.stringify({
    protocol: MERGE_REPLAY_PROTOCOL,
    records: [
      {
        protocol: MERGE_REPLAY_PROTOCOL,
        recordId: `issue:planted|${unrelatedObject}|${patchDigest}`,
        target: { target: "issue", slug: "planted" },
        rootPath: "issues/open/planted",
        source: { branch: "worktree-planted", commit: unreachableCommit },
        base: unreachableCommit,
        head: unrelatedObject,
        patch: { encoding: "base64", sha256: patchDigest, data: "" },
        recordedAt: "2026-08-14T00:00:00.000Z"
      }
    ]
  }));
  execGitText2(root, [
    "notes",
    `--ref=${MERGE_REPLAY_NOTES_REF}`,
    "add",
    "--force",
    "-F",
    ".planted-merge-replay-note.json",
    unrelatedObject
  ]);
  fs11.rmSync(path14.join(root, ".planted-merge-replay-note.json"));
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(root, "src/isolation.txt", `isolation
`);
  execGitText2(root, ["add", "src/isolation.txt"]);
  execGitText2(root, ["commit", "-m", "isolation source"]);
  execGitText2(root, ["checkout", baseBranch]);
  const result = runMerge(root, "clean");
  const head = execGitText2(root, ["rev-parse", "HEAD"]);
  assert3(result.type === "fast-forward" && result.commits === 1, "expected unrelated note merge to succeed");
  assert3.throws(() => readMergeReplayProvenance(root), /Merge replay base commit is not reachable/);
  execGitText2(root, ["notes", `--ref=${MERGE_REPLAY_NOTES_REF}`, "remove", unrelatedObject]);
  const replay = readMergeReplayProvenance(root).find((record) => record.target.target === "issue" && record.target.slug === "clean" && record.head === head);
  assert3(replay !== undefined, "expected unrelated note merge replay provenance to round-trip");
  fs11.rmSync(root, { recursive: true, force: true });
}
function testSameHeadRetention(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(root, "src/same-head.txt", `same head
`);
  execGitText2(root, ["add", "src/same-head.txt"]);
  execGitText2(root, ["commit", "-m", "same head source"]);
  execGitText2(root, ["branch", "worktree-sample"]);
  execGitText2(root, ["checkout", baseBranch]);
  const firstResult = runMerge(root, "clean");
  const head = execGitText2(root, ["rev-parse", "HEAD"]);
  const firstRecord = readMergeReplayProvenance(root).find((record) => record.target.target === "issue" && record.target.slug === "clean" && record.head === head);
  assert3(firstResult.type === "fast-forward" && firstRecord !== undefined, "expected first same-head record");
  const secondResult = runMerge(root, "sample");
  const records = readMergeReplayProvenance(root).filter((record) => record.head === head);
  const secondRecord = records.find((record) => record.target.target === "issue" && record.target.slug === "sample");
  assert3(secondResult.type === "fast-forward" && secondResult.commits === 0 && secondRecord !== undefined && records.some((record) => record.recordId === firstRecord.recordId) && records.some((record) => record.recordId === secondRecord.recordId), "expected both same-head merge replay records to be retained");
  fs11.rmSync(root, { recursive: true, force: true });
}
function runMergeReplayProvenanceSelfTests(operations) {
  testUnrelatedNoteIsolation(operations);
  testSameHeadRetention(operations);
}

// issues/.scripts/merge-branch-self-test.ts
function assertPatchRecreatesHead(operations, request) {
  const { root, base, head, patch } = request;
  const replayPath = path15.join(root, ".replay-tree");
  operations.execGitText(root, ["worktree", "add", "--detach", replayPath, base]);
  try {
    if (patch.length > 0)
      runExecFileSync("git", ["-C", replayPath, "apply", "--binary"], { input: patch });
    operations.execGitText(replayPath, ["add", "--all"]);
    runExecFileSync("git", ["-C", replayPath, "diff", "--cached", "--quiet", head], { stdio: "ignore" });
  } finally {
    operations.execGitText(root, ["worktree", "remove", "--force", replayPath]);
  }
}
function testCleanAndOwnedMerge(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const cleanRoot = createFixtureRepo();
  const cleanBaseBranch = execGitText2(cleanRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const cleanPreMergeHead = execGitText2(cleanRoot, ["rev-parse", "HEAD"]);
  execGitText2(cleanRoot, ["checkout", "-b", "worktree-clean"]);
  const cleanBulk = Array.from({ length: 4096 }, (_, index) => `feature ${index} ${"x".repeat(48)}`).join(`
`);
  writeFixtureFile(cleanRoot, "src/feature.txt", `${cleanBulk}
`);
  execGitText2(cleanRoot, ["add", "src/feature.txt"]);
  execGitText2(cleanRoot, ["commit", "-m", "feature"]);
  const cleanSourceCommit = execGitText2(cleanRoot, ["rev-parse", "worktree-clean"]);
  const cleanPatch = runExecFileSync("git", ["-C", cleanRoot, "diff", "--binary", "--full-index", cleanPreMergeHead, cleanSourceCommit], { encoding: "utf8" });
  execGitText2(cleanRoot, ["checkout", cleanBaseBranch]);
  const cleanResult = runMerge(cleanRoot, "clean");
  assert2(cleanResult.type === "fast-forward" && cleanResult.commits === 1, "expected clean branch to merge");
  const cleanHead = execGitText2(cleanRoot, ["rev-parse", "HEAD"]);
  const cleanReplay = readMergeReplayProvenance(cleanRoot).find((record) => record.target.target === "issue" && record.target.slug === "clean" && record.head === cleanHead);
  assert2(cleanReplay !== undefined && cleanReplay.base === cleanPreMergeHead && cleanReplay.source.commit === cleanSourceCommit && cleanPatch.length > 200000 && mergeReplayPatchText(cleanReplay) === cleanPatch, "expected fast-forward merge replay provenance to preserve base, source, head, and patch");
  assertPatchRecreatesHead(operations, {
    root: cleanRoot,
    base: cleanPreMergeHead,
    head: cleanHead,
    patch: mergeReplayPatchBytes(cleanReplay)
  });
  execGitText2(cleanRoot, ["branch", "-D", "worktree-clean"]);
  assert2(readMergeReplayProvenance(cleanRoot).some((record) => record.head === cleanHead && record.target.target === "issue" && record.target.slug === "clean"), "expected merge replay provenance to survive source branch deletion");
  testOwnedArtifactsMerge(operations);
}
function testOwnedArtifactsMerge(operations) {
  const { createFixtureRepo, execGitText: execGitText2, isAncestor, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const base = execGitText2(root, ["rev-parse", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-sample"]);
  writeFixtureFile(root, "issues/open/sample/state.yaml", `slug: sample
phase: C-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(root, "issues/open/sample/implementation/plan.md", `# Plan

Worktree plan.
`);
  writeFixtureFile(root, "issues/open/sample/implementation/codex.md", `# Codex
`);
  execGitText2(root, ["add", "issues/open/sample"]);
  execGitText2(root, ["commit", "-m", "own artifacts"]);
  const source = execGitText2(root, ["rev-parse", "HEAD"]);
  execGitText2(root, ["checkout", baseBranch]);
  const result = runMerge(root, "sample");
  assert2(result.type === "merge-commit" && result.commits === 1, "expected own artifacts to force a merge commit");
  const replay = readMergeReplayProvenance(root).find((record) => record.target.target === "issue" && record.target.slug === "sample");
  const landedHead = execGitText2(root, ["rev-parse", "HEAD"]);
  assert2(replay !== undefined && replay.base === base && replay.head === landedHead, "expected landed replay identity");
  assertPatchRecreatesHead(operations, { root, base, head: landedHead, patch: mergeReplayPatchBytes(replay) });
  assert2(execGitText2(root, ["rev-parse", "HEAD"]) !== source, "expected own artifact merge not to fast-forward");
  assert2(isAncestor(root, source, "HEAD"), "expected own artifact branch to be merged");
  assert2(execGitText2(root, ["show", `${base}:issues/open/sample/state.yaml`]) === execGitText2(root, ["show", "HEAD:issues/open/sample/state.yaml"]), "expected own state to keep control-root content");
  assert2(execGitText2(root, ["show", `${base}:issues/open/sample/implementation/plan.md`]) === execGitText2(root, ["show", "HEAD:issues/open/sample/implementation/plan.md"]), "expected own plan to keep control-root content");
  assert2(!fs12.existsSync(path15.join(root, "issues/open/sample/implementation/codex.md")), "expected branch-added own artifact to be discarded");
}
function testPreparedReplayRecovery(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const base = execGitText2(root, ["rev-parse", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(root, "src/crash.txt", `crash
`);
  execGitText2(root, ["add", "src/crash.txt"]);
  execGitText2(root, ["commit", "-m", "crash source"]);
  const source = execGitText2(root, ["rev-parse", "HEAD"]);
  const patch = runExecFileSync("git", ["-C", root, "diff", "--binary", "--full-index", base, source]);
  execGitText2(root, ["checkout", baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: "issue", slug: "clean" },
    rootPath: "issues/open/clean",
    branch: "worktree-clean",
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: "2026-08-14T00:00:00.000Z"
  });
  execGitText2(root, ["merge", "worktree-clean", "--no-edit"]);
  const landedHead = execGitText2(root, ["rev-parse", "HEAD"]);
  writeFixtureFile(root, "src/unrelated.txt", `unrelated
`);
  execGitText2(root, ["add", "src/unrelated.txt"]);
  execGitText2(root, ["commit", "-m", "unrelated later commit"]);
  const unrelatedHead = execGitText2(root, ["rev-parse", "HEAD"]);
  assert2(unrelatedHead !== landedHead, "expected an unrelated commit after the landed merge");
  const retry = runMerge(root, "clean");
  assert2(retry.type === "merge-commit" && retry.commits === 0, "expected prepared stage crash recovery");
  const recovered = readMergeReplayProvenance(root).find((record) => record.target.target === "issue" && record.target.slug === "clean");
  assert2(recovered !== undefined && recovered.base === base && recovered.source.commit === source && recovered.head === landedHead, "expected crash recovery to preserve original base/source and earliest landed head");
  assertPatchRecreatesHead(operations, { root, base, head: landedHead, patch: mergeReplayPatchBytes(recovered) });
  fs12.rmSync(root, { recursive: true, force: true });
}
function testReplayRecoveryAfterNoteFailure(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const base = execGitText2(root, ["rev-parse", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  writeFixtureFile(root, "src/recovery.txt", `recovery
`);
  execGitText2(root, ["add", "src/recovery.txt"]);
  execGitText2(root, ["commit", "-m", "recovery source"]);
  const source = execGitText2(root, ["rev-parse", "HEAD"]);
  const patch = runExecFileSync("git", ["-C", root, "diff", "--binary", "--full-index", base, source]);
  execGitText2(root, ["checkout", baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: "issue", slug: "clean" },
    rootPath: "issues/open/clean",
    branch: "worktree-clean",
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: "2026-08-14T00:00:00.000Z"
  });
  execGitText2(root, ["merge", "worktree-clean", "--no-edit"]);
  const head = execGitText2(root, ["rev-parse", "HEAD"]);
  assertThrows(() => finalizeStagedMergeReplay({
    execRoot: root,
    targetKey: "issue:clean",
    headCommit: head,
    writeNote: () => {
      throw new Error("injected note write failure");
    }
  }), "injected note write failure");
  execGitText2(root, ["branch", "-D", "worktree-clean"]);
  const retry = runMerge(root, "clean");
  assert2(retry.type === "merge-commit" && retry.commits === 0, "expected retry to recover a landed merge without re-merging");
  const recovered = readMergeReplayProvenance(root).find((record) => record.target.target === "issue" && record.target.slug === "clean");
  assert2(recovered !== undefined && recovered.base === base && recovered.source.commit === source && recovered.head === head, "expected note retry to preserve exact base/source/head");
  assertPatchRecreatesHead(operations, { root, base, head, patch: mergeReplayPatchBytes(recovered) });
  assert2(readMergeReplayProvenance(root).some((record) => record.head === head), "expected recovered note to survive branch deletion");
  fs12.rmSync(root, { recursive: true, force: true });
}
function testAlreadyMergedBranch(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText2(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(root, ["checkout", "-b", "worktree-clean"]);
  execGitText2(root, ["checkout", baseBranch]);
  const result = runMerge(root, "clean");
  assert2(result.type === "fast-forward" && result.commits === 0, "expected an already merged branch to remain a no-op");
  assert2(readMergeReplayProvenance(root).some((record) => record.target.target === "issue" && record.target.slug === "clean" && record.patch.data === ""), "expected an empty replay patch for a no-op merge");
  fs12.rmSync(root, { recursive: true, force: true });
}
function testSeriesArtifactMerge(operations) {
  const { createFixtureRepo, execGitText: execGitText2, isAncestor, runMerge, writeFixtureFile } = operations;
  const seriesRoot = createFixtureRepo();
  const seriesBaseBranch = execGitText2(seriesRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const seriesPreMergeHead = execGitText2(seriesRoot, ["rev-parse", "HEAD"]);
  execGitText2(seriesRoot, ["checkout", "-b", "worktree-leaf"]);
  writeFixtureFile(seriesRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `# Leaf plan

Worktree plan.
`);
  writeFixtureFile(seriesRoot, "issues/open/series/01-leaf/01p-leaf/implementation/codex.md", `# Codex
`);
  writeFixtureFile(seriesRoot, "issues/open/series/state.yaml", `series: series
created: '2026-05-31T08:17:17+02:00'
leaves:
  leaf: { phase: C-ready, created: '2026-05-31T08:17:17+02:00' }
  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }
`);
  writeFixtureFile(seriesRoot, "issues/open/series/SERIES.md", `# series worktree snapshot

| Order | Mode | Leaf | File |
|---|---|---|---|
| 01 | p | leaf | \`01-leaf/01p-leaf/\` |
| 02 | p | sibling | \`02-sibling/02p-sibling/\` |
`);
  execGitText2(seriesRoot, ["add", "issues/open/series"]);
  execGitText2(seriesRoot, ["commit", "-m", "series leaf artifacts"]);
  const seriesBranchTip = execGitText2(seriesRoot, ["rev-parse", "HEAD"]);
  execGitText2(seriesRoot, ["checkout", seriesBaseBranch]);
  const seriesResult = runMerge(seriesRoot, "leaf");
  assert2(seriesResult.type === "merge-commit" && isAncestor(seriesRoot, seriesBranchTip, "HEAD"), "expected series leaf artifacts to merge without override");
  for (const repoPath of [
    "issues/open/series/01-leaf/01p-leaf/implementation/plan.md",
    "issues/open/series/state.yaml",
    "issues/open/series/SERIES.md"
  ]) {
    assert2(execGitText2(seriesRoot, ["show", `${seriesPreMergeHead}:${repoPath}`]) === execGitText2(seriesRoot, ["show", `HEAD:${repoPath}`]), `expected ${repoPath} to keep control-root content`);
  }
  assert2(!fs12.existsSync(path15.join(seriesRoot, "issues/open/series/01-leaf/01p-leaf/implementation/codex.md")), "expected branch-added leaf artifact to be discarded");
}
function testForeignArtifactRejection(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const foreignSeriesRoot = createFixtureRepo();
  const foreignSeriesBaseBranch = execGitText2(foreignSeriesRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(foreignSeriesRoot, ["checkout", "-b", "worktree-leaf"]);
  writeFixtureFile(foreignSeriesRoot, "issues/open/series/02-sibling/02p-sibling/implementation/plan.md", `# Changed sibling
`);
  writeFixtureFile(foreignSeriesRoot, "issues/open/other/state.yaml", `slug: other
phase: C-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(foreignSeriesRoot, "issues/open/series.md", `# Changed series seed
`);
  writeFixtureFile(foreignSeriesRoot, "issues/open/series/01-leaf/01p-leaf-extra/state.yaml", `foreign
`);
  execGitText2(foreignSeriesRoot, ["add", "issues/open"]);
  execGitText2(foreignSeriesRoot, ["commit", "-m", "foreign artifacts"]);
  execGitText2(foreignSeriesRoot, ["checkout", foreignSeriesBaseBranch]);
  for (const expectedPath of [
    "issues/open/series/02-sibling/02p-sibling/implementation/plan.md",
    "issues/open/other/state.yaml",
    "issues/open/series.md",
    "issues/open/series/01-leaf/01p-leaf-extra/state.yaml"
  ]) {
    assertThrows(() => runMerge(foreignSeriesRoot, "leaf"), expectedPath);
  }
}
function testOwnedConflictResolution(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const ownConflictRoot = createFixtureRepo();
  const ownConflictBaseBranch = execGitText2(ownConflictRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(ownConflictRoot, ["checkout", "-b", "worktree-leaf"]);
  writeFixtureFile(ownConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `branch version
`);
  execGitText2(ownConflictRoot, ["add", "."]);
  execGitText2(ownConflictRoot, ["commit", "-m", "branch conflict"]);
  execGitText2(ownConflictRoot, ["checkout", ownConflictBaseBranch]);
  writeFixtureFile(ownConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `control version
`);
  execGitText2(ownConflictRoot, ["add", "."]);
  execGitText2(ownConflictRoot, ["commit", "-m", "control conflict"]);
  const ownConflictResult = runMerge(ownConflictRoot, "leaf");
  assert2(ownConflictResult.type === "merge-commit" && fs12.readFileSync(path15.join(ownConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md"), "utf8").trim() === "control version", "expected own-only conflict to keep control-root content");
}
function testMixedConflictPreservation(operations) {
  const { conflictedPaths, createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const mixedConflictRoot = createFixtureRepo();
  const mixedConflictBaseBranch = execGitText2(mixedConflictRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(mixedConflictRoot, ["checkout", "-b", "worktree-leaf"]);
  writeFixtureFile(mixedConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `branch version
`);
  writeFixtureFile(mixedConflictRoot, "src/base.txt", `branch version
`);
  execGitText2(mixedConflictRoot, ["add", "."]);
  execGitText2(mixedConflictRoot, ["commit", "-m", "branch mixed conflict"]);
  const mixedConflictSource = execGitText2(mixedConflictRoot, ["rev-parse", "HEAD"]);
  execGitText2(mixedConflictRoot, ["checkout", mixedConflictBaseBranch]);
  writeFixtureFile(mixedConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `control version
`);
  writeFixtureFile(mixedConflictRoot, "src/base.txt", `control version
`);
  execGitText2(mixedConflictRoot, ["add", "."]);
  execGitText2(mixedConflictRoot, ["commit", "-m", "control mixed conflict"]);
  const mixedConflictPreMergeHead = execGitText2(mixedConflictRoot, ["rev-parse", "HEAD"]);
  assertThrows(() => runMerge(mixedConflictRoot, "leaf"), "Merge conflict");
  assert2(fs12.existsSync(mergeReplayStagePath(mixedConflictRoot, "series:series:leaf")), "expected mixed conflict to retain its prepared replay stage");
  const mixedMergeHeadPath = execGitText2(mixedConflictRoot, ["rev-parse", "--git-path", "MERGE_HEAD"]);
  assert2(fs12.existsSync(path15.resolve(mixedConflictRoot, mixedMergeHeadPath)), "expected mixed conflict to preserve MERGE_HEAD");
  assert2(conflictedPaths(mixedConflictRoot).join(`
`) === "src/base.txt", "expected only the semantic path to remain unmerged");
  assert2(fs12.readFileSync(path15.join(mixedConflictRoot, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md"), "utf8").trim() === "control version", "expected mixed conflict to keep the control-root plan");
  assert2(execGitText2(mixedConflictRoot, ["rev-parse", "HEAD"]) === mixedConflictPreMergeHead, "expected mixed conflict not to create a merge commit");
  writeFixtureFile(mixedConflictRoot, "src/base.txt", `resolved version
`);
  execGitText2(mixedConflictRoot, ["add", "src/base.txt"]);
  execGitText2(mixedConflictRoot, ["commit", "-m", "resolve mixed conflict"]);
  const mixedConflictLandedHead = execGitText2(mixedConflictRoot, ["rev-parse", "HEAD"]);
  const mixedRetry = runMerge(mixedConflictRoot, "leaf");
  assert2(mixedRetry.type === "merge-commit" && mixedRetry.commits === 0, "expected mixed conflict replay recovery");
  const mixedReplay = readMergeReplayProvenance(mixedConflictRoot).find((record) => record.target.target === "series" && record.target.series === "series" && record.target.leaf === "leaf");
  assert2(mixedReplay !== undefined && mixedReplay.base === mixedConflictPreMergeHead && mixedReplay.source.commit === mixedConflictSource && mixedReplay.head === mixedConflictLandedHead, "expected mixed conflict recovery to preserve the original staged identity");
  const mixedPatch = mergeReplayPatchBytes(mixedReplay);
  assert2(createHash5("sha256").update(mixedPatch).digest("hex") === mixedReplay.patch.sha256, "expected a valid replay digest");
  assertPatchRecreatesHead(operations, {
    root: mixedConflictRoot,
    base: mixedConflictPreMergeHead,
    head: mixedConflictLandedHead,
    patch: mixedPatch
  });
  fs12.rmSync(mixedConflictRoot, { recursive: true, force: true });
}
function testCrossIssueArtifactRejection(operations) {
  const { createFixtureRepo, execGitText: execGitText2, runMerge, writeFixtureFile } = operations;
  const blockedRoot = createFixtureRepo();
  const blockedBaseBranch = execGitText2(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  execGitText2(blockedRoot, ["checkout", "-b", "worktree-blocked"]);
  writeFixtureFile(blockedRoot, "issues/open/sample/state.yaml", `slug: sample
phase: C-ready
created: '2026-05-31T08:17:17+02:00'
`);
  execGitText2(blockedRoot, ["add", "issues/open/sample/state.yaml"]);
  execGitText2(blockedRoot, ["commit", "-m", "state"]);
  execGitText2(blockedRoot, ["checkout", blockedBaseBranch]);
  assertThrows(() => runMerge(blockedRoot, "blocked"), "cross-issue artifact deltas");
  assert2(execGitText2(blockedRoot, ["rev-parse", "--abbrev-ref", "HEAD"]) === blockedBaseBranch, "expected blocked merge to leave current branch unchanged");
}
function runMergeBranchSelfTest(operations) {
  runMergeBranchGateSelfTests(operations);
  testPreparedReplayRecovery(operations);
  testReplayRecoveryAfterNoteFailure(operations);
  runMergeReplayProvenanceSelfTests(operations);
  testAlreadyMergedBranch(operations);
  testCleanAndOwnedMerge(operations);
  testSeriesArtifactMerge(operations);
  testForeignArtifactRejection(operations);
  testOwnedConflictResolution(operations);
  testMixedConflictPreservation(operations);
  testCrossIssueArtifactRejection(operations);
  console.log("merge-branch: self-test ok");
}

// issues/.scripts/merge-branch.ts
class MergeError extends Error {
}

class MergeConflictError extends Error {
  result;
  constructor(result) {
    super("Merge conflict");
    this.result = result;
  }
}
function execGitText2(root, args) {
  return runExecFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}
function execGitOutput(root, args) {
  return runExecFileSync("git", ["-C", root, ...args]);
}
function isAncestor(root, ancestor, descendant) {
  const result = classifyCommitContainment({
    controlRoot: root,
    target: "merge-branch",
    candidate: ancestor,
    descendant
  });
  if (result.outcome === "contained")
    return true;
  if (result.outcome === "not-contained")
    return false;
  throw new MergeError(`Unable to inspect merge ancestry: ${JSON.stringify(result)}`);
}
function branchExists(root, branch) {
  const result = runSpawnSync("git", ["-C", root, "rev-parse", "--verify", branch], {
    stdio: ["ignore", "ignore", "ignore"]
  });
  return result.status === 0;
}
function branchIssueArtifactDeltas(root, branch, ownership, issuesRoot) {
  const base = execGitText2(root, ["merge-base", "HEAD", branch]);
  const raw = execGitText2(root, ["diff", "--name-only", base, branch, "--", `${normalizeRepoPath(issuesRoot)}/`]);
  const paths = raw.length === 0 ? [] : raw.split(/\r?\n/);
  return {
    own: paths.filter((repoPath) => isOwnedIssueArtifactPath(ownership, repoPath)),
    cross: paths.filter((repoPath) => !isOwnedIssueArtifactPath(ownership, repoPath))
  };
}
function mergeFailedWithConflict(result) {
  return result.stderr.includes("CONFLICT") || result.stdout.includes("CONFLICT") || result.stderr.includes("Automatic merge failed");
}
function conflictedPaths(root) {
  const raw = execGitText2(root, ["diff", "--name-only", "--diff-filter=U"]);
  return raw.length === 0 ? [] : raw.split(/\r?\n/);
}
function restoreOwnIssueRoot(root, preMergeHead, ownership) {
  for (const repoPath of [ownership.artifactRoot, ...ownership.sharedArtifactPaths]) {
    execGitText2(root, ["rm", "-r", "--cached", "--ignore-unmatch", "--", repoPath]);
    fs13.rmSync(path16.join(root, repoPath), { recursive: true, force: true });
    execGitText2(root, ["checkout", preMergeHead, "--", repoPath]);
  }
}
function mergeOwnIssueArtifactDeltas(execRoot, branch, ownership) {
  const commitLog = execGitText2(execRoot, ["log", `HEAD..${branch}`, "--oneline"]);
  const commits = commitLog ? commitLog.split(`
`).length : 0;
  const preMergeHead = execGitText2(execRoot, ["rev-parse", "HEAD"]);
  const result = runSpawnSync("git", ["-C", execRoot, "merge", branch, "--no-edit", "--no-ff", "--no-commit"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
  if (result.status !== 0) {
    if (!mergeFailedWithConflict(result)) {
      throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
    }
    const conflicts = conflictedPaths(execRoot);
    if (!conflicts.every((repoPath) => isOwnedIssueArtifactPath(ownership, repoPath))) {
      restoreOwnIssueRoot(execRoot, preMergeHead, ownership);
      throw new MergeConflictError({ type: "conflict", commits });
    }
  }
  restoreOwnIssueRoot(execRoot, preMergeHead, ownership);
  execGitText2(execRoot, ["commit", "--no-edit"]);
  return { type: "merge-commit", commits };
}
function assertMergeReleased(request) {
  const { execRoot, worktreeName, ownership, target: target2, targetKey, config, effects } = request;
  const runStatusPath = path16.join(execRoot, ownership.artifactRoot, "run-status.yaml");
  const record = fs13.existsSync(runStatusPath) ? load(fs13.readFileSync(runStatusPath, "utf8")) : undefined;
  const nextStep = record?.next_step;
  if (nextStep !== "merge.execute") {
    throw new MergeError(`Merge for "${worktreeName}" is not released: run-status next_step is ${JSON.stringify(nextStep ?? "absent")}. Parking is mandatory; release the parked target through "bun issues/.scripts/merge-drain.ts release".`);
  }
  if (effects.isMergeHeldTarget(execRoot, target2)) {
    const targetArguments = target2.target === "issue" ? `issue ${target2.slug}` : `series ${target2.series} ${target2.leaf}`;
    throw new MergeError(`Merge for ${JSON.stringify({ target: targetKey, hold: "yes" })} is refused by merge hold. Clear it with "bun issues/.scripts/lifecycle.ts merge-hold ${targetArguments} no --message <reason>".`);
  }
  const landedReplay = effects.isMergeReplayLanded(execRoot, targetKey);
  if (landedReplay)
    return;
  const managedWorktree = effects.resolveManagedWorktree(execRoot, config, worktreeName);
  if (managedWorktree === undefined) {
    throw new MergeError(`Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName, managedRoot: config.worktree_root })} requires a concrete managed worktree.`);
  }
  const gate = effects.readMergeGate({
    controlRoot: execRoot,
    targetKey,
    worktreePath: path16.resolve(execRoot, managedWorktree.path),
    planPath: path16.join(ownership.artifactRoot, "implementation", "plan.md")
  });
  if (gate.kind !== "satisfied") {
    throw new MergeError(`Merge for ${JSON.stringify({ target: targetKey, worktree: worktreeName })} is blocked by verification gate ${JSON.stringify({ reason: gate.reason, ledgerPath: verificationLedgerRepoPath(targetKey) })}.`);
  }
}
function ownershipTarget(ownership) {
  return ownership.kind === "standalone" ? { target: "issue", slug: ownership.slug } : { target: "series", series: ownership.series, leaf: ownership.slug };
}
function recordMergedHead(execRoot, targetKey) {
  const headCommit = execGitText2(execRoot, ["rev-parse", "HEAD"]);
  finalizeStagedMergeReplay({
    execRoot,
    targetKey,
    headCommit
  });
}
function mergeOwnWithProvenance(request) {
  try {
    const result = mergeOwnIssueArtifactDeltas(request.execRoot, request.branch, request.ownership);
    recordMergedHead(request.execRoot, request.targetKey);
    return result;
  } catch (error) {
    if (error instanceof MergeError)
      discardStagedMergeReplay(request.execRoot, request.targetKey);
    throw error;
  }
}
function mergeRegularWithProvenance(execRoot, branch, targetKey) {
  const commitLog = execGitText2(execRoot, ["log", `HEAD..${branch}`, "--oneline"]);
  const commits = commitLog ? commitLog.split(`
`).length : 0;
  const mergeType = isAncestor(execRoot, branch, "HEAD") || isAncestor(execRoot, "HEAD", branch) ? "fast-forward" : "merge-commit";
  const result = runSpawnSync("git", ["-C", execRoot, "merge", branch, "--no-edit"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
  if (result.status === 0) {
    recordMergedHead(execRoot, targetKey);
    return { type: mergeType, commits };
  }
  if (mergeFailedWithConflict(result)) {
    throw new MergeConflictError({ type: "conflict", commits });
  }
  discardStagedMergeReplay(execRoot, targetKey);
  throw new MergeError(`Merge failed: ${result.stderr || result.stdout}`);
}
function recoveredMergeResult(execRoot, targetKey, pending) {
  const recovered = pending.filter((record2) => artifactTargetKey(record2.target) === targetKey);
  if (recovered.length === 0)
    return;
  if (recovered.length !== 1)
    throw new MergeError(`Multiple pending merge replay records for ${targetKey}`);
  const record = recovered[0];
  const currentHead = execGitText2(execRoot, ["rev-parse", "HEAD"]);
  if (!isAncestor(execRoot, record.head, currentHead))
    throw new MergeError(`Recovered merge replay head is not an ancestor of current HEAD ${JSON.stringify({ targetKey, recorded: record.head, current: currentHead })}`);
  return { type: "merge-commit", commits: 0 };
}
var productionMergeGuardEffects = {
  isMergeHeldTarget,
  isMergeReplayLanded,
  resolveManagedWorktree,
  readMergeGate: readRevisionAwareMergeGate
};
function runMergeWithGuardEffects(execRoot, worktreeName, effects) {
  const config = readConfig(execRoot);
  const branch = branchForSlug(worktreeName, config);
  const ownership = resolveIssueArtifactOwnership(execRoot, worktreeName);
  const target2 = ownershipTarget(ownership);
  const targetKey = artifactTargetKey(target2);
  assertNotDrillTarget(execRoot, target2, "merge");
  assertMergeReleased({ execRoot, worktreeName, ownership, target: target2, targetKey, config, effects });
  const pending = finalizePendingMergeReplay(execRoot);
  const recovered = recoveredMergeResult(execRoot, targetKey, pending);
  if (recovered !== undefined)
    return recovered;
  if (!branchExists(execRoot, branch)) {
    throw new MergeError(`Branch "${branch}" does not exist.`);
  }
  const issueArtifactDeltas = branchIssueArtifactDeltas(execRoot, branch, ownership, activeIssuesRoot(config));
  if (issueArtifactDeltas.cross.length > 0) {
    throw new MergeError(`Branch "${branch}" carries cross-issue artifact deltas ${JSON.stringify({ paths: issueArtifactDeltas.cross, remedy: "move or author those issue artifacts from the primary checkout control root" })}`);
  }
  const baseCommit = execGitText2(execRoot, ["rev-parse", "HEAD"]);
  const sourceCommit = execGitText2(execRoot, ["rev-parse", branch]);
  const sourcePatch = execGitOutput(execRoot, ["diff", "--binary", "--full-index", baseCommit, sourceCommit]);
  stageMergeReplayProvenance({
    execRoot,
    target: target2,
    rootPath: ownership.artifactRoot,
    branch,
    sourceCommit,
    baseCommit,
    patch: sourcePatch
  });
  return issueArtifactDeltas.own.length > 0 ? mergeOwnWithProvenance({ execRoot, branch, ownership, targetKey }) : mergeRegularWithProvenance(execRoot, branch, targetKey);
}
function runMerge(execRoot, worktreeName) {
  return runMergeWithGuardEffects(execRoot, worktreeName, productionMergeGuardEffects);
}
function writeFixtureFile(root, repoPath, content) {
  const absolutePath = path16.join(root, repoPath);
  fs13.mkdirSync(path16.dirname(absolutePath), { recursive: true });
  fs13.writeFileSync(absolutePath, content, "utf8");
}
function createFixtureRepo() {
  const root = fs13.mkdtempSync(path16.join(os2.tmpdir(), "issues-merge-branch-"));
  writeFixtureFile(root, "issues/config.yaml", [
    "issues_root: issues",
    "scripts_dir: issues/.scripts",
    "worktree_root: issues/worktrees",
    "branch_prefix: worktree-",
    "grounding: none",
    ""
  ].join(`
`));
  writeFixtureFile(root, "issues/open/sample/state.yaml", `slug: sample
phase: I-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(root, "issues/open/sample/implementation/plan.md", `# Plan

Control-root plan.
`);
  writeFixtureFile(root, "issues/open/clean/state.yaml", `slug: clean
phase: I-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(root, "issues/open/blocked/state.yaml", `slug: blocked
phase: I-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(root, "issues/open/other/state.yaml", `slug: other
phase: I-ready
created: '2026-05-31T08:17:17+02:00'
`);
  writeFixtureFile(root, "issues/open/series/state.yaml", `series: series
created: '2026-05-31T08:17:17+02:00'
leaves:
  leaf: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }
  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }
`);
  writeFixtureFile(root, "issues/open/series/SERIES.md", `# series

| Order | Mode | Leaf | File |
|---|---|---|---|
| 01 | p | leaf | \`01-leaf/01p-leaf/\` |
| 02 | p | sibling | \`02-sibling/02p-sibling/\` |
`);
  writeFixtureFile(root, "issues/open/series/01-leaf/01p-leaf/implementation/plan.md", `# Leaf plan

Control-root plan.
`);
  writeFixtureFile(root, "issues/open/series/02-sibling/02p-sibling/implementation/plan.md", `# Sibling plan
`);
  writeFixtureFile(root, "issues/open/series.md", `# Series seed
`);
  for (const releasedRunStatusRoot of [
    "issues/open/sample",
    "issues/open/clean",
    "issues/open/blocked",
    "issues/open/other",
    "issues/open/series/01-leaf/01p-leaf",
    "issues/open/series/02-sibling/02p-sibling"
  ]) {
    writeFixtureFile(root, `${releasedRunStatusRoot}/run-status.yaml`, `next_step: merge.execute
`);
  }
  writeFixtureFile(root, "src/base.txt", `base
`);
  runExecFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  execGitText2(root, ["config", "user.name", "Fixture"]);
  execGitText2(root, ["config", "user.email", "fixture@example.com"]);
  execGitText2(root, ["add", "."]);
  execGitText2(root, ["commit", "-m", "fixture"]);
  return root;
}
if (import.meta.main) {
  if (process.argv.includes("--self-test")) {
    const fixtureGuardEffects = {
      isMergeHeldTarget,
      isMergeReplayLanded,
      resolveManagedWorktree: (_execRoot, config, name) => ({
        name,
        path: normalizeRepoPath(path16.join(config.worktree_root, name)),
        branch: branchForSlug(name, config)
      }),
      readMergeGate: () => ({ kind: "satisfied", entryId: "fixture", command: "fixture" })
    };
    runMergeBranchSelfTest({
      conflictedPaths,
      createFixtureRepo,
      execGitText: execGitText2,
      isAncestor,
      guardEffects: fixtureGuardEffects,
      runMerge: (execRoot, worktreeName) => runMergeWithGuardEffects(execRoot, worktreeName, fixtureGuardEffects),
      runProductionMerge: runMerge,
      runMergeWithGuardEffects,
      writeFixtureFile
    });
  } else {
    const name = process.argv[2];
    if (!name || process.argv.length !== 3) {
      console.error("Usage: merge-branch.ts <worktree-name>");
      process.exit(2);
    }
    const execRoot = runExecFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    try {
      console.log(JSON.stringify(runMerge(execRoot, name)));
    } catch (error) {
      if (error instanceof MergeConflictError) {
        console.log(JSON.stringify(error.result));
        process.exit(1);
      }
      if (!(error instanceof MergeError))
        throw error;
      console.error(error.message);
      process.exit(2);
    }
  }
}
export {
  writeFixtureFile,
  runMerge,
  isAncestor,
  execGitText2 as execGitText,
  createFixtureRepo,
  conflictedPaths
};
