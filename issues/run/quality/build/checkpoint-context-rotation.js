#!/usr/bin/env bun
// @bun
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: (newValue) => all[name] = () => newValue
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);

// issues/.scripts/issue-master/checkpoint-context-model.ts
var CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY = "checkpoint_context_rotation", CHECKPOINT_CONTEXT_ROTATION_PROTOCOL = "checkpoint-context-rotation/v1";

// issues/.scripts/node_modules/js-yaml/dist/js-yaml.mjs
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
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data))
    return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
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
var NOT_RESOLVED, MERGE_KEY, strTag, NULL_VALUES$1, nullCoreTag, nullJsonTag, NULL_VALUES, nullYaml11Tag, TRUE_VALUES$2, FALSE_VALUES$2, boolCoreTag, TRUE_VALUES$1, FALSE_VALUES$1, boolJsonTag, TRUE_VALUES, FALSE_VALUES, boolYaml11Tag, YAML_INTEGER_IMPLICIT_PATTERN$1, YAML_INTEGER_EXPLICIT_PATTERN$1, intCoreTag, YAML_INTEGER_IMPLICIT_PATTERN, YAML_INTEGER_EXPLICIT_PATTERN, intJsonTag, YAML_INTEGER_PATTERN, intYaml11Tag, YAML_FLOAT_PATTERN$1, YAML_FLOAT_SPECIAL_PATTERN$1, floatCoreTag, YAML_FLOAT_IMPLICIT_PATTERN, YAML_FLOAT_EXPLICIT_PATTERN, floatJsonTag, YAML_FLOAT_PATTERN, YAML_FLOAT_SPECIAL_PATTERN, floatYaml11Tag, mergeTag, BASE64_PATTERN, binaryTag, YAML_DATE_REGEXP, YAML_TIMESTAMP_REGEXP, timestampTag, seqTag, omapTag, pairsTag, mapTag, setTag, Schema = class Schema2 {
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
}, FAILSAFE_SCHEMA, JSON_SCHEMA, CORE_SCHEMA, YAML11_SCHEMA, realMapTag, legacyMapTag, simpleEscapeCheck, simpleEscapeMap, DEFAULT_CONSTRUCTOR_OPTIONS, NS_URI_CHAR, NS_TAG_CHAR, PATTERN_TAG_URI, PATTERN_TAG_SUFFIX, PATTERN_TAG_PREFIX, DEFAULT_PARSER_OPTIONS, DEFAULT_LOAD_OPTIONS, INVALID, VISIT_BREAK, VISIT_SKIP, ESCAPE_SEQUENCES, DEFAULT_PRESENTER_OPTIONS, DEFAULT_DUMP_SCHEMA, DEFAULT_DUMP_OPTIONS;
var init_js_yaml = __esm(() => {
  /*! js-yaml 5.2.2 https://github.com/nodeca/js-yaml @license MIT */
  NOT_RESOLVED = Symbol("NOT_RESOLVED");
  MERGE_KEY = Symbol("MERGE_KEY");
  strTag = defineScalarTag("tag:yaml.org,2002:str", {
    resolve: (source) => source,
    identify: (data) => typeof data === "string"
  });
  NULL_VALUES$1 = [
    "",
    "~",
    "null",
    "Null",
    "NULL"
  ];
  nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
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
  nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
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
  NULL_VALUES = [
    "",
    "~",
    "null",
    "Null",
    "NULL"
  ];
  nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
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
  TRUE_VALUES$2 = [
    "true",
    "True",
    "TRUE"
  ];
  FALSE_VALUES$2 = [
    "false",
    "False",
    "FALSE"
  ];
  boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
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
  TRUE_VALUES$1 = ["true"];
  FALSE_VALUES$1 = ["false"];
  boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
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
  TRUE_VALUES = [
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
  FALSE_VALUES = [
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
  boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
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
  YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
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
  YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
  YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
    implicit: true,
    implicitFirstChars: ["-", ..."0123456789"],
    resolve: resolveYamlInteger$1,
    identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
    represent: (object) => object.toString(10)
  });
  YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
  intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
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
  YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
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
  YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
  YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
    implicit: true,
    implicitFirstChars: ["-", ..."0123456789"],
    resolve: resolveYamlFloat$1,
    identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
    represent: representYamlFloat$1
  });
  YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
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
  mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
    implicit: true,
    implicitFirstChars: ["<"],
    resolve: (source, isExplicit) => {
      if (source === "<<" || isExplicit && source === "")
        return MERGE_KEY;
      return NOT_RESOLVED;
    }
  });
  BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
  binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
    resolve: resolveYamlBinary,
    identify: (object) => Object.prototype.toString.call(object) === "[object Uint8Array]",
    represent: representYamlBinary
  });
  YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
  YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
  timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
    implicit: true,
    implicitFirstChars: [..."0123456789"],
    resolve: resolveYamlTimestamp,
    identify: (object) => object instanceof Date,
    represent: (object) => object.toISOString()
  });
  seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
    create: () => [],
    addItem: (container, item) => {
      container.push(item);
    },
    identify: Array.isArray
  });
  omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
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
  pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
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
  mapTag = defineMappingTag("tag:yaml.org,2002:map", {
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
  setTag = defineMappingTag("tag:yaml.org,2002:set", {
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
  FAILSAFE_SCHEMA = new Schema([
    strTag,
    seqTag,
    mapTag
  ]);
  JSON_SCHEMA = new Schema([
    ...FAILSAFE_SCHEMA.tags,
    nullJsonTag,
    boolJsonTag,
    intJsonTag,
    floatJsonTag
  ]);
  CORE_SCHEMA = new Schema([
    ...FAILSAFE_SCHEMA.tags,
    nullCoreTag,
    boolCoreTag,
    intCoreTag,
    floatCoreTag
  ]);
  YAML11_SCHEMA = new Schema([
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
  realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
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
  legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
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
  simpleEscapeCheck = new Array(256);
  simpleEscapeMap = new Array(256);
  for (let i = 0;i < 256; i++) {
    simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
    simpleEscapeMap[i] = simpleEscapeSequence(i);
  }
  DEFAULT_CONSTRUCTOR_OPTIONS = {
    filename: "",
    schema: CORE_SCHEMA,
    json: false,
    maxTotalMergeKeys: 1e4,
    maxAliases: -1
  };
  NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
  NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
  PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
  PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
  PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
  DEFAULT_PARSER_OPTIONS = {
    filename: "",
    maxDepth: 100
  };
  DEFAULT_LOAD_OPTIONS = {
    ...DEFAULT_PARSER_OPTIONS,
    ...DEFAULT_CONSTRUCTOR_OPTIONS
  };
  INVALID = Symbol("INVALID");
  VISIT_BREAK = Symbol("visit:break");
  VISIT_SKIP = Symbol("visit:skip");
  ESCAPE_SEQUENCES = {};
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
  DEFAULT_PRESENTER_OPTIONS = {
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
  DEFAULT_DUMP_SCHEMA = YAML11_SCHEMA.withTags({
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
  DEFAULT_DUMP_OPTIONS = {
    ...DEFAULT_PRESENTER_OPTIONS,
    schema: DEFAULT_DUMP_SCHEMA,
    skipInvalid: false,
    noRefs: false,
    flowLevel: -1,
    transform: () => {}
  };
});

// issues/.scripts/lifecycle/lifecycle-model.ts
var ISSUE_PHASES, RUN_STATUS_BLOCK_SOURCE_STEPS, RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_TARGETS, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_RECOVERY_STEPS, RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2000, RUN_STATUS_BLOCK_VOCABULARY_V9, RUN_STATUS_BLOCK_VOCABULARY_V8, RUN_STATUS_BLOCK_VOCABULARY_V7;
var init_lifecycle_model = __esm(() => {
  ISSUE_PHASES = [
    "P-draft",
    "P-synth",
    "I-draft",
    "I-synth",
    "I-ready",
    "C-ready",
    "C-fix",
    "D-merge"
  ];
  RUN_STATUS_BLOCK_SOURCE_STEPS = ["implementation.execute", "repair.execute", "check.review"];
  RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS = ["consult-round", "plan-amendment"];
  RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS = ["operator-decision", "pre-existing-quality-failure"];
  RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS = ["environmental"];
  RUN_STATUS_BLOCK_ROUTE_KINDS = [
    ...RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
    ...RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS,
    ...RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS
  ];
  RUN_STATUS_BLOCK_ROUTE_TARGETS = ["planning", "implementation"];
  RUN_STATUS_BLOCK_RESOLUTION_ACTIONS = [
    "resume-source",
    "implementation-plan-amended",
    "implementation-plan-amended-mechanical",
    "planning-plan-amended",
    "house-rule-debt",
    "environmental-preflight-cleared",
    "prior-packet-fence-exempted"
  ];
  RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS = ["pre-existing-quality-failure"];
  RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS = ["house-rule-debt"];
  RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS = ["environmental"];
  RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS = ["environmental-preflight-cleared"];
  RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS = ["implementation-plan-amended-mechanical"];
  RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS = ["prior-packet-fence-exempted"];
  RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS = RUN_STATUS_BLOCK_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS.includes(kind));
  RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS = RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS.includes(kind));
  RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_RECOVERY_STEPS = ["fidelity.audit", "implementation.synthesize"];
  RUN_STATUS_BLOCK_VOCABULARY_V9 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_RESOLUTION_ACTIONS
  };
  RUN_STATUS_BLOCK_VOCABULARY_V8 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS
  };
  RUN_STATUS_BLOCK_VOCABULARY_V7 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS
  };
});

// issues/.scripts/lifecycle/run-status-model.ts
var RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS, RUN_STATUS_RECORD_VALUE_OPTIONS, RUN_STATUS_V4_ONLY_RECORD_KEYS, RUN_STATUS_V5_ONLY_RECORD_KEYS, RUN_STATUS_ALIGNMENT_RECORD_KEYS, RUN_STATUS_V6_ONLY_RECORD_KEYS;
var init_run_status_model = __esm(() => {
  RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS = {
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
  RUN_STATUS_RECORD_VALUE_OPTIONS = {
    ...RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS,
    "merge.landed": ["detected"],
    "check.overlap": ["sufficient", "insufficient"]
  };
  RUN_STATUS_V4_ONLY_RECORD_KEYS = ["implementation.rebuttal.round1.classify"];
  RUN_STATUS_V5_ONLY_RECORD_KEYS = [
    "unified.position.a",
    "unified.position.b",
    "unified.rebuttal.a",
    "unified.rebuttal.b",
    "unified.escalation.classify",
    "unified.synthesize"
  ];
  RUN_STATUS_ALIGNMENT_RECORD_KEYS = ["unified.align", "planning.align"];
  RUN_STATUS_V6_ONLY_RECORD_KEYS = [...RUN_STATUS_ALIGNMENT_RECORD_KEYS, "check.overlap"];
});

// issues/.scripts/lifecycle/run-status-protocol.ts
function invalidationRule(clearedKeys, clearMergeVerdicts = false) {
  return { clearedKeys, clearMergeVerdicts };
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
function asClosedString(value, field, allowedValues) {
  const raw = asString(value, field);
  if (allowedValues.includes(raw))
    return raw;
  throw new YamlContentError(`Expected ${field} to be one of ${allowedValues.join(", ")}`, field, raw, allowedValues);
}
var RUN_STATUS_SLOTS, RUN_STATUS_RECORD_KEYS, RUN_STATUS_WORKFLOW_RECORD_KEYS, RUN_STATUS_PRE_V6_RECORD_KEYS, RUN_STATUS_PRE_V5_RECORD_KEYS, RUN_STATUS_PRE_V4_RECORD_KEYS, EXECUTION_RECORD_KEYS, FIDELITY_AND_EXECUTION_RECORD_KEYS, IMPLEMENTATION_RECORD_KEYS, IMPLEMENTATION_AFTER_POSITION_KEYS, IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS, IMPLEMENTATION_AFTER_ROUND_ONE_KEYS, IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS, IMPLEMENTATION_AFTER_ROUND_TWO_KEYS, PLANNING_AFTER_POSITION_KEYS, UNIFIED_RECORD_KEYS, UNIFIED_AFTER_POSITION_KEYS, UNIFIED_AFTER_ALIGNMENT_KEYS, UNIFIED_AFTER_REBUTTAL_KEYS, UNIFIED_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ALIGNMENT_KEYS, PLANNING_AFTER_ROUND_ONE_KEYS, PLANNING_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ROUND_TWO_KEYS, RUN_STATUS_RECORD_INVALIDATION_RULES, YamlContentError;
var init_run_status_protocol = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  RUN_STATUS_SLOTS = ["a", "b"];
  RUN_STATUS_RECORD_KEYS = Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS);
  RUN_STATUS_WORKFLOW_RECORD_KEYS = Object.keys(RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS);
  RUN_STATUS_PRE_V6_RECORD_KEYS = RUN_STATUS_RECORD_KEYS.filter((key) => !RUN_STATUS_V6_ONLY_RECORD_KEYS.includes(key));
  RUN_STATUS_PRE_V5_RECORD_KEYS = RUN_STATUS_PRE_V6_RECORD_KEYS.filter((key) => !RUN_STATUS_V5_ONLY_RECORD_KEYS.includes(key));
  RUN_STATUS_PRE_V4_RECORD_KEYS = RUN_STATUS_PRE_V5_RECORD_KEYS.filter((key) => !RUN_STATUS_V4_ONLY_RECORD_KEYS.includes(key));
  EXECUTION_RECORD_KEYS = ["implementation.execute", "repair.execute"];
  FIDELITY_AND_EXECUTION_RECORD_KEYS = [
    "fidelity.audit",
    "fidelity.repair",
    ...EXECUTION_RECORD_KEYS
  ];
  IMPLEMENTATION_RECORD_KEYS = [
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
  IMPLEMENTATION_AFTER_POSITION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(2);
  IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(3);
  IMPLEMENTATION_AFTER_ROUND_ONE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(5);
  IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(6);
  IMPLEMENTATION_AFTER_ROUND_TWO_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(8);
  PLANNING_AFTER_POSITION_KEYS = [
    "planning.align",
    "planning.rebuttal.round1.a",
    "planning.rebuttal.round1.b",
    "planning.rebuttal.round2.classify",
    "planning.rebuttal.round2.a",
    "planning.rebuttal.round2.b",
    "planning.synthesize",
    ...IMPLEMENTATION_RECORD_KEYS
  ];
  UNIFIED_RECORD_KEYS = [
    "unified.position.a",
    "unified.position.b",
    "unified.align",
    "unified.rebuttal.a",
    "unified.rebuttal.b",
    "unified.escalation.classify",
    "unified.synthesize",
    ...PLANNING_AFTER_POSITION_KEYS
  ];
  UNIFIED_AFTER_POSITION_KEYS = UNIFIED_RECORD_KEYS.slice(2);
  UNIFIED_AFTER_ALIGNMENT_KEYS = UNIFIED_RECORD_KEYS.slice(3);
  UNIFIED_AFTER_REBUTTAL_KEYS = UNIFIED_RECORD_KEYS.slice(5);
  UNIFIED_AFTER_CLASSIFICATION_KEYS = UNIFIED_RECORD_KEYS.slice(6);
  PLANNING_AFTER_ALIGNMENT_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(1);
  PLANNING_AFTER_ROUND_ONE_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(3);
  PLANNING_AFTER_CLASSIFICATION_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(4);
  PLANNING_AFTER_ROUND_TWO_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(6);
  RUN_STATUS_RECORD_INVALIDATION_RULES = {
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
  YamlContentError = class YamlContentError extends Error {
    field;
    observed;
    allowed;
    constructor(message, field, observed, allowed) {
      super(message);
      this.field = field;
      this.observed = observed;
      this.allowed = allowed;
    }
  };
});

// issues/.scripts/lifecycle/creation-gate-policy.ts
var init_creation_gate_policy = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/execution-policy.ts
var SOLO, JUDGMENT_CHILD, EXECUTION_POLICIES;
var init_execution_policy = __esm(() => {
  SOLO = {
    maxChildren: 0,
    allowedChildRoles: [],
    childMaySpawn: false,
    retryFullRole: false,
    contextBoundaryBefore: false,
    contextBoundaryAfter: false
  };
  JUDGMENT_CHILD = {
    maxChildren: 1,
    allowedChildRoles: ["bounded-judgment"],
    childMaySpawn: false,
    retryFullRole: false
  };
  EXECUTION_POLICIES = {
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
});

// issues/.scripts/lifecycle/model-role-codec.ts
var init_model_role_codec = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/quality-config-codec.ts
var init_quality_config_codec = __esm(() => {
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/model-role-policy.ts
var IMPLEMENTER_STEP_KEYS;
var init_model_role_policy = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  IMPLEMENTER_STEP_KEYS = Object.keys(EXECUTION_POLICIES).filter((key) => EXECUTION_POLICIES[key].modelRole === "implementer");
});

// issues/.scripts/lifecycle/model-role-validation.ts
var init_model_role_validation = __esm(() => {
  init_execution_policy();
  init_model_role_policy();
});

// issues/.scripts/lifecycle/orchestrator-drill-codec.ts
var init_orchestrator_drill_codec = __esm(() => {
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/issue-state-fields-codec.ts
var SERIES_LEAF_STATE_KEYS, ISSUE_STATE_KEYS;
var init_issue_state_fields_codec = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  SERIES_LEAF_STATE_KEYS = [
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
  ISSUE_STATE_KEYS = ["slug", ...SERIES_LEAF_STATE_KEYS, "seed_path", "depends_on"];
});

// issues/.scripts/lifecycle/config-state-codec.ts
var __dirname = "D:\\Code\\Tamdoma\\tamdoma-framework\\issues\\.scripts\\lifecycle", ORCHESTRATOR_GATE_VALUES, ORCHESTRATOR_GATE_KEYS, ORCHESTRATOR_KEYS;
var init_config_state_codec = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_creation_gate_policy();
  init_model_role_codec();
  init_quality_config_codec();
  init_model_role_validation();
  init_orchestrator_drill_codec();
  init_issue_state_fields_codec();
  init_run_status_protocol();
  ORCHESTRATOR_GATE_VALUES = {
    park_after_scaffold: ["operator"],
    planning_synth: ["operator", "auto"],
    implementation_synth: ["operator", "auto"],
    implementation_rebuttal: ["always", "auto"],
    merge: ["operator-release", "auto-drain"]
  };
  ORCHESTRATOR_GATE_KEYS = Object.keys(ORCHESTRATOR_GATE_VALUES);
  ORCHESTRATOR_KEYS = "enabled drill house_rules rebuttal_rounds phases gates prompts grammar slots steps model_roles model_escalation model_routing issue_master_context_threshold checkpoint_context_threshold context_ceiling context_policy c_fix_loop_cap escalation board_push".split(" ");
});

// issues/.scripts/lifecycle/drill-marker.ts
var init_drill_marker = __esm(() => {
  init_config_state_codec();
  init_creation_gate_policy();
  init_run_status_protocol();
});

// issues/.scripts/atomic-rename.ts
var init_atomic_rename = () => {};

// issues/.scripts/child-process.ts
var init_child_process = () => {};

// issues/.scripts/lifecycle/repository-effects.ts
var init_repository_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/run-status-effects.ts
var init_run_status_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/first-add-timestamp.ts
var init_first_add_timestamp = __esm(() => {
  init_run_status_effects();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/series-discovery.ts
var init_series_discovery = __esm(() => {
  init_first_add_timestamp();
  init_run_status_protocol();
  init_config_state_codec();
});

// issues/.scripts/lifecycle/repository-discovery.ts
var init_repository_discovery = __esm(() => {
  init_run_status_protocol();
  init_issue_state_fields_codec();
  init_lifecycle_model();
  init_creation_gate_policy();
  init_config_state_codec();
  init_repository_effects();
  init_config_state_codec();
  init_series_discovery();
});

// issues/.scripts/lifecycle/bootstrap-identity.ts
var init_bootstrap_identity = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_protocol();
});
// issues/.scripts/lifecycle/run-status-boundaries.ts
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
var RunStatusContentError, RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS;
var init_run_status_boundaries = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_bootstrap_identity();
  init_repository_discovery();
  RunStatusContentError = class RunStatusContentError extends Error {
    diagnostic;
    constructor(diagnostic) {
      super(diagnostic.message);
      this.diagnostic = diagnostic;
    }
  };
  RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS = [
    "resume-source",
    "house-rule-debt",
    "environmental-preflight-cleared",
    "prior-packet-fence-exempted"
  ];
});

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
var init_run_status_block_probe_codec = __esm(() => {
  init_run_status_boundaries();
});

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
var parseRunStatusV7RecordsForJudge, parseRunStatusV8RecordsForJudge, parseRunStatusV9RecordsForJudge;
var init_run_status_ledger_codec = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_block_probe_codec();
  parseRunStatusV7RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V7);
  parseRunStatusV8RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V8);
  parseRunStatusV9RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V9);
});

