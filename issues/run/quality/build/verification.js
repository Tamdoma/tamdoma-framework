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
var init_child_process = () => {};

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
function pick(object, keys) {
  const result = {};
  for (const key of keys)
    if (object[key] !== undefined)
      result[key] = object[key];
  return result;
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
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">"))
    return decodeURIComponent(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  const prefix = tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle;
  return decodeURIComponent(prefix) + decodeURIComponent(rawTag.slice(handle.length));
}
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
}, FAILSAFE_SCHEMA, JSON_SCHEMA, CORE_SCHEMA, YAML11_SCHEMA, realMapTag, legacyMapTag, DEFAULT_SNIPPET_OPTIONS, YAMLException, NO_RANGE$3 = -1, simpleEscapeCheck, simpleEscapeMap, DEFAULT_TAG_HANDLERS, NO_RANGE$2 = -1, DEFAULT_CONSTRUCTOR_OPTIONS, NO_RANGE$1 = -1, HAS_OWN, CONTEXT_FLOW_IN = 1, CONTEXT_FLOW_OUT = 2, CONTEXT_BLOCK_IN = 3, CONTEXT_BLOCK_OUT = 4, PATTERN_NON_PRINTABLE, PATTERN_FLOW_INDICATORS, PATTERN_TAG_HANDLE, NS_URI_CHAR, NS_TAG_CHAR, PATTERN_TAG_URI, PATTERN_TAG_SUFFIX, PATTERN_TAG_PREFIX, DEFAULT_PARSER_OPTIONS, DEFAULT_LOAD_OPTIONS, INVALID, VISIT_BREAK, VISIT_SKIP, ESCAPE_SEQUENCES, DEFAULT_PRESENTER_OPTIONS, DEFAULT_DUMP_SCHEMA, DEFAULT_DUMP_OPTIONS;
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
  DEFAULT_SNIPPET_OPTIONS = {
    maxLength: 79,
    indent: 1,
    linesBefore: 3,
    linesAfter: 2
  };
  YAMLException = class extends Error {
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
  simpleEscapeCheck = new Array(256);
  simpleEscapeMap = new Array(256);
  for (let i = 0;i < 256; i++) {
    simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
    simpleEscapeMap[i] = simpleEscapeSequence(i);
  }
  DEFAULT_TAG_HANDLERS = {
    "!": "!",
    "!!": "tag:yaml.org,2002:"
  };
  DEFAULT_CONSTRUCTOR_OPTIONS = {
    filename: "",
    schema: CORE_SCHEMA,
    json: false,
    maxTotalMergeKeys: 1e4,
    maxAliases: -1
  };
  HAS_OWN = Object.prototype.hasOwnProperty;
  PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
  PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
  PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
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
var ORCHESTRATOR_PHASE_DEPTHS, MODEL_ROLES, MODEL_EFFORTS, MODEL_ROUTING_TIERS, CHILD_MODEL_SEATS, ORCHESTRATOR_CONTEXT_POLICIES, ORCHESTRATOR_HOUSE_RULE_ACTIONS, RUN_STATUS_BLOCK_SOURCE_STEPS, RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_TARGETS, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_RECOVERY_STEPS, RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2000, RUN_STATUS_BLOCK_VOCABULARY_V9, RUN_STATUS_BLOCK_VOCABULARY_V8, RUN_STATUS_BLOCK_VOCABULARY_V7;
var init_lifecycle_model = __esm(() => {
  ORCHESTRATOR_PHASE_DEPTHS = ["auto", "unified", "split"];
  MODEL_ROLES = ["judge", "consultant", "implementer"];
  MODEL_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
  MODEL_ROUTING_TIERS = ["shadow", "implementer", "consultant", "all"];
  CHILD_MODEL_SEATS = ["docs_lens", "delta_verifier", "utility"];
  ORCHESTRATOR_CONTEXT_POLICIES = ["per-step", "per-phase", "ceiling-only"];
  ORCHESTRATOR_HOUSE_RULE_ACTIONS = ["record-debt-and-proceed", "park"];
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
function normalizeRepoPath(value) {
  return value.replace(/\\/g, "/").replace(/^\/+/, "");
}
var RUN_STATUS_SLOTS, RUN_STATUS_RECORD_KEYS, RUN_STATUS_WORKFLOW_RECORD_KEYS, RUN_STATUS_PRE_V6_RECORD_KEYS, RUN_STATUS_PRE_V5_RECORD_KEYS, RUN_STATUS_PRE_V4_RECORD_KEYS, EXECUTION_RECORD_KEYS, FIDELITY_AND_EXECUTION_RECORD_KEYS, IMPLEMENTATION_RECORD_KEYS, IMPLEMENTATION_AFTER_POSITION_KEYS, IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS, IMPLEMENTATION_AFTER_ROUND_ONE_KEYS, IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS, IMPLEMENTATION_AFTER_ROUND_TWO_KEYS, PLANNING_AFTER_POSITION_KEYS, UNIFIED_RECORD_KEYS, UNIFIED_AFTER_POSITION_KEYS, UNIFIED_AFTER_ALIGNMENT_KEYS, UNIFIED_AFTER_REBUTTAL_KEYS, UNIFIED_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ALIGNMENT_KEYS, PLANNING_AFTER_ROUND_ONE_KEYS, PLANNING_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ROUND_TWO_KEYS, RUN_STATUS_RECORD_INVALIDATION_RULES, YamlContentError, YamlSyntaxError;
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
  YamlSyntaxError = class YamlSyntaxError extends Error {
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
  };
});

// issues/.scripts/lifecycle/creation-gate-policy.ts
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
var init_creation_gate_policy = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/execution-policy.ts
function resolveExecutionPolicy(key) {
  return EXECUTION_POLICIES[key];
}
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
var MAX_ONLY_MODEL = "gpt-5.6-luna";
var init_model_role_codec = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  init_run_status_protocol();
});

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
var init_quality_config_codec = __esm(() => {
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/model-role-policy.ts
function modelRoleRank(modelRole) {
  return MODEL_ROLE_RANK[modelRole];
}
var MODEL_ROLE_RANK, IMPLEMENTER_STEP_KEYS;
var init_model_role_policy = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  MODEL_ROLE_RANK = { implementer: 0, consultant: 1, judge: 2 };
  IMPLEMENTER_STEP_KEYS = Object.keys(EXECUTION_POLICIES).filter((key) => EXECUTION_POLICIES[key].modelRole === "implementer");
});

