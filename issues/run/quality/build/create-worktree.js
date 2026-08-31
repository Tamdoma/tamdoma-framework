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
function tagPercentEncode(source) {
  return encodeURI(source).replace(/!/g, "%21");
}
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">"))
    return decodeURIComponent(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  const prefix = tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle;
  return decodeURIComponent(prefix) + decodeURIComponent(rawTag.slice(handle.length));
}
function tagNameShort(fullTag) {
  let tag = fullTag;
  if (tag.charCodeAt(0) === 33) {
    tag = tag.slice(1);
    return `!${tagPercentEncode(tag)}`;
  }
  if (tag.slice(0, 18) === "tag:yaml.org,2002:")
    return `!!${tagPercentEncode(tag.slice(18))}`;
  return `!<${tagPercentEncode(tag)}>`;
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
function buildRepresentTypes(schema) {
  const defaultTags = new Set([
    schema.defaultScalarTag,
    schema.defaultSequenceTag,
    schema.defaultMappingTag
  ].filter((t) => t !== undefined));
  const implicitScalars = schema.implicitScalarTags;
  const explicitTags = schema.tags.filter((t) => !(t.nodeKind === "scalar" && t.implicit) && !defaultTags.has(t));
  const defaultTagsLast = schema.tags.filter((t) => defaultTags.has(t));
  return [
    ...implicitScalars.map((tag) => ({
      tag,
      implicitTag: true
    })),
    ...explicitTags.map((tag) => ({
      tag,
      implicitTag: false
    })),
    ...defaultTagsLast.map((tag) => ({
      tag,
      implicitTag: true
    }))
  ];
}
function matchTag(state, object) {
  for (let index = 0, length = state.representTypes.length;index < length; index += 1) {
    const { tag, implicitTag } = state.representTypes[index];
    if (tag.identify && tag.identify(object)) {
      let tagName;
      if (tag.matchByTagPrefix && tag.representTagName)
        tagName = tag.representTagName(object);
      else
        tagName = tag.tagName;
      return {
        tag,
        tagName,
        implicitTag
      };
    }
  }
  return null;
}
function build(state, object) {
  if (!state.noRefs && object !== null && typeof object === "object") {
    const existing = state.refs.get(object);
    if (existing) {
      if (existing.anchor === undefined)
        existing.anchor = `ref_${state.refCounter++}`;
      return {
        kind: "alias",
        tag: "",
        style: new Style,
        anchor: existing.anchor
      };
    }
  }
  const matched = matchTag(state, object);
  if (!matched) {
    if (object === undefined)
      return INVALID;
    if (state.skipInvalid)
      return INVALID;
    throw new YAMLException(`unacceptable kind of an object to dump ${Object.prototype.toString.call(object)}`);
  }
  const { tag, tagName, implicitTag } = matched;
  const nodeTagName = implicitTag ? tagName : tagNameShort(tagName);
  if (tag.nodeKind === "scalar") {
    const style2 = new Style;
    style2.tagged = !implicitTag;
    return {
      kind: "scalar",
      tag: nodeTagName,
      style: style2,
      value: tag.represent(object)
    };
  }
  if (tag.nodeKind === "sequence") {
    const container = tag.represent(object);
    const style2 = new Style;
    style2.tagged = !implicitTag;
    const node2 = {
      kind: "sequence",
      tag: nodeTagName,
      style: style2,
      items: []
    };
    if (!state.noRefs)
      state.refs.set(object, node2);
    for (let index = 0, length = container.length;index < length; index += 1) {
      let item = build(state, container[index]);
      if (item === INVALID && container[index] === undefined)
        item = build(state, null);
      if (item === INVALID)
        continue;
      node2.items.push(item);
    }
    return node2;
  }
  const map = tag.represent(object);
  const style = new Style;
  style.tagged = !implicitTag;
  const node = {
    kind: "mapping",
    tag: nodeTagName,
    style,
    items: []
  };
  if (!state.noRefs)
    state.refs.set(object, node);
  for (const [objectKey, objectValue] of map) {
    const key = build(state, objectKey);
    if (key === INVALID)
      continue;
    const value = build(state, objectValue);
    if (value === INVALID)
      continue;
    node.items.push({
      key,
      value
    });
  }
  return node;
}
function jsToAst(input, schema, options = {}) {
  const root = build({
    representTypes: buildRepresentTypes(schema),
    noRefs: options.noRefs ?? false,
    skipInvalid: options.skipInvalid ?? false,
    refs: /* @__PURE__ */ new Map,
    refCounter: 0
  }, input);
  return [{
    contents: root === INVALID ? null : root,
    directives: []
  }];
}
function visitNode(node, visitor, ctx) {
  const control = visitor(node, ctx);
  if (control === VISIT_BREAK)
    return true;
  if (control === VISIT_SKIP)
    return false;
  const depth = ctx.depth + 1;
  switch (node.kind) {
    case "sequence":
      for (const item of node.items)
        if (visitNode(item, visitor, {
          depth,
          parent: node,
          isKey: false
        }))
          return true;
      break;
    case "mapping":
      for (const { key, value } of node.items) {
        if (visitNode(key, visitor, {
          depth,
          parent: node,
          isKey: true
        }))
          return true;
        if (visitNode(value, visitor, {
          depth,
          parent: node,
          isKey: false
        }))
          return true;
      }
      break;
  }
  return false;
}
function visit(documents, visitor) {
  for (const doc of documents)
    if (doc.contents && visitNode(doc.contents, visitor, {
      depth: 0,
      parent: null,
      isKey: false
    }))
      return;
}
function nodeTagShort(node) {
  return node.style.tagged ? node.tag : tagNameShort(node.tag);
}
function createPresenterState(options) {
  const opts = {
    ...DEFAULT_PRESENTER_OPTIONS,
    ...options
  };
  return {
    ...opts,
    defaultScalarTagName: opts.schema.defaultScalarTag.tagName,
    implicitResolvers: opts.schema.implicitScalarTags
  };
}
function encodeNonPrintable(character) {
  const string = character.toString(16).toUpperCase();
  const handle = character <= 255 ? "x" : "u";
  const length = character <= 255 ? 2 : 4;
  return `\\${handle}${"0".repeat(length - string.length)}${string}`;
}
function indentString(string, spaces) {
  const ind = " ".repeat(spaces);
  let position = 0;
  let result = "";
  const length = string.length;
  while (position < length) {
    let line;
    const next = string.indexOf(`
`, position);
    if (next === -1) {
      line = string.slice(position);
      position = length;
    } else {
      line = string.slice(position, next + 1);
      position = next + 1;
    }
    if (line.length && line !== `
`)
      result += ind;
    result += line;
  }
  return result;
}
function generateNextLine(state, level) {
  return `
${" ".repeat(state.indent * level)}`;
}
function scalarLayout(state, level) {
  const indent = state.indent * Math.max(1, level);
  return {
    indent,
    blockIndent: level === 0 ? state.indent + 1 : state.indent,
    lineWidth: state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent)
  };
}
function resolveImplicitTag(state, str) {
  for (let index = 0, length = state.implicitResolvers.length;index < length; index += 1) {
    const tagDefinition = state.implicitResolvers[index];
    if (tagDefinition.resolve(str, false, tagDefinition.tagName) !== NOT_RESOLVED)
      return tagDefinition.tagName;
  }
  return state.defaultScalarTagName;
}
function isWhitespace(c) {
  return c === CHAR_SPACE || c === CHAR_TAB;
}
function startsWithDocumentSeparator(string) {
  const marker = string.charCodeAt(0);
  if (marker !== CHAR_MINUS && marker !== 46 || string.charCodeAt(1) !== marker || string.charCodeAt(2) !== marker)
    return false;
  if (string.length === 3)
    return true;
  const following = string.charCodeAt(3);
  return isWhitespace(following) || following === CHAR_CARRIAGE_RETURN || following === CHAR_LINE_FEED;
}
function isPrintable(c) {
  return c >= 32 && c <= 126 || c >= 161 && c <= 55295 && c !== 8232 && c !== 8233 || c >= 57344 && c <= 65533 && c !== CHAR_BOM || c >= 65536 && c <= 1114111;
}
function isNsCharOrWhitespace(c) {
  return isPrintable(c) && c !== CHAR_BOM && c !== CHAR_CARRIAGE_RETURN && c !== CHAR_LINE_FEED;
}
function isPlainSafe(c, prev, inblock) {
  const cIsNsCharOrWhitespace = isNsCharOrWhitespace(c);
  const cIsNsChar = cIsNsCharOrWhitespace && !isWhitespace(c);
  return (inblock ? cIsNsCharOrWhitespace : cIsNsCharOrWhitespace && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET) && c !== CHAR_SHARP && !(prev === CHAR_COLON && !cIsNsChar) || isNsCharOrWhitespace(prev) && !isWhitespace(prev) && c === CHAR_SHARP || prev === CHAR_COLON && cIsNsChar && (inblock || c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET);
}
function isPlainSafeFirst(c) {
  return isPrintable(c) && c !== CHAR_BOM && !isWhitespace(c) && c !== CHAR_MINUS && c !== CHAR_QUESTION && c !== CHAR_COLON && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && c !== CHAR_SHARP && c !== CHAR_AMPERSAND && c !== CHAR_ASTERISK && c !== CHAR_EXCLAMATION && c !== CHAR_VERTICAL_LINE && c !== CHAR_EQUALS && c !== CHAR_GREATER_THAN && c !== CHAR_SINGLE_QUOTE && c !== CHAR_DOUBLE_QUOTE && c !== CHAR_PERCENT && c !== CHAR_COMMERCIAL_AT && c !== CHAR_GRAVE_ACCENT;
}
function isPlainSafeAtStart(string, inblock) {
  const first = codePointAt(string, 0);
  if (isPlainSafeFirst(first))
    return true;
  if (string.length > 1 && (first === CHAR_MINUS || first === CHAR_QUESTION || first === CHAR_COLON)) {
    const second = codePointAt(string, 1);
    return !isWhitespace(second) && isPlainSafe(second, first, inblock);
  }
  return false;
}
function isPlainSafeLast(c) {
  return !isWhitespace(c) && c !== CHAR_COLON;
}
function codePointAt(string, pos) {
  const first = string.charCodeAt(pos);
  let second;
  if (first >= 55296 && first <= 56319 && pos + 1 < string.length) {
    second = string.charCodeAt(pos + 1);
    if (second >= 56320 && second <= 57343)
      return (first - 55296) * 1024 + second - 56320 + 65536;
  }
  return first;
}
function needIndentIndicator(string) {
  return /^\n* /.test(string);
}
function chooseScalarStyle(state, string, layout, singleLineOnly, forceQuote, inblock) {
  const { blockIndent, lineWidth } = layout;
  let i;
  let char = 0;
  let prevChar = -1;
  let hasLineBreak = false;
  let hasFoldableLine = false;
  const shouldTrackWidth = lineWidth !== -1;
  let previousLineBreak = -1;
  let plain = !startsWithDocumentSeparator(string) && isPlainSafeAtStart(string, inblock) && isPlainSafeLast(codePointAt(string, string.length - 1));
  if (singleLineOnly || forceQuote)
    for (i = 0;i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      if (!isPrintable(char))
        return STYLE_DOUBLE;
      plain = plain && isPlainSafe(char, prevChar, inblock);
      prevChar = char;
    }
  else {
    for (i = 0;i < string.length; char >= 65536 ? i += 2 : i++) {
      char = codePointAt(string, i);
      if (char === CHAR_LINE_FEED) {
        hasLineBreak = true;
        if (shouldTrackWidth) {
          hasFoldableLine = hasFoldableLine || i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
          previousLineBreak = i;
        }
      } else if (!isPrintable(char))
        return STYLE_DOUBLE;
      plain = plain && isPlainSafe(char, prevChar, inblock);
      prevChar = char;
    }
    hasFoldableLine = hasFoldableLine || shouldTrackWidth && i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
  }
  if (!hasLineBreak && !hasFoldableLine) {
    if (plain && !forceQuote)
      return STYLE_PLAIN;
    return state.quoteStyle === "double" ? STYLE_DOUBLE : STYLE_SINGLE;
  }
  if (blockIndent > 9 && needIndentIndicator(string))
    return STYLE_DOUBLE;
  return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
}
function renderScalarStyle(string, style, layout) {
  const { indent, blockIndent, lineWidth } = layout;
  switch (style) {
    case STYLE_PLAIN:
      return encodeFlowBreaks(string, indent);
    case STYLE_SINGLE:
      return `'${encodeFlowBreaks(string, indent).replace(/'/g, "''")}'`;
    case STYLE_LITERAL:
      return "|" + blockHeader(string, blockIndent) + dropEndingNewline(indentString(string, indent));
    case STYLE_FOLDED:
      return ">" + blockHeader(string, blockIndent) + dropEndingNewline(indentString(foldBlockScalar(string, lineWidth), indent));
    case STYLE_DOUBLE:
      return `"${escapeString(string)}"`;
  }
}
function resolveScalarStyle(state, node, layout, iskey, inblock) {
  const singleLineOnly = iskey || !inblock;
  if (node.style.singleQuoted)
    return STYLE_SINGLE;
  if (node.style.doubleQuoted)
    return STYLE_DOUBLE;
  if (!singleLineOnly) {
    if (node.style.literal)
      return STYLE_LITERAL;
    if (node.style.folded)
      return STYLE_FOLDED;
  }
  const string = node.value;
  if (string.length === 0) {
    if (node.style.tagged || resolveImplicitTag(state, string) === node.tag)
      return STYLE_PLAIN;
    return state.quoteStyle === "double" ? STYLE_DOUBLE : STYLE_SINGLE;
  }
  const style = chooseScalarStyle(state, string, layout, singleLineOnly, state.forceQuotes && !iskey, inblock);
  if (style === STYLE_PLAIN && !node.style.tagged && resolveImplicitTag(state, string) !== node.tag)
    return state.quoteStyle === "double" ? STYLE_DOUBLE : STYLE_SINGLE;
  return style;
}
function blockHeader(string, indentPerLevel) {
  const indentIndicator = needIndentIndicator(string) ? String(indentPerLevel) : "";
  const clip = string[string.length - 1] === `
`;
  return `${indentIndicator}${clip && (string[string.length - 2] === `
` || string === `
`) ? "+" : clip ? "" : "-"}
`;
}
function encodeFlowBreaks(string, indent) {
  let nextLF = string.indexOf(`
`);
  if (nextLF === -1)
    return string;
  const pad = " ".repeat(indent);
  let result = string.slice(0, nextLF);
  const lineRe = /(\n+)([^\n]*)/g;
  lineRe.lastIndex = nextLF;
  let match;
  while (match = lineRe.exec(string)) {
    const breaks = match[1].length;
    const line = match[2];
    result += `
`.repeat(breaks + 1) + pad + line;
  }
  return result;
}
function dropEndingNewline(string) {
  return string[string.length - 1] === `
` ? string.slice(0, -1) : string;
}
function foldBlockScalar(string, width) {
  const lineRe = /(\n+)([^\n]*)/g;
  let nextLF = string.indexOf(`
`);
  if (nextLF === -1)
    nextLF = string.length;
  lineRe.lastIndex = nextLF;
  let result = foldLine(string.slice(0, nextLF), width);
  let prevMoreIndented = string[0] === `
` || string[0] === " ";
  let moreIndented;
  let match;
  while (match = lineRe.exec(string)) {
    const prefix = match[1];
    const line = match[2];
    moreIndented = line[0] === " ";
    result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? `
` : "") + foldLine(line, width);
    prevMoreIndented = moreIndented;
  }
  return result;
}
function foldLine(line, width) {
  if (line === "" || line[0] === " ")
    return line;
  const breakRe = / [^ ]/g;
  let match;
  let start = 0;
  let end;
  let curr = 0;
  let next = 0;
  let result = "";
  while (match = breakRe.exec(line)) {
    next = match.index;
    if (next - start > width) {
      end = curr > start ? curr : next;
      result += `
${line.slice(start, end)}`;
      start = end + 1;
    }
    curr = next;
  }
  result += `
`;
  if (line.length - start > width && curr > start)
    result += `${line.slice(start, curr)}
${line.slice(curr + 1)}`;
  else
    result += line.slice(start);
  return result.slice(1);
}
function escapeString(string) {
  let result = "";
  let char = 0;
  for (let i = 0;i < string.length; char >= 65536 ? i += 2 : i++) {
    char = codePointAt(string, i);
    const escapeSeq = ESCAPE_SEQUENCES[char];
    if (escapeSeq) {
      result += escapeSeq;
      continue;
    }
    if (isPrintable(char)) {
      result += string[i];
      if (char >= 65536)
        result += string[i + 1];
      continue;
    }
    result += encodeNonPrintable(char);
  }
  return result;
}
function writeFlowSequence(state, level, node) {
  let result = "";
  for (let index = 0, length = node.items.length;index < length; index += 1) {
    const item = writeNode(state, level, node.items[index], {});
    if (result !== "")
      result += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    result += item;
  }
  const pad = state.flowBracketPadding && result !== "" ? " " : "";
  return `[${pad}${result}${pad}]`;
}
function writeBlockSequence(state, level, node, compact) {
  let result = "";
  for (let index = 0, length = node.items.length;index < length; index += 1) {
    const item = writeNode(state, level + 1, node.items[index], {
      block: true,
      compact: state.seqInlineFirst,
      isblockseq: true
    });
    if (!compact || result !== "")
      result += generateNextLine(state, level);
    if (item === "" || CHAR_LINE_FEED === item.charCodeAt(0))
      result += "-";
    else
      result += "- ";
    result += item;
  }
  return result;
}
function writeFlowMapping(state, level, node) {
  let result = "";
  const items = sortMappingItems(state, node.items);
  for (const { key, value } of items) {
    let pairBuffer = "";
    if (result !== "")
      pairBuffer += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    const keyText = writeNode(state, level, key, { iskey: true });
    const explicitPair = keyText.length > 1024;
    if (explicitPair)
      pairBuffer += "? ";
    else if (state.quoteFlowKeys)
      pairBuffer += '"';
    const valueText = writeNode(state, level, value, {});
    const sep = state.flowSkipColonSpace || valueText === "" ? "" : " ";
    pairBuffer += `${keyText}${state.quoteFlowKeys && !explicitPair ? '"' : ""}:${sep}${valueText}`;
    result += pairBuffer;
  }
  const pad = state.flowBracketPadding && result !== "" ? " " : "";
  return `{${pad}${result}${pad}}`;
}
function sortKeyValue(key) {
  return key.kind === "scalar" ? key.value : key;
}
function sortMappingItems(state, items) {
  if (!state.sortKeys)
    return items;
  const copy = items.slice();
  if (state.sortKeys === true)
    copy.sort((a, b) => {
      const x = sortKeyValue(a.key);
      const y = sortKeyValue(b.key);
      if (x < y)
        return -1;
      if (x > y)
        return 1;
      return 0;
    });
  else {
    const fn = state.sortKeys;
    copy.sort((a, b) => fn(sortKeyValue(a.key), sortKeyValue(b.key)));
  }
  return copy;
}
function writeBlockMapping(state, level, node, compact) {
  let result = "";
  const items = sortMappingItems(state, node.items);
  for (let index = 0, length = items.length;index < length; index += 1) {
    let pairBuffer = "";
    if (!compact || result !== "")
      pairBuffer += generateNextLine(state, level);
    const { key, value } = items[index];
    const keyIsBlock = (key.kind === "mapping" || key.kind === "sequence") && !key.style.flow && key.items.length !== 0 || key.kind === "scalar" && (key.style.literal || key.style.folded);
    const keyText = keyIsBlock ? writeNode(state, level + 1, key, {
      block: true,
      compact: true,
      isblockseq: !cannotBeCompact(state, key, level + 1)
    }) : writeNode(state, level + 1, key, {
      block: true,
      compact: true,
      iskey: true
    });
    const keyHasLineBreak = key.kind === "scalar" && key.value.indexOf(`
`) !== -1;
    const explicitPair = keyIsBlock || keyHasLineBreak || keyText.length > 1024;
    if (explicitPair)
      if (keyText && CHAR_LINE_FEED === keyText.charCodeAt(0))
        pairBuffer += "?";
      else
        pairBuffer += "? ";
    pairBuffer += keyText;
    if (explicitPair)
      pairBuffer += generateNextLine(state, level);
    const valueText = writeNode(state, level + 1, value, {
      block: true,
      compact: explicitPair,
      isblockseq: explicitPair && !cannotBeCompact(state, value, level + 1)
    });
    const keyIsBareProps = key.kind === "scalar" && key.value === "" && keyText !== "" && keyText.charCodeAt(keyText.length - 1) !== CHAR_SINGLE_QUOTE && keyText.charCodeAt(keyText.length - 1) !== CHAR_DOUBLE_QUOTE;
    const keyColonSep = !explicitPair && (key.kind === "alias" || keyIsBareProps) ? " " : "";
    if (valueText === "" || CHAR_LINE_FEED === valueText.charCodeAt(0))
      pairBuffer += `${keyColonSep}:`;
    else
      pairBuffer += `${keyColonSep}: `;
    pairBuffer += valueText;
    result += pairBuffer;
  }
  return result;
}
function cannotBeCompact(state, node, level) {
  return node.style.tagged || node.anchor !== undefined || state.indent < 2 && level > 0;
}
function writeNode(state, level, node, ctx) {
  if (node.kind === "alias")
    return `*${node.anchor}`;
  const { block = false, iskey = false, isblockseq = false } = ctx;
  let compact = ctx.compact ?? false;
  const hasAnchor = node.anchor !== undefined;
  if (cannotBeCompact(state, node, level))
    compact = false;
  let body;
  let shouldPrintTag = node.style.tagged;
  const useBlockCollection = block && (node.kind === "mapping" || node.kind === "sequence") && !node.style.flow && node.items.length !== 0;
  if (node.kind === "mapping")
    if (useBlockCollection)
      body = writeBlockMapping(state, level, node, compact);
    else
      body = writeFlowMapping(state, level, node);
  else if (node.kind === "sequence")
    if (useBlockCollection)
      if (state.seqNoIndent && !isblockseq && level > 0)
        body = writeBlockSequence(state, level - 1, node, compact);
      else
        body = writeBlockSequence(state, level, node, compact);
    else
      body = writeFlowSequence(state, level, node);
  else {
    const layout = scalarLayout(state, level);
    const style = resolveScalarStyle(state, node, layout, iskey, block);
    body = renderScalarStyle(node.value, style, layout);
    shouldPrintTag = node.style.tagged || style !== STYLE_PLAIN && node.tag !== state.defaultScalarTagName;
  }
  if (useBlockCollection && compact && level > 0 && state.indent > 2)
    body = `${" ".repeat(state.indent - 2)}${body}`;
  if (shouldPrintTag || hasAnchor) {
    const props = [];
    const tag = shouldPrintTag ? nodeTagShort(node) : null;
    const anchor = hasAnchor ? `&${node.anchor}` : null;
    if (state.tagBeforeAnchor) {
      if (tag !== null)
        props.push(tag);
      if (anchor !== null)
        props.push(anchor);
    } else {
      if (anchor !== null)
        props.push(anchor);
      if (tag !== null)
        props.push(tag);
    }
    const sep = body === "" || body.charCodeAt(0) === CHAR_LINE_FEED ? "" : " ";
    body = `${props.join(" ")}${sep}${body}`;
  }
  return body;
}
function rootStartsOwnLine(node) {
  return (node.kind === "sequence" || node.kind === "mapping") && !node.style.flow && node.items.length !== 0 && !node.style.tagged && node.anchor === undefined;
}
function isOpenEnded(node) {
  let leaf = node;
  while ((leaf.kind === "sequence" || leaf.kind === "mapping") && !leaf.style.flow && leaf.items.length !== 0)
    leaf = leaf.kind === "sequence" ? leaf.items[leaf.items.length - 1] : leaf.items[leaf.items.length - 1].value;
  if (leaf.kind !== "scalar" || !(leaf.style.literal || leaf.style.folded))
    return false;
  const { value } = leaf;
  return value.endsWith(`

`) || value === `
`;
}
function writeDocumentDirectives(doc) {
  let result = "";
  for (const directive of doc.directives) {
    if (directive.kind === "yaml") {
      result += `%YAML ${directive.version}
`;
      continue;
    }
    const { handle, prefix } = directive;
    result += `%TAG ${handle} ${prefix}
`;
  }
  return result;
}
function present(documents, options) {
  const state = createPresenterState(options);
  let result = "";
  let previousEnded = false;
  for (let index = 0;index < documents.length; index += 1) {
    const doc = documents[index];
    const directives = writeDocumentDirectives(doc);
    const hasDirectives = directives !== "";
    const marker = doc.explicitStart || hasDirectives || index > 0 && !previousEnded;
    result += directives;
    if (doc.contents === null) {
      if (marker)
        result += `---
`;
    } else if (marker) {
      const body = writeNode(state, 0, doc.contents, {
        block: true,
        compact: true
      });
      const sep = body === "" ? "" : hasDirectives || rootStartsOwnLine(doc.contents) ? `
` : " ";
      result += `---${sep}${body}
`;
    } else
      result += writeNode(state, 0, doc.contents, {
        block: true,
        compact: true
      }) + `
`;
    previousEnded = doc.explicitEnd || doc.contents !== null && isOpenEnded(doc.contents);
    if (previousEnded)
      result += `...
`;
  }
  return result;
}
function dump(input, options = {}) {
  const opts = {
    ...DEFAULT_DUMP_OPTIONS,
    ...options
  };
  const documents = jsToAst(input, opts.schema, {
    noRefs: opts.noRefs,
    skipInvalid: opts.skipInvalid
  });
  if (opts.flowLevel >= 0)
    visit(documents, (node, ctx) => {
      if (ctx.depth < opts.flowLevel)
        return;
      node.style.flow = true;
      return VISIT_SKIP;
    });
  opts.transform(documents);
  return present(documents, {
    ...pick(opts, Object.keys(DEFAULT_PRESENTER_OPTIONS)),
    schema: opts.schema
  });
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
}, FAILSAFE_SCHEMA, JSON_SCHEMA, CORE_SCHEMA, YAML11_SCHEMA, realMapTag, legacyMapTag, DEFAULT_SNIPPET_OPTIONS, YAMLException, NO_RANGE$3 = -1, simpleEscapeCheck, simpleEscapeMap, DEFAULT_TAG_HANDLERS, NO_RANGE$2 = -1, DEFAULT_CONSTRUCTOR_OPTIONS, NO_RANGE$1 = -1, HAS_OWN, CONTEXT_FLOW_IN = 1, CONTEXT_FLOW_OUT = 2, CONTEXT_BLOCK_IN = 3, CONTEXT_BLOCK_OUT = 4, PATTERN_NON_PRINTABLE, PATTERN_FLOW_INDICATORS, PATTERN_TAG_HANDLE, NS_URI_CHAR, NS_TAG_CHAR, PATTERN_TAG_URI, PATTERN_TAG_SUFFIX, PATTERN_TAG_PREFIX, DEFAULT_PARSER_OPTIONS, DEFAULT_LOAD_OPTIONS, Style = class {
  tagged = false;
  flow = false;
  singleQuoted = false;
  doubleQuoted = false;
  literal = false;
  folded = false;
}, INVALID, VISIT_BREAK, VISIT_SKIP, CHAR_BOM = 65279, CHAR_TAB = 9, CHAR_LINE_FEED = 10, CHAR_CARRIAGE_RETURN = 13, CHAR_SPACE = 32, CHAR_EXCLAMATION = 33, CHAR_DOUBLE_QUOTE = 34, CHAR_SHARP = 35, CHAR_PERCENT = 37, CHAR_AMPERSAND = 38, CHAR_SINGLE_QUOTE = 39, CHAR_ASTERISK = 42, CHAR_COMMA = 44, CHAR_MINUS = 45, CHAR_COLON = 58, CHAR_EQUALS = 61, CHAR_GREATER_THAN = 62, CHAR_QUESTION = 63, CHAR_COMMERCIAL_AT = 64, CHAR_LEFT_SQUARE_BRACKET = 91, CHAR_RIGHT_SQUARE_BRACKET = 93, CHAR_GRAVE_ACCENT = 96, CHAR_LEFT_CURLY_BRACKET = 123, CHAR_VERTICAL_LINE = 124, CHAR_RIGHT_CURLY_BRACKET = 125, ESCAPE_SEQUENCES, DEFAULT_PRESENTER_OPTIONS, STYLE_PLAIN = 1, STYLE_SINGLE = 2, STYLE_LITERAL = 3, STYLE_FOLDED = 4, STYLE_DOUBLE = 5, DEFAULT_DUMP_SCHEMA, DEFAULT_DUMP_OPTIONS;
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
var ISSUE_PHASES, ORCHESTRATOR_PHASE_DEPTHS, ISSUE_PHASE_DEPTHS, ISSUE_INSPECTOR_ROLES, ISSUE_MERGE_HOLDS, EXECUTION_PACKET_CONTRACT_GENERATIONS, MODEL_ROLES, MODEL_EFFORTS, MODEL_ROUTING_TIERS, CHILD_MODEL_SEATS, ORCHESTRATOR_CONTEXT_POLICIES, ORCHESTRATOR_HOUSE_RULE_ACTIONS, RUN_STATUS_BLOCK_SOURCE_STEPS, RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_TARGETS, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_RECOVERY_STEPS, RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2000, RUN_STATUS_BLOCK_VOCABULARY_V9, RUN_STATUS_BLOCK_VOCABULARY_V8, RUN_STATUS_BLOCK_VOCABULARY_V7;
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
  ORCHESTRATOR_PHASE_DEPTHS = ["auto", "unified", "split"];
  ISSUE_PHASE_DEPTHS = ["unified", "split"];
  ISSUE_INSPECTOR_ROLES = ["implementer", "judge"];
  ISSUE_MERGE_HOLDS = ["yes", "no"];
  EXECUTION_PACKET_CONTRACT_GENERATIONS = ["execution-packets/v1", "execution-packets/v2"];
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
function isAllowedTransition(from, to) {
  return allowedTransitions[from].includes(to);
}
function parseIssueRootName(name) {
  const trimmed = name.replace(/\.md$/, "");
  for (const prefix of ISSUE_PHASES) {
    if (trimmed.startsWith(`${prefix}-`)) {
      return { state: prefix, slug: trimmed.slice(prefix.length + 1) };
    }
  }
  return null;
}
function branchForSlug(slug, config) {
  return `${config.branch_prefix}${slug}`;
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
var RUN_STATUS_SLOTS, RUN_STATUS_RECORD_KEYS, RUN_STATUS_WORKFLOW_RECORD_KEYS, RUN_STATUS_PRE_V6_RECORD_KEYS, RUN_STATUS_PRE_V5_RECORD_KEYS, RUN_STATUS_PRE_V4_RECORD_KEYS, EXECUTION_RECORD_KEYS, FIDELITY_AND_EXECUTION_RECORD_KEYS, IMPLEMENTATION_RECORD_KEYS, IMPLEMENTATION_AFTER_POSITION_KEYS, IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS, IMPLEMENTATION_AFTER_ROUND_ONE_KEYS, IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS, IMPLEMENTATION_AFTER_ROUND_TWO_KEYS, PLANNING_AFTER_POSITION_KEYS, UNIFIED_RECORD_KEYS, UNIFIED_AFTER_POSITION_KEYS, UNIFIED_AFTER_ALIGNMENT_KEYS, UNIFIED_AFTER_REBUTTAL_KEYS, UNIFIED_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ALIGNMENT_KEYS, PLANNING_AFTER_ROUND_ONE_KEYS, PLANNING_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ROUND_TWO_KEYS, RUN_STATUS_RECORD_INVALIDATION_RULES, YamlContentError, allowedTransitions, YamlSyntaxError;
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
  allowedTransitions = {
    "P-draft": ["P-synth"],
    "P-synth": ["I-draft", "I-synth"],
    "I-draft": ["I-synth"],
    "I-synth": ["I-ready"],
    "I-ready": ["C-ready"],
    "C-ready": ["C-fix", "D-merge"],
    "C-fix": ["C-ready", "D-merge"],
    "D-merge": ["C-fix"]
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
function issuePostureYamlFields(state, drill = state.drill) {
  return {
    ...issuePhasePostureFields(state),
    ...state.merge_hold === undefined ? {} : { merge_hold: state.merge_hold },
    ...drill === undefined ? {} : { drill }
  };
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
import * as path2 from "path";
function parseQuality(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["analyzed_scopes"], field);
  const analyzedScopes = asStringArray(record.analyzed_scopes, `${field}.analyzed_scopes`);
  if (analyzedScopes.length === 0) {
    throw new Error(`Expected ${field}.analyzed_scopes to contain at least one path`);
  }
  for (const scope of analyzedScopes) {
    const normalized = scope.replace(/\\/g, "/");
    if (path2.isAbsolute(scope) || /^[A-Za-z]:\//.test(normalized) || normalized.split("/").includes("..")) {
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
function mergeCandidateToYamlMap(evidence) {
  return evidence.status === "recorded" ? { status: evidence.status, commit: evidence.commit } : { status: evidence.status, reason: evidence.reason };
}
function mergeCandidateYamlField(evidence) {
  return evidence === undefined ? {} : { merge_candidate: mergeCandidateToYamlMap(evidence) };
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
function packetContractYamlField(state) {
  return state.packet_contract === undefined ? {} : { packet_contract: state.packet_contract };
}
function parseReviewRoundsField(record, field) {
  return record.review_rounds === undefined ? {} : { review_rounds: asPositiveInteger(record.review_rounds, `${field}.review_rounds`) };
}
function reviewRoundsYamlField(state) {
  return state.review_rounds === undefined ? {} : { review_rounds: state.review_rounds };
}
var ISSUE_SLUG_PATTERN, SERIES_LEAF_STATE_KEYS, ISSUE_STATE_KEYS;
var init_issue_state_fields_codec = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  ISSUE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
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
import * as fs2 from "fs";
import * as path3 from "path";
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
  const configPath = path3.join(execRoot, "issues", "config.yaml");
  return parseIssuesConfig(fs2.readFileSync(configPath, "utf8"), "issues/config.yaml");
}
function activeIssuesRoot(config) {
  return path3.join(config.issues_root, "open");
}
function seriesDir(config, series) {
  return path3.join(activeIssuesRoot(config), series);
}
function formatYaml(value) {
  return dump(value, { lineWidth: -1, noRefs: true }).replace(/\r\n/g, `
`);
}
function writeYaml(filePath, value) {
  fs2.writeFileSync(filePath, formatYaml(value), "utf8");
}
function seriesStateToYamlMap(seriesState) {
  return {
    series: seriesState.series,
    created: seriesState.created,
    ...seriesState.seed_path === undefined ? {} : { seed_path: seriesState.seed_path },
    leaves: Object.fromEntries(Object.entries(seriesState.leaves).map(([leaf, leafState]) => [
      leaf,
      {
        phase: leafState.phase,
        created: leafState.created,
        ...issuePostureYamlFields(leafState),
        ...leafState.phases === undefined ? {} : { phases: leafState.phases },
        ...mergeCandidateYamlField(leafState.merge_candidate),
        ...packetContractYamlField(leafState),
        ...reviewRoundsYamlField(leafState)
      }
    ]))
  };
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
import * as fs3 from "fs";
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
function readCreatedFor(root, args) {
  return runExecFileSync("git", ["-C", root, ...args], { encoding: "utf8" });
}
function runCheckpointCommand(root, args, env = process.env) {
  runExecFileSync("git", ["-C", root, ...args], { stdio: "ignore", env });
}
var init_run_status_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/first-add-timestamp.ts
import * as fs4 from "fs";
import * as path4 from "path";
function firstAddTimestamp(repoPath, root) {
  const normalizedPath = normalizeRepoPath(repoPath);
  if (!fs4.statSync(path4.join(root, normalizedPath)).isDirectory()) {
    const output2 = readCreatedFor(root, [
      "log",
      "--diff-filter=A",
      "--follow",
      "--format=%aI",
      "--",
      normalizedPath
    ]).trim();
    const entries = output2.split(/\r?\n/).filter((line) => line.length > 0);
    return entries.length === 0 ? undefined : entries[0];
  }
  const output = readCreatedFor(root, [
    "log",
    "--diff-filter=A",
    "--format=%aI",
    "--name-only",
    "--",
    `${normalizedPath}/`
  ]).trim();
  const seen = new Set;
  let commitTimestamp;
  let created;
  for (const line of output.split(/\r?\n/).filter((entry) => entry.length > 0)) {
    if (/^\d{4}-\d{2}-\d{2}T/.test(line)) {
      commitTimestamp = line;
      continue;
    }
    if (commitTimestamp === undefined || seen.has(line))
      continue;
    seen.add(line);
    if (fs4.existsSync(path4.join(root, line)))
      created = commitTimestamp;
  }
  return created;
}
var init_first_add_timestamp = __esm(() => {
  init_run_status_effects();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/series-discovery.ts
import * as fs5 from "fs";
import * as path5 from "path";
function refuseSeriesInconsistency(result) {
  throw new SeriesInconsistencyError(result);
}
function inconsistency(series, seriesRoot, kind, message) {
  return { outcome: "inconsistent", series, seriesRoot, reason: "degraded:series-inconsistent", kind, message };
}
function collectPhysicalArtifactsResult(execRoot, relDir, series, seriesRoot) {
  const absoluteDir = path5.join(execRoot, relDir);
  const artifacts = [];
  for (const entry of fs5.readdirSync(absoluteDir, { withFileTypes: true })) {
    const repoPath = normalizeRepoPath(path5.join(relDir, entry.name));
    if (entry.isDirectory() && parseIssueRootName(entry.name) !== null) {
      return {
        artifacts,
        inconsistency: inconsistency(series, seriesRoot, "stray-prefixed-artifact", `Stray prefixed migration artifact ${repoPath}`)
      };
    }
    const markerSlug = artifactMarkerSlug(entry.name, entry.isDirectory() ? "directory" : "file");
    if (markerSlug !== null) {
      artifacts.push({ leaf: markerSlugToLeaf(markerSlug), repoPath, markerSlug });
    }
    if (entry.isDirectory() && markerSlug === null) {
      const nested = collectPhysicalArtifactsResult(execRoot, repoPath, series, seriesRoot);
      artifacts.push(...nested.artifacts);
      if (nested.inconsistency !== undefined)
        return { artifacts, inconsistency: nested.inconsistency };
    }
  }
  return { artifacts };
}
function resolvePhysicalArtifactResult(artifacts, seriesRoot, leaf) {
  const matchingArtifacts = artifacts.filter((artifact) => artifact.leaf === leaf);
  if (matchingArtifacts.length !== 1) {
    return {
      outcome: "inconsistent",
      kind: "artifact-uniqueness",
      message: `Expected exactly one physical artifact for ${seriesRoot}:${leaf}, got ${matchingArtifacts.length}`
    };
  }
  return matchingArtifacts[0];
}
function readSeriesRowsResult(execRoot, series, seriesRoot) {
  const seriesPath = path5.join(execRoot, seriesRoot, "SERIES.md");
  const filePath = `${seriesRoot}/SERIES.md`;
  if (!fs5.existsSync(seriesPath)) {
    return {
      rows: [],
      inconsistency: inconsistency(series, seriesRoot, "missing-index", `Expected series index ${filePath}`)
    };
  }
  const markdown = fs5.readFileSync(seriesPath, "utf8");
  try {
    return { rows: parseSeriesRows(markdown, filePath) };
  } catch (error) {
    if (!(error instanceof Error))
      throw error;
    return { rows: [], inconsistency: inconsistency(series, seriesRoot, "malformed-index", error.message) };
  }
}
function validateSeriesLeaf(request) {
  const { execRoot, series, seriesRoot, row, leafState, artifacts } = request;
  const artifactResult = resolvePhysicalArtifactResult(artifacts, seriesRoot, row.leaf);
  if ("outcome" in artifactResult)
    return inconsistency(series, seriesRoot, artifactResult.kind, artifactResult.message);
  const expectedRepoPath = normalizeRepoPath(path5.join(seriesRoot, row.artifact));
  if (artifactResult.repoPath !== expectedRepoPath)
    return inconsistency(series, seriesRoot, "missing-declared-artifact", "Expected " + seriesRoot + ":" + row.leaf + " artifact " + expectedRepoPath + ", got " + artifactResult.repoPath);
  if (markerSlugToLeaf(artifactResult.markerSlug) !== row.leaf)
    return inconsistency(series, seriesRoot, "marker-mismatch", "Expected " + row.leaf + " to match " + artifactResult.markerSlug);
  const derivedCreated = firstAddTimestamp(artifactResult.repoPath, execRoot);
  if (derivedCreated === undefined)
    return inconsistency(series, seriesRoot, "created-time-mismatch", "Expected " + series + ":" + row.leaf + " artifact " + artifactResult.repoPath + " to have a committed first-add");
  const comparableCreated = /^\d{4}-\d{2}-\d{2}$/.test(leafState.created) ? derivedCreated.slice(0, 10) : derivedCreated;
  if (Date.parse(leafState.created) > Date.parse(comparableCreated))
    return inconsistency(series, seriesRoot, "created-time-mismatch", "Expected " + series + ":" + row.leaf + " created (" + leafState.created + ") to be at or before first-add (" + derivedCreated + ") of " + artifactResult.repoPath);
  return;
}
function validateSeriesMatchesPhysicalCore(execRoot, config, seriesState) {
  const seriesRoot = normalizeRepoPath(seriesDir(config, seriesState.series));
  const rowsResult = readSeriesRowsResult(execRoot, seriesState.series, seriesRoot);
  if (rowsResult.inconsistency !== undefined)
    return rowsResult.inconsistency;
  const rows = rowsResult.rows;
  const rowsByLeaf = Object.fromEntries(rows.map((row) => [row.leaf, row]));
  const collected = collectPhysicalArtifactsResult(execRoot, seriesRoot, seriesState.series, seriesRoot);
  if (collected.inconsistency !== undefined)
    return collected.inconsistency;
  const artifacts = collected.artifacts;
  const stateKeys = Object.keys(seriesState.leaves).sort((left, right) => left.localeCompare(right));
  const artifactKeys = artifacts.map((artifact) => artifact.leaf).sort((left, right) => left.localeCompare(right));
  if (stateKeys.join(`
`) !== artifactKeys.join(`
`)) {
    const missingDeclaredArtifact = rows.find((row) => seriesState.leaves[row.leaf] !== undefined && !fs5.existsSync(path5.join(execRoot, seriesRoot, row.artifact)));
    return inconsistency(seriesState.series, seriesRoot, missingDeclaredArtifact === undefined ? "key-mismatch" : "missing-declared-artifact", `Series materialized leaves mismatch for ${seriesState.series}`);
  }
  for (const stateKey of stateKeys) {
    const row = rowsByLeaf[stateKey];
    if (row === undefined)
      return inconsistency(seriesState.series, seriesRoot, "key-mismatch", "Expected " + seriesState.series + ":" + stateKey + " to appear in SERIES.md");
    const leafInconsistency = validateSeriesLeaf({
      execRoot,
      series: seriesState.series,
      seriesRoot,
      row,
      leafState: seriesState.leaves[row.leaf],
      artifacts
    });
    if (leafInconsistency !== undefined)
      return leafInconsistency;
  }
  return { outcome: "consistent", seriesRoot, seriesState, artifacts };
}
function validateSeriesMatchesPhysical(execRoot, config, seriesState) {
  return validateSeriesMatchesPhysicalCore(execRoot, config, seriesState);
}
function discoverSeriesStates(execRoot, config) {
  const issuesRoot = path5.join(execRoot, activeIssuesRoot(config));
  if (!fs5.existsSync(issuesRoot))
    return [];
  return fs5.readdirSync(issuesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path5.join(issuesRoot, entry.name, "state.yaml")).filter((statePath) => fs5.existsSync(statePath)).filter((statePath) => typeof loadYamlMap(fs5.readFileSync(statePath, "utf8"), normalizeRepoPath(path5.relative(execRoot, statePath))).series === "string").map((statePath) => parseSeriesState(fs5.readFileSync(statePath, "utf8"), normalizeRepoPath(path5.relative(execRoot, statePath))));
}
var SeriesInconsistencyError;
var init_series_discovery = __esm(() => {
  init_first_add_timestamp();
  init_run_status_protocol();
  init_config_state_codec();
  SeriesInconsistencyError = class SeriesInconsistencyError extends Error {
    inconsistency;
    constructor(inconsistencyResult) {
      super(`${inconsistencyResult.reason} ${inconsistencyResult.seriesRoot}: ${inconsistencyResult.message}`);
      this.name = "SeriesInconsistencyError";
      this.inconsistency = inconsistencyResult;
    }
  };
});

// issues/.scripts/lifecycle/repository-discovery.ts
import * as path6 from "path";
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
  const candidates = parseWorktreePorcelain(execRoot).filter((entry) => !comparableAbsolutePath(path6.resolve(entry.path)).startsWith(`${comparableAbsolutePath(managedRoot)}/`));
  if (candidates.length !== 1) {
    throw new Error(`Expected exactly one lifecycle control root ${JSON.stringify({ worktree_root: config.worktree_root, candidates })}`);
  }
  return path6.resolve(candidates[0].path);
}
function resolveManagedRoot(execRoot, config) {
  const execPath = normalizeAbsolutePath(path6.resolve(execRoot));
  const worktreeRoot = normalizeRepoPath(config.worktree_root);
  const worktreeMarker = `/${worktreeRoot}/`;
  const markerIndex = `${execPath}/`.lastIndexOf(worktreeMarker);
  if (markerIndex === -1)
    return normalizeAbsolutePath(path6.resolve(execRoot, config.worktree_root));
  return execPath.slice(0, markerIndex + worktreeMarker.length - 1);
}
function assert(condition, message) {
  if (!condition)
    throw new Error(message);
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
import * as fs6 from "fs";
function writeFileAtomic(filePath, contents) {
  const temporaryPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs6.writeFileSync(temporaryPath, contents, "utf8");
  renameAtomicSync(temporaryPath, filePath);
}
function sleepMs(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}
function withFileLock(request, callback) {
  const lockPath = `${request.filePath}.lock`;
  const startedAt = Date.now();
  while (true) {
    try {
      fs6.mkdirSync(lockPath);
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
    fs6.rmdirSync(lockPath);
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

// issues/.scripts/check-overlap/check-overlap.ts
var init_check_overlap = () => {};

// issues/.scripts/lifecycle/check-overlap-gate.ts
var init_check_overlap_gate = __esm(() => {
  init_check_overlap();
});

// issues/.scripts/lifecycle/run-status-blocks/run-status-block-contract.ts
function execGit(root, args, env = process.env) {
  runCheckpointCommand(root, args, env);
}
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
import * as path7 from "path";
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
        operation: path7.join(scriptsDir, "node_modules", ".bin", "prettier"),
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
import * as fs7 from "fs";
import * as path8 from "path";
function isJsonYamlMap(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function jsonArraysEqual(left, right) {
  return left.length === right.length && left.every((item, index) => jsonValuesEqual(item, right[index]));
}
function jsonMapsEqual(left, right) {
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => (key in right) && jsonValuesEqual(left[key], right[key]));
}
function jsonValuesEqual(left, right) {
  if (Array.isArray(left) || Array.isArray(right))
    return Array.isArray(left) && Array.isArray(right) && jsonArraysEqual(left, right);
  if (isJsonYamlMap(left) || isJsonYamlMap(right))
    return isJsonYamlMap(left) && isJsonYamlMap(right) && jsonMapsEqual(left, right);
  return left === right;
}
function issueMasterSettingsPath(repoRoot) {
  return path8.join(repoRoot, ".claude", "settings.json");
}
function assertIssueMasterEntryMatches(check) {
  if (jsonValuesEqual(check.expected, check.actual))
    return;
  throw new IssueMasterSettingsError(`Refusing to overwrite a divergent issue-master settings entry ${JSON.stringify({
    file: normalizeAbsolutePath(check.settingsPath),
    entry: check.entryKey,
    expected: check.expected,
    actual: check.actual
  })}`);
}
function parseIssueMasterSettings(raw, settingsPath) {
  const parsed = (() => {
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new IssueMasterSettingsError(`Unable to parse ${normalizeAbsolutePath(settingsPath)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  })();
  if (!isJsonYamlMap(parsed))
    throw new IssueMasterSettingsError(`Expected a JSON object in ${normalizeAbsolutePath(settingsPath)}`);
  return parsed;
}
function readIssueMasterSettings(settingsPath) {
  if (!fs7.existsSync(settingsPath))
    return null;
  return parseIssueMasterSettings(fs7.readFileSync(settingsPath, "utf8"), settingsPath);
}
var ISSUE_MASTER_SCRIPTS_DIR = "${CLAUDE_PROJECT_DIR}/issues/.scripts", ISSUE_MASTER_HOOK_TIMEOUT_SECONDS = 120, ISSUE_MASTER_HOOK_EVENTS, ISSUE_MASTER_SETTINGS_ENTRIES, IssueMasterSettingsError;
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
  ISSUE_MASTER_HOOK_EVENTS = ["SessionStart", "Stop"];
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
  IssueMasterSettingsError = class IssueMasterSettingsError extends Error {
  };
});

// issues/.scripts/lifecycle/repository-audit.ts
function auditLiveSeries(execRoot) {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const liveConfig = readConfig(controlRoot);
  for (const liveState of discoverSeriesStates(controlRoot, liveConfig)) {
    const result = validateSeriesMatchesPhysical(controlRoot, liveConfig, liveState);
    if (result.outcome === "inconsistent")
      refuseSeriesInconsistency(result);
  }
}
var init_repository_audit = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/issue-master-settings.ts
import * as fs9 from "fs";
import * as path10 from "path";
function writeIssueMasterSettings(settingsPath, settings) {
  fs9.mkdirSync(path10.dirname(settingsPath), { recursive: true });
  const temporaryPath = `${settingsPath}.tmp-${process.pid}-${Date.now()}`;
  fs9.writeFileSync(temporaryPath, `${JSON.stringify(settings, null, 2)}
`, "utf8");
  renameAtomicSync(temporaryPath, settingsPath);
}
function planIssueMasterStatusLine(settings, settingsPath) {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES.statusLine;
  const actual = settings.statusLine;
  if (actual === undefined)
    return { settings: { ...settings, statusLine: expected }, added: ["statusLine"] };
  assertIssueMasterEntryMatches({ settingsPath, entryKey: "statusLine", expected, actual });
  return { settings, added: [] };
}
function issueMasterHookContainer(settings, settingsPath) {
  const hooks = settings.hooks;
  if (hooks === undefined)
    return {};
  if (isJsonYamlMap(hooks))
    return hooks;
  throw new IssueMasterSettingsError(`Expected an object at hooks in ${normalizeAbsolutePath(settingsPath)}`);
}
function issueMasterEventHooks(hooks, settingsPath, event) {
  const entries = hooks[event];
  if (entries === undefined)
    return [];
  if (Array.isArray(entries))
    return entries;
  throw new IssueMasterSettingsError(`Expected an array at hooks.${event} in ${normalizeAbsolutePath(settingsPath)}`);
}
function planIssueMasterHookEntry(settings, settingsPath, event) {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES[event];
  const entryKey = `hooks.${event}[matcher=${JSON.stringify(expected.matcher)}]`;
  const hooks = issueMasterHookContainer(settings, settingsPath);
  const eventHooks = issueMasterEventHooks(hooks, settingsPath, event);
  const matching = eventHooks.filter((element) => isJsonYamlMap(element) && element.matcher === expected.matcher);
  if (event !== "SessionStart") {
    const actual = matching[0];
    if (actual === undefined)
      return { settings: { ...settings, hooks: { ...hooks, [event]: [...eventHooks, expected] } }, added: [entryKey] };
    assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
    return { settings, added: [] };
  }
  for (const actual of matching)
    assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
  const legacy = eventHooks.filter((element) => {
    if (!isJsonYamlMap(element) || element.matcher !== "clear")
      return false;
    const migrated = { ...element, matcher: expected.matcher };
    if (jsonValuesEqual(expected, migrated))
      return true;
    const hooksValue = element.hooks;
    const managedLookalike = Array.isArray(hooksValue) && hooksValue.some((hook) => isJsonYamlMap(hook) && Array.isArray(hook.args) && hook.args.some((argument) => typeof argument === "string" && argument.includes("issue-master-session-start.ts")));
    if (managedLookalike)
      assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual: migrated });
    return false;
  });
  if (matching.length === 1 && legacy.length === 0)
    return { settings, added: [] };
  const managed = matching.length > 0 ? matching[0] : expected;
  const retained = eventHooks.filter((element) => !matching.includes(element) && !legacy.some((legacyEntry) => legacyEntry === element));
  const next = [...retained, managed];
  return { settings: { ...settings, hooks: { ...hooks, [event]: next } }, added: [entryKey] };
}
function stampIssueMasterSettings(repoRoot) {
  const settingsPath = issueMasterSettingsPath(repoRoot);
  const existing = readIssueMasterSettings(settingsPath);
  const plan = ISSUE_MASTER_HOOK_EVENTS.reduce((current, event) => {
    const next = planIssueMasterHookEntry(current.settings, settingsPath, event);
    return { settings: next.settings, added: [...current.added, ...next.added] };
  }, planIssueMasterStatusLine(existing ?? {}, settingsPath));
  if (plan.added.length === 0)
    return { status: "unchanged", added: [] };
  writeIssueMasterSettings(settingsPath, plan.settings);
  return { status: existing === null ? "created" : "updated", added: plan.added };
}
var init_issue_master_settings = __esm(() => {
  init_atomic_rename();
  init_config_state_codec();
  init_lifecycle_repository();
});

// issues/.scripts/lifecycle/self-tests/fixture-repository.ts
import * as fs10 from "fs";
import * as os from "os";
import * as path11 from "path";
function execGitText(root, args, env = process.env) {
  return runExecFileSync("git", ["-C", root, ...args], { encoding: "utf8", env }).trim();
}
function writeFixtureFile(root, repoPath, content) {
  const absolutePath = path11.join(root, repoPath);
  fs10.mkdirSync(path11.dirname(absolutePath), { recursive: true });
  fs10.writeFileSync(absolutePath, content, "utf8");
}
function addUntrackedSeriesSibling(root, created) {
  const approvalStatePath = path11.join(root, "issues", "open", "series", "state.yaml");
  const approvalState = parseSeriesState(fs10.readFileSync(approvalStatePath, "utf8"), "issues/open/series/state.yaml");
  writeYaml(approvalStatePath, seriesStateToYamlMap({
    series: approvalState.series,
    created: approvalState.created,
    leaves: {
      ...approvalState.leaves,
      untracked: { phase: "P-draft", created }
    }
  }));
  fs10.appendFileSync(path11.join(root, "issues", "open", "series", "SERIES.md"), "| 03    | s    | untracked | `03-untracked/03s-untracked.md` |\n", "utf8");
  writeFixtureFile(root, "issues/open/series/03-untracked/03s-untracked.md", `# Untracked
`);
}
function createFixtureRepo() {
  const root = fs10.mkdtempSync(path11.join(os.tmpdir(), "issues-lifecycle-"));
  const created = "2026-05-31T08:17:17+02:00";
  const config = parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml");
  writeFixtureFile(root, "issues/config.yaml", fixtureConfigYaml);
  writeFixtureFile(root, "issues/open/sample/state.yaml", `slug: sample
phase: I-ready
created: '${created}'
`);
  writeFixtureFile(root, "issues/open/series/state.yaml", `series: series
created: '${created}'
leaves:
  sample: { phase: I-ready, created: '${created}' }
  folder: { phase: P-draft, created: '${created}' }
  marker: { phase: P-draft, created: '${created}' }
`);
  writeFixtureFile(root, "issues/open/series/SERIES.md", [
    "# series - Series Index",
    "",
    "| Order | Mode | Leaf   | File                         |",
    "|-------|------|--------|------------------------------|",
    "| 01    | s    | sample | `01-sample/01s-sample.md` |",
    "| 02    | p    | folder | `02-folder/02p-folder/` |",
    "| 03    | p    | marker | `03-marker/03p-marker.md` |",
    ""
  ].join(`
`));
  writeFixtureFile(root, "issues/open/series/01-sample/01s-sample.md", `# Sample
`);
  writeFixtureFile(root, "issues/open/series/02-folder/02p-folder/planning/plan.md", `# Folder
`);
  writeFixtureFile(root, "issues/open/series/03-marker/03p-marker.md", `# Marker
`);
  writeFixtureFile(root, "issues/open/series/03-marker/pair.yaml", `malformed: pair record is lifecycle-opaque
`);
  runExecFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  fs10.appendFileSync(path11.join(root, ".git", "config"), `[user]
	name = Fixture
	email = fixture@example.com
`, "utf8");
  execGit(root, ["add", "."]);
  execGit(root, ["commit", "-m", "fixture"], {
    ...process.env,
    GIT_AUTHOR_NAME: "Fixture",
    GIT_AUTHOR_EMAIL: "fixture@example.com",
    GIT_COMMITTER_NAME: "Fixture",
    GIT_COMMITTER_EMAIL: "fixture@example.com",
    GIT_AUTHOR_DATE: created,
    GIT_COMMITTER_DATE: created
  });
  return { root, config, created };
}
function createFixtureRepoFactory() {
  const template = createFixtureRepo();
  return () => {
    const root = fs10.mkdtempSync(path11.join(os.tmpdir(), "issues-lifecycle-"));
    fs10.cpSync(template.root, root, { recursive: true });
    return { root, config: template.config, created: template.created };
  };
}
function clonedFixtureRepo() {
  sharedFixtureFactory ??= createFixtureRepoFactory();
  return sharedFixtureFactory();
}
function assertThrows(callback, expectedMessage) {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}
function assertThrowsContaining(callback, expectedMessages) {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error, "Expected an Error");
    for (const expectedMessage of expectedMessages) {
      assert(error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    }
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessages.join(", ")}`);
}
function assertRunStatusRecordSuccessorError(callback, expected) {
  const prefix = "Illegal run-status record successor ";
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.startsWith(prefix), `Expected throw starting with ${prefix}`);
    const actual = JSON.parse(error.message.slice(prefix.length));
    assert(actual.target === expected.target, `Expected successor error target ${expected.target}`);
    assert(actual.phase === expected.phase, `Expected successor error phase ${expected.phase}`);
    assert(actual.current_token === expected.current_token, `Expected successor error current token ${expected.current_token}`);
    assert(actual.record_key === expected.record_key, `Expected successor error record key ${expected.record_key}`);
    assert(actual.record_value === expected.record_value, `Expected successor error record value ${expected.record_value}`);
    assert(actual.requested_next_step === expected.requested_next_step, `Expected successor error requested next step ${expected.requested_next_step}`);
    assert(actual.slot === expected.slot, `Expected successor error slot ${expected.slot ?? "undefined"}`);
    assert(JSON.stringify(actual.allowed_next_steps) === JSON.stringify(expected.allowed_next_steps), `Expected successor error allowed next steps ${JSON.stringify(expected.allowed_next_steps)}`);
    assert(actual.canonical_next_step === expected.canonical_next_step, `Expected successor error canonical next step ${expected.canonical_next_step ?? "undefined"}`);
    return;
  }
  throw new Error(`Expected throw starting with ${prefix}`);
}
function runIssueParsingCoreSelfTests() {
  const parsed = parseIssueRootName("D-merge-01p-foo");
  assert(parsed !== null && parsed.state === "D-merge" && parsed.slug === "01p-foo", "expected D-merge prefix stripped to marker slug");
  assert(parseIssueRootName("pr-blueprint-phasing") === null, "expected non-prefixed name to parse to null");
  const parsedMarkdown = parseIssueRootName("P-draft-02s-read-cutover.md");
  assert(parsedMarkdown !== null && parsedMarkdown.slug === "02s-read-cutover", "expected .md suffix stripped before parsing");
  assert(isAllowedTransition("P-draft", "P-synth"), "expected P-draft to advance to P-synth");
  assert(isAllowedTransition("C-ready", "C-fix"), "expected C-ready repair transition to C-fix");
  assert(isAllowedTransition("C-fix", "C-ready"), "expected C-fix to return to C-ready");
  assert(isAllowedTransition("C-fix", "D-merge"), "expected C-fix to advance to D-merge on approval");
  assert(isAllowedTransition("C-ready", "D-merge"), "expected C-ready to stay mergeable");
  assert(!isAllowedTransition("P-draft", "I-ready"), "expected P-draft to reject skipped transition");
  assert(!isAllowedTransition("I-ready", "D-merge"), "expected I-ready to reject skipped merge");
  assert(isAllowedTransition("D-merge", "C-fix"), "expected a merge-blocked target to route back to C-fix");
  assert(!isAllowedTransition("D-merge", "C-ready"), "expected D-merge to reject any route-back except C-fix");
  const config = parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml");
  assert(branchForSlug("state-foundation", config) === "worktree-state-foundation", "expected branch derivation from slug");
}
var fixtureConfigYaml, sharedFixtureFactory;
var init_fixture_repository = __esm(() => {
  init_child_process();
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_blocks();
  fixtureConfigYaml = [
    "issues_root: issues",
    "scripts_dir: issues/.scripts",
    "worktree_root: issues/worktrees",
    "branch_prefix: worktree-",
    "broadcast:",
    "  discord:",
    "    webhook_env:",
    "      - DISCORD_WEBHOOK_URL",
    "grounding:",
    "  index: .claude/docs/reference-index.md",
    "  docs:",
    "    - .claude/docs/llm-context.md",
    "    - .claude/docs/project-overview.md",
    "  surfaces:",
    "    - issues/.scripts/lifecycle.ts",
    "    - issues/config.yaml",
    "orchestrator:",
    "  enabled: true",
    "  drill:",
    "    enabled: false",
    "    window: 20",
    "    floor: 0.8",
    "  house_rules:",
    "    pre-existing-quality-failure: record-debt-and-proceed",
    "  rebuttal_rounds: auto",
    "  gates:",
    "    park_after_scaffold: operator",
    "    planning_synth: auto",
    "    implementation_synth: auto",
    "    merge: operator-release",
    "  prompts:",
    '    seed_import: "{skill} {target_path} slot {slot}"',
    '    planning_position: "{skill} {phase_folder}"',
    "  grammar:",
    "    claude:",
    '      invocation: "/{skill}"',
    '      clear_command: "/clear"',
    '      model_command: "/model {model}"',
    '      effort_command: "/effort {effort}"',
    '      model_flag: "--model"',
    '      effort_flag: "--effort"',
    "    pi:",
    '      invocation: "skill:{skill}"',
    '      clear_command: "/clear"',
    '      model_command: "/model {model}"',
    '      effort_command: "/effort {effort}"',
    '      model_flag: "--model"',
    '      effort_flag: "--thinking"',
    "  slots:",
    "    a:",
    "      runtime: claude",
    "    b:",
    "      runtime: pi",
    "  model_roles:",
    "    claude:",
    "      judge:",
    '        model: "claude-opus-5[1m]"',
    "      consultant:",
    '        model: "claude-opus-5[1m]"',
    "        effort: medium",
    "      implementer:",
    '        model: "claude-opus-5[1m]"',
    "    pi:",
    "      judge:",
    "        model: openai-codex/gpt-5.6-sol",
    "        effort: high",
    "      consultant:",
    "        model: openai-codex/gpt-5.6-sol",
    "        effort: medium",
    "      implementer:",
    "        model: openai-codex/gpt-5.6-luna",
    "        effort: max",
    "  issue_master_context_threshold: 150000",
    "  checkpoint_context_threshold:",
    "    claude: 120000",
    "  context_ceiling:",
    "    claude: 150000",
    "    pi: 150000",
    "  context_policy: per-phase",
    "  c_fix_loop_cap: 3",
    "  board_push:",
    "    threshold: 6",
    "    age_floor_minutes: 45",
    "    phase_weight: 3",
    "    next_step_weight: 2",
    "    slot_weight: 1",
    "    queue_weight: 1",
    ""
  ].join(`
`);
});

// issues/.scripts/lifecycle/self-tests/config-checkpoint-self-test.ts
function runCheckpointThresholdConfigSelfTests() {
  runCheckpointThresholdShapeSelfTests();
  runCheckpointThresholdRangeSelfTests();
  runCheckpointThresholdScalarSelfTests();
}
function runCheckpointThresholdShapeSelfTests() {
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  gates:
    merge: immediate
  checkpoint_context_threshold:
    claude: 120000
`, "bad-gate-enum-checkpoint-config.yaml"), "bad-gate-enum-checkpoint-config.yaml.orchestrator.gates.merge");
}
function runCheckpointThresholdRangeSelfTests() {
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  rebuttal_rounds: 3
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "bad-rebuttal-enum-checkpoint-config.yaml"), "bad-rebuttal-enum-checkpoint-config.yaml.orchestrator.rebuttal_rounds");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  issue_master_context_threshold: 150000
`, "missing-checkpoint-threshold-config.yaml"), "missing-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold: {}
`, "empty-threshold-config.yaml"), "empty-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    pi: 0.15
`, "missing-claude-threshold-config.yaml"), "missing-claude-threshold-config.yaml.orchestrator.checkpoint_context_threshold.pi");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    pi: 0.15
`, "bad-threshold-runtime-config.yaml"), "bad-threshold-runtime-config.yaml.orchestrator.checkpoint_context_threshold.pi");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
    pi: 0.15
`, "extra-threshold-runtime-config.yaml"), "extra-threshold-runtime-config.yaml.orchestrator.checkpoint_context_threshold.pi");
}
function runCheckpointThresholdScalarSelfTests() {
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: -0.1
`, "negative-checkpoint-threshold-config.yaml"), "negative-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 0
`, "zero-checkpoint-threshold-config.yaml"), "zero-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 0.15
`, "fraction-checkpoint-threshold-config.yaml"), "fraction-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: .nan
`, "nan-checkpoint-threshold-config.yaml"), "nan-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: .inf
`, "infinite-checkpoint-threshold-config.yaml"), "infinite-checkpoint-threshold-config.yaml.orchestrator.checkpoint_context_threshold.claude");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold: 0.15
`, "scalar-threshold-config.yaml"), "scalar-threshold-config.yaml.orchestrator.checkpoint_context_threshold");
  assert(parseWorktreePorcelain(process.cwd()).length >= 1, "expected porcelain parser to return at least one worktree for current checkout");
}
var init_config_checkpoint_self_test = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
  init_fixture_repository();
});

