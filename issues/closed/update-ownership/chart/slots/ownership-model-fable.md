# Ownership model, blind view (Fable, 2026-09-26)

Scope: Q1 (forks/ownership-model.md) and Q2 (forks/root-files.md). Evidence is `run-factory-update.ts` at HEAD e12399723 plus a scratchpad git experiment (git 2.55.0) that exercised `checkout --no-overlay` with per-file pathspecs. No consultant slot was read.

## Evidence

- E1 `computeOwned` lists top-level names only (`ls-tree --name-only`, no `-r`, run-factory-update.ts:186,191) and the checkout replaces those names wholesale (`checkout --no-overlay <incoming> -- ...owned`, :393). Every consumer file under `.claude`, `.github`, `integrations`, `shared`, `docs`, `learnings` is therefore deleted. This is the whole of #45 and the file half of #66.
- E2 The release tree (main minus `issues/`) holds 4740 files, 411,960 bytes of NUL-separated paths. The script already records E2BIG at ~393 KB (:423). Per-file pathspecs cannot travel on argv. `git checkout` and `git restore` accept `--pathspec-from-file` + `--pathspec-file-nul`; `git diff` and `git status` do not (checked with `-h`).
- E3 `checkCollisions` (:203-262) only inspects untracked and ignored entries (`??`, `!!`, :211). Experiment: with a tracked consumer file `shared/x` and incoming `shared/x/i.ts`, `git checkout --no-overlay` exits 0 and stages `R shared/x -> shared/x/i.ts`. With a tracked consumer directory `.claude/skills/mine/` and an incoming file `.claude/skills/mine`, it exits 0 and stages `D .claude/skills/mine/SKILL.md`. Git does not refuse either direction. An untracked consumer file at an incoming path is overwritten silently too (exit 0). Every collision refusal has to happen before checkout, in the updater.
- E4 A pathspec entry that exists in neither the index nor the incoming tree makes checkout fail (`did not match any file(s) known to git`, exit 1). The intersection at :200 (`headSet.has || incomingSet.has`) is therefore required at file granularity as well.
- E5 Marker plumbing that exists only because the marker sits inside an owned top-level entry: `MARKER_EXCLUDE` (:13, :264), the "let checkout delete it, rewrite, stage" comment (:401-403). With a per-file pathspec the marker is in neither tree and is never touched by checkout.
- E6 Root `CLAUDE.md` already carries `<!-- TAMDOMA-FRAMEWORK v2.0.0 -->` / `<!-- /TAMDOMA-FRAMEWORK -->` (CLAUDE.md:1,31). `admin-project-init/SKILL.md:54` wraps pre-existing consumer content inside those markers, the inverse of a managed block.
- E7 The one consumer on this machine (infra/tamdoma/website, marker ea4d094a1) has zero additions in `package.json`, `CLAUDE.md`, `.gitignore`, `.github`, `.claude/skills`. Its project lives in `website/` with its own `package.json` and `bun.lock`. Framework dependencies are imported only under `.claude/` (js-yaml in 49 files, ajv 31) plus three files in `integrations/`; `shared/` imports none. The closed lock records the same for AACC ("root package.json and bun.lock changed only from the upstream side").
- E8 Two of the #45 "consumer" deletions are retired framework files: `shared/annotation-fingerprint/index.ts` and `shared/html-entities/index.ts` were deleted upstream in 1289d17ab and replaced by `shared/annotation-fingerprint.ts`, `shared/html-entities.ts`. Their deletion is correct behaviour. `.claude/services/browser-automation/` has no history in this repo at all.
- E9 The framework `.mcp.json` is `{"mcpServers": {}}`; research-B F5 records a consumer `.mcp.json` with two server definitions. `docs/` ships one file, `.github/` ships one workflow, `learnings/` ships 54 files.

## Q1 · Ownership unit

### Recommended: O1, the unit is a file path listed in a release tree

Owned = (files in installed tree ∪ files in incoming tree) ∩ (files in HEAD ∪ files in incoming tree). Same formula as :198-200, with `ls-tree -r -z`. Everything else in the consumer is untouched by construction, including files inside `.claude/skills`, `.github/workflows`, `integrations/`, `shared/`, `docs/`, `learnings/`. Retired files (installed, not incoming) stay in the pathspec and `--no-overlay` deletes them, git empties the directories itself (experiment B: `D .claude/skills/fw/old.md`, survivors `.claude/skills/mine/SKILL.md`, `.github/workflows/deploy.yml`). The lock's round-2 retirement rule ("union of installed and incoming, from `git ls-tree` on known SHAs") survives unchanged, only the granularity moves.

