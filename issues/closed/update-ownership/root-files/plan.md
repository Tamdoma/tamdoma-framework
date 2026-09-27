# Plan: root-files (synthesis, debate off)

Direct synthesis from brief + locked design. No positions exist (`debate: no`). Where brief and design disagree, design wins; conflicts are noted in D-notes. file-ownership is merged (d7d4d0b4f), so this plan reuses its interface with no ordering gate.

## Read-first paths

1. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — wiring point (plan call :666, install :270-300, commit body)
2. `.claude/skills/admin-factory-update/test/fixture-harness.ts` — setupPair defaults, ownedFiles, assert helpers
3. `.claude/skills/admin-factory-update/test/release-publisher.ts` — release ref builder used by all fixtures
4. `.claude/skills/admin-factory-update/test/run-fixtures.ts` — glob runner (`*.fixtures.ts` join automatically)
5. `.claude/skills/admin-factory-update/test/install.fixtures.ts` — must migrate off `file:` deps (refused by D5)
6. `.claude/skills/admin-factory-update/SKILL.md` — `--check` wording to extend
7. `.claude/skills/admin-project-init/SKILL.md` — Step 2 rule to replace (:54)
8. `package.json:89` — `skills:typecheck` file list to extend
9. Root `.gitignore`, `CLAUDE.md`, `.mcp.json`, `README.md` — live shapes being replaced
10. `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` — grounding only

## Decisions

