# Position

The synthesized planning decision (D1–D5) is execution-ready; nothing in it needs re-litigation. What implementation planning must fix is the seam layout — exactly which behavior lives in the connector's pure core, which in its thin CLI, and which stays as skill prose — plus the concrete mechanics the planning brief deliberately left open: how the base ref is discovered, how absent-vs-present tree states are read without error-shaped control flow, how the tsconfig class avoids lossy JSONC re-serialization, and how the lockfile commands become fixture-assertable.

My position on each:

1. **One connector file, pure core dominant.** `run-root-artifact-merge.ts` mirrors `run-delta-scan.ts` exactly: exported pure functions plus an `import.meta.main` CLI block, no second module (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`). The pure core takes fully-materialized inputs (three tree snapshots per protected path as discriminated `{ kind: "present", text } | { kind: "absent" }` states) and returns a complete **resolution plan**: per-file outcome, bytes to write, commands to request, collisions. The CLI's only jobs are ref plumbing, tree reads, plan execution (writes + lockfile commands), and printing the typed JSON result. Fixtures then drive the entire ownership law without a git tree, the same way `classifyDelta` is driven with injected path lists (`.claude/skills/admin-factory-update/test/run-fixtures.ts`).
2. **Base discovery lives in the CLI, absence is a value.** Base ref = `git merge-base <pre_merge_sha> <upstream_sha>`; a non-zero exit with empty output (unrelated histories, first merge) maps to the no-base fallback as a plain `base: null` input to the pure core — the fallback is data, not a code path guarded by try/catch. Tree reads use `git ls-tree <ref> -- <path>` to decide present/absent deterministically, then `git show <ref>:<path>` only for present entries, all via `execFileSync` argument arrays as `run-delta-scan.ts` already does.
3. **Lockfile regeneration is part of the connector's plan, executed by the CLI.** The pure core emits the two regeneration commands as data (`{ argv: ["bun", "install", "--lockfile-only", "--ignore-scripts"] }`, npm equivalent); the CLI executes them with the retry-once-then-raise rule. This keeps the D4 typed result complete (lockfiles genuinely carry `action: "regenerated"` from the same result object) and makes the "both lockfile commands requested; no lifecycle scripts executed" fixture a pure assertion on the plan, with no subprocess in the fixture run.
4. **tsconfig class: parse for equality, never re-serialize.** The three tsconfigs are compared semantically — `ts.parseConfigFileTextToJson` from the installed `typescript` devDependency (`package.json` `devDependencies.typescript`) — so formatting-only churn doesn't read as change, but every write outcome is a byte-preserving side selection: keep local bytes or take upstream bytes. JSONC comments and trailing commas cannot round-trip through a re-serializer; the provenance class never needs one because its outcomes are always whole-file side picks or halts.
5. **Manifest serialization is the only serializer.** One `serializeManifest` function implements D3's deterministic order (upstream key order first, consumer-only keys appended in local order, two-space indent, trailing `\n`, LF only — byte-stability on Windows requires pinning the newline).
6. **Skill prose stays thin.** `admin-fetchmerge/SKILL.md` Step 2 becomes: capture SHAs → no-op path → `--no-commit --no-ff` merge → existing `.spec/**` conflict rule → one connector invocation → stage → single commit; the halt branch quotes the connector's collision evidence and `git merge --abort`. The skill never restates the ownership law — the law lives in the connector and `architecture.md`, and the doc-drift fixture pins the documented list to the exported constant.

# Recommended Direction

Execute in dependency order — pure core first, proven by fixtures before any live surface changes:

1. **Connector core (Workstream B).** `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`: exported `PROTECTED_ROOT_ARTIFACTS` constant (six paths, each tagged `co-owned` | `regenerate` | `provenance-resolved`), discriminated file-state and JSON value types, the D2 manifest law (identity allowlist, three-way matrix with ownership-gated local-only branch, no-base fallback, deletion rules), tsconfig provenance resolution, `serializeManifest`, and `resolveProtectedArtifacts(inputs) → plan` that computes every outcome before reporting a single write. Collisions short-circuit the plan to zero writes with JSON-pointer evidence.
2. **Fixture runner (Workstream D).** `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` in the factory-update assertion style: the full 16-item matrix from the planning checklist, unit fixtures against the pure core, the doc-drift guard (parse the documented list out of `architecture.md`, assert equality with the exported constant), and the end-to-end two-repository fixture building throwaway git repos in the OS temp dir to prove pause–resolve–commit-once, abort restoration, and byte-stable double runs. Wire `test:fetchmerge-root-artifacts` into `scripts` and append it to the `framework:verify` chain beside `test:factory-update-delta-scan` (`package.json` `scripts.framework:verify`).
3. **CLI wrapper (Workstream B tail).** Ref plumbing, merge-base/no-base mapping, `ls-tree`/`show` reads, plan execution, lockfile subprocess runs with retry-once-then-raise, typed JSON on stdout; non-empty collision set exits non-zero after printing the result so the skill's halt branch keys off exit status.
4. **Skill rewrite (Workstream C).** `admin-fetchmerge/SKILL.md` frontmatter + Steps 2–3 per position point 6; Step 1 remote repair untouched (`.claude/skills/admin-fetchmerge/SKILL.md` Step 1).
5. **Docs (Workstream A).** `architecture.md` `## Ownership Model` full contract; one-line pointers in `framework-overview.md` / `llm-context.md`; `reference-index.md` row rewrite plus two new rows; grep-and-refresh of residual two-zone phrasing; `admin-factory-update/SKILL.md` inherited prose only.
6. **Verification (Workstream E).** `bun run framework:verify` clean; double-run acceptance on the e2e fixture repo; invariant confirmation sweep (`.claude/**` upstream-preferred, `.spec/**` local-preferred, remote repair, push reminder).

Ordering rationale: the connector plus fixtures are self-contained and prove the law before any doc or skill asserts it; writing docs first would document unverified behavior, and rewriting the skill first would break the live update path until the connector lands.

# Risks

- **Multiple merge bases.** `git merge-base` can return one of several bases after criss-cross merges. Consumer repos following this skill have a linear relationship to `tamdomasource/main`, so a single base is expected; the e2e fixture should still pin the chosen base via the typed result's `base_ref` so any future ambiguity surfaces as a fixture diff, not silent misresolution.
- **JSONC equality edge cases.** `ts.parseConfigFileTextToJson` tolerates comments/trailing commas but normalizes some structures; if two byte-different files parse equal, the provenance class treats them as unchanged — correct for the law, but the fixture matrix must include a formatting-only-change case to lock that behavior in deliberately.
- **Lockfile regeneration reaching the network.** `bun install --lockfile-only` and `npm install --package-lock-only` may hit the registry for missing metadata. The retry-once-then-raise rule covers transient failures, but a halt here strands a paused merge; the skill's halt text must name `git merge --abort` for this branch too, not only for structural collisions.
- **CRLF drift on Windows consumers.** Byte-stable output requires the serializer to pin LF and the e2e fixture to assert bytes, not lines; `.gitattributes`/`core.autocrlf` variance is otherwise a silent double-run diff source.
- **Doc-drift guard parsing brittleness.** Extracting the six-path list from `architecture.md` prose needs a stable markup shape (one fenced or bulleted list); the docs work must write that list in the exact shape the fixture parses, or the guard rots into a false-pass.

# Simpler Alternative

Drop the semantic JSONC comparison and resolve the three tsconfigs by git blob equality alone (byte-level three-way: compare `ls-tree` object hashes across base/local/upstream, pick a side or halt). This deletes the TypeScript-parser boundary, one input class, and several fixtures. It is rejected here only because the synthesized plan binds the JSONC parse (`planning/plan.md` D3) and byte-level comparison would halt on formatting-only divergence; if the operator prefers the simpler path, it needs an explicit plan amendment, not a quiet implementation choice.

# Checklist

- [ ] `scripts/run-root-artifact-merge.ts`: `PROTECTED_ROOT_ARTIFACTS` constant with treatment classes, exported.
- [ ] Discriminated file-state type, recursive JSON value type, typed collision/result shapes (D4 fields exactly).
- [ ] Manifest law: identity allowlist, three-way matrix, ownership gate on local-only branch, no-base fallback, leaf/whole-file deletion rules, atomic arrays/scalars.
- [ ] tsconfig provenance: parse-for-equality, byte-preserving side selection, no re-serialization.
- [ ] `serializeManifest`: upstream-order-first, consumer-appended, two-space indent, LF, trailing newline.
- [ ] `resolveProtectedArtifacts`: calculate-all-then-write plan; zero writes on any collision; lockfile commands emitted as data.
- [ ] CLI: merge-base → `base | null`, `ls-tree`/`show` reads, plan execution, lockfile retry-once-then-raise, non-zero exit on collisions.
- [ ] `test/run-fixtures.ts`: 16-item matrix, formatting-only tsconfig case, doc-drift guard, e2e two-repo fixture in OS temp dir with abort-restoration and byte-stable double run.
- [ ] `package.json`: `test:fetchmerge-root-artifacts` script; appended to `framework:verify`.
- [ ] `admin-fetchmerge/SKILL.md`: frontmatter, Step 2 transaction sequence, halt branch with `git merge --abort` (including lockfile-failure halts), `Protected root files` summary section; Step 1 untouched.
- [ ] `architecture.md` `## Ownership Model`: full contract, list written in the guard-parseable shape.
- [ ] `framework-overview.md`, `llm-context.md`: one pointer each; `reference-index.md`: rewritten row + two new rows; residual two-zone phrasing grep.
- [ ] `admin-factory-update/SKILL.md`: inherited prose refresh only.
- [ ] `bun run framework:verify` clean; double-run acceptance; invariant sweep.

## Rebuttal Addendum

Pending rebuttal against Codex's independent implementation position.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Independent Claude implementation position written from `implementation/plan.md`, inherited `planning/plan.md` synthesis, and live surfaces (`run-delta-scan.ts` connector pattern, factory-update fixture runner, `admin-fetchmerge/SKILL.md`, root `package.json` script wiring).
