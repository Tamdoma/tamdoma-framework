# Implementation Brief

Issue root: `issues/open/merge-ownership-zones/`
Status: Synthesized — awaiting approval to become execution-ready.

## Inherited Intent Snapshot

- **Requested change:** Make `admin-fetchmerge`'s framework-update merge stop silently discarding consumer-owned content from the protected root-artifact set; preserve or halt, never silently replace.
- **Execution outcome sought:** A connector-enforced single pre-commit merge transaction: `run-root-artifact-merge.ts` resolves the six protected files by the synthesized ownership law, regenerates both lockfiles, reports a typed per-file result, and any collision leaves an uncommitted, abortable merge with evidence.
- **Why this implementation matters now:** The defect recurs on every framework update and has twice silently broken a consumer deployment pipeline; the approved planning decision is binding and complete, so execution readiness is the only remaining gate.
- **Constraints and exclusions:** Pull-only `tamdomasource` remote, Step 1 remote repair, `.claude/**` upstream-preferred, and `.spec/**` local-preferred are untouched. Framework script inventory stays upstream-owned. No new dependencies. `admin-factory-update` gate logic unchanged (prose only).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. One connector file following the existing `run-delta-scan.ts` pure-core/thin-CLI pattern; no ownership registry, no second manifest schema, no reusable merge framework.
- **Execution trigger:** Operator approves this synthesis (`I-synth → I-ready`), then `implement-issue` runs the ordered structure below.

## Implementation Scope

- New connector `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (pure resolution core + injected apply boundary + thin Git CLI).
- New fixture runner `.claude/skills/admin-fetchmerge/test/run-fixtures.ts`, wired as `test:fetchmerge-root-artifacts` into `framework:verify`.
- Rewritten `.claude/skills/admin-fetchmerge/SKILL.md` frontmatter and Steps 2–3 (pre-commit transaction, connector invocation, halt path, protected-root summary).
- Ownership contract in `.claude/docs/architecture.md` `## Ownership Model`; pointers in `framework-overview.md` / `llm-context.md`; `reference-index.md` rows.
- Inherited-prose refresh in `.claude/skills/admin-factory-update/SKILL.md`.
- Root `package.json` script wiring.

## Non-Goals

- Consumer-side repair, deployment provider, or CI behavior.
- Changing which lockfiles the repository tracks.
- Any change to `run-delta-scan.ts` behavior or the factory-update gates.
- Re-serializing JSONC tsconfigs (writes are always byte-preserving side selections).
- A generic ownership registry or extensible merge framework beyond the six enumerated files.

## Deliverables

1. `run-root-artifact-merge.ts` — exported `PROTECTED_ROOT_ARTIFACTS` constant (six paths tagged `co-owned` | `regenerate` | `provenance-resolved`), strict domain types, pure manifest resolver, pure tsconfig provenance resolver, deterministic manifest serializer, `resolveProtectedArtifacts` plan builder, injected apply boundary, thin CLI.
2. `test/run-fixtures.ts` — full fixture matrix (pure cases, adapter-driven apply cases, doc-drift guard, temp-repo transaction acceptance).
3. Rewritten `admin-fetchmerge/SKILL.md` Steps 2–3 plus frontmatter.
4. Updated ownership docs and reference-index rows.
5. `package.json`: `test:fetchmerge-root-artifacts` script, appended to `framework:verify`.

## Risks

- **Resolving from the post-`-X theirs` working tree** would silently reproduce the original defect while appearing correct. Invariant: every semantic input comes from an explicit Git object ref (`pre_merge_sha`, `upstream_sha`, merge base); the working tree is output only. A fixture where the working-tree copy differs from all three refs proves the resolver ignored it.
- **Conflating no-merge-base with Git failure.** Only `merge-base` exit status `1` maps to `base: null` (first unrelated-histories merge); every other non-zero status — confirmed live: a missing ref exits `128` — raises a typed Git error with argv, status, stdout, stderr.
- **Writing before the full collision set is known.** Resolution inspects all four structured artifacts and returns the complete collision set; a halted plan has an empty write set. A collision in the last-calculated file must leave all earlier files untouched.
- **Reporting `regenerated` before the command succeeded.** The final typed result is assembled after apply; each lockfile is upgraded to `regenerated` only on command success.
- **Lockfile regeneration reaching the network.** Retry once with a structured warning, then raise with full subprocess context; the halt text names `git merge --abort` for this branch too.
- **CRLF drift on Windows.** The manifest serializer pins LF and a trailing newline; the double-run fixture asserts bytes, not lines.
- **Multiple merge bases after criss-cross histories.** The typed result carries `base_ref`; the e2e fixture asserts it so any future ambiguity surfaces as a fixture diff.
- **Doc-drift guard brittleness.** `architecture.md` writes the six-path list in one stable, guard-parseable list shape; the fixture derives its expected list from that section and compares with the exported constant.