// issues/.scripts/lifecycle/self-tests/config-gate-self-test.ts
function runPlanningSynthGateConfigSelfTests() {
  for (const value of ["operator", "auto"]) {
    const parsed = parseIssuesConfig(`${PLANNING_SYNTH_CONFIG_HEAD}${value}${GATE_CONFIG_TAIL}`, "planning-synth-config.yaml");
    assert(parsed.orchestrator?.gates?.planning_synth === value, `expected orchestrator.gates.planning_synth to round-trip ${value}`);
  }
  assertThrowsContaining(() => parseIssuesConfig(`${PLANNING_SYNTH_CONFIG_HEAD}sometimes${GATE_CONFIG_TAIL}`, "bad-planning-synth.yaml"), ["orchestrator.gates.planning_synth to be one of operator, auto"]);
}
function runImplementationRebuttalGateConfigSelfTests() {
  for (const value of ["always", "auto"]) {
    const parsed = parseIssuesConfig(`${REBUTTAL_GATE_CONFIG_HEAD}${value}
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "rebuttal-gate-config.yaml");
    assert(parsed.orchestrator?.gates?.implementation_rebuttal === value, `expected orchestrator.gates.implementation_rebuttal to round-trip ${value}`);
  }
  assert(parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
`, "no-orchestrator-config.yaml").orchestrator?.gates?.implementation_rebuttal === undefined, "expected an absent gate to stay absent rather than defaulting inside the parser");
  assertThrowsContaining(() => parseIssuesConfig(`${REBUTTAL_GATE_CONFIG_HEAD}sometimes
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "bad-gate-config.yaml"), ["orchestrator.gates.implementation_rebuttal to be one of always, auto"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  gates:
    merge: operator-release
    implementation_rebuttal: always
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "missing-seed-import-config.yaml"), ["missing-seed-import-config.yaml.orchestrator.prompts.seed_import"]);
}
var GATE_CONFIG_TAIL = `
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, PLANNING_SYNTH_CONFIG_HEAD = `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  gates:
    planning_synth: `, REBUTTAL_GATE_CONFIG_HEAD = `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  gates:
    implementation_rebuttal: `;
var init_config_gate_self_test = __esm(() => {
  init_config_state_codec();
  init_fixture_repository();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/self-tests/config-self-test.ts
function requiredOrchestrator(config) {
  if (config.orchestrator === undefined)
    throw new Error("Expected orchestrator fixture config");
  return config.orchestrator;
}
function runConfigRoundTripSelfTests() {
  runFullConfigRoundTripSelfTest();
  runAlternateConfigRoundTripSelfTests();
  runEscalationConfigSelfTests();
  runRetiredCheckConfigSelfTests();
  runRetiredSlotModelConfigSelfTests();
  runBoardPushConfigSelfTests();
  runContextPolicyConfigSelfTests();
  runDrillConfigSelfTests();
}
function runDrillConfigSelfTests() {
  const fixture = requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml")).drill;
  assert(fixture?.enabled === false && fixture.window === 20 && fixture.floor === 0.8, "drill config round-trip");
  const configured = requiredOrchestrator(parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:
    enabled: true
    window: 30
    floor: 0.9
`, "drill-config.yaml")).drill;
  assert(configured?.enabled === true && configured.window === 30 && configured.floor === 0.9, "configured drill values round-trip");
  assert(requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, "absent-drill.yaml")).drill === undefined, "absent drill config");
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:
    window: 0
`, "zero-drill-window.yaml"), ["orchestrator.drill.window"]);
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:
    floor: 2
`, "high-drill-floor.yaml"), ["orchestrator.drill.floor"]);
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  drill:
    enabled: false
    unexpected: 1
`, "unexpected-drill-key.yaml"), ["orchestrator.drill.unexpected"]);
}
function runBoardPushConfigSelfTests() {
  const fixture = requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml"));
  assert(fixture.board_push?.threshold === 6 && fixture.board_push.queue_weight === 1, "board push round-trip");
  const absent = requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, "absent-board-push.yaml"));
  assert(absent.board_push === undefined, "board push absence");
  const invalid = `${ESCALATION_CONFIG_PREFIX}  board_push:
    threshold: 0
`;
  assertThrowsContaining(() => parseIssuesConfig(invalid, "zero-board-push-threshold.yaml"), ["orchestrator.board_push.threshold"]);
}
function runContextPolicyConfigSelfTests() {
  ORCHESTRATOR_CONTEXT_POLICIES.forEach((policy) => {
    assert(requiredOrchestrator(parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  context_policy: ${policy}
`, `${policy}-config.yaml`)).context_policy === policy, `expected orchestrator.context_policy ${policy} to round-trip`);
  });
  assert(requiredOrchestrator(parseIssuesConfig(ESCALATION_CONFIG_PREFIX, "absent-context-policy.yaml")).context_policy === undefined, "expected an absent orchestrator.context_policy to parse as undefined");
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  context_policy: per-issue
`, "unknown-context-policy.yaml"), ["orchestrator.context_policy"]);
}
function runEscalationConfigSelfTests() {
  assert(requiredOrchestrator(parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml")).escalation === undefined, "expected absent orchestrator escalation to parse as undefined");
  const escalationConfig = parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  escalation:
    hold_minutes: 45
    repeat_minutes: 180
`, "escalation-config.yaml");
  const escalation = requiredOrchestrator(escalationConfig).escalation;
  assert(escalation?.hold_minutes === 45 && escalation.repeat_minutes === 180, "expected orchestrator escalation override to round-trip");
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  escalation:
    hold_minutes: 0
    repeat_minutes: 180
`, "malformed-escalation-config.yaml"), ["orchestrator.escalation.hold_minutes"]);
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  escalation:
    hold_minutes: 45
`, "incomplete-escalation.yaml"), ["orchestrator.escalation.repeat_minutes"]);
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  escalation:
    hold_minutes: 45
    repeat_minutes: 180
    unexpected: 1
`, "unexpected-escalation-config.yaml"), ["orchestrator.escalation.unexpected"]);
}
function runRetiredCheckConfigSelfTests() {
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  check:
    overlap_floor: 0.25
`, "retired-check.yaml"), ["orchestrator.check"]);
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  check: {}
`, "empty-check.yaml"), ["orchestrator.check"]);
}
function runRetiredSlotModelConfigSelfTests() {
  assertThrowsContaining(() => parseIssuesConfig(`${ESCALATION_CONFIG_PREFIX}  slots:
    a:
      runtime: claude
      model: "some-model"
    b:
      runtime: pi
`, "retired-slot-model.yaml"), ["orchestrator.slots.a.model"]);
}
function runFullConfigRoundTripSelfTest() {
  const config = parseIssuesConfig(fixtureConfigYaml, "fixture-config.yaml");
  const orchestrator = requiredOrchestrator(config);
  assertFullConfigBasics(config);
  assertFullOrchestrator(orchestrator);
  assert(config.branch_prefix === "worktree-", "expected config round-trip");
}
function assertFullConfigBasics(config) {
  if (config.grounding === "none")
    throw new Error("Expected grounding fixture config");
  if (config.broadcast === undefined)
    throw new Error("Expected broadcast fixture config");
  assert(config.grounding.index === ".claude/docs/reference-index.md", "expected grounding config round-trip");
  assert(config.grounding.surfaces?.join("|") === "issues/.scripts/lifecycle.ts|issues/config.yaml", "expected grounding surfaces round-trip");
  assert(config.broadcast.discord.webhook_env.join("|") === "DISCORD_WEBHOOK_URL", "expected broadcast webhook env round-trip");
}
function assertRuntimeGrammar(grammar) {
  assert([grammar?.claude.invocation === "/{skill}", grammar?.pi.clear_command === "/clear"].every(Boolean), "expected runtime grammar to parse");
  assert([
    grammar?.claude.model_flag === "--model",
    grammar?.claude.effort_flag === "--effort",
    grammar?.pi.effort_flag === "--thinking"
  ].every(Boolean), "expected per-runtime launch flags to parse");
}
function assertFullOrchestrator(orchestrator) {
  assert([orchestrator.enabled === true, orchestrator.rebuttal_rounds === "auto"].every(Boolean), "expected orchestrator scalar config round-trip");
  assert(orchestrator.drill?.enabled === false && orchestrator.drill.window === 20 && orchestrator.drill.floor === 0.8, "expected orchestrator drill config to parse");
  assert([orchestrator.gates?.park_after_scaffold === "operator", orchestrator.gates?.merge === "operator-release"].every(Boolean), "expected all orchestrator gates to parse");
  assert(orchestrator.prompts?.planning_position === "{skill} {phase_folder}", "expected orchestrator prompts to parse");
  assertRuntimeGrammar(orchestrator.grammar);
  assertSlotComposition(orchestrator.slots);
  assert(orchestrator.issue_master_context_threshold === 150000, "expected issue-master context threshold to parse");
  assert(orchestrator.checkpoint_context_threshold.claude === 120000, "expected checkpoint context threshold to parse");
  assert([
    orchestrator.context_ceiling?.claude === 150000,
    orchestrator.context_policy === "per-phase",
    orchestrator.c_fix_loop_cap === 3
  ].every(Boolean), "expected orchestrator limits to parse");
}
function assertSlotComposition(slots) {
  if (slots === undefined)
    throw new Error("Expected orchestrator slots fixture config");
  assert([slots.a.runtime === "claude", slots.b.runtime === "pi"].every(Boolean), "expected orchestrator slot composition to parse");
}
function runAlternateConfigRoundTripSelfTests() {
  const autoCeilingConfig = parseIssuesConfig(fixtureConfigYaml.replace("claude: 150000", "claude: auto"), "auto-ceiling-config.yaml");
  const autoCeilingOrchestrator = requiredOrchestrator(autoCeilingConfig);
  assert([
    autoCeilingOrchestrator.context_ceiling?.claude === "auto",
    autoCeilingOrchestrator.context_ceiling?.pi === 150000
  ].every(Boolean), "expected an auto context ceiling to parse alongside numeric ones");
  const partialOrchestratorConfig = parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "partial-orchestrator-config.yaml");
  const partialOrchestrator = requiredOrchestrator(partialOrchestratorConfig);
  assert([
    partialOrchestrator.enabled === false,
    partialOrchestrator.gates === undefined,
    partialOrchestrator.issue_master_context_threshold === 150000,
    partialOrchestrator.checkpoint_context_threshold.claude === 120000
  ].every(Boolean), "expected partial orchestrator config to parse");
  const alternateOrchestratorRaw = `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  rebuttal_rounds: 2
  gates:
    implementation_synth: operator
    merge: auto-drain
  prompts:
    seed_import: "{skill} {target_path} slot {slot}"
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`;
  const alternateOrchestratorConfig = parseIssuesConfig(alternateOrchestratorRaw, "alternate-orchestrator-config.yaml");
  const alternateOrchestrator = requiredOrchestrator(alternateOrchestratorConfig);
  assert([
    alternateOrchestrator.enabled === true,
    alternateOrchestrator.rebuttal_rounds === 2,
    alternateOrchestrator.gates?.implementation_synth === "operator",
    alternateOrchestrator.gates?.merge === "auto-drain",
    alternateOrchestrator.issue_master_context_threshold === 150000,
    alternateOrchestrator.checkpoint_context_threshold.claude === 120000
  ].every(Boolean), "expected enabled auto-drain orchestrator config to parse");
  assert(parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
unrelated_top_level: tolerated
`, "unknown-top-level-config.yaml").orchestrator === undefined, "expected unrelated top-level config keys to remain tolerated");
}
function runConfigValidationSelfTests() {
  runImplementationRebuttalGateConfigSelfTests();
  runPlanningSynthGateConfigSelfTests();
  runConfigKeyValidationSelfTests();
  runContextThresholdTypeSelfTests();
  runContextThresholdRangeSelfTests();
  runEnabledCheckpointGateSelfTests();
  runCheckpointThresholdConfigSelfTests();
}
function runConfigKeyValidationSelfTests() {
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  misspelled_gate: operator
`, "unknown-orchestrator-config.yaml"), "unknown-orchestrator-config.yaml.orchestrator.misspelled_gate");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  gates:
    planning_syth: operator
