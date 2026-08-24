#!/usr/bin/env bun
// @bun

// issues/.scripts/issue-master-context-statusline.ts
import * as fs from "fs";
import * as path from "path";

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
function runSpawnSync(command, argsOrOptions, options) {
  if (isArgumentList(argsOrOptions)) {
    return nodeSpawnSync(command, argsOrOptions, withWindowsHide(options));
  }
  return nodeSpawnSync(command, withWindowsHide(argsOrOptions ?? options));
}

// issues/.scripts/issue-master-context-statusline.ts
class BoundaryParseError extends Error {
  constructor(source, message) {
    super(`statusline boundary error at ${source}: ${message}`);
    this.name = "BoundaryParseError";
  }
}
function parseJson(raw, source) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new BoundaryParseError(source, error.message);
    throw error;
  }
}
function asObject(value, source) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new BoundaryParseError(source, "expected an object");
  return value;
}
function asString(value, source) {
  if (typeof value !== "string" || value.trim().length === 0)
    throw new BoundaryParseError(source, "expected a non-empty string");
  return value;
}
function parseUserRenderer(raw, source = "~/.claude/settings.json") {
  const settings = asObject(parseJson(raw, source), source);
  const statusLine = asObject(settings.statusLine, `${source}.statusLine`);
  if (asString(statusLine.type, `${source}.statusLine.type`) !== "command")
    throw new BoundaryParseError(`${source}.statusLine.type`, "expected command");
  const command = asString(statusLine.command, `${source}.statusLine.command`);
  if (command.toLowerCase().includes("issue-master-context-statusline"))
    throw new BoundaryParseError(`${source}.statusLine.command`, "recursive wrapper command");
  return command;
}
function defaultDependencies() {
  return {
    readUserSettings: () => fs.readFileSync(path.join(asString(process.env.HOME ?? process.env.USERPROFILE, "HOME"), ".claude", "settings.json"), "utf8"),
    render: (command, stdin) => {
      const result = runSpawnSync(command, [], { shell: true, windowsHide: true, input: stdin, encoding: "buffer" });
      if (result.error !== undefined)
        throw new Error(`statusline renderer process error: ${JSON.stringify({ command, status: result.status, stderr: result.stderr?.toString() ?? "", message: result.error.message })}`);
      if (result.status === null)
        throw new Error(`statusline renderer terminated without an exit status: ${JSON.stringify({ command, signal: result.signal, stderr: result.stderr?.toString() ?? "" })}`);
      return {
        command,
        status: result.status,
        stdout: result.stdout ?? Buffer.alloc(0),
        stderr: result.stderr ?? Buffer.alloc(0)
      };
    }
  };
}
function runStatusline(stdin, dependencies = defaultDependencies()) {
  const command = parseUserRenderer(dependencies.readUserSettings());
  return dependencies.render(command, stdin);
}
function assert(condition, message) {
  if (!condition)
    throw new Error(message);
}
function assertInvalidRenderers() {
  for (const settings of [
    "{}",
    JSON.stringify({ statusLine: { type: "command", command: "" } }),
    JSON.stringify({ statusLine: { type: "command", command: "bun issue-master-context-statusline.ts" } })
  ]) {
    let rejected = false;
    try {
      parseUserRenderer(settings);
    } catch (error) {
      rejected = error instanceof BoundaryParseError;
    }
    assert(rejected, `expected invalid renderer rejection for ${settings}`);
  }
}
function runSelfTest() {
  const input = Buffer.from(JSON.stringify({
    session_id: "session-1",
    context_window: {
      total_input_tokens: 150000,
      total_output_tokens: 1000,
      used_percentage: 75,
      context_window_size: 200000
    }
  }));
  const renderInputs = [];
  const dependencies = {
    readUserSettings: () => JSON.stringify({ statusLine: { type: "command", command: "user-renderer --flag" } }),
    render: (command, stdin) => {
      assert(command === "user-renderer --flag", "expected configured renderer");
      renderInputs.push(stdin);
      return { command, status: 7, stdout: Buffer.from([102, 111, 128]), stderr: Buffer.from("renderer stderr") };
    }
  };
  const result = runStatusline(input, dependencies);
  assert(renderInputs[0].equals(input) && result.stdout.equals(Buffer.from([102, 111, 128])) && result.status === 7, "expected byte-exact delegation and status");
  const plainResult = runStatusline(Buffer.from("{}"), dependencies);
  assert(plainResult.status === 7, "expected wrapper variables to have no effect");
  assertInvalidRenderers();
  console.log("issue-master-context-statusline: self-test passed");
}
if (import.meta.main) {
  if (process.argv.includes("--self-test"))
    runSelfTest();
  else {
    const result = runStatusline(fs.readFileSync(0));
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    process.exitCode = result.status;
  }
}
export {
  parseUserRenderer
};