- D1: New pure module `.claude/skills/admin-factory-update/scripts/root-files.ts` (node builtins only, no new deps). It owns `SHARED_ROOT_PATHS = ["CLAUDE.md", ".gitignore", ".mcp.json", "README.md", "package.json", "bun.lock"]`. `main` passes that set as `PlanInput.excluded`, then runs: file-ownership plan and refusals (early exit kept) → `planSharedRoot` → shared worktree checks (D7) → staging lock build (D6) → any shared stop/refusal exits before a write → file-ownership checkout → write/remove + `git add` shared results → install → marker → commit. Shared writes are staged, so the existing recovery command covers them.
- D2: Text sourcing is blob-exact. HEAD/installed/incoming texts for the six paths come from `git cat-file blob <blob>` using the entries `readTree` already holds (never `git show <rev>:<path>`, so odd bytes and CRLF survive untouched). Markerless runs call `readShippedTuples` once with `differing ∪ sharedNeeded` (shared paths present in both HEAD and incoming), then build `shippedTexts` per path by `cat-file` on each tuple blob, deduped. No second history walk.
- D3: Block policy. `splitBlock` returns `block` / `none` / `malformed` (one marker missing, any marker doubled, end before begin). All compares byte-exact including line endings. Incoming `none`/`malformed` → exit 1. HEAD `malformed` → exit 1 naming file and marker. HEAD absent → write incoming file. HEAD block equals recognised block (installed, or any `shippedTexts` block markerless) → replace with incoming block, `before`/`after` byte-identical; if result bytes equal HEAD bytes → `unchanged`, no write. `CLAUDE.md` block differing, including emptied → exit 1 with "move project text outside the TAMDOMA-FRAMEWORK markers", `--overwrite` ignored. `CLAUDE.md` HEAD `none` → exit 1. `.gitignore` block differing → exit 2, `--overwrite` replaces block only; markerless never-shipped → exit 1. `.gitignore` HEAD `none` → adoption: `incoming block + "\n" + HEAD text`, consumer lines below so later consumer rules win. Release drops a block file → `write` HEAD text minus block, `remove` when only whitespace remains. No empty-block exception anywhere.
- D4: Seed-once (`.mcp.json`, `README.md`). Write incoming bytes only when absent from HEAD and from disk and present in incoming. Every other case → `unchanged`, including release retirement. Disk presence covers tracked, untracked and ignored; such files stay unmodified and unstaged.
- D5: `package.json` merge. Parse installed, HEAD, incoming with `JSON.parse`; invalid HEAD JSON → exit 1; invalid installed/incoming JSON → exit 1 (caught, pre-write). Keys: `scripts.<name>` and `dep.<name>` with value `{group, spec}` so a group move is one key. Framework keys = names in installed ∪ incoming. Per key (I/H/N): H present + I missing + N present + H≠N → exit 1 `package.json <key>` newly claimed, `--overwrite` ignored; H=I → take N (missing N removes); N=I → keep H; H=N → keep; else exit 2 `package.json <key>`, `--overwrite` takes N and lists the key in the commit body. Keys in neither installed nor incoming stay untouched. Markerless: names absent from incoming stay; incoming names absent from HEAD added; differing overlap takes N only when H equals some `shippedTexts` value for that name, else exit 1; nothing retired. Other fields: `name`/`version`/`description`/`private` stay at HEAD value (incoming fills only absent fields); `type`/`engines` require incoming to carry both else exit 1, HEAD absent/equal-to-N/equal-to-prior takes N, any other HEAD value → exit 1 pre-write; all other HEAD fields preserved, incoming-only fields added only when HEAD lacks them. Merged manifest holding `workspaces`, `patchedDependencies`, `overrides`, `resolutions`, or any `file:`/`link:`/`workspace:`/git spec → exit 1 naming each, pre-write. Output: deep-equal incoming → incoming bytes; deep-equal HEAD → `unchanged`; else `JSON.stringify(merged, null, 2) + "\n"` keeping HEAD key order, new keys appended in incoming order (same rule inside nested maps). Release dropping `package.json` → exit 1.
- D6: `bun.lock`. Dependency fields: `dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`, `trustedDependencies`. Choice in order: (1) merged dep fields deep-equal HEAD and incoming lock equals installed lock (markerless: equals HEAD lock) → keep HEAD lock bytes, no staging; (2) merged dep fields deep-equal incoming → incoming lock bytes, no staging; (3) else staging build pre-checkout in a `mkdtempSync` dir holding merged `package.json` + incoming lock + consumer `.npmrc`/`bunfig.toml` when present (paths never logged): `bun install --lockfile-only --ignore-scripts` then `bun install --lockfile-only --frozen-lockfile --ignore-scripts`, both must exit 0 or exit 1 with bun stderr, tree/index/marker untouched. Running-Bun check is unconditional: `Bun.semver.satisfies(Bun.version, incoming engines.bun)` else exit 1. Rebuilt lock records `Built bun.lock with bun <version>` in the commit body. `needsInstall` becomes: staged `bun.lock` differs from HEAD (`git diff --cached --quiet -- bun.lock` after shared adds) or `node_modules` missing. Lock is never a local edit. Release dropping `bun.lock` → exit 1. Both-absent lock (neither HEAD nor incoming has one) → no lock result.
- D7: Shared worktree checks. Shared `write`/`remove` results convert to file-ownership `Operation`s and pass through the same `refuseWorktreeClashes(ops, worktree)` with the same `Worktree` value, plus before any write: HEAD entry (mode `120000` or tree clash) or on-disk dir/symlink at any of the six paths → exit 1; uncommitted change (`dirty`) at any path this leaf writes or removes → exit 1; seed-once path present on disk → left alone per D4. `--overwrite` clears none of these. After every refusal tree, index and marker are unchanged (asserted).
- D8: Output vocabulary. `--check` prints one `shared: <path> <outcome>` line per considered path (present in HEAD, installed or incoming; wholly absent paths print nothing). Outcomes: `block-replaced`, `block-adopted`, `block-removed`, `seed-created`, `seed-skipped`, `unchanged`, `lock-kept`, `lock-incoming`, `lock-rebuilt`, and for merges `shared: package.json keys taken=<csv> kept=<csv> removed=<csv>` (empty lists print empty; fully unchanged prints `shared: package.json unchanged`). Adoption lines append `; old framework lines kept below the block, old negations can still override`. Exit-2 stops print one `package.json <key>` line per key plus `SEED_LINE`. Exit-1 stops print `refusal: <path>[ <key>] <reason>`. Any exit-1 stop beats exit-2 stops. Commit body: overwritten shared keys join the existing `Overwrote local edits:` list; rebuilt lock adds its `Built bun.lock...` line.
- D9: Framework-side changes. New `print-framework-block.ts`: optional positional ref defaulting to `tamdomasource/release`, same `ensureRemote` + fetch as U:316-320, prints the `CLAUDE.md` block bytes verbatim to stdout (no added newline), exit 1 on `none`/`malformed`. `admin-project-init/SKILL.md` Step 2 becomes: if the marker is absent, run `bun .claude/skills/admin-factory-update/scripts/print-framework-block.ts` and prepend its output plus one blank line above all existing `CLAUDE.md` content, leaving existing content unchanged below; the old "preserve existing content between the markers" sentence is deleted. Root `.gitignore` gets `# >>> tamdoma-framework >>>` as line 1 and `# <<< tamdoma-framework <<<` as last line, existing lines untouched between. `package.json:89` gains the two new script paths.
- D10: Harness and existing-fixture migration (keeps criterion 17 green). `fixture-harness.ts`: default framework `.gitignore` becomes marker-backed (`begin + "\n" + base lines + end + "\n"`, ignoredPaths inside the block); default framework `package.json` gains `"type": "commonjs"` and `"engines": {"bun": ">=1.3.4"}`; `ownedFiles` excludes `SHARED_ROOT_PATHS` via import from `../scripts/root-files` (new fixtures assert shared paths separately and pass `owned.concat(changedShared)` to `assertOutsideOwnedUnchanged`). `install.fixtures.ts`: `genPair` switches from `file:` deps to the D11 local-registry helper; lock-change case keeps its asserts; overwrite-lock case is rewritten (consumer lock edits are ignored, update exits 0, incoming lock wins, install runs); install-failure case stays as-is (incoming garbage lock still fails post-checkout with recovery). `marker-atomicity`, `recovery`, `markerless-failed-adoption`: the `"package.json": "not json"` post-checkout failure trigger becomes a `PATH` `bun` shim exiting 1 (`chmod 0o755`), keeping all post-checkout asserts; pre-write invalid-JSON coverage moves to new fixtures. `check-output.fixtures.ts`: exact-match expectation gains `shared: .gitignore unchanged` and `shared: package.json unchanged` lines.
- D11: New fixtures, one file per group, each running the real `run-factory-update.ts` on temp pairs and judging exit codes: `root-gitignore.fixtures.ts` (criteria 1-2), `root-claude.fixtures.ts` (3, 13-CLAUDE), `root-seed.fixtures.ts` (4), `root-worktree.fixtures.ts` (5), `root-package-keep.fixtures.ts` (6, 8), `root-package-conflict.fixtures.ts` (7), `root-package-fields.fixtures.ts` (9, 13-package/lock), `root-lock.fixtures.ts` (10-11) with helper `root-registry.ts` (non-fixture: `Bun.serve` packument + tarball registry, `.npmrc` pointing at it, `genRegistryPair` replacing `genPair`), `root-markerless.fixtures.ts` (12), `root-check.fixtures.ts` (16), `root-meta.fixtures.ts` (14-15: repo-file asserts plus script run). Registry stays up for the whole `runRunner` call and any post-run frozen-install assert.