`, "unknown-gate-config.yaml"), "unknown-gate-config.yaml.orchestrator.gates.planning_syth");
  runSlotCompositionValidationSelfTests();
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
  grammar:
    pi:
      invocation: "/{skill}"
      clear_command: "/new"
`, "pi-new-clear-config.yaml"), ["pi-new-clear-config.yaml.orchestrator.grammar.pi.clear_command", "/clear", "rotates the pi session"]);
}
function runSlotCompositionValidationSelfTests() {
  const slotsConfig = (slotsYaml) => `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
  slots:
${slotsYaml}`;
  assertThrows(() => parseIssuesConfig(slotsConfig(`    a:
      runtime: claude
`), "missing-slot-b-config.yaml"), "missing-slot-b-config.yaml.orchestrator.slots.b");
  assertThrows(() => parseIssuesConfig(slotsConfig(`    a:
      runtime: codex
    b:
      runtime: pi
`), "bad-slot-runtime-config.yaml"), "bad-slot-runtime-config.yaml.orchestrator.slots.a.runtime");
  assertThrows(() => parseIssuesConfig(slotsConfig(`    a:
      runtime: claude
      effort: medium
    b:
      runtime: pi
`), "unknown-slot-key-config.yaml"), "unknown-slot-key-config.yaml.orchestrator.slots.a.effort");
}
function runContextThresholdTypeSelfTests() {
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
`, "missing-threshold-config.yaml"), ["missing-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "missing-enabled-merge-gate-config.yaml"), ["missing-enabled-merge-gate-config.yaml.orchestrator.gates.merge", "add merge: operator-release"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  gates:
    planning_synth: operator
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "missing-merge-key-config.yaml"), ["missing-merge-key-config.yaml.orchestrator.gates.merge", "add merge: operator-release"]);
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  gates:
    merge: immediate
  issue_master_context_threshold: 150000
`, "bad-gate-enum-config.yaml"), "bad-gate-enum-config.yaml.orchestrator.gates.merge");
  assertThrows(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  rebuttal_rounds: 3
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "bad-rebuttal-enum-config.yaml"), "bad-rebuttal-enum-config.yaml.orchestrator.rebuttal_rounds");
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: threshold
`, "string-threshold-config.yaml"), ["string-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: true
`, "boolean-threshold-config.yaml"), ["boolean-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 0
`, "zero-threshold-config.yaml"), ["zero-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
}
function runContextThresholdRangeSelfTests() {
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 0.15
`, "fraction-threshold-config.yaml"), ["fraction-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
}
function runEnabledCheckpointGateSelfTests() {
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: -0.1
`, "negative-threshold-config.yaml"), ["negative-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: 1.1
`, "above-one-threshold-config.yaml"), ["above-one-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: .nan
`, "nan-threshold-config.yaml"), ["nan-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: .inf
`, "infinity-threshold-config.yaml"), ["infinity-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  issue_master_context_threshold: -.inf
`, "negative-infinity-threshold-config.yaml"), ["negative-infinity-threshold-config.yaml.orchestrator.issue_master_context_threshold", "positive integer"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "missing-enabled-merge-gate-checkpoint-config.yaml"), ["missing-enabled-merge-gate-checkpoint-config.yaml.orchestrator.gates.merge", "add merge: operator-release"]);
  assertThrowsContaining(() => parseIssuesConfig(`issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: true
  gates:
    planning_synth: operator
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`, "missing-merge-key-checkpoint-config.yaml"), ["missing-merge-key-checkpoint-config.yaml.orchestrator.gates.merge", "add merge: operator-release"]);
}
var ESCALATION_CONFIG_PREFIX = `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
`;
var init_config_self_test = __esm(() => {
  init_config_state_codec();
  init_lifecycle_model();
  init_repository_discovery();
  init_fixture_repository();
  init_config_checkpoint_self_test();
  init_config_gate_self_test();
});

// issues/.scripts/lifecycle/self-test-support.ts
var exports_self_test_support = {};
__export(exports_self_test_support, {
  writeIssueMasterSettings: () => writeIssueMasterSettings,
  writeFixtureFile: () => writeFixtureFile,
  stampIssueMasterSettings: () => stampIssueMasterSettings,
  runIssueParsingCoreSelfTests: () => runIssueParsingCoreSelfTests,
  runConfigValidationSelfTests: () => runConfigValidationSelfTests,
  runConfigRoundTripSelfTests: () => runConfigRoundTripSelfTests,
  planIssueMasterStatusLine: () => planIssueMasterStatusLine,
  planIssueMasterHookEntry: () => planIssueMasterHookEntry,
  issueMasterHookContainer: () => issueMasterHookContainer,
  issueMasterEventHooks: () => issueMasterEventHooks,
  fixtureConfigYaml: () => fixtureConfigYaml,
  execGitText: () => execGitText,
  createFixtureRepoFactory: () => createFixtureRepoFactory,
  createFixtureRepo: () => createFixtureRepo,
  clonedFixtureRepo: () => clonedFixtureRepo,
  auditLiveSeries: () => auditLiveSeries,
  assertThrowsContaining: () => assertThrowsContaining,
  assertThrows: () => assertThrows,
  assertRunStatusRecordSuccessorError: () => assertRunStatusRecordSuccessorError,
  addUntrackedSeriesSibling: () => addUntrackedSeriesSibling
});
var init_self_test_support = __esm(() => {
  init_fixture_repository();
  init_repository_audit();
  init_issue_master_settings();
  init_config_self_test();
});

// issues/.scripts/create-worktree.ts
init_child_process();
import * as fs11 from "fs";
import * as path12 from "path";

// issues/.scripts/lifecycle/worktree-provision.ts
init_child_process();
import * as fs from "fs";
import * as path from "path";

class WorktreeProvisionError extends Error {
}
function worktreeInstallCommand(worktreeDir) {
  const manifestDir = path.join(worktreeDir, "issues", ".scripts");
  return fs.existsSync(path.join(manifestDir, "package.json")) ? { cwd: manifestDir, argv: ["bun", "install", "--frozen-lockfile"] } : undefined;
}
function provisionWorktreeDependencies(worktreeDir) {
  const command = worktreeInstallCommand(worktreeDir);
  if (command === undefined)
    return;
  const install = runSpawnSync(command.argv[0], command.argv.slice(1), { cwd: command.cwd, stdio: "inherit" });
  if (install.status !== 0)
    throw new WorktreeProvisionError(`${command.argv.join(" ")} failed in ${command.cwd} (exit ${JSON.stringify(install.status)})`);
}

// issues/.scripts/lifecycle/cli/cli-core.ts
init_config_state_codec();

// issues/.scripts/lifecycle/cli/cli-ledger-handlers.ts
init_token_ledger_store();
init_token_ledger_codec();

// issues/.scripts/lifecycle/cli/cli-handlers.ts
init_run_status_protocol();
init_config_state_codec();
init_repository_discovery();
init_issue_state_fields_codec();
init_issue_state_fields_store();
init_run_status_boundaries();
init_bootstrap_identity();
init_run_status_store();
init_merge_status_reconciliation();

// issues/.scripts/lifecycle/run-status-migration.ts
init_js_yaml();
init_run_status_boundaries();
init_run_status_store();
init_merge_status_reconciliation();
init_run_status_transitions();

// issues/.scripts/lifecycle/cli/cli-handlers.ts
init_run_status_transitions();
init_run_status_blocks();
init_lifecycle_repository();

// issues/.scripts/lifecycle/packet-worktree-effects.ts
init_child_process();

// issues/.scripts/lifecycle/write-root-guard.ts
init_config_state_codec();

// issues/.scripts/lifecycle/cli/cli-handlers.ts
init_grounding_manifest();

// issues/.scripts/lifecycle/artifact-registry-model.ts
var ARTIFACT_REGISTRY_PROTOCOL = "artifact-registry/v1";
function targetComponent(value, field) {
  if (value.includes(":"))
    throw new Error(`${field} must not contain ":"`);
  return value;
}
function artifactTargetKey(target) {
  return target.target === "issue" ? `issue:${targetComponent(target.slug, "target.slug")}` : `series:${targetComponent(target.series, "target.series")}:${targetComponent(target.leaf, "target.leaf")}`;
}
function artifactRegistryFileName(target) {
  return `${encodeURIComponent(artifactTargetKey(target))}.json`;
}
function agentLocationIdentity(workspaceId, tabId, paneId) {
  return `agent:${JSON.stringify([workspaceId, tabId, paneId])}`;
}
function artifactIdentity(record) {
  if (record.kind === "worktree")
    return "worktree";
  if (record.kind === "tab")
    return `tab:${record.tabId}`;
  if (record.kind === "pane")
    return `pane:${record.paneId}`;
  return agentLocationIdentity(record.workspaceId, record.tabId, record.paneId);
}
function artifactFields(record) {
  if (record.kind === "worktree")
    return [record.path, record.branch];
  if (record.kind === "tab")
    return [record.workspaceId, record.tabId];
  if (record.kind === "pane")
    return [record.workspaceId, record.tabId, record.paneId];
  return [record.workspaceId, record.tabId, record.paneId, record.agentId];
}
function sameArtifactRecord(left, right) {
  const rightFields = artifactFields(right);
  return left.kind === right.kind && artifactFields(left).every((field, index) => field === rightFields[index]);
}

// issues/.scripts/lifecycle/artifact-registry-codec.ts
function object(value, field) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error(`${field} must be an object`);
  return value;
}
function exactKeys(value, allowed, field) {
  const unexpected = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unexpected.length !== 0)
    throw new Error(`${field} contains unexpected fields ${JSON.stringify(unexpected)}`);
}
function string(value, key, field) {
  const candidate = value[key];
  if (typeof candidate !== "string" || candidate.length === 0)
    throw new Error(`${field}.${key} must be a non-empty string`);
  return candidate;
}
function parseArtifactTarget(value, field = "target") {
  const target = object(value, field);
  if (target.target === "issue") {
    exactKeys(target, ["target", "slug"], field);
    return { target: "issue", slug: string(target, "slug", field) };
  }
  if (target.target === "series") {
    exactKeys(target, ["target", "series", "leaf"], field);
    return { target: "series", series: string(target, "series", field), leaf: string(target, "leaf", field) };
  }
  throw new Error(`${field}.target must be issue or series`);
}
function parseTerminalProof(value, field) {
  const proof = object(value, field);
  exactKeys(proof, ["kind", "commit"], field);
  if (proof.kind !== "merged-commit")
    throw new Error(`${field}.kind must be merged-commit`);
  const commit = string(proof, "commit", field);
  if (!/^[0-9a-f]{40}$/.test(commit))
    throw new Error(`${field}.commit must be a full 40-hex commit ID`);
  return { kind: proof.kind, commit };
}
function parseArtifactRecord(value, field = "artifact") {
  const record = object(value, field);
  if (record.kind === "worktree") {
    exactKeys(record, ["kind", "path", "branch"], field);
    return { kind: "worktree", path: string(record, "path", field), branch: string(record, "branch", field) };
  }
  if (record.kind === "tab") {
    exactKeys(record, ["kind", "workspace_id", "tab_id"], field);
    return { kind: "tab", workspaceId: string(record, "workspace_id", field), tabId: string(record, "tab_id", field) };
  }
  if (record.kind === "pane") {
    exactKeys(record, ["kind", "workspace_id", "tab_id", "pane_id"], field);
    return {
      kind: "pane",
      workspaceId: string(record, "workspace_id", field),
      tabId: string(record, "tab_id", field),
      paneId: string(record, "pane_id", field)
    };
  }
  if (record.kind === "agent") {
    exactKeys(record, ["kind", "workspace_id", "tab_id", "pane_id", "agent_id"], field);
    return {
      kind: "agent",
      workspaceId: string(record, "workspace_id", field),
      tabId: string(record, "tab_id", field),
      paneId: string(record, "pane_id", field),
      agentId: string(record, "agent_id", field)
    };
  }
  throw new Error(`${field}.kind must be worktree, tab, pane, or agent`);
}
function artifactRecordToJson(record) {
  if (record.kind === "worktree")
    return { kind: record.kind, path: record.path, branch: record.branch };
  if (record.kind === "tab")
    return { kind: record.kind, workspace_id: record.workspaceId, tab_id: record.tabId };
  if (record.kind === "pane")
    return { kind: record.kind, workspace_id: record.workspaceId, tab_id: record.tabId, pane_id: record.paneId };
  return {
    kind: record.kind,
    workspace_id: record.workspaceId,
    tab_id: record.tabId,
    pane_id: record.paneId,
    agent_id: record.agentId
  };
}
function shellArgument(value) {
  return /^[A-Za-z0-9_./:@%+=,-]+$/.test(value) ? value : `'${value.replaceAll("'", `'"'"'`)}'`;
}
function renderRecordArtifactCommand(target, record) {
  const locator = target.target === "issue" ? ["issue", target.slug] : ["series", target.series, target.leaf];
  return [
    "bun",
    "issues/.scripts/lifecycle.ts",
    "record-artifact",
    ...locator,
    JSON.stringify(artifactRecordToJson(record))
  ].map(shellArgument).join(" ");
}
function parseArtifactRegistryDocument(raw, fileName) {
  const value = object(JSON.parse(raw), fileName);
  exactKeys(value, ["protocol", "target", "target_key", "artifacts", "terminal_proof"], fileName);
  if (value.protocol !== ARTIFACT_REGISTRY_PROTOCOL)
    throw new Error(`${fileName}.protocol must be ${ARTIFACT_REGISTRY_PROTOCOL}`);
  const target = parseArtifactTarget(value.target, `${fileName}.target`);
  const targetKey = string(value, "target_key", fileName);
  if (targetKey !== artifactTargetKey(target))
    throw new Error(`${fileName}.target_key does not match target`);
  if (artifactRegistryFileName(target) !== fileName)
    throw new Error(`${fileName} is not the canonical target filename`);
  if (!Array.isArray(value.artifacts))
    throw new Error(`${fileName}.artifacts must be an array`);
  const artifacts = value.artifacts.map((artifact, index) => parseArtifactRecord(artifact, `${fileName}.artifacts[${index}]`));
  const identities = artifacts.map(artifactIdentity);
  if (new Set(identities).size !== identities.length)
    throw new Error(`${fileName}.artifacts contains duplicate identities`);
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey,
    artifacts,
    ...value.terminal_proof === undefined ? {} : { terminalProof: parseTerminalProof(value.terminal_proof, `${fileName}.terminal_proof`) }
  };
}
function renderArtifactRegistryDocument(document) {
  return `${JSON.stringify({
    protocol: document.protocol,
    target: document.target,
    target_key: document.targetKey,
    artifacts: document.artifacts.map(artifactRecordToJson),
    ...document.terminalProof === undefined ? {} : { terminal_proof: { kind: document.terminalProof.kind, commit: document.terminalProof.commit } }
  }, null, 2)}
`;
}

