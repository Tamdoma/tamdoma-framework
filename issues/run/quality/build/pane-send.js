#!/usr/bin/env bun
// @bun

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
var runSpawn = (command, argsOrOptions, options) => {
  if (isArgumentList(argsOrOptions)) {
    const hiddenOptions2 = withWindowsHide(options);
    return hiddenOptions2 === undefined ? nodeSpawn(command, argsOrOptions) : nodeSpawn(command, argsOrOptions, hiddenOptions2);
  }
  const hiddenOptions = withWindowsHide(argsOrOptions ?? options);
  return hiddenOptions === undefined ? nodeSpawn(command) : nodeSpawn(command, hiddenOptions);
};

// issues/.scripts/nudge/pane-host.ts
import * as fs from "fs";
import * as os from "os";
var HERDR_TIMEOUT_MS = 15000;

class CommandExecutionError extends Error {
  request;
  exitStatus;
  stdout;
  stderr;
  constructor(request, failure) {
    super(`${failure.reason}: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, exitStatus: failure.exitStatus, stdout: failure.stdout, stderr: failure.stderr })}`);
    this.name = "CommandExecutionError";
    this.request = request;
    this.exitStatus = failure.exitStatus;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
  }
}
function command(args, cwd) {
  return { command: "herdr", args, cwd, timeoutMs: HERDR_TIMEOUT_MS };
}
function executeCommand(request) {
  return Promise.resolve().then(() => {
    return new Promise((resolve, reject) => {
      const child = runSpawn(request.command, [...request.args], {
        cwd: request.cwd,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true
      });
      let stdout = "";
      let stderr = "";
      let timedOut = false;
      child.stdout.setEncoding("utf8");
      child.stderr.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
      child.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, request.timeoutMs);
      child.once("error", (error) => {
        clearTimeout(timer);
        reject(new CommandExecutionError(request, {
          exitStatus: null,
          stdout,
          stderr,
          reason: `Command spawn failed: ${error.message}`
        }));
      });
      child.once("close", (code) => {
        clearTimeout(timer);
        if (timedOut)
          reject(new CommandExecutionError(request, { exitStatus: code, stdout, stderr, reason: "Command timed out" }));
        else if (code !== 0)
          reject(new CommandExecutionError(request, { exitStatus: code, stdout, stderr, reason: "Command failed" }));
        else
          resolve({ exitStatus: code, stdout, stderr });
      });
    });
  });
}
function createNodeEffects() {
  return {
    execute: executeCommand,
    pathExists: (targetPath) => Promise.resolve().then(() => fs.existsSync(targetPath)),
    listDirectory: (directory) => Promise.resolve().then(() => fs.promises.readdir(directory, { withFileTypes: true }).then((entries) => entries.map((entry) => ({
      name: entry.name,
      kind: entry.isFile() ? "file" : entry.isDirectory() ? "directory" : "other"
    })))),
    homeDirectory: os.homedir(),
    now: () => new Date().toISOString(),
    writeStdout: (line) => {
      console.log(line);
    },
    writeStderr: (line) => {
      console.error(line);
    }
  };
}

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
var DEFAULT_CONSTRUCTOR_OPTIONS = {
  filename: "",
  schema: CORE_SCHEMA,
  json: false,
  maxTotalMergeKeys: 1e4,
  maxAliases: -1
};
var NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
var NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
var PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
var PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
var PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
var DEFAULT_PARSER_OPTIONS = {
  filename: "",
  maxDepth: 100
};
var DEFAULT_LOAD_OPTIONS = {
  ...DEFAULT_PARSER_OPTIONS,
  ...DEFAULT_CONSTRUCTOR_OPTIONS
};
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

// issues/.scripts/lifecycle/lifecycle-model.ts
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
var RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS = 300;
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

// issues/.scripts/lifecycle/model-role-policy.ts
var IMPLEMENTER_STEP_KEYS = Object.keys(EXECUTION_POLICIES).filter((key) => EXECUTION_POLICIES[key].modelRole === "implementer");

// issues/.scripts/lifecycle/issue-state-fields-codec.ts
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

