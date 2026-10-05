# Review A: cadence-canned-pins

Base: e612d10ee07104ad28aa51abe8a1a6520b4dad76
Reviewed head: 2ea69a80b
Diff: `git diff e612d10ee...HEAD` — 4 files, +176: `regenerate-fixture.ts` (+78), `verify-canned-prompts.ts` (new, 95), `run-fixture.ts` (+1), `package.json` (+2).

## Verdict: nits

## Verification evidence (run on the reviewed head)

- `bun run test:cadence-canned` → `{"status":"pass"}`, exit 0.
- `bun run test:satellite-update-replay-fixtures` → 17 pass / 0 fail.
- `printf 'x' >> kit/prompt-templates/new-article.md` → `bun run test:cadence-canned` exit 1, failures name `new-article` in both canned dirs; `bun run test:drip-cadence` exit 1 with the same failure JSON thrown before `regenerate()` (run-fixture.ts:105). `git checkout --` the template → verifier exit 0.
- `bun .claude/.../scripts/regenerate-fixture.ts` → `git status --short` empty afterwards (both canned dirs byte-identical, so regenerate is the real producer of both sets; replay suggestions were verified earlier as byte-exact `JSON.stringify` round-trips of the tracked files).
- `bun run test:drip-cadence` → exit 0, `drip fixture smoke: ok`, `git status` empty.
- `AKROGON_BASE=… bun run hooks:parity` → 17/0; `bun run contracts:verify` → `contracts: ok` (pre-existing warnings unchanged); `bun run hooks:selftest` → 2196 pass / 0 fail.
- `bun run skills:scan` → `write-satellite-publish-cadence: COMPLIANT`, summary 92 compliant / 0 failures — the new script does not trip shape scans.

## Criteria check

- Criterion 1: each canned dir holds exactly the five `<sha256(template bytes)>.json` files; regenerate reproduces both sets byte-identically (clean status above). Met.
- Criterion 2: suite exits 0 with a clean tree. Met.
- Criterion 3: one-byte template change → `bun run test:cadence-canned` (a package script) fails naming `new-article`; suite gate also red pre-regenerate; restore → green. Met.
- Plan D1–D4 all landed; no plan deviation found.
- `test:drip-cadence` runs inside `framework:verify:core`, so the canned gate also fires in `merge_checks` — stronger than the plan required.
- Docs: no agent or human doc is affected; `grep` for `canned-llm-output`/`canned` across `AREA.md` files and docs surfaces only code/test files. No documented behavior changed (fixture README untouched and still accurate).

## Findings

N1 (Nit): a stale-named leftover file produces "unexpected canned files for templates new-article, refresh-without-rewrite, internal-linking, outbound-authority-linking, dilutor-refresh in <dir>" — the message attributes the stray to all five templates because an unknown filename maps to no current template. The "missing canned file for template <name>" lines name the real stale template, so criterion 3's "names the template" holds. Deferred: wording only, no wrong behavior; promoted to a Fix if a case arises where extras exist with no missing line (the template would then be unnamed) or an operator reports confusion.

N2 (Nit, pre-existing): `tsc --noEmit` strict reports `regenerate-fixture.ts:421` missing `chrome`/`chrome_plan` in `BuildInputHashes` — identical at base (worker verified via stash), and `.claude/skills/` is outside `tsconfig.hooks.json` scope. Not this leaf's defect; recorded so review doesn't re-detect it.

## Fixes

None.

## Operator actions

None.

## Re-check after merge-check repair (2026-10-05)

Prior reviewed head: 2ea69a80b05f260bff6a80c134098a331025ad8b (base e612d10ee).
Rebased head under review: 67837829a on refreshed base 47c35cf94.
`git range-diff e612d10ee..2ea69a80b 47c35cf94..67837829a` → all three commits map `=`; the leaf diff is byte-identical to what was reviewed (4 files, +176).

Merge finding (review-B M2): `framework:verify` exit 2, all failures `Cannot find package 'markdown-it'/'typescript'` — environment cause, no diff origin. A's check.fix ran `bun install` in this worktree (599 packages, gitignored) and re-ran each red command: `skills:typecheck` exit 0, `test:render-satellite` 145/0, `test:renderer-colour` PASS, `test:renderer-expectations` PASS, `test:audit-satellite-network` 14/0, `test:satellite-content` 258/0, `test:emdash-kit` 116/0 (implementation/report.md check.fix section).

A-side re-verification on 67837829a after install: `test:cadence-canned` pass, `test:satellite-update-replay-fixtures` 17/0, `test:drip-cadence` exit 0, `git status --short` empty.

Earlier N1/N2 stand unchanged. No new defect introduced by the repair (no code touched). Verdict unchanged: `nits`.