// issues/.scripts/lifecycle/artifact-registry-store.ts
init_config_state_codec();
init_merge_status_reconciliation();
init_run_status_protocol();
init_repository_discovery();
import * as fs8 from "fs";
import * as path9 from "path";
function artifactRegistryDirectory(controlRoot) {
  return path9.join(controlRoot, "issues", "run", "lifecycle");
}
function artifactRegistryPath(controlRoot, target) {
  return path9.join(artifactRegistryDirectory(controlRoot), artifactRegistryFileName(target));
}
function controlRootFor(execRoot) {
  return resolveControlRoot(execRoot, readConfig(execRoot));
}
function registryEntry(filePath) {
  const directory = path9.dirname(filePath);
  if (!fs8.existsSync(directory))
    return;
  const expected = path9.basename(filePath);
  const matches = fs8.readdirSync(directory).filter((name) => name.toLowerCase() === expected.toLowerCase());
  if (matches.length === 0)
    return;
  if (matches.length !== 1)
    throw new Error(`Artifact registry filename aliases conflict ${JSON.stringify({ expected, matches: matches.sort() })}`);
  return { fileName: matches[0], filePath: path9.join(directory, matches[0]) };
}
function readRegistryEntry(filePath) {
  const entry = registryEntry(filePath);
  return entry === undefined ? undefined : parseArtifactRegistryDocument(fs8.readFileSync(entry.filePath, "utf8"), entry.fileName);
}
function readArtifactRegistry(execRoot, target) {
  const filePath = artifactRegistryPath(controlRootFor(execRoot), target);
  return readRegistryEntry(filePath);
}
function documentFor(target, artifacts, terminalProof) {
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts,
    ...terminalProof === undefined ? {} : { terminalProof }
  };
}
function recordArtifact(request) {
  const controlRoot = controlRootFor(request.execRoot);
  const filePath = artifactRegistryPath(controlRoot, request.target);
  fs8.mkdirSync(path9.dirname(filePath), { recursive: true });
  return withFileLock({ filePath, displayPath: normalizeRepoPath(path9.relative(controlRoot, filePath)), purpose: "artifact-registry" }, () => {
    const current = readRegistryEntry(filePath) ?? documentFor(request.target, []);
    const existing = current.artifacts.find((artifact) => artifactIdentity(artifact) === artifactIdentity(request.artifact));
    if (existing !== undefined) {
      if (!sameArtifactRecord(existing, request.artifact)) {
        throw new Error(`Artifact identity conflict ${JSON.stringify({ target: current.targetKey, filePath: normalizeRepoPath(filePath), existing, requested: request.artifact })}`);
      }
      return {
        outcome: "unchanged",
        targetKey: current.targetKey,
        artifact: request.artifact,
        filePath: normalizeRepoPath(filePath)
      };
    }
    writeFileAtomic(filePath, renderArtifactRegistryDocument(documentFor(request.target, [...current.artifacts, request.artifact], current.terminalProof)));
    return {
      outcome: "recorded",
      targetKey: current.targetKey,
      artifact: request.artifact,
      filePath: normalizeRepoPath(filePath)
    };
  });
}