// issues/.scripts/lifecycle/model-role-validation.ts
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
var SLOTS;
var init_model_role_validation = __esm(() => {
  init_execution_policy();
  init_model_role_policy();
  SLOTS = ["a", "b"];
});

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
import * as fs from "fs";
import * as path2 from "path";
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
function normalizeAbsolutePath(value) {
  return value.replace(/\\/g, "/").replace(/\/$/, "");
}
function comparableAbsolutePath(value) {
  const normalized = normalizeAbsolutePath(value);
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}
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
import * as fs2 from "fs";
function isTransientRenameError(error) {
  const code = error.code;
  return code === "EPERM" || code === "EACCES";
}
function renameExhausted(from, to, attempts, lastError) {
  return new Error(`atomic rename failed after ${attempts} attempts: ${from} -> ${to}`, { cause: lastError });
}
function renameAtomicSync(from, to, effects) {
  const applied = { rename: fs2.renameSync, sleep: Bun.sleepSync, ...effects };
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
var RENAME_ATTEMPTS = 5, RENAME_BACKOFF_MS = 40;
var init_atomic_rename = () => {};

// issues/.scripts/lifecycle/repository-effects.ts
function readWorktreeList(execRoot) {
  return runExecFileSync("git", ["worktree", "list", "--porcelain"], { cwd: execRoot, encoding: "utf8" });
}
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
import * as path3 from "path";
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
  const candidates = parseWorktreePorcelain(execRoot).filter((entry) => !comparableAbsolutePath(path3.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`));
  if (candidates.length !== 1) {
    throw new Error(`Expected exactly one lifecycle control root ${JSON.stringify({ worktree_root: config.worktree_root, candidates })}`);
  }
  return path3.resolve(candidates[0].path);
}
function resolveManagedRoot(execRoot, config) {
  const execPath = normalizeAbsolutePath(path3.resolve(execRoot));
  const worktreeRoot = normalizeRepoPath(config.worktree_root);
  const worktreeMarker = `/${worktreeRoot}/`;
  const markerIndex = `${execPath}/`.lastIndexOf(worktreeMarker);
  if (markerIndex === -1)
    return normalizeAbsolutePath(path3.resolve(execRoot, config.worktree_root));
  return execPath.slice(0, markerIndex + worktreeMarker.length - 1);
}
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

// issues/.scripts/lifecycle/run-status-repository-contract.ts
var RUN_STATUS_LOCK_TIMEOUT_MS = 5000, RUN_STATUS_LOCK_RETRY_MS = 25;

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
import * as fs3 from "fs";
function sleepMs(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}
function withFileLock(request, callback) {
  const lockPath = `${request.filePath}.lock`;
  const startedAt = Date.now();
  while (true) {
    try {
      fs3.mkdirSync(lockPath);
      break;
    } catch (error) {
      const lockError = error;
      if (lockError.code !== "EEXIST")
        throw error;
      if (Date.now() - startedAt >= RUN_STATUS_LOCK_TIMEOUT_MS) {
        throw new Error(`Timed out acquiring ${request.purpose ?? "file"} lock ${JSON.stringify({ repoPath: request.displayPath, lockPath: normalizeRepoPath(lockPath), waitMs: Date.now() - startedAt })}`, { cause: error });
      }
      sleepMs(RUN_STATUS_LOCK_RETRY_MS);
    }
  }
  try {
    return callback();
  } finally {
    fs3.rmdirSync(lockPath);
  }
}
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
var init_run_status_transitions = __esm(() => {
  init_run_status_protocol();
  init_config_state_codec();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_merge_status_reconciliation();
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
var BoundaryParseError;
var init_boundary_error = __esm(() => {
  BoundaryParseError = class BoundaryParseError extends Error {
    boundary;
    source;
    constructor(boundary, source, message) {
      super(`${boundary} boundary error at ${source}: ${message}`);
      this.name = "BoundaryParseError";
      this.boundary = boundary;
      this.source = source;
    }
  };
});

// issues/.scripts/task-recovery/recovery-model.ts
function taskRecoveryCommits(request) {
  const baseCommit = request.existingBaseCommit ?? request.observedHead;
  return baseCommit === request.observedHead ? { baseCommit } : { baseCommit, headCommit: request.observedHead };
}
var init_recovery_model = () => {};

// issues/.scripts/verification/verification-model.ts
function verificationEntryIdentity(entry) {
  return JSON.stringify([entry.command, entry.cwd, entry.tier]);
}
function nextVerificationEntryId(certificates) {
  const highest = certificates.reduce((carry, entry) => {
    const match = ENTRY_ID_PATTERN.exec(entry.id);
    return match === null ? carry : Math.max(carry, Number(match[1]));
  }, 0);
  return `${VERIFICATION_ENTRY_ID_PREFIX}${String(highest + 1).padStart(2, "0")}`;
}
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
function upsertVerificationEntry(request) {
  assertVerificationCoverage(request.entry);
  const identity = verificationEntryIdentity(request.entry);
  const prior = request.ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  const entry = {
    id: prior === undefined ? nextVerificationEntryId(request.ledger.certificates) : prior.id,
    ...request.entry
  };
  const certificates = prior === undefined ? [...request.ledger.certificates, entry] : request.ledger.certificates.map((candidate) => candidate.id === entry.id ? entry : candidate);
  return { ledger: { ...request.ledger, certificates }, entry };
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
function verificationOutputFileName(entryId) {
  if (!ENTRY_ID_PATTERN.test(entryId))
    throw new Error(`Verification entry id ${JSON.stringify(entryId)} is malformed`);
  return `${entryId}${VERIFICATION_OUTPUT_EXTENSION}`;
}
var VERIFICATION_LEDGER_PROTOCOL = "verification-ledger/v2", VERIFICATION_MEMO_LEDGER_PROTOCOL = "verification-ledger/v3", VERIFICATION_LEDGER_PROTOCOLS, HIGHEST_VERIFICATION_LEDGER_VERSION = 3, VERIFICATION_DIRECTORY = "issues/run/verification", VERIFICATION_LEDGER_EXTENSION = ".json", VERIFICATION_LEDGER_FILE_NAME, VERIFICATION_OUTPUT_EXTENSION = ".log", VERIFICATION_TIERS, VERIFICATION_FRESHNESS_STATES, VERIFICATION_STALE_REASONS, FULL_SUITE_RERUN_REASONS, VERIFICATION_REQUIREMENT_SOURCES, VERIFICATION_ENTRY_ID_PREFIX = "V-", ENTRY_ID_PATTERN, ADVISORY_FINDING_ID_PATTERN;
var init_verification_model = __esm(() => {
  init_recovery_model();
  VERIFICATION_LEDGER_PROTOCOLS = [VERIFICATION_LEDGER_PROTOCOL, VERIFICATION_MEMO_LEDGER_PROTOCOL];
  VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;
  VERIFICATION_TIERS = ["focused", "affected", "full"];
  VERIFICATION_FRESHNESS_STATES = ["fresh", "stale"];
  VERIFICATION_STALE_REASONS = [
    "diff-fingerprint-changed",
    "plan-requirements-changed",
    "generated-payload-changed",
    "environment-changed",
    "command-definition-changed",
    "coverage-challenged"
  ];
  FULL_SUITE_RERUN_REASONS = [
    "environment-changed",
    "prior-output-incomplete",
    "reviewer-requested-reproduction",
    "flake-confirmation",
    "command-definition-changed",
    "diff-changed"
  ];
  VERIFICATION_REQUIREMENT_SOURCES = ["full-gate", "plan", "risk"];
  ENTRY_ID_PATTERN = /^V-(\d{2,})$/;
  ADVISORY_FINDING_ID_PATTERN = /^AQ-[A-Z][A-Z0-9]*-\d{2,}$/;
});

// issues/.scripts/verification/verification-requirements.ts
function touchesDeclaredSurface(declared, changedPath) {
  return declared.some((prefix) => prefix.endsWith("/") ? changedPath.startsWith(prefix) : changedPath === prefix);
}
function gateScopeFor(changedPaths) {
  if (changedPaths.some((changedPath) => touchesDeclaredSurface(CRITICAL_GATE_PATHS, changedPath)))
    return "critical";
  if (changedPaths.some((changedPath) => touchesDeclaredSurface(PROTECTED_GATE_PATHS, changedPath)))
    return "protected";
  return "ordinary";
}
function fullGateRequirementFor(changedPaths) {
  return { ...FULL_GATE_REQUIREMENT, command: GATE_COMMANDS[gateScopeFor(changedPaths)] };
}
function containsFullGate(command) {
  return command === FULL_GATE_COMMAND || FULL_GATE_CONTAINING_COMMANDS.includes(command);
}
function directoryScaleCoveredPaths(coveredPaths) {
  return coveredPaths.filter((coveredPath) => {
    const segments = coveredPath.split("/").filter((segment) => segment.length !== 0);
    const last = segments.at(-1);
    return last !== undefined && !NAMES_FILE.test(last) && segments.length < PROPORTIONAL_COVERAGE_SEGMENTS;
  });
}
function verificationRequirements(stored, changedPaths) {
  return [fullGateRequirementFor(changedPaths), ...stored];
}
function nextVerificationRequirementId(stored) {
  const highest = stored.reduce((carry, requirement) => {
    const match = REQUIREMENT_ID_PATTERN.exec(requirement.id);
    return match === null ? carry : Math.max(carry, Number(match[1]));
  }, 0);
  return `${VERIFICATION_REQUIREMENT_ID_PREFIX}${String(highest + 1).padStart(2, "0")}`;
}
function assertVerificationRequirementId(id) {
  if (!REQUIREMENT_ID_PATTERN.test(id))
    throw new Error(`Verification requirement id ${JSON.stringify(id)} is malformed`);
  return id;
}
function registerVerificationRequirement(request) {
  assertVerificationCoverage(request.draft);
  const identity = verificationEntryIdentity(request.draft);
  const prior = request.stored.find((candidate) => verificationEntryIdentity(candidate) === identity);
  const requirement = {
    id: prior === undefined ? nextVerificationRequirementId(request.stored) : prior.id,
    ...request.draft
  };
  return {
    requirements: prior === undefined ? [...request.stored, requirement] : request.stored.map((candidate) => candidate.id === requirement.id ? requirement : candidate),
    requirement
  };
}
function retireVerificationRequirement(request) {
  if (request.id === FULL_GATE_REQUIREMENT_ID)
    throw new Error(`The full-gate requirement ${FULL_GATE_REQUIREMENT_ID} is implicit and cannot be retired`);
  const requirement = request.stored.find((candidate) => candidate.id === request.id);
  if (requirement === undefined)
    throw new Error(`Verification requirement ${JSON.stringify(request.id)} is not registered; registered ids are ${JSON.stringify(request.stored.map((candidate) => candidate.id))}`);
  return { requirements: request.stored.filter((candidate) => candidate.id !== request.id), requirement };
}
function matchVerificationRequirement(request) {
  if (request.tier === "full") {
    if (request.statedId !== undefined && request.statedId !== FULL_GATE_REQUIREMENT_ID)
      throw new Error(`A full-tier verification run answers ${FULL_GATE_REQUIREMENT_ID}, not ${JSON.stringify(request.statedId)}`);
    return { kind: "matched", requirement: FULL_GATE_REQUIREMENT };
  }
  if (request.statedId === FULL_GATE_REQUIREMENT_ID)
    throw new Error(`The full-gate requirement ${FULL_GATE_REQUIREMENT_ID} requires a full-tier verification run`);
  if (request.statedId !== undefined) {
    const stated = request.requirements.find((candidate) => candidate.id === request.statedId);
    if (stated === undefined)
      throw new Error(`Verification requirement ${JSON.stringify(request.statedId)} is not registered; registered ids are ${JSON.stringify(request.requirements.map((candidate) => candidate.id))}`);
    return { kind: "matched", requirement: stated };
  }
  const byCommand = request.requirements.filter((candidate) => candidate.source !== "full-gate" && candidate.command === request.command);
  if (byCommand.length === 1)
    return { kind: "matched", requirement: byCommand[0] };
  if (byCommand.length === 0)
    return { kind: "unmatched" };
  return { kind: "ambiguous", requirementIds: byCommand.map((candidate) => candidate.id) };
}
function certificateFor(request) {
  return request.certificates.filter((certificate) => certificate.requirementId === request.requirementId).reduce((latest, certificate) => latest === undefined || latest.completedAt <= certificate.completedAt ? certificate : latest, undefined);
}
var VERIFICATION_REQUIREMENT_ID_PREFIX = "R-", VERIFICATION_RESET_VERB = "verification.ts reset", REQUIREMENT_ID_PATTERN, FULL_GATE_REQUIREMENT_ID = "R-00", FULL_GATE_COMMAND = "bun run quality", FULL_GATE_CWD = "issues/.scripts", FULL_GATE_REQUIREMENT, GATE_SCOPES, PROTECTED_GATE_PATHS, CRITICAL_GATE_PATHS, ORDINARY_GATE_COMMAND = "bun run quality:maintainer:diff", PROTECTED_GATE_COMMAND = "bun run quality:protected", GATE_COMMANDS, FULL_GATE_CONTAINING_COMMANDS, PROPORTIONAL_COVERAGE_SEGMENTS = 3, NAMES_FILE;
var init_verification_requirements = __esm(() => {
  init_verification_model();
  REQUIREMENT_ID_PATTERN = /^R-(\d{2,})$/;
  FULL_GATE_REQUIREMENT = {
    id: FULL_GATE_REQUIREMENT_ID,
    command: FULL_GATE_COMMAND,
    cwd: FULL_GATE_CWD,
    tier: "full",
    source: "full-gate",
    coveredPaths: []
  };
  GATE_SCOPES = ["ordinary", "protected", "critical"];
  PROTECTED_GATE_PATHS = ["issues/.scripts/", "herdr/"];
  CRITICAL_GATE_PATHS = [
    "skills/",
    "issues/.scripts/quality.ts",
    "issues/.scripts/quality/",
    "issues/.scripts/package.json"
  ];
  GATE_COMMANDS = {
    ordinary: ORDINARY_GATE_COMMAND,
    protected: PROTECTED_GATE_COMMAND,
    critical: FULL_GATE_COMMAND
  };
  FULL_GATE_CONTAINING_COMMANDS = ["bun run quality:maintainer"];
  NAMES_FILE = /[^./]\.[^./]+$/;
});

// issues/.scripts/verification/verification-codec.ts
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
function ordered(keys, source) {
  return keys.reduce((json, key) => source[key] === undefined ? json : { ...json, [key]: source[key] }, {});
}
function entryJson(entry) {
  return ordered(ENTRY_KEYS, { ...entry });
}
function renderVerificationLedger(ledger) {
  const json = ordered(LEDGER_KEYS, {
    ...ledger,
    protocol: verificationLedgerProtocol(ledger),
    changedFiles: ledger.changedFiles.map((file) => ordered(CHANGED_FILE_KEYS, { ...file })),
    requirements: ledger.requirements.map((requirement) => ordered(REQUIREMENT_KEYS, { ...requirement })),
    certificates: ledger.certificates.map(entryJson),
    ...ledger.qualitySelfCheck === undefined ? {} : { qualitySelfCheck: ordered(SELF_CHECK_KEYS, { ...ledger.qualitySelfCheck }) }
  });
  return `${JSON.stringify(json, null, 2)}
`;
}
var LEDGER_KEYS, REQUIREMENT_KEYS, ENTRY_KEYS, SELF_CHECK_KEYS, CHANGED_FILE_KEYS, LEDGER_VERSION_PATTERN;
var init_verification_codec = __esm(() => {
  init_boundary_error();
  init_verification_model();
  init_verification_requirements();
  LEDGER_KEYS = [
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
  REQUIREMENT_KEYS = ["id", "command", "cwd", "tier", "source", "coveredPaths", "riskCritical"];
  ENTRY_KEYS = [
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
  SELF_CHECK_KEYS = ["standardHash", "measuredAt", "evidencePath", "findingIds"];
  CHANGED_FILE_KEYS = ["path", "contentHash"];
  LEDGER_VERSION_PATTERN = /^verification-ledger\/v(\d+)$/;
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
function readRecoveryGitText(worktreePath, args) {
  return runExecFileSync("git", ["-C", worktreePath, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
}
function runRecoveryGitOutput(cwd, args) {
  return runSpawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
}
var init_recovery_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/task-recovery/recovery-fingerprint.ts
import { createHash } from "crypto";
import * as fs4 from "fs";
import * as path4 from "path";
function contentDigest(bytes) {
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(bytes).digest("hex")}`;
}
function diffFingerprint(digests) {
  const canonical = JSON.stringify([...digests].sort((left, right) => left.path.localeCompare(right.path)).map((digest) => [digest.path, digest.contentHash]));
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(canonical, "utf8").digest("hex")}`;
}
function observeChangedFiles(request) {
  return [...new Set(request.effects.listChangedPaths(request.worktreePath))].sort((left, right) => left.localeCompare(right)).map((repoPath) => {
    const bytes = request.effects.readFileBytes(path4.join(request.worktreePath, repoPath));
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
var DIFF_FINGERPRINT_ALGORITHM = "sha256", ABSENT_CONTENT_DIGEST = "absent", NUL, nodeRecoveryEvidenceEffects;
var init_recovery_fingerprint = __esm(() => {
  init_boundary_error();
  init_recovery_effects();
  NUL = String.fromCharCode(0);
  nodeRecoveryEvidenceEffects = {
    listChangedPaths: (worktreePath) => [
      ...nulSeparated(gitText(worktreePath, ["diff", "--name-only", "-z", "HEAD", "--"])),
      ...nulSeparated(gitText(worktreePath, ["ls-files", "-z", "--others", "--exclude-standard"]))
    ],
    readFileBytes: (filePath) => fs4.existsSync(filePath) ? fs4.readFileSync(filePath) : undefined,
    headCommit: (worktreePath) => {
      const head = gitText(worktreePath, ["rev-parse", "HEAD"]).trim();
      if (!/^[0-9a-f]{40}$/i.test(head))
        throw new BoundaryParseError("task-recovery", "git rev-parse HEAD", `invalid HEAD ${JSON.stringify(head)}`);
      return head;
    },
    now: () => new Date().toISOString()
  };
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
import * as path5 from "path";
var MAINTAINER_CHAIN, MAINTAINER_STEP_DEFINITIONS, MAINTAINER_STEP_NAMES;
var init_maintainer_gate = __esm(() => {
  init_config_state_codec();
  init_quality_contract();
  init_gate_memo();
  init_quality_command();
  MAINTAINER_CHAIN = [
    "quality",
    "quality:chunk:maintainer",
    "test",
    "test:self:maintainer",
    "build:maintainer"
  ];
  MAINTAINER_STEP_DEFINITIONS = {
    format: {
      paths: QUALITY_MAINTAINER_FORMAT_PATHS,
      shape: "single",
      command: (targets, scriptsDir) => ({
        operation: path5.join(scriptsDir, "node_modules", ".bin", "prettier"),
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
// issues/.scripts/lifecycle/artifact-registry-model.ts
function targetComponent(value, field) {
  if (value.includes(":"))
    throw new Error(`${field} must not contain ":"`);
  return value;
}
function artifactTargetKey(target) {
  return target.target === "issue" ? `issue:${targetComponent(target.slug, "target.slug")}` : `series:${targetComponent(target.series, "target.series")}:${targetComponent(target.leaf, "target.leaf")}`;
}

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
function verificationCovers(coverage, changedPath) {
  if (coverage.tier === "full")
    return true;
  return coverage.coveredPaths.some((prefix) => changedPath === prefix || changedPath.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`));
}
function verificationCoverageHash(request) {
  const coveredPaths = [...new Set(request.coverage.coveredPaths)].sort((left, right) => left.localeCompare(right));
  const contentFingerprint = diffFingerprint(request.changedFiles.filter((digest) => verificationCovers(request.coverage, digest.path)));
  return contentDigest(Buffer.from(JSON.stringify([request.coverage.tier, coveredPaths, contentFingerprint]), "utf8"));
}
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
function fullSuiteRepeatGuard(request) {
  if (request.tier !== "full")
    return { kind: "not-full-tier" };
  const gate = verificationMergeGate(request.ledger);
  if (gate.kind === "blocked")
    return request.reason === undefined ? { kind: "first-full-run" } : { kind: "first-full-run", reason: request.reason };
  return request.reason === undefined ? { kind: "unjustified-repeat", priorEntryId: gate.entryId } : { kind: "repeat-with-reason", priorEntryId: gate.entryId, reason: request.reason };
}
function greenCertificate(ledger, entry) {
  const identity = verificationEntryIdentity(entry);
  const prior = ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  if (prior === undefined)
    return;
  if (prior.freshness !== "fresh")
    return;
  return prior.exitCode === 0 ? prior : undefined;
}
function memoEvidenceRunReason(request) {
  if (request.prior.requirementId !== request.entry.requirementId)
    return "requirement-changed";
  const riskCritical = request.ledger.requirements.some((candidate) => candidate.id === request.entry.requirementId && candidate.riskCritical === true);
  if (riskCritical && request.prior.revisionFingerprint !== request.revision.diffFingerprint)
    return "risk-critical-reproduction";
  return request.prior.coverageHash === undefined ? "coverage-undeclared" : undefined;
}
function verificationMemoVerdict(request) {
  if (!request.memoize)
    return { kind: "run", reason: "memoization-declined" };
  if (request.entry.tier === "full")
    return { kind: "run", reason: "full-tier-run" };
  if (request.entry.coveredPaths.length === 0)
    return { kind: "run", reason: "coverage-undeclared" };
  const prior = greenCertificate(request.ledger, request.entry);
  if (prior === undefined)
    return { kind: "run", reason: "no-green-run" };
  const evidenceRunReason = memoEvidenceRunReason({ ...request, prior });
  if (evidenceRunReason !== undefined)
    return { kind: "run", reason: evidenceRunReason };
  const coverageHash = verificationCoverageHash({
    coverage: request.entry,
    changedFiles: request.revision.changedFiles
  });
  return coverageHash === prior.coverageHash ? { kind: "skip", certificateId: prior.id, coverageHash } : { kind: "run", reason: "coverage-changed" };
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
function obligationReason(request) {
  const { certificate, requirement } = request;
  if (certificate === undefined)
    return "no-certificate";
  if (certificate.staleReason === "coverage-challenged")
    return "coverage-challenged";
  if (certificate.freshness === "stale")
    return "stale-evidence";
  if (certificate.exitCode !== 0)
    return "recorded-failure";
  if (requirement.tier === "full")
    return;
  const risky = requirement.riskCritical === true || request.riskyPaths.some((riskyPath) => verificationCovers(requirement, riskyPath));
  if (!risky)
    return;
  return certificate.revisionFingerprint === request.revisionFingerprint ? undefined : "risk-critical-surface";
}
function settlesAtAcceptance(request) {
  if (request.requirement.riskCritical === true)
    return false;
  if (request.certificate.exitCode !== 0)
    return false;
  const elapsedSeconds = (Date.parse(request.certificate.completedAt) - Date.parse(request.certificate.startedAt)) / 1000;
  return elapsedSeconds >= SLOW_CERTIFICATE_SETTLE_SECONDS;
}
function verificationEvidenceSummary(request) {
  const standings = verificationRequirements(request.ledger.requirements, request.ledger.changedFiles.map((digest) => digest.path)).map((requirement) => {
    const certificate = certificateFor({
      certificates: request.ledger.certificates,
      requirementId: requirement.id
    });
    return {
      requirement,
      certificate,
      reason: obligationReason({
        requirement,
        certificate,
        riskyPaths: request.riskyPaths,
        revisionFingerprint: request.ledger.diffFingerprint
      })
    };
  });
  return {
    satisfied: standings.filter((standing) => standing.reason === undefined).map((standing) => standing.requirement.id),
    reproduce: standings.flatMap((standing) => standing.reason === undefined ? [] : [
      {
        requirementId: standing.requirement.id,
        command: standing.requirement.command,
        cwd: standing.requirement.cwd,
        tier: standing.requirement.tier,
        state: standing.reason === "coverage-challenged" ? "disputed" : "open",
        reason: standing.reason,
        ...standing.certificate === undefined ? {} : { certificateId: standing.certificate.id },
        ...standing.reason === "stale-evidence" && standing.certificate !== undefined && settlesAtAcceptance({ requirement: standing.requirement, certificate: standing.certificate }) ? { settleOnly: true } : {}
      }
    ]),
    mergeGate: verificationMergeGate(request.ledger)
  };
}
var VERIFICATION_BOOKKEEPING_PATHS, EXPIRY_AUDIT_PATH_LIMIT = 8, VERIFICATION_MEMO_RUN_REASONS, VERIFICATION_REPRODUCTION_REASONS, SLOW_CERTIFICATE_SETTLE_SECONDS = 120;
var init_verification_freshness = __esm(() => {
  init_recovery_fingerprint();
  init_verification_model();
  init_verification_requirements();
  VERIFICATION_BOOKKEEPING_PATHS = [
    "issues/open/",
    "issues/closed/",
    "issues/continuity/",
    "issues/run/",
    "issues/precedents.md",
    "issues/token-ledger.yaml"
  ];
  VERIFICATION_MEMO_RUN_REASONS = [
    "memoization-declined",
    "full-tier-run",
    "no-green-run",
    "requirement-changed",
    "risk-critical-reproduction",
    "coverage-undeclared",
    "coverage-changed"
  ];
  VERIFICATION_REPRODUCTION_REASONS = [
    "no-certificate",
    "stale-evidence",
    "recorded-failure",
    "coverage-challenged",
    "risk-critical-surface"
  ];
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
// issues/.scripts/task-recovery/recovery-store.ts
var init_recovery_store = __esm(() => {
  init_atomic_rename();
  init_lifecycle();
  init_recovery_codec();
  init_recovery_fingerprint();
  init_recovery_model();
});

// issues/.scripts/task-recovery.ts
var init_task_recovery = __esm(() => {
  init_child_process();
  init_lifecycle();
  init_recovery_codec();
  init_recovery_fingerprint();
  init_recovery_model();
  init_recovery_store();
  init_recovery_fingerprint();
  init_recovery_model();
  init_recovery_codec();
  init_recovery_store();
  if (false) {}
});

// issues/.scripts/verification/verification-audit.ts
import * as fs5 from "fs";
import * as path6 from "path";
function verificationAuditPath(targetDirectory) {
  return path6.join(targetDirectory, VERIFICATION_AUDIT_FILE_NAME);
}
function renderVerificationAuditLine(line) {
  return `${JSON.stringify(line)}
`;
}
function appendVerificationAudit(request) {
  const filePath = verificationAuditPath(request.targetDirectory);
  fs5.mkdirSync(request.targetDirectory, { recursive: true });
  fs5.appendFileSync(filePath, renderVerificationAuditLine({
    protocol: VERIFICATION_AUDIT_PROTOCOL,
    at: new Date().toISOString(),
    event: request.event,
    targetKey: request.targetKey,
    detail: request.detail
  }), "utf8");
  return filePath;
}
var VERIFICATION_AUDIT_PROTOCOL = "verification-audit/v1", VERIFICATION_AUDIT_FILE_NAME = "audit.jsonl";
var init_verification_audit = () => {};

// issues/.scripts/verification/verification-store.ts
import * as fs6 from "fs";
import * as path7 from "path";
function verificationDirectory(controlRoot) {
  return path7.join(controlRoot, ...VERIFICATION_DIRECTORY.split("/"));
}
function verificationTargetDirectory(controlRoot, targetKey) {
  return path7.join(verificationDirectory(controlRoot), verificationTargetSegment(targetKey));
}
function verificationLedgerPath(controlRoot, targetKey) {
  return path7.join(verificationTargetDirectory(controlRoot, targetKey), VERIFICATION_LEDGER_FILE_NAME);
}
function legacyVerificationLedgerPath(controlRoot, targetKey) {
  return path7.join(verificationDirectory(controlRoot), verificationLegacyLedgerFileName(targetKey));
}
function verificationOutputPath(controlRoot, targetKey, entryId) {
  return path7.join(verificationTargetDirectory(controlRoot, targetKey), verificationOutputFileName(entryId));
}
function parseLedgerAt(filePath, targetKey) {
  const ledger = parseVerificationLedger(fs6.readFileSync(filePath, "utf8"), path7.basename(filePath));
  if (ledger.targetKey !== targetKey)
    throw new Error(`Verification ledger identity conflict ${JSON.stringify({ filePath, stored: ledger.targetKey, requested: targetKey })}`);
  return ledger;
}
function readVerificationLedger(request) {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  if (fs6.existsSync(filePath))
    return parseLedgerAt(filePath, request.targetKey);
  const legacyPath = legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
  if (!fs6.existsSync(legacyPath))
    return;
  return parseLedgerAt(legacyPath, request.targetKey);
}
function writeVerificationLedger(request) {
  const filePath = verificationLedgerPath(request.controlRoot, request.ledger.targetKey);
  fs6.mkdirSync(path7.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs6.writeFileSync(temporaryPath, renderVerificationLedger(request.ledger), "utf8");
  renameAtomicSync(temporaryPath, filePath);
  fs6.rmSync(legacyVerificationLedgerPath(request.controlRoot, request.ledger.targetKey), { force: true });
  return filePath;
}
function ledgerLockRequest(controlRoot, filePath) {
  fs6.mkdirSync(path7.dirname(filePath), { recursive: true });
  return { filePath, displayPath: normalizeRepoPath(path7.relative(controlRoot, filePath)), purpose: "verification" };
}
function withRevisedLedger(request, apply) {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  return withFileLock(ledgerLockRequest(request.controlRoot, filePath), () => {
    const stored = readVerificationLedger(request);
    const revised = stored === undefined ? { ledger: verificationLedger({ targetKey: request.targetKey, revision: request.revision }), staled: [] } : reviseVerificationLedger({ ledger: stored, revision: request.revision });
    const applied = apply(revised.ledger);
    return {
      ledger: applied.ledger,
      extra: applied.extra,
      staled: revised.staled,
      filePath: writeVerificationLedger({ controlRoot: request.controlRoot, ledger: applied.ledger })
    };
  });
}
function verificationRequirementSnapshot(requirement) {
  return JSON.stringify([requirement.id, verificationEntryIdentity(requirement)]);
}
function reviseStoredVerificationLedger(request) {
  const write = withRevisedLedger(request, (ledger) => ({ ledger, extra: undefined }));
  appendExpiryAuditLines(request, write.staled);
  return write;
}
function recordVerificationEntry(request) {
  const write = withRevisedLedger(request, (ledger) => {
    if (request.draft.requirementId !== undefined) {
      const matched = matchVerificationRequirement({
        requirements: verificationRequirements(ledger.requirements, ledger.changedFiles.map((digest) => digest.path)),
        command: request.draft.command,
        tier: request.draft.tier,
        statedId: request.draft.requirementId
      });
      if (matched.kind === "matched" && matched.requirement.source !== "full-gate") {
        if (request.resolvedRequirement === undefined)
          throw new Error(`Verification requirement ${JSON.stringify(request.draft.requirementId)} was recorded without its resolution snapshot`);
        if (verificationRequirementSnapshot(matched.requirement) !== verificationRequirementSnapshot(request.resolvedRequirement))
          throw new Error(`Verification requirement ${JSON.stringify(request.draft.requirementId)} changed between resolution and record`);
      }
    }
    const id = entryIdFor({
      ledger,
      draft: request.draft,
      controlRoot: request.controlRoot,
      targetKey: request.targetKey
    });
    const outputPath = preserveOutput({ ...request, entryId: id });
    const upserted = upsertVerificationEntry({
      ledger,
      entry: { ...request.draft, ...outputPath, freshness: "fresh" }
    });
    const entry = { ...upserted.entry, id };
    return {
      ledger: {
        ...upserted.ledger,
        certificates: upserted.ledger.certificates.map((candidate) => candidate.id === upserted.entry.id ? entry : candidate)
      },
      extra: entry
    };
  });
  appendLedgerAudit({ ...request, event: "record", detail: { certificate: write.extra } });
  appendExpiryAuditLines(request, write.staled);
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, entry: write.extra };
}
function recordVerificationSkip(request) {
  return appendLedgerAudit({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    event: "skipped-unchanged",
    detail: {
      certificateId: request.certificateId,
      command: request.command,
      cwd: request.cwd,
      tier: request.tier,
      coverageHash: request.coverageHash
    }
  });
}
function appendLedgerAudit(request) {
  return appendVerificationAudit({
    targetDirectory: verificationTargetDirectory(request.controlRoot, request.targetKey),
    targetKey: request.targetKey,
    event: request.event,
    detail: request.detail
  });
}
function appendExpiryAuditLines(request, staled) {
  for (const mark of staled)
    appendLedgerAudit({
      ...request,
      event: "expiry",
      detail: {
        certificateId: mark.entryId,
        reason: mark.reason,
        ...mark.changedPaths.length === 0 ? {} : { changedPaths: mark.changedPaths }
      }
    });
}
function registerStoredVerificationRequirement(request) {
  const write = withRevisedLedger(request, (ledger) => {
    const registered = registerVerificationRequirement({ stored: ledger.requirements, draft: request.draft });
    return { ledger: { ...ledger, requirements: registered.requirements }, extra: registered.requirement };
  });
  appendExpiryAuditLines(request, write.staled);
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, requirement: write.extra };
}
function retireStoredVerificationRequirement(request) {
  const write = withRevisedLedger(request, (ledger) => {
    const retired = retireVerificationRequirement({ stored: ledger.requirements, id: request.requirementId });
    const removedCertificateIds = ledger.certificates.filter((certificate) => certificate.requirementId === request.requirementId).map((certificate) => certificate.id);
    return {
      ledger: {
        ...ledger,
        requirements: retired.requirements,
        certificates: ledger.certificates.filter((certificate) => certificate.requirementId !== request.requirementId)
      },
      extra: { requirement: retired.requirement, removedCertificateIds }
    };
  });
  appendExpiryAuditLines(request, write.staled);
  appendLedgerAudit({
    ...request,
    event: "retirement",
    detail: { requirement: write.extra.requirement, removedCertificateIds: write.extra.removedCertificateIds }
  });
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, requirement: write.extra.requirement };
}
function resetVerificationLedger(request) {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  return withFileLock(ledgerLockRequest(request.controlRoot, filePath), () => {
    const storedPath = fs6.existsSync(filePath) ? filePath : legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
    if (!fs6.existsSync(storedPath))
      return { outcome: "absent", targetKey: request.targetKey };
    const raw = fs6.readFileSync(storedPath, "utf8");
    const archived = JSON.parse(raw);
    const auditPath = appendLedgerAudit({
      ...request,
      event: "reset",
      detail: { archivedPath: normalizeRepoPath(path7.relative(request.controlRoot, storedPath)), ledger: archived }
    });
    const written = writeVerificationLedger({
      controlRoot: request.controlRoot,
      ledger: emptyLedgerFrom(archived, request.targetKey)
    });
    return {
      outcome: "reset",
      targetKey: request.targetKey,
      filePath: written,
      auditPath,
      archivedProtocol: typeof archived.protocol === "string" ? archived.protocol : "unknown"
    };
  });
}
function emptyLedgerFrom(archived, targetKey) {
  const carried = (key) => {
    const value = archived[key];
    return typeof value === "string" ? value : undefined;
  };
  const baseCommit = carried("baseCommit");
  const diffFingerprint2 = carried("diffFingerprint");
  const planHash = carried("planHash");
  if (baseCommit === undefined || diffFingerprint2 === undefined || planHash === undefined)
    throw new Error(`Verification ledger for ${targetKey} states no revision identity to carry forward; observed keys ${JSON.stringify(Object.keys(archived).sort())}`);
  const headCommit = carried("headCommit");
  const payloadHash = carried("payloadHash");
  return {
    protocol: VERIFICATION_LEDGER_PROTOCOL,
    targetKey,
    baseCommit,
    ...headCommit === undefined ? {} : { headCommit },
    diffFingerprint: diffFingerprint2,
    planHash,
    ...payloadHash === undefined ? {} : { payloadHash },
    changedFiles: carriedChangedFiles(archived.changedFiles),
    requirements: [],
    certificates: []
  };
}
function carriedChangedFiles(value) {
  if (!Array.isArray(value))
    return [];
  return value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null)
      return [];
    const digest = entry;
    return typeof digest.path === "string" && typeof digest.contentHash === "string" ? [{ path: digest.path, contentHash: digest.contentHash }] : [];
  });
}
function entryIdFor(request) {
  const identity = verificationEntryIdentity(request.draft);
  const prior = request.ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  if (prior !== undefined)
    return prior.id;
  const nextFromLedger = nextVerificationEntryId(request.ledger.certificates);
  const highestPreserved = verificationLedgerEntries(verificationTargetDirectory(request.controlRoot, request.targetKey)).reduce((highest, entryId) => {
    const match = /^V-(\d{2,})$/.exec(entryId);
    return match === null ? highest : Math.max(highest, Number(match[1]));
  }, 0);
  const nextNumber = Math.max(Number(nextFromLedger.slice(VERIFICATION_ENTRY_ID_PREFIX.length)), highestPreserved + 1);
  return `${VERIFICATION_ENTRY_ID_PREFIX}${String(nextNumber).padStart(2, "0")}`;
}
function preserveOutput(request) {
  const filePath = verificationOutputPath(request.controlRoot, request.targetKey, request.entryId);
  if (request.preservedOutput === undefined) {
    fs6.rmSync(filePath, { force: true });
    return {};
  }
  fs6.mkdirSync(path7.dirname(filePath), { recursive: true });
  fs6.writeFileSync(filePath, request.preservedOutput, "utf8");
  return { outputPath: normalizeRepoPath(path7.relative(request.controlRoot, filePath)) };
}
function recordVerificationQualitySelfCheck(request) {
  const write = withRevisedLedger(request, (ledger) => ({
    ledger: { ...ledger, qualitySelfCheck: request.qualitySelfCheck },
    extra: undefined
  }));
  appendExpiryAuditLines(request, write.staled);
  return write;
}
function verificationLedgerEntries(directory) {
  if (!fs6.existsSync(directory))
    return [];
  return fs6.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isFile() && path7.extname(entry.name) !== "").map((entry) => entry.name.slice(0, -path7.extname(entry.name).length)).sort();
}
function clearVerificationLedger(request) {
  const directory = verificationTargetDirectory(request.controlRoot, request.targetKey);
  const legacyPath = legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
  const removed = [
    ...verificationLedgerEntries(directory),
    ...fs6.existsSync(legacyPath) ? [verificationLegacyLedgerFileName(request.targetKey)] : []
  ];
  if (removed.length === 0)
    return { outcome: "absent", targetKey: request.targetKey, removed: [] };
  readVerificationLedger(request);
  fs6.rmSync(directory, { recursive: true, force: true });
  fs6.rmSync(legacyPath, { force: true });
  return { outcome: "cleared", targetKey: request.targetKey, removed };
}
function verificationLedgerTargets(directory) {
  if (!fs6.existsSync(directory))
    return [];
  return fs6.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}