## Judge Synthesis

Both independent positions described the same implementation: one connector file mirroring `run-delta-scan.ts`, discriminated present/absent tree states, `merge-base`-derived base ref, presence probes before `git show`, lockfile regeneration inside the connector boundary, calculate-all-before-write atomicity, non-zero exit on halt, one fixture runner mixing pure cases with temp-repo acceptance, and the architecture-list-vs-exported-constant drift guard. The rebuttal round produced one real fork and a set of one-sided sharpenings, all resolved here:

- **tsconfig change detection (the fork) — resolved for Codex's byte-level provenance.** Claude proposed parsed-value (formatting-insensitive) equality; Codex objected that comments and formatting are local file content, and a comment-only local edit classified as "unchanged" would be silently replaced when upstream changes — reproducing the silent-discard defect for exactly the content class JSONC exists to carry. Provenance is decided by original bytes (Git blob identity); the TypeScript JSONC parser is retained only as one-time boundary validation that each present version parses. Accepted tradeoff: a local format-only edit combined with an upstream change halts as divergent — noisy, never silent, consistent with the planning-phase posture.
- **Adopted from Codex's rebuttal:** exact no-base mapping (`merge-base` status `1` only; verified live that a missing ref exits `128`); apply factored behind an injected command adapter so fixtures can drive warn/retry/fail sequences without network or test-only CLI modes; "short-circuit" clarified as writes-suppressed, calculation-complete.
- **Adopted from Claude's rebuttal (uncontested):** the refs-only resolution invariant stated as an explicit contract with its proving fixture; `regenerated` reported only post-execution while command argv arrays stay fixture-assertable as plan data; LF pinning with byte-level double-run assertion; `base_ref` assertion in the e2e fixture; the Step 3 conflict-partition guard (no blanket `git checkout --theirs` over enumerated protected paths); the pre-commit unmerged-index check; `bunx tsc --noEmit -p tsconfig.skills.json` as a focused verification step.
- **Fixture substitution:** Claude's "formatting-only files parse equal" case is replaced by Codex's two explicit cases — byte-identical versions classify `unchanged`; a valid comment/format-only local edit with upstream unchanged survives and reports `local-kept`.

No fork required operator adjudication.

## Ordered Execution Structure

### Step 1 — Connector pure core (`.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`)

- [ ] Export `PROTECTED_ROOT_ARTIFACTS`: six paths (`package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`), each tagged with its treatment class.
- [ ] Strict domain types: `{ kind: "present"; text: string } | { kind: "absent" }` tree states; recursive JSON value type; `ready` vs `halted` discriminated result; typed collision entries (file, JSON pointer or file-level operation, base/local/upstream values, input refs). No `any`/untyped dictionaries.
- [ ] Boundary parsing: `package.json` as strict JSON; tsconfigs validated once via the installed TypeScript JSONC parser, its untyped return confined to the boundary; malformed input yields a typed parse error with path and ref.
- [ ] Manifest law (planning D2): identity allowlist (`name`, `version`, `description`, `private`); leaves absent from both upstream trees are consumer-owned; all other upstream-present leaves framework-owned. Three-way matrix: local unchanged/upstream changed → take upstream; local changed/upstream unchanged → keep-local+report (consumer-owned) or halt (framework-owned); equal changes → accept; divergent → halt with evidence; neither → keep. Framework leaf deletion accepted only when local unchanged from base. No-base fallback: identity leaves keep local; one-sided additions union; equal overlaps pass; unequal non-identity overlaps halt. Whole-file deletion or rename of any enumerated path halts. Arrays and scalars atomic; objects recurse by key.
- [ ] tsconfig provenance (planning D1, byte-level): change detection by original bytes across base/local/upstream; unchanged local advances with upstream; local-only change (including comment/format-only) survives as `local-kept`; equal changes pass; divergent changes halt. Writes are byte-preserving side selections — never re-serialized.
- [ ] `serializeManifest`: upstream key order first, consumer-only keys appended in local order, two-space indent, LF line endings, one trailing newline.
- [ ] `resolveProtectedArtifacts(inputs) → plan`: inspects all four structured artifacts, returns the complete collision set; a halted plan carries an empty write set; a ready plan carries byte writes plus the two exact lockfile command requests as data.

