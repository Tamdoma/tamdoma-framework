#!/usr/bin/env bun

/**
 * Renderer sweep gate: decides whether the frozen renderer version sweep
 * (test/record-expectations.ts) runs in merge verify (plan decisions D1, D2,
 * D3, D5). Self-contained on purpose — one file, node builtins plus the
 * repo's typescript dependency only — because verify-root-collapse later
 * moves it unchanged.
 *
 * Decision (computeSweepTrigger):
 *   1. Runtime trigger, independent of base state: any renderers/<v>/
 *      runtimes.json missing the Bun version from its bun[] array runs the
 *      sweep; an unreadable or unparseable runtimes.json fails closed as
 *      runtimes-unreadable:<version>.
 *   2. Diff triggers, evaluated only when no runtime trigger fired: base
 *      unset -> base-unset; the git diff failing -> diff-failed; otherwise
 *      each changed path under renderers/, under the renderer-expectations
 *      fixtures dir, or in the import closure of record-expectations.ts
 *      (the entry itself counts) runs the sweep.
 *   Scan notes never trigger: they are diagnostics for unresolvable dynamic
 *   imports and unreadable/unparseable closure files.
 *
 * CLI contract:
 *   skip: exactly one stdout line `renderer-sweep: skip (base <base|unset>)`,
 *         exit 0.
 *   run:  stdout line `renderer-sweep: run (base <base|unset>): <triggers>`,
 *         then spawns `bun <repoRoot>/.../test/record-expectations.ts` with
 *         inherited stdio and exits with the child's exit code.
 *   notes: stderr, one `renderer-sweep: note <text>` line each.
 *   --bun <version> overrides the Bun version the runtime check compares.
 *         Decision-only: the sweep child always runs on the real Bun; the
 *         flag exists so proofs can inject a missing-runtime decision.
 *   Base comes from AKROGON_BASE; unset or empty means no diff base.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SKILL_REL = ".claude/skills/dev-render-satellite";
const RENDERERS_REL = `${SKILL_REL}/renderers`;
const EXPECTATIONS_REL = `${SKILL_REL}/test/fixtures/renderer-expectations`;
const ENTRY_REL = `${SKILL_REL}/test/record-expectations.ts`;
const RENDERERS_PREFIX = `${RENDERERS_REL}/`;
const EXPECTATIONS_PREFIX = `${EXPECTATIONS_REL}/`;

export interface SweepTriggerOptions {
	repoRoot: string;
	base: string | null;
	bunVersion: string;
}

export interface SweepTriggerResult {
	run: boolean;
	base: string | null;
	triggers: string[];
	scanNotes: string[];
}

/** Probe order for specifier resolution: exact path, extensions, index files. */
const PROBE_SUFFIXES = [
	"",
	".ts",
	".tsx",
	".js",
	".mjs",
	".json",
	"/index.ts",
	"/index.js",
];

/** First existing file at <basePath> plus the probe suffixes, or null. */
function probeFile(basePath: string): string | null {
	for (const suffix of PROBE_SUFFIXES) {
		const candidate = basePath + suffix;
		if (existsSync(candidate) && statSync(candidate).isFile())
			return candidate;
	}
	return null;
}

/** True when absPath is repoRoot itself or lives underneath it. */
function insideRoot(repoRoot: string, absPath: string): boolean {
	return absPath === repoRoot || absPath.startsWith(repoRoot + sep);
}

/** Repo-relative posix path of an absolute path inside repoRoot, or null. */
function repoRel(repoRoot: string, absPath: string): string | null {
	const rel = relative(repoRoot, absPath);
	if (rel === "" || rel.startsWith("..")) return null;
	return rel.split(sep).join("/");
}

function scriptKindFor(file: string): ts.ScriptKind {
	if (file.endsWith(".js") || file.endsWith(".mjs")) return ts.ScriptKind.JS;
	if (file.endsWith(".jsx")) return ts.ScriptKind.JSX;
	if (file.endsWith(".tsx")) return ts.ScriptKind.TSX;
	return ts.ScriptKind.TS;
}

/** True for a `join(...)` callee: bare identifier or property access. */
function isJoinCallee(expression: ts.Expression): boolean {
	if (ts.isIdentifier(expression)) return expression.text === "join";
	if (ts.isPropertyAccessExpression(expression))
		return expression.name.text === "join";
	return false;
}

/** Literal string arguments of a call, concatenated with `/`, or null when none. */
function literalTailOf(call: ts.CallExpression): string | null {
	const literals: string[] = [];
	for (const arg of call.arguments) {
		if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))
			literals.push(arg.text);
	}
	return literals.length === 0 ? null : literals.join("/");
}