// issues/.scripts/lifecycle/cli/cli-handlers.ts
init_token_ledger_store();
init_token_ledger_codec();
init_execution_packet_store();

// issues/.scripts/lifecycle/context-packet-codec.ts
init_execution_policy();

// issues/.scripts/lifecycle/artifact-budget-store.ts
init_run_status_protocol();
init_run_status_store();

// issues/.scripts/lifecycle/alignment-codec.ts
init_js_yaml();

// issues/.scripts/lifecycle/decisions-merge-store.ts
init_run_status_protocol();
init_run_status_store();

// issues/.scripts/lifecycle/cli/pass-context-cli.ts
init_run_status_protocol();
init_run_status_store();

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

// issues/.scripts/lifecycle/context-packet-artifacts.ts
init_recovery_fingerprint();
init_config_state_codec();
init_grounding_scan();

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
init_execution_policy();
init_verification_codec();

// issues/.scripts/verification/verification-freshness.ts
init_recovery_fingerprint();
init_verification_model();
init_verification_requirements();

// issues/.scripts/lifecycle/context-packet-repository.ts
init_verification_model();
init_config_state_codec();
init_grounding_manifest();
init_lifecycle_repository();

// issues/.scripts/lifecycle/delta-verifier-packet.ts
init_execution_policy();