// issues/.scripts/lifecycle/run-status-verdict/run-status-verdict-policy.ts
var RECOVERY_PHASES, RECOVERY_ONLY_STEPS;
var init_run_status_verdict_policy = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_ledger_codec();
  RECOVERY_PHASES = new Set(["I-ready", "C-ready", "C-fix"]);
  RECOVERY_ONLY_STEPS = new Set([
    "implementation.synthesize",
    "fidelity.audit",
    "fidelity.repair",
    "fidelity.operator-direction"
  ]);
});

// issues/.scripts/lifecycle/run-status-verdict.ts
var init_run_status_verdict = __esm(() => {
  init_run_status_ledger_codec();
  init_run_status_verdict_policy();
});

// issues/.scripts/lifecycle/run-status-store.ts
var init_run_status_store = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_issue_state_fields_codec();
  init_creation_gate_policy();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_effects();
});

// issues/.scripts/lifecycle/merge-status-effects.ts
var init_merge_status_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/merge-status-reconciliation.ts
var init_merge_status_reconciliation = __esm(() => {
  init_atomic_rename();
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_effects();
});

// issues/.scripts/lifecycle/model-risk-classifier.ts
var init_model_risk_classifier = () => {};

// issues/.scripts/lifecycle/model-risk-response.ts
var init_model_risk_response = __esm(() => {
  init_execution_policy();
  init_model_risk_classifier();
});

// issues/.scripts/lifecycle/token-ledger-model.ts
var TOKEN_LEDGER_PROTOCOL_V1 = "token-ledger/v1";
var init_token_ledger_model = () => {};

