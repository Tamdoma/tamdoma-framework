import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("./verify-form-delivery.ts", import.meta.url));
const roots: string[] = [];

const makeDist = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), "form-delivery-"));
  roots.push(root);
  for (const [name, content] of Object.entries(files)) {
    const target = join(root, name);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
};

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

type CliResult = { exit: number; stdout: string; report: Report };

interface Report {
  dist_root: string;
  policy_status: "headers" | "no_headers";
  pages: string[];
  findings: Finding[];
  violations: Violation[];
  aborted_requests: string[];
  skipped_forms: SkippedForm[];
}

interface Finding {
  page: string;
  form_index: number;
  form_action: string;
  reason: string;
  detail: string;
  violations: Violation[];
}

interface Violation {
  violatedDirective: string;
  blockedURI: string;
}

interface SkippedForm {
  page: string;
  form_index: number;
  reason: string;
}

const runCli = async (distRoot?: string): Promise<CliResult> => {
  const args = [CLI];
  if (distRoot !== undefined) args.push(distRoot);
  const proc = Bun.spawn(["bun", ...args], { stdout: "pipe", stderr: "pipe" });
  const [stdout, , exit] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  let report: Report;
  try {
    report = JSON.parse(stdout) as Report;
  } catch {
    report = { dist_root: "", policy_status: "headers", pages: [], findings: [], violations: [], aborted_requests: [], skipped_forms: [] };
  }
  return { exit, stdout, report };
};

test("cli: a dist without built HTML fails instead of passing without exercising a page", async () => {
  const dist: string = makeDist({ "assets/app.css": "body { color: black; }" });
  const result: CliResult = await runCli(dist);
  expect({ exit: result.exit, pages: result.report.pages, reasons: result.report.findings.map((finding: Finding) => finding.reason) })
    .toEqual({ exit: 1, pages: [], reasons: ["helper_error"] });
});

test("cli: usage exit 2 without a dist argument", async () => {
  const { exit } = await runCli();
  expect(exit).toBe(2);
});

test("c2 classifier: botpoison traffic still in flight never opens the no-post settle", async () => {
  const { settleDone, classifyZeroPost } = await import("./verify-form-delivery.ts");
  // t=2600: past the 2 s no-post settle, but the challenge POST is unanswered.
  expect(settleDone({ elapsedMs: 2600, posts: 0, botpoisonInflight: 1, msSinceBotpoisonActivity: 600, quietMs: 0 })).toBe(false);
  // t=3100: the answer just landed; activity is fresh even though nothing is in flight.
  expect(settleDone({ elapsedMs: 3100, posts: 0, botpoisonInflight: 0, msSinceBotpoisonActivity: 500, quietMs: 0 })).toBe(false);
  // Same stream with traffic truly settled for over a second: the window opens.
  expect(settleDone({ elapsedMs: 3100, posts: 0, botpoisonInflight: 0, msSinceBotpoisonActivity: 1100, quietMs: 0 })).toBe(true);
  expect(classifyZeroPost(3100, false)).toBe("no_post");
});

test("c2 classifier: a POST arriving before the deadline is never a submit_timeout", async () => {
  const { settleDone } = await import("./verify-form-delivery.ts");
  // Slow route answer: the POST lands at t=14000, inside the 15 s deadline.
  // Before it lands, in-flight traffic holds the window open past the settle.
  expect(settleDone({ elapsedMs: 6000, posts: 0, botpoisonInflight: 1, msSinceBotpoisonActivity: 5900, quietMs: 0 })).toBe(false);
  // One post observed: the wait ends after the quiet second, long before the deadline.
  expect(settleDone({ elapsedMs: 14500, posts: 1, botpoisonInflight: 0, msSinceBotpoisonActivity: 2000, quietMs: 1100 })).toBe(true);
  // Two posts end the wait immediately.
  expect(settleDone({ elapsedMs: 300, posts: 2, botpoisonInflight: 0, msSinceBotpoisonActivity: 2000, quietMs: 0 })).toBe(true);
});

test("c2 classifier: a quiet run reaching the deadline is a submit_timeout, not no_post", async () => {
  const { settleDone, classifyZeroPost } = await import("./verify-form-delivery.ts");
  // The page polls botpoison forever (the c2 fixture shape), so the settle
  // never opens; at the deadline the wait ends and classifies submit_timeout.
  expect(settleDone({ elapsedMs: 15000, posts: 0, botpoisonInflight: 0, msSinceBotpoisonActivity: 10, quietMs: 0 })).toBe(true);
  expect(classifyZeroPost(15000, false)).toBe("submit_timeout");
  // An early settle never reads as a timeout.
  expect(classifyZeroPost(2100, false)).toBe("no_post");
  // A form-action violation inside an early settle reads as the block.
  expect(classifyZeroPost(2100, true)).toBe("form_action_blocked");
});