### Step 2 — Apply boundary and thin CLI (same file)

- [ ] Apply function takes injected filesystem and command adapters: writes plan bytes, executes each lockfile command (`bun install --lockfile-only --ignore-scripts`; `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`) with one structured-warning retry, raises a typed command error with argv/status/stdout/stderr on second failure; upgrades each lockfile to `regenerated` only on success.
- [ ] CLI (`import.meta.main`): args `<pre_merge_sha> <upstream_sha>`; `git merge-base` → status `1` maps to `base: null`, any other non-zero raises typed Git error; presence probes (`git ls-tree <ref> -- <path>`) before `git show <ref>:<path>`; all Git access via `execFileSync` argument arrays; semantic inputs only from object refs, never the working tree; assembles and prints the typed JSON result (`base_ref`, `local_ref`, `upstream_ref`, per-file `action` ∈ {`merged`, `regenerated`, `unchanged`, `local-kept`, `halted`}, `preserved`, `collisions`); exits non-zero when the collision set is non-empty.

### Step 3 — Fixture runner (`.claude/skills/admin-fetchmerge/test/run-fixtures.ts`)

- [ ] Pure-core matrix: consumer-only `scripts.build` survives first merge; identity rename passes first and repeat merges; repeat update advances upstream keys when local equals prior upstream; post-merge consumer-only key stays consumer-owned; framework-leaf local edit halts with evidence; same-leaf both-sides equal passes / divergent halts; upstream deletion with local unchanged passes, locally-modified deleted leaf halts; nested objects, atomic arrays, `null`, scalars; malformed input → typed parse error.
- [ ] tsconfig cases: byte-identical versions classify `unchanged`; comment/format-only local edit with upstream unchanged reports `local-kept`; local-only edit survives; divergent edits halt; trailing-comma JSONC parses.
- [ ] Atomicity: collision in the last-calculated file leaves every earlier file's write suppressed (empty write set).
- [ ] Refs-only invariant: working-tree copy differing from all three refs does not influence resolution.
- [ ] Apply cases via injected adapters: both exact lockfile argv arrays requested; warn-retry-succeed and warn-retry-fail sequences; no lifecycle scripts executed; pre-merge absence of one lockfile still regenerates both.
- [ ] Doc-drift guard: expected six-path list derived from `architecture.md` `## Ownership Model`, compared with the exported constant.
- [ ] Temp two-repo acceptance: unrelated first merge pauses pre-commit, resolves, commits once; repeat update with a real merge base; forced halt leaves an abortable merge and `git merge --abort` restores the pre-merge tree; second identical run yields byte-stable protected files (byte assertion, `base_ref` asserted).
- [ ] Runner lives under `.claude/skills/admin-fetchmerge/test/`, reads no live `issues/open/` state.

### Step 4 — Script wiring (`package.json`)

- [ ] Add `test:fetchmerge-root-artifacts": "bun .claude/skills/admin-fetchmerge/test/run-fixtures.ts"`.
- [ ] Append to `framework:verify` beside `test:factory-update-delta-scan`.

### Step 5 — Skill rewrite (`.claude/skills/admin-fetchmerge/SKILL.md`)

- [ ] Frontmatter description updated to the protected-root transaction contract.
- [ ] Step 2: capture `pre_merge_sha`/`upstream_sha`; explicit already-up-to-date no-op path; `git merge tamdomasource/main --allow-unrelated-histories -X theirs --no-commit --no-ff`; conflict partition — `.spec/**` keeps local, enumerated protected paths go to the connector (never blanket `git checkout --theirs` over them), all other conflicts take upstream; connector invocation; stage resolved conflicts plus all six protected paths; verify no unmerged index entries; exactly one merge commit.
- [ ] Halt branch (collision, parse failure, Git failure, lockfile failure): show connector evidence, name `git merge --abort`, suppress push and factory-update success reminders.
- [ ] Step 3 summary: `Protected root files` section rendered from the connector result (success and halt alike) before the bulk changed-file list; Step 1 remote repair byte-for-purpose untouched.

### Step 6 — Docs (`.claude/docs/`)