// issues/.scripts/lifecycle/token-ledger-codec.ts
function tokenLedgerHeader(protocol) {
  return `protocol: ${protocol}
rows:
`;
}
var USAGE_YAML_KEYS, ROW_V3_KEYS, ROW_V4_KEYS, ROW_KEYS, TOKEN_LEDGER_HEADER, TOKEN_LEDGER_EMPTY_DOCUMENT;
var init_token_ledger_codec = __esm(() => {
  init_config_state_codec();
  init_model_risk_response();
  init_run_status_protocol();
  init_token_ledger_model();
  USAGE_YAML_KEYS = {
    inputTokens: "input_tokens",
    cacheReadTokens: "cache_read_tokens",
    cacheCreationTokens: "cache_creation_tokens",
    outputTokens: "output_tokens"
  };
  ROW_V3_KEYS = ["risk_response", "cost_usd"];
  ROW_V4_KEYS = ["outcome"];
  ROW_KEYS = [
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
  TOKEN_LEDGER_HEADER = tokenLedgerHeader(TOKEN_LEDGER_PROTOCOL_V1);
  TOKEN_LEDGER_EMPTY_DOCUMENT = `protocol: ${TOKEN_LEDGER_PROTOCOL_V1}
rows: []
`;
});

// issues/.scripts/lifecycle/token-ledger-aggregate-codec.ts
var TOTALS_KEYS;
var init_token_ledger_aggregate_codec = __esm(() => {
  init_config_state_codec();
  init_run_status_protocol();
  init_token_ledger_model();
  init_token_ledger_codec();
  TOTALS_KEYS = ["dispatches", "context_tokens", ...Object.values(USAGE_YAML_KEYS)];
});

// issues/.scripts/lifecycle/token-ledger-store.ts
var init_token_ledger_store = __esm(() => {
  init_config_state_codec();
  init_drill_marker();
  init_merge_status_reconciliation();
  init_repository_discovery();
  init_run_status_protocol();
  init_run_status_store();
  init_token_ledger_codec();
  init_token_ledger_aggregate_codec();
  init_token_ledger_model();
});
// issues/.scripts/lifecycle/issue-state-fields-store.ts
var init_issue_state_fields_store = __esm(() => {
  init_config_state_codec();
  init_creation_gate_policy();
  init_lifecycle_model();
  init_issue_state_fields_codec();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/run-status-transitions.ts
function runStatusRecordSlot(recordKey) {
  return recordKey.endsWith(".a") ? "a" : recordKey.endsWith(".b") ? "b" : undefined;
}
function workflowRunStatusRecordOwner(recordKey) {
  const slot = runStatusRecordSlot(recordKey);
  if (slot !== undefined)
    return { kind: "slot", slot };
  const fixedOwner = FIXED_WORKFLOW_RECORD_OWNERS[recordKey];
  return fixedOwner === undefined ? { kind: "unmappable" } : { kind: "slot", slot: fixedOwner };
}
var FIXED_WORKFLOW_RECORD_OWNERS;
var init_run_status_transitions = __esm(() => {
  init_run_status_protocol();
  init_config_state_codec();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_merge_status_reconciliation();
  FIXED_WORKFLOW_RECORD_OWNERS = {
    "unified.escalation.classify": "a",
    "unified.align": "a",
    "planning.align": "a",
    "unified.synthesize": "a",
    "planning.synthesize": "a",
    "fidelity.audit": "a",
    "planning.rebuttal.round2.classify": "a",
    "implementation.rebuttal.round1.classify": "b",
    "implementation.rebuttal.round2.classify": "b",
    "implementation.synthesize": "b",
    "fidelity.repair": "b",
    "implementation.execute": "b",
    "repair.execute": "b"
  };
});

// issues/.scripts/lifecycle/run-status-migration.ts
var init_run_status_migration = __esm(() => {
  init_js_yaml();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_transitions();
});

// issues/.scripts/check-overlap/check-overlap.ts
var init_check_overlap = () => {};

// issues/.scripts/lifecycle/check-overlap-gate.ts
var init_check_overlap_gate = __esm(() => {
  init_check_overlap();
});

// issues/.scripts/lifecycle/run-status-blocks/run-status-block-contract.ts
var init_run_status_block_contract = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_transitions();
  init_check_overlap_gate();
  init_token_ledger_store();
  init_run_status_effects();
});

// issues/.scripts/lifecycle/run-status-blocks/environmental-probe.ts
var init_environmental_probe = __esm(() => {
  init_child_process();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/boundary-error.ts
var init_boundary_error = () => {};

// issues/.scripts/task-recovery/recovery-model.ts
var init_recovery_model = () => {};

// issues/.scripts/verification/verification-model.ts
var VERIFICATION_LEDGER_EXTENSION = ".json", VERIFICATION_LEDGER_FILE_NAME;
var init_verification_model = __esm(() => {
  init_recovery_model();
  VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;
});

// issues/.scripts/verification/verification-requirements.ts
var init_verification_requirements = __esm(() => {
  init_verification_model();
});

// issues/.scripts/verification/verification-codec.ts
var init_verification_codec = __esm(() => {
  init_boundary_error();
  init_verification_model();
  init_verification_requirements();
});

// issues/.scripts/lifecycle/run-status-blocks/quality-failure-evidence.ts
var init_quality_failure_evidence = __esm(() => {
  init_verification_codec();
  init_verification_model();
  init_run_status_block_contract();
});

// issues/.scripts/lifecycle/run-status-blocks/run-status-block-operations.ts
var init_run_status_block_operations = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_run_status_boundaries();
  init_merge_status_reconciliation();
  init_run_status_transitions();
  init_creation_gate_policy();
  init_config_state_codec();
  init_environmental_probe();
  init_quality_failure_evidence();
  init_run_status_block_contract();
});

// issues/.scripts/lifecycle/run-status-blocks.ts
var init_run_status_blocks = __esm(() => {
  init_run_status_block_contract();
  init_run_status_block_operations();
});
// issues/.scripts/task-recovery/recovery-effects.ts
var init_recovery_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/task-recovery/recovery-fingerprint.ts
var NUL;
var init_recovery_fingerprint = __esm(() => {
  init_boundary_error();
  init_recovery_effects();
  NUL = String.fromCharCode(0);
});

// issues/.scripts/quality/gate-memo.ts
var init_gate_memo = __esm(() => {
  init_child_process();
  init_recovery_fingerprint();
});

// issues/.scripts/quality/quality-contract.ts
var QUALITY_MAINTAINER_FORMAT_PATHS, QUALITY_MAINTAINER_DOCS_PATHS, QUALITY_MAINTAINER_SELF_TEST_PATHS, QUALITY_MAINTAINER_BUILD_PATHS, QUALITY_PRETTIER_ARGS;
var init_quality_contract = __esm(() => {
  QUALITY_MAINTAINER_FORMAT_PATHS = ["docs", "issues/config.yaml", "README.md"];
  QUALITY_MAINTAINER_DOCS_PATHS = ["skills/init-issues/scripts/doc-budget-lint.ts"];
  QUALITY_MAINTAINER_SELF_TEST_PATHS = [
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
  QUALITY_MAINTAINER_BUILD_PATHS = [
    "herdr/plugin.ts",
    "skills/consult-issue/scripts/derive-series-markers.ts",
    "skills/init-issues/scripts/sync-payload.ts",
    "skills/init-issues/scripts/doc-budget-lint.ts"
  ];
  QUALITY_PRETTIER_ARGS = ["--print-width", "120", "--single-quote", "--trailing-comma", "none"];
});

// issues/.scripts/quality/quality-command.ts
var init_quality_command = __esm(() => {
  init_child_process();
});

// issues/.scripts/quality/maintainer-gate.ts
import * as path from "path";
var MAINTAINER_STEP_DEFINITIONS, MAINTAINER_STEP_NAMES;
var init_maintainer_gate = __esm(() => {
  init_config_state_codec();
  init_quality_contract();
  init_gate_memo();
  init_quality_command();
  MAINTAINER_STEP_DEFINITIONS = {
    format: {
      paths: QUALITY_MAINTAINER_FORMAT_PATHS,
      shape: "single",
      command: (targets, scriptsDir) => ({
        operation: path.join(scriptsDir, "node_modules", ".bin", "prettier"),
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
  MAINTAINER_STEP_NAMES = Object.keys(MAINTAINER_STEP_DEFINITIONS);
});

// issues/.scripts/lifecycle/run-status-block-repository.ts
var init_run_status_block_repository = __esm(() => {
  init_child_process();
  init_gate_memo();
  init_maintainer_gate();
  init_config_state_codec();
  init_repository_discovery();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_blocks();
});

// issues/.scripts/lifecycle/execution-packet-codec.ts
var init_execution_packet_codec = () => {};

// issues/.scripts/lifecycle/packet-parallel-policy.ts
var init_packet_parallel_policy = __esm(() => {
  init_execution_packet_codec();
});

// issues/.scripts/lifecycle/execution-packet-store.ts
var IMPLEMENTER_CHILD_TASK_HEADER;
var init_execution_packet_store = __esm(() => {
  init_execution_packet_codec();
  init_packet_parallel_policy();
  init_run_status_protocol();
  init_run_status_store();
  init_issue_state_fields_store();
  IMPLEMENTER_CHILD_TASK_HEADER = [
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
});

// issues/.scripts/lifecycle/grounding-scan.ts
var init_grounding_scan = () => {};

// issues/.scripts/lifecycle/grounding-manifest.ts
var init_grounding_manifest = __esm(() => {
  init_atomic_rename();
  init_boundary_error();
  init_config_state_codec();
  init_grounding_scan();
  init_recovery_fingerprint();
});

// issues/.scripts/lifecycle/preflight-ready.ts
var init_preflight_ready = __esm(() => {
  init_recovery_fingerprint();
  init_config_state_codec();
  init_execution_packet_codec();
  init_execution_packet_store();
  init_grounding_manifest();
  init_quality_command();
  init_merge_status_reconciliation();
  init_run_status_block_repository();
  init_run_status_blocks();
  init_run_status_store();
});

// issues/.scripts/lifecycle/lifecycle-repository.ts
var ISSUE_MASTER_SCRIPTS_DIR = "${CLAUDE_PROJECT_DIR}/issues/.scripts", ISSUE_MASTER_HOOK_TIMEOUT_SECONDS = 120, ISSUE_MASTER_SETTINGS_ENTRIES;
var init_lifecycle_repository = __esm(() => {
  init_run_status_protocol();
  init_creation_gate_policy();
  init_issue_state_fields_codec();
  init_lifecycle_model();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_repository_discovery();
  init_run_status_block_repository();
  init_preflight_ready();
  ISSUE_MASTER_SETTINGS_ENTRIES = {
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
});

// issues/.scripts/lifecycle/packet-worktree-effects.ts
var init_packet_worktree_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/write-root-guard.ts
var init_write_root_guard = __esm(() => {
  init_config_state_codec();
});

// issues/.scripts/lifecycle/packet-worktree.ts
var init_packet_worktree = __esm(() => {
  init_packet_worktree_effects();
  init_write_root_guard();
});
// issues/.scripts/lifecycle/artifact-registry-codec.ts
var init_artifact_registry_codec = () => {};

// issues/.scripts/lifecycle/artifact-registry-store.ts
var init_artifact_registry_store = __esm(() => {
  init_config_state_codec();
  init_merge_status_reconciliation();
  init_run_status_protocol();
  init_repository_discovery();
  init_artifact_registry_codec();
});

// issues/.scripts/lifecycle/context-packet-model.ts
var init_context_packet_model = () => {};

// issues/.scripts/lifecycle/context-packet-codec.ts
var init_context_packet_codec = __esm(() => {
  init_context_packet_model();
  init_execution_policy();
});

// issues/.scripts/lifecycle/artifact-budget.ts
var init_artifact_budget = __esm(() => {
  init_context_packet_codec();
});

// issues/.scripts/lifecycle/artifact-budget-store.ts
var init_artifact_budget_store = __esm(() => {
  init_artifact_budget();
  init_run_status_protocol();
  init_run_status_store();
});

// issues/.scripts/lifecycle/decision-table-codec.ts
var init_decision_table_codec = () => {};

// issues/.scripts/lifecycle/alignment-codec.ts
var init_alignment_codec = __esm(() => {
  init_js_yaml();
  init_decision_table_codec();
});

// issues/.scripts/lifecycle/decisions-merge.ts
var init_decisions_merge = () => {};

// issues/.scripts/lifecycle/decisions-merge-store.ts
var init_decisions_merge_store = __esm(() => {
  init_alignment_codec();
  init_alignment_codec();
  init_decision_table_codec();
  init_decisions_merge();
  init_run_status_protocol();
  init_run_status_store();
});

// issues/.scripts/lifecycle/risk-claims.ts
var init_risk_claims = __esm(() => {
  init_decisions_merge();
});

// issues/.scripts/lifecycle/context-packet-policy.ts
var DECISION_SECTIONS, INDEPENDENT_POSITION_SECTIONS, OWNED_CONSULTANT_SECTIONS, CLASSIFY_DEBATE_SECTIONS, BLOCK_RECOVERY_CONSULT_SECTIONS;
var init_context_packet_policy = __esm(() => {
  DECISION_SECTIONS = [
    "## Decision Table",
    "## Outside Frame"
  ];
  INDEPENDENT_POSITION_SECTIONS = [
    "# Position",
    "# Recommended Direction",
    "# Risks",
    "# Simpler Alternative",
    "# Checklist",
    ...DECISION_SECTIONS
  ];
  OWNED_CONSULTANT_SECTIONS = [
    ...INDEPENDENT_POSITION_SECTIONS,
    "## Rebuttal Addendum",
    "## Addendum Log"
  ];
  CLASSIFY_DEBATE_SECTIONS = [
    ...DECISION_SECTIONS,
    "## Rebuttal Addendum"
  ];
  BLOCK_RECOVERY_CONSULT_SECTIONS = [
    ...CLASSIFY_DEBATE_SECTIONS,
    "## Addendum Log"
  ];
});

// issues/.scripts/lifecycle/context-packet-artifacts.ts
var init_context_packet_artifacts = __esm(() => {
  init_context_packet_codec();
  init_alignment_codec();
  init_decision_table_codec();
  init_decisions_merge();
  init_risk_claims();
  init_context_packet_policy();
  init_recovery_fingerprint();
  init_config_state_codec();
  init_grounding_scan();
});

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
var CONTEXT_PACKET_STEPS;
var init_context_packet_steps = __esm(() => {
  init_context_packet_policy();
  CONTEXT_PACKET_STEPS = {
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
});

// issues/.scripts/verification/verification-freshness.ts
var init_verification_freshness = __esm(() => {
  init_recovery_fingerprint();
  init_verification_model();
  init_verification_requirements();
});

// issues/.scripts/lifecycle/delta-verifier-packet.ts
var init_delta_verifier_packet = __esm(() => {
  init_execution_policy();
});

// issues/.scripts/lifecycle/qa-packet.ts
var init_qa_packet = __esm(() => {
  init_execution_policy();
});

// issues/.scripts/task-recovery/recovery-codec.ts
var init_recovery_codec = __esm(() => {
  init_boundary_error();
  init_lifecycle_model();
  init_recovery_model();
});

// issues/.scripts/lifecycle/context-packet-repository.ts
function implementationLaneSlot() {
  const slot = CONTEXT_PACKET_STEPS["implementation.execute"].slot;
  if (slot === null)
    throw new Error("Expected implementation.execute to name the implementation lane slot");
  return slot;
}
var IMPLEMENTATION_LANE_SLOT;
var init_context_packet_repository = __esm(() => {
  init_context_packet_model();
  init_context_packet_artifacts();
  init_context_packet_policy();
  init_context_packet_steps();
  init_execution_policy();
  init_verification_codec();
  init_verification_freshness();
  init_verification_model();
  init_config_state_codec();
  init_grounding_manifest();
  init_lifecycle_repository();
  init_delta_verifier_packet();
  init_packet_worktree();
  init_qa_packet();
  init_repository_discovery();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_store();
  init_run_status_transitions();
  init_recovery_codec();
  init_recovery_fingerprint();
  init_recovery_model();
  IMPLEMENTATION_LANE_SLOT = implementationLaneSlot();
});

// issues/.scripts/lifecycle/context-packet-routing.ts
var init_context_packet_routing = __esm(() => {
  init_context_packet_model();
  init_context_packet_policy();
  init_context_packet_repository();
  init_run_status_boundaries();
  init_run_status_store();
  init_run_status_verdict();
});

// issues/.scripts/lifecycle/cli/pass-context-cli.ts
var init_pass_context_cli = __esm(() => {
  init_run_status_protocol();
  init_run_status_store();
  init_context_packet_codec();
  init_context_packet_repository();
  init_context_packet_routing();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-handlers.ts
var init_cli_handlers = __esm(() => {
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_issue_state_fields_codec();
  init_issue_state_fields_store();
  init_run_status_boundaries();
  init_bootstrap_identity();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_migration();
  init_run_status_transitions();
  init_run_status_blocks();
  init_lifecycle_repository();
  init_packet_worktree();
  init_grounding_manifest();
  init_artifact_registry_codec();
  init_artifact_registry_store();
  init_token_ledger_store();
  init_token_ledger_codec();
  init_execution_packet_store();
  init_artifact_budget_store();
  init_decisions_merge_store();
  init_pass_context_cli();
});

// issues/.scripts/lifecycle/cli/cli-ledger-handlers.ts
var init_cli_ledger_handlers = __esm(() => {
  init_token_ledger_store();
  init_token_ledger_codec();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/repository-audit.ts
var init_repository_audit = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/cli/brief-cli.ts
var init_brief_cli = __esm(() => {
  init_cli_handlers();
  init_context_packet_repository();
  init_delta_verifier_packet();
  init_packet_worktree();
  init_qa_packet();
});

// issues/.scripts/lifecycle/worktree-provision.ts
var init_worktree_provision = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/packet-scratch-worktree.ts
var init_packet_scratch_worktree = __esm(() => {
  init_packet_worktree();
  init_worktree_provision();
});

// issues/.scripts/lifecycle/cli/packet-parallel-cli.ts
var init_packet_parallel_cli = __esm(() => {
  init_cli_handlers();
  init_execution_packet_store();
  init_packet_scratch_worktree();
  init_packet_worktree();
  init_run_status_store();
});

// issues/.scripts/lifecycle/lifecycle-cli.ts
var init_lifecycle_cli = __esm(() => {
  init_cli_handlers();
  init_brief_cli();
  init_packet_parallel_cli();
  init_cli_ledger_handlers();
});

// issues/.scripts/lifecycle/transition-cli.ts
var init_transition_cli = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
  init_lifecycle_cli();
});

// issues/.scripts/lifecycle/continuity-codec.ts
var CONTINUITY_DELEGATIONS_PROTOCOL = "continuity-delegations/v1", CONTINUITY_DEBT_PROTOCOL = "continuity-debt/v1";
var init_continuity_codec = __esm(() => {
  init_config_state_codec();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/continuity-store.ts
var EMPTY_DEBT_DOCUMENT, EMPTY_DELEGATIONS_DOCUMENT;
var init_continuity_store = __esm(() => {
  init_continuity_codec();
  init_merge_status_reconciliation();
  EMPTY_DEBT_DOCUMENT = `protocol: ${CONTINUITY_DEBT_PROTOCOL}
debt: []
`;
  EMPTY_DELEGATIONS_DOCUMENT = `protocol: ${CONTINUITY_DELEGATIONS_PROTOCOL}
delegations: []
`;
});

// issues/.scripts/lifecycle/continuity-commit.ts
var init_continuity_commit = __esm(() => {
  init_child_process();
  init_continuity_codec();
  init_merge_status_reconciliation();
  init_run_status_blocks();
});

// issues/.scripts/lifecycle/cli/cli-continuity-handlers.ts
var init_cli_continuity_handlers = __esm(() => {
  init_continuity_store();
  init_continuity_commit();
  init_continuity_codec();
  init_config_state_codec();
  init_repository_discovery();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-merge-hold.ts
var init_cli_merge_hold = __esm(() => {
  init_run_status_protocol();
  init_lifecycle_model();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_store();
  init_run_status_blocks();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-seed-deferred.ts
var init_cli_seed_deferred = __esm(() => {
  init_config_state_codec();
  init_issue_state_fields_codec();
  init_run_status_protocol();
  init_run_status_store();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-core.ts
var init_cli_core = __esm(() => {
  init_config_state_codec();
  init_cli_ledger_handlers();
  init_repository_audit();
  init_lifecycle_cli();
  init_transition_cli();
  init_cli_continuity_handlers();
  init_cli_handlers();
  init_cli_merge_hold();
  init_cli_seed_deferred();
  init_packet_parallel_cli();
});

// issues/.scripts/lifecycle/series-creation.ts
var init_series_creation = __esm(() => {
  init_run_status_protocol();
  init_creation_gate_policy();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_transitions();
});

// issues/.scripts/lifecycle/broadcast-boundary.ts
var init_broadcast_boundary = __esm(() => {
  init_child_process();
  init_config_state_codec();
});

// issues/.scripts/lifecycle/issue-master-settings.ts
var init_issue_master_settings = __esm(() => {
  init_atomic_rename();
  init_config_state_codec();
  init_lifecycle_repository();
});

// issues/.scripts/lifecycle.ts
var init_lifecycle = __esm(() => {
  init_cli_core();
  init_lifecycle_model();
  init_run_status_model();
  init_first_add_timestamp();
  init_run_status_protocol();
  init_config_state_codec();
  init_drill_marker();
  init_repository_discovery();
  init_series_creation();
  init_issue_state_fields_store();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_bootstrap_identity();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_grounding_manifest();
  init_artifact_registry_codec();
  init_artifact_registry_store();
  init_artifact_budget();
  init_artifact_budget_store();
  init_alignment_codec();
  init_decision_table_codec();
  init_token_ledger_model();
  init_execution_packet_store();
  init_token_ledger_codec();
  init_token_ledger_store();
  init_run_status_transitions();
  init_run_status_blocks();
  init_lifecycle_repository();
  init_model_role_policy();
  init_model_risk_classifier();
  init_model_risk_response();
  init_creation_gate_policy();
  init_broadcast_boundary();
  init_repository_audit();
  init_issue_master_settings();
  if (false) {}
});

// issues/.scripts/issue-master/checkpoint-context-codec.ts
function assert2(condition, message) {
  if (!condition)
    throw new Error(message);
}
function parseJsonObject(value, field) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected ${field} to be an object`);
  }
  return value;
}
function parseString(value, field) {
  if (typeof value !== "string")
    throw new Error(`Expected ${field} to be a string`);
  return value;
}
function parseNumber(value, field) {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error(`Expected ${field} to be a finite number`);
  return value;
}
function parsePrimitiveRecord(value, field) {
  const record = parseJsonObject(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => {
    if (entry !== null && typeof entry === "object")
      throw new Error(`Expected ${field}.${key} to be a primitive`);
    return [key, entry];
  }));
}
function assertExactKeys2(record, allowed, field) {
  const extras = Object.keys(record).filter((key) => !allowed.includes(key));
  if (extras.length > 0)
    throw new Error(`Unexpected ${field} field(s): ${extras.join(", ")}`);
}
function isWorkflowRecordKey(value) {
  return value in RUN_STATUS_RECORD_VALUE_OPTIONS && value !== "merge.landed";
}
function parseWorkflowRecord(value, field) {
  const record = parseJsonObject(value, field);
  assertExactKeys2(record, ["key", "value"], field);
  const key = parseString(record.key, `${field}.key`);
  if (!isWorkflowRecordKey(key))
    throw new Error(`Expected ${field}.key to be a workflow run-status record key`);
  const parsedValue = parseString(record.value, `${field}.value`);
  const allowed = RUN_STATUS_RECORD_VALUE_OPTIONS[key];
  if (!allowed.includes(parsedValue))
    throw new Error(`Expected ${field}.value to be one of ${allowed.join(", ")}`);
  return { key, value: parsedValue };
}
function parseFingerprint(value, field) {
  const record = parseJsonObject(value, field);
  assertExactKeys2(record, ["targetKey", "slot", "sessionId", "record"], field);
  const slot = parseString(record.slot, `${field}.slot`);
  if (slot !== "a" && slot !== "b")
    throw new Error(`Expected ${field}.slot to be a or b`);
  return {
    targetKey: parseString(record.targetKey, `${field}.targetKey`),
    slot,
    sessionId: parseString(record.sessionId, `${field}.sessionId`),
    record: parseWorkflowRecord(record.record, `${field}.record`)
  };
}
function parseSuccessorAttempt(value, field) {
  const record = parseJsonObject(value, field);
  assertExactKeys2(record, ["actionId", "semanticKey"], field);
  return {
    actionId: parseString(record.actionId, `${field}.actionId`),
    semanticKey: parseString(record.semanticKey, `${field}.semanticKey`)
  };
}
function parseSuccessorExpectation(value, field) {
  const record = parseJsonObject(value, field);
  assertExactKeys2(record, ["actionId", "semanticKey", "phase"], field);
  const phase = parseString(record.phase, `${field}.phase`);
  if (!ISSUE_PHASES.includes(phase))
    throw new Error(`Expected ${field}.phase to be an issue phase`);
  return {
    actionId: parseString(record.actionId, `${field}.actionId`),
    semanticKey: parseString(record.semanticKey, `${field}.semanticKey`),
    phase
  };
}
function parseObservedStage(record, field) {
  assertExactKeys2(record, ["kind", "disposition", "fingerprint", "threshold", "usedTokens"], field);
  const disposition = parseString(record.disposition, `${field}.disposition`);
  if (disposition !== "above-threshold" && disposition !== "below-threshold" && disposition !== "proven-fresh")
    throw new Error(`Expected ${field}.disposition to be above-threshold, below-threshold, or proven-fresh`);
  const fingerprint = parseFingerprint(record.fingerprint, `${field}.fingerprint`);
  const threshold = parseNumber(record.threshold, `${field}.threshold`);
  if (disposition === "proven-fresh") {
    if (record.usedTokens !== undefined)
      throw new Error(`Expected ${field}.usedTokens to be absent for proven-fresh`);
    return { kind: "checkpoint-observed", disposition, fingerprint, threshold };
  }
  return {
    kind: "checkpoint-observed",
    disposition,
    fingerprint,
    threshold,
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}
function parseClearRequestedStage(record, field) {
  assertExactKeys2(record, ["kind", "expectedSuccessor", "fingerprint", "threshold", "usedTokens"], field);
  return {
    kind: "clear-requested",
    expectedSuccessor: record.expectedSuccessor === null ? null : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}
function parseClearedStage(record, field) {
  assertExactKeys2(record, ["kind", "expectedSuccessor", "fingerprint", "replacementSessionId", "successorAttempt", "threshold", "usedTokens"], field);
  return {
    kind: "cleared-with-replacement-session",
    expectedSuccessor: record.expectedSuccessor === null ? null : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    successorAttempt: record.successorAttempt === null ? null : parseSuccessorAttempt(record.successorAttempt, `${field}.successorAttempt`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}
function parseDeliveredStage(record, field) {
  assertExactKeys2(record, ["kind", "attempt", "expectedSuccessor", "fingerprint", "replacementSessionId", "threshold", "usedTokens"], field);
  return {
    kind: "successor-delivered",
    attempt: parseSuccessorAttempt(record.attempt, `${field}.attempt`),
    expectedSuccessor: parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}
function parseNoSuccessorStage(record, field) {
  assertExactKeys2(record, ["kind", "expectedSuccessor", "fingerprint", "reason", "replacementSessionId", "threshold", "usedTokens"], field);
  return {
    kind: "no-successor",
    expectedSuccessor: record.expectedSuccessor === null ? null : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    reason: parseString(record.reason, `${field}.reason`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}
function parseFailedStage(record, field) {
  assertExactKeys2(record, ["kind", "evidence", "fingerprint", "reason"], field);
  return {
    kind: "failed-with-evidence",
    evidence: parsePrimitiveRecord(record.evidence, `${field}.evidence`),
    fingerprint: record.fingerprint === null ? null : parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    reason: parseString(record.reason, `${field}.reason`)
  };
}
function parseStage(value, field) {
  const record = parseJsonObject(value, field);
  const kind = parseString(record.kind, `${field}.kind`);
  if (kind === "checkpoint-observed")
    return parseObservedStage(record, field);
  if (kind === "clear-requested")
    return parseClearRequestedStage(record, field);
  if (kind === "cleared-with-replacement-session")
    return parseClearedStage(record, field);
  if (kind === "successor-delivered")
    return parseDeliveredStage(record, field);
  if (kind === "no-successor")
    return parseNoSuccessorStage(record, field);
  if (kind === "failed-with-evidence")
    return parseFailedStage(record, field);
  throw new Error(`Unknown ${field}.kind ${JSON.stringify(kind)}`);
}
function assertNonEmpty(value, field) {
  if (value.length === 0)
    throw new Error(`Expected ${field} to be non-empty`);
}
function assertThreshold(value, field) {
  if (!Number.isInteger(value) || value <= 0)
    throw new Error(`Expected ${field} to be a positive integer`);
}
function assertUsedTokens(value, field) {
  if (!Number.isInteger(value) || value < 0)
    throw new Error(`Expected ${field} to be a non-negative integer`);
}
function attemptsEqual(left, right) {
  return left.actionId === right.actionId && left.semanticKey === right.semanticKey;
}
function fingerprintsEqual(left, right) {
  return left.targetKey === right.targetKey && left.slot === right.slot && left.sessionId === right.sessionId && recordIdentity(left.record) === recordIdentity(right.record);
}
function stageFingerprint(stage) {
  return stage.fingerprint;
}
function compareCompletedRecords(left, right) {
  return recordIdentity(left).localeCompare(recordIdentity(right));
}
function recordIdentity(record) {
  return `${record.key}:${record.value}`;
}
function recordSet(records) {
  return new Set(records.map(recordIdentity));
}
function validateFingerprint(fingerprint, key, field) {
  assertNonEmpty(fingerprint.targetKey, `${field}.targetKey`);
  assertNonEmpty(fingerprint.sessionId, `${field}.sessionId`);
  if (`${fingerprint.targetKey}|${fingerprint.slot}` !== key)
    throw new Error(`Expected ${field} to match tracker ${key}`);
  const owner = workflowRunStatusRecordOwner(fingerprint.record.key);
  if (owner.kind !== "slot" || owner.slot !== fingerprint.slot)
    throw new Error(`Expected ${field}.record to be owned by slot ${fingerprint.slot}`);
}
function validateExpectedSuccessor(expected, field) {
  if (expected === null)
    return;
  assertNonEmpty(expected.actionId, `${field}.actionId`);
  assertNonEmpty(expected.semanticKey, `${field}.semanticKey`);
}
function validateThresholdStage(stage, field) {
  assertThreshold(stage.threshold, `${field}.threshold`);
  if (stage.kind === "checkpoint-observed") {
    if (stage.disposition === "proven-fresh") {
      if (stage.usedTokens !== undefined)
        throw new Error(`Expected ${field}.usedTokens to be absent for proven-fresh`);
      return;
    }
    assertUsedTokens(stage.usedTokens, `${field}.usedTokens`);
    if (stage.disposition === "above-threshold" && stage.usedTokens < stage.threshold)
      throw new Error(`Expected ${field}.usedTokens to meet threshold`);
    if (stage.disposition === "below-threshold" && stage.usedTokens >= stage.threshold)
      throw new Error(`Expected ${field}.usedTokens to be below threshold`);
    return;
  }
  assertUsedTokens(stage.usedTokens, `${field}.usedTokens`);
  if (stage.usedTokens < stage.threshold)
    throw new Error(`Expected ${field}.usedTokens to meet threshold`);
}
function parseTrackerIdentity(key, field) {
  const separator = key.lastIndexOf("|");
  if (separator <= 0)
    throw new Error(`Expected ${field} key to identify a target and slot`);
  const target = key.slice(0, separator);
  const slot = key.slice(separator + 1);
  if (slot !== "a" && slot !== "b")
    throw new Error(`Expected ${field} key to identify a target and slot`);
  if (!target.startsWith("issue:") && !target.startsWith("series:"))
    throw new Error(`Expected ${field} key to identify a target and slot`);
  return { slot };
}
function validateObservedRecords(records, slot, field) {
  const observed = new Set;
  for (const record of records) {
    const identity = recordIdentity(record);
    if (observed.has(identity))
      throw new Error(`Expected ${field} to be unique`);
    observed.add(identity);
    const owner = workflowRunStatusRecordOwner(record.key);
    if (owner.kind !== "slot" || owner.slot !== slot)
      throw new Error(`Expected ${field} to be owned by slot ${slot}`);
  }
  return observed;
}
function validatePostClearStage(stage, trackerSessionId, field) {
  assertNonEmpty(stage.replacementSessionId, `${field}.replacementSessionId`);
  if (stage.replacementSessionId === stage.fingerprint.sessionId)
    throw new Error(`Expected ${field}.replacementSessionId to differ from the checkpoint session`);
  if (trackerSessionId !== stage.replacementSessionId)
    throw new Error(`Expected tracker session to match ${field}.replacementSessionId`);
  validateExpectedSuccessor(stage.expectedSuccessor, `${field}.expectedSuccessor`);
}
function validateStageFingerprint(request) {
  const fingerprint = stageFingerprint(request.stage);
  if (fingerprint === null)
    return;
  validateFingerprint(fingerprint, request.key, `${request.field}.fingerprint`);
  if (!request.observed.has(recordIdentity(fingerprint.record)))
    throw new Error(`Expected observed records to contain ${request.field}.fingerprint.record`);
}
function validateClearedStage(stage, trackerSessionId, field) {
  validateThresholdStage(stage, field);
  validatePostClearStage(stage, trackerSessionId, field);
  if (stage.successorAttempt === null)
    return;
  assertNonEmpty(stage.successorAttempt.actionId, `${field}.successorAttempt.actionId`);
  assertNonEmpty(stage.successorAttempt.semanticKey, `${field}.successorAttempt.semanticKey`);
  if (stage.expectedSuccessor === null || !attemptsEqual(stage.successorAttempt, stage.expectedSuccessor))
    throw new Error(`Expected ${field}.successorAttempt to match the expected successor`);
}
function validateStageDetails(stage, trackerSessionId, field) {
  switch (stage.kind) {
    case "failed-with-evidence":
      return assertNonEmpty(stage.reason, `${field}.reason`);
    case "checkpoint-observed":
      validateThresholdStage(stage, field);
      if (trackerSessionId !== stage.fingerprint.sessionId)
        throw new Error(`Expected tracker session to match ${field}.fingerprint.sessionId`);
      return;
    case "clear-requested":
      validateThresholdStage(stage, field);
      validateExpectedSuccessor(stage.expectedSuccessor, `${field}.expectedSuccessor`);
      if (trackerSessionId !== stage.fingerprint.sessionId)
        throw new Error(`Expected tracker session to match ${field}.fingerprint.sessionId`);
      return;
    case "cleared-with-replacement-session":
      return validateClearedStage(stage, trackerSessionId, field);
    case "successor-delivered":
      validateThresholdStage(stage, field);
      validatePostClearStage(stage, trackerSessionId, field);
      if (!attemptsEqual(stage.attempt, stage.expectedSuccessor))
        throw new Error(`Expected ${field}.attempt to match the expected successor`);
      return;
    case "no-successor":
      validateThresholdStage(stage, field);
      validatePostClearStage(stage, trackerSessionId, field);
      return assertNonEmpty(stage.reason, `${field}.reason`);
  }
}
function validateTrackerSemantics(key, tracker, field) {
  assertNonEmpty(tracker.sessionId, `${field}.sessionId`);
  const identity = parseTrackerIdentity(key, field);
  const observed = validateObservedRecords(tracker.observedRecords, identity.slot, `${field}.observedRecords`);
  const stage = tracker.stage;
  if (stage === null)
    return;
  validateStageFingerprint({ field: `${field}.stage`, key, observed, stage });
  validateStageDetails(stage, tracker.sessionId, `${field}.stage`);
}
function parseTracker(value, field) {
  const record = parseJsonObject(value, field);
  assertExactKeys2(record, ["observedRecords", "sessionId", "stage"], field);
  if (!Array.isArray(record.observedRecords))
    throw new Error(`Expected ${field}.observedRecords to be an array`);
  return {
    observedRecords: record.observedRecords.map((entry, index) => parseWorkflowRecord(entry, `${field}.observedRecords[${index}]`)).sort(compareCompletedRecords),
    sessionId: parseString(record.sessionId, `${field}.sessionId`),
    stage: record.stage === null ? null : parseStage(record.stage, `${field}.stage`)
  };
}
var init_checkpoint_context_codec = __esm(() => {
  init_lifecycle();
});

// issues/.scripts/issue-master/checkpoint-context-state.ts
function trackerKey(scope) {
  return `${targetKey(scope.target)}|${scope.slot}`;
}
function targetKey(target) {
  return target.target === "issue" ? `issue:${target.slug}` : `series:${target.series}:${target.leaf}`;
}
function copyTrackers(trackers) {
  return Object.fromEntries(Object.entries(trackers).map(([key, tracker]) => [
    key,
    {
      observedRecords: [...tracker.observedRecords],
      sessionId: tracker.sessionId,
      stage: tracker.stage
    }
  ]));
}
function withTracker(state, scope, tracker) {
  const trackers = copyTrackers(state.trackers);
  trackers[trackerKey(scope)] = {
    observedRecords: [...tracker.observedRecords],
    sessionId: tracker.sessionId,
    stage: tracker.stage
  };
  return { protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers };
}
function emptyCheckpointContextRotationState() {
  return { protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers: {} };
}
function parseCheckpointContextRotationState(extensions) {
  const raw = extensions[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY];
  if (raw === undefined)
    return emptyCheckpointContextRotationState();
  const record = parseJsonObject(raw, CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY);
  assertExactKeys2(record, ["protocol", "trackers"], CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY);
  const protocol = parseString(record.protocol, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.protocol`);
  if (protocol !== CHECKPOINT_CONTEXT_ROTATION_PROTOCOL)
    throw new Error(`Expected ${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.protocol to be ${CHECKPOINT_CONTEXT_ROTATION_PROTOCOL}`);
  const trackersRecord = parseJsonObject(record.trackers, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers`);
  const trackers = Object.fromEntries(Object.keys(trackersRecord).sort().map((key) => {
    const tracker = parseTracker(trackersRecord[key], `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers.${key}`);
    validateTrackerSemantics(key, tracker, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers.${key}`);
    return [key, tracker];
  }));
  return {
    protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
    trackers
  };
}
function fingerprintToJson(fingerprint) {
  return {
    record: { key: fingerprint.record.key, value: fingerprint.record.value },
    sessionId: fingerprint.sessionId,
    slot: fingerprint.slot,
    targetKey: fingerprint.targetKey
  };
}
function attemptToJson(attempt) {
  return { actionId: attempt.actionId, semanticKey: attempt.semanticKey };
}
function expectationToJson(expectation) {
  return expectation === null ? null : { actionId: expectation.actionId, phase: expectation.phase, semanticKey: expectation.semanticKey };
}
function stageToJson(stage) {
  if (stage.kind === "checkpoint-observed") {
    return stage.disposition === "proven-fresh" ? {
      disposition: stage.disposition,
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      threshold: stage.threshold
    } : {
      disposition: stage.disposition,
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === "clear-requested") {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === "cleared-with-replacement-session") {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      replacementSessionId: stage.replacementSessionId,
      successorAttempt: stage.successorAttempt === null ? null : attemptToJson(stage.successorAttempt),
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === "successor-delivered") {
    return {
      attempt: attemptToJson(stage.attempt),
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      replacementSessionId: stage.replacementSessionId,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === "no-successor") {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      reason: stage.reason,
      replacementSessionId: stage.replacementSessionId,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  return {
    evidence: { ...stage.evidence },
    fingerprint: stage.fingerprint === null ? null : fingerprintToJson(stage.fingerprint),
    kind: stage.kind,
    reason: stage.reason
  };
}
function writeCheckpointContextRotationState(extensions, state) {
  return {
    ...extensions,
    [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: {
      protocol: state.protocol,
      trackers: Object.fromEntries(Object.entries(state.trackers).sort(([left], [right]) => left.localeCompare(right)).map(([key, tracker]) => [
        key,
        {
          observedRecords: tracker.observedRecords.map((record) => ({ key: record.key, value: record.value })),
          sessionId: tracker.sessionId,
          stage: tracker.stage === null ? null : stageToJson(tracker.stage)
        }
      ]))
    }
  };
}
var init_checkpoint_context_state = __esm(() => {
  init_checkpoint_context_codec();
});

// issues/.scripts/issue-master/checkpoint-context-policy.ts
function shouldRotateAtThreshold(usedTokens, threshold) {
  return usedTokens >= threshold;
}
function classifyBootstrapEvidence(proof, evidence) {
  if (evidence.kind === "usage")
    return "usage";
  return proof.kind === "none" ? "unproven" : "proven-fresh";
}
function ownedCompletedWorkflowRecords(records, slot) {
  return Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS).filter((key) => isWorkflowRecordKey(key)).flatMap((key) => {
    const value = records[key];
    if (value === undefined)
      return [];
    const owner = workflowRunStatusRecordOwner(key);
    return owner.kind === "slot" && owner.slot === slot ? [{ key, value }] : [];
  }).sort(compareCompletedRecords);
}
function sortCheckpointScopes(scopes) {
  return [...scopes].sort((left, right) => trackerKey(left).localeCompare(trackerKey(right)));
}
function evaluateActiveStage(tracker, state, sessionId) {
  const stage = tracker.stage;
  if (stage?.kind === "clear-requested") {
    return tracker.sessionId === sessionId ? { kind: "clear-ambiguous", fingerprint: stage.fingerprint, state } : { kind: "replacement-session", fingerprint: stage.fingerprint, replacementSessionId: sessionId, state };
  }
  if (stage?.kind === "checkpoint-observed" && stage.disposition === "above-threshold") {
    return {
      kind: "clear-pending",
      fingerprint: stage.fingerprint,
      state,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage?.kind !== "cleared-with-replacement-session")
    return null;
  return stage.successorAttempt === null ? {
    kind: "successor-pending",
    fingerprint: stage.fingerprint,
    replacementSessionId: stage.replacementSessionId,
    state
  } : {
    kind: "successor-ambiguous",
    attempt: stage.successorAttempt,
    fingerprint: stage.fingerprint,
    replacementSessionId: stage.replacementSessionId,
    state
  };
}
function evaluateRecordDelta(request) {
  const previousSet = recordSet(request.tracker.observedRecords);
  const added = request.currentRecords.filter((record) => !previousSet.has(recordIdentity(record)));
  if (added.length === 0) {
    const unchanged = request.tracker.sessionId === request.sessionId && JSON.stringify(request.tracker.observedRecords) === JSON.stringify(request.currentRecords);
    return {
      kind: "none",
      state: unchanged ? request.state : withTracker(request.state, request.scope, {
        observedRecords: request.currentRecords,
        sessionId: request.sessionId,
        stage: null
      })
    };
  }
  if (added.length > 1)
    return { kind: "multiple-delta", added, state: request.state };
  return {
    kind: "newly-completed",
    fingerprint: {
      targetKey: targetKey(request.scope.target),
      slot: request.scope.slot,
      sessionId: request.sessionId,
      record: added[0]
    },
    state: request.state
  };
}
function evaluateCheckpointOpportunity(request) {
  const key = trackerKey(request.scope);
  const tracker = request.state.trackers[key];
  const currentRecords = [...request.completedRecords].sort(compareCompletedRecords);
  if (tracker === undefined) {
    return {
      kind: "baseline",
      state: withTracker(request.state, request.scope, {
        observedRecords: currentRecords,
        sessionId: request.sessionId,
        stage: null
      })
    };
  }
  const active = evaluateActiveStage(tracker, request.state, request.sessionId);
  return active ?? evaluateRecordDelta({ ...request, currentRecords, tracker });
}
function expectationsEqual(left, right) {
  return left === null ? right === null : right !== null && left.phase === right.phase && attemptsEqual(left, right);
}
function assertSameClearEvidence(previous, next) {
  if (!fingerprintsEqual(previous.fingerprint, next.fingerprint) || previous.threshold !== next.threshold || previous.usedTokens !== next.usedTokens) {
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: checkpoint evidence changed`);
  }
  if (previous.kind !== "checkpoint-observed" && !expectationsEqual(previous.expectedSuccessor, next.expectedSuccessor)) {
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: expected successor changed`);
  }
}
function assertObservationTransition(previous, next) {
  if (previous === null)
    return;
  const active = previous.kind === "clear-requested" || previous.kind === "cleared-with-replacement-session" || previous.kind === "checkpoint-observed" && previous.disposition === "above-threshold";
  if (active)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}`);
  const previousFingerprint = stageFingerprint(previous);
  if (previousFingerprint !== null && fingerprintsEqual(previousFingerprint, next.fingerprint))
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: fingerprint was already consumed`);
}
function assertClearRequestTransition(previous, next) {
  if (previous?.kind !== "checkpoint-observed" || previous.disposition !== "above-threshold")
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? "null"} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
}
function assertClearedTransition(previous, next) {
  if (next.successorAttempt === null) {
    if (previous?.kind !== "clear-requested")
      throw new Error(`Illegal checkpoint transition ${previous?.kind ?? "null"} -> ${next.kind}`);
    assertSameClearEvidence(previous, next);
    return;
  }
  assertSuccessorAttemptTransition(previous, next);
}
function assertSuccessorAttemptTransition(previous, next) {
  if (previous?.kind !== "cleared-with-replacement-session" || previous.successorAttempt !== null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? "null"} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  if (previous.replacementSessionId !== next.replacementSessionId)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: replacement session changed`);
}
function assertDeliveredTransition(previous, next) {
  if (previous?.kind !== "cleared-with-replacement-session" || previous.successorAttempt === null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? "null"} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  const attemptChanged = previous.replacementSessionId !== next.replacementSessionId || !attemptsEqual(previous.successorAttempt, next.attempt);
  if (attemptChanged)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: successor attempt changed`);
}
function assertNoSuccessorTransition(previous, next) {
  if (previous?.kind !== "cleared-with-replacement-session" || previous.successorAttempt !== null)
    throw new Error(`Illegal checkpoint transition ${previous?.kind ?? "null"} -> ${next.kind}`);
  assertSameClearEvidence(previous, next);
  if (previous.replacementSessionId !== next.replacementSessionId)
    throw new Error(`Illegal checkpoint transition ${previous.kind} -> ${next.kind}: replacement session changed`);
}
function assertLegalStageTransition(previous, next) {
  switch (next.kind) {
    case "checkpoint-observed":
      return assertObservationTransition(previous, next);
    case "clear-requested":
      return assertClearRequestTransition(previous, next);
    case "cleared-with-replacement-session":
      return assertClearedTransition(previous, next);
    case "successor-delivered":
      return assertDeliveredTransition(previous, next);
    case "no-successor":
      return assertNoSuccessorTransition(previous, next);
    case "failed-with-evidence":
      return;
  }
}
function reduceTrackerTransition(request) {
  const key = trackerKey(request.scope);
  const previous = request.currentState.trackers[key];
  if (previous !== undefined)
    validateTrackerSemantics(key, previous, `trackers.${key}`);
  assertLegalStageTransition(previous?.stage ?? null, request.stage);
  const nextTracker = {
    observedRecords: [...request.observedRecords].sort(compareCompletedRecords),
    sessionId: request.sessionId,
    stage: request.stage
  };
  validateTrackerSemantics(key, nextTracker, `trackers.${key}`);
  return withTracker(request.currentState, request.scope, nextTracker);
}
function recordCheckpointObservation(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.fingerprint.sessionId,
    stage: request.disposition === "proven-fresh" ? {
      kind: "checkpoint-observed",
      disposition: request.disposition,
      fingerprint: request.fingerprint,
      threshold: request.threshold
    } : {
      kind: "checkpoint-observed",
      disposition: request.disposition,
      fingerprint: request.fingerprint,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordClearRequested(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.fingerprint.sessionId,
    stage: {
      kind: "clear-requested",
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordClearAdoption(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: "cleared-with-replacement-session",
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      successorAttempt: null,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordSuccessorAttempt(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: "cleared-with-replacement-session",
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      successorAttempt: request.attempt,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordSuccessorDelivered(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: "successor-delivered",
      attempt: request.attempt,
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      replacementSessionId: request.replacementSessionId,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordNoSuccessor(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.replacementSessionId,
    stage: {
      kind: "no-successor",
      expectedSuccessor: request.expectedSuccessor,
      fingerprint: request.fingerprint,
      reason: request.reason,
      replacementSessionId: request.replacementSessionId,
      threshold: request.threshold,
      usedTokens: request.usedTokens
    }
  });
}
function recordCheckpointFailure(request) {
  return reduceTrackerTransition({
    currentState: request.state,
    observedRecords: request.observedRecords,
    scope: request.scope,
    sessionId: request.sessionId,
    stage: {
      kind: "failed-with-evidence",
      evidence: request.evidence,
      fingerprint: request.fingerprint,
      reason: request.reason
    }
  });
}
function pruneCheckpointState(state, scopes) {
  const allowed = new Set(sortCheckpointScopes(scopes).map((scope) => trackerKey(scope)));
  return {
    protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
    trackers: Object.fromEntries(Object.entries(state.trackers).filter(([key]) => allowed.has(key)))
  };
}
var init_checkpoint_context_policy = __esm(() => {
  init_lifecycle();
  init_checkpoint_context_codec();
  init_checkpoint_context_state();
});

// issues/.scripts/issue-master/checkpoint-context-benchmark.ts
function issueTarget(slug, phase = "I-ready") {
  return { target: "issue", slug, phase, stateFilePath: `issues/open/${slug}/state.yaml` };
}
function runCheckpointBenchmark() {
  const scopes = Array.from({ length: 100 }, (_, index) => ({
    target: issueTarget(`benchmark-${index}`),
    slot: index % 2 === 0 ? "a" : "b"
  }));
  let state = emptyCheckpointContextRotationState();
  for (const scope of scopes) {
    const baseline = evaluateCheckpointOpportunity({
      completedRecords: [],
      scope,
      sessionId: `session-${targetKey(scope.target)}`,
      state
    });
    state = baseline.state;
  }
  const startedAt = performance.now();
  for (let iteration = 0;iteration < 100; iteration += 1) {
    for (const scope of scopes) {
      evaluateCheckpointOpportunity({
        completedRecords: [],
        scope,
        sessionId: `session-${targetKey(scope.target)}`,
        state
      });
    }
  }
  return Math.round(performance.now() - startedAt);
}
var init_checkpoint_context_benchmark = __esm(() => {
  init_checkpoint_context_policy();
  init_checkpoint_context_state();
});

// issues/.scripts/issue-master/self-tests/checkpoint-context-codec-self-test.ts
function jsonObject(value, label) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error(`Expected ${label} object`);
  return value;
}
function assertRoundTripAndPruning(scenario) {
  const rendered = writeCheckpointContextRotationState({ custom: { keep: true } }, scenario.cleared);
  const parsed = parseCheckpointContextRotationState(rendered);
  assert2(parsed.trackers["issue:alpha|a"]?.sessionId === "session-a2", "expected parse/render round-trip");
  assert2(jsonObject(writeCheckpointContextRotationState({ custom: { keep: true } }, parsed).custom, "custom").keep === true, "expected foreign extension preservation");
  const pruned = pruneCheckpointState(withTracker(parsed, scenario.scopeB, { observedRecords: [], sessionId: "session-b1", stage: null }), [scenario.scopeA]);
  assert2(pruned.trackers["issue:beta|b"] === undefined, "expected missing target pruning");
  assert2(sortCheckpointScopes([scenario.scopeB, scenario.scopeA])[0] === scenario.scopeA, "expected deterministic sorting");
}
function assertStrictNamespace() {
  let rejected = false;
  try {
    parseCheckpointContextRotationState({
      checkpoint_context_rotation: { extra: true, protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers: {} }
    });
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("Unexpected checkpoint_context_rotation field");
  }
  assert2(rejected, "expected strict namespace parsing");
}
function assertMalformedStageRejected(validExtension, mutate, message) {
  const malformed = structuredClone(validExtension);
  const trackers = jsonObject(malformed.trackers, "trackers");
  const tracker = jsonObject(trackers["issue:alpha|a"], "tracker");
  const stage = jsonObject(tracker.stage, "stage");
  mutate(stage, tracker);
  let rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformed });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert2(rejected, message);
}
function assertMalformedClearStages(scenario) {
  const extension = jsonObject(writeCheckpointContextRotationState({}, scenario.cleared)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY], "checkpoint extension");
  assertMalformedStageRejected(extension, (stage) => {
    jsonObject(stage.fingerprint, "fingerprint").targetKey = "issue:other";
  }, "expected mismatched tracker fingerprint rejection");
  assertMalformedStageRejected(extension, (_stage, tracker) => {
    tracker.sessionId = "session-other";
  }, "expected mismatched tracker session rejection");
  assertMalformedStageRejected(extension, (stage) => {
    stage.threshold = -0.1;
  }, "expected invalid threshold rejection");
  assertMalformedStageRejected(extension, (stage) => {
    stage.usedTokens = -0.1;
  }, "expected invalid used tokens rejection");
  assertMalformedStageRejected(extension, (stage) => {
    stage.usedTokens = 1.1;
  }, "expected non-integer used tokens rejection");
  assertMalformedStageRejected(extension, (stage) => {
    stage.replacementSessionId = "session-a1";
  }, "expected unchanged replacement session rejection");
}
function assertMalformedObservations(scenario) {
  const malformed = jsonObject(writeCheckpointContextRotationState({}, scenario.aboveObserved)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY], "observation extension");
  const tracker = jsonObject(jsonObject(malformed.trackers, "trackers")["issue:alpha|a"], "tracker");
  delete jsonObject(tracker.stage, "stage").disposition;
  let rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformed });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert2(rejected, "expected missing checkpoint disposition rejection");
  const provenFresh = recordCheckpointObservation({
    disposition: "proven-fresh",
    fingerprint: scenario.laterFingerprint,
    observedRecords: [
      ...scenario.baselineRecords,
      { key: "planning.rebuttal.round1.a", value: "complete" },
      { key: "planning.rebuttal.round2.classify", value: "not-required" }
    ],
    scope: scenario.scopeA,
    state: scenario.belowThreshold,
    threshold: 150
  });
  const malformedFresh = jsonObject(writeCheckpointContextRotationState({}, provenFresh)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY], "proven fresh extension");
  const freshTracker = jsonObject(jsonObject(malformedFresh.trackers, "trackers")["issue:alpha|a"], "tracker");
  jsonObject(freshTracker.stage, "stage").usedTokens = 0;
  rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformedFresh });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert2(rejected, "expected proven-fresh usage rejection");
}
function runCheckpointContextCodecSelfTests(scenario) {
  assertRoundTripAndPruning(scenario);
  assertStrictNamespace();
  assertMalformedClearStages(scenario);
  assertMalformedObservations(scenario);
}
var init_checkpoint_context_codec_self_test = __esm(() => {
  init_checkpoint_context_codec();
  init_checkpoint_context_policy();
  init_checkpoint_context_state();
});

// issues/.scripts/issue-master/self-tests/checkpoint-context-scenario-self-test.ts
function createBaselineScenario(scope) {
  const baselineRecords = ownedCompletedWorkflowRecords({ "planning.position.a": "complete" }, "a");
  const baseline = evaluateCheckpointOpportunity({
    completedRecords: baselineRecords,
    scope,
    sessionId: "session-a1",
    state: emptyCheckpointContextRotationState()
  });
  assert2(baseline.kind === "baseline", "expected first observation baseline");
  const repeated = evaluateCheckpointOpportunity({
    completedRecords: baselineRecords,
    scope,
    sessionId: "session-a1",
    state: baseline.state
  });
  assert2(repeated.kind === "none", "expected repeated poll noop");
  const observedRecords = ownedCompletedWorkflowRecords({ "planning.position.a": "complete", "planning.rebuttal.round1.a": "complete" }, "a");
  const oneDelta = evaluateCheckpointOpportunity({
    completedRecords: observedRecords,
    scope,
    sessionId: "session-a1",
    state: baseline.state
  });
  assert2(oneDelta.kind === "newly-completed", "expected one delta candidate");
  assert2(oneDelta.fingerprint.record.key === "planning.rebuttal.round1.a", "expected rebuttal delta fingerprint");
  return { baselineRecords, baselineState: baseline.state, fingerprint: oneDelta.fingerprint, observedRecords };
}
function createObservationScenario(scope, baseline) {
  const belowThreshold = recordCheckpointObservation({
    disposition: "below-threshold",
    fingerprint: baseline.fingerprint,
    observedRecords: baseline.observedRecords,
    scope,
    state: baseline.baselineState,
    threshold: 150,
    usedTokens: 100
  });
  assert2(belowThreshold.trackers["issue:alpha|a"]?.stage?.kind === "checkpoint-observed", "expected checkpoint observation stage");
  assert2(shouldRotateAtThreshold(150, 150), "expected inclusive threshold");
  assert2(shouldRotateAtThreshold(151, 150), "expected above threshold rotation");
  assert2(!shouldRotateAtThreshold(149, 150), "expected below threshold noop");
  const laterRecords = ownedCompletedWorkflowRecords({
    "planning.position.a": "complete",
    "planning.rebuttal.round1.a": "complete",
    "planning.rebuttal.round2.classify": "not-required"
  }, "a");
  const later = evaluateCheckpointOpportunity({
    completedRecords: laterRecords,
    scope,
    sessionId: "session-a1",
    state: belowThreshold
  });
  assert2(later.kind === "newly-completed", "expected a later record after a consumed checkpoint");
  assert2(later.fingerprint.record.key === "planning.rebuttal.round2.classify", "expected later record fingerprint");
  const multi = evaluateCheckpointOpportunity({
    completedRecords: ownedCompletedWorkflowRecords({
      "planning.position.a": "complete",
      "planning.rebuttal.round1.a": "complete",
      "planning.synthesize": "complete"
    }, "a"),
    scope,
    sessionId: "session-a1",
    state: baseline.baselineState
  });
  assert2(multi.kind === "multiple-delta" && multi.added.length === 2, "expected multiple delta refusal");
  const aboveObserved = recordCheckpointObservation({
    disposition: "above-threshold",
    fingerprint: baseline.fingerprint,
    observedRecords: baseline.observedRecords,
    scope,
    state: baseline.baselineState,
    threshold: 150,
    usedTokens: 300
  });
  return { ...baseline, aboveObserved, belowThreshold, laterFingerprint: later.fingerprint };
}
function createClearScenario(scope, observation, expectedSuccessor) {
  const stage = observation.aboveObserved.trackers["issue:alpha|a"]?.stage;
  assert2(stage?.kind === "checkpoint-observed" && stage.disposition === "above-threshold", "expected above-threshold observation before clear request");
  const pending = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: "session-a1",
    state: observation.aboveObserved
  });
  assert2(pending.kind === "clear-pending" && pending.usedTokens === 300, "expected restart continuation from a durable above-threshold observation");
  const clearRequested = recordClearRequested({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    scope,
    state: observation.aboveObserved,
    threshold: 150,
    usedTokens: 300
  });
  const ambiguous = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: "session-a1",
    state: clearRequested
  });
  assert2(ambiguous.kind === "clear-ambiguous", "expected same-session clear ambiguity");
  const replacement = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: "session-a2",
    state: clearRequested
  });
  assert2(replacement.kind === "replacement-session" && replacement.replacementSessionId === "session-a2", "expected replacement session reconciliation");
  const cleared = recordClearAdoption({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: "session-a2",
    scope,
    state: clearRequested,
    threshold: 150,
    usedTokens: 300
  });
  return { cleared, clearRequested };
}
function createSuccessorScenario(scope, observation, clear, expectedSuccessor) {
  const pending = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: "session-a2",
    state: clear.cleared
  });
  assert2(pending.kind === "successor-pending", "expected successor continuation after clear");
  const attempt = { actionId: "check-review-a", semanticKey: "check_review" };
  const attempting = recordSuccessorAttempt({
    attempt,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: "session-a2",
    scope,
    state: clear.cleared,
    threshold: 150,
    usedTokens: 300
  });
  const ambiguous = evaluateCheckpointOpportunity({
    completedRecords: observation.observedRecords,
    scope,
    sessionId: "session-a2",
    state: attempting
  });
  assert2(ambiguous.kind === "successor-ambiguous", "expected pending successor ambiguity to refuse resend");
  const delivered = recordSuccessorDelivered({
    attempt,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    replacementSessionId: "session-a2",
    scope,
    state: attempting,
    threshold: 150,
    usedTokens: 300
  });
  assert2(delivered.trackers["issue:alpha|a"]?.stage?.kind === "successor-delivered", "expected delivered successor terminal stage");
  const noSuccessor = recordNoSuccessor({
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    observedRecords: observation.observedRecords,
    reason: "operator-gate",
    replacementSessionId: "session-a2",
    scope,
    state: clear.cleared,
    threshold: 150,
    usedTokens: 300
  });
  assert2(noSuccessor.trackers["issue:alpha|a"]?.stage?.kind === "no-successor", "expected no-successor terminal stage");
  return attempting;
}
function createCheckpointScenario() {
  const scopeA = { slot: "a", target: issueTarget("alpha") };
  const scopeB = { slot: "b", target: issueTarget("beta") };
  const expectedSuccessor = {
    actionId: "check-review-a",
    phase: "C-ready",
    semanticKey: "check_review"
  };
  const observation = createObservationScenario(scopeA, createBaselineScenario(scopeA));
  const clear = createClearScenario(scopeA, observation, expectedSuccessor);
  const attempting = createSuccessorScenario(scopeA, observation, clear, expectedSuccessor);
  return {
    aboveObserved: observation.aboveObserved,
    attempting,
    baselineRecords: observation.baselineRecords,
    belowThreshold: observation.belowThreshold,
    cleared: clear.cleared,
    clearRequested: clear.clearRequested,
    expectedSuccessor,
    fingerprint: observation.fingerprint,
    laterFingerprint: observation.laterFingerprint,
    scopeA,
    scopeB
  };
}
var init_checkpoint_context_scenario_self_test = __esm(() => {
  init_checkpoint_context_benchmark();
  init_checkpoint_context_codec();
  init_checkpoint_context_policy();
  init_checkpoint_context_state();
});