## Needed interfaces

```ts
// root-files.ts
export const SHARED_ROOT_PATHS: readonly string[];
export type BlockSplit = { kind: "block"; before: string; block: string; after: string } | { kind: "none" } | { kind: "malformed"; reason: string };
export const splitBlock: (text: string, markers: { begin: string; end: string }) => BlockSplit;
export type SharedResult = { kind: "unchanged"; path: string; note: string } | { kind: "write"; path: string; content: string; note: string } | { kind: "remove"; path: string; note: string };
export type SharedStop = { path: string; key?: string; exit: 1 | 2; reason: string };
export const planSharedRoot: (input: { head: ReadonlyMap<string, string>; installed: ReadonlyMap<string, string> | null; incoming: ReadonlyMap<string, string>; shippedTexts: ReadonlyMap<string, readonly string[]>; overwrite: boolean }) => { results: SharedResult[]; stops: SharedStop[] };
export const buildStagedLock: (input: { mergedPkg: string; incomingLock: string; npmrc: string | null; bunfig: string | null }) => { ok: true; lock: string } | { ok: false; stderr: string };
// print-framework-block.ts: bun print-framework-block.ts [<ref>] -> block bytes on stdout, exit 1 on none/malformed
// test/root-registry.ts: startRegistry(packages) -> { url, stop }; genRegistryPair(dep, version) -> { pkg, lock } via real bun install against it
```

Reuse from file-ownership without change: `planUpdate` with `excluded`, `readWorktree`, `refuseWorktreeClashes`, `readShippedTuples`, `Worktree`/`Operation` types.

## Acceptance criteria

