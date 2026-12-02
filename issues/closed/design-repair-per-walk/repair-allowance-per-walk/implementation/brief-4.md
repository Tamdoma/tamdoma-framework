# Brief 4 — U4: check-site-design spec-agreement wiring (leaf repair-allowance-per-walk, W2)

## 1. Goal

Wire the spec-agreement rule into `.claude/skills/_shared/scripts/check-site-design.ts` beside `SITE_PACKAGE_PINNING` — plan decision D6's CLI half. Leaf criterion 7.

## 2. Numbered acceptance criteria

1. When the site's spec at `<dirname(siteRoot)>/00-network/homepage-design-specs/<basename(siteRoot)>.yaml` exists, its `revision` equals the manifest's `revision`, and it carries a key of `cycle`, `repairs_used` or `repair_cycle_id`, a mismatch between spec value and manifest value refuses the save: exit 1 printing `SITE_PACKAGE_SPEC_AGREEMENT` naming the key and both values.
2. Agreement passes silently (no violation output, exit 0 given an otherwise-valid package).
3. The comparison stands down entirely when: the spec file is absent, the spec's `revision` differs from the manifest's, or the key is absent from the spec. Each key stands down on its own.
4. The comparison logic itself is NOT written inline: the script calls `checkPackageSpecAgreement` exported from `../libraries/site-design` (brief 1 lands it before you start) and surfaces its violations exactly the way the existing pinning violations surface. Read the spec yaml once — the file already loads it for pinning around `:177-190`; extend that same read to extract the four bookkeeping keys by presence, keeping the pinning behavior identical.
5. The script header comment gains one sentence noting the spec read now also covers bookkeeping agreement.
6. The planned tests (already committed) pass: the `spec agreement` nested describe in `check-site-design.test.ts` (all 6 cases) AND every pre-existing case in that file. You write and edit no test.

## 3. Read-first list

- `.claude/skills/_shared/scripts/check-site-design.ts` — the spec read and pinning block (`:159-200`), how violations are printed and the exit path
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — the `spec agreement` nested describe: your exact target, including the fixture spec bookkeeping object and the stand-down cases
- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackageSpecAgreement` (present in your worktree because brief 1 landed first), `validateSitePackage`, how `SitePackageViolation` values print
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path (yours alone): `.claude/skills/_shared/scripts/check-site-design.ts`.

Must land first: brief 1 (U1) — `checkPackageSpecAgreement(pkg: SitePackage, specValues: { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown } | null): SitePackageViolation[]` and `repair_cycle_id` on `SitePackage`. Your worktree is created after it lands.

Key detail: build the `specValues` object with key presence preserved — a spec carrying `repair_cycle_id: null` must pass `{ repair_cycle_id: null }` (present key), a spec without the key must omit it entirely. Constructing the object with conditional spreads (`...(key in spec ? { key: spec.key } : {})`) or equivalent.

Shared test resource: none.

The worker worktree creation commit: `93e0c9ccd512bfe7c530d2d74d089e4b3eea9d97` (your `git reset --soft` target if you set work aside).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked after planning; the exception is A's own cited correction.
- Do NOT touch `site-design.ts`, `check-design-instructions.ts` or the subroutines — other briefs own them. The exception is a revised brief from A.
- Do NOT compare when revisions differ. Reason: between emit and save the spec is ahead of the manifest; refusing there would break every legitimate save. No exception.
- Do NOT compare keys absent from the spec. Reason: fixture and legacy specs carry no bookkeeping keys; per-key stand-down is the design's binding. No exception.
- Do NOT change the pinning behavior, the sitemap validation or the exit semantics. Reason: minimal diff. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the 6 target cases. Run them once to confirm the red state (2 fail at planning).
2. Edit `check-site-design.ts`: extend the spec read, build the presence-preserving bookkeeping object, push `checkPackageSpecAgreement` violations through the same output path as pinning, update the header comment.
3. Run `u4-csd` to green.
4. Run `u4-csd-full` (the whole file, no filter) — every pre-existing case must stay green.
5. Commit once, e.g. `feat(repair-allowance-per-walk): check-site-design refuses bookkeeping disagreement with the spec (U4)`.

Advisory size: 1 file and under 12 turns.

## 7. Commands

Run from the worktree root through run-check, citing the printed `check` lines:

```
akrogon run-check --name u4-csd -- bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts -t "spec agreement"
akrogon run-check --name u4-csd-full -- bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0, one commit holds the unit, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