// issues/.scripts/lifecycle/config-state-codec.ts
var __dirname = "D:\\Code\\Tamdoma\\tamdoma-framework\\issues\\.scripts\\lifecycle";
var ORCHESTRATOR_GATE_VALUES = {
  park_after_scaffold: ["operator"],
  planning_synth: ["operator", "auto"],
  implementation_synth: ["operator", "auto"],
  implementation_rebuttal: ["always", "auto"],
  merge: ["operator-release", "auto-drain"]
};
var ORCHESTRATOR_GATE_KEYS = Object.keys(ORCHESTRATOR_GATE_VALUES);
var ORCHESTRATOR_KEYS = "enabled drill house_rules rebuttal_rounds phases gates prompts grammar slots steps model_roles model_escalation model_routing issue_master_context_threshold checkpoint_context_threshold context_ceiling context_policy c_fix_loop_cap escalation board_push".split(" ");
// issues/.scripts/lifecycle/run-status-boundaries.ts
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
// issues/.scripts/verification/verification-model.ts
var VERIFICATION_LEDGER_EXTENSION = ".json";
var VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;
// issues/.scripts/task-recovery/recovery-fingerprint.ts
var NUL = String.fromCharCode(0);

// issues/.scripts/quality/maintainer-gate.ts
import * as path from "path";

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

// issues/.scripts/pair-orchestrator/driver-model.ts
var RECOVERY_TEMPLATE_PLACEHOLDER = "block_id";
var MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS = Math.floor((RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS - Array.from("target=; block_id=; diagnostic=").length) / 3);
var MERGE_RELEASE_SCRIPT_PATH = "issues/.scripts/merge-drain.ts";
var MERGE_RELEASE_COMMAND = `bun ${MERGE_RELEASE_SCRIPT_PATH} release`;

// issues/.scripts/pair-orchestrator/command-boundaries.ts
var TEMPLATE_PLACEHOLDERS = ["skill", "phase_folder", "slot", "target_path"];
var RECOVERY_TEMPLATE_PLACEHOLDERS = [...TEMPLATE_PLACEHOLDERS, RECOVERY_TEMPLATE_PLACEHOLDER];

// issues/.scripts/pair-orchestrator/diagnostics-boundaries.ts
var RECOVERY_ACTION_SPECS = {
  "consult-round:planning": {
    id: "block-recovery-consult-round-planning",
    semanticKey: "block_recovery_consult_round_planning",
    skill: "consult-issue",
    phaseFolder: "planning",
    action: "consult-round",
    fingerprint: "planning-slot"
  },
  "consult-round:implementation": {
    id: "block-recovery-consult-round-implementation",
    semanticKey: "block_recovery_consult_round_implementation",
    skill: "consult-issue",
    phaseFolder: "implementation",
    action: "consult-round",
    fingerprint: "implementation-slot"
  },
  "plan-amendment:planning": {
    id: "block-recovery-plan-amendment-planning",
    semanticKey: "block_recovery_plan_amendment_planning",
    skill: "consult-issue",
    phaseFolder: "planning",
    action: "plan-amendment",
    fingerprint: "planning-plan"
  },
  "plan-amendment:implementation": {
    id: "block-recovery-plan-amendment-implementation",
    semanticKey: "block_recovery_plan_amendment_implementation",
    skill: "consult-issue",
    phaseFolder: "implementation",
    action: "plan-amendment",
    fingerprint: "implementation-plan"
  }
};
var RECOVERY_PROMPT_DEFAULTS = Object.fromEntries(Object.values(RECOVERY_ACTION_SPECS).map((spec) => [
  spec.semanticKey,
  "{skill} {phase_folder} slot {slot} target {target_path} block {block_id}"
]));

