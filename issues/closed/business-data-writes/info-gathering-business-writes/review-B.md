# Review B: info-gathering-business-writes

Verdict: **fix**

Base: `50a0f06451ff1bd911997083dea288ed24b83bce`
Reviewed head: `e9aac949fc9e6b13154d72f345c590e607632b59`
Date: 2026-10-01
Initial blind review. `debate: no`, so no positions/rebuttal artifacts apply.

## Verification

- V1: Read plan, design, implementation report, brief, reference index, hooks area,
  validation documentation, business-data discovery, project-init skill, relevant
  blueprint phase instructions, and both registered entry paths before verdict.
- V2: Reviewed the whole base-to-head diff. No AREA.md changed, so no changed-area
  path listing applies. No documented behavior changed in the inspected pages.
- V3: Ran `bun test --isolate ./.claude/hooks/tests/user-phase-gate.test.ts
  ./.claude/hooks/tests/validate-orchestrator-work.test.ts
  ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts
  ./.claude/hooks/tests/business-write-process.test.ts`: **51 pass, 0 fail,
  770 assertions**. This rerun addressed specific path/parser concerns.
- V4: The report supplies green selftest (2044 tests), parity (17 tests), contracts,
  and typecheck evidence for this exact head. No code changed during review, so
  those wider checks were not repeated.
- V5: Additional live probes used an owned temporary project with copied live
  website blueprints, schemas, extensions, and the connector schema required by
  Bash enforcement. State resolved to the real `information-architecture` and
  `info-gathering` phases. Real PreToolUse stdin went through the registered Bash
  entry. After an allow, the same command executed in Bash against disposable
  files. All commands below returned hook exit **0** and shell exit **0**.
  These demonstrate reachable agent Bash actions and actual filesystem effects,
  rather than only classifier calls on invented strings. Fixtures and the probe
  helper were removed. The checkout's real .spec was never used for probes.

## Blocking findings

### F1: Business gating ignores Bash cwd and preceding cd

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1559`
and `:1577`; business path resolution in `business-write-gate.ts:65`.

Source: The registered Bash adapter passes real stdin `cwd` to the classifier at
`pretool-bash-astro-init.ts:160`. The new business pass calls
`decideBusinessSegment(seg)` without that cwd or the existing effective-cwd chain.
Its resolver treats relative operands as repository-relative. A normal agent
working in the client folder can submit `rm cwd-original.txt`. Alternatively,
from the project root it can submit:

```sh
cd .spec/shared/business/from-client && rm cd-original.txt
```

Trace: During resolved `information-architecture`, both registered-hook calls
allowed. Actual Bash execution deleted the respective client original. The
business pass classified the relative rm operand as outside the business root,
and the later generic guard does not include the business folder. The compound
check also missed the second command because no business write was recognized.

Consequence today: Relative mutations bypass both the phase restriction and
from-client protection, including explicitly forbidden compound commands.

Contract: Done-criteria 2 and 3, D5, D7, D8. Existing tests cover relative spellings
with a literal `.spec/shared/business` prefix but never real cwd/cd-relative
mutations. Resolve all business operands against the effective command cwd before
permission and compound checks.

### F2: Deleting an ancestor bypasses protection of the entire business tree

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1176`
and `:1455`.

Source: A project-root agent Bash cleanup can submit:

```sh
rm -rf .spec/shared
```

Trace: During resolved `information-architecture`, the registered hook allowed
this command. Actual Bash execution removed `.spec/shared/business` and its
`from-client/parent-original.txt`. `businessFirstRelated` recognizes only targets
inside the business root, so `.spec/shared` was treated as unrelated. The generic
mutation target extractor does not model rm and supplied no later protection.

Consequence today: An agent can delete all operator facts and client originals
through an ancestor operand. This is not a check-to-use filesystem race.

Contract: D5's unconditional no-delete rule and D7's rm denial, done-criterion 2.
The rm tests only cover descendants. Destructive subtree operations must account
for ancestors containing the protected root, including the corresponding
mv-source case.

