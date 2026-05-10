#!/usr/bin/env bun

// Fixture peer contract: .claude/browser-core/scripts/browser-core.mjs canonical navigate/eval target 1.0.0

import { appendFile } from "node:fs/promises";

const command = process.argv[2] ?? "";
const logPath = process.env.TAMDOMA_TEARDOWN_BROWSER_CORE_LOG;
if (logPath !== undefined) {
  await appendFile(logPath, `${JSON.stringify({ command, args: process.argv.slice(3) })}\n`);
}

if (command === "navigate") {
  process.stdout.write('{"ok":true}\n');
} else if (command === "eval") {
  process.stdout.write(process.env.TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT === "1" ? "true\n" : "false\n");
} else {
  throw new Error(`unsupported browser-core mock command: ${command}`);
}
