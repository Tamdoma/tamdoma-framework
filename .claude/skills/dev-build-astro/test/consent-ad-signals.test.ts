/**
 * Consent ad-signals suite — production-gate replacement
 * (cut-heavy-astro-deploy, review F2). The first in-process rewrite walked
 * its own reimplementation of the consent cases; the review showed the
 * production gate's adsOnConsent decision can go blind without any test
 * noticing. This suite spawns scripts/verify-script-execution.js itself —
 * the blocking production gate — against the same fixture dists, with the
 * vm adapter (blepsis-vm-adapter.mjs) shadowing blepsis on PATH. The
 * adapter is a page runtime: it executes each fixture's real inline
 * consent script in a node:vm context and evaluates the gate's production
 * expressions verbatim, so a plant inside the gate's ordered-case logic
 * fails these tests. No browser boots.
 */

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

const HERE: string = import.meta.dir;
const FIXTURE_ROOT: string = path.join(HERE, "consent-ad-signals");
const VERIFY_SCRIPT: string = path.join(
	HERE,
	"..",
	"scripts",
	"verify-script-execution.js",
);
const ADAPTER_SOURCE: string = path.join(
	HERE,
	"consent-ad-signals",
	"blepsis-vm-adapter.mjs",
);
const REPORT_NAME = ".script-execution-report.json";
const scratchRoots: string[] = [];

afterAll(() => {
	for (const root of scratchRoots) {
		rmSync(root, { recursive: true, force: true });
	}
});

// One bin dir per test file: blepsis resolves to the vm adapter.
const BIN_ROOT: string = mkdtempSync(path.join(os.tmpdir(), "cas-bin-"));
scratchRoots.push(BIN_ROOT);
cpSync(ADAPTER_SOURCE, path.join(BIN_ROOT, "blepsis"));

interface GateRun {
	exitCode: number | null;
	stderr: string;
	report: {
		verdict?: string;
		reason?: string;
		consent?: { cases?: string[] };
	} | null;
}

function runGate(
	fixture: string,
	rewritePage: (html: string) => string = (html) => html,
	gateScript: string = VERIFY_SCRIPT,
): GateRun {
	const src: string = path.resolve(FIXTURE_ROOT, fixture);
	const name: string = path.basename(src);
	const scratch = mkdtempSync(path.join(os.tmpdir(), `cas-${name}-`));
	scratchRoots.push(scratch);
	const projectDir = path.join(scratch, name);
	cpSync(src, projectDir, { recursive: true });
	const pagePath: string = path.join(projectDir, "dist", "index.html");
	writeFileSync(pagePath, rewritePage(readFileSync(pagePath, "utf8")));
	const portPath = path.join(scratch, "vm-port.json");
	const proc = spawnSync(
		process.execPath,
		[
			gateScript,
			projectDir,
			"--analytics-config-path",
			path.join(projectDir, "analytics-config.yaml"),
			"--dist-root",
			path.join(projectDir, "dist"),
		],
		{
			encoding: "utf8",
			env: {
				...process.env,
				PATH: `${BIN_ROOT}:${process.env.PATH}`,
				VM_ADAPTER_PORT_PATH: portPath,
			},
			timeout: 60_000,
		},
	);
	const reportPath = path.join(projectDir, REPORT_NAME);
	const report = existsSync(reportPath)
		? (JSON.parse(readFileSync(reportPath, "utf8")) as GateRun["report"])
		: null;
	return { exitCode: proc.status, stderr: proc.stderr ?? "", report };
}

const TIMEOUT = 10000;

// The gate's ordered simple_banner consent cases on ads-on fixtures: the
// pass fixture completes the whole walk; each *-fail fixture is red at the
// case its name carries. Same rows as the deleted browser suite.
describe("production gate: ads-on ordered consent cases", () => {
	test(
		"accept-pass: the full ordered walk passes",
		() => {
			const run = runGate("accept-pass");
			expect(run.exitCode, run.stderr).toBe(0);
			expect(run.report?.verdict).toBe("pass");
			expect(run.report?.consent?.cases).toEqual([
				"accept",
				"accept",
				"accept_saved",
				"reject",
				"reject_saved",
				"reject_scope_expand",
				"accept_scope_change",
				"legacy_granted",
			]);
		},
		TIMEOUT,
	);

	for (const { fixture, token } of [
		{ fixture: "accept-fail", token: "accept" },
		{ fixture: "reject-fail", token: "reject_saved" },
		{ fixture: "reject-expand-fail", token: "reject_scope_expand" },
		{ fixture: "accept-scope-fail", token: "accept_scope_change" },
		{ fixture: "legacy-fail", token: "legacy_granted" },
	]) {
		test(
			`${fixture}: the gate fails naming ${token}`,
			() => {
				const run = runGate(fixture);
				expect(run.exitCode, run.stderr).toBe(1);
				expect(run.report?.verdict).toBe("fail");
				expect(run.report?.reason).toContain(token);
			},
			TIMEOUT,
		);
	}
});