- [ ] `architecture.md` `## Ownership Model`: protected root-artifact set (guard-parseable list shape), three treatment classes, manifest ownership law, byte-level tsconfig provenance rule, upstream-preferred default for unlisted root paths.
- [ ] `framework-overview.md`, `llm-context.md`: one short co-ownership pointer each, no duplicated list.
- [ ] `reference-index.md`: rewrite `admin-fetchmerge` row; add connector and fixture-runner rows per the `run-delta-scan.ts` row convention.
- [ ] Grep `.claude/docs/` for residual two-zone/`.spec/**`-only preservation phrasing; refresh stale restatements.
- [ ] `admin-factory-update/SKILL.md`: inherited merge wording only; gates and `run-delta-scan.ts` untouched.

### Step 7 — Verification

- [ ] `bun run test:fetchmerge-root-artifacts` green.
- [ ] `bunx tsc --noEmit -p tsconfig.skills.json` clean.
- [ ] `bun run framework:verify` clean.
- [ ] Double-run acceptance: two consecutive updates on the consumer-shaped fixture repo, zero manual repair, byte-stable protected files.
- [ ] Invariant sweep: `.claude/**` upstream-preferred, `.spec/**` local-preferred, Step 1 remote repair, push reminder, direct-invocation reminder unchanged.

## Review Addendum

None yet — populated by check-issue.

## Regression Checklist

- [ ] Step 1 remote repair behavior identical (canonical detection, pull-only `tamdomasource`, optional `origin`, branch tracking).
- [ ] `.spec/**` conflicted paths still keep local; non-protected framework files still take upstream.
- [ ] `admin-factory-update` composition, delta scan, schema gate, and reconciliation gate behavior unchanged.
- [ ] `framework:verify` passes with the new entry; no existing `test:*` entry disturbed.
- [ ] No merge commit ever exists containing clobbered protected files (pause-resolve-commit or abort).
- [ ] Success-path reminders (push, factory-update) never emitted after a halt.

## Rollout Notes

- The rewritten skill is prompt-native and takes effect on the next `admin-fetchmerge`/`admin-factory-update` run in any consumer repo that has merged this update; no migration step.
- First post-rework update in an existing consumer runs the with-base law against the previous upstream merge base; consumers carrying divergent framework-owned leaves will see an evidenced halt (expected, documented behavior) rather than silent replacement.
- Escape hatch on any halt: `git merge --abort` restores the pre-merge state wholesale.

## Done Means

A framework update never silently evicts consumer entries from protected root files: the connector enforces the ownership law inside one paused merge transaction, both lockfiles are regenerated from the resolved manifest, the summary names what happened to each protected file, every halt is abortable with evidence, and the fixture suite wired into `framework:verify` proves all of it — including that a second identical update needs zero repair and produces byte-identical protected files.

## Grounding Anchors

- `.claude/skills/admin-fetchmerge/SKILL.md` - live merge mechanics being rewritten (Step 2 `-X theirs`, Step 3 blanket conflict sweep, Step 1 preserved invariant).
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - connector pattern the new script mirrors (exported pure core, `import.meta.main` CLI, `execFileSync` argument arrays).
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` - fixture-runner pattern (direct import of exported core, plain assertions).
- `package.json` (repo root) - `scripts.framework:verify` chain and `test:*` naming convention; `devDependencies.typescript` for the JSONC boundary parser.
- `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json` - live provenance-resolved set; `tsconfig.tests.json` JSONC trailing comma.
- `.claude/docs/architecture.md`, `framework-overview.md`, `llm-context.md`, `reference-index.md` - ownership-doc surfaces receiving the contract and pointers.
- `issues/.scripts/lifecycle.ts` - lifecycle state surface used by this issue.

## Doc/Code Tensions

- **Vocabulary resolution (implementation pass):** "unchanged" for a provenance-resolved tsconfig means byte-identical to its base version (Git blob identity), not parsed-value-equal; the JSONC parser is boundary validation only. Recorded because both consultant files used "unchanged" with different semantics until the rebuttal round resolved it.
- **Verified live this pass:** `git merge-base` exits `128` (fatal) for a missing ref, distinct from the no-base status `1` — supports the strict exit-status mapping in Step 2.
- Planning-phase tensions (two-zone rule live in `admin-fetchmerge` Step 3, ownership model silent on root artifacts, reference-index two-zone framing) remain live until Steps 5–6 execute; they are the change surface, not new drift.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Implementation synthesis after one rebuttal round — Claude's seam layout and execution order merged with Codex's corrections: byte-level tsconfig provenance (fork resolved for Codex), strict merge-base exit mapping, injected command adapters for retry verification, calculation-complete/writes-suppressed halts; Claude's refs-only invariant, post-execution `regenerated` reporting, LF pinning, `base_ref` assertion, conflict-partition guard, and typecheck step adopted uncontested.
