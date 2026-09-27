# Design: root-files

## Binding decisions, verbatim

### Chart decision (update-ownership, fork root-files)
Operator 2026-09-26: "38a, 39a".
- Q38 A: managed block for `CLAUDE.md` and `.gitignore`. The framework owns the text between its marker lines, the consumer owns the rest, and the updater replaces only the block. First adoption: a `.gitignore` without markers gets the framework block inserted at the top with consumer lines kept below it. A `CLAUDE.md` whose block differs from the installed block stops for review and `--overwrite` does not apply to it. A missing or duplicate marker stops with exit 1. `.mcp.json` and `README.md` are seed-once: created when absent, never overwritten or retired. admin-project-init/SKILL.md:54 prepends the framework block and keeps consumer content outside it.
- Q39 A: root `package.json` merges by key. Framework-owned keys are the `scripts`, `dependencies` and `devDependencies` names in the installed or incoming release. Consumer-only keys stay. A key both sides changed stops the update. A dependency moving between dependency groups is one package. After the merge, `bun.lock` is rebuilt from the incoming lock in staging with the running Bun, which must satisfy incoming `engines.bun`, and validated before the checkout changes, then the frozen install runs. A script-only change keeps the lock byte-identical.
Reason: the block keeps the #45 credential ignore line and consumer CLAUDE sections through every update with the markers that already exist. B measured that consumer skills resolve packages only from the root, so the root manifest must keep consumer entries.

### Chart decision (update-ownership, fork ownership-model), applies to the markerless case here
Operator 2026-09-26: "37a - but this has to be automated, dont ask the operator to do anything".
- Q37 A: with no marker, the updater recognises unchanged framework files itself from the published release snapshots. An unmatched overlap gets the Q36 clash refusal. The operator never writes or selects the marker. Exact matching only, no CRLF normalization.

### Operator 2026-09-26, Q35: "Answer is all recommended"
The 2026-09-21 ownership lock, including its foreclosure "JSON merging of root files", is reopened and replaced for root files by Q38 and Q39.

### Standing locks still in force (2026-09-21, framework-update-snapshot)
- Mechanism Q1 "1a": snapshot at current paths. Foreclosed: merge with protected paths, plugin, package transport. The block and key rules are fixed per-file policies, not a three-way text merge.
- Local edits Q3 "3a": stop-and-list with the seed-issue pointer, `--overwrite` records the list in the commit body. Exceptions from Q36 and Q38: a changed `CLAUDE.md` block and a newly claimed consumer name refuse, and `--overwrite` does not apply.
- Spec boundary Q5 "5a": never reads or writes the spec tree.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Held disagreement (B F10 vs A)
- B: "G6 checks a minimum version, not a pinned Bun ... record one exact Bun version in release-owned toolchain metadata and use that version for staging and final frozen installation, or refuse a mismatch before mutation."
- A holds: the running Bun must satisfy incoming `engines.bun`, and the exact version is recorded in the update commit body. The operator's Q39 answer did not ask for an exact pin. The rebuild starts from the incoming lock, so framework resolutions stay. An exact-version refusal would require operator action on every consumer, against the operator's "dont ask the operator to do anything" (Q37).

### Excluded here
- Owned-file computation, clash refusals, markerless provenance walk, literal pathspecs, the marker and the checkout: file-ownership.
- No `@` import migration of `CLAUDE.md`, no consumer-owned `.gitignore`, no per-folder consumer `package.json` (the alternatives the operator did not take). No text merge of `bun.lock`. No exact Bun version pin. No support for workspaces, patched dependencies, overrides, resolutions or local and git dependency specs (refused). No other shared root file gets a policy: `tsconfig.*.json`, `biome.json`, `bunfig.toml`, `akrogon.yaml`, `.gitattributes`, `.env.example` stay ordinary owned files under file-ownership.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth or user-visible web flow. No secret is read: `.gitignore` handling edits text lines and never opens the ignored files, and registry configuration copied into staging is never logged. Every fixture runs the real `run-factory-update.ts` as a subprocess on temp repositories and judges the exit code. Negative cases are the edited or emptied `CLAUDE.md` block, the malformed markers, the worktree clashes on shared paths, the conflicting and newly claimed keys, the refused dependency forms, the failed staging install and the never-shipped markerless values.

