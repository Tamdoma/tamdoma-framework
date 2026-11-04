# Brief W3.U2b — homepage-chain seed refresh + evidence + package expectations (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u6`
(run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D9's package half + D10: refresh `homepage-chain/seed/` per its own
`PROVENANCE.md` derivation against the lane's new `04-content` bytes,
recapture `audit-evidence/` through `chain-evidence:capture` for every
state whose key moved, re-record the package-mode
`renderer-expectations` (`>= 1.12.0`) that drift, and stamp
PROVENANCE.md. The committed chain stand-ins (`design-plan/`,
`site-packages/`, `review/`, `recordings/s1-display-copy/`) stay
untouched unless a real gate reds on the refreshed seed — then the
named stand-in gets fixed, never a recording hand-patched (D10).

## 2. Numbered acceptance criteria

1. `seed/` regenerates per PROVENANCE.md §Derivation: a throwaway
   `seedRun` + `executeSteps` run of `run-fixture-network.ts` steps
   `network-init` through `per-site-image-bootstrap` against the
   committed fixture inputs; per-site `01-persona/`, `02-schema/`,
   `03-ia/`, `05-design-system/` (tokens only), `06-images/` copied
   from the run; `04-content/` copied verbatim from committed
   `sites/site-{1,2}/04-content`; `00-network/` copied minus the listed
   exclusions; config/ledger/seed-hash derivations reapplied as the
   document lists. Historical exceptions are re-evaluated, not blindly
   reapplied: each is applied only if the new bytes still need it
   (e.g. `# `-line strip only if recorded bodies still carry leading
   h1s; the energy.gov citation swap only if the citation is still
   present and dead — it may already be gone in the new bodies).
2. `seed/sites/site-1/04-content` and `seed/sites/site-2/04-content`
   match `sites/site-{1,2}/04-content` byte-for-byte under
   `04-content/{pages,briefs,evidence,chrome.json}` for the
   recorder-written files (the leaf's "never hand-patched" proof).
3. `audit-evidence/` manifest + per-state evidence are recaptured by
   `bun run chain-evidence:capture` for every state whose key moved
   (the command decides; do not hand-edit).
4. Package-mode `renderer-expectations/*.json` (versions `>= 1.12.0`)
   whose site-1/site-2 entries drift are re-recorded through
   `record-expectations.ts --record <v>` — nothing else touches them.
5. `PROVENANCE.md` stamps updated: `Generated <date> from source
   revision <worktree HEAD>` plus a dated amendment line naming what
   moved (about titles → pages/briefs/chrome/copy/evidence).
6. The stand-in legs (`design-plan`, `site-packages`, `review`,
   `recordings/s1-display-copy`) are byte-unchanged unless a real gate
   (`check-home-display`, `check-site-design`, the variety verify)
   reds on the refreshed seed — a red gets fixed in the named stand-in
   and reported, never silenced.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/PROVENANCE.md`
  — the full derivation recipe and every exception; your contract.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  — `seedRun` (:1494), `executeSteps` (:1423), `buildSteps` (:1402),
  `Ctx` (:116); the chain steps' reads (:1330-1344 region) show what
  the seed feeds.
- `.claude/workflow/scripts/capture-chain-evidence.ts` — usage
  (:20), manifest/evidence layout; decides which states recapture.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` —
  `PACKAGE_MIN_RENDERER` path (:59,:69,:94); package mode seeds chain
  sites via `seedPackageSites`/`siteRefsFor` (reads `homepage-chain/seed`).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` —
  `cloneFixtureSites`, `buildFixtureSites` (its package-site staging
  reads the chain seed — keep its expectations in mind).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: W3.U1's committed `04-content` bytes —
your worktree is created from the lane after they land.

Paths this unit owns:

- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/**`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/**`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/PROVENANCE.md` (stamps + amendment line only)
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/*.json` — only versions `>= 1.12.0`.
- `homepage-chain/{design-plan,site-packages,review,recordings}/**` —
  only if a real gate reds and the named stand-in is the fix (report it).

Interface: the seed derivation is a throwaway script that imports
`run-fixture-network.ts` as a module (`import.meta.main` guard means
imports are side-effect-free, :1651), calls `seedRun(ctx)` with a tmp
`RunCtx`, then `executeSteps(buildSteps().slice(0, idx))` where the
slice ends after `per-site-image-bootstrap` — the same recipe the
recorder uses in-process at `record-fixture-weave.ts` ~:645-672 (read
it: `execNetworkInit`→`execSitemaps` sequence; design/image bootstrap
steps follow per `buildSteps()` order).

## 5. Do-not, reasons and exceptions

- Do NOT hand-edit recorded outputs — seed content copies are verbatim
  `cp`; PROVENANCE exceptions are the only sanctioned byte edits and
  each must be re-justified in the report. Exception: none.
- Do NOT touch non-package expectation files (`< 1.12.0`) — sibling
  unit owns them. Exception: none.
- Do NOT edit test files or `run-fixture-network.ts`. Exception: none.
- Do NOT hand-edit `audit-evidence/` — `chain-evidence:capture` writes
  it. Exception: none.
- Do NOT run a paid model session — none exists on this path; the grant
  covers the weave recorder only, already spent in W3.U1. Any step
  that would launch `claude -p` is a mismatch. Exception: none.
- Do NOT kill by process pattern — `akrogon stop-run <run-id>` only.
- Return a mismatch instead of widening scope; the exception is a
  revised brief from A.

Restated: verbatim copies + documented exceptions only; capture writes
evidence; `--record` writes expectations; stand-ins move only on a real
gate red; no model sessions; mismatches returned.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Derivation run (tmp root; script under `$TMPDIR`): `seedRun` +
   `executeSteps` for steps through `per-site-image-bootstrap`.
3. Copy per PROVENANCE §2-3: `00-network/` minus exclusions; per-site
   trees for site-1/site-2; `04-content/` verbatim from committed
   `sites/`; `06-images/photos.json` stub; `_identity_binding_hash`
   re-derived under the trimmed config (§6); config/ledger trims and
   hash recomputation (§7-8).
4. Re-evaluate each historical exception against the new bytes; apply
   only what's still needed and record which in the report.
5. Commit `seed/` + `PROVENANCE.md` stamps.
6. `akrogon run-check --name chain-evidence -- bun run chain-evidence:capture`
   (live lighthouse + blepsis; DISPLAY may be needed — it is in
   pass_env). Commit moved states.
7. Verify-mode the package expectation files (`>= 1.12.0`); `--record
   <v>` the drifted ones through run-check; diff must move only
   site-1/site-2 entries.
8. Commit; return.

Advisory size: ~2 heavy script runs + capture + up to 8 expectation
records; minutes-class each, capture possibly longer.

## 7. Commands

- The throwaway derivation script (bun, from the worktree).
- `akrogon run-check --name chain-evidence -- bun run chain-evidence:capture`
- `akrogon run-check --name exp-pkg-<v> -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts <runRoot> --record <v>` per drifted package version.

Cite each `check <name>: <exit> <path>` line. Do NOT run `akrogon
verify` or the spine — A owns those.

## 8. Done-when, evidence and report

- `seed/` + `PROVENANCE.md` + `audit-evidence/` + package expectation
  commits listed with which states/versions moved.
- Byte-identity proof for `04-content` copies (diff excerpt showing
  empty).
- Gate-red stand-in fixes, if any, named with the failing gate.
- Commit messages: `feat(about-identity-title): refresh homepage-chain
  seed for about titles`, `feat(about-identity-title): recapture chain
  audit evidence`, `feat(about-identity-title): re-record package
  renderer expectations`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
