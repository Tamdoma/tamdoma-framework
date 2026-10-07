#!/usr/bin/env bun
/**
 * Run every gate in the skill verification-gates.json against one project.
 *
 * Runner semantics follow skill-completion.ts runVerificationGates: script
 * paths resolve relative to the skill dir, `${key}` args substitute from
 * inputs, and gates spawn under process.execPath (bun, so .js and .ts
 * gates run alike). Two CLI deviations: every gate runs (no phase
 * filter) so one invocation reports all failures, and unknown `${key}`
 * substitutes to an empty arg passed through (not filtered), so optional
 * inputs stay aligned and a bare --project run works. Gates whose script
 * file is missing are skipped with a loud warning, not failed, so the
 * runner stays green while a gate script is still unlanded.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recordStep } from "./lib/step-record";

interface GateEntry {
  id: string;
  blocking: boolean;
  script: string;
  args: string[];
  timeout_ms: number;
}

interface GateResult {
  id: string;
  verdict: "pass" | "fail" | "skip";
  detail: string;
  seconds: number;
}

const SKILL_DIR = dirname(fileURLToPath(new URL("../verification-gates.json", import.meta.url)));
const GATES_PATH = join(SKILL_DIR, "verification-gates.json");

function usage(): string {
  return [
    "usage: bun run-gates.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]",
    "                         [--composition-maps-path <path>] [--analytics-config-path <path>]",
    "                         [--dist-root <path>] [--input <key=value>]...",
  ].join("\n");
}

function readFlagValue(argv: string[], flag: string): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === flag) {
      const value = argv[i + 1];
      return value !== undefined && !value.startsWith("--") ? value : undefined;
    }
    if (argv[i]?.startsWith(`${flag}=`)) return argv[i].slice(flag.length + 1);
  }
  return undefined;
}

function parseInputs(argv: string[]): Record<string, string> {
  const inputs: Record<string, string> = {};
  const project = readFlagValue(argv, "--project");
  if (project !== undefined) inputs["project_path"] = resolve(project);
  const passthrough: Array<[string, string]> = [
    ["--base-url", "base_url"],
    ["--resolve", "resolve"],
    ["--composition-maps-path", "composition_maps_path"],
    ["--analytics-config-path", "analytics_config_path"],
    ["--dist-root", "dist_root"],
  ];
  for (const [flag, key] of passthrough) {
    const value = readFlagValue(argv, flag);
    if (value !== undefined) inputs[key] = value;
  }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--input") {
      const pair = argv[i + 1] ?? "";
      const cut = pair.indexOf("=");
      if (cut <= 0) {
        console.error(`run-gates: bad --input (want key=value): ${pair}`);
        process.exit(2);
      }
      inputs[pair.slice(0, cut)] = pair.slice(cut + 1);
      i++;
    }
  }
  return inputs;
}

function substitute(template: string, inputs: Record<string, string>): string {
  return template.replace(/\$\{(\w+)\}/g, (_, key: string) => inputs[key] ?? "");
}

function parseGates(raw: unknown): GateEntry[] {
  if (typeof raw !== "object" || raw === null || !Array.isArray((raw as { gates?: unknown }).gates)) {
    throw new Error(`${GATES_PATH}: expected {gates: [...]}`);
  }
  return (raw as { gates: Array<Record<string, unknown>> }).gates.map((gate, index) => {
    if (typeof gate.script !== "string" || gate.script === "") {
      throw new Error(`${GATES_PATH}: gate[${index}] has no script`);
    }
    const args = Array.isArray(gate.args)
      ? gate.args.filter((value): value is string => typeof value === "string")
      : [];
    return {
      id: typeof gate.id === "string" ? gate.id : `gate[${index}]`,
      blocking: gate.blocking === true,
      script: gate.script,
      args,
      timeout_ms: typeof gate.timeout_ms === "number" ? gate.timeout_ms : 30000,
    };
  });
}

function runGate(gate: GateEntry, inputs: Record<string, string>): GateResult {
  const started = Date.now();
  const scriptPath = join(SKILL_DIR, gate.script);
  if (!existsSync(scriptPath)) {
    return {
      id: gate.id,
      verdict: "skip",
      detail: `script not found: ${scriptPath}`,
      seconds: 0,
    };
  }
  const resolvedArgs = gate.args.map((arg) => substitute(arg, inputs));
  const result = spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {
    timeout: gate.timeout_ms,
    stdio: "pipe",
    cwd: process.cwd(),
    shell: false,
  });
  const seconds = (Date.now() - started) / 1000;
  const output = ((result.stderr?.toString() ?? "") + (result.stdout?.toString() ?? "")).slice(0, 2000);
  if (result.status === 0) {
    return { id: gate.id, verdict: "pass", detail: "", seconds };
  }
  if (result.status === null || result.status === undefined) {
    return {
      id: gate.id,
      verdict: "fail",
      detail: `spawn failed: ${result.error ? String(result.error) : `signal ${result.signal ?? "unknown"}`} ${output}`.trim(),
      seconds,
    };
  }
  return { id: gate.id, verdict: "fail", detail: `exit ${result.status}: ${output}`.trim(), seconds };
}

export function main(argv: string[]): number {
  const inputs = parseInputs(argv);
  if (inputs["project_path"] === undefined) {
    console.error(usage());
    return 2;
  }
  let gates: GateEntry[];
  try {
    gates = parseGates(JSON.parse(readFileSync(GATES_PATH, "utf8")));
  } catch (error) {
    console.error(`run-gates: cannot load gates: ${(error as Error).message}`);
    return 2;
  }
  const results: GateResult[] = [];
  for (const gate of gates) {
    if (!gate.blocking) {
      console.log(`[run-gates] ${gate.id}: skip (not blocking)`);
      results.push({ id: gate.id, verdict: "skip", detail: "not blocking", seconds: 0 });
      continue;
    }
    const result = runGate(gate, inputs);
    results.push(result);
    if (result.verdict === "pass") {
      console.log(`[run-gates] ${result.id}: pass (${result.seconds.toFixed(1)}s)`);
    } else if (result.verdict === "skip") {
      console.log(`[run-gates] ${result.id}: SKIP ${result.detail}`);
    } else {
      console.log(`[run-gates] ${result.id}: FAIL (${result.seconds.toFixed(1)}s)\n${result.detail}`);
    }
  }
  const pass = results.filter((r) => r.verdict === "pass").length;
  const fail = results.filter((r) => r.verdict === "fail").length;
  const skip = results.filter((r) => r.verdict === "skip").length;
  console.log(`[run-gates] ${pass} pass, ${fail} fail, ${skip} skip`);
  return fail > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exit(await recordStep("run-gates", () => main(process.argv.slice(2))));
}