### F3: cp hard-link mode creates a writable alias to a protected original

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1083`
and `:1317`.

Source: During media organization, an agent can use the ordinary cp hard-link
option on a client file and then copy replacement content to the media path:

```sh
cp -l .spec/shared/business/from-client/hard-original.txt .spec/shared/business/media/photos/hard-copy.txt
cp replacement.txt .spec/shared/business/media/photos/hard-copy.txt
```

These are separate tool calls, not a compound command.

Trace: During resolved `info-gathering`, both registered-hook calls allowed and
both real commands succeeded. The two paths had the same inode. After the second
cp, the original's content was `changed-by-cp`. A registered Edit request for the
media path also received exit 0. The parser silently accepts all non-recursive
cp options, and the path rule only rejects symbolic links.

Consequence today: Allowed media copying can create an alias through which later
allowed business writes modify read-only client originals.

Contract: D5, the design's read-only originals rule, and done-criterion 2's
byte-identical source and no-write requirements. The byte-identity unit test uses
`fs.copyFileSync`, so it cannot catch actual cp link-mode semantics. Ensure allowed
copy modes create independent files and do not leave writable aliases to originals.

### F4: Quoted recursive flags evade the cp parser

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1054`
and `:1083`.

Source: Bash accepts quoted option arguments, including this directory copy:

```sh
cp "-r" .spec/shared/business/from-client .spec/shared/business/media/photos
```

Trace: During resolved `info-gathering`, the registered hook allowed and Bash
recursively copied the client folder. The destination contained
`media/photos/from-client/recursive-original.txt`. `token.startsWith('-')` checks
the shell spelling before decoding quotes, so `"-r"` becomes an extra operand and
never sets `hasRecursive`. Shell execution interprets it as the forbidden option.

Consequence today: Recursive copies bypass explicit-file and per-file source/path
checks. Directory operands are accepted without checking that sources are ordinary
files, which compounds the parser error.

Contract: D5, D6, D7, done-criterion 2's explicit `cp -r`/`-R`/`-a` denial. Existing
tests use only unquoted flags. Decode supported literal shell arguments before
option parsing and validate allowed sources as ordinary files.

### F5: Symlinked copy sources outside the business tree are accepted

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1319`
and `.claude/hooks/validation/business-write-gate.ts:151`.

Source: An agent imports a file through an existing export/source symlink outside
the business folder. In the probe, repository file `external-link.txt` was a real
symlink to another repository file. The agent submitted:

```sh
cp external-link.txt .spec/shared/business/media/photos/external-copy.txt
```

Trace: During resolved `info-gathering`, the registered hook allowed and real cp
copied the symlink referent's contents. The resolver sees the symlink but returns
`outside-root` when its referent also lies outside the business tree. The cp
adapter rejects only status `rejected`, so source symlink protection disappears
for this supported external-source copy lane.

Consequence today: Imported business bytes can come through a symlinked source or
parent even though this leaf explicitly requires rejection before copy permission.

Contract: D6 permits external sources only after D8, and D8 rejects any source
symlink component. Done-criterion 3 requires the shared path rule. Existing source
tests cover links inside business or links back into it, not links wholly outside.
Apply source-symlink rejection to external sources used for a business copy without
changing unrelated business reads.

### F6: Unmodeled commands can directly erase protected client content

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1539`.

Source: An agent Bash action names the protected file literally and uses a normal
file mutation command outside the small modeled command set:

```sh
truncate -s 0 .spec/shared/business/from-client/truncate-original.txt
```

Trace: During resolved `information-architecture`, the registered hook allowed
and real Bash execution reduced the original to zero bytes. The business pass
falls through to `isWrite: false` for truncate; the generic classifier also emits
no target. No assembled/dynamic destination or connector is involved.

Consequence today: An agent can destroy client content in a prohibited phase
while spelling the complete protected path in its registered Bash request.