var init_verification_store = __esm(() => {
  init_atomic_rename();
  init_lifecycle();
  init_verification_audit();
  init_verification_codec();
  init_verification_freshness();
  init_verification_model();
  init_verification_requirements();
});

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
var init_verification_effects = __esm(() => {
  init_child_process();
  init_recovery_fingerprint();
});

// issues/.scripts/verification/verification-runner.ts
function verificationReceiptLines(result) {
  if (result.kind === "skipped-unchanged")
    return [
      `verification: skipped-unchanged (${result.entry.command})`,
      `relies on: ${result.entry.id} green at ${result.entry.completedAt}`,
      `tier: ${result.entry.tier}`,
      `coverage: ${result.coverageHash}`,
      `fingerprint: ${result.ledger.diffFingerprint}`,
      `requirement: ${result.entry.requirementId ?? "none"}`,
      `obligations: ${result.obligations}`,
      `audit: ${result.auditPath}`
    ];
  const outputPath = result.entry.outputPath ?? "(none)";
  if (result.outcome.exitCode !== 0) {
    const outputLines = result.outcome.output.split(/\r?\n/);
    if (outputLines.at(-1) === "")
      outputLines.pop();
    return [
      `verification: ${result.entry.id} FAILED exit ${result.outcome.exitCode} (${result.entry.command})`,
      ...outputLines.slice(-FAILURE_TAIL_LINES),
      `full output: ${outputPath}`
    ];
  }
  return [
    `verification: ${result.entry.id} recorded`,
    `command: ${result.entry.command}`,
    `tier: ${result.entry.tier}${result.elevatedFrom === undefined ? "" : ` (contains the full gate; stated ${result.elevatedFrom})`}`,
    `exit: ${result.outcome.exitCode}`,
    `duration: ${durationSeconds(result.outcome)}s`,
    `fingerprint: ${result.ledger.diffFingerprint}`,
    `requirement: ${result.entry.requirementId ?? "none"}`,
    `obligations: ${result.obligationsBefore} -> ${result.obligationsAfter}`,
    `output: ${outputPath}`
  ];
}
function durationSeconds(outcome) {
  return ((Date.parse(outcome.completedAt) - Date.parse(outcome.startedAt)) / 1000).toFixed(1);
}
function draftFrom(request, scope, outcome, requirementId) {
  return {
    ...requirementId === undefined ? {} : { requirementId },
    command: request.command,
    cwd: request.cwd,
    tier: scope.tier,
    purpose: request.purpose,
    checklistIds: request.checklistIds,
    coveredPaths: scope.coveredPaths,
    startedAt: outcome.startedAt,
    completedAt: outcome.completedAt,
    exitCode: outcome.exitCode,
    outputDigest: contentDigest(Buffer.from(outcome.output, "utf8")),
    environmentFingerprint: request.effects.environmentFingerprint(),
    ...request.commandDigest === undefined ? {} : { commandDigest: request.commandDigest },
    ...request.rerunReason === undefined ? {} : { rerunReason: request.rerunReason },
    ...scope.tier === "full" ? {} : { coverageHash: verificationCoverageHash({ coverage: scope, changedFiles: request.revision.changedFiles }) },
    revisionFingerprint: request.revision.diffFingerprint
  };
}
function runScope(request) {
  if (!containsFullGate(request.command))
    return { tier: request.tier, coveredPaths: request.coveredPaths };
  return {
    tier: "full",
    coveredPaths: [],
    ...request.tier === "full" ? {} : { elevatedFrom: request.tier }
  };
}
function resolveRequirement(ledger, request, scope) {
  const match = matchVerificationRequirement({
    requirements: verificationRequirements(ledger.requirements, ledger.changedFiles.map((digest) => digest.path)),
    command: request.command,
    tier: scope.tier,
    ...request.requirementId === undefined ? {} : { statedId: request.requirementId }
  });
  if (match.kind === "ambiguous")
    throw new Error(`Command ${JSON.stringify(request.command)} matches verification requirements ${JSON.stringify(match.requirementIds)}; state which with --requirement <id>`);
  return match.kind === "matched" ? match.requirement : undefined;
}
function runVerification(request) {
  const revised = reviseStoredVerificationLedger({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision
  });
  const scope = runScope(request);
  const guard = fullSuiteRepeatGuard({
    ledger: revised.ledger,
    tier: scope.tier,
    ...request.rerunReason === undefined ? {} : { reason: request.rerunReason }
  });
  if (guard.kind === "unjustified-repeat")
    throw new Error(`The full-gate requirement is already satisfied at this revision by certificate ${guard.priorEntryId}; rerun it only with --reason <${FULL_SUITE_RERUN_REASONS.join("|")}>`);
  const resolvedRequirement = resolveRequirement(revised.ledger, request, scope);
  const requirementId = resolvedRequirement?.id;
  const memo = memoVerdict(revised.ledger, request, scope, requirementId);
  if (memo.kind === "skip")
    return skipResult({ request, revised, memo });
  const obligationsBefore = verificationEvidenceSummary({ ledger: revised.ledger, riskyPaths: [] }).reproduce.length;
  const outcome = request.effects.runCommand({ command: request.command, cwd: request.cwd });
  const write = recordVerificationEntry({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision,
    draft: draftFrom(request, scope, outcome, requirementId),
    resolvedRequirement,
    preservedOutput: outcome.output
  });
  return {
    kind: "ran",
    ...write,
    guard,
    outcome,
    obligationsBefore,
    obligationsAfter: verificationEvidenceSummary({ ledger: write.ledger, riskyPaths: [] }).reproduce.length,
    ...scope.elevatedFrom === undefined ? {} : { elevatedFrom: scope.elevatedFrom }
  };
}
function memoVerdict(ledger, request, scope, requirementId) {
  return verificationMemoVerdict({
    ledger,
    revision: request.revision,
    entry: {
      command: request.command,
      cwd: request.cwd,
      tier: scope.tier,
      coveredPaths: scope.coveredPaths,
      ...requirementId === undefined ? {} : { requirementId }
    },
    memoize: request.memoize
  });
}
function skipResult(request) {
  const { ledger } = request.revised;
  const entry = ledger.certificates.find((candidate) => candidate.id === request.memo.certificateId);
  if (entry === undefined)
    throw new Error(`Verification skip cites certificate ${request.memo.certificateId}, which the revised ledger does not hold; certificate ids are ${JSON.stringify(ledger.certificates.map((candidate) => candidate.id))}`);
  const auditPath = recordVerificationSkip({
    controlRoot: request.request.controlRoot,
    targetKey: request.request.targetKey,
    certificateId: entry.id,
    command: request.request.command,
    cwd: request.request.cwd,
    tier: entry.tier,
    coverageHash: request.memo.coverageHash
  });
  return {
    kind: "skipped-unchanged",
    ...request.revised,
    entry,
    coverageHash: request.memo.coverageHash,
    auditPath,
    obligations: verificationEvidenceSummary({ ledger, riskyPaths: [] }).reproduce.length
  };
}
var FAILURE_TAIL_LINES = 50, nodeVerificationRunnerEffects;
var init_verification_runner = __esm(() => {
  init_recovery_fingerprint();
  init_verification_freshness();
  init_verification_model();
  init_verification_requirements();
  init_verification_store();
  init_verification_effects();
  nodeVerificationRunnerEffects = {
    runCommand: runVerificationCommand,
    environmentFingerprint: verificationEnvironmentFingerprint
  };
});