/**
 * Import closure of the sweep entry, as repo-relative posix paths. The entry
 * itself is a member. Scan notes record the files whose edges are unknown
 * (unreadable, unparseable) and dynamic imports with non-literal arguments;
 * neither triggers anything.
 */
function scanClosure(repoRoot: string, scanNotes: string[]): Set<string> {
	const closure = new Set<string>();
	const queue: string[] = [join(repoRoot, ENTRY_REL)];
	while (queue.length > 0) {
		const file = queue.shift() as string;
		const rel = repoRel(repoRoot, file);
		if (rel === null || closure.has(rel)) continue;
		closure.add(rel);

		const enqueue = (hit: string): void => {
			const hitRel = repoRel(repoRoot, hit);
			if (hitRel !== null && !closure.has(hitRel)) queue.push(hit);
		};

		const addRelativeSpecifier = (specifier: string): void => {
			if (!specifier.startsWith("./") && !specifier.startsWith("../"))
				return;
			const hit = probeFile(resolve(dirname(file), specifier));
			if (hit !== null) enqueue(hit);
		};

		const addJoinTail = (tail: string): void => {
			// Probe <repoRoot>/<tail> first, then the importing file's
			// directory and each ancestor up to repoRoot: this resolves the
			// live forms join(REPO, ...), join(SKILL_DIR, ...) and
			// join(realRepo, ...) without evaluating the variable segments.
			const direct = probeFile(join(repoRoot, tail));
			if (direct !== null) {
				enqueue(direct);
				return;
			}
			let dir = dirname(file);
			while (insideRoot(repoRoot, dir)) {
				const hit = probeFile(join(dir, tail));
				if (hit !== null) {
					enqueue(hit);
					return;
				}
				if (dir === repoRoot) break;
				dir = dirname(dir);
			}
		};

		let source: string;
		try {
			source = readFileSync(file, "utf8");
		} catch {
			scanNotes.push(`closure file ${rel} unreadable: edges unknown`);
			continue;
		}
		if (file.endsWith(".json")) continue;

		const parsed = ts.createSourceFile(
			file,
			source,
			ts.ScriptTarget.ES2022,
			true,
			scriptKindFor(file),
		);
		const parseErrors =
			(
				parsed as ts.SourceFile & { parseDiagnostics?: ts.Diagnostic[] }
			).parseDiagnostics ?? [];
		if (parseErrors.length > 0) {
			scanNotes.push(`closure file ${rel} unparseable: edges unknown`);
			continue;
		}

		const visit = (node: ts.Node): void => {
			if (
				ts.isImportDeclaration(node) &&
				ts.isStringLiteral(node.moduleSpecifier)
			) {
				addRelativeSpecifier(node.moduleSpecifier.text);
			}
			if (
				ts.isExportDeclaration(node) &&
				node.moduleSpecifier !== undefined &&
				ts.isStringLiteral(node.moduleSpecifier)
			) {
				addRelativeSpecifier(node.moduleSpecifier.text);
			}
			if (ts.isCallExpression(node)) {
				const expression = node.expression;
				const firstArg = node.arguments[0];
				if (
					ts.isIdentifier(expression) &&
					expression.text === "require" &&
					firstArg !== undefined &&
					ts.isStringLiteral(firstArg)
				) {
					addRelativeSpecifier(firstArg.text);
				} else if (expression.kind === ts.SyntaxKind.ImportKeyword) {
					if (
						firstArg !== undefined &&
						(ts.isStringLiteral(firstArg) ||
							ts.isNoSubstitutionTemplateLiteral(firstArg))
					) {
						addRelativeSpecifier(firstArg.text);
					} else if (
						firstArg !== undefined &&
						ts.isCallExpression(firstArg) &&
						isJoinCallee(firstArg.expression)
					) {
						const tail = literalTailOf(firstArg);
						if (tail === null) {
							scanNotes.push(
								`dynamic import join() with non-literal arguments in ${rel}: no closure edge`,
							);
						} else {
							addJoinTail(tail);
						}
					} else {
						scanNotes.push(
							`dynamic import with non-literal argument in ${rel}: no closure edge`,
						);
					}
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(parsed);
	}
	return closure;
}

/** Renderer versions whose runtimes.json misses bunVersion; unreadable files
 * fail closed as their own triggers appended to triggers. */
function missingRuntimeVersions(
	repoRoot: string,
	bunVersion: string,
	triggers: string[],
): string[] {
	const renderersDir = join(repoRoot, RENDERERS_REL);
	const missing: string[] = [];
	for (const entry of readdirSync(renderersDir, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;
		const runtimesPath = join(renderersDir, entry.name, "runtimes.json");
		if (!existsSync(runtimesPath)) continue;
		let parsed: unknown;
		try {
			parsed = JSON.parse(readFileSync(runtimesPath, "utf8"));
		} catch {
			triggers.push(`runtimes-unreadable:${entry.name}`);
			continue;
		}
		const bun = (parsed as { bun?: unknown }).bun;
		if (
			!Array.isArray(bun) ||
			bun.some((version) => typeof version !== "string")
		) {
			triggers.push(`runtimes-unreadable:${entry.name}`);
			continue;
		}
		if (!(bun as string[]).includes(bunVersion)) missing.push(entry.name);
	}
	return missing.sort();
}

/**
 * Decide whether the renderer sweep runs. `run` is true iff triggers is
 * non-empty; base is echoed back normalized (null when unset/empty) so the
 * CLI prints exactly what decided.
 */
export function computeSweepTrigger(
	options: SweepTriggerOptions,
): SweepTriggerResult {
	const repoRoot = options.repoRoot;
	const base =
		options.base === null || options.base.trim() === ""
			? null
			: options.base;
	const triggers: string[] = [];
	const scanNotes: string[] = [];

	const missing = missingRuntimeVersions(
		repoRoot,
		options.bunVersion,
		triggers,
	);
	if (missing.length > 0)
		triggers.push(
			`runtime-missing-bun-${options.bunVersion}:${missing.join("+")}`,
		);

	if (triggers.length === 0) {
		if (base === null) {
			triggers.push("base-unset");
		} else {
			const diff = spawnSync(
				"git",
				["-C", repoRoot, "diff", "--name-only", base, "HEAD"],
				// spawnSync's 1 MB default maxBuffer kills the child on large
				// diffs (ENOBUFS), which would misread as diff-failed.
				{ encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
			);
			if (diff.error !== undefined || diff.status !== 0) {
				triggers.push("diff-failed");
			} else {
				const changed = diff.stdout
					.split("\n")
					.filter((line) => line.trim() !== "");
				const candidates: string[] = [];
				for (const changedPath of changed) {
					if (changedPath.startsWith(RENDERERS_PREFIX)) {
						triggers.push(
							`renderers/${changedPath.slice(RENDERERS_PREFIX.length)}`,
						);
					} else if (changedPath.startsWith(EXPECTATIONS_PREFIX)) {
						triggers.push(
							`expectation-file/${changedPath.slice(EXPECTATIONS_PREFIX.length)}`,
						);
					} else {
						candidates.push(changedPath);
					}
				}
				if (candidates.length > 0) {
					const closure = scanClosure(repoRoot, scanNotes);
					for (const changedPath of candidates) {
						if (closure.has(changedPath))
							triggers.push(`closure/${changedPath}`);
					}
				}
			}
		}
	}

	return { run: triggers.length > 0, base, triggers, scanNotes };
}

function main(): number {
	const argv = process.argv.slice(2);
	const bunFlagIndex = argv.indexOf("--bun");
	if (bunFlagIndex >= 0 && argv[bunFlagIndex + 1] === undefined)
		throw new Error("--bun requires a version value");
	const bunVersion =
		bunFlagIndex >= 0 ? (argv[bunFlagIndex + 1] as string) : Bun.version;
	const baseEnv = process.env.AKROGON_BASE;
	const repoRoot = resolve(
		dirname(fileURLToPath(import.meta.url)),
		"..",
		"..",
		"..",
		"..",
	);

	const result = computeSweepTrigger({
		repoRoot,
		base: baseEnv ?? null,
		bunVersion,
	});
	for (const note of result.scanNotes)
		console.error(`renderer-sweep: note ${note}`);
	const baseLabel = result.base ?? "unset";
	if (!result.run) {
		console.log(`renderer-sweep: skip (base ${baseLabel})`);
		return 0;
	}
	console.log(
		`renderer-sweep: run (base ${baseLabel}): ${result.triggers.join(", ")}`,
	);
	const child = spawnSync(
		"bun",
		[join(repoRoot, ENTRY_REL)],
		{ stdio: "inherit" },
	);
	if (child.error !== undefined) throw child.error;
	return child.status ?? 1;
}

if (import.meta.main) {
	try {
		process.exitCode = main();
	} catch (error) {
		console.error(`[FAIL] ${(error as Error).message}`);
		process.exitCode = 1;
	}
}
