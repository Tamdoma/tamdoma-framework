# Brief-4: blueprints (U4, wave 2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/foundation-check-split-u4

## 1. Goal

Implement plan D1, D2 and D10 in the three in-scope blueprints and the phase
split test: split the foundation phase into data then component checks with
their owners, migrate test (d). Prerequisite: U2 has landed (routes resolve).

## 2. Numbered acceptance criteria

1. Each of local-business-website, advertising-landing-page and global
   `_template` replaces `development-foundation-verify` with
   `development-foundation-data-verify` (skill test-verify, scope foundation,
   route foundation-data, repairs_with dev-extract-batch) followed by
   `development-foundation-component-verify` (skill test-verify, scope
   foundation, route foundation-component, repairs_with dev-build-astro),
   both before page-assembly-prep.
2. Each blueprint's Phase Contracts tables re-point handoff and barrier rows
   through data then component (chain: data-extraction-finalize to data to
   component to page-assembly-prep); new PCC rows use the next free IDs;
   prose verification lists name the new phases.
3. `bun run contracts:verify` reports no new findings vs base in any of the
   three blueprints (for `_template`, mirror whatever pattern keeps it green
   at base).
4. Test (d) migrates per D10: repairs_with names a batch skill or the explicit
   allowlist `{(dev-build-astro, apply-change)}` with a comment citing this
   leaf; no other assertion weakens.
5. New split-phase assertions: in the three blueprints both phases exist,
   data precedes component precedes page-assembly-prep, owners match
   criterion 1.
6. national-brand-website, ecommerce-website and satellite blueprints have
   zero diff; `bun test
   ./.claude/hooks/tests/blueprint-phase-split.test.ts` is green.

## 3. Read-first list

- This skill folder's `ponytail.md` (at
  /home/ivan/.pi/agent/skills/implement-issue/ponytail.md).
- The three blueprint phase blocks and their Phase Contracts tables (LBW
  phases ~L163, PCC rows ~L534 and ~L1521-1546; landing ~L123, ~L359,
  ~L1344-1358; _template ~L89, ~L175).
- `.claude/hooks/tests/blueprint-phase-split.test.ts` tests (c) and (d).
- Plan D1/D2/D9/D10 in
  /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-owners/foundation-check-split/plan.md.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- The three blueprint `.md` files: criteria 1-2.
- `.claude/hooks/tests/blueprint-phase-split.test.ts`: criteria 4-5.
- Chunks that must land first: U2 (test-verify routes). Paths owned: the four
  files above. Shared test resource: none. Consumed output: U2's routes.

## 5. Do-not, reasons and exceptions

- Do not edit national-brand, ecommerce or satellite blueprints: criterion 5
  of the brief requires zero diff there. No exception.
- Do not edit skills, scripts or other tests: sibling units own them.
  Exception: a revised brief from A.
- Do not weaken any assertion besides test (d), and test (d) only per D10
  with the explicit allowlist. Reason: structural pins guard all blueprints.
  Exception: a revised brief from A citing the contradicting source.
- Do not touch `.claude/hooks/checksums.json`: U5 regenerates it last. No
  exception.
- Do not change scope or an interface on a conflict; return a mismatch with
  evidence to the plan author. Exception: a revised brief from A authorizing
  that change.
- Restated: out-of-scope blueprints, sibling files, checksums and other
  assertions stay untouched because scope and parallel units depend on them;
  conflicts come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the three blueprint blocks plus tests (c)/(d) (criteria 1-5).
2. Record base `contracts:verify` findings for the three blueprints before
   editing.
3. Edit frontmatter phases, contracts rows (next free PCC IDs) and prose.
4. Migrate test (d), add split-phase assertions.
5. Run the scoped suite and contracts:verify; compare findings vs base
   (criteria 3, 6); confirm zero diff on out-of-scope blueprints.
6. Run the section 7 command.
7. Commit only the four owned files with the Test-Change trailer from
   section 8.
8. Fill the section 8 report and return the commit ID.

Advisory size: 4 files, under 16 turns.

## 7. Commands

Scoped suite (run after installing deps):

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts
```

Resolved changed-tests command:

```bash
export AKROGON_BASE=9d839dc0bb0b022437788e26c9576845851eb1f7
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run nothing else: no criterion proofs, no other checks.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, both commands in section 7 are green, and one
commit with the trailer below is returned. End the commit message with:

```text
Test-Change: .claude/hooks/tests/blueprint-phase-split.test.ts migrated test (d) per D10 and added split-phase assertions; no other expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