Mechanics that follow from E2-E4:
1. Checkout: write the owned list NUL-separated to a scratch file, `git checkout --no-overlay <incoming> --pathspec-from-file=<f> --pathspec-file-nul`. One command, as today.
2. Local edits, dirty check, check-mode stat: run `git diff -z --name-only <installed> HEAD`, `git status --porcelain -z --untracked-files=no`, `git diff --numstat -z HEAD <incoming>` on the whole tree and keep rows whose path is in the owned set. One filter helper replaces the argv pathspecs at :204, :264, :362, :373.
3. Collisions: candidate set = tracked HEAD files ∪ untracked ∪ ignored, minus owned. Refuse (exit 1, tree unchanged) when an incoming file equals a candidate, when a candidate lies under an incoming file path, or when an incoming file lies under a candidate file path. This is the existing prefix logic at :239-258 with the candidate list widened from `??`/`!!` to also include `git ls-files -z`. Nothing else changes.
4. Marker: unchanged read/write/stage (:168-184, :301-305, :404). Delete `MARKER_EXCLUDE` and the :401-403 comment.
5. Recovery text at :292,:297 (`owned.join(" ")`, now 400 KB): `git diff --cached --name-only -z | git restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul`. Valid because the index is empty on entry (:355).

Producer side: nothing changes. `release-branch.yml` stays main minus `issues/`.

### Strongest alternative: O2, move consumer state out of framework directories (B's preference)

Rejected as the primary answer because three of the eight consumer cases have no other address: Claude Code discovers project skills only under `.claude/skills`, GitHub runs workflows only under `.github/workflows`, git reads only `.gitignore`. Relocation cannot be the rule for those, so per-file ownership is needed anyway, and once it exists relocation adds nothing for the rest. Keep it as a convention, not a mechanism: the consumer's product lives in its own top-level folder (`website/`, E7), which per-file ownership never touches.

### Walk, O1 against each case

| Case | O1 result |
|---|---|
| C1 `.gitignore` | Shipped, so owned. Consumer lines are a local edit and stop every run. Per-file does not fix this; it is Q2. |
| C2 `.github/workflows/deploy.yml` | In no release tree, untouched. `release-branch.yml` is replaced. |
| C3 custom `.claude/skills/<x>`, `.claude/workspaces/<x>` | Untouched. If a later release ships the same path, `diff installed HEAD` lists it as a local edit: stop, seed, `--overwrite` replaces. That is the right signal for a name clash. |
| C4 `integrations/<consumer dir>` | Untouched. |
| C5 `shared/<consumer module>` | Untouched. The two `shared/` paths in #45 were retired framework files (E8) and are deleted, correctly. |
| C6 `package.json` scripts and deps, C7 `bun.lock` | Owned. Consumer keys are a local edit. Q2. |
| C8 `CLAUDE.md` sections | Owned. Q2. |
| Retired file, consumer untouched | In installed, not incoming, in HEAD: in pathspec, deleted, directory emptied by git. |
| Retired file, consumer already deleted | Not in HEAD: dropped from the pathspec (E4), listed as a local edit exactly as today (lifecycle-retired fixture B). |
| Retired file, consumer modified | Local edit: stop, `--overwrite` deletes and records it in the commit body. |
| Path-type collision, either direction, tracked or untracked | Refused before checkout (E3). Same-type same-path is not a collision, it is the local-edit stop. |
| First run, no marker | installed := incoming (:171). Owned = incoming files present in HEAD or incoming, no retirements, exact framework-file delta listed, one `--overwrite`. #66's 58-file list shrinks to framework files that actually differ. I looked at shipping the marker from the producer and it fails twice: the release commit SHA cannot be inside its own tree, and the main SHA's tree lists `issues/`, which would turn consumer `issues/log.jsonl` into a retirable path. Keep the consumer-written marker. |
| Local edits to framework files | Unchanged contract (stop, seed, `--overwrite`), now an exact list. |
| Must refuse | The six existing exits, plus the widened collision refusal. Nothing new. |

## Q2 · Shared root files

### Recommended: O3, no file has two owners; three file classes, chosen by what the format allows

1. Managed block for line-oriented text: `CLAUDE.md` and `.gitignore`. The framework owns the text between its begin and end marker lines, the consumer owns everything outside. `CLAUDE.md` already has the markers (E6). `.gitignore` gets `# >>> tamdoma-framework >>>` / `# <<< tamdoma-framework <<<`. The updater excludes these two paths from the checkout pathspec and, after checkout, replaces the block in the HEAD file with the block from the incoming file and stages it. Local-edit detection compares HEAD's block with installed's block. One pure function `replaceBlock(text, begin, end, body)`, one constant of two entries. It fixes admin-project-init/SKILL.md:54 too: the framework block is prepended, consumer content stays outside it, never inside.
2. Seed-once for files the consumer legitimately replaces whole: `.mcp.json` (E9) and `README.md`. Present in HEAD: never in the pathspec, never overwritten, never deleted on retirement. Absent: created from the incoming tree. One constant of two paths, one filter on the pathspec. This is also the answer to B2's "retired path versus path released to consumer ownership": releasing a path to the consumer means adding it to this list.
3. Strictly owned, no merge: `package.json`, `bun.lock`, `tsconfig.*.json`, `biome.json`, `bunfig.toml`, `akrogon.yaml`, `.gitattributes`, `.env.example`, `.claude/settings.json`. Consumer scripts and dependencies belong to the consumer's own package (`website/package.json`, E7), not the framework's. The `#45` deps (`@shopify/storefront-api-client`, `sharp`; `dotenv` is already a framework dep) are site dependencies. State the rule once, inside the CLAUDE.md framework block: "root package.json is framework-owned; project dependencies and scripts go in the project's own package.json". A consumer that edits it anyway gets the local-edit stop, which is the correct signal. `bun install --frozen-lockfile` (:285) stays, so every consumer runs the framework's exact resolved dependency set.