## Leaf architecture
Evidence at HEAD e1239972329b38c00aa8e99f4e6366e7cafcad5c. U = `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

### Owned surfaces
- New `.claude/skills/admin-factory-update/scripts/root-files.ts`: pure functions below, node builtins only (U:3 rule), added to the `skills:typecheck` file list (package.json:89).
- (B) New `.claude/skills/admin-factory-update/scripts/print-framework-block.ts`: prints the `CLAUDE.md` block of `tamdomasource/release` (after the same `ensureRemote` and fetch as U:316-320) using `splitBlock`.
- U `main`: wiring of the shared-root step.
- Framework root `.gitignore`: wrapped in the `.gitignore` markers around its current content.
- `.claude/skills/admin-project-init/SKILL.md:54`.
- Fixtures in `.claude/skills/admin-factory-update/test/`.

### Plug-in point
Uses file-ownership design "Interface: update plan". `SHARED_ROOT_PATHS = ["CLAUDE.md", ".gitignore", ".mcp.json", "README.md", "package.json", "bun.lock"]` is passed as `PlanInput.excluded`, so file-ownership produces no operation, local edit or clash for them. This leaf owns everything about those six paths. In a markerless run it reads the prior versions of these paths from the `shipped` tuples that file-ownership builds for every incoming path present in HEAD (file-ownership "Markerless rules"), using `git cat-file blob <blob>`.

(B) Worktree checks: the shared-root results become file-ownership `Operation`s (`write` or `remove`) and go through its `refuseWorktreeClashes(ops, worktree)` with the same `Worktree` value. In addition, before any write:
- a HEAD or on-disk directory or symlink at one of the six paths refuses with exit 1;
- a dirty (uncommitted) change at a path this leaf writes or removes refuses with exit 1;
- a seed-once path that exists on disk (tracked, untracked or ignored) is left unmodified and unstaged.
`--overwrite` clears none of these.

Order in `main`: file-ownership plan and refusals → `planSharedRoot` (all reads and merges) → shared-root worktree checks → staging lock build → any refusal or stop exits before a write → file-ownership checkout → write, remove and `git add` the shared-root results → install step (U:397-399) → marker → commit. Removals and writes of shared paths are staged, so the file-ownership recovery command covers them.

```ts
type SharedResult =
  | { kind: "unchanged"; path: string; note: string }
  | { kind: "write"; path: string; content: string; note: string }
  | { kind: "remove"; path: string; note: string }; // (B)
type SharedStop = { path: string; key?: string; exit: 1 | 2; reason: string };
const planSharedRoot = (input: {
  head: ReadonlyMap<string, string>;      // path -> committed HEAD text for the six paths present
  installed: ReadonlyMap<string, string> | null; // null = markerless
  incoming: ReadonlyMap<string, string>;
  shippedTexts: ReadonlyMap<string, readonly string[]>; // markerless only: prior published texts per path
  overwrite: boolean;
}): { results: SharedResult[]; stops: SharedStop[] } => { /* pure; the staging lock build is called separately */ };
```

### Blocks (Q38)
- Markers, one literal line each:
  - `CLAUDE.md`: begin `<!-- TAMDOMA-FRAMEWORK v<major>.<minor>.<patch> -->`, end `<!-- /TAMDOMA-FRAMEWORK -->` (root CLAUDE.md:1, :31 at HEAD). The block includes both marker lines, so a version bump arrives with the block.
  - `.gitignore`: begin `# >>> tamdoma-framework >>>`, end `# <<< tamdoma-framework <<<`.
- `splitBlock(text, markers)` returns `{ kind: "block"; before; block; after }`, `{ kind: "none" }` when neither marker line occurs, or `{ kind: "malformed"; reason }` when one marker occurs without the other, a marker appears more than once, or the end precedes the begin.
- (B) Incoming managed content must be `block`. `none` or `malformed` in the incoming file exits 1. `malformed` in HEAD exits 1 naming the file and marker. `none` in an installed or historical `.gitignore` is a legacy input with no block: the whole text is the old framework text.
- Comparisons are byte-exact, including line endings.
- HEAD file absent: write the incoming file.
- HEAD block equal to the installed block (markerless: equal to the block of any text in `shippedTexts`): replace it with the incoming block, `before` and `after` byte-identical. (B) There is no empty-block exception: an empty HEAD block is replaced only when it equals the recognised block.
- `CLAUDE.md` block differing, including a block the consumer emptied: exit 1 with "move project text outside the TAMDOMA-FRAMEWORK markers". `--overwrite` does not apply.
- `.gitignore` block differing: local edit, exit 2. `--overwrite` replaces the block only. Markerless and never shipped: exit 1.
- `.gitignore` in HEAD with `none`: adoption, marker-backed or markerless. Result = incoming block + newline + HEAD text. The consumer lines stay after the block, so a later consumer rule wins (git reads later patterns last). (B) Adoption limitation, stated in the `--check` note: the copied old framework lines stay below the block, so an old negation there can still override a changed framework rule. The updater does not remove them. `CLAUDE.md` with `none`: exit 1 (Q38 missing marker). admin-project-init adds the block.
- Release drops a block file: `write` HEAD text without the block. `remove` when nothing but whitespace remains.

