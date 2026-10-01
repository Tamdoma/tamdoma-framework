#!/usr/bin/env bun
/**
 * verify-emdash-compare.ts -- gate for the EmDash crawl compare report.
 *
 * Usage:
 *   bun scripts/verify-emdash-compare.ts <project_path>
 *
 * Reads <project>/dist-emdash/.compare-report.json and fails on any route
 * or aspect issue. Missing or malformed reports fail as well.
 *
 * Failure codes: COMPARE_REPORT_MISSING, COMPARE_REPORT_INVALID,
 * COMPARE_ISSUE.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

function fail(code: string, detail: string): never {
  console.error(code + ": " + detail);
  process.exit(1);
}

const projectPath = process.argv[2] as string | undefined;
if (projectPath === undefined || projectPath === "") {
  console.error("usage: bun verify-emdash-compare.ts <project_path>");
  process.exit(2);
}
const reportPath = path.join(path.resolve(projectPath), "dist-emdash", ".compare-report.json");
if (!existsSync(reportPath)) fail("COMPARE_REPORT_MISSING", "missing " + reportPath);

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(reportPath, "utf8")) as unknown;
} catch {
  fail("COMPARE_REPORT_INVALID", reportPath + " is not JSON");
}
if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail("COMPARE_REPORT_INVALID", reportPath + " must be an object");
}
const issues = (parsed as Record<string, unknown>)["issues"];
if (!Array.isArray(issues)) fail("COMPARE_REPORT_INVALID", reportPath + " has no issues array");
for (const issue of issues as unknown[]) {
  if (typeof issue !== "object" || issue === null || Array.isArray(issue)) {
    fail("COMPARE_REPORT_INVALID", reportPath + " has a malformed issue");
  }
  const record = issue as Record<string, unknown>;
  if (typeof record["route"] !== "string" || typeof record["aspect"] !== "string") {
    fail("COMPARE_REPORT_INVALID", reportPath + " issue lacks route/aspect");
  }
}
if ((issues as unknown[]).length > 0) {
  for (const issue of issues as Array<Record<string, unknown>>) {
    console.error(
      "COMPARE_ISSUE " + String(issue["route"]) + " " + String(issue["aspect"]) + " " + String(issue["code"] ?? "COMPARE_MISMATCH") + " " + String(issue["detail"] ?? ""),
    );
  }
  process.exit(1);
}
console.log("verify-emdash-compare: ok");
