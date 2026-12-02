# Brief 1 — U1: shared contract, manifest parse, hash and spec-agreement helper (leaf repair-allowance-per-walk, W1)

## 1. Goal

Implement the leaf's shared contract in the `_shared` libraries: the per-walk repair allowance function, the `repair_cycle_id` manifest field with hash exclusion, and the exported spec-agreement checker. Plan decisions D1, D2, D3, D6 (helper + rule text parts only; the CLI wiring in `check-site-design.ts` is U4, another brief).

## 2. Numbered acceptance criteria

1. `holdsDesignRepairAllowance(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean` is exported from `.claude/skills/_shared/libraries/homepage-design.ts` beside `DESIGN_REPAIR_ALLOWANCE` and computes exactly: `repairsUsed < DESIGN_REPAIR_ALLOWANCE || (openCycleId !== null && repairCycleId !== openCycleId)`.
2. `parseSitePackage` in `.claude/skills/_shared/libraries/site-design.ts` exposes `repair_cycle_id: string | null` on `SitePackage`: a string passes through, `null` or absent reads `null`, any other type throws `SitePackageViolation` matching `SITE_PACKAGE_MANIFEST` and naming `repair_cycle_id`.
3. `sitePackageHash` and `sitePackageHashSync` in the same file drop `repair_cycle_id` from the hashed manifest object — omit the key, never null it, never leave it present. Byte format otherwise unchanged.
4. `checkPackageSpecAgreement(pkg: SitePackage, specValues: { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown } | null): SitePackageViolation[]` is exported from `site-design.ts`, mirroring the `checkPackagePinning` precedent: returns `[]` when the spec is absent or `specValues.revision !== pkg.revision`; else for each key of `cycle`, `repairs_used`, `repair_cycle_id` present in the spec (`key in specValues`), a value `!== pkg[key]` yields one `SITE_PACKAGE_SPEC_AGREEMENT` violation naming the key and both values.
5. `sitePackageRules()` gains one line for the new rule: `SITE_PACKAGE_SPEC_AGREEMENT: when the site's spec exists, its revision equals the manifest's revision and it carries the key, the manifest's cycle, repairs_used and repair_cycle_id equal the spec's — each key stands down on its own when absent.` The `SITE_PACKAGE_MANIFEST` line gains `repair_cycle_id` as an optional string-or-null field.
6. `.claude/skills/_shared/libraries/network-text/index.ts` `SITE_PACKAGE_DECL` gains `repair_cycle_id: 'not text'`.
7. The planned tests (already committed on the leaf branch) pass: the truth-table case in `homepage-design.test.ts` and the `repair_cycle_id parse and hash` describe in `site-design.test.ts`. You write and edit no test.

## 3. Read-first list

- `.claude/skills/_shared/libraries/homepage-design.ts` (small file; the constant lives here)
- `.claude/skills/_shared/libraries/site-design.ts` — `parseSitePackage`, `validateSitePackage`, `sitePackageHash`/`sitePackageHashSync` (the existing `acceptance: null, repairs_used: 0` normalization your omission joins), `checkPackagePinning` (the exported-checker precedent), `sitePackageRules()`
- `.claude/skills/_shared/libraries/network-text/index.ts` — `SITE_PACKAGE_DECL` around line 202-219
- `.claude/skills/_shared/libraries/site-design.test.ts` — the `repair_cycle_id parse and hash` describe (your target, read it before editing)
- `.claude/skills/_shared/libraries/homepage-design.test.ts` — the truth-table case
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — the `spec agreement` describe (read for the exact violation shapes the helper must produce: keys named in output; stand-down semantics; do NOT wire the CLI — that is brief 4)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone): `.claude/skills/_shared/libraries/homepage-design.ts`, `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/_shared/libraries/network-text/index.ts`.

Interfaces other units consume — they must match exactly:

- `holdsDesignRepairAllowance(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean` — strict triplet, no loose handling inside; callers normalize.
- `SitePackage.repair_cycle_id: string | null`
- `checkPackageSpecAgreement(pkg: SitePackage, specValues: { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown } | null): SitePackageViolation[]` — violations use the existing `SitePackageViolation` shape with code `SITE_PACKAGE_SPEC_AGREEMENT` and a message naming the key and both values (the test greps for the code and the key name).

The hash tests pin the exact digest `d3b310320ab33047a501a0b253e0c3c05d23388f992e973106e8e613c14fc43c` for the literal fixture; your change must leave the unstamped digest untouched.

Nothing must land first (you are wave 1). Shared test resource: none.

The worker worktree creation commit: `bca0460c222796b7fb4f8c5cce66ac6bce6f92e1` (your `git reset --soft` target if you set work aside).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix. Reason: tests are locked after planning; the exception is A's own cited correction.
- Do NOT touch `design-prep.ts`, `verify-rendered-review.ts`, `check-site-design.ts`, the subroutines, or `homepage-lookalike.ts` — other briefs own them. Reason: wave parallelism; the exception is a revised brief from A.
- Do NOT wire `checkPackageSpecAgreement` into any CLI or caller. Reason: `check-site-design.ts` belongs to brief 4; the exception is a revised brief from A.
- Do NOT null the stamp in the hashed object (`{...manifest, repair_cycle_id: null}`) — the criterion demands omitting the key (`const { repair_cycle_id: _omit, ...rest }` or equivalent destructuring). Reason: a present null changes bytes vs absence, breaking the pinned digest. No exception.
- Do NOT loosen `checkPackageSpecAgreement`'s revision gate or key-presence gating — they are the design's load-bearing stand-downs. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant (simpler command, configured runner, read/edit tools), never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the test cases listed in read-first. Run the targeted tests once to confirm the red state (module-load SyntaxError for homepage-design, digest mismatch for site-design).
2. Edit `homepage-design.ts`: add `holdsDesignRepairAllowance` beside `DESIGN_REPAIR_ALLOWANCE` with the exact formula. Run the truth-table test.
3. Edit `site-design.ts`: parse `repair_cycle_id` (string/null/absent → typed output, other types violate); exclude the key in both hash functions by destructuring it out of the hashed object; add `checkPackageSpecAgreement`; add the two rule lines. Run the site-design tests.
4. Edit `network-text/index.ts` SITE_PACKAGE_DECL.
5. Run all three targeted commands (section 7) to green.
6. Also run `bun test ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — the context-delivery sweep must stay green (your rule text must live in `sitePackageRules()` and nowhere else).
7. Commit once with a message naming the unit, e.g. `feat(repair-allowance-per-walk): shared per-walk allowance function, manifest stamp, spec-agreement helper (U1)`.

Advisory size: about 3 files and under 20 turns.

## 7. Commands

Run these exact commands from the worktree root, each through `akrogon run-check --name <label> -- <cmd>`, and cite the printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u1-fnc -- bun test ./.claude/skills/_shared/libraries/homepage-design.test.ts -t "truth table"
akrogon run-check --name u1-hash -- bun test ./.claude/skills/_shared/libraries/site-design.test.ts -t "repair_cycle_id"
akrogon run-check --name u1-ctx -- bun test ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts
```

Before the first test run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

All three commands exit 0 with their cases passing, the production files carry the exact interfaces of section 4, one commit holds the whole unit, and the four fill-in lines below are completed. The `check-site-design.test.ts -t "spec agreement"` cases are NOT yours and stay red until brief 4 — do not chase them.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
