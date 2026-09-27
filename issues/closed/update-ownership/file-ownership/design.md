# Design: file-ownership

## Binding decisions, verbatim

### Chart decision (update-ownership, fork ownership-model)
Operator 2026-09-26: "36a".
- Q36 A: the updater owns only files listed in the installed or incoming release tree (`ls-tree -r`). Release-derived paths run under `git --literal-pathspecs`. Before any write it refuses file/directory clashes in both directions (tracked, untracked and ignored), a release adding a path the consumer already tracks that the installed release did not ship (`--overwrite` cannot take it), and a release tree containing `.claude/installed-release`. Git commands exclude the protected root paths by fixed pathspecs. Relocating consumer files is foreclosed.
Reason: file-level ownership removes the whole deletion class (#45, #66) with no config list, and the refusals close the clashes git does not catch (Fable and B measurements).

Operator 2026-09-26: "37a - but this has to be automated, dont ask the operator to do anything".
- Q37 A, automated (B focused check F1-F6): with no marker, the updater recognises unchanged framework files itself. It fetches the complete release chain (deepening a shallow clone, stopping on unavailable history), walks the published release snapshots on the first-parent chain back to a genesis fixed in framework code, and collects exact path + mode + blob tuples with `ls-tree -r -z` for incoming paths already in HEAD. A committed HEAD entry matching a shipped tuple is replaced. An unmatched overlap gets the Q36 clash refusal. Missing incoming files are installed. Nothing retired is deleted on this run. The marker is written only after the whole update succeeds. The operator never writes or selects the marker. Exact matching only, no CRLF normalization.
Reason: release history already travels with every fetch, so provenance needs no operator input and no stored table.

### Operator 2026-09-26, Q35: "Answer is all recommended"
The 2026-09-21 ownership lock "Owned set = every top-level path in the release tree" and its foreclosure of per-file ownership are reopened and replaced by Q36. Its round-2 retirement rule stays at file granularity: replacement and removal use the union of the installed and incoming release trees, both from `git ls-tree` on known SHAs, and a path present before and absent now is removed.

### Standing locks still in force (2026-09-21, framework-update-snapshot)
- Mechanism Q1 "1a": snapshot at current paths. Foreclosed: merge with protected paths, plugin, package transport. No three-way merge of framework files.
- Local edits Q3 "3a": stop-and-list with the seed-issue pointer, `--overwrite` records the list in the commit body. Foreclosed: silent overwrite.
- Spec boundary Q5 "5a": never reads or writes the spec tree.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- `CLAUDE.md` and `.gitignore` blocks, seed-once `.mcp.json` and `README.md`, the `package.json` key merge and `bun.lock` rebuild (Q38, Q39): root-files. Until root-files lands, those paths are ordinary owned files under this leaf's rules.
- No consumer ownership list, no stored per-file table, no relocation of consumer files, no CRLF normalization, no change to the producer workflow `.github/workflows/release-branch.yml`.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible web flow. The flow is a CLI invocation: every fixture runs the real `run-factory-update.ts` as a subprocess against temp framework and consumer repositories (`fixture-harness.ts:62` `runRunner`), and `bun run test:factory-update` judges the exit code. Negative cases are the clash refusals, the reserved-marker refusal, unmatched markerless overlaps, the missing-history stop and the failed-install rollback.

## Leaf architecture
Evidence at HEAD e1239972329b38c00aa8e99f4e6366e7cafcad5c. U = `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

### Owned surfaces
- U, rewritten around one plan function. `.claude/skills/admin-factory-update/test/fixture-harness.ts` and the fixtures in that directory. `test/replay-consumer.ts` migrates its `ownedTops` use (:26, :839) to `ownedFiles` so `skills:typecheck` (package.json:89) keeps passing. `.claude/skills/admin-factory-update/SKILL.md` line 32 wording if the stop output changes.

### Entries and owned set
```ts
type TreeEntry = { path: string; mode: string; blob: string };
type Tree = ReadonlyMap<string, TreeEntry>; // path -> entry, regular files, executables and symlinks
```
- `readTree(ref)` runs `git ls-tree -r -z --full-tree <ref>` and parses NUL records. A submodule (`160000`) entry in a release tree refuses with exit 1. `gitTry` (U:40-55) gets an explicit `maxBuffer` large enough for a full recursive listing (the release is 4,740 files, 411,960 bytes of paths).
- (F) Owned paths = (paths of installed ∪ paths of incoming) ∩ (paths of HEAD ∪ paths of incoming). This is U:198-200 at file granularity. A path in neither HEAD nor incoming never enters a git pathspec (checkout fails on it, measured by Fable).
- Protected paths never enter the owned set or a git call: top-level `.spec`, top-level `issues`, and `.claude/installed-release`.

### Interface: update plan (single definition, root-files cites this section)
```ts
type Operation =
  | { kind: "write"; path: string } // take the incoming entry
  | { kind: "remove"; path: string }; // retired, remove from index and worktree
type Refusal = { path: string; reason: "file-dir-clash" | "consumer-path" | "unmatched-overlap" | "dirty" | "reserved" };
type UpdatePlan = {
  operations: Operation[];
  localEdits: string[]; // owned paths an operation changes whose HEAD entry differs from the installed entry
  refusals: Refusal[];
};
type PlanInput = {
  head: Tree;
  incoming: Tree;
  installed: Tree | null; // null = no marker
  shipped: ReadonlySet<string> | null; // `${path}\0${mode}\0${blob}` tuples from published releases, markerless only
  excluded: ReadonlySet<string>; // paths another step owns; this leaf passes an empty set
};
const planUpdate = (input: PlanInput): UpdatePlan => { /* pure */ };
```
- `planUpdate` is pure over the parsed trees. Worktree facts are gathered once before it and checked in a second pure step, `refuseWorktreeClashes(plan.operations, worktree)`. Both are exported for fixtures.
- `excluded` is the seam root-files uses: an excluded path gets no operation, no local edit and no clash check from this leaf. Root-files owns everything about an excluded path.
- (B) The worktree facts are one exported value `Worktree = { tracked: ReadonlySet<string>; untracked: ReadonlySet<string>; ignored: ReadonlySet<string>; dirty: ReadonlySet<string>; types: ReadonlyMap<string, "file" | "dir" | "symlink"> }`, read once by `readWorktree()`. `refuseWorktreeClashes(ops: readonly Operation[], worktree: Worktree): Refusal[]` takes any operation list, so root-files runs it on its own write and remove paths.

### Per-path rules with a marker (installed known)
Rows are tested in order. The `consumer-path` row comes before any equality test (B).

| HEAD | installed | incoming | Result |
|---|---|---|---|
| present | absent | present | refusal `consumer-path`, equal or different, `--overwrite` cannot clear it (B) |
| = incoming | present | present | nothing |
| absent | absent | present | write (after worktree clash check) |
| = installed | present | present | write |
| ≠ installed | present | present | write + local edit |
| absent | present | present | write + local edit (consumer deleted a framework file, as today) |
| = installed | present | absent | remove |
| ≠ installed | present | absent | remove + local edit |
| absent | present | absent | nothing |

Any local edit stops the run with exit 2 and the U:14 seed line unless `--overwrite` is passed. `--overwrite` never clears a refusal.

### Markerless rules (Q37)
- `installed` is null. No `remove` operation is produced.
- For an incoming path: HEAD entry equal to incoming → nothing. HEAD absent → write (after worktree clash check). HEAD tuple in `shipped` → write. Otherwise → refusal `unmatched-overlap`, not a local edit, so `--overwrite` cannot clear it.
- `shipped` is built by `readShippedTuples(incoming)`:
  1. (B F5) `git rev-parse --is-shallow-repository`. If shallow, `git fetch --unshallow tamdomasource`. Then walk. A missing object or an unrecognized chain stops with exit 1 naming the commit and cause. There is no fallback to incoming-as-installed.
  2. (B F1) Walk first parents from the incoming commit. The genesis is `RELEASE_GENESIS = "b8026b2b444f4c860851be637ad91b706f0a4ac7"`, a constant in U (the first published release, its only parent is main `11f7bf66a1430b6d3857c19c3a834f228a81f1c0`). Every commit from incoming down to the genesis inclusive is a release snapshot. Reaching a root commit or a commit with no parents without meeting the genesis stops with exit 1.
  3. (B F2) For each snapshot, `git ls-tree -r -z <commit>` read one tree at a time, keeping only tuples whose path is an incoming path present in HEAD. Not `rev-list --objects` (one path per blob) and not `log --raw` (omits merge diffs).
- (B) The provenance walk is one exported function `readShippedTuples(incoming: string, genesis: string, paths: ReadonlySet<string>)`. The production entry (`main`) always passes the constant `RELEASE_GENESIS`, and no environment variable or flag changes it. Fixtures build local release chains with `release-publisher.ts` and call a test-only entry `test/run-with-genesis.ts`, which runs the same exported runner with the fixture chain's genesis. That test entry is not reachable from `bun run framework:update`.
- A markerless run retires nothing, and the marker it writes names the adopted incoming release. So a file shipped only before the adopted snapshot is outside every later installed/incoming union and stays untouched. A file in the adopted snapshot that the next release drops is retired by that next run (B).
- (B F3) Comparison uses committed HEAD entries, never worktree bytes. The dirty-worktree refusal (U:362-369) keeps worktree-only differences out.
- The marker is written only after the whole update succeeds (criterion 10), so a failed adoption stays markerless and reruns the same rules.

### Worktree clash refusals (Q36)
- Gather once, with protected-path excludes: `git ls-files -z` (tracked), `git status --porcelain=v1 -z --ignored --untracked-files=all -- . ':(exclude).spec' ':(exclude)issues'` (untracked and ignored).
- `file-dir-clash`: an operation path P where a tracked, untracked or ignored entry exists under `P/`, or an operation path whose ancestor directory is a tracked, untracked or ignored file or symlink. Entries that the same plan removes do not count. The prefix walk is U:230-258 widened from `??`/`!!` (U:211) to tracked and ignored entries.
- An untracked or ignored file exactly at a `write` path whose HEAD entry is absent: `file-dir-clash`.
- `dirty`: an operation path with uncommitted changes (U:362-369 scoped to operation paths, not whole top-level names).
- `reserved` (B D6): `.claude/installed-release` in the incoming or installed tree, or a top-level `.spec` or `issues` in either (U:335 extended to the installed tree).
- Refusals exit 1 before any write, listing each path and reason.

### Git transport
- (B D1) Every release-derived path list runs under `git --literal-pathspecs` and travels by file: write the NUL-joined operation paths to a temp file and run `git --literal-pathspecs checkout --no-overlay <incoming> --pathspec-from-file=<f> --pathspec-file-nul`. One checkout covers writes and removals (`--no-overlay` removes paths absent from incoming).
- (B D5) Whole-tree reads (`diff`, `status`, `ls-files`) run without `--literal-pathspecs` and carry the fixed excludes `-- . ':(exclude).spec' ':(exclude)issues'`. Results are filtered in process against the owned set. `git diff` and `git status` have no `--pathspec-from-file`.
- (B) Recovery text (U:292, :297) becomes one fixed command: `git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul`. Valid because the index is empty on entry (U:355-361). It touches only staged paths, so a dirty consumer sibling keeps its worktree bytes.

### Marker
- Read as today (U:168-184). With the marker, `installed` is the tree of the marker SHA. Written after checkout and install succeed, staged with `git add -- .claude/installed-release`, committed in the update commit (U:400-437).
- (B) The prior marker state (bytes, or absent) is captured before writing. If staging or the commit fails, the updater restores that state in both worktree and index: it rewrites the prior bytes, or removes the marker it created on a failed adoption. Other staged update changes stay for the printed recovery command. Then it exits 1 with git's output.
- The marker is never in a release tree (refused), so it never enters the owned set.

### --check
Prints each operation (`write`/`remove` and path), the local edits and nothing else, then exits 0. It runs the same refusals as a real run. It replaces the raw release-versus-HEAD diff stat (U:373).

### Deletions
- `MARKER_EXCLUDE` (U:13) and its use (U:264). The U:401-403 comment.
- `computeOwned` top-level listings (U:186, :191) and the top-level ownership use of U:329. U:329-336 keeps the forbidden-top check by reading first path segments of the recursive incoming listing.
- Every argv pathspec built from the owned list (U:204, :264, :362, :373, :393) and the `owned.join(" ")` recovery strings (U:292, :297).
- `checkCollisions` (U:203-262), replaced by `refuseWorktreeClashes`.
- Harness `unionTops` and `ownedTops` (fixture-harness.ts:188-200), replaced by `ownedFiles(dir, installed, incoming): string[]` computing the owned-path formula above. `assertOutsideOwnedUnchanged` and `assertOwnedMatchesRelease` (fixture-harness.ts:202-233) switch from `topOf` to exact paths.

### Dependencies
None. blocked-by: [].
