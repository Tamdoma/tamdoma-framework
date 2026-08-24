#!/usr/bin/env bun
// @bun

// issues/.scripts/assert-jscpd-analysis.ts
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
class JscpdReportSyntaxError extends SyntaxError {
}

class JscpdReportSchemaError extends TypeError {
}

class JscpdZeroSourcesError extends Error {
}

class JscpdReportReadError extends Error {
}
function isJsonObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function decodeJscpdSourceCount(content, reportPath) {
  let report;
  try {
    report = JSON.parse(content);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new JscpdReportSyntaxError(`Malformed jscpd report at ${reportPath}: ${error.message}`);
    }
    throw error;
  }
  if (!isJsonObject(report) || !isJsonObject(report.statistics) || !isJsonObject(report.statistics.total)) {
    throw new JscpdReportSchemaError(`Invalid jscpd report at ${reportPath}: statistics.total.sources must be a non-negative integer`);
  }
  const sources = report.statistics.total.sources;
  if (typeof sources !== "number" || !Number.isFinite(sources) || !Number.isInteger(sources) || sources < 0) {
    throw new JscpdReportSchemaError(`Invalid jscpd report at ${reportPath}: statistics.total.sources must be a non-negative integer; observed ${JSON.stringify(sources)} (${typeof sources})`);
  }
  return sources;
}
function assertJscpdAnalyzedSources(sources, reportPath) {
  if (sources === 0) {
    throw new JscpdZeroSourcesError(`jscpd analyzed zero sources in ${reportPath}: observed sources=0`);
  }
  return sources;
}
function readJscpdAnalyzedSources(reportPath) {
  const resolvedPath = path.resolve(process.cwd(), reportPath);
  let content;
  try {
    content = fs.readFileSync(resolvedPath, "utf8");
  } catch (error) {
    if (error instanceof Error) {
      throw new JscpdReportReadError(`Unable to read jscpd report at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  return assertJscpdAnalyzedSources(decodeJscpdSourceCount(content, resolvedPath), resolvedPath);
}
function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
function assertThrows(callback, expectedType, fragments) {
  try {
    callback();
  } catch (error) {
    assert(error instanceof expectedType, `expected ${expectedType.name}, received ${String(error)}`);
    for (const fragment of fragments) {
      assert(error.message.includes(fragment), `expected error to include ${fragment}: ${error.message}`);
    }
    return;
  }
  throw new Error(`expected ${expectedType.name}`);
}
function writeFixture(root, name, content) {
  const fixturePath = path.join(root, name);
  fs.writeFileSync(fixturePath, content);
  return fixturePath;
}
function testReportDecoding(root) {
  const positivePath = writeFixture(root, "positive.json", '{"statistics":{"total":{"sources":3}}}');
  assert(readJscpdAnalyzedSources(positivePath) === 3, "expected positive source count");
  const malformedPath = writeFixture(root, "malformed.json", "{");
  assertThrows(() => readJscpdAnalyzedSources(malformedPath), JscpdReportSyntaxError, [malformedPath]);
  const missingPath = writeFixture(root, "missing.json", '{"statistics":{"total":{}}}');
  assertThrows(() => readJscpdAnalyzedSources(missingPath), JscpdReportSchemaError, [missingPath, "sources"]);
  const wrongTypePath = writeFixture(root, "wrong-type.json", '{"statistics":{"total":{"sources":"3"}}}');
  assertThrows(() => readJscpdAnalyzedSources(wrongTypePath), JscpdReportSchemaError, [
    wrongTypePath,
    'observed "3" (string)'
  ]);
  const negativePath = writeFixture(root, "negative.json", '{"statistics":{"total":{"sources":-1}}}');
  assertThrows(() => readJscpdAnalyzedSources(negativePath), JscpdReportSchemaError, [
    negativePath,
    "observed -1 (number)"
  ]);
  const fractionalPath = writeFixture(root, "fractional.json", '{"statistics":{"total":{"sources":1.5}}}');
  assertThrows(() => readJscpdAnalyzedSources(fractionalPath), JscpdReportSchemaError, [
    fractionalPath,
    "observed 1.5 (number)"
  ]);
  const zeroPath = writeFixture(root, "zero.json", '{"statistics":{"total":{"sources":0}}}');
  assertThrows(() => readJscpdAnalyzedSources(zeroPath), JscpdZeroSourcesError, [zeroPath, "sources=0"]);
}
function testReportReadFailures(root) {
  const absentPath = path.join(root, "absent.json");
  assertThrows(() => readJscpdAnalyzedSources(absentPath), JscpdReportReadError, [absentPath]);
  const directoryPath = path.join(root, "directory");
  fs.mkdirSync(directoryPath);
  assertThrows(() => readJscpdAnalyzedSources(directoryPath), JscpdReportReadError, [directoryPath]);
}
function runSelfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "assert-jscpd-analysis-"));
  try {
    testReportDecoding(root);
    testReportReadFailures(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log("assert-jscpd-analysis: self-test ok");
}
function runCli() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--self-test") {
    runSelfTest();
    return;
  }
  if (args.length !== 1) {
    throw new Error("Usage: assert-jscpd-analysis.ts <jscpd-report-path>");
  }
  readJscpdAnalyzedSources(args[0]);
}
if (import.meta.main) {
  runCli();
}
export {
  readJscpdAnalyzedSources,
  decodeJscpdSourceCount,
  assertJscpdAnalyzedSources,
  JscpdZeroSourcesError,
  JscpdReportSyntaxError,
  JscpdReportSchemaError,
  JscpdReportReadError
};
