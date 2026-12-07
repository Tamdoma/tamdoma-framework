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

const FORM_BOTPOISON = `<html><body>
<script async src="https://unpkg.com/@botpoison/browser"></script>
<form method="POST" action="https://submit-form.com/lead-1" data-botpoison-public-key="pk_test_1">
  <input type="text" name="name" required>
  <input type="email" name="email" required>
  <textarea name="message" required></textarea>
  <button type="submit">Send</button>
</form></body></html>`;

const FORM_PLAIN = `<html><body>
<form method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="name" required>
  <input type="email" name="email" required>
  <button type="submit">Send</button>
</form></body></html>`;

// Criterion 1: the #587 shape — connect-src omits api.botpoison.com while the
// page's form uses the SDK. Reported blocked: the #587 site blocked unpkg via
// script-src too; the design names "a page's form uses the Botpoison SDK" +
// connect-src gap as the reproduction, so script-src keeps unpkg allowed.
const HEADERS_587 = `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://unpkg.com; connect-src 'self'; img-src 'self' data:`;

const HEADERS_GRANTED = `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://unpkg.com; connect-src 'self' https://api.botpoison.com; img-src 'self' data:`;

test("c1: connect-src without api.botpoison.com fails naming page, form, directive and blocked URL", async () => {
  const dist = makeDist({ "index.html": FORM_BOTPOISON, "_headers": HEADERS_587 });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  const finding = report.findings[0];
  expect(finding).toBeDefined();
  expect(finding.page).toBe("/");
  expect(finding.form_action).toBe("https://submit-form.com/lead-1");
  expect(finding.violations.some((v) => v.violatedDirective.includes("connect-src") && v.blockedURI.includes("api.botpoison.com"))).toBe(true);
});

test("c1: connect-src granting api.botpoison.com exits 0 after exactly one POST to the action carrying _botpoison", async () => {
  const dist = makeDist({ "index.html": FORM_BOTPOISON, "_headers": HEADERS_GRANTED });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.findings).toEqual([]);
});