// issues/.scripts/lifecycle/qa-packet.ts
init_execution_policy();

// issues/.scripts/lifecycle/context-packet-repository.ts
init_repository_discovery();
init_run_status_protocol();
init_run_status_boundaries();
init_run_status_store();
init_run_status_transitions();

// issues/.scripts/task-recovery/recovery-codec.ts
init_boundary_error();
init_lifecycle_model();
init_recovery_model();

// issues/.scripts/lifecycle/context-packet-repository.ts
init_recovery_fingerprint();
init_recovery_model();
var IMPLEMENTATION_LANE_SLOT = implementationLaneSlot();
function implementationLaneSlot() {
  const slot = CONTEXT_PACKET_STEPS["implementation.execute"].slot;
  if (slot === null)
    throw new Error("Expected implementation.execute to name the implementation lane slot");
  return slot;
}

// issues/.scripts/lifecycle/context-packet-routing.ts
init_run_status_boundaries();
init_run_status_store();
init_run_status_verdict();
// issues/.scripts/lifecycle/cli/cli-core.ts
init_repository_audit();
// issues/.scripts/lifecycle/cli/packet-parallel-cli.ts
init_execution_packet_store();
init_run_status_store();
// issues/.scripts/lifecycle/transition-cli.ts
init_config_state_codec();
init_repository_discovery();

