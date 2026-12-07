/**
 * Consent ad-signals suite — production consent boundary
 * (cut-heavy-astro-deploy, review F7). The first in-process rewrite walked
 * its own reimplementation of the consent cases; the adapter rewrite spawned
 * the production gate but built a new daemon/HTTP proof dispatcher inside
 * the test tree. This suite drives scripts/lib/consent-verification.js —
 * the production consent decision boundary the gate itself consumes — with
 * an in-process page double implementing the walk's host interface in this
 * file. The double is a node:vm page runtime: it executes each fixture's
 * real inline consent script verbatim and evaluates the production
 * expression constants, while every decision (shape, ordered cases,
 * expectations, outcome interpretation) is the library's. No browser boots,
 * no consent decision is reimplemented here.
 */

import { afterAll, describe, expect, test } from "bun:test";
import {
	cpSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const { consentVerificationShape, runConsentWalk } =
	require("../scripts/lib/consent-verification.js") as {
		consentVerificationShape: (consent: {
			mode: string;
			default: string;
			ad_signals?: boolean;
		}) => {
			denyFirst: boolean;
			adsOnConsent: boolean;
			grantedDefault: boolean;
			grantedDefaultMerged: Record<string, string>;
			grantStep: string;
		};
		runConsentWalk: (
			consent: Record<string, unknown>,
			shape: Record<string, unknown>,
			host: {
				evaluate: (
					expression: string,
				) => Promise<{ status: number; stdout: string; stderr: string }>;
				navigate: () => Promise<null>;
				computePolls: () => Promise<{
					checks: { containerGlobal: boolean; loaderRequest: boolean };
					pollError: string | null;
				}>;
			},
			analyticsConfigPath: string,
		) => Promise<{
			ok: boolean;
			reason?: string;
			message?: string;
			report?: { grant?: unknown; cases?: string[]; coverage?: string };
			hostExit?: unknown;
		}>;
	};

const HERE: string = import.meta.dir;
const FIXTURE_ROOT: string = path.join(HERE, "consent-ad-signals");
const CMP_FIXTURE: string = path.join(
	HERE,
	"..",
	"scripts",
	"fixtures",
	"script-execution-gate",
	"external-cmp-document-listener-fail",
);
const scratchRoots: string[] = [];

afterAll(() => {
	for (const root of scratchRoots) {
		rmSync(root, { recursive: true, force: true });
	}
});

// ---------------------------------------------------------------------------
// The in-process page double. Only host IO lives here: a vm context carrying
// the page's real scripts, persistent localStorage across navigations,
// window/document listener separation, DOM marker clicks, banner visibility
// through getClientRects, and dynamically injected scripts draining after
// every eval. Nothing below decides a consent outcome.
// ---------------------------------------------------------------------------

function extractInlineScripts(html: string): string[] {
	const scripts: string[] = [];
	const pattern = /<script>([\s\S]*?)<\/script>/g;
	for (;;) {
		const match = pattern.exec(html);
		if (match === null) break;
		scripts.push(match[1] ?? "");
	}
	return scripts;
}

function extractExternalScripts(html: string): string[] {
	const srcs: string[] = [];
	const pattern = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
	for (;;) {
		const match = pattern.exec(html);
		if (match === null) break;
		srcs.push(match[1] ?? "");
	}
	return srcs;
}

interface VmPage {
	evaluate: (expression: string) => {
		status: number;
		stdout: string;
		stderr: string;
	};
	navigate: () => Promise<null>;
	networkLog: string[];
}

function readScriptSource(src: string, distRoot: string): string | null {
	// Fixture pages reference same-origin paths only; the gate's own dist
	// server maps them under dist root and so does the double.
	const pathname = src.split("?")[0] ?? "";
	const filePath = path.join(distRoot, pathname.replace(/^\/+/, ""));
	try {
		return readFileSync(filePath, "utf8");
	} catch {
		return null;
	}
}

function createVmPage(distRoot: string, entryFile: string): VmPage {
	const storage = new Map<string, string>();
	const page = {
		networkLog: [] as string[],
		context: null,
		documentListeners: {},
		windowListeners: {},
		banner: null,
		pendingScripts: [] as string[],
	} as VmPage & {
		context: vm.Context | null;
		documentListeners: Record<
			string,
			Array<(event: Record<string, unknown>) => void>
		>;
		windowListeners: Record<
			string,
			Array<(event: { type: string; detail?: unknown }) => void>
		>;
		banner: {
			style: { display: string };
			removed: boolean;
			remove: () => void;
		} | null;
		pendingScripts: string[];
	};

	const runScript = (body: string, filename: string): void => {
		if (page.context === null) return;
		try {
			vm.runInContext(body, page.context, { filename });
		} catch {
			// a loader that fails to parse or run dies silently, as in a browser
		}
	};

	const drainPending = (): void => {
		const pending = page.pendingScripts.splice(0);
		for (const src of pending) {
			const body = readScriptSource(src, distRoot);
			if (body !== null) {
				page.networkLog.push(src);
				runScript(body, src);
			}
		}
	};

	const buildContext = (html: string): void => {
		page.pendingScripts = [];
		const dataLayer: unknown[] = [];
		const hasMarker = (marker: string): boolean => html.includes(marker);

		class ElementShim {
			selector: string;
			constructor(selector: string) {
				this.selector = selector;
			}
			closest(selector: string): ElementShim | null {
				return this.selector === selector ? this : null;
			}
		}

		const makeBannerControl = (selector: string) => ({
			click() {
				for (const fn of page.documentListeners.click ?? []) {
					fn({ target: new ElementShim(selector) });
				}
			},
			getClientRects() {
				return page.banner !== null &&
					page.banner.style.display !== "none" &&
					!page.banner.removed
					? [1]
					: [];
			},
		});

		page.banner = hasMarker('id="consent-banner"')
			? {
					style: { display: "" },
					removed: false,
					remove() {
						this.removed = true;
						this.style.display = "none";
					},
				}
			: null;

		const acceptControl = hasMarker("data-consent-accept")
			? makeBannerControl("[data-consent-accept]")
			: null;
		const rejectControl = hasMarker("data-consent-reject")
			? makeBannerControl("[data-consent-reject]")
			: null;

		const documentShim = {
			addEventListener(
				type: string,
				fn: (event: Record<string, unknown>) => void,
			) {
				const listeners = page.documentListeners[type] ?? [];
				page.documentListeners[type] = listeners;
				listeners.push(fn);
			},
			getElementById(id: string) {
				return id === "consent-banner" ? page.banner : null;
			},
			querySelector(selector: string) {
				if (selector === "[data-consent-accept]") return acceptControl;
				if (selector === "[data-consent-reject]") return rejectControl;
				return null;
			},
			createElement(tag: string) {
				return { tagName: tag, src: "", async: false };
			},
			head: {
				appendChild(element: { src?: string }) {
					if (
						element &&
						typeof element.src === "string" &&
						element.src !== ""
					) {
						page.pendingScripts.push(element.src);
					}
				},
			},
		};

		class CustomEventShim {
			type: string;
			detail: unknown;
			constructor(type: string, init?: { detail?: unknown }) {
				this.type = type;
				this.detail = init?.detail;
			}
		}

		const sandbox: Record<string, unknown> = {
			document: documentShim,
			localStorage: {
				getItem: (key: string) => (storage.has(key) ? storage.get(key) : null),
				setItem: (key: string, value: unknown) =>
					storage.set(key, String(value)),
				removeItem: (key: string) => storage.delete(key),
			},
			Element: ElementShim,
			CustomEvent: CustomEventShim,
			dataLayer,
			console,
		};
		sandbox.window = sandbox;
		(
			sandbox as { addEventListener: (type: string, fn: never) => void }
		).addEventListener = (type: string, fn: never) => {
			const listeners = page.windowListeners[type] ?? [];
			page.windowListeners[type] = listeners;
			listeners.push(fn as (event: { type: string }) => void);
		};
		(
			sandbox as { dispatchEvent: (event: { type: string }) => boolean }
		).dispatchEvent = (event: { type: string }) => {
			// Browser semantics: dispatching on window reaches only window
			// listeners; a document-registered bridge never fires.
			for (const fn of page.windowListeners[event.type] ?? []) fn(event);
			return true;
		};
		page.context = vm.createContext(sandbox);
	};

	page.navigate = async (): Promise<null> => {
		const html = readFileSync(path.join(distRoot, entryFile), "utf8");
		page.documentListeners = {};
		page.windowListeners = {};
		buildContext(html);
		// Inline scripts run in order during parse; external scripts execute as
		// they arrive, then DOMContentLoaded, matching parser-inserted order.
		for (const script of extractInlineScripts(html)) {
			runScript(script, "page-inline.js");
		}
		for (const src of extractExternalScripts(html)) {
			const body = readScriptSource(src, distRoot);
			if (body !== null) {
				page.networkLog.push(src);
				runScript(body, src);
			}
		}
		drainPending();
		for (const fn of page.documentListeners.DOMContentLoaded ?? []) fn({});
		drainPending();
		return null;
	};

	page.evaluate = (
		expression: string,
	): { status: number; stdout: string; stderr: string } => {
		if (page.context === null)
			return { status: 1, stdout: "", stderr: "eval before navigate" };
		try {
			const result = vm.runInContext(expression, page.context, {
				filename: "gate-eval.js",
			}) as unknown;
			drainPending();
			if (result === undefined) return { status: 0, stdout: "", stderr: "" };
			if (typeof result === "string")
				return { status: 0, stdout: result, stderr: "" };
			return { status: 0, stdout: JSON.stringify(result) ?? "", stderr: "" };
		} catch (error) {
			return {
				status: 1,
				stdout: "",
				stderr: String(error instanceof Error ? error.message : error),
			};
		}
	};

	return page;
}

// ---------------------------------------------------------------------------
// Fixture driving: copy the fixture into scratch (page rewrites never touch
// the source tree), read its config, drive the production walk.
// ---------------------------------------------------------------------------

interface ConsentRun {
	ok: boolean;
	reason?: string;
	message?: string;
	cases?: string[];
	grant?: unknown;
	coverage?: string;
	shapeAdsOnConsent: boolean;
	shapeDenyFirst: boolean;
	shapeGrantedDefault: boolean;
}

function readConsentConfig(projectDir: string): {
	mode: string;
	default: string;
	ad_signals?: boolean;
} {
	const content = readFileSync(
		path.join(projectDir, "analytics-config.yaml"),
		"utf8",
	);
	// The consent fixtures carry a flat privacy.consent block; reading it with
	// a minimal indented-block parse keeps the harness free of a yaml runtime
	// it does not need — the config's own consumer is never under test here.
	const consentBlock = /consent:\n((?:\s{4,}.+\n?)+)/.exec(content)?.[1] ?? "";
	const readScalar = (key: string): string | undefined =>
		new RegExp(`^\\s+${key}:\\s*(\\S+)`, "m").exec(consentBlock)?.[1];
	return {
		mode: readScalar("mode") ?? "",
		default: readScalar("default") ?? "",
		ad_signals: readScalar("ad_signals") === "true",
	};
}

async function runConsentFixture(
	fixturePath: string,
	rewritePage: (html: string) => string = (html) => html,
): Promise<ConsentRun> {
	const name: string = path.basename(fixturePath);
	const scratch = mkdtempSync(path.join(os.tmpdir(), `cas-${name}-`));
	scratchRoots.push(scratch);
	const projectDir = path.join(scratch, name);
	cpSync(fixturePath, projectDir, { recursive: true });
	const distRoot = path.join(projectDir, "dist");
	const pagePath: string = path.join(distRoot, "index.html");
	writeFileSync(pagePath, rewritePage(readFileSync(pagePath, "utf8")));

	const consent = readConsentConfig(projectDir);
	const shape = consentVerificationShape(consent);
	const page = createVmPage(distRoot, "index.html");
	const host = {
		evaluate: async (expression: string) => page.evaluate(expression),
		navigate: async () => page.navigate(),
		computePolls: async () => {
			// The provider polls are host IO: the container global exists when
			// the page's scripts installed it, and the loader request exists
			// when a script with the fixture's id was injected and executed.
			const globalResult = page.evaluate("typeof window.gtag === 'function'");
			return {
				checks: {
					containerGlobal: globalResult.stdout.trim() === "true",
					loaderRequest: page.networkLog.some(
						(entry) =>
							entry.includes("gtag/js") && entry.includes("id=G-LOCAL01"),
					),
				},
				pollError: null,
			};
		},
	};

	// The production gate navigates to the entry page before any consent
	// step, so the walk's first eval always meets a loaded page.
	await page.navigate();
	const walk = await runConsentWalk(
		consent as unknown as Record<string, unknown>,
		shape as unknown as Record<string, unknown>,
		host,
		path.join(projectDir, "analytics-config.yaml"),
	);
	if (walk.hostExit !== undefined)
		throw new Error("unexpected host exit from the in-process host");
	return {
		ok: walk.ok,
		reason: walk.reason,
		message: walk.message,
		cases: walk.report?.cases,
		grant: walk.report?.grant,
		coverage: walk.report?.coverage,
		shapeAdsOnConsent: shape.adsOnConsent,
		shapeDenyFirst: shape.denyFirst,
		shapeGrantedDefault: shape.grantedDefault,
	};
}

function fixturePath(name: string): string {
	return path.resolve(FIXTURE_ROOT, name);
}

const TIMEOUT = 10000;

// The production boundary's ordered simple_banner consent cases on ads-on
// fixtures: the pass fixture completes the whole walk; each *-fail fixture
// is red at the case its name carries. Same rows as the deleted browser
// suite, driven through lib/consent-verification.js.
describe("production consent boundary: ads-on ordered consent cases", () => {
	test(
		"accept-pass: the full ordered walk passes",
		async () => {
			const run = await runConsentFixture(fixturePath("accept-pass"));
			expect(run.shapeAdsOnConsent).toBe(true);
			expect(run.ok, run.message).toBe(true);
			expect(run.cases).toEqual([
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
			`${fixture}: the walk fails naming ${token}`,
			async () => {
				const run = await runConsentFixture(fixturePath(fixture));
				expect(run.shapeAdsOnConsent).toBe(true);
				expect(run.ok).toBe(false);
				expect(run.reason).toContain(token);
			},
			TIMEOUT,
		);
	}
});

// Mutation reproductions against accept-pass: the wrong outcomes the
// deleted browser suite's rewrite cases caught, now observed through the
// production boundary.
describe("production consent boundary: accept-pass mutation reproductions", () => {
	test(
		"an accept that queues a default instead of an update fails the accept case",
		async () => {
			const run = await runConsentFixture(fixturePath("accept-pass"), (html) =>
				html.replace(
					"    apply(signals(OFFERED));",
					"    gtag('consent', 'default', signals(OFFERED)); load();",
				),
			);
			expect(run.ok).toBe(false);
			expect(run.reason).toContain("accept");
		},
		TIMEOUT,
	);

	test(
		"a banner left visible after a stored accept fails the accept_saved case",
		async () => {
			const run = await runConsentFixture(fixturePath("accept-pass"), (html) =>
				html.replace(
					"    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(false);",
					"    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(true);",
				),
			);
			expect(run.ok).toBe(false);
			expect(run.reason).toContain("accept_saved");
		},
		TIMEOUT,
	);

	test("accept-pass wires reject through data-consent-reject", async () => {
		const run = await runConsentFixture(fixturePath("accept-pass"));
		expect(run.ok, run.message).toBe(true);
	});
});

// ads-off fixtures through the production boundary: the accept must queue
// an analytics-only update; a fixture granting ad signals without
// ad_signals true fails.
describe("production consent boundary: ads-off consent cases", () => {
	test(
		"adsoff-pass: accept queues an analytics-only update and the walk passes",
		async () => {
			const run = await runConsentFixture(fixturePath("adsoff-pass"));
			expect(run.shapeDenyFirst).toBe(true);
			expect(run.shapeAdsOnConsent).toBe(false);
			expect(run.ok, run.message).toBe(true);
		},
		TIMEOUT,
	);

	test(
		"adsoff-pass with an update renamed to default fails the accept case",
		async () => {
			const run = await runConsentFixture(fixturePath("adsoff-pass"), (html) =>
				html.replace(
					"gtag('consent', 'update', {",
					"gtag('consent', 'default', {",
				),
			);
			expect(run.ok).toBe(false);
			expect(run.reason).toContain("accept");
		},
		TIMEOUT,
	);

	test(
		"adsoff-pass: the installed banner carries no reject marker",
		() => {
			const html = readFileSync(
				path.join(FIXTURE_ROOT, "adsoff-pass", "dist", "index.html"),
				"utf8",
			);
			expect(html).not.toContain("data-consent-reject");
		},
		TIMEOUT,
	);
});

// mode none + granted default through the production boundary: the emitted
// default must grant the offered scope.
describe("production consent boundary: mode-none default scope", () => {
	test(
		"mode-none-ads-granted-pass: the default grants all four signals",
		async () => {
			const run = await runConsentFixture(
				fixturePath("mode-none-ads-granted-pass"),
			);
			expect(run.shapeGrantedDefault).toBe(true);
			expect(run.ok, run.message).toBe(true);
		},
		TIMEOUT,
	);

	test(
		"mode-none-ads-denied-fail: under-granting fails the default case",
		async () => {
			const run = await runConsentFixture(
				fixturePath("mode-none-ads-denied-fail"),
			);
			expect(run.shapeGrantedDefault).toBe(true);
			expect(run.ok).toBe(false);
			expect(run.reason).toContain(
				"SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default",
			);
		},
		TIMEOUT,
	);

	test(
		"adsoff-granted-fail: over-granting without ad_signals fails the default case",
		async () => {
			const run = await runConsentFixture(fixturePath("adsoff-granted-fail"));
			expect(run.ok).toBe(false);
			expect(run.reason).toContain(
				"SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default",
			);
		},
		TIMEOUT,
	);
});

// external_cmp through the production boundary: a document-registered
// bridge never receives a window dispatch, so the walk refuses it even when
// the provider loads on first paint.
describe("production consent boundary: external_cmp bridge contract", () => {
	test(
		"the document-bridge fail fixture is refused naming the bridge",
		async () => {
			const run = await runConsentFixture(CMP_FIXTURE);
			expect(run.shapeDenyFirst).toBe(true);
			expect(run.ok).toBe(false);
			expect(run.reason).toContain("bridge");
		},
		TIMEOUT,
	);
});
