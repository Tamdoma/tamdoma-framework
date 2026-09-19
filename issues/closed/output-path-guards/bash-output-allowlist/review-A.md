# Review A: bash-output-allowlist

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` (AKROGON_BASE)
Reviewed head: `45c83b845` on branch `bash-output-allowlist`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — 39 pass / 0 fail / 626 expects at reviewed head.
- Checksums: `checksums.json` diff touches exactly the five leaf `.ts` files plus `_generated`; every changed entry matches the current file hash. Report claim verified.
- `grep MUTATION_COMMANDS|hasRecognizedMutation|decideSkillOutputPath` on the classifier — no hits (criterion 1).
- Call sites: only `pretool-bash-astro-init.ts:155` calls the classifier, passing `activeWorkspace()` and `stdinResult.data.cwd` (D7). `HookStdinData.cwd` populated in `hook-logger.ts`.
- No `AREA.md` files in the diff — area-path check vacuous.
- Ad-hoc probe script run against the built classifier (16 cases); results cited per finding.

## Findings

### F1 — Fix: `..` in a path token defeats guarded detection; unlisted writers reach guarded trees

`isGuardedPath` regex-tests the string `normalizePath` returns, and `normalizePath` (`validate-spec-path.ts:394`) never collapses `..` — it only strips the repo root and slices at `.spec/`. A token whose runtime-resolved path is inside a guarded tree but whose literal form is not fails the guarded test, so the command is unguarded and the allow-list never runs.

Verified at reviewed head:

```
perl -pi -e 's/a/a/' .spec/admin/../admin/deliverables/x.md   → ALLOW
sed -i 's/a/a/' .spec/admin/../admin/deliverables/x.md        → ALLOW
cat .spec/admin/../admin/deliverables/x.md                    → ALLOW (read; equivalent)
```

`.spec/admin/../admin/deliverables/x.md` resolves to `.spec/admin/deliverables/x.md`, a guarded path. `cp`/`tee` on the same spelling still block via `decideSpecPath`'s `..` rejection, but `sed -i`, `perl -pi`, `truncate`, `install` — the exact unlisted-writer class this leaf exists to close (seed case 1, done-criterion 2) — pass. `cd` targets do not share this hole because `effectiveCwdChain` runs them through `path.join`, which resolves `..` (`cd .spec/admin/../admin/deliverables && cat > f.md` → BLOCK, verified).

Fix direction: resolve `.`/`..` segments (e.g. `path.posix.normalize`) before the guarded test, or fail closed on any normalized path containing `..`.

### F2 — Fix: trusted-runner check is a raw substring test; arbitrary code executes inside guarded commands

`isTrustedRunner` checks `cleaned === '.claude' || cleaned.startsWith('.claude/') || cleaned.includes('/.claude/')` on the unquoted first argument without resolving it. Verified at reviewed head, all ALLOW with a guarded operand:

```
bun .claude/../tmp/evil.ts <guarded>/x.md    # traversal out of .claude/
bun sub/.claude/evil.ts <guarded>/x.md       # any nested dir named .claude
bun /tmp/.claude/evil.ts <guarded>/x.md      # absolute path outside repo
node .claude/../evil.js <guarded>/x.md       # same for node
```

Each runs attacker-chosen code in a guarded command — the trusted-runner exception becomes a full allow-list bypass. D3/brief require the first argument to *resolve* to a path under `.claude/`. Fix direction: resolve the arg against the effective cwd (or repo root) and require the resolved path to sit under the repo's `.claude/` directory.

### F3 — Fix: unresolvable `cd` target does not fail closed; failed `cd` leaves writes in the guarded cwd

D4: "an unresolvable redirection target or `cd` target fails closed and blocks." `decideGuardedCommand` blocks only `cd -` and targets containing `$`/backticks; a target that resolves to nothing repo-relative passes, and `effectiveCwdChain` then keeps the previous cwd.

Verified at reviewed head, hook `cwd` inside `.spec/workspaces/website/deliverables`:

```
cd /nonexistent-dir; cat > f.md   → ALLOW
```

At runtime the `cd` fails, `;` still runs `cat`, and `f.md` is written into the guarded cwd — a write the allow-list exists to block. Same shape with `cd /tmp` (resolves outside the repo, also unresolvable to a guarded-or-not verdict).

### N1 — Nit: unresolvable redirection targets also skip the fail-closed rule

`cat <guarded>/x.md > ~/out.md` → ALLOW. D4's letter says unresolvable redirection targets block; `~` never resolves via `normalizePath`. No concrete guarded-write bypass found (`~` lands in `$HOME`), so this is the letter unimplemented rather than a hole — but the code should either implement it or the plan should scope the rule to repo-resolvable targets.

### N2 — Nit: `hasProcessSubstitution` is not heredoc-aware

A guarded command whose heredoc body literally contains `<(`/`>(` blocks on body text that never executes. Symmetric with `commandSubstitutions` (also not heredoc-aware) and over-blocks reads only, so acceptable — noting for the record.

## Verdict

**fix** — F1, F2, F3 are reproducible bypasses of the leaf's core guarantee (wrong behavior / broken contract), each verified against the reviewed head. Everything else checked out: fixture moves and twins match D8/R13, non-output enforcement preserved (D5), plumbing matches D7, docs sentence present in both files (criterion 5), checksums regenerated last and correct (D10).

---

## Re-check after check.fix (round 1)

Repair head: `c1f7b5fdd` ("Bash guard repair: cd redirection and runner resolution"), diffed from prior reviewed head `45c83b845`.

### Prior findings

- **F2 — resolved.** `isTrustedRunner` now resolves the first arg via `path.resolve(effectiveCwd ?? repoRoot(), arg)` and requires the resolved path under the repo's `.claude/`. Verified: `bun .claude/../tmp/evil.ts`, `bun sub/.claude/evil.ts`, `bun /tmp/.claude/evil.ts`, `node .claude/../evil.js` all BLOCK; `bun .claude/skills/...`, `bun ./.claude/...`, `node .claude/hooks/x.ts` still ALLOW. New fixtures cover all three bypass shapes.
- **F1 — NOT fixed.** `resolveTokenToNormalized`/`isGuardedPath` still never collapse `..`. Verified at `c1f7b5fdd`: `sed -i 's/a/a/' .spec/admin/../admin/deliverables/x.md` → ALLOW; `perl -pi -e ...` same → ALLOW; `cat` on the same spelling → ALLOW. Runtime resolves that path into `.spec/admin/deliverables/` — guarded. The repair diff contains no change to token normalization.
- **F3 — NOT fixed.** The `cd` branch still blocks only `-` and `[$`]` targets; unresolvable targets pass. Verified at `c1f7b5fdd` with hook cwd inside `.spec/workspaces/website/deliverables`: `cd /nonexistent-dir; cat > f.md` → ALLOW (runtime `cd` fails, `;` runs `cat`, `f.md` lands in the guarded cwd). The repair addressed `cd` *redirection* to guarded paths (`cd /tmp > <guarded>` now blocks — a real improvement, but a different hole than F3).

### New defects introduced by the repair

None found. `cd` segments now run the redirection-target check (correct — `cd x > <guarded>` creates the file). `escapeRegExp` was replaced by the existing `escapeRegex` export from `validate-spec-path.ts` (dedupe, good). `isTrustedRunner` resolving against `effectiveCwd` means `bun .claude/x.ts` after `cd` into a guarded tree blocks — fail-safe, consistent with "resolved by path".

### Checks

`bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — 39 pass / 0 fail / 642 expects at `c1f7b5fdd`.

### Verdict

**fix** — F1 and F3 remain reproducible bypasses of the leaf's core guarantee.

---

## Re-check after check.fix (round 2)

Repair head: `fab1a9a91` ("Bash guard repair: dotdot tokens and failed cd"), diffed from `c1f7b5fdd`.

### Prior findings

- **F1 — resolved.** `resolveTokenToNormalized` and the `cwd` leg of `detectGuarded` now run `path.posix.normalize` on the normalized path, collapsing `..`. Verified at `fab1a9a91`: `sed -i`, `perl -pi`, `truncate`, `install` on `.spec/admin/../admin/deliverables/x.md` all BLOCK; `cat`/`grep` on the same spelling ALLOW (read-only, correct); `printf x > .spec/admin/../admin/deliverables/x.md` BLOCK. New fixtures cover all four writers plus the read twins.
- **F3 — resolved.** `cd` segments now `fs.statSync` the resolved target (absolute, or `path.resolve(effective ?? repoRoot(), target)`) and block when it is not a directory. Verified: `cd /nonexistent-dir; cat > f.md` and `&&` variant from a guarded cwd both BLOCK; `cd /tmp; cat > f.md` correctly ALLOW (real escape, write lands in `/tmp`); `cd /tmp && cat <guarded>` ALLOW (read-only). New fixtures cover both directions.
- **F2 — still resolved, no regression.** `bun .claude/../x.ts` BLOCK; `bun .claude/skills/s/r.ts` ALLOW.

### New defects introduced by the repair

None found. The `statSync` check is fail-closed (nonexistent/file/unreadable targets block), relative `cd` targets resolve against the effective cwd, and `cd` redirection checks from round 1 are preserved. `path.posix.normalize` also fixes the redirection-target leg (`> ../logs/y.md` from a guarded cwd now correctly resolves and blocks when it lands guarded).

### Checks

`bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — 39 pass / 0 fail / 655 expects at `fab1a9a91`.

### Verdict

**ready** — all three blocking findings resolved with fixture coverage; no repair-introduced defects.

---

## Merge (slot A)

- Rebase target: `origin/main` = `47d573dca` (new AKROGON_BASE `47d573dcaac224b4b25253973df43212c836afae`; old base `819b4bc6f`).
- Prior reviewed head: `fab1a9a91`. Resolved head: `2c7dd8cfd`.
- Conflicts: `checksums.json` only (generated file, all three commits). Resolved by keeping the rebased base's entries through the rebase, then regenerating checksums last and amending into the final commit — union of both sides, per the checksums-last lesson.
- `git range-diff 819b4bc6f..fab1a9a91 origin/main..HEAD`: commits equivalent; only delta is the checksums.json conflict resolution.
- Checks at resolved head: `hooks:parity` 17/0 fail; `contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warnings, unrelated); `test` green; `test_changed` green with refreshed AKROGON_BASE; `hooks:selftest` 1526 pass / 0 fail / 8817 expects.
- Learning recorded: `learnings/history/2026-09-19-guard-regex-on-unresolved-dotdot.md` + LESSONS.md line (left uncommitted for operator).