test("c2: form-action block is a distinct finding", async () => {
  const dist = makeDist({
    "index.html": FORM_PLAIN,
    "_headers": "/*\n  Content-Security-Policy: default-src 'self'; form-action 'self'",
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  expect(report.findings.some((f) => f.reason === "form_action_blocked" || f.violations.some((v) => v.violatedDirective.includes("form-action")))).toBe(true);
});

const FORM_NO_POST = `<html><body>
<form id="f" method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="name" required>
  <button type="submit">Send</button>
</form>
<script>document.getElementById("f").addEventListener("submit", (e) => { e.preventDefault(); });</script>
</body></html>`;

test("c2: a submit that sends no POST is a distinct finding", async () => {
  const dist = makeDist({ "index.html": FORM_NO_POST });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  expect(report.findings[0]?.reason).toBe("no_post");
});

const FORM_TWO_POSTS = `<html><body>
<form id="f" method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="name" required>
  <button type="submit">Send</button>
</form>
<script>
document.getElementById("f").addEventListener("submit", () => {
  fetch("https://submit-form.com/shadow", { method: "POST", body: "x=1" });
});
</script>
</body></html>`;

test("c2: a submit that sends two POSTs is a distinct finding", async () => {
  const dist = makeDist({ "index.html": FORM_TWO_POSTS });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  expect(report.findings[0]?.reason).toBe("multiple_posts");
});

test("c2: each form uses only its own submission evidence", async () => {
  const results: CliResult[] = await Promise.all([true, false].map(async (secondDelivers: boolean): Promise<CliResult> => {
    const dist: string = makeDist({
      "index.html": `<html><body>
<form method="POST" action="https://submit-form.com/lead-1"><input name="name" required><button>Send</button></form>
<form id="second" method="POST" action="https://submit-form.com/lead-1"><input name="name" required><button>Send</button></form>
${secondDelivers ? "" : '<script>document.getElementById("second").addEventListener("submit", e => e.preventDefault())</script>'}
</body></html>`,
    });
    return await runCli(dist);
  }));
  expect(results.map((result: CliResult) => ({
    exit: result.exit,
    findings: result.report.findings.map((finding: Finding) => ({ form_index: finding.form_index, reason: finding.reason })),
  }))).toEqual([
    { exit: 0, findings: [] },
    { exit: 1, findings: [{ form_index: 1, reason: "no_post" }] },
  ]);
});

const FORM_WRONG_ACTION = `<html><body>
<form id="f" method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="name" required>
  <button type="submit">Send</button>
</form>
<script>
document.getElementById("f").addEventListener("submit", (e) => {
  e.preventDefault();
  fetch("https://submit-form.com/elsewhere", { method: "POST", body: "x=1" });
});
</script>
</body></html>`;

test("c2: a POST to a URL other than the form action is a distinct finding", async () => {
  const dist = makeDist({ "index.html": FORM_WRONG_ACTION });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  expect(report.findings[0]?.reason).toBe("wrong_action");
});

test("c2: a Botpoison form whose SDK script is blocked posts without _botpoison and is a distinct finding", async () => {
  const dist = makeDist({
    "index.html": FORM_BOTPOISON,
    "_headers": "/*\n  Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self' https://api.botpoison.com",
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  const finding = report.findings[0];
  expect(finding?.reason).toBe("missing_botpoison_field");
});

const FORM_UNFILLABLE = `<html><body>
<form method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="pin" required disabled>
  <button type="submit" disabled>Send</button>
</form></body></html>`;

test("c2: an in-scope form it cannot fill and submit is a distinct finding", async () => {
  const dist = makeDist({ "index.html": FORM_UNFILLABLE });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(1);
  expect(report.findings[0]?.reason).toBe("unfillable");
});

test("c2: GET forms and file-input forms are listed as out of scope and do not fail", async () => {
  const dist = makeDist({
    "index.html": `<html><body>
<form method="GET" action="https://submit-form.com/search"><input type="text" name="q"></form>
<form method="POST" action="https://submit-form.com/upload" enctype="multipart/form-data"><input type="file" name="doc"></form>
</body></html>`,
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.skipped_forms.length).toBe(2);
  expect(report.skipped_forms.map((f) => f.reason).sort()).toEqual(["file_input", "get_method"]);
});

test("c2: a CSP violation on a page whose forms deliver is reported and does not fail", async () => {
  const dist = makeDist({
    "index.html": `<html><body><img src="data:image/png;base64,iVBORw0KGgo=">${FORM_PLAIN}</body></html>`,
    "_headers": "/*\n  Content-Security-Policy: default-src 'self'; img-src 'self'; connect-src 'self' https://api.botpoison.com; script-src 'self' https://unpkg.com",
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.violations.length).toBeGreaterThan(0);
});

test("c2: a CSP violation on a page with no form is reported and does not fail", async () => {
  const dist = makeDist({
    "index.html": `<html><body><p>hi</p></body></html>`,
    "about/index.html": `<html><body><img src="data:image/png;base64,iVBORw0KGgo="></body></html>`,
    "_headers": "/*\n  Content-Security-Policy: default-src 'self'; img-src 'self'",
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.violations.length).toBeGreaterThan(0);
  expect(report.findings).toEqual([]);
});

test("c2: a dist with no _headers runs with no policy and the report says so", async () => {
  const dist = makeDist({ "index.html": FORM_PLAIN });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.policy_status).toBe("no_headers");
});

test("c3: no request leaves the machine — SDK, botpoison API and submit-form are answered by the check; other external requests are aborted and listed", async () => {
  const dist = makeDist({
    "index.html": `<html><body>
<img src="https://www.googletagmanager.com/gtm.js">
<script async src="https://unpkg.com/@botpoison/browser"></script>
${FORM_BOTPOISON.match(/<form[\s\S]*<\/form>/)?.[0] ?? ""}
</body></html>`,
    "_headers": HEADERS_GRANTED,
  });
  const { exit, report } = await runCli(dist);
  expect(exit).toBe(0);
  expect(report.aborted_requests).toContain("https://www.googletagmanager.com/gtm.js");
});

test("c3: WebSockets are blocked and listed without contacting their server", async () => {
  let requests: number = 0;
  const receiver: Bun.Server<undefined> = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    // Stray loopback traffic may reach the ephemeral port under parallel
    // load; only a request to the probe path the page opened counts as
    // contact with the WebSocket's own server.
    fetch: (req: Request): Response => {
      if (new URL(req.url).pathname === "/probe") requests += 1;
      return new Response("unexpected WebSocket handshake", { status: 400 });
    },
  });
  const url: string = `ws://127.0.0.1:${receiver.port}/probe`;
  try {
    const dist: string = makeDist({ "index.html": `<script>new WebSocket(${JSON.stringify(url)})</script>${FORM_PLAIN}` });
    const result: CliResult = await runCli(dist);
    expect(result.exit).toBe(0);
    expect({ requests, aborted: result.report.aborted_requests }).toEqual({ requests: 0, aborted: [url] });
  } finally {
    await receiver.stop(true);
  }
});

test("c2: a page whose own script blocks navigation is a navigation_timeout finding", async () => {
  // The endless inline script keeps the load event from firing; the check's
  // own 30 s navigation budget produces the reason, so the case needs no
  // stalling server.
  const dist: string = makeDist({ "index.html": `<html><body><script>while (true) {}</script><p>never rendered</p></body></html>` });
  const result: CliResult = await runCli(dist);
  expect(result.exit).toBe(1);
  expect(result.report.findings.map((finding: Finding) => ({ page: finding.page, reason: finding.reason })))
    .toEqual([{ page: "/", reason: "navigation_timeout" }]);
}, 60_000);

const FORM_CHALLENGE_POLL = `<html><body>
<form id="f" method="POST" action="https://submit-form.com/lead-1">
  <input type="text" name="name" required>
  <button type="submit">Send</button>
</form>
<script>
setInterval(() => { fetch("https://api.botpoison.com/challenge", { method: "POST", body: "{}" }).catch(() => {}); }, 10);
document.getElementById("f").addEventListener("submit", (e) => { e.preventDefault(); });
</script>
</body></html>`;

test("c2: a submit still working after the deadline without a POST is a submit_timeout finding", async () => {
  // The page polls api.botpoison.com from load, so botpoison activity is
  // already stamped before the settle window opens; the preventDefault
  // submit then holds the no-post condition until the 15 s deadline.
  const dist: string = makeDist({ "index.html": FORM_CHALLENGE_POLL });
  const result: CliResult = await runCli(dist);
  expect(result.exit).toBe(1);
  expect(result.report.findings[0]?.reason).toBe("submit_timeout");
}, 60_000);

test("api: a completed verifier releases watchdogs before its caller exits", async () => {
  const dist: string = makeDist({ "index.html": "<html><body>No forms</body></html>" });
  const source: string = `const { verifyFormDelivery } = await import(${JSON.stringify(CLI)});
const report = await verifyFormDelivery(${JSON.stringify(dist)});
console.log(JSON.stringify({ finished_at: Date.now(), findings: report.findings }));`;
  const proc = Bun.spawn(["bun", "--eval", source], { stdout: "pipe", stderr: "pipe" });
  const [stdout, , exit]: [string, string, number] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const result: { finished_at: number; findings: Finding[] } = JSON.parse(stdout) as { finished_at: number; findings: Finding[] };
  expect({ exit, findings: result.findings }).toEqual({ exit: 0, findings: [] });
  expect(Date.now() - result.finished_at).toBeLessThan(1_000);
}, 60_000);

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

// Replacement for the browser-driven submit-timeout cases (cut-heavy
// leaf): the settle classifier is exercised over a synthetic event stream.
// A slow route answer — the de0263e88b shape, botpoison traffic still in
// flight or freshly stamped while no POST is on the wire — must hold the
// settle window open; a misclassified early settle reads as a false no_post
// and a quiet run reaching the deadline reads as submit_timeout.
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