// Mutation reproductions against accept-pass: the wrong outcomes the
// deleted browser suite's rewrite cases caught, now observed through the
// production gate.
describe("production gate: accept-pass mutation reproductions", () => {
	test(
		"an accept that queues a default instead of an update fails the accept case",
		() => {
			const run = runGate("accept-pass", (html) =>
				html.replace(
					"    apply(signals(OFFERED));",
					"    gtag('consent', 'default', signals(OFFERED)); load();",
				),
			);
			expect(run.exitCode, run.stderr).toBe(1);
			expect(run.report?.reason).toContain("accept");
		},
		TIMEOUT,
	);

	test(
		"a banner left visible after a stored accept fails the accept_saved case",
		() => {
			const run = runGate("accept-pass", (html) =>
				html.replace(
					"    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(false);",
					"    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(true);",
				),
			);
			expect(run.exitCode, run.stderr).toBe(1);
			expect(run.report?.reason).toContain("accept_saved");
		},
		TIMEOUT,
	);

	test(
		"accept-pass wires reject through data-consent-reject with no advisory",
		() => {
			const run = runGate("accept-pass");
			expect(run.exitCode, run.stderr).toBe(0);
			expect(run.stderr).not.toContain("lacks data-consent-reject marker");
		},
		TIMEOUT,
	);
});

// ads-off fixtures through the production gate: the accept must queue an
// analytics-only update; a fixture granting ad signals without ad_signals
// true fails.
describe("production gate: ads-off consent cases", () => {
	test(
		"adsoff-pass: accept queues an analytics-only update and the walk passes",
		() => {
			const run = runGate("adsoff-pass");
			expect(run.exitCode, run.stderr).toBe(0);
			expect(run.report?.verdict).toBe("pass");
		},
		TIMEOUT,
	);

	test(
		"adsoff-pass with an update renamed to default fails the accept case",
		() => {
			const run = runGate("adsoff-pass", (html) =>
				html.replace(
					"gtag('consent', 'update', {",
					"gtag('consent', 'default', {",
				),
			);
			expect(run.exitCode, run.stderr).toBe(1);
			expect(run.report?.reason).toContain("accept");
		},
		TIMEOUT,
	);

	test(
		"adsoff-pass: the installed banner carries no reject marker and no advisory",
		() => {
			const html = readFileSync(
				path.join(FIXTURE_ROOT, "adsoff-pass", "dist", "index.html"),
				"utf8",
			);
			expect(html).not.toContain("data-consent-reject");
			const run = runGate("adsoff-pass");
			expect(run.stderr).not.toContain("lacks data-consent-reject marker");
		},
		TIMEOUT,
	);
});

// mode none + granted default through the production gate: the emitted
// default must grant the offered scope.
describe("production gate: mode-none default scope", () => {
	test(
		"mode-none-ads-granted-pass: the default grants all four signals",
		() => {
			const run = runGate("mode-none-ads-granted-pass");
			expect(run.exitCode, run.stderr).toBe(0);
			expect(run.report?.verdict).toBe("pass");
		},
		TIMEOUT,
	);

	test(
		"mode-none-ads-denied-fail: under-granting fails the default case",
		() => {
			const run = runGate("mode-none-ads-denied-fail");
			expect(run.exitCode, run.stderr).toBe(1);
			expect(run.report?.reason).toContain(
				"SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default",
			);
		},
		TIMEOUT,
	);

	test(
		"adsoff-granted-fail: over-granting without ad_signals fails the default case",
		() => {
			const run = runGate("adsoff-granted-fail");
			expect(run.exitCode, run.stderr).toBe(1);
			expect(run.report?.reason).toContain(
				"SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default",
			);
		},
		TIMEOUT,
	);
});

// external_cmp through the production gate: a document-registered bridge
// never receives a window dispatch, so the gate refuses it even when the
// provider loads on first paint.
describe("production gate: external_cmp bridge contract", () => {
	test(
		"the document-bridge fail fixture is refused naming the bridge",
		() => {
			const fixturePath = path.join(
				HERE,
				"..",
				"scripts",
				"fixtures",
				"script-execution-gate",
				"external-cmp-document-listener-fail",
			);
			const scratch = mkdtempSync(path.join(os.tmpdir(), "cas-cmp-"));
			scratchRoots.push(scratch);
			const projectDir = path.join(scratch, "cmp");
			cpSync(fixturePath, projectDir, { recursive: true });
			const portPath = path.join(scratch, "vm-port.json");
			const proc = spawnSync(
				process.execPath,
				[
					VERIFY_SCRIPT,
					projectDir,
					"--analytics-config-path",
					path.join(projectDir, "analytics-config.yaml"),
					"--dist-root",
					path.join(projectDir, "dist"),
				],
				{
					encoding: "utf8",
					env: {
						...process.env,
						PATH: `${BIN_ROOT}:${process.env.PATH}`,
						VM_ADAPTER_PORT_PATH: portPath,
					},
					timeout: 60_000,
				},
			);
			const reportPath = path.join(projectDir, REPORT_NAME);
			const report = existsSync(reportPath)
				? (JSON.parse(readFileSync(reportPath, "utf8")) as {
						verdict?: string;
						reason?: string;
					})
				: null;
			expect(proc.status, proc.stderr ?? "").toBe(1);
			expect(report?.reason).toContain("bridge");
		},
		TIMEOUT,
	);
});