// issues/.scripts/lifecycle/continuity-codec.ts
init_config_state_codec();
init_run_status_protocol();
var CONTINUITY_DELEGATIONS_PROTOCOL = "continuity-delegations/v1";
var CONTINUITY_DEBT_PROTOCOL = "continuity-debt/v1";

// issues/.scripts/lifecycle/continuity-store.ts
init_merge_status_reconciliation();
var EMPTY_DEBT_DOCUMENT = `protocol: ${CONTINUITY_DEBT_PROTOCOL}
debt: []
`;
var EMPTY_DELEGATIONS_DOCUMENT = `protocol: ${CONTINUITY_DELEGATIONS_PROTOCOL}
delegations: []
`;

// issues/.scripts/lifecycle/continuity-commit.ts
init_child_process();
init_merge_status_reconciliation();
init_run_status_blocks();

// issues/.scripts/lifecycle/cli/cli-continuity-handlers.ts
init_config_state_codec();
init_repository_discovery();

// issues/.scripts/lifecycle/cli/cli-merge-hold.ts
init_run_status_protocol();
init_lifecycle_model();
init_config_state_codec();
init_repository_discovery();
init_run_status_store();
init_run_status_blocks();

// issues/.scripts/lifecycle/cli/cli-seed-deferred.ts
init_config_state_codec();
init_issue_state_fields_codec();
init_run_status_protocol();
init_run_status_store();