Contract: Brief done-criterion 2 says every business Bash write is denied outside
info-gathering, and D5 protects client originals in every phase. The report's
"closed list" limitation is not an exclusion in the brief or design and cannot
override those requirements. Existing tests exercise only the known command
branches. Enforce the business boundary for literal-path mutation commands beyond
the cp/mkdir allowlist while preserving the design's business-read exclusion.

## Nonblocking notes

No additional nits. Point-in-time filesystem races remain the design's explicit
exclusion. These six findings require no race and are reproducible through the
registered entries.

Reusable lesson: cp mode can create hard-link aliases that symlink-only path
checks cannot detect. Recorded in the registered checkout's learnings history and
active index, left uncommitted for the operator.

## Repair round 1 re-check

Verdict: **fix**

Repair base (prior reviewed head): `e9aac949fc9e6b13154d72f345c590e607632b59`
Reviewed repair head: `85a9898dddd1e567bfa3a8acb812c9e4f4e55e12`
Repair commits: `464109de4` and `85a9898dd`.
Date: 2026-10-01

Scope: Only the repair diff was reviewed. No new pre-existing defect was added.

### Verification

- V6: Reviewed all five repair files and the report's repair-round evidence. No
  AREA.md changed. The business-read exclusion in the design remains binding.
- V7: Re-ran the same four suites with `bun test --isolate`: **58 pass, 0 fail,
  930 assertions**. `git diff --check e9aac949..HEAD` is clean. The repair report
  supplies selftest (2051 pass), parity (17 pass), contracts, and typecheck proof
  for this head. No wider checks were repeated without a new correctness concern
  those checks could resolve.
- V8: Replayed the original findings through real PreToolUse stdin into the
  registered Bash entry in an owned temp project with live blueprint definitions.
  All eight negative commands below exited **2** with `user-phase-write`.
  `cat` from a business cwd and ordinary cp into media during info-gathering
  exited **0**. Temporary probe and baseline-comparison modules were deleted.

### Earlier findings

- F1: Fixed for both original traces. Relative rm from a from-client cwd and
  `cd .spec/shared/business/from-client && rm original.txt` now block during
  resolved information-architecture.
- F2: Fixed for the original ancestor deletion. Both `rm -rf .spec/shared` and
  `mv .spec/shared /tmp/moved` now block during information-architecture.
- F3: Fixed for the original cp-created alias. `cp -l` from a client original into
  media now blocks during info-gathering. New tests also check long and combined
  link flags and the distinct inode of a real ordinary cp result.
- F4: Fixed for the original quoted recursive command. `cp "-r"` on the client
  directory now blocks. New tests also cover quoted target-directory flags and
  directory/missing sources.
- F5: Fixed for the original external-source symlink. Copying an external link
  into business media now blocks during info-gathering.
- F6: Fixed for the original truncate trace. `truncate -s 0` on a client original
  now blocks during information-architecture through the registered entry. The
  repair adds additional named mutator branches and regression tests. This
  re-check makes no new claim about unrelated commands outside the repair diff.