Cost: two constants and one block function, roughly 40 lines. No JSON codec, no lockfile regeneration, no producer change.

### Strongest alternative: O4, key-level merge of `package.json`

Owned keys = keys of `scripts`, `dependencies`, `devDependencies` in installed ∪ incoming; consumer keys kept; retired keys removed; `bun.lock` leaves the owned set and is regenerated with a non-frozen `bun install`. Same formula as O1 one level down, so it is coherent. Rejected because it un-pins the framework's dependency resolution per consumer (the framework can no longer reproduce a consumer's `node_modules`), rewrites the file's formatting on every run, and no consumer has yet needed a root dependency (E7, lock finding). Take it only if a consumer proves that a dependency cannot live in the project package. O5, moving the framework package to `.claude/package.json`, is rejected outright: every `bun run framework:*`, `hooks:*` entry point and all seven root `tsconfig` files move, which contradicts "the machinery stays".

### Walk, O3 against each case

| Case | O3 result |
|---|---|
| C1 `.gitignore` | Consumer rules outside the block survive every update. Framework rule changes arrive inside the block. The #45 credential-file entry never disappears again. |
| C6 `package.json` | Owned. No consumer keys by rule. Edit = local-edit stop. |
| C7 `bun.lock` | Owned, frozen install, unchanged. |
| C8 `CLAUDE.md` | Consumer sections outside the block survive. Framework block replaced. |
| `.mcp.json`, `README.md` | Seed-once. Consumer versions never touched. |
| Retired block file or seed file upstream | Block file retired: the updater removes the block and leaves the rest. Seed file retired: nothing happens. Both are deterministic from the two lists. |
| Path-type collision | Not applicable to root files; C-table above covers the tree. |
| First run, no marker | Block compare HEAD vs incoming block, consumer sections are not edits. Seed files present are skipped. |
| Local edits inside a block | Stop and list, as for any owned file. |
| Must refuse | A block file in HEAD whose begin or end marker is missing or appears more than once: exit 1, name the file and the marker. Never guess placement. |

## What to delete from the current updater

- D1 `MARKER_EXCLUDE` (:13) and its use (:264); the :401-403 comment. The marker stops being a special case.
- D2 The top-level `ls-tree` calls (:186, :191, :329 for ownership; :329 stays only for the `.spec`/`issues` refusal at :335, which can read the `-r` listing's first segments instead).
- D3 Every argv pathspec (`...owned` at :204, :264, :362, :373, :393) and the two 400 KB recovery strings (:292, :297).
- D4 Test harness `ownedTops` (fixture-harness.ts:194) and the fixtures that assert top-level ownership (lifecycle-retired A's `owned.includes("legacy")`). Replaced by `ownedFiles` plus four new fixtures: consumer file inside an owned directory survives; tracked collision refused in both directions; block file keeps outside text; seed file untouched.
- D5 The lock sentence at issues/closed/framework-update-snapshot/chart/forks/ownership.md:10, "Owned set = every top-level path in the release tree", and its foreclosure of a per-file ownership table. What replaces it is not a table: the two release trees are the table.
- Not now, but scheduled by the transition lock: `run-root-artifact-merge.ts`, the legacy flags at :69-75 and `handleUnfinishedOp` leave after every known consumer has updated once.

## Precedent

- P1 Manifest-driven per-file ownership with retirement by old-minus-new list and protected config files: dpkg (Debian Policy §10.7 conffiles; a modified conffile is never overwritten silently). This is O1 plus the seed-once list.
- P2 Seed-once: Copier `_skip_if_exists` ("skipped only if they already exist, but always be present", copier.readthedocs.io/en/stable/configuring/) and chezmoi `create_` ("ensure that the file exists, and create it with contents if it does not", chezmoi.io/reference/source-state-attributes/). Both fetched today.
- P3 Managed block: Ansible `ansible.builtin.blockinfile` ("insert/update/remove a block of multi-line text surrounded by customizable marker lines", text outside untouched; docs.ansible.com). The same shape as this repo's own CLAUDE.md markers and `conda init`'s shell block.
- P4 The rejected alternatives: Copier/Cruft conflict-marker updating and git subtree merge preserve consumer edits to generated code, which the 2026-09-21 mechanism lock already foreclosed (research-B R5, R6). Key-level JSON merge (O4) is what Yeoman `fs.extendJSON` and Angular/Nx schematics do; it fits generators that run once, not a snapshot replaced every release.
- I found no practitioner precedent for top-level-entry ownership; it was the anomaly.