// issues/.scripts/lifecycle.ts
init_lifecycle_model();
init_run_status_model();
init_first_add_timestamp();
init_run_status_protocol();
init_config_state_codec();
init_drill_marker();
init_repository_discovery();

// issues/.scripts/lifecycle/series-creation.ts
init_run_status_protocol();
init_creation_gate_policy();
init_config_state_codec();
init_repository_discovery();
init_run_status_transitions();

// issues/.scripts/lifecycle.ts
init_issue_state_fields_store();
init_run_status_boundaries();
init_run_status_verdict();
init_bootstrap_identity();
init_run_status_store();
init_merge_status_reconciliation();
init_grounding_manifest();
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

// issues/.scripts/lifecycle/broadcast-boundary.ts
init_child_process();
init_config_state_codec();

// issues/.scripts/lifecycle.ts
init_repository_audit();
init_issue_master_settings();
if (false) {}

// issues/.scripts/create-worktree.ts
class CreateWorktreeError extends Error {
}
function normalizePath(value) {
  return value.replace(/\\/g, "/").replace(/\/$/, "");
}
function branchName(ref) {
  return ref.replace("refs/heads/", "");
}
function createControlRoot(execRoot) {
  const config = readConfig(execRoot);
  const normalizedExecRoot = `${normalizePath(path12.resolve(execRoot)).toLowerCase()}/`;
  const managedMarker = `/${normalizePath(config.worktree_root).toLowerCase()}/`;
  return normalizedExecRoot.includes(managedMarker) ? resolveControlRoot(execRoot, config) : path12.resolve(execRoot);
}
function parseWorktrees(raw) {
  const entries = [];
  let current = {};
  for (const line of raw.split(`
`)) {
    if (line.startsWith("worktree "))
      current = { path: line.slice("worktree ".length).trim() };
    else if (line.startsWith("branch "))
      current.branch = line.slice("branch ".length).trim();
    else if (line === "") {
      if (current.path !== undefined && current.branch !== undefined)
        entries.push(current);
      current = {};
    }
  }
  if (current.path !== undefined && current.branch !== undefined)
    entries.push(current);
  return entries;
}
function worktreeTargetIndex(execRoot, names) {
  const config = readConfig(execRoot);
  const seriesStates = discoverSeriesStates(execRoot, config);
  return new Map(names.map((name) => {
    const issueStatePath = path12.join(execRoot, activeIssuesRoot(config), name, "state.yaml");
    const issueTargets = fs11.existsSync(issueStatePath) ? [
      {
        target: "issue",
        slug: parseIssueState(fs11.readFileSync(issueStatePath, "utf8"), normalizePath(path12.relative(execRoot, issueStatePath))).slug
      }
    ] : [];
    const seriesTargets = seriesStates.filter((series) => series.leaves[name] !== undefined).map((series) => ({ target: "series", series: series.series, leaf: name }));
    return [name, [...issueTargets, ...seriesTargets]];
  }));
}
function worktreeTargets(execRoot, name) {
  return worktreeTargetIndex(execRoot, [name]).get(name) ?? [];
}
function resolveWorktreeTarget(execRoot, name) {
  const targets = worktreeTargets(execRoot, name);
  if (targets.length !== 1)
    throw new CreateWorktreeError(`Expected exactly one explicit lifecycle target before worktree creation ${JSON.stringify({ name, targets })}`);
  return targets[0];
}
function worktreeList(execRoot) {
  return parseWorktrees(runExecFileSync("git", ["-C", execRoot, "worktree", "list", "--porcelain"], { encoding: "utf8" }));
}
function recordObserved(execRoot, target, observed) {
  const artifact = {
    kind: "worktree",
    path: normalizePath(path12.resolve(observed.path)),
    branch: branchName(observed.branch)
  };
  try {
    recordArtifact({ execRoot, target, artifact });
  } catch (error) {
    throw new CreateWorktreeError(`Worktree exists but artifact recording failed ${JSON.stringify({ target, artifact, recovery: renderRecordArtifactCommand(target, artifact) })}`, { cause: error });
  }
}
function createManagedWorktree(execRoot, name) {
  const controlRoot = createControlRoot(execRoot);
  const target = resolveWorktreeTarget(controlRoot, name);
  const config = readConfig(controlRoot);
  const branch = branchForSlug(name, config);
  const dir = path12.join(controlRoot, config.worktree_root, name);
  const normalizedDir = normalizePath(path12.resolve(dir));
  const before = worktreeList(controlRoot);
  const exact = before.find((entry) => normalizePath(path12.resolve(entry.path)) === normalizedDir && branchName(entry.branch) === branch);
  if (exact !== undefined) {
    provisionWorktreeDependencies(exact.path);
    return { name, path: normalizePath(path12.relative(controlRoot, exact.path)), branch };
  }
  const pathConflict = before.find((entry) => normalizePath(path12.resolve(entry.path)) === normalizedDir);
  if (pathConflict !== undefined)
    throw new CreateWorktreeError(`Worktree path conflict for "${name}": expected ${dir} on branch ${branch}, found branch ${branchName(pathConflict.branch)}.`);
  const branchConflict = before.find((entry) => branchName(entry.branch) === branch);
  if (branchConflict !== undefined)
    throw new CreateWorktreeError(`Worktree branch conflict for "${name}": expected ${branch} at ${dir}, found at ${branchConflict.path}.`);
  fs11.mkdirSync(path12.dirname(dir), { recursive: true });
  const branchExists = runSpawnSync("git", ["-C", controlRoot, "rev-parse", "--verify", `refs/heads/${branch}`], { stdio: "ignore" }).status === 0;
  const addArgs = branchExists ? ["worktree", "add", dir, branch] : ["worktree", "add", "-b", branch, dir, "HEAD"];
  const add = runSpawnSync("git", ["-C", controlRoot, ...addArgs], { stdio: "inherit" });
  if (add.status !== 0)
    throw new CreateWorktreeError(`git ${addArgs.join(" ")} failed for worktree "${name}" at ${dir} on branch "${branch}"`);
  const observed = worktreeList(controlRoot).find((entry) => normalizePath(path12.resolve(entry.path)) === normalizedDir && branchName(entry.branch) === branch);
  if (observed === undefined)
    throw new CreateWorktreeError(`git worktree add succeeded but its result was not observed ${JSON.stringify({ name, path: normalizedDir, branch })}`);
  recordObserved(controlRoot, target, observed);
  provisionWorktreeDependencies(observed.path);
  return { name, path: normalizePath(path12.relative(controlRoot, observed.path)), branch: branchName(observed.branch) };
}
function assertSelfTest(condition, message) {
  if (!condition)
    throw new Error(message);
}
function runParserSelfTest() {
  const parsed = parseWorktrees(`worktree C:/repo
HEAD abc
branch refs/heads/main

worktree C:/repo/issues/worktrees/a
HEAD def
branch refs/heads/worktree-a
`);
  assertSelfTest(parsed.length === 2 && parsed[1].path === "C:/repo/issues/worktrees/a" && branchName(parsed[1].branch) === "worktree-a", "expected post-add porcelain parsing");
}
function runObservedCreationSelfTest(createFixtureRepo2) {
  const target = { target: "series", series: "series", leaf: "folder" };
  const created = createFixtureRepo2();
  try {
    const result = createManagedWorktree(created.root, "folder");
    const observedPath = normalizePath(path12.resolve(created.root, "issues", "worktrees", "folder"));
    assertSelfTest(JSON.stringify(result) === JSON.stringify({ name: "folder", path: "issues/worktrees/folder", branch: "worktree-folder" }), "expected observed createManagedWorktree result");
    assertSelfTest(worktreeList(created.root).some((entry) => normalizePath(path12.resolve(entry.path)) === observedPath && entry.branch === "refs/heads/worktree-folder"), "expected created worktree in fresh Git porcelain");
    assertSelfTest(JSON.stringify(readArtifactRegistry(created.root, target)?.artifacts) === JSON.stringify([{ kind: "worktree", path: observedPath, branch: "worktree-folder" }]), "expected registry identity from observed Git result");
  } finally {
    fs11.rmSync(created.root, { recursive: true, force: true });
  }
}
function runFailForwardSelfTest(createFixtureRepo2) {
  const target = { target: "series", series: "series", leaf: "folder" };
  const conflicted = createFixtureRepo2();
  try {
    const existing = {
      kind: "worktree",
      path: "C:/conflicting/path",
      branch: "worktree-folder"
    };
    recordArtifact({ execRoot: conflicted.root, target, artifact: existing });
    const requested = {
      kind: "worktree",
      path: normalizePath(path12.resolve(conflicted.root, "issues", "worktrees", "folder")),
      branch: "worktree-folder"
    };
    const recovery = renderRecordArtifactCommand(target, requested);
    try {
      createManagedWorktree(conflicted.root, "folder");
      throw new Error("expected fail-forward artifact recording conflict");
    } catch (error) {
      if (!(error instanceof CreateWorktreeError))
        throw error;
      assertSelfTest(error.message === `Worktree exists but artifact recording failed ${JSON.stringify({ target, artifact: requested, recovery })}`, "expected complete proof-backed recovery command");
      const expectedConflict = {
        target: "series:series:folder",
        filePath: normalizePath(path12.join(conflicted.root, "issues", "run", "lifecycle", "series%3Aseries%3Afolder.json")),
        existing,
        requested
      };
      assertSelfTest(error.cause instanceof Error && error.cause.message === `Artifact identity conflict ${JSON.stringify(expectedConflict)}`, "expected exact artifact conflict target, filePath, existing, and requested diagnostics");
    }
    assertSelfTest(worktreeList(conflicted.root).some((entry) => normalizePath(path12.resolve(entry.path)) === requested.path && entry.branch === "refs/heads/worktree-folder"), "expected recording failure to preserve the created worktree");
  } finally {
    fs11.rmSync(conflicted.root, { recursive: true, force: true });
  }
}
function runInstallCommandSelfTest(createFixtureRepo2) {
  const created = createFixtureRepo2();
  try {
    assertSelfTest(worktreeInstallCommand(created.root) === undefined, "expected no install command without a script manifest");
    const manifestDir = path12.join(created.root, "issues", ".scripts");
    fs11.mkdirSync(manifestDir, { recursive: true });
    fs11.writeFileSync(path12.join(manifestDir, "package.json"), `{"name":"fixture-scripts"}
`, "utf8");
    const command = worktreeInstallCommand(created.root);
    assertSelfTest(command !== undefined && normalizePath(command.cwd) === normalizePath(manifestDir) && command.argv.join(" ") === "bun install --frozen-lockfile", "expected the frozen-lockfile install command against the worktree manifest");
  } finally {
    fs11.rmSync(created.root, { recursive: true, force: true });
  }
}
async function runSelfTest() {
  runParserSelfTest();
  const { createFixtureRepo: createFixtureRepo2 } = await Promise.resolve().then(() => (init_self_test_support(), exports_self_test_support));
  runObservedCreationSelfTest(createFixtureRepo2);
  runFailForwardSelfTest(createFixtureRepo2);
  runInstallCommandSelfTest(createFixtureRepo2);
}
function runCli() {
  const name = process.argv[2];
  if (name === undefined || process.argv.length !== 3) {
    process.stderr.write(`Usage: create-worktree.ts <worktree-name>
`);
    process.exitCode = 1;
    return;
  }
  const execRoot = runExecFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  try {
    console.log(JSON.stringify(createManagedWorktree(execRoot, name)));
  } catch (error) {
    if (!(error instanceof CreateWorktreeError))
      throw error;
    process.stderr.write(`${error.message}
`);
    process.exitCode = 1;
  }
}
if (import.meta.main) {
  if (process.argv[2] === "--self-test" && process.argv.length === 3) {
    runSelfTest().then(() => console.log("create-worktree: self-test ok")).catch((error) => {
      process.stderr.write(`${error.message}
`);
      process.exitCode = 1;
    });
  } else
    runCli();
}
export {
  worktreeTargets,
  worktreeTargetIndex,
  resolveWorktreeTarget,
  parseWorktrees,
  createManagedWorktree,
  CreateWorktreeError
};