### Seed-once
`.mcp.json`, `README.md`: absent from HEAD and from disk, and present in incoming → `write` the incoming file. Every other case → `unchanged`, including release retirement.

### package.json key merge (Q39)
- Parse installed, HEAD and incoming with `JSON.parse`. Invalid HEAD JSON: exit 1.
- Merged maps: every name under `scripts` (key `scripts.<name>`) and every package name under `dependencies` or `devDependencies` (key `dep.<name>`, value `{ group, spec }`, so a group move is one key).
- Framework keys are the keys found in installed or incoming. For each framework key, I = installed value or missing, H = HEAD value, N = incoming value:
  - (B) H present, I missing, N present and H ≠ N: newly claimed consumer name. Exit 1 listing `package.json <key>`. `--overwrite` does not apply.
  - H equals I: take N (missing N removes the key).
  - N equals I: keep H.
  - H equals N: keep.
  - otherwise: stop exit 2 listing `package.json <key>`. `--overwrite` takes N and lists the key in the commit body.
- Keys found in neither installed nor incoming are consumer-owned and kept unchanged.
- (B) Markerless (installed is null): names absent from incoming stay unchanged. Incoming names absent from HEAD are added. Equal values are kept. A differing overlapping name takes N only when H equals that name's value in some `shippedTexts` version. Otherwise exit 1. No key is retired.
- (B) Other top-level fields, a finite policy:
  - `name`, `version`, `description`, `private`: consumer-preserved. The HEAD value stays. The incoming value is written only when HEAD lacks the field.
  - `type`, `engines`: framework runtime constraints. Incoming must carry both, else exit 1. A HEAD value that is absent, equal to N, or equal to the framework's prior value (installed, or markerless any `shippedTexts` version) takes N. Any other HEAD value is a consumer value and exits 1 before any write.
  - Any other top-level field in HEAD is preserved untouched. An incoming field outside this list is written only when HEAD lacks it.
- (B) Refused dependency forms: before any write, a merged manifest containing `workspaces`, `patchedDependencies`, `overrides`, `resolutions`, or any `file:`, `link:`, `workspace:` or git dependency spec exits 1 with a named error listing each. The framework `package.json` at HEAD uses none of them.
- Output: when the merged object deep-equals incoming, write the incoming bytes. When it deep-equals HEAD, `unchanged`. Otherwise `JSON.stringify(merged, null, 2) + "\n"`, keeping HEAD's key order and appending new keys in incoming order.
- A release dropping `package.json` exits 1.

### bun.lock (Q39)
- Dependency fields: `dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`, `trustedDependencies`.
- (B) Lock choice, tested in order:
  1. Merged dependency fields deep-equal HEAD's, and the incoming `bun.lock` equals the installed `bun.lock` (markerless: equals HEAD's lock): keep HEAD's `bun.lock` bytes. No staging.
  2. Merged dependency fields deep-equal incoming's: the incoming `bun.lock` bytes. No staging.
  3. Otherwise build in staging before the checkout: a temp directory holding the merged `package.json`, the incoming `bun.lock`, and the consumer's `.npmrc` and `bunfig.toml` when present (never logged). Run `bun install --lockfile-only --ignore-scripts`, then `bun install --lockfile-only --frozen-lockfile --ignore-scripts`. Both must exit 0. Any failure exits 1 with bun's stderr, before any write. The resulting lock is the `bun.lock` result.
- The running Bun (`process.versions.bun`) must satisfy the incoming `engines.bun` (`Bun.semver.satisfies`), else exit 1. The exact version is written into the commit body when a lock was rebuilt. See "Held disagreement".
- `bun.lock` is never a local edit. A release dropping `bun.lock` exits 1. After the checkout, `needsInstall` (U:270-283) compares HEAD's lock with the result lock, and `runInstall` (U:284-300) keeps `--frozen-lockfile --ignore-scripts`.

### admin-project-init (SKILL.md:54)
(B) Replace the rule with: if the marker is absent, run `bun .claude/skills/admin-factory-update/scripts/print-framework-block.ts` and prepend its output, followed by one blank line, above all existing `CLAUDE.md` content. Leave the existing content unchanged below it. The next framework update then recognises the block as shipped.

### Dependencies
blocked-by: [file-ownership]. This leaf passes `excluded`, reads `shipped`, and reuses `Worktree`, `readWorktree` and `refuseWorktreeClashes` from file-ownership's plan interface, and wires into the `main` sequence file-ownership rewrites.

### Open points for the implementer
- (A) The staging lock starts from the incoming lock per Q39, so consumer-only dependencies are re-resolved when a rebuild runs and may move within their ranges.