// issues/.scripts/verification/verification-self-test-fixtures.ts
function assert2(condition, message) {
  if (!condition)
    throw new Error(`verification self-test: ${message}`);
}
function assertThrows(operation, expected) {
  try {
    operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    assert2(message.includes(expected), `expected ${JSON.stringify(expected)} in ${JSON.stringify(message)}`);
    return;
  }
  throw new Error(`verification self-test: expected a throw containing ${JSON.stringify(expected)}`);
}
function edited(changedPath) {
  return BASELINE_FILES.map((digest) => digest.path === changedPath ? { ...digest, contentHash: contentDigest(Buffer.from(`${changedPath}-edited`, "utf8")) } : digest);
}
function revision(overrides = {}) {
  const changedFiles = overrides.changedFiles ?? BASELINE_FILES;
  return {
    observedHead: HEAD,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(Buffer.from("# plan", "utf8")),
    planRequirementsChanged: false,
    ...overrides,
    changedFiles
  };
}
function entry(overrides = {}) {
  return {
    requirementId: undefined,
    command: "bun test ./tests/lifecycle",
    cwd: "issues/.scripts",
    tier: "focused",
    purpose: "edit-loop check for the run-status store",
    checklistIds: ["C1"],
    coveredPaths: ["issues/.scripts/lifecycle/"],
    startedAt: "2026-08-09T10:00:00.000Z",
    completedAt: "2026-08-09T10:00:12.000Z",
    exitCode: 0,
    outputDigest: contentDigest(Buffer.from("ok", "utf8")),
    freshness: "fresh",
    ...overrides
  };
}
function seeded(entries, requirements = []) {
  return entries.reduce((ledger, overrides) => upsertVerificationEntry({ ledger, entry: entry(overrides) }).ledger, { ...verificationLedger({ targetKey: "issue:sample", revision: revision() }), requirements });
}
function staleLedger() {
  return seeded([
    {},
    { command: "bun test ./tests/herdr", coveredPaths: ["herdr/"], environmentFingerprint: "env-1" },
    { command: "bun run quality", tier: "full", coveredPaths: [], purpose: "pre-merge gate", commandDigest: "cmd-1" }
  ]);
}
var LIFECYCLE_FILE = "issues/.scripts/lifecycle/run-status-store.ts", HERDR_FILE = "herdr/plugin.ts", BASELINE_FILES, COVERED_SCOPE, HEAD, FULL_GATE_RUN, PLAN_REQUIREMENT;
var init_verification_self_test_fixtures = __esm(() => {
  init_recovery_fingerprint();
  init_verification_model();
  init_verification_requirements();
  BASELINE_FILES = [
    { path: LIFECYCLE_FILE, contentHash: contentDigest(Buffer.from("lifecycle", "utf8")) },
    { path: HERDR_FILE, contentHash: contentDigest(Buffer.from("herdr", "utf8")) }
  ];
  COVERED_SCOPE = {
    tier: "focused",
    coveredPaths: ["issues/.scripts/lifecycle/"]
  };
  HEAD = "a".repeat(40);
  FULL_GATE_RUN = {
    requirementId: FULL_GATE_REQUIREMENT_ID,
    command: "bun run quality",
    tier: "full",
    coveredPaths: [],
    purpose: "pre-merge gate"
  };
  PLAN_REQUIREMENT = {
    id: "R-01",
    command: "bun test ./tests/lifecycle",
    cwd: "issues/.scripts",
    tier: "affected",
    source: "plan",
    coveredPaths: ["issues/.scripts/lifecycle/"]
  };
});

// issues/.scripts/verification/verification-economy-self-test.ts
import * as fs7 from "fs";
import * as path8 from "path";
function runMemoizationSelfTests() {
  const covered = { command: "bun test ./tests/lifecycle", cwd: "issues/.scripts", ...COVERED_SCOPE };
  const coverageHash = verificationCoverageHash({ coverage: COVERED_SCOPE, changedFiles: BASELINE_FILES });
  const green = seeded([{ ...COVERED_SCOPE, coverageHash, revisionFingerprint: diffFingerprint(BASELINE_FILES) }]);
  const verdict = (ledger, next, memoize = true) => {
    const result = verificationMemoVerdict({ ledger, revision: next, entry: covered, memoize });
    return result.kind === "skip" ? `skip:${result.certificateId}` : `run:${result.reason}`;
  };
  const elsewhere = revision({ changedFiles: edited(HERDR_FILE) });
  const survived = reviseVerificationLedger({ ledger: green, revision: elsewhere }).ledger;
  assert2(verdict(survived, elsewhere) === "skip:V-01", "expected an unrelated repair to skip the covered suite");
  const inside = revision({ changedFiles: edited(LIFECYCLE_FILE) });
  const staled = reviseVerificationLedger({ ledger: green, revision: inside }).ledger;
  assert2(verdict(staled, inside) === "run:no-green-run", "expected a repair inside the covered set to re-run in full");
  const mismatched = seeded([{ ...COVERED_SCOPE, coverageHash: "sha256:not-the-covered-bytes" }]);
  assert2(verdict(mismatched, revision()) === "run:coverage-changed", "expected a hash mismatch to re-run");
  const expandedCoverage = verificationMemoVerdict({
    ledger: green,
    revision: revision(),
    entry: { ...covered, coveredPaths: [...covered.coveredPaths, "herdr/"] },
    memoize: true
  });
  assert2(expandedCoverage.kind === "run" && expandedCoverage.reason === "coverage-changed", "expected an expanded coverage declaration to re-run even when its added files match the merge base");
  assert2(verdict(seeded([COVERED_SCOPE]), revision()) === "run:coverage-undeclared", "expected a certificate predating the coverage hash never to memoize");
  assert2(verdict(seeded([{ ...COVERED_SCOPE, coverageHash, exitCode: 1 }]), revision()) === "run:no-green-run", "expected a recorded failure never to memoize");
  assert2(verdict(seeded([]), revision()) === "run:no-green-run", "expected a suite never green to run in full");
  const gate = { command: FULL_GATE_COMMAND, cwd: "issues/.scripts", tier: "full", coveredPaths: [] };
  const gateLedger = seeded([{ ...FULL_GATE_RUN, coverageHash }]);
  assert2(verificationMemoVerdict({ ledger: gateLedger, revision: revision(), entry: gate, memoize: true }).kind === "run", "expected the full gate never to be skipped");
  assert2(verdict(survived, elsewhere, false) === "run:memoization-declined", "expected --fresh to decline a skip");
}
function runProportionalInventorySelfTests() {
  const scratch = [
    ...BASELINE_FILES,
    { path: "issues/open/sample/implementation/plan.md", contentHash: contentDigest(Buffer.from("plan", "utf8")) },
    { path: "issues/open/scratch-note.md", contentHash: contentDigest(Buffer.from("scratch", "utf8")) }
  ];
  const revised = reviseVerificationLedger({ ledger: staleLedger(), revision: revision({ changedFiles: scratch }) });
  assert2(revised.staled.length === 0, "expected a bookkeeping-only revision to stale nothing, including the full gate");
  assert2(verificationMergeGate(revised.ledger).kind === "satisfied", "expected the full gate to survive an issue-bookkeeping edit");
  assert2(revised.ledger.changedFiles.length === 4, "expected the merge-time inventory to still list every changed path, bookkeeping included");
  assert2(isVerificationBookkeepingPath("issues/open/scratch-note.md") && !isVerificationBookkeepingPath(LIFECYCLE_FILE), "expected bookkeeping to be a declared path set rather than a guess about the file");
  assert2(!isVerificationBookkeepingPath("issues/precedents.md.bak") && !isVerificationBookkeepingPath("issues/token-ledger.yaml.tmp"), "expected declared bookkeeping files to match exactly rather than as path prefixes");
  const source = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ changedFiles: edited(HERDR_FILE) })
  });
  assert2(source.staled.map((mark) => mark.reason).includes("diff-fingerprint-changed"), "expected a source edit to keep expiring the results that cover it");
}
function runRiskRevisionSelfTests() {
  const risky = { ...PLAN_REQUIREMENT, source: "risk", riskCritical: true };
  const atRevision = (revisionFingerprint) => verificationEvidenceSummary({
    ledger: seeded([{ requirementId: risky.id, ...revisionFingerprint === undefined ? {} : { revisionFingerprint } }], [risky]),
    riskyPaths: []
  }).reproduce.map((obligation) => obligation.reason);
  assert2(atRevision(diffFingerprint(BASELINE_FILES)).join(",") === "no-certificate", "expected the second consumer of one revision to reuse the fresh certificate the first produced");
  assert2(atRevision("sha256:an-earlier-revision").join(",") === "no-certificate,risk-critical-surface", "expected a certificate carried in from another revision still to owe a reproduction");
  assert2(atRevision(undefined).join(",") === "no-certificate,risk-critical-surface", "expected a certificate predating the revision field to owe a reproduction");
  const coverageHash = verificationCoverageHash({ coverage: risky, changedFiles: BASELINE_FILES });
  const memoVerdict2 = (revisionFingerprint) => {
    const ledger = seeded([
      {
        command: risky.command,
        cwd: risky.cwd,
        tier: risky.tier,
        coveredPaths: risky.coveredPaths,
        requirementId: risky.id,
        coverageHash,
        revisionFingerprint
      }
    ], [risky]);
    const result = verificationMemoVerdict({
      ledger,
      revision: revision(),
      entry: { ...risky, requirementId: risky.id },
      memoize: true
    });
    return result.kind === "skip" ? "skip" : `run:${result.reason}`;
  };
  assert2(memoVerdict2("sha256:an-earlier-revision") === "run:risk-critical-reproduction", "expected memoization to execute the first risk-critical reproduction at a new revision");
  assert2(memoVerdict2(diffFingerprint(BASELINE_FILES)) === "skip", "expected memoization to reuse the first risk-critical reproduction for a second consumer");
  const unassigned = seeded([
    {
      command: PLAN_REQUIREMENT.command,
      cwd: PLAN_REQUIREMENT.cwd,
      tier: PLAN_REQUIREMENT.tier,
      coveredPaths: PLAN_REQUIREMENT.coveredPaths,
      coverageHash
    }
  ], [PLAN_REQUIREMENT]);
  const assigned = verificationMemoVerdict({
    ledger: unassigned,
    revision: revision(),
    entry: { ...PLAN_REQUIREMENT, requirementId: PLAN_REQUIREMENT.id },
    memoize: true
  });
  assert2(assigned.kind === "run" && assigned.reason === "requirement-changed", "expected a prior unassigned run to execute before it can certify a newly registered requirement");
}
function runSettleDeferralSelfTests() {
  const SLOW_COMPLETED_AT = "2026-08-09T10:02:30.000Z";
  const reproduce = (entryOverrides, requirement = PLAN_REQUIREMENT) => verificationEvidenceSummary({
    ledger: seeded([
      {
        requirementId: requirement.id,
        freshness: "stale",
        staleReason: "diff-fingerprint-changed",
        ...entryOverrides
      }
    ], [requirement]),
    riskyPaths: []
  }).reproduce.filter((obligation) => obligation.requirementId === requirement.id);
  const deferred = reproduce({ completedAt: SLOW_COMPLETED_AT });
  assert2(deferred.length === 1 && deferred[0].reason === "stale-evidence" && deferred[0].settleOnly === true, "expected a stale green slow certificate to defer its reproduction to the acceptance boundary");
  assert2(reproduce({})[0].settleOnly === undefined, "expected a stale fast certificate to stay an immediate obligation");
  assert2(reproduce({ completedAt: SLOW_COMPLETED_AT, exitCode: 1 })[0].settleOnly === undefined, "expected a stale failing certificate to stay immediate however slow its command is");
  assert2(reproduce({ completedAt: SLOW_COMPLETED_AT }, { ...PLAN_REQUIREMENT, source: "risk", riskCritical: true })[0].settleOnly === undefined, "expected a risk-critical requirement never to defer its reproduction");
  const diffMarks = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ changedFiles: edited(LIFECYCLE_FILE) })
  }).staled;
  assert2(diffMarks.length > 0 && diffMarks.every((mark) => mark.changedPaths.join(",") === LIFECYCLE_FILE), "expected a diff-triggered expiry mark to name the covered path that expired it");
  const statedMarks = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ planRequirementsChanged: true })
  }).staled;
  assert2(statedMarks.length > 0 && statedMarks.every((mark) => mark.changedPaths.length === 0), "expected a stated-fact expiry mark to name no triggering paths");
}
function runProtocolRangeSelfTests() {
  const plain = renderVerificationLedger(seeded([{}]));
  assert2(JSON.parse(plain).protocol === VERIFICATION_LEDGER_PROTOCOL, "expected a ledger recording no memoization input to stay on the older vocabulary");
  const memoized = seeded([{ ...COVERED_SCOPE, coverageHash: "sha256:covered", revisionFingerprint: "sha256:rev" }]);
  const rendered = renderVerificationLedger(memoized);
  assert2(JSON.parse(rendered).protocol === VERIFICATION_MEMO_LEDGER_PROTOCOL, "expected a ledger carrying a coverage hash to be written at the memoization vocabulary");
  const parsed = parseVerificationLedger(rendered, "l.json");
  assert2(renderVerificationLedger(parsed) === rendered, "expected the newer ledger to round trip byte-identically");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...JSON.parse(rendered), protocol: VERIFICATION_LEDGER_PROTOCOL }), "l.json"), `cannot appear under ${VERIFICATION_LEDGER_PROTOCOL}`);
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...JSON.parse(plain), protocol: "l/v9" }), "l.json"), "expected one of");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...JSON.parse(plain), protocol: "verification-ledger/v9" }), "l.json"), "unsupported-future");
}
function runContainmentDriftSelfTests() {
  const manifest = JSON.parse(fs7.readFileSync(path8.join(import.meta.dir, "..", "package.json"), "utf8"));
  for (const command of FULL_GATE_CONTAINING_COMMANDS) {
    const scriptName = command.replace(/^bun run /, "");
    const script = manifest.scripts[scriptName];
    assert2(script !== undefined, `expected ${JSON.stringify(scriptName)} to be a script in package.json`);
    const steps = script === "bun --no-install quality.ts maintainer-gate" ? MAINTAINER_CHAIN.map((step) => `bun run ${step}`) : script.split(" && ");
    assert2(steps.includes(FULL_GATE_COMMAND), `expected ${scriptName} to run ${JSON.stringify(FULL_GATE_COMMAND)} as a step, got ${JSON.stringify(script)}`);
  }
}
function runVerificationEconomySelfTests() {
  runMemoizationSelfTests();
  runProportionalInventorySelfTests();
  runRiskRevisionSelfTests();
  runSettleDeferralSelfTests();
  runProtocolRangeSelfTests();
  runContainmentDriftSelfTests();
}
var init_verification_economy_self_test = __esm(() => {
  init_recovery_fingerprint();
  init_verification_codec();
  init_verification_freshness();
  init_verification_model();
  init_maintainer_gate();
  init_verification_requirements();
  init_verification_self_test_fixtures();
});