// issues/.scripts/pair-orchestrator/connector-contract.ts
function nonSgrEscapeLength(tail) {
  const other = /^(\[[0-9;?]*[ -/]*[@-~]|[@-~])/.exec(tail);
  return other === null ? 1 : other[0].length + 1;
}
function parseSgrCodes(parameters) {
  return parameters.length === 0 ? [0] : parameters.split(";").map((code) => Number(code));
}
function faintAfterSgrCodes(codes, initial) {
  let faint = initial;
  for (let position = 0;position < codes.length; position += 1) {
    const code = codes[position];
    if (code === 0 || code === 22)
      faint = false;
    else if (code === 2)
      faint = true;
    else if (code === 38 || code === 48 || code === 58)
      position += codes[position + 1] === 2 ? 4 : codes[position + 1] === 5 ? 2 : 0;
  }
  return faint;
}
function stripFaintGhostText(raw) {
  const ESCAPE = "\x1B";
  let faint = false;
  let plain = "";
  let index = 0;
  while (index < raw.length) {
    if (raw[index] !== ESCAPE) {
      if (!faint)
        plain += raw[index];
      index += 1;
      continue;
    }
    const tail = raw.slice(index + 1);
    const sgr = /^\[([0-9;]*)m/.exec(tail);
    if (sgr === null) {
      index += nonSgrEscapeLength(tail);
      continue;
    }
    faint = faintAfterSgrCodes(parseSgrCodes(sgr[1]), faint);
    index += sgr[0].length + 1;
  }
  return plain;
}

// issues/.scripts/pane-send.ts
var DEFAULT_TIMEOUT_MS = 15000;
var POLL_MS = 1000;
var PANE_SEND_USAGE = "Usage: echo '<text>' | bun issues/.scripts/pane-send.ts <pane-id> [--enter] [--timeout-ms N] | --self-test";
function parsePaneSendArgs(argv) {
  if (argv.includes("--self-test"))
    return { kind: "self-test" };
  const timeoutFlagIndex = argv.indexOf("--timeout-ms");
  const timeoutMs = timeoutFlagIndex === -1 ? DEFAULT_TIMEOUT_MS : Number(argv[timeoutFlagIndex + 1]);
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    return { kind: "usage-error", message: `invalid --timeout-ms value. ${PANE_SEND_USAGE}` };
  }
  const positional = argv.filter((argument, index) => !argument.startsWith("--") && (timeoutFlagIndex === -1 || index !== timeoutFlagIndex + 1));
  if (positional.length !== 1)
    return { kind: "usage-error", message: `expected exactly one pane id. ${PANE_SEND_USAGE}` };
  return { kind: "run", paneId: positional[0], enter: argv.includes("--enter"), timeoutMs };
}
function normalizeForComposerMatch(text) {
  return text.replace(/\s+/gu, "");
}
function composerShowsText(visible, text) {
  const needle = normalizeForComposerMatch(text);
  if (needle.length === 0)
    return false;
  const haystack = normalizeForComposerMatch(visible);
  if (!needle.startsWith("/"))
    return haystack.includes(needle);
  for (let index = haystack.indexOf(needle);index !== -1; index = haystack.indexOf(needle, index + 1)) {
    if (index === 0 || !/[\w.:\\/-]/u.test(haystack[index - 1]))
      return true;
  }
  return false;
}
function pasteGuardLeak(visible, text) {
  return ["[200~", "[201~"].some((artifact) => visible.includes(artifact) && !text.includes(artifact));
}
var VERIFY_WINDOW_CHARS = 96;
function boundedWindow(text, edge) {
  const needle = normalizeForComposerMatch(text);
  if (needle.length <= VERIFY_WINDOW_CHARS)
    return;
  return edge === "tail" ? needle.slice(-VERIFY_WINDOW_CHARS) : needle.slice(0, VERIFY_WINDOW_CHARS);
}
function composerShowsWindow(visible, text, edge) {
  const window = boundedWindow(text, edge);
  return window !== undefined && normalizeForComposerMatch(visible).includes(window);
}
function msysPathRewrite(visible, text) {
  const needle = normalizeForComposerMatch(text);
  if (!needle.startsWith("/"))
    return false;
  return normalizeForComposerMatch(visible).includes(needle) && !composerShowsText(visible, text);
}
function classifyStaging(visible, text) {
  if (normalizeForComposerMatch(text).length === 0)
    return "absent";
  if (pasteGuardLeak(visible, text) || msysPathRewrite(visible, text))
    return "corrupted";
  if (composerShowsText(visible, text) || composerShowsWindow(visible, text, "tail"))
    return "clean";
  return composerShowsWindow(visible, text, "head") ? "partial" : "absent";
}
function classifySubmission(preEnterVisible, visible, working) {
  if (working)
    return "pane-working";
  return visible !== preEnterVisible ? "render-changed" : "unconfirmed";
}
async function readVisible(effects, execRoot, paneId) {
  const result = await effects.execute(command(["pane", "read", paneId, "--format", "ansi"], execRoot));
  return stripFaintGhostText(result.stdout);
}
var STAGE_ATTEMPTS = 3;
var PANE_DELIVERY_FAILURE_PROTOCOL = "pane-delivery-failure/v1";
var STAGING_FAILURE_REASON = {
  corrupted: "staging-corrupted",
  partial: "staging-unverifiable",
  absent: "staging-absent"
};
function paneDeliveryFailure(reason, detail) {
  return { protocol: PANE_DELIVERY_FAILURE_PROTOCOL, reason, ...detail };
}
function formatPaneDeliveryFailure(failure, label) {
  return `${label}: delivery failed ${JSON.stringify(failure)}`;
}
async function observeStaging(request, effects, execRoot) {
  let remainingMs = request.timeoutMs;
  for (;; ) {
    const visible = await readVisible(effects, execRoot, request.paneId);
    const observation = classifyStaging(visible, request.text);
    if (observation === "clean" || observation === "corrupted" || remainingMs <= 0)
      return { observation, visible };
    await new Promise((resolve2) => setTimeout(resolve2, POLL_MS));
    remainingMs -= POLL_MS;
  }
}
async function stageTextVerified(request, effects, execRoot) {
  let disproven = { observation: "absent", visible: "" };
  for (let attempt = 1;attempt <= STAGE_ATTEMPTS; attempt += 1) {
    await effects.execute(command(["pane", "send-text", request.paneId, request.text], execRoot));
    const observed = await observeStaging(request, effects, execRoot);
    if (observed.observation === "clean")
      return { outcome: "staged", attempt };
    if (observed.observation === "partial") {
      effects.writeStderr(`${request.label}: pane ${request.paneId} composer shows only part of the payload; keeping the staged line unverified`);
      return { outcome: "partial", attempts: attempt, observed: observed.visible };
    }
    disproven = { observation: observed.observation, visible: observed.visible };
    effects.writeStderr(`${request.label}: staged text ${observed.observation} in pane ${request.paneId} (attempt ${attempt}/${STAGE_ATTEMPTS}); clearing line and retyping`);
    await effects.execute(command(["pane", "send-keys", request.paneId, "ctrl+u"], execRoot));
  }
  return { outcome: disproven.observation, attempts: STAGE_ATTEMPTS, observed: disproven.visible };
}
async function paneWorking(effects, execRoot, paneId) {
  try {
    const result = await effects.execute(command(["agent", "get", paneId], execRoot));
    return result.stdout.includes('"agent_status":"working"');
  } catch (error) {
    if (error instanceof CommandExecutionError)
      return false;
    throw error;
  }
}
async function runVerifiedSend(mode, text, effects) {
  const execRoot = process.cwd();
  const staged = await stageTextVerified({ paneId: mode.paneId, text, label: "pane-send", timeoutMs: mode.timeoutMs }, effects, execRoot);
  if (staged.outcome !== "staged") {
    console.error(formatPaneDeliveryFailure(paneDeliveryFailure(STAGING_FAILURE_REASON[staged.outcome], {
      paneId: mode.paneId,
      attempts: staged.attempts,
      payload: text,
      observed: staged.observed
    }), "pane-send"));
    return 1;
  }
  if (!mode.enter) {
    console.log(`pane-send: text verified in pane ${mode.paneId} composer (not submitted)`);
    return 0;
  }
  const preEnterVisible = await readVisible(effects, execRoot, mode.paneId);
  await effects.execute(command(["pane", "send-keys", mode.paneId, "enter"], execRoot));
  const evidence = await pollForSubmissionEvidence(mode, preEnterVisible, effects, execRoot);
  if (evidence === "unconfirmed") {
    console.error(formatPaneDeliveryFailure(paneDeliveryFailure("submission-unconfirmed", {
      paneId: mode.paneId,
      attempts: staged.attempt,
      payload: text,
      observed: preEnterVisible
    }), "pane-send"));
    return 2;
  }
  console.log(`pane-send: submitted to ${mode.paneId} (${evidence})`);
  return 0;
}
async function pollForSubmissionEvidence(mode, preEnterVisible, effects, execRoot) {
  let remainingMs = mode.timeoutMs;
  for (;; ) {
    const evidence = classifySubmission(preEnterVisible, await readVisible(effects, execRoot, mode.paneId), await paneWorking(effects, execRoot, mode.paneId));
    if (evidence !== "unconfirmed" || remainingMs <= 0)
      return evidence;
    await new Promise((resolve2) => setTimeout(resolve2, POLL_MS));
    remainingMs -= POLL_MS;
  }
}
function recordingEffects(visible) {
  const calls = [];
  const effects = {
    execute: (request) => {
      calls.push(request.args);
      const reading = request.args[0] === "pane" && request.args[1] === "read";
      return Promise.resolve({ exitStatus: 0, stdout: reading ? visible : "", stderr: "" });
    },
    pathExists: () => Promise.resolve(false),
    listDirectory: () => Promise.resolve([]),
    homeDirectory: "/home/self-test",
    now: () => "2026-08-19T00:00:00Z",
    writeStdout: () => {
      return;
    },
    writeStderr: () => {
      return;
    }
  };
  return { effects, calls };
}
async function stageAgainst(visible, text) {
  const { effects, calls } = recordingEffects(visible);
  const result = await stageTextVerified({ paneId: "wC:p27", text, label: "pane-send", timeoutMs: 0 }, effects, ".");
  return { result, clears: calls.filter((args) => args.includes("ctrl+u")).length };
}
async function checkStagingEffects(check, long) {
  const tail = await stageAgainst(`\u276F ${long.slice(-140)}`, long);
  check(tail.result.outcome === "staged", "long payload stages against a tail-truncated viewport");
  check(tail.clears === 0, "verified staging is never cleared");
  const head = await stageAgainst(`\u276F ${long.slice(0, 140)}`, long);
  check(head.result.outcome === "partial" && head.result.attempts === 1, "unverifiable staging reports after one attempt");
  check(head.clears === 0, "staging it cannot disprove is never cleared");
  const absent = await stageAgainst("\u276F ready for input", long);
  check(absent.result.outcome === "absent" && absent.result.attempts === STAGE_ATTEMPTS, "absent staging exhausts its attempts");
  check(absent.clears === STAGE_ATTEMPTS, "disproven staging is cleared and retyped every attempt");
}
async function runSelfTest() {
  const failures = [];
  const check = (condition, message) => {
    if (!condition)
      failures.push(message);
  };
  const parsed = parsePaneSendArgs(["wC:p27", "--enter"]);
  check(parsed.kind === "run" && parsed.paneId === "wC:p27" && parsed.enter, "parses pane id with --enter");
  const timed = parsePaneSendArgs(["wC:p27", "--timeout-ms", "5000"]);
  check(timed.kind === "run" && timed.timeoutMs === 5000, "parses --timeout-ms");
  check(parsePaneSendArgs([]).kind === "usage-error", "refuses missing pane id");
  check(parsePaneSendArgs(["a", "b"]).kind === "usage-error", "refuses two positionals");
  check(parsePaneSendArgs(["a", "--timeout-ms", "x"]).kind === "usage-error", "refuses bad timeout");
  check(parsePaneSendArgs(["--self-test"]).kind === "self-test", "recognizes --self-test");
  check(composerShowsText("\u276F /exit menu", "/exit"), "finds exact staged text");
  check(composerShowsText(`line one Reply with
exactly: READY-1 marker`, "Reply with exactly: READY-1"), "matches across soft wraps");
  check(!composerShowsText("C:/Program Files/Git/exi t", "/exit2"), "rejects absent text");
  check(!composerShowsText("anything", "   "), "rejects whitespace-only expectation");
  check(!composerShowsText("\u276F C:/Program Files/Git/exit", "/exit"), "rejects MSYS-rewritten slash command");
  check(composerShowsText("\u276F /exit", "/exit"), "accepts cleanly staged slash command");
  check(pasteGuardLeak("\u276F [200~echo ready-probe~", "echo ready-probe"), "detects leaked paste guard");
  check(!pasteGuardLeak("\u276F echo ready-probe", "echo ready-probe"), "clean staging carries no paste guard");
  check(classifyStaging("\u276F [200~echo ready-probe~", "echo ready-probe") === "corrupted", "garbled staging is corrupt");
  check(classifyStaging("\u276F /consult-issue slug slot a", "/consult-issue slug slot a") === "clean", "clean staging passes");
  check(classifyStaging("\u276F C:/Program Files/Git/exit", "/exit") === "corrupted", "MSYS rewrite is disproof");
  check(classifyStaging("\u276F ready for input", "send this line") === "absent", "no trace of the payload is absent");
  const longPayload = `${"lead-context ".repeat(20)}TAIL-MARKER-END`;
  check(classifyStaging(`\u276F ${longPayload.slice(-140)}`, longPayload) === "clean", "truncated viewport showing the payload tail verifies");
  check(classifyStaging(`\u276F ${longPayload.slice(0, 140)}`, longPayload) === "partial", "viewport showing only the payload head stays unverifiable");
  check(formatPaneDeliveryFailure(paneDeliveryFailure("staging-unverifiable", {
    paneId: "wC:p27",
    attempts: 1,
    payload: longPayload,
    observed: "slice"
  }), "pane-send").includes("TAIL-MARKER-END"), "delivery failure carries the payload");
  await checkStagingEffects(check, longPayload);
  check(!composerShowsText(stripFaintGhostText("\u276F \x1B[2m/exit\x1B[0m"), "/exit"), "faint ghost suggestion never verifies as staged text");
  check(composerShowsText(stripFaintGhostText("\u276F \x1B[38;2;177;185;249m/exit\x1B[0m menu"), "/exit"), "colored genuine staging still verifies after faint stripping");
  check(classifySubmission("a", "a", true) === "pane-working", "working pane proves submission");
  check(classifySubmission("a", "b", false) === "render-changed", "render change proves submission");
  check(classifySubmission("a", "a", false) === "unconfirmed", "no evidence stays unconfirmed");
  if (failures.length > 0) {
    for (const failure of failures)
      console.error(`pane-send self-test failed: ${failure}`);
    return 1;
  }
  console.log("pane-send: self-test ok");
  return 0;
}
async function main() {
  const mode = parsePaneSendArgs(process.argv.slice(2));
  if (mode.kind === "self-test")
    return runSelfTest();
  if (mode.kind === "usage-error") {
    console.error(`pane-send: ${mode.message}`);
    return 1;
  }
  const text = (await Bun.stdin.text()).replace(/\r?\n$/u, "");
  if (normalizeForComposerMatch(text).length === 0) {
    console.error(`pane-send: refusing to send empty text. ${PANE_SEND_USAGE}`);
    return 1;
  }
  return runVerifiedSend(mode, text, createNodeEffects());
}
if (import.meta.main) {
  process.exitCode = await main();
}
export {
  stageTextVerified,
  pasteGuardLeak,
  parsePaneSendArgs,
  paneDeliveryFailure,
  normalizeForComposerMatch,
  msysPathRewrite,
  formatPaneDeliveryFailure,
  composerShowsWindow,
  composerShowsText,
  classifySubmission,
  classifyStaging,
  VERIFY_WINDOW_CHARS,
  STAGING_FAILURE_REASON,
  STAGE_ATTEMPTS,
  PANE_SEND_USAGE,
  PANE_DELIVERY_FAILURE_PROTOCOL
};