// issues/.scripts/issue-master/self-tests/checkpoint-context-transition-self-test.ts
function assertIllegalTransition(callback, message) {
  let rejected = false;
  try {
    callback();
  } catch (error) {
    rejected = error instanceof Error && error.message.includes("Illegal checkpoint transition");
  }
  assert2(rejected, message);
}
function assertDeliveryRequiresAttempt(scenario) {
  assertIllegalTransition(() => recordSuccessorDelivered({
    attempt: { actionId: "check-review-a", semanticKey: "check_review" },
    expectedSuccessor: scenario.expectedSuccessor,
    fingerprint: scenario.fingerprint,
    observedRecords: scenario.baselineRecords,
    replacementSessionId: "session-a2",
    scope: scenario.scopeA,
    state: scenario.cleared,
    threshold: 150,
    usedTokens: 300
  }), "expected delivery without a persisted attempt to be rejected");
}
function assertTransitionOrdering(scenario) {
  assertIllegalTransition(() => recordClearAdoption({
    expectedSuccessor: scenario.expectedSuccessor,
    fingerprint: scenario.fingerprint,
    observedRecords: scenario.baselineRecords,
    replacementSessionId: "session-a2",
    scope: scenario.scopeA,
    state: scenario.aboveObserved,
    threshold: 150,
    usedTokens: 300
  }), "expected clear adoption before clear request rejection");
  assertIllegalTransition(() => recordSuccessorAttempt({
    attempt: { actionId: scenario.expectedSuccessor.actionId, semanticKey: scenario.expectedSuccessor.semanticKey },
    expectedSuccessor: scenario.expectedSuccessor,
    fingerprint: scenario.fingerprint,
    observedRecords: scenario.baselineRecords,
    replacementSessionId: "session-a2",
    scope: scenario.scopeA,
    state: scenario.clearRequested,
    threshold: 150,
    usedTokens: 300
  }), "expected successor attempt before clear adoption rejection");
  assertIllegalTransition(() => recordNoSuccessor({
    expectedSuccessor: scenario.expectedSuccessor,
    fingerprint: scenario.fingerprint,
    observedRecords: scenario.baselineRecords,
    reason: "changed",
    replacementSessionId: "session-a2",
    scope: scenario.scopeA,
    state: scenario.attempting,
    threshold: 150,
    usedTokens: 300
  }), "expected no-successor after a persisted attempt rejection");
}
function assertBootstrapEvidence() {
  assert2(classifyBootstrapEvidence({ kind: "bound-bootstrap" }, { kind: "bootstrap-pending" }) === "proven-fresh", "expected bound bootstrap proof");
  assert2(classifyBootstrapEvidence({ kind: "just-cleared" }, { kind: "bootstrap-pending" }) === "proven-fresh", "expected just-cleared bootstrap proof");
  assert2(classifyBootstrapEvidence({ kind: "none" }, { kind: "bootstrap-pending" }) === "unproven", "expected unproven bootstrap refusal");
  assert2(classifyBootstrapEvidence({ kind: "none" }, {
    kind: "usage",
    usage: {
      model: "claude-test",
      runtime: "claude",
      sessionId: "session-a",
      sourcePath: "transcript.jsonl",
      tokens: 1
    }
  }) === "usage", "expected usage evidence to bypass bootstrap proof");
}
function runCheckpointTransitionSelfTests(scenario) {
  assertDeliveryRequiresAttempt(scenario);
  assertTransitionOrdering(scenario);
  assertBootstrapEvidence();
}
var init_checkpoint_context_transition_self_test = __esm(() => {
  init_checkpoint_context_codec();
  init_checkpoint_context_policy();
});