// issues/.scripts/verification/verification-store-self-test.ts
import * as fs8 from "fs";
import * as path9 from "path";
function fakeEffects(exitCode2, output, beforeReturn = () => {}) {
  return {
    runCommand: () => {
      beforeReturn();
      return {
        exitCode: exitCode2,
        output,
        startedAt: "2026-08-09T11:00:00.000Z",
        completedAt: "2026-08-09T11:04:00.000Z"
      };
    },
    environmentFingerprint: () => "env-1"
  };
}
function ran(request, memoize = true) {
  const result = runVerification({ ...request, memoize });
  if (result.kind !== "ran")
    throw new Error(`verification self-test: expected a run, got ${result.kind}`);
  return result;
}
function runStoreSelfTests(controlRoot) {
  const targetKey = "series:optimization:17";
  const request = {
    controlRoot,
    targetKey,
    revision: revision(),
    command: "bun run quality",
    cwd: "issues/.scripts",
    tier: "full",
    purpose: "pre-merge gate",
    checklistIds: ["C7"],
    coveredPaths: []
  };
  assert2(readVerificationLedger({ controlRoot, targetKey }) === undefined, "expected no ledger before the first record");
  const failed = ran({ ...request, effects: fakeEffects(1, "FAIL log line") });
  assert2(failed.guard.kind === "first-full-run", "expected the first full run to report as such");
  assert2(failed.entry.outputPath !== undefined, "expected failed output to be preserved to a file");
  const outputPath = verificationOutputPath(controlRoot, targetKey, failed.entry.id);
  assert2(fs8.readFileSync(outputPath, "utf8") === "FAIL log line", "expected the preserved output to hold the log");
  assert2(failed.entry.outputDigest === contentDigest(Buffer.from("FAIL log line", "utf8")), "expected the digest to cover exactly the preserved bytes");
  assert2(verificationReceiptLines(failed).length === 3 && verificationReceiptLines(failed).at(-1)?.startsWith("full output:") === true, "expected a short failure to render its output and the full log path");
  const passed = ran({ ...request, effects: fakeEffects(0, "ok") });
  assert2(passed.guard.kind === "first-full-run", "expected a failed prior run not to make the rerun a duplicate");
  assert2(passed.entry.id === failed.entry.id, "expected the rerun to supersede the failed entry");
  assert2(fs8.readFileSync(outputPath, "utf8") === "ok", "expected a passing run's output to be preserved too");
  assert2(passed.entry.requirementId === FULL_GATE_REQUIREMENT_ID, "expected a full-tier run to answer the implicit full-gate requirement");
  assert2(verificationReceiptLines(passed).length <= 10, "expected a successful record receipt to stay within 10 lines");
  const longFailure = {
    ...failed,
    outcome: { ...failed.outcome, output: `${Array.from({ length: 80 }, (_, index) => `line-${index}`).join(`
`)}
` }
  };
  const failureReceipt = verificationReceiptLines(longFailure);
  assert2(failureReceipt.length === 52, "expected a failing receipt to carry 50 output lines plus its two labels");
  assert2(failureReceipt[1] === "line-30" && failureReceipt[50] === "line-79", "expected the failure receipt to carry exactly the last 50 output lines");
  assert2(passed.obligationsBefore === 1 && passed.obligationsAfter === 0, `expected the receipt's obligation delta to be 1 -> 0, got ${passed.obligationsBefore} -> ${passed.obligationsAfter}`);
  assertThrows(() => ran({ ...request, effects: fakeEffects(0, "ok") }), "The full-gate requirement is already satisfied");
  const cited = ran({ ...request, rerunReason: "flake-confirmation", effects: fakeEffects(0, "ok") });
  assert2(cited.guard.kind === "repeat-with-reason", "expected a cited second full pass to carry its reason");
  assert2(cited.entry.rerunReason === "flake-confirmation", "expected the reason to be recorded on the certificate");
  const stored = readVerificationLedger({ controlRoot, targetKey });
  if (stored === undefined)
    throw new Error("verification self-test: expected a stored ledger");
  assert2(stored.certificates.length === 1, "expected one certificate per identity after four runs");
  assert2(verificationMergeGate(stored).kind === "satisfied", "expected a fresh passing full run to satisfy the gate");
  assert2(fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8").trim().split(`
`).length === 3, "expected one audit line per recorded run");
}
function runRequirementStoreSelfTests(controlRoot) {
  const targetKey = "issue:requirements";
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: "plan requirement", checklistIds: [], effects: fakeEffects(0, "ok") };
  const first = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  assert2(first.requirement.id === "R-01", "expected the first registered requirement id");
  const again = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  assert2(again.requirement.id === "R-01" && again.ledger.requirements.length === 1, "re-registering an identical command is idempotent");
  const summary = verificationEvidenceSummary({ ledger: again.ledger, riskyPaths: [] });
  assert2(summary.reproduce.map((obligation) => obligation.requirementId).join(",") === `${FULL_GATE_REQUIREMENT_ID},R-01`, "expected the full gate and the registered requirement to be the whole obligation set");
  const answered = ran({ ...base, ...run });
  assert2(answered.entry.requirementId === "R-01", "expected an exact command match to resolve the requirement id");
  const ambiguous = registerStoredVerificationRequirement({
    ...base,
    draft: { ...REQUIREMENT_DRAFT, cwd: "herdr", coveredPaths: ["herdr/"] }
  });
  assert2(ambiguous.requirement.id === "R-02", "expected a different cwd to be a different requirement");
  assertThrows(() => ran({ ...base, ...run, purpose: "ambiguous" }), "state which with --requirement <id>");
  const retired = retireStoredVerificationRequirement({ ...base, requirementId: "R-02" });
  assert2(retired.ledger.requirements.length === 1, "expected retirement to remove exactly the named requirement");
  assertThrows(() => retireStoredVerificationRequirement({ ...base, requirementId: FULL_GATE_REQUIREMENT_ID }), "is implicit and cannot be retired");
  const auditText = fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8");
  assert2(auditText.includes('"event":"retirement"'), "expected the retirement to land in the audit sidecar");
}
function runRequirementCascadeSelfTests(controlRoot) {
  const targetKey = "issue:requirement-cascade";
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: "requirement cascade", checklistIds: [], effects: fakeEffects(0, "ok") };
  const first = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const answered = ran({ ...base, ...run });
  const second = registerStoredVerificationRequirement({
    ...base,
    draft: { ...REQUIREMENT_DRAFT, command: "bun test ./tests/herdr", coveredPaths: ["herdr/"] }
  });
  retireStoredVerificationRequirement({ ...base, requirementId: second.requirement.id });
  const preserved = readVerificationLedger({ controlRoot, targetKey });
  if (preserved === undefined)
    throw new Error("verification self-test: expected the preserved ledger");
  assert2(preserved.requirements.some((requirement) => requirement.id === first.requirement.id) && preserved.certificates.some((certificate) => certificate.id === answered.entry.id), "expected an uncited retirement to preserve the cited requirement and certificate");
  retireStoredVerificationRequirement({ ...base, requirementId: first.requirement.id });
  const cited = readVerificationLedger({ controlRoot, targetKey });
  if (cited === undefined)
    throw new Error("verification self-test: expected the retired ledger");
  assert2(!cited.requirements.some((requirement) => requirement.id === first.requirement.id) && !cited.certificates.some((certificate) => certificate.requirementId === first.requirement.id), "expected a cited retirement to remove the requirement and its certificate");
  const retirementLines = fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8").trim().split(`
`).filter((line) => line.includes('"event":"retirement"') && line.includes(`"id":"${first.requirement.id}"`) && line.includes(`"removedCertificateIds":["${answered.entry.id}"]`));
  assert2(retirementLines.length === 1, "expected the retirement audit to name the requirement and removed certificate");
}
function runConcurrentRequirementSelfTests(controlRoot) {
  const targetKey = "issue:requirement-cascade-concurrent";
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: "requirement cascade", checklistIds: [], effects: fakeEffects(0, "ok") };
  const concurrent = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const replacementDraft = {
    ...REQUIREMENT_DRAFT,
    command: "bun test ./tests/replacement",
    coveredPaths: ["replacement/"]
  };
  assertThrows(() => ran({
    ...base,
    ...run,
    effects: fakeEffects(0, "ok", () => {
      retireStoredVerificationRequirement({ ...base, requirementId: concurrent.requirement.id });
      const replacement = registerStoredVerificationRequirement({ ...base, draft: replacementDraft });
      assert2(replacement.requirement.id === concurrent.requirement.id, "expected the replacement requirement to reuse the retired id");
    })
  }), "changed between resolution and record");
  const concurrentLedger = readVerificationLedger(base);
  if (concurrentLedger === undefined)
    throw new Error("verification self-test: expected the replacement ledger");
  assert2(concurrentLedger.certificates.length === 0 && concurrentLedger.requirements.some((requirement) => requirement.id === concurrent.requirement.id && requirement.command === replacementDraft.command), "expected a recycled requirement id to remain registered without accepting the old run");
  assert2(!fs8.existsSync(verificationOutputPath(base.controlRoot, base.targetKey, "V-01")), "expected a mismatched run to preserve no output");
}
function runRequirementIdentitySelfTests(controlRoot) {
  const targetKey = "issue:requirement-identity";
  const base = { controlRoot, targetKey, revision: revision() };
  const registered = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const refreshedDraft = { ...REQUIREMENT_DRAFT, coveredPaths: ["issues/.scripts/refreshed/"], riskCritical: true };
  const accepted = ran({
    ...base,
    ...REQUIREMENT_DRAFT,
    requirementId: registered.requirement.id,
    purpose: "requirement identity",
    checklistIds: [],
    effects: fakeEffects(0, "ok", () => {
      const refreshed = registerStoredVerificationRequirement({ ...base, draft: refreshedDraft });
      assert2(refreshed.requirement.id === registered.requirement.id, "expected an idempotent registration to keep the requirement id");
    })
  });
  assert2(accepted.entry.requirementId === registered.requirement.id, "expected the refreshed requirement to be answered");
  const refreshedLedger = readVerificationLedger({ controlRoot, targetKey });
  if (refreshedLedger === undefined)
    throw new Error("verification self-test: expected the refreshed ledger");
  assert2(refreshedLedger.requirements[0]?.coveredPaths[0] === refreshedDraft.coveredPaths[0] && refreshedLedger.requirements[0]?.riskCritical === true, "expected an idempotent registration to refresh non-identity fields");
}
function runMissingRequirementSnapshotSelfTests(controlRoot) {
  const targetKey = "issue:missing-resolution-snapshot";
  const missingBase = { controlRoot: path9.join(controlRoot, "missing-resolution"), targetKey, revision: revision() };
  const missing = registerStoredVerificationRequirement({ ...missingBase, draft: REQUIREMENT_DRAFT });
  assertThrows(() => recordVerificationEntry({
    ...missingBase,
    draft: {
      ...REQUIREMENT_DRAFT,
      requirementId: missing.requirement.id,
      purpose: "missing resolution snapshot",
      checklistIds: [],
      startedAt: "2026-08-09T11:00:00.000Z",
      completedAt: "2026-08-09T11:04:00.000Z",
      exitCode: 0,
      outputDigest: contentDigest(Buffer.from("ok", "utf8"))
    },
    preservedOutput: "ok"
  }), "recorded without its resolution snapshot");
  const missingLedger = readVerificationLedger(missingBase);
  if (missingLedger === undefined)
    throw new Error("verification self-test: expected the missing-snapshot ledger");
  assert2(missingLedger.certificates.length === 0, "expected a missing resolution snapshot to record no certificate");
}
function runRetiredOutputSelfTests(controlRoot) {
  const targetKey = "issue:retired-output";
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: "retired output", checklistIds: [] };
  const firstRequirement = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const first = ran({ ...base, ...run, effects: fakeEffects(0, "OUTPUT-OF-FIRST-RUN") });
  const outputPath = verificationOutputPath(controlRoot, targetKey, first.entry.id);
  retireStoredVerificationRequirement({ ...base, requirementId: firstRequirement.requirement.id });
  const secondDraft = {
    ...REQUIREMENT_DRAFT,
    command: "bun test ./tests/retired-output",
    coveredPaths: ["retired-output/"]
  };
  registerStoredVerificationRequirement({ ...base, draft: secondDraft });
  const second = ran({
    ...base,
    ...secondDraft,
    purpose: "retired output",
    checklistIds: [],
    effects: fakeEffects(0, "OUTPUT-OF-SECOND-RUN")
  });
  const retirementLine = fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8").split(`
`).find((line) => line.includes('"event":"retirement"'));
  assert2(retirementLine !== undefined && retirementLine.includes(`"removedCertificateIds":["${first.entry.id}"]`) && !retirementLine.includes(`"${second.entry.id}"`), "expected the retirement audit to name the removed certificate without the replacement id");
  assert2(second.entry.id !== first.entry.id, "expected a retired certificate id not to be reused");
  assert2(fs8.readFileSync(outputPath, "utf8") === "OUTPUT-OF-FIRST-RUN", "expected the retired certificate output to remain unchanged");
}
function runFreshnessBlindRequirementSelfTests(controlRoot) {
  const targetKey = "issue:requirement-cascade-freshness";
  const freshBase = { controlRoot: path9.join(controlRoot, "freshness-blind"), targetKey, revision: revision() };
  const freshRequirement = registerStoredVerificationRequirement({ ...freshBase, draft: REQUIREMENT_DRAFT });
  const run = { ...REQUIREMENT_DRAFT, purpose: "requirement cascade", checklistIds: [], effects: fakeEffects(0, "ok") };
  const stale = ran({ ...freshBase, ...run });
  const fresh = ran({
    ...freshBase,
    ...run,
    command: "bun test ./tests/lifecycle --fresh",
    requirementId: freshRequirement.requirement.id
  });
  const challenge = revision({ coverageChallengedEntryIds: [stale.entry.id] });
  const revised = reviseStoredVerificationLedger({ ...freshBase, revision: challenge });
  assert2(revised.ledger.certificates.some((certificate) => certificate.id === stale.entry.id && certificate.requirementId === freshRequirement.requirement.id && certificate.freshness === "stale") && revised.ledger.certificates.some((certificate) => certificate.id === fresh.entry.id && certificate.requirementId === freshRequirement.requirement.id && certificate.freshness === "fresh"), "expected one stale and one fresh certificate for the same requirement");
  retireStoredVerificationRequirement({
    ...freshBase,
    revision: challenge,
    requirementId: freshRequirement.requirement.id
  });
  const cleared = readVerificationLedger({ controlRoot: freshBase.controlRoot, targetKey: freshBase.targetKey });
  if (cleared === undefined)
    throw new Error("verification self-test: expected the cascaded ledger");
  assert2(cleared.certificates.length === 0, "expected retirement to remove stale and fresh certificates");
  const targetDirectory = verificationTargetDirectory(freshBase.controlRoot, freshBase.targetKey);
  const auditText = fs8.readFileSync(verificationAuditPath(targetDirectory), "utf8");
  assert2(auditText.split(`
`).some((line) => line.includes('"event":"retirement"') && line.includes(`"id":"${freshRequirement.requirement.id}"`) && line.includes(`"removedCertificateIds":["${stale.entry.id}","${fresh.entry.id}"]`)), "expected the freshness-blind retirement audit to name the requirement and both removed certificates");
}
function runResetSelfTests(controlRoot) {
  const targetKey = "issue:legacy";
  const directory = verificationTargetDirectory(controlRoot, targetKey);
  fs8.mkdirSync(directory, { recursive: true });
  const legacy = {
    protocol: "verification-ledger/v1",
    targetKey,
    baseCommit: "b".repeat(40),
    diffFingerprint: "fingerprint-1",
    planHash: "plan-1",
    changedFiles: [{ path: LIFECYCLE_FILE, contentHash: "hash-1" }],
    entries: []
  };
  fs8.writeFileSync(path9.join(directory, "ledger.json"), `${JSON.stringify(legacy, null, 2)}
`, "utf8");
  assertThrows(() => readVerificationLedger({ controlRoot, targetKey }), VERIFICATION_RESET_VERB);
  assertThrows(() => clearVerificationLedger({ controlRoot, targetKey }), VERIFICATION_RESET_VERB);
  assert2(resetVerificationLedger({ controlRoot, targetKey: "issue:never-existed" }).outcome === "absent", "expected a reset of an unknown target to report absent");
  const result = resetVerificationLedger({ controlRoot, targetKey });
  assert2(result.outcome === "reset", "expected the legacy store to reset");
  const restarted = readVerificationLedger({ controlRoot, targetKey });
  if (restarted === undefined)
    throw new Error("verification self-test: expected a restarted ledger");
  assert2(restarted.requirements.length === 0 && restarted.certificates.length === 0, "expected the restarted ledger to be empty");
  assert2(restarted.diffFingerprint === "fingerprint-1" && restarted.changedFiles.length === 1, "expected the restarted ledger to answer for the revision it archived");
  assert2(verificationEvidenceSummary({ ledger: restarted, riskyPaths: [] }).reproduce.map((obligation) => obligation.requirementId).join(",") === FULL_GATE_REQUIREMENT_ID, "expected the full gate to be the restarted ledger only requirement");
  const auditText = fs8.readFileSync(verificationAuditPath(directory), "utf8");
  assert2(auditText.includes('"event":"reset"'), "expected the reset to be archived in the sidecar");
  assert2(auditText.includes("verification-ledger/v1"), "expected the archived ledger to be carried verbatim");
}
function runExpiryAuditSelfTests(controlRoot) {
  const targetKey = "issue:expiry-audit";
  ran({
    controlRoot,
    targetKey,
    revision: revision(),
    command: "bun run quality",
    cwd: "issues/.scripts",
    tier: "full",
    purpose: "pre-merge gate",
    checklistIds: [],
    coveredPaths: [],
    effects: fakeEffects(0, "ok")
  });
  reviseStoredVerificationLedger({
    controlRoot,
    targetKey,
    revision: revision({ planRequirementsChanged: true })
  });
  const auditText = fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8");
  assert2(auditText.includes('"event":"expiry"'), "expected a revision-only expiry to land in the audit sidecar");
}
function runQualitySelfCheckSelfTests(controlRoot) {
  const targetKey = "issue:self-check";
  const selfCheck = {
    standardHash: contentDigest(Buffer.from("standards", "utf8")),
    measuredAt: "2026-08-09T12:00:00.000Z",
    evidencePath: "issues/open/self-check/implementation/plan.md",
    findingIds: ["AQ-COMPLEXITY-01", "AQ-DRY-02"]
  };
  const first = recordVerificationQualitySelfCheck({
    controlRoot,
    targetKey,
    revision: revision(),
    qualitySelfCheck: selfCheck
  });
  assert2(first.ledger.qualitySelfCheck?.findingIds.length === 2, "expected the evidence set to be recorded");
  const same = reviseVerificationLedger({ ledger: first.ledger, revision: revision() });
  assert2(same.ledger.qualitySelfCheck !== undefined, "expected the evidence set to survive its own revision");
  const edited2 = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from("edited", "utf8")) },
    BASELINE_FILES[1]
  ];
  const next = reviseVerificationLedger({ ledger: first.ledger, revision: revision({ changedFiles: edited2 }) });
  assert2(next.ledger.qualitySelfCheck === undefined, "expected a new diff revision to drop the prior evidence set");
}
function runClearSelfTests(controlRoot) {
  const run = (targetKey) => {
    ran({
      controlRoot,
      targetKey,
      revision: revision(),
      command: "bun run quality",
      cwd: "issues/.scripts",
      tier: "full",
      purpose: "pre-merge gate",
      checklistIds: [],
      coveredPaths: [],
      effects: fakeEffects(1, "FAIL")
    });
  };
  run("series:optimization:17");
  run("series:optimization:18");
  run("issue:standalone");
  assert2(clearVerificationLedger({ controlRoot, targetKey: "issue:never-ran" }).outcome === "absent", "expected an unknown target to report absent");
  const cleared = clearVerificationLedger({ controlRoot, targetKey: "series:optimization:17" });
  assert2(cleared.outcome === "cleared", "expected a present target to report cleared");
  assert2(cleared.removed.length === 3, `expected the ledger, its output, and the audit sidecar to be reported, got ${cleared.removed.length}`);
  assert2(readVerificationLedger({ controlRoot, targetKey: "series:optimization:17" }) === undefined, "expected the cleared ledger to be gone");
  assert2(readVerificationLedger({ controlRoot, targetKey: "series:optimization:18" }) !== undefined, "expected a sibling series leaf to keep its ledger");
  assert2(readVerificationLedger({ controlRoot, targetKey: "issue:standalone" }) !== undefined, "expected an unrelated standalone target to keep its ledger");
  assert2(clearVerificationLedger({ controlRoot, targetKey: "series:optimization:17" }).outcome === "absent", "expected a second consecutive clear to report absent");
}
function runMemoizationStoreSelfTests(controlRoot) {
  const targetKey = "issue:memoized";
  const suite = {
    controlRoot,
    targetKey,
    command: "bun test ./tests/lifecycle",
    cwd: "issues/.scripts",
    tier: "affected",
    purpose: "affected-tier suite",
    checklistIds: [],
    coveredPaths: ["issues/.scripts/lifecycle/"]
  };
  const green = ran({ ...suite, revision: revision(), effects: fakeEffects(0, "ok") });
  assert2(green.entry.coverageHash !== undefined, "expected a green run to record the coverage identity it verified");
  const elsewhere = revision({ changedFiles: edited(HERDR_FILE) });
  const skipped = runVerification({ ...suite, revision: elsewhere, memoize: true, effects: REFUSING_EFFECTS });
  if (skipped.kind !== "skipped-unchanged")
    throw new Error("verification self-test: expected a memoized skip");
  assert2(skipped.entry.id === green.entry.id, "expected the skip to name the green run it relies on");
  const auditText = fs8.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), "utf8");
  assert2(auditText.includes('"event":"skipped-unchanged"'), "expected the skip to land in the audit sidecar");
  assert2(auditText.includes(`"certificateId":"${green.entry.id}"`), "expected the audit line to name the certificate the skip stands on");
  const receipt = verificationReceiptLines(skipped);
  assert2(receipt[0].startsWith("verification: skipped-unchanged") && receipt[1].includes(green.entry.id), "expected the receipt to state the skip and the evidence it rests on");
  const forced = ran({ ...suite, revision: elsewhere, effects: fakeEffects(0, "ok") }, false);
  assert2(forced.entry.id === green.entry.id, "expected a declined memoization to supersede the same certificate");
  assertThrows(() => ran({ ...suite, revision: revision({ changedFiles: edited(LIFECYCLE_FILE) }), effects: REFUSING_EFFECTS }), "a memoized skip must not execute the command");
}
function runContainmentStoreSelfTests(controlRoot) {
  const targetKey = "issue:containment";
  const maintainer = ran({
    controlRoot,
    targetKey,
    revision: revision(),
    command: "bun run quality:maintainer",
    cwd: "issues/.scripts",
    tier: "affected",
    purpose: "maintainer gate",
    checklistIds: [],
    coveredPaths: ["issues/.scripts/lifecycle/"],
    effects: fakeEffects(0, "ok")
  });
  assert2(maintainer.entry.tier === "full", "expected a run containing the gate to be recorded at the tier it reached");
  assert2(maintainer.elevatedFrom === "affected", "expected the receipt to state the tier the caller stated");
  assert2(maintainer.entry.coveredPaths.length === 0, "expected a full-tier record to claim the repository, not a slice");
  assert2(maintainer.entry.requirementId === FULL_GATE_REQUIREMENT_ID, "expected the maintainer run to answer the full-gate requirement");
  assert2(verificationMergeGate(maintainer.ledger).kind === "satisfied", "expected a green maintainer run to satisfy the full gate");
  assertThrows(() => ran({
    controlRoot,
    targetKey,
    revision: revision(),
    command: "bun run quality",
    cwd: "issues/.scripts",
    tier: "full",
    purpose: "separate full suite",
    checklistIds: [],
    coveredPaths: [],
    effects: fakeEffects(0, "ok")
  }), "The full-gate requirement is already satisfied");
}
function runVerificationStoreSelfTests(root) {
  runStoreSelfTests(path9.join(root, "store"));
  runRequirementStoreSelfTests(path9.join(root, "requirements"));
  runRequirementCascadeSelfTests(path9.join(root, "requirement-cascade"));
  runConcurrentRequirementSelfTests(path9.join(root, "concurrent-record"));
  runRequirementIdentitySelfTests(path9.join(root, "requirement-identity"));
  runMissingRequirementSnapshotSelfTests(path9.join(root, "missing-resolution-snapshot"));
  runRetiredOutputSelfTests(path9.join(root, "retired-output"));
  runFreshnessBlindRequirementSelfTests(path9.join(root, "requirement-cascade-freshness"));
  runResetSelfTests(path9.join(root, "reset"));
  runExpiryAuditSelfTests(path9.join(root, "expiry-audit"));
  runQualitySelfCheckSelfTests(path9.join(root, "self-check"));
  runClearSelfTests(path9.join(root, "clear"));
  runMemoizationStoreSelfTests(path9.join(root, "memoized"));
  runContainmentStoreSelfTests(path9.join(root, "containment"));
}
var REQUIREMENT_DRAFT, REFUSING_EFFECTS;
var init_verification_store_self_test = __esm(() => {
  init_recovery_fingerprint();
  init_verification_freshness();
  init_verification_audit();
  init_verification_requirements();
  init_verification_runner();
  init_verification_store();
  init_verification_self_test_fixtures();
  REQUIREMENT_DRAFT = {
    command: "bun test ./tests/lifecycle",
    cwd: "issues/.scripts",
    tier: "affected",
    source: "plan",
    coveredPaths: ["issues/.scripts/lifecycle/"]
  };
  REFUSING_EFFECTS = {
    runCommand: () => {
      throw new Error("verification self-test: a memoized skip must not execute the command");
    },
    environmentFingerprint: () => "env-1"
  };
});

// issues/.scripts/verification/verification-layout-self-test.ts
import * as fs9 from "fs";
import * as path10 from "path";
function runLayoutSelfTests(controlRoot) {
  const targetKey = "issue:layout";
  const segment = verificationTargetSegment(targetKey);
  writeVerificationLedger({ controlRoot, ledger: verificationLedger({ targetKey, revision: revision() }) });
  assert2(fs9.existsSync(path10.join(verificationTargetDirectory(controlRoot, targetKey), VERIFICATION_LEDGER_FILE_NAME)), "expected the ledger to sit inside the target directory");
  assert2(JSON.stringify(fs9.readdirSync(verificationDirectory(controlRoot))) === JSON.stringify([segment]), "expected the store root to hold target directories only");
  assert2(verificationLedgerRepoPath(targetKey) === `issues/run/verification/${segment}/ledger.json`, "expected the cited locator to name the same path the store writes");
  assert2(JSON.stringify(verificationLedgerTargets(verificationDirectory(controlRoot))) === JSON.stringify([segment]), "expected the stored target to be listed by segment");
}
function runRelocationSelfTests(controlRoot) {
  const targetKey = "issue:legacy";
  const seededLedger = {
    ...verificationLedger({ targetKey, revision: revision() }),
    certificates: seeded([{}]).certificates
  };
  const legacyPath = path10.join(verificationDirectory(controlRoot), `${verificationTargetSegment(targetKey)}.json`);
  fs9.mkdirSync(path10.dirname(legacyPath), { recursive: true });
  fs9.writeFileSync(legacyPath, renderVerificationLedger(seededLedger), "utf8");
  assert2(readVerificationLedger({ controlRoot, targetKey })?.certificates.length === 1, "expected a pre-move flat ledger to stay readable");
  const write = reviseStoredVerificationLedger({ controlRoot, targetKey, revision: revision() });
  assert2(write.ledger.certificates.length === 1, "expected the relocation to carry the recorded certificates");
  assert2(!fs9.existsSync(legacyPath), "expected the first write to remove the pre-move flat ledger");
  assert2(fs9.existsSync(verificationLedgerPath(controlRoot, targetKey)), "expected the relocated ledger to stand at the current path");
}
function runLegacyClearSelfTests(controlRoot) {
  const targetKey = "issue:stranded";
  const legacyPath = path10.join(verificationDirectory(controlRoot), `${verificationTargetSegment(targetKey)}.json`);
  fs9.mkdirSync(path10.dirname(legacyPath), { recursive: true });
  fs9.writeFileSync(legacyPath, renderVerificationLedger(verificationLedger({ targetKey, revision: revision() })), "utf8");
  const cleared = clearVerificationLedger({ controlRoot, targetKey });
  assert2(cleared.outcome === "cleared", "expected a clear to reach a pre-move flat ledger");
  assert2(!fs9.existsSync(legacyPath), "expected the clear to remove the pre-move flat ledger");
}
function runVerificationLayoutSelfTests(root) {
  runLayoutSelfTests(path10.join(root, "layout"));
  runRelocationSelfTests(path10.join(root, "relocation"));
  runLegacyClearSelfTests(path10.join(root, "legacy-clear"));
}
var init_verification_layout_self_test = __esm(() => {
  init_verification_codec();
  init_verification_model();
  init_verification_self_test_fixtures();
  init_verification_store();
});

// issues/.scripts/verification/verification-requirements-self-test.ts
function runSetSelfTests() {
  const implicit = verificationRequirements([], []);
  assert2(implicit.length === 1 && implicit[0].id === FULL_GATE_REQUIREMENT_ID && implicit[0].command === ORDINARY_GATE_COMMAND, "expected the gate to be present without anybody registering it, at ordinary scope for an empty delta");
  assert2(implicit[0].tier === "full" && implicit[0].coveredPaths.length === 0, "expected the gate requirement to keep the full-tier identity at every scope");
}
function runGateScopeSelfTests() {
  assert2(gateScopeFor([]) === "ordinary", "expected an empty delta to owe the ordinary gate");
  assert2(gateScopeFor(["src/app.ts", "docs/notes.md", "issues/open/some-issue.md"]) === "ordinary", "expected changes outside every declared surface to owe the ordinary gate");
  assert2(gateScopeFor(["issues/.scripts/lifecycle/lifecycle-model.ts"]) === "protected", "expected a lifecycle machinery change to owe the protected gate");
  assert2(gateScopeFor(["herdr/plugin.ts"]) === "protected", "expected a Herdr adapter change to owe the protected gate");
  assert2(gateScopeFor(["skills/init-issues/payload/issues/.scripts/lifecycle/lifecycle-model.ts"]) === "critical", "expected a payload-surface change to owe the full gate");
  assert2(gateScopeFor(["issues/.scripts/quality.ts"]) === "critical" && gateScopeFor(["issues/.scripts/quality/diff-gate.ts"]) === "critical" && gateScopeFor(["issues/.scripts/package.json"]) === "critical", "expected the gate definition and the dependency manifest to owe the full gate");
  assert2(gateScopeFor(["issues/.scripts/quality.tsx"]) === "protected", "expected a file entry to match exactly rather than as a prefix");
  assert2(gateScopeFor(["issues/.scripts/lifecycle/lifecycle-model.ts", "skills/implement-issue/SKILL.md"]) === "critical", "expected the most severe touched surface to decide the scope");
  const ordinary = fullGateRequirementFor(["src/app.ts"]);
  const protectedGate = fullGateRequirementFor(["issues/.scripts/lifecycle/lifecycle-model.ts"]);
  const critical = fullGateRequirementFor(["skills/implement-issue/SKILL.md"]);
  assert2(ordinary.command === ORDINARY_GATE_COMMAND && protectedGate.command === PROTECTED_GATE_COMMAND && critical.command === FULL_GATE_COMMAND, "expected each scope to advertise its own gate command");
  assert2([ordinary, protectedGate, critical].every((requirement) => requirement.id === FULL_GATE_REQUIREMENT_ID && requirement.tier === "full" && requirement.source === "full-gate" && requirement.coveredPaths.length === 0), "expected only the command to vary with the scope");
}
function runRegistrationSelfTests() {
  const first = registerVerificationRequirement({ stored: [], draft: PLAN_DRAFT });
  assert2(first.requirement.id === "R-01", "expected the first assignable requirement id");
  const idempotent = registerVerificationRequirement({ stored: first.requirements, draft: PLAN_DRAFT });
  assert2(idempotent.requirement.id === "R-01" && idempotent.requirements.length === 1, "expected re-registering an identical command to be idempotent");
  const second = registerVerificationRequirement({
    stored: first.requirements,
    draft: { ...PLAN_DRAFT, command: "bun run lint" }
  });
  assert2(second.requirement.id === "R-02" && second.requirements.length === 2, "expected a new command to be a new id");
  assertThrows(() => registerVerificationRequirement({ stored: [], draft: { ...PLAN_DRAFT, coveredPaths: [] } }), "must declare the paths its command exercises");
  const retired = retireVerificationRequirement({ stored: second.requirements, id: "R-01" });
  assert2(retired.requirements.map((requirement) => requirement.id).join(",") === "R-02", "expected retirement to remove exactly the named requirement");
  assertThrows(() => retireVerificationRequirement({ stored: second.requirements, id: "R-09" }), "is not registered");
  assertThrows(() => retireVerificationRequirement({ stored: second.requirements, id: FULL_GATE_REQUIREMENT_ID }), "is implicit and cannot be retired");
  assertThrows(() => assertVerificationRequirementId("V-01"), "is malformed");
}
function runMatchSelfTests() {
  const stored = registerVerificationRequirement({ stored: [], draft: PLAN_DRAFT }).requirements;
  const requirements = verificationRequirements(stored, []);
  const kind = (command, tier, statedId) => matchVerificationRequirement({
    requirements,
    command,
    tier,
    ...statedId === undefined ? {} : { statedId }
  }).kind;
  assert2(kind("bun run quality:maintainer", "full") === "matched", "expected any full-tier run to answer the full gate");
  assert2(kind(PLAN_DRAFT.command, "affected") === "matched", "expected an exact command match to resolve");
  assert2(kind(PLAN_DRAFT.command, "focused") === "matched", "expected the tier not to take part in resolution");
  assert2(kind("bun test ./tests/herdr", "focused") === "unmatched", "expected an edit-loop run to answer nothing");
  assert2(kind("anything", "affected", "R-01") === "matched", "expected a stated id to win");
  assertThrows(() => kind("anything", "affected", "R-07"), "is not registered");
  assertThrows(() => kind("anything", "affected", FULL_GATE_REQUIREMENT_ID), "requires a full-tier");
  assertThrows(() => kind("anything", "full", "R-01"), `answers ${FULL_GATE_REQUIREMENT_ID}`);
  const twins = [
    { ...PLAN_DRAFT, id: "R-01" },
    { ...PLAN_DRAFT, id: "R-02", cwd: "herdr", coveredPaths: ["herdr/"] }
  ];
  const ambiguous = matchVerificationRequirement({
    requirements: verificationRequirements(twins, []),
    command: PLAN_DRAFT.command,
    tier: "affected"
  });
  assert2(ambiguous.kind === "ambiguous" && ambiguous.requirementIds.join(",") === "R-01,R-02", "expected two requirements sharing one command to be an error rather than a guess");
}
function runCertificateSelfTests() {
  const older = { id: "V-01", ...entry({ requirementId: "R-01", completedAt: "2026-08-09T10:00:00.000Z" }) };
  const newer = {
    id: "V-02",
    ...entry({
      requirementId: "R-01",
      command: "bun test ./tests/lifecycle --wide",
      completedAt: "2026-08-09T11:00:00.000Z"
    })
  };
  const unrelated = { id: "V-03", ...entry({}) };
  assert2(certificateFor({ certificates: [older, newer, unrelated], requirementId: "R-01" })?.id === "V-02", "expected the newest completion to stand for the requirement");
  assert2(certificateFor({ certificates: [unrelated], requirementId: "R-01" }) === undefined, "expected a requirement nobody answered to have no certificate");
}
function runContainmentSelfTests() {
  assert2(containsFullGate(FULL_GATE_COMMAND), "expected the gate command to contain itself");
  for (const command of FULL_GATE_CONTAINING_COMMANDS)
    assert2(containsFullGate(command), `expected ${command} to be recognised as containing the gate`);
  assert2(!containsFullGate("bun run quality:consumer"), "expected a command outside the list not to contain the gate");
  assert2(!containsFullGate("bun run quality --watch"), "expected containment to be exact rather than a prefix guess");
}
function runCoverageLintSelfTests() {
  const flagged = (coveredPaths) => directoryScaleCoveredPaths(coveredPaths).join(",");
  assert2(flagged(["issues/.scripts/"]) === "issues/.scripts/", "expected a two-segment directory to be flagged");
  assert2(flagged(["skills/"]) === "skills/", "expected a top-level directory to be flagged");
  assert2(flagged(["herdr"]) === "herdr", "expected a bare root directory to be flagged whether or not it is slashed");
  assert2(flagged(["issues/.scripts/lifecycle/"]) === "", "expected a three-segment directory to be proportional");
  assert2(flagged(["issues/.scripts/verification.ts"]) === "", "expected a named file never to be flagged");
  assert2(flagged(["docs/operations.md"]) === "", "expected a two-segment path naming a file not to be flagged");
  assert2(flagged(["issues/.scripts/lifecycle/", "skills/"]) === "skills/", "expected the lint to report exactly the disproportionate prefixes");
}
function runVerificationRequirementSelfTests() {
  runSetSelfTests();
  runGateScopeSelfTests();
  runRegistrationSelfTests();
  runMatchSelfTests();
  runCertificateSelfTests();
  runContainmentSelfTests();
  runCoverageLintSelfTests();
}
var PLAN_DRAFT;
var init_verification_requirements_self_test = __esm(() => {
  init_verification_requirements();
  init_verification_self_test_fixtures();
  PLAN_DRAFT = {
    command: "bun test ./tests/lifecycle",
    cwd: "issues/.scripts",
    tier: "affected",
    source: "plan",
    coveredPaths: ["issues/.scripts/lifecycle/"]
  };
});

// issues/.scripts/verification/verification-revision-gate-self-test.ts
import * as fs10 from "fs";
import * as path11 from "path";
function fixtureGit(fixtureRoot, args) {
  runExecFileSync("git", ["-C", fixtureRoot, ...args], { encoding: "utf8" });
}
function fixtureRevision(fixtureRoot, planPath) {
  const observedHead = nodeRecoveryEvidenceEffects.headCommit(fixtureRoot);
  const changedFiles = observeBaseChangedFiles({
    controlRoot: fixtureRoot,
    worktreePath: fixtureRoot,
    headCommit: observedHead
  }).digests;
  return {
    observedHead,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(fs10.readFileSync(path11.join(fixtureRoot, planPath))),
    changedFiles,
    planRequirementsChanged: false,
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint()
  };
}
function seedFixtureGate(request) {
  const revision2 = fixtureRevision(request.fixtureRoot, request.planPath);
  const base = verificationLedger({ targetKey: request.targetKey, revision: revision2 });
  const ledger = {
    ...base,
    ...request.payloadHash === undefined ? {} : { payloadHash: request.payloadHash },
    certificates: upsertVerificationEntry({
      ledger: base,
      entry: entry({ ...FULL_GATE_RUN, ...request.entryOverrides })
    }).ledger.certificates
  };
  return writeVerificationLedger({ controlRoot: request.fixtureRoot, ledger });
}
function createRevisionGateFixture(root) {
  const fixtureRoot = path11.join(root, "revision-aware-gate");
  const planPath = "plan.md";
  fs10.mkdirSync(fixtureRoot, { recursive: true });
  fs10.writeFileSync(path11.join(fixtureRoot, planPath), `# plan
`, "utf8");
  fs10.writeFileSync(path11.join(fixtureRoot, "tracked.txt"), `before
`, "utf8");
  fs10.writeFileSync(path11.join(fixtureRoot, ".gitignore"), `issues/run/
`, "utf8");
  fixtureGit(fixtureRoot, ["init", "--quiet"]);
  fixtureGit(fixtureRoot, ["config", "user.email", "verification-self-test@example.com"]);
  fixtureGit(fixtureRoot, ["config", "user.name", "verification-self-test"]);
  fixtureGit(fixtureRoot, ["add", "--", planPath, "tracked.txt", ".gitignore"]);
  fixtureGit(fixtureRoot, ["commit", "--quiet", "-m", "fixture"]);
  return { fixtureRoot, planPath };
}
function runGateEntrySelfTests(fixtureRoot, planPath) {
  const missing = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: "issue:missing",
    worktreePath: fixtureRoot,
    planPath
  });
  assert2(missing.kind === "blocked" && missing.reason === "no-full-entry", "expected a missing ledger to block");
  const environmentFingerprint = nodeVerificationRunnerEffects.environmentFingerprint();
  const satisfiedPath = seedFixtureGate({
    fixtureRoot,
    targetKey: "issue:satisfied",
    planPath,
    entryOverrides: { environmentFingerprint }
  });
  const satisfiedBefore = fs10.readFileSync(satisfiedPath, "utf8");
  const satisfied = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: "issue:satisfied",
    worktreePath: fixtureRoot,
    planPath
  });
  assert2(satisfied.kind === "satisfied", "expected a fresh full entry to satisfy the merge gate");
  assert2(fs10.readFileSync(satisfiedPath, "utf8") === satisfiedBefore, "expected the merge gate read not to write");
  seedFixtureGate({
    fixtureRoot,
    targetKey: "issue:failed",
    planPath,
    entryOverrides: { environmentFingerprint, exitCode: 1 }
  });
  const failed = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: "issue:failed",
    worktreePath: fixtureRoot,
    planPath
  });
  assert2(failed.kind === "blocked" && failed.reason === "failed-full-entry", "expected a failed full entry to block");
}
function runGateStalenessSelfTests(fixtureRoot, planPath) {
  const environmentFingerprint = nodeVerificationRunnerEffects.environmentFingerprint();
  const staleKey = "issue:stale";
  seedFixtureGate({ fixtureRoot, targetKey: staleKey, planPath, entryOverrides: { environmentFingerprint } });
  fs10.writeFileSync(path11.join(fixtureRoot, "tracked.txt"), `after
`, "utf8");
  const stale = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: staleKey,
    worktreePath: fixtureRoot,
    planPath
  });
  assert2(stale.kind === "blocked" && stale.reason === "stale-full-entry", "expected a changed diff to stale the gate");
  const environmentKey = "issue:environment";
  const environmentPath = seedFixtureGate({
    fixtureRoot,
    targetKey: environmentKey,
    planPath,
    entryOverrides: {
      environmentFingerprint: "caller-supplied-old-environment",
      commandDigest: "caller-supplied-command"
    },
    payloadHash: "caller-supplied-payload"
  });
  const environmentBefore = fs10.readFileSync(environmentPath, "utf8");
  const changedEnvironment = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: environmentKey,
    worktreePath: fixtureRoot,
    planPath
  });
  assert2(changedEnvironment.kind === "blocked" && changedEnvironment.reason === "stale-full-entry", "expected the observed environment to stale the gate without caller payload or command inputs");
  assert2(fs10.readFileSync(environmentPath, "utf8") === environmentBefore, "expected observed environment staleness to remain a read-only decision");
}
function runRevisionAwareGateSelfTests(root) {
  const { fixtureRoot, planPath } = createRevisionGateFixture(root);
  runGateEntrySelfTests(fixtureRoot, planPath);
  runGateStalenessSelfTests(fixtureRoot, planPath);
}
var init_verification_revision_gate_self_test = __esm(() => {
  init_child_process();
  init_recovery_fingerprint();
  init_task_recovery();
  init_verification();
  init_verification_model();
  init_verification_self_test_fixtures();
  init_verification_runner();
  init_verification_store();
});

// issues/.scripts/verification/verification-self-test.ts
var exports_verification_self_test = {};
__export(exports_verification_self_test, {
  runVerificationSelfTest: () => runVerificationSelfTest
});
import * as fs11 from "fs";
import * as os2 from "os";
import * as path12 from "path";
function runCodecSelfTests() {
  const ledger = seeded([{ requirementId: PLAN_REQUIREMENT.id }, { ...FULL_GATE_RUN, exitCode: 1 }], [PLAN_REQUIREMENT]);
  const withSelfCheck = {
    ...ledger,
    qualitySelfCheck: {
      standardHash: contentDigest(Buffer.from("standards", "utf8")),
      measuredAt: "2026-08-09T10:05:00.000Z",
      evidencePath: "issues/open/sample/implementation/plan.md",
      findingIds: ["AQ-COMPLEXITY-01"]
    }
  };
  const rendered = renderVerificationLedger(withSelfCheck);
  const parsed = parseVerificationLedger(rendered, "issue%3Asample.json");
  assert2(JSON.stringify(parsed) === JSON.stringify(withSelfCheck), "expected a codec round trip");
  assert2(renderVerificationLedger(parsed) === rendered, "expected a byte-identical re-render");
  assert2(parsed.headCommit === undefined, "expected no head commit while head equals base");
  const json = JSON.parse(rendered);
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, extra: 1 }), "l.json"), "unexpected fields");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, protocol: "verification-ledger/v1" }), "l.json"), `expected one of ${VERIFICATION_LEDGER_PROTOCOLS.join(", ")}`);
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, protocol: "verification-ledger/v1" }), "l.json"), VERIFICATION_RESET_VERB);
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, certificates: [ledger.certificates[0], ledger.certificates[0]] }), "l.json"), "duplicate certificate ids");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, requirements: [{ ...PLAN_REQUIREMENT, source: "full-gate" }] }), "l.json"), "the full-gate requirement is implicit and never stored");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, requirements: [] }), "l.json"), "cites unregistered requirement ids");
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, qualitySelfCheck: { ...withSelfCheck.qualitySelfCheck, findingIds: ["nope-1"] } }), "l.json"), "expected AQ-<DIMENSION>-<NN> ids");
  assertThrows(() => parseVerificationLedger(JSON.stringify({
    ...json,
    certificates: [{ ...ledger.certificates[0], requirementId: FULL_GATE_REQUIREMENT_ID }]
  }), "l.json"), "only full-tier certificates may answer it");
}
function runInvariantSelfTests() {
  const ledger = seeded([{}]);
  const rendered = JSON.parse(renderVerificationLedger(ledger));
  const withEntry = (patch) => JSON.stringify({ ...rendered, certificates: [{ ...rendered.certificates[0], ...patch }] });
  assertThrows(() => parseVerificationLedger(withEntry({ staleReason: "diff-fingerprint-changed" }), "l.json"), "a fresh entry states no stale reason");
  assertThrows(() => parseVerificationLedger(withEntry({ freshness: "stale" }), "l.json"), "states why it went stale");
  assertThrows(() => parseVerificationLedger(withEntry({ tier: "full" }), "l.json"), "full-tier verification entry covers the repository");
  assertThrows(() => parseVerificationLedger(withEntry({ coveredPaths: [] }), "l.json"), "must declare the paths its command exercises");
  assertThrows(() => upsertVerificationEntry({ ledger, entry: entry({ tier: "full", coveredPaths: ["herdr/"] }) }), "covers the repository");
}
function runCoverageSelfTests() {
  assert2(verificationCovers({ tier: "full", coveredPaths: [] }, HERDR_FILE), "expected a full run to cover everything");
  assert2(verificationCovers({ tier: "focused", coveredPaths: ["issues/.scripts/lifecycle/"] }, LIFECYCLE_FILE), "expected a directory prefix to cover a file under it");
  assert2(!verificationCovers({ tier: "focused", coveredPaths: ["issues/.scripts/lifecycle"] }, "issues/.scripts/lifecycle-x.ts"), "expected a prefix to match on the path separator, not on the character");
  assert2(verificationCovers({ tier: "affected", coveredPaths: [HERDR_FILE] }, HERDR_FILE), "expected an exact file to cover itself");
  const edited2 = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from("edited", "utf8")) },
    BASELINE_FILES[1]
  ];
  assert2(changedPathsSince(BASELINE_FILES, edited2).join(",") === LIFECYCLE_FILE, "expected an in-place edit to appear in the delta under the same path");
  assert2(changedPathsSince(BASELINE_FILES, BASELINE_FILES).length === 0, "expected an unchanged revision to have no delta");
  assert2(changedPathsSince(BASELINE_FILES, [BASELINE_FILES[0]]).join(",") === HERDR_FILE, "expected a reverted file to appear in the delta");
}
function staleCases() {
  const edited2 = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from("edited", "utf8")) },
    BASELINE_FILES[1]
  ];
  return [
    { label: "proportional diff", revision: revision({ changedFiles: edited2 }), expected: ["V-01", "V-03"] },
    {
      label: "plan requirements",
      revision: revision({ planRequirementsChanged: true }),
      expected: ["V-01", "V-02", "V-03"]
    },
    { label: "environment", revision: revision({ environmentFingerprint: "env-2" }), expected: ["V-02"] },
    {
      label: "command definition",
      revision: revision({ commandDigests: { "bun run quality": "cmd-2" } }),
      expected: ["V-03"]
    },
    { label: "coverage challenge", revision: revision({ coverageChallengedEntryIds: ["V-02"] }), expected: ["V-02"] }
  ];
}
function runFreshnessSelfTests() {
  for (const testCase of staleCases()) {
    const result = reviseVerificationLedger({ ledger: staleLedger(), revision: testCase.revision });
    const staled = result.staled.map((mark) => mark.entryId).sort();
    assert2(staled.join(",") === [...testCase.expected].sort().join(","), `${testCase.label}: expected ${JSON.stringify(testCase.expected)}, got ${JSON.stringify(staled)}`);
  }
  const withPayload = { ...staleLedger(), payloadHash: "payload-1" };
  assert2(reviseVerificationLedger({ ledger: withPayload, revision: revision({ payloadHash: "payload-1" }) }).staled.length === 0, "expected an unchanged payload hash to invalidate nothing");
  assert2(reviseVerificationLedger({ ledger: withPayload, revision: revision({ payloadHash: "payload-2" }) }).staled.length === 3, "expected a regenerated payload to invalidate the whole ledger");
  const unchanged = reviseVerificationLedger({ ledger: staleLedger(), revision: revision() });
  assert2(unchanged.staled.length === 0, "expected an unchanged revision to invalidate nothing");
  assert2(renderVerificationLedger(unchanged.ledger) === renderVerificationLedger(staleLedger()), "expected a revision that invalidated nothing to produce no diff");
}
function runProportionalSelfTests() {
  const herdrEdit = [BASELINE_FILES[0], { ...BASELINE_FILES[1], contentHash: contentDigest(Buffer.from("x", "utf8")) }];
  const result = reviseVerificationLedger({ ledger: staleLedger(), revision: revision({ changedFiles: herdrEdit }) });
  const survivor = result.ledger.certificates.find((candidate) => candidate.id === "V-01");
  assert2(survivor?.freshness === "fresh", "expected an unrelated file change to leave a focused result fresh");
  assert2(result.ledger.certificates.find((candidate) => candidate.id === "V-02")?.staleReason === "diff-fingerprint-changed", "expected the covering focused result to go stale");
  assert2(result.ledger.certificates.find((candidate) => candidate.id === "V-03")?.freshness === "stale", "expected any change to invalidate the full suite");
  const again = reviseVerificationLedger({
    ledger: result.ledger,
    revision: revision({ planRequirementsChanged: true })
  });
  assert2(again.ledger.certificates.find((candidate) => candidate.id === "V-02")?.staleReason === "diff-fingerprint-changed", "expected an already-stale entry to keep its first reason");
  assert2(again.staled.map((mark) => mark.entryId).join(",") === "V-01", "expected only the still-fresh entry to be marked");
}
function runGuardSelfTests() {
  const passing = seeded([FULL_GATE_RUN]);
  const guard = (ledger, reason) => fullSuiteRepeatGuard({ ledger, tier: "full", ...reason === undefined ? {} : { reason } }).kind;
  assert2(guard(seeded([])) === "first-full-run", "expected an empty ledger to report a first full run");
  assert2(guard(passing) === "unjustified-repeat", "expected a repeat without a reason to be refused");
  assert2(guard(passing, "flake-confirmation") === "repeat-with-reason", "expected a cited repeat to be justified");
  assert2(fullSuiteRepeatGuard({ ledger: passing, tier: "focused" }).kind === "not-full-tier", "expected the guard to stand down below the full tier");
  assert2(guard(seeded([{ ...FULL_GATE_RUN, command: "bun run quality:maintainer" }])) === "unjustified-repeat", "expected a differently spelled full run to count as the same satisfied gate");
  const failed = seeded([{ ...FULL_GATE_RUN, exitCode: 1 }]);
  assert2(guard(failed) === "first-full-run", "expected a failed prior run not to count as a pass to reuse");
  const staled = reviseVerificationLedger({ ledger: passing, revision: revision({ planRequirementsChanged: true }) });
  assert2(guard(staled.ledger) === "first-full-run", "expected a stale prior run not to count as a pass to reuse");
}
function runMergeGateSelfTests() {
  assert2(verificationMergeGate(seeded([])).kind === "blocked", "expected an empty ledger to block the merge gate");
  assert2(verificationMergeGate(seeded([{}])).kind === "blocked", "expected focused evidence alone to block the merge gate");
  const satisfied = verificationMergeGate(seeded([FULL_GATE_RUN]));
  assert2(satisfied.kind === "satisfied" && satisfied.command === "bun run quality", "expected a fresh pass to satisfy");
  const failed = verificationMergeGate(seeded([{ ...FULL_GATE_RUN, exitCode: 1 }]));
  assert2(failed.kind === "blocked" && failed.reason === "failed-full-entry", "expected a failing full run to block");
  const stale = verificationMergeGate(reviseVerificationLedger({ ledger: seeded([FULL_GATE_RUN]), revision: revision({ planRequirementsChanged: true }) }).ledger);
  assert2(stale.kind === "blocked" && stale.reason === "stale-full-entry", "expected a stale full run to block");
}
function runObligationSelfTests() {
  const owed = (overrides, riskyPaths = []) => verificationEvidenceSummary({
    ledger: seeded([{ ...overrides, requirementId: PLAN_REQUIREMENT.id }, FULL_GATE_RUN], [PLAN_REQUIREMENT]),
    riskyPaths
  }).reproduce.find((obligation) => obligation.requirementId === PLAN_REQUIREMENT.id)?.reason;
  assert2(owed({}) === undefined, "expected a fresh passing certificate away from risk to satisfy its requirement");
  assert2(owed({ freshness: "stale", staleReason: "diff-fingerprint-changed" }) === "stale-evidence", "expected an expired certificate to reopen its requirement");
  assert2(owed({ exitCode: 1 }) === "recorded-failure", "expected a recorded failure to be reproduced");
  assert2(owed({ freshness: "stale", staleReason: "coverage-challenged" }) === "coverage-challenged", "expected a challenged certificate to dispute rather than merely reopen");
  assert2(owed({}, [LIFECYCLE_FILE]) === "risk-critical-surface", "expected a requirement covering a risk-critical surface to be reproduced anyway");
  assert2(owed({}, [HERDR_FILE]) === undefined, "expected a risk-critical surface outside the requirement coverage to leave it satisfied");
  const unmatched = verificationEvidenceSummary({ ledger: seeded([{}, FULL_GATE_RUN]), riskyPaths: [] });
  assert2(unmatched.satisfied.join(",") === FULL_GATE_REQUIREMENT_ID && unmatched.reproduce.length === 0, "expected a certificate answering no requirement to create no obligation");
  assert2(verificationEvidenceSummary({ ledger: seeded([]), riskyPaths: [LIFECYCLE_FILE] }).reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`).join(",") === `${FULL_GATE_REQUIREMENT_ID}:no-certificate`, "expected the implicit full gate to be the one obligation of an empty ledger");
  const summary = verificationEvidenceSummary({ ledger: staleLedger(), riskyPaths: [] });
  assert2(summary.mergeGate.kind === "satisfied", "expected the summary to carry the one merge-gate expression");
}
function runObligationBoundSelfTests() {
  const variants = Array.from({ length: 8 }, (_, index) => ({
    command: `bun test ./tests/lifecycle --variant-${index}`,
    freshness: "stale",
    staleReason: "diff-fingerprint-changed",
    requirementId: PLAN_REQUIREMENT.id
  }));
  const second = { ...PLAN_REQUIREMENT, id: "R-02", command: "bun run lint" };
  const ledger = seeded(variants, [PLAN_REQUIREMENT, second]);
  const summary = verificationEvidenceSummary({ ledger, riskyPaths: [] });
  assert2(ledger.certificates.length === variants.length, `expected the fixture to carry ${variants.length} certificates, got ${ledger.certificates.length}`);
  assert2(summary.reproduce.length === 3, `expected obligations to stay at |requirements|, got ${summary.reproduce.length}`);
  assert2(summary.reproduce.every((obligation) => obligation.requirementId.startsWith("R-")), "expected the reproduce list to name requirement ids, never certificate ids");
  const walkthrough = verificationEvidenceSummary({
    ledger: seeded(variants, [PLAN_REQUIREMENT]),
    riskyPaths: []
  });
  assert2(walkthrough.reproduce.length === 2, `expected eight stale certificates and two total requirements to report two obligations, got ${walkthrough.reproduce.length}`);
}
function runCfixSelfTests() {
  const before = seeded([{ requirementId: PLAN_REQUIREMENT.id }, { ...FULL_GATE_RUN, exitCode: 1 }], [PLAN_REQUIREMENT]);
  assert2(verificationEvidenceSummary({ ledger: before, riskyPaths: [] }).reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`).join(",") === `${FULL_GATE_REQUIREMENT_ID}:recorded-failure`, "expected a red gate to be the repair pass's first reproduction obligation");
  const repaired = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from("repaired", "utf8")) },
    BASELINE_FILES[1]
  ];
  const after = reviseVerificationLedger({ ledger: before, revision: revision({ changedFiles: repaired }) });
  assert2(after.staled.map((mark) => mark.entryId).join(",") === "V-01,V-02", "expected the repair to invalidate the covering focused result and the full suite");
  const staleSummary = verificationEvidenceSummary({ ledger: after.ledger, riskyPaths: [] });
  assert2(staleSummary.reproduce.map((obligation) => obligation.reason).join(",") === "stale-evidence,stale-evidence", "expected both invalidated requirements to be reproduced before either is cited");
  const rerun = upsertVerificationEntry({
    ledger: after.ledger,
    entry: entry({ purpose: "C-fix repair recheck", requirementId: PLAN_REQUIREMENT.id })
  });
  assert2(rerun.entry.id === "V-01" && rerun.ledger.certificates.length === 2, "expected the rerun to supersede in place");
  const partial = verificationEvidenceSummary({ ledger: rerun.ledger, riskyPaths: [] });
  assert2(partial.reproduce.map((obligation) => obligation.requirementId).join(",") === FULL_GATE_REQUIREMENT_ID, "expected only the untouched full gate to remain outstanding after the focused rerun");
  assert2(partial.mergeGate.kind === "blocked" && partial.mergeGate.reason === "stale-full-entry", "expected focused repair evidence never to satisfy the merge gate on its own");
  const merged = upsertVerificationEntry({
    ledger: rerun.ledger,
    entry: entry({ ...FULL_GATE_RUN, rerunReason: "diff-changed" })
  });
  assert2(verificationEvidenceSummary({ ledger: merged.ledger, riskyPaths: [] }).mergeGate.kind === "satisfied", "expected a rerun full suite against the repaired revision to restore the merge gate");
}
function runAuditIsolationSelfTests() {
  const decisionModules = ["verification-freshness.ts", "verification-requirements.ts"];
  for (const moduleName of decisionModules) {
    const source = fs11.readFileSync(path12.join(import.meta.dir, moduleName), "utf8");
    assert2(!source.includes("verification-audit"), `expected ${moduleName} to reach no audit reader; obligations are derived from the ledger alone`);
  }
}
function runIdentitySelfTests() {
  assert2(nextVerificationEntryId([]) === "V-01", "expected the first entry id");
  const ledger = seeded([{}, FULL_GATE_RUN]);
  assert2(ledger.certificates.map((candidate) => candidate.id).join(",") === "V-01,V-02", "expected sequential certificate ids");
  const rerun = upsertVerificationEntry({ ledger, entry: entry({ exitCode: 1, purpose: "edit-loop rerun" }) });
  assert2(rerun.entry.id === "V-01", "expected a rerun of one identity to keep its id");
  assert2(rerun.ledger.certificates.length === 2, "expected a rerun to supersede rather than accumulate");
  assert2(rerun.ledger.certificates[0].purpose === "edit-loop rerun", "expected the rerun to replace the superseded result");
}
function runVerificationSelfTest() {
  const root = fs11.mkdtempSync(path12.join(os2.tmpdir(), "verification-"));
  try {
    runCodecSelfTests();
    runInvariantSelfTests();
    runCoverageSelfTests();
    runFreshnessSelfTests();
    runProportionalSelfTests();
    runGuardSelfTests();
    runMergeGateSelfTests();
    runObligationSelfTests();
    runObligationBoundSelfTests();
    runVerificationEconomySelfTests();
    runVerificationRequirementSelfTests();
    runAuditIsolationSelfTests();
    runCfixSelfTests();
    runRevisionAwareGateSelfTests(root);
    runIdentitySelfTests();
    runVerificationStoreSelfTests(root);
    runVerificationLayoutSelfTests(root);
  } finally {
    fs11.rmSync(root, { recursive: true, force: true });
  }
}
var init_verification_self_test = __esm(() => {
  init_recovery_fingerprint();
  init_verification_codec();
  init_verification_freshness();
  init_verification_model();
  init_verification_requirements();
  init_verification_self_test_fixtures();
  init_verification_economy_self_test();
  init_verification_store_self_test();
  init_verification_layout_self_test();
  init_verification_requirements_self_test();
  init_verification_revision_gate_self_test();
});

// issues/.scripts/verification.ts
import * as path13 from "path";
function parseVerificationFlags(args) {
  const values = new Map;
  let index = 0;
  while (index < args.length) {
    const token = args[index];
    const valueless = VALUELESS_FLAGS.includes(token);
    if (!valueless && !FLAGS.includes(token))
      throw new Error(`Unknown flag ${JSON.stringify(token)}
${USAGE}`);
    const value = valueless ? "true" : args[index + 1];
    if (value === undefined)
      throw new Error(`Flag ${token} requires a value`);
    values.set(token, [...values.get(token) ?? [], value]);
    index += valueless ? 1 : 2;
  }
  return values;
}
function many(values, flag) {
  return values.get(flag) ?? [];
}
function once(values, flag) {
  const found = many(values, flag);
  if (found.length > 1)
    throw new Error(`Flag ${flag} may appear at most once`);
  return found[0];
}
function required(values, flag) {
  const value = once(values, flag);
  if (value === undefined)
    throw new Error(`${flag} is required
${USAGE}`);
  return value;
}
function oneOf(value, allowed, flag) {
  const match = allowed.find((option) => option === value);
  if (match === undefined)
    throw new Error(`${flag} must be one of ${allowed.join(", ")}`);
  return match;
}
function parseVerificationTarget(args) {
  const [kind, ...tail] = args;
  if (kind === "issue" && tail.length >= 1)
    return { targetKey: artifactTargetKey({ target: "issue", slug: tail[0] }), rest: tail.slice(1) };
  if (kind === "series" && tail.length >= 2)
    return { targetKey: artifactTargetKey({ target: "series", series: tail[0], leaf: tail[1] }), rest: tail.slice(2) };
  throw new Error(USAGE);
}
function controlRootFromCwd() {
  const execRoot = runExecFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  return resolveControlRoot(execRoot, readConfig(execRoot));
}
function readWorktreeBytes(worktreePath, relativePath) {
  const bytes = nodeRecoveryEvidenceEffects.readFileBytes(path13.join(worktreePath, relativePath));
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
function revisionObservationRequestFromFlags(values, controlRoot, targetKey) {
  const worktreePath = required(values, "--worktree");
  const planPath = required(values, "--plan");
  const command = once(values, "--command");
  const commandDigest = once(values, "--command-digest");
  const payloadHash = once(values, "--payload-hash");
  return {
    controlRoot,
    targetKey,
    worktreePath,
    planPath,
    planRequirementsChanged: once(values, "--plan-requirements-changed") === "true",
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint(),
    ...payloadHash === undefined ? {} : { payloadHash },
    ...command === undefined || commandDigest === undefined ? {} : { commandDigests: { [command]: commandDigest } },
    coverageChallengedEntryIds: many(values, "--challenge")
  };
}
function observeRevisionFromFlags(values, controlRoot, targetKey) {
  return observeRevision(revisionObservationRequestFromFlags(values, controlRoot, targetKey));
}
function readRevisionAwareEvidence(request) {
  const revision2 = observeRevision(request);
  const stored = readVerificationLedger({ controlRoot: request.controlRoot, targetKey: request.targetKey });
  const ledger = stored === undefined ? verificationLedger({ targetKey: request.targetKey, revision: revision2 }) : reviseVerificationLedger({ ledger: stored, revision: revision2 }).ledger;
  return { revision: revision2, ledger, recorded: stored !== undefined };
}
function readRevisionAwareMergeGate(request) {
  return verificationMergeGate(readRevisionAwareEvidence({
    ...request,
    planRequirementsChanged: false,
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint()
  }).ledger);
}
function emit(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}
`);
}
function riskyChangedPaths(controlRoot, revision2) {
  const grounding = readConfig(controlRoot).grounding;
  const declared = new Set(grounding === "none" ? [] : grounding.surfaces ?? []);
  return revision2.changedFiles.map((digest) => digest.path).filter((changedPath) => declared.has(changedPath));
}
function runStatus(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const controlRoot = controlRootFromCwd();
  const evidence = readRevisionAwareEvidence(revisionObservationRequestFromFlags(values, controlRoot, targetKey));
  emit({
    targetKey,
    ledgerPath: normalizeRepoPath(path13.relative(controlRoot, verificationLedgerPath(controlRoot, targetKey))),
    recorded: evidence.recorded,
    observedFingerprint: evidence.revision.diffFingerprint,
    requirements: verificationRequirements(evidence.ledger.requirements, evidence.ledger.changedFiles.map((digest) => digest.path)),
    ...verificationEvidenceSummary({
      ledger: evidence.ledger,
      riskyPaths: riskyChangedPaths(controlRoot, evidence.revision)
    }),
    certificates: evidence.ledger.certificates.map((entry2) => ({
      id: entry2.id,
      ...entry2.requirementId === undefined ? {} : { requirementId: entry2.requirementId },
      command: entry2.command,
      tier: entry2.tier,
      exitCode: entry2.exitCode,
      freshness: entry2.freshness,
      ...entry2.staleReason === undefined ? {} : { staleReason: entry2.staleReason }
    }))
  });
}
function runEntries(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0)
    throw new Error(`entries takes a target only
${USAGE}`);
  const ledger = readVerificationLedger({ controlRoot: controlRootFromCwd(), targetKey });
  emit(ledger === undefined ? { outcome: "absent", targetKey } : { outcome: "present", ledger });
}
function tierFrom(values) {
  return oneOf(required(values, "--tier"), VERIFICATION_TIERS, "--tier");
}
function reasonFrom(values) {
  const reason = once(values, "--reason");
  return reason === undefined ? {} : { rerunReason: oneOf(reason, FULL_SUITE_RERUN_REASONS, "--reason") };
}
function runRequire(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const controlRoot = controlRootFromCwd();
  const revision2 = observeRevisionFromFlags(values, controlRoot, targetKey);
  const retire = once(values, "--retire");
  if (retire !== undefined) {
    const retired = retireStoredVerificationRequirement({ controlRoot, targetKey, revision: revision2, requirementId: retire });
    return emit({ outcome: "retired", targetKey, requirement: retired.requirement });
  }
  const riskCritical = once(values, "--risk-critical") === "true";
  const coveredPaths = many(values, "--covers");
  const registered = registerStoredVerificationRequirement({
    controlRoot,
    targetKey,
    revision: revision2,
    draft: {
      command: required(values, "--command"),
      cwd: required(values, "--worktree"),
      tier: "affected",
      source: riskCritical ? "risk" : "plan",
      coveredPaths,
      ...riskCritical ? { riskCritical } : {}
    }
  });
  const directoryScale = directoryScaleCoveredPaths(coveredPaths);
  emit({
    outcome: "registered",
    targetKey,
    requirement: registered.requirement,
    ...directoryScale.length === 0 ? {} : { directoryScaleCoveredPaths: directoryScale }
  });
}
function receipt(lines) {
  process.stdout.write(`${lines.join(`
`)}
`);
}
function runRecord(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const commandDigest = once(values, "--command-digest");
  const requirementId = once(values, "--requirement");
  const controlRoot = controlRootFromCwd();
  const result = runVerification({
    controlRoot,
    targetKey,
    revision: observeRevisionFromFlags(values, controlRoot, targetKey),
    command: required(values, "--command"),
    cwd: required(values, "--worktree"),
    tier: tierFrom(values),
    purpose: required(values, "--purpose"),
    checklistIds: many(values, "--checklist"),
    coveredPaths: many(values, "--covers"),
    ...commandDigest === undefined ? {} : { commandDigest },
    ...requirementId === undefined ? {} : { requirementId },
    ...reasonFrom(values),
    memoize: once(values, "--fresh") !== "true",
    effects: nodeVerificationRunnerEffects
  });
  receipt(verificationReceiptLines(result));
  if (result.kind === "ran" && result.outcome.exitCode !== 0)
    process.exitCode = 1;
}
function runReset(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0)
    throw new Error(`reset takes a target only
${USAGE}`);
  const controlRoot = controlRootFromCwd();
  const result = resetVerificationLedger({ controlRoot, targetKey });
  emit(result.outcome === "absent" ? result : {
    ...result,
    filePath: normalizeRepoPath(path13.relative(controlRoot, result.filePath)),
    auditPath: normalizeRepoPath(path13.relative(controlRoot, result.auditPath))
  });
}
function runSelfCheck(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const worktreePath = required(values, "--worktree");
  const standardPath = required(values, "--standard");
  const controlRoot = controlRootFromCwd();
  const write = recordVerificationQualitySelfCheck({
    controlRoot,
    targetKey,
    revision: observeRevisionFromFlags(values, controlRoot, targetKey),
    qualitySelfCheck: {
      standardHash: contentDigest(readWorktreeBytes(worktreePath, standardPath)),
      measuredAt: new Date().toISOString(),
      evidencePath: required(values, "--evidence"),
      findingIds: many(values, "--finding")
    }
  });
  emit({ outcome: "recorded", targetKey, staled: write.staled, qualitySelfCheck: write.ledger.qualitySelfCheck });
}
function runClear(args) {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0)
    throw new Error(`clear takes a target only
${USAGE}`);
  emit(clearVerificationLedger({ controlRoot: controlRootFromCwd(), targetKey }));
}
function runVerificationCli(argv) {
  const [verb, ...args] = argv;
  if (verb === "status")
    return runStatus(args);
  if (verb === "entries")
    return runEntries(args);
  if (verb === "require")
    return runRequire(args);
  if (verb === "record")
    return runRecord(args);
  if (verb === "reset")
    return runReset(args);
  if (verb === "self-check")
    return runSelfCheck(args);
  if (verb === "clear")
    return runClear(args);
  throw new Error(USAGE);
}
var USAGE = "Usage: verification.ts <status|entries|require|record|reset|self-check|clear> <issue <slug>|series <series> <leaf>> [flags]", FLAGS, VALUELESS_FLAGS;
var init_verification = __esm(() => {
  init_child_process();
  init_lifecycle();
  init_task_recovery();
  init_verification_freshness();
  init_verification_model();
  init_verification_runner();
  init_verification_store();
  init_verification_requirements();
  init_verification_model();
  init_verification_freshness();
  init_verification_requirements();
  init_verification_audit();
  init_verification_codec();
  init_verification_store();
  init_verification_runner();
  FLAGS = [
    "--worktree",
    "--plan",
    "--command",
    "--tier",
    "--purpose",
    "--covers",
    "--checklist",
    "--reason",
    "--requirement",
    "--retire",
    "--command-digest",
    "--payload-hash",
    "--plan-requirements-changed",
    "--challenge",
    "--standard",
    "--evidence",
    "--finding"
  ];
  VALUELESS_FLAGS = ["--risk-critical", "--fresh"];
  if (import.meta.main) {
    if (process.argv[2] === "--self-test" && process.argv.length === 3) {
      Promise.resolve().then(() => (init_verification_self_test(), exports_verification_self_test)).then(({ runVerificationSelfTest: runVerificationSelfTest2 }) => {
        runVerificationSelfTest2();
        console.log("verification: self-test ok");
      }).catch((error) => {
        process.stderr.write(`${error.message}
`);
        process.exitCode = 1;
      });
    } else
      runVerificationCli(process.argv.slice(2));
  }
});
init_verification();