- A1: `.gitignore` adoption (marker-backed update from unmarked installed release, and markerless first run): consumer file with old framework lines + `.env.secret` ends with incoming block on top, consumer lines byte-identical below, `git check-ignore .env.secret` passes.
- A2: Marked `.gitignore` release change replaces block only; consumer block edit stops exit 2, `--overwrite` replaces block only; single-marker incoming refuses exit 1.
- A3: `CLAUDE.md` consumer sections above/below survive a block change byte-identical; block holding consumer text (including emptied block) refuses exit 1 even with `--overwrite` naming the move-outside fix; missing end / duplicate begin each refuse exit 1.
- A4: Consumer `.mcp.json` (two servers) and `README.md` survive a release changing both byte-identical; absent-from-HEAD-and-disk are created; dropped `README.md` stays in place.
- A5: Worktree cases, each without and with `--overwrite`: untracked `.mcp.json` and ignored `README.md` absent from HEAD left byte-identical and unstaged; symlink over tracked `.gitignore` refuses exit 1; uncommitted edit outside the `CLAUDE.md` block refuses exit 1; tree/index/marker unchanged after every refusal.
- A6: Consumer script `deploy` + dep `sharp` survive a release changing a framework script, adding and retiring deps; changed script takes incoming, retired dep removed only because consumer value still equalled installed.
- A7: Script both sides changed stops exit 2 listing `package.json scripts.<name>`; `--overwrite` takes incoming and lists the key in the commit body; newly claimed consumer name refuses exit 1 even with `--overwrite`, consumer value unchanged.
- A8: Framework dep group move with consumer-kept value is one move; with consumer-changed version stops exit 2.
- A9: Consumer `name`/`version`/`description`/`private`/`license` values byte-identical across framework `name`/`version` change; consumer-set `type`/`engines` differing from both installed and incoming refuses exit 1 pre-write; equal-to-installed takes incoming.
- A10: Script-only change with consumer extra dep keeps `bun.lock` byte-identical to HEAD lock with no staging install; consumer without extra deps ends with incoming lock bytes.
- A11: Local-registry consumer ends with a lock `bun install --frozen-lockfile --ignore-scripts` accepts, commit body names building Bun version; missing registry dep exits 1 pre-write with bun stderr, tree/index/marker unchanged; `file:` spec refuses exit 1 pre-write naming the spec; running Bun outside incoming `engines.bun` refuses exit 1.
- A12: Markerless mixed versions: older-release-equal block replaced byte-exact; older-release-equal script takes incoming; consumer-only script/dep stay; incoming-absent-from-HEAD names added; older-than-incoming-only keys kept; never-shipped block/key values refuse exit 1.
- A13: Dropped `CLAUDE.md` removes the block, keeps consumer text, removes the file when only whitespace remains; dropped `package.json`/`bun.lock` refuse exit 1.
- A14: Framework root `.gitignore` carries markers around current content; `git check-ignore` unchanged for `.spec/x`, `.temp/x`, `node_modules/x`, `.env`, `.claude/settings.local.json`, `.claude/skills/_template/SKILL.md`.
- A15: `admin-project-init` Step 2 runs `print-framework-block.ts` and prepends output above existing content, no between-markers preservation; fixture gets the release block byte-exact from a local release.
- A16: `--check` names each root-file result per D8 (block replaced/adopted/removed, seed created/skipped, package keys taken/kept/removed, lock kept/incoming/rebuilt).
- A17: `test:factory-update`, `skills:typecheck`, `hooks:typecheck`, `hooks:verify` all pass.

## Ordered file/criterion checklist

1. `.claude/skills/admin-factory-update/scripts/root-files.ts` (new): markers, `splitBlock`, block/seed/package/lock planners, `planSharedRoot`, `buildStagedLock`. Covers A1-A13 logic.
2. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (wire): `excluded` set, blob text reads, union `readShippedTuples` + `shippedTexts`, order per D1, shared worktree checks, `needsInstall` via cached diff, D8 outputs, commit body lines. Covers A1-A13, A16 wiring.
3. `.claude/skills/admin-factory-update/scripts/print-framework-block.ts` (new). Covers A15 script half.
4. `.claude/skills/admin-factory-update/test/fixture-harness.ts` (defaults + `ownedFiles` exclusion per D10). Unblocks all fixtures.
5. `.claude/skills/admin-factory-update/test/root-registry.ts` (new helper) + `root-lock.fixtures.ts` (new). Covers A10-A11.
6. `root-gitignore.fixtures.ts`, `root-claude.fixtures.ts`, `root-seed.fixtures.ts`, `root-worktree.fixtures.ts`, `root-markerless.fixtures.ts` (new). Cover A1-A5, A12-A13-CLAUDE.
7. `root-package-keep.fixtures.ts`, `root-package-conflict.fixtures.ts`, `root-package-fields.fixtures.ts` (new). Cover A6-A9, A13-package/lock.
8. `root-check.fixtures.ts`, `root-meta.fixtures.ts` (new). Cover A14-A16.
9. Migrate `install.fixtures.ts`, `marker-atomicity.fixtures.ts`, `recovery.fixtures.ts`, `markerless-failed-adoption.fixtures.ts`, `check-output.fixtures.ts` per D10.
10. Root `.gitignore` wrap, `.claude/skills/admin-project-init/SKILL.md` Step 2, `package.json:89` list, `.claude/skills/admin-factory-update/SKILL.md` `--check` wording. Cover A14-A15 repo halves.
11. Full verification per A17.

