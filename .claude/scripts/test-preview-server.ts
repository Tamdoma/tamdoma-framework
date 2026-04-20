#!/usr/bin/env bun
/**
 * Preview Server Tests
 *
 * Tests path traversal guard and basic serving behavior.
 * Run: bun .claude/scripts/test-preview-server.ts
 */

let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string): void {
  if (condition) {
    console.log(`  PASS: ${msg}`);
    passed++;
  } else {
    console.log(`  FAIL: ${msg}`);
    failed++;
  }
}

// --- Start the server ---
const proc = Bun.spawn(["bun", ".claude/scripts/preview-server.ts"], {
  cwd: process.cwd(),
  stdout: "pipe",
  stderr: "pipe",
});

// Read startup output to get port
const reader = proc.stdout.getReader();
let output = "";
const decoder = new TextDecoder();

// Read until we have both lines
while (!output.includes("PID:")) {
  const { value, done } = await reader.read();
  if (done) break;
  output += decoder.decode(value);
}

const portMatch = output.match(/127\.0\.0\.1:(\d+)/);
if (!portMatch) {
  console.log("FATAL: Could not parse server port from output:", output);
  proc.kill();
  process.exit(1);
}

const port = portMatch[1];
const base = `http://127.0.0.1:${port}`;
console.log(`Server started at ${base}\n`);

try {
  // --- Test 1: Valid file serves correctly ---
  console.log("Test 1: Valid file request");
  const r1 = await fetch(`${base}/.claude/scripts/preview-server.ts`);
  assert(r1.status === 200, "serves own source file (200)");

  // --- Test 2: Nonexistent file returns 404 ---
  console.log("Test 2: Nonexistent file");
  const r2 = await fetch(`${base}/nonexistent-file-xyz.html`);
  assert(r2.status === 404, "nonexistent file returns 404");

  // --- Test 3: Parent traversal blocked ---
  console.log("Test 3: Parent traversal (../)");
  const r3 = await fetch(`${base}/../../../etc/passwd`);
  // Note: fetch normalizes the URL, so ../../../ collapses.
  // The server would get "/" or the normalized path. Let's use encoded dots.
  const r3b = await fetch(`${base}/%2e%2e/%2e%2e/%2e%2e/etc/passwd`);
  assert(r3b.status === 403 || r3b.status === 404, "encoded parent traversal blocked (403 or 404)");

  // --- Test 4: Cross-drive path blocked (Windows-specific) ---
  console.log("Test 4: Cross-drive path (Windows)");
  // On Windows, requesting /C:/Windows/win.ini would resolve to C:\Windows\win.ini
  // The path guard should catch this via isAbsolute check
  const r4 = await fetch(`${base}/C:/Windows/win.ini`);
  assert(r4.status === 403 || r4.status === 404, "cross-drive path blocked (403 or 404)");

  // --- Test 5: Localhost-only binding ---
  console.log("Test 5: Server binding");
  assert(output.includes("127.0.0.1"), "server binds to 127.0.0.1");

  // --- Test 6: Ephemeral port ---
  console.log("Test 6: Ephemeral port");
  assert(parseInt(port) > 1024, "port is ephemeral (> 1024)");

  // --- Test 7: Cache-Control header ---
  console.log("Test 7: Cache-Control");
  const cc = r1.headers.get("Cache-Control");
  assert(cc === "no-cache", "Cache-Control: no-cache on served files");

} finally {
  proc.kill();
  console.log(`\nResults: ${passed} passed, ${failed} failed out of ${passed + failed}`);
  process.exit(failed > 0 ? 1 : 0);
}