// issues/.scripts/issue-master/checkpoint-context-self-test.ts
var exports_checkpoint_context_self_test = {};
__export(exports_checkpoint_context_self_test, {
  runSelfTest: () => runSelfTest
});
function runSelfTest() {
  const scenario = createCheckpointScenario();
  runCheckpointTransitionSelfTests(scenario);
  runCheckpointContextCodecSelfTests(scenario);
  const benchmarkMs = runCheckpointBenchmark();
  assert2(benchmarkMs < 2000, `expected 100-target x100 checkpoint benchmark under 2000ms, got ${benchmarkMs}ms`);
  console.log(`checkpoint-context-rotation: self-test passed (100 targets x100: ${benchmarkMs}ms)`);
}
var init_checkpoint_context_self_test = __esm(() => {
  init_checkpoint_context_codec();
  init_checkpoint_context_benchmark();
  init_checkpoint_context_codec_self_test();
  init_checkpoint_context_scenario_self_test();
  init_checkpoint_context_transition_self_test();
});

// issues/.scripts/checkpoint-context-rotation.ts
init_checkpoint_context_state();
init_checkpoint_context_policy();
if (import.meta.main && process.argv.includes("--self-test")) {
  const { runSelfTest: runSelfTest2 } = await Promise.resolve().then(() => (init_checkpoint_context_self_test(), exports_checkpoint_context_self_test));
  runSelfTest2();
}
export {
  writeCheckpointContextRotationState,
  sortCheckpointScopes,
  shouldRotateAtThreshold,
  recordSuccessorDelivered,
  recordSuccessorAttempt,
  recordNoSuccessor,
  recordClearRequested,
  recordClearAdoption,
  recordCheckpointObservation,
  recordCheckpointFailure,
  pruneCheckpointState,
  parseCheckpointContextRotationState,
  ownedCompletedWorkflowRecords,
  evaluateCheckpointOpportunity,
  emptyCheckpointContextRotationState,
  classifyBootstrapEvidence,
  CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
  CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY
};