### F7: The new install branch blocks business reads with external destinations

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1457`
(`parseInstallTargets`) and `:2157` (new install business branch).

Source: A project agent exports a supplied asset to the website's public folder,
using install to copy the bytes and set their deployment permissions:

```sh
install -m 644 .spec/shared/business/from-client/original.txt website/public/original.txt
```

Trace: During resolved info-gathering, this exact real PreToolUse request now
returns hook exit **2** with `user-phase-write`. `parseInstallTargets` returns
all positional operands, so `businessFirstRelatedCwd` treats the source file as a
business mutation target even though the only destination is outside business.
For comparison, the classifier source from prior reviewed head `e9aac949f`, loaded
against the same fixture and unchanged shared dependencies, returns
`{ allowed: true }` for the same request.

Executing the actual install command against disposable files returned shell exit
**0**. Source and destination both contained `original`, and their inodes differed.
This is an independent copy that does not modify or alias the client original.

Consequence today: The repair blocks a normal asset-export action that only reads
business data, including in the phase that permits business organization. The
previous behavior allowed it. A test of cp-read-out does not catch this new
install-specific regression.

Contract: Design exclusions explicitly preserve business reads and paths outside
the business root. F6 required blocking literal business mutation destinations,
not treating read sources as writes. Classify install's actual destination role,
including its directory/target-directory modes, and preserve source-only business
reads when all mutation targets are outside the protected tree.

No additional nits. Recorded the reusable read-source versus mutation-target
lesson in the registered checkout's learnings, left for the operator to commit.

## Repair round 2 re-check

Verdict: **fix**

Repair base (prior reviewed head): `85a9898dddd1e567bfa3a8acb812c9e4f4e55e12`
Reviewed repair head: `ed03ea30b683daab564e3983e7a36cc6de9bdebb`
Repair commits: `d1712bca7` and `ed03ea30b`.
Date: 2026-10-01

Scope: Reviewed only this repair's three-file diff. F1-F6 remain resolved as
recorded in round 1. No pre-existing finding was added.

### Verification and F7 status

- V9: Ran `bun test --isolate
  ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts
  ./.claude/hooks/tests/business-write-process.test.ts`: **37 pass, 0 fail,
  790 assertions**. `git diff --check 85a9898d..HEAD` is clean. Report evidence
  covers selftest (2054 pass), parity (17 pass), contracts and typecheck for this
  head. No AREA.md changed.
- V10: Replayed F7's exact install export through the registered Bash entry with
  real PreToolUse stdin in an owned temp project using live website blueprints.
  Hook exit **0** in both resolved info-gathering and information-architecture.
  Install into from-client still exited **2** with `user-phase-write`.
  **F7 is fixed.**
- V11: Checked the repair's additional ln source-role change with a real approved
  ln followed by a real approved cp, executed only against disposable files.
  The previous head's classifier source was loaded against the same fixture for
  before/after comparison. Probe files, baseline module and temp project were
  removed. No production .spec paths were used.

### F8: Newly permitted outbound hard links bypass client-original protection

Location: `.claude/hooks/validation/classify-spec-bash-mutation.ts:1527`
(`lnBusinessDests`) and `:2207` (new destination-only ln decision).

Source: A project agent links a supplied asset into its public folder, then
replaces that public asset's contents in a separate Bash call:

```sh
ln .spec/shared/business/from-client/original.txt website/public/linked-original.txt
cp replacement.txt website/public/linked-original.txt
```

Trace: With the live blueprint resolved to information-architecture, both real
registered PreToolUse requests returned hook exit **0**, and both actual Bash
commands returned shell exit **0**. After ln, the original and public path had
the same inode. After cp, the client original contained `changed-through-link`.
The prior reviewed head `85a9898dd` blocked the first command with
`user-phase-write`; this bypass is introduced by the repair.

Cause: The ln repair treats every source as a read and checks only destinations.
Unlike install's independent copy, a hard link creates another name for the same
inode. Later writes to the external path do not spell or resolve as a business
path, and the shared realpath/symlink rule cannot detect a hard-link alias. The
repair's tests explicitly assert outbound hard-link creation is allowed and
never execute a later overwrite through that alias.

Consequence today: An agent can overwrite a read-only client original from a
prohibited phase. This requires neither symlinks nor a filesystem race.

Contract: D5's unconditional protection of client originals, the design's
read-only rule, and done-criterion 2. It reintroduces F3's proven alias mechanism
through a different command. F7 requested source-only install copies, which leave
independent files, and did not authorize outward hard-link creation. Preserve
the install fix and deny hard-link creation from protected sources, including
ln's target-directory and single-operand forms. A source is not merely a read
when the operation leaves a writable alias to its inode.

No additional nits. The existing hard-link-alias lesson was extended with this
repair's concrete evidence in the registered checkout, left uncommitted.

## Repair round 3 re-check

Verdict: **ready**

Repair base (prior reviewed head): `ed03ea30b683daab564e3983e7a36cc6de9bdebb`
Reviewed repair head: `f5579bc7cb9a979062e3ebfa92fe8ea356236506`
Repair commit: `f5579bc7c` (including surgical checksum updates).
Date: 2026-10-01

Scope: Reviewed only the three-file repair diff. No AREA.md or documentation
changed. No new blocking defect or nit was found in the repair.

### Verification

- V12: Ran `bun test --isolate
  ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts
  ./.claude/hooks/tests/business-write-process.test.ts`: **37 pass, 0 fail,
  824 assertions**. `git diff --check ed03ea30..HEAD` is clean. The repair report
  supplies full selftest (2054 pass), parity (17 pass), contracts and typecheck
  evidence for this head. Wider checks were not repeated without a new concern.
- V13: Used real PreToolUse stdin through the registered Bash entry in an owned
  temporary project with live website blueprint definitions. In both resolved
  info-gathering and information-architecture, F8's exact outbound hard-link
  command, target-directory variant, single-operand variant and quoted-flag
  variant exited **2** with `user-phase-write`. The client original remained
  `original`, and no public hard-link alias was created.
- V14: In the same two phases, outbound symbolic-link requests, including
  combined `-st`, and F7's exact install read-export command exited **0**.
  Install into from-client still exited **2** with `user-phase-write`.
  The temporary project and review helper were removed. Worktree status is clean.

### Earlier findings and outcome

F8 is fixed: hard-link creation checks business-related source operands before
permission, including normal, target-directory and single-operand forms, while
symbolic-link sources retain their existing behavior. The test assertions that
previously approved unsafe hard links now expect denial.

F7 remains fixed. F1-F6 retain their earlier resolutions and their regression
tests pass in the classifier/process suites. All recorded blocking findings are
resolved. Request merge with slot B verdict ready.

## Merge verification

Date: 2026-10-01
Prior reviewed head: `f5579bc7cb9a979062e3ebfa92fe8ea356236506`
Old base: `50a0f06451ff1bd911997083dea288ed24b83bce`
Fetched rebase target / refreshed AKROGON_BASE:
`e756948db7c46ca57e353214c46ecd2ec0225ef2` (`origin/main`).
Rebased head: `7d1c3aa08b6e9069415466349c509429deb90ccf`.

Rebase completed without conflicts. `git range-diff
50a0f06451ff1bd911997083dea288ed24b83bce..f5579bc7cb9a979062e3ebfa92fe8ea356236506
e756948db7c46ca57e353214c46ecd2ec0225ef2..7d1c3aa08b6e9069415466349c509429deb90ccf`
shows all 12 patches unchanged (`=`). Worktree is clean. All completion-owner
briefs for business-data-writes were gathered before the completion move.

Every configured check ran in the rebased worktree:

- M1 `parity`: `bun run hooks:parity` — exit 0, 17 pass.
- M2 `contracts`: `bun run contracts:verify` — exit 0, contracts ok.
- M3 `test`: `bun run hooks:parity && bun run contracts:verify` — exit 0,
  17 pass and contracts ok.
- M4 `test_changed`: exported refreshed AKROGON_BASE, then
  `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity &&
  bun run contracts:verify` — exit 0, 17 pass and contracts ok.
- M5 `selftest`: `bun run hooks:selftest` — exit 0, **2054 pass, 0 fail,
  12967 assertions across 131 files**, 90.56 seconds.

Configured merge_checks and advisory lists are empty. Contracts emitted only the
previously recorded backlink-portfolio warnings. No failing check or new Nit.

Push confirmed: `git push origin HEAD:main` exited 0 and fast-forwarded remote
main from `e756948db` to `7d1c3aa08b6e9069415466349c509429deb90ccf`.