Docs affected: `.claude/skills/admin-project-init/SKILL.md` Step 2 reworded to prepend script output (A15). `.claude/skills/admin-factory-update/SKILL.md` Flags `--check` line extended with `shared:` outcomes (A16). No human docs affected.

## Verification

- `bun .claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts` (repeat per new root-*.fixtures.ts file) then `bun run test:factory-update` (whole suite incl. migrated files).
- `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run hooks:verify`.
- `git check-ignore .spec/x .temp/x node_modules/x .env .claude/settings.local.json .claude/skills/_template/SKILL.md` before/after the `.gitignore` wrap gives identical results.
- `grep -n "between the markers" .claude/skills/admin-project-init/SKILL.md` returns nothing; `grep -n "print-framework-block" .claude/skills/admin-project-init/SKILL.md` matches Step 2.
- Negative-case spot checks: each refusal fixture asserts exit code, tree/index/marker unchanged via `snapshotInventory` + `assertTreeUnchanged`, and `--overwrite` still refuses where D3/D5/D7 require it.

## Open limitations (preserved)

- L1: staging rebuilds start from the incoming lock, so consumer-only deps re-resolve and may move within their ranges.
- L2: adoption keeps copied old framework lines below the block; an old negation there can still override a changed framework rule. The updater does not remove them; the `--check` adoption note says so.

No credentials: brief Needs is none and design names no variable, so no env check runs. No ordering dependency: file-ownership already merged.

## Implementation notes (2026-09-26)

Refinements found at implement time. None changes a locked decision.

- N1 (refines D6): staging reads the consumer `.npmrc`/`bunfig.toml` from disk (worktree files when present), matching what the final install uses.
- N2 (refines D8): when a run both overwrites edits and rebuilds the lock, the commit body holds the `Overwrote local edits:` list followed by the `Built bun.lock with bun <version>` line.
- N3 (refines D1): the already-at no-op check also requires zero shared `write`/`remove` results and zero shared stops, not just empty file-ownership ops/edits.
- N4 (refines D8): under `--check`, shared exit-1 stops print as `refusal:` lines and exit 1; shared exit-2 key stops print as `package.json <key>` lines next to `local-edit:` lines and exit 0 (preview only, like local edits).
- N5 (refines D3): the `CLAUDE.md` begin marker matches per line against `/^<!-- TAMDOMA-FRAMEWORK v\d+\.\d+\.\d+ -->$/` (any patch version counts as the begin line, so version bumps arrive with the block); the end marker and both `.gitignore` markers match literally. Doubled begin-matches or end lines are `malformed`.
- N6 (refines D3/D9): `block` is the exact substring from begin-line start through end-of-end-line, excluding the end line trailing newline. Adoption writes `incoming block + "\n" + HEAD text`. `print-framework-block.ts` prints `block + "\n"`.
- N7 (refines D5): HEAD-absent `package.json` with incoming present writes the incoming bytes unmerged. Incoming-absent `package.json` is exit 1 only when the installed release carried it (a drop); when installed also lacks it (or markerless), a HEAD file is consumer-owned and `unchanged`.
- N8 (refines D6): rule-1 lock equality treats installed-absent vs incoming-present as unequal (falls through to rule 2); both-absent `bun.lock` yields no lock result. `git cat-file blob` reads use byte buffers decoded as UTF-8, preserving CRLF.
- R5 (2026-09-26 repair, refines D3): `planBlock` short-circuits when both splits are well-formed blocks and the HEAD block equals the incoming block: the release changes nothing framework-owned, so the result is `unchanged` without consulting provenance. Never-shipped refusals still fire only for genuinely differing blocks.
- R6 (2026-09-26 repair, refines D2): the single `readShippedTuples` call covers `differing ∪ sharedDiffering` where `sharedDiffering` holds shared paths with both tree entries present and unequal (tree-level compare, no content reads). Identical shared files need no provenance (R5); absent-side cases never consult it.
- R7 (2026-09-26 repair, refines D2): `shippedTexts` carries every walked tuple blob, deduped, with no HEAD-blob or incoming-blob skip. Shipped tuples are the sole provenance filter: a verbatim old-release file at HEAD is adopted via its own shipped tuple, while a never-shipped blob has no tuple and still refuses. (The incoming skip was dead: R5 short-circuits equal blocks and key matching only consults provenance when H differs from N.)