export {
  writeVerificationLedger,
  verificationTargetSegment,
  verificationTargetDirectory,
  verificationStaleReason,
  verificationRequirements,
  verificationReceiptLines,
  verificationOutputPath,
  verificationOutputFileName,
  verificationMergeGate,
  verificationMemoVerdict,
  verificationLedgerTargets,
  verificationLedgerRepoPath,
  verificationLedgerPath,
  verificationLedgerEntries,
  verificationLedger,
  verificationEvidenceSummary,
  verificationEntryIdentity,
  verificationDirectory,
  verificationCovers,
  verificationCoverageHash,
  upsertVerificationEntry,
  runVerificationCli,
  runVerification,
  reviseVerificationLedger,
  reviseStoredVerificationLedger,
  retireStoredVerificationRequirement,
  resetVerificationLedger,
  renderVerificationLedger,
  registerStoredVerificationRequirement,
  recordVerificationSkip,
  recordVerificationQualitySelfCheck,
  recordVerificationEntry,
  readVerificationLedger,
  readRevisionAwareMergeGate,
  parseVerificationTarget,
  parseVerificationLedger,
  parseVerificationFlags,
  nodeVerificationRunnerEffects,
  nextVerificationEntryId,
  matchVerificationRequirement,
  isVerificationBookkeepingPath,
  gateScopeFor,
  fullSuiteRepeatGuard,
  fullGateRequirementFor,
  directoryScaleCoveredPaths,
  containsFullGate,
  clearVerificationLedger,
  changedPathsSince,
  certificateFor,
  assertVerificationCoverage,
  appendVerificationAudit,
  VERIFICATION_TIERS,
  VERIFICATION_STALE_REASONS,
  VERIFICATION_RESET_VERB,
  VERIFICATION_REQUIREMENT_SOURCES,
  VERIFICATION_REPRODUCTION_REASONS,
  VERIFICATION_OUTPUT_EXTENSION,
  VERIFICATION_MEMO_RUN_REASONS,
  VERIFICATION_LEDGER_PROTOCOL,
  VERIFICATION_LEDGER_FILE_NAME,
  VERIFICATION_LEDGER_EXTENSION,
  VERIFICATION_FRESHNESS_STATES,
  VERIFICATION_DIRECTORY,
  VERIFICATION_BOOKKEEPING_PATHS,
  VERIFICATION_AUDIT_PROTOCOL,
  PROTECTED_GATE_PATHS,
  PROTECTED_GATE_COMMAND,
  ORDINARY_GATE_COMMAND,
  GATE_SCOPES,
  FULL_SUITE_RERUN_REASONS,
  FULL_GATE_REQUIREMENT_ID,
  FULL_GATE_REQUIREMENT,
  FULL_GATE_CONTAINING_COMMANDS,
  FULL_GATE_COMMAND,
  CRITICAL_GATE_PATHS,
  ADVISORY_FINDING_ID_PATTERN
};
