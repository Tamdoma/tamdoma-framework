# Brief 14 (repair): plan-output identity, atomic drift halt, init guards, doc fixes

## 1. Goal

Repair review-B F1-F3 and the actionable nits (A-N1, A-N2, B-N1, B-N2, B-N3, B-N4). A-N3 and A-N4
need no action (reviewer-marked correct/harmless). All changes are small and confined to the plan
skill, the ledger CLI, and two docs.

## 2. Numbered acceptance criteria

1. (B-F1) `link-plan.json` and `dilutors.json` carry the config `site_id` (`site-1` style), matching
   the deleted recorded bytes and the design "config's `site_id` is used" exclusion. Thread the id
   from `network-plan.ts` into `allocateSiteLinks`; `<site_id>:<slug>` link-id derivation and all
   allocation math stay unchanged. Test pins `site_id === 'site-1'` on both files.
2. (B-F2) A drift halt precedes every rename: pass 2 stages and drift-checks all affected sites
   first, then renames all staged files. A new test with two snapshotted sites, where only the
   second drifts, proves no final-path file changed (bytes + mtimes) after the halt. Single-site
   behavior unchanged.
3. (B-F3) `entity-intake.md:38` says `persona_id`, not `persona.id`.
4. (A-N1) `NO_UPDATE_TARGET` fires only on `_schema_version '0.4.0'` ledgers; a matching-hash rerun
   on a finished 0.3.0 ledger is the silent no-op. Test both.
5. (A-N2) `runInit` halts `INIT_CONTROL_ROOT_MISMATCH` when `--control-root` (normalized) differs
   from the resolved network control root; export the guard from `init.ts` and apply the same check
   in `runPlan`. Tests cover divergent roots on both routes.
6. (B-N1) init writes `persona-seeds.json` before `createNetworkLedger`, so a crash between the two
   self-heals on rerun. Test: seeds present without ledger, rerun completes and writes nothing new
   on the third run. (Rationale: no reader consumes seeds without a ledger, and create still
   refuses overwrite.)
7. (B-N2) The `ForbiddenRule` scope collapse is documented honestly: a comment on the interface
   states `outside_qapage`/`outside_question` are enforced as any-depth with path exceptions
   (fail-closed). No behavior change.
8. (B-N3) CLI `--entry`/`--fields` JSON parsing throws a typed `HALT: LEDGER_CLI_INVALID_JSON`
   naming the flag instead of an untyped SyntaxError. Test both flags.
9. (B-N4) update-ledger.md:14 reworded so no line pairs Write/Edit with a ledger path term (drop
   the "Never Write or Edit" phrasing in favor of a CLI-only statement); the instruction grep test
   stays green.
10. All plan-skill, ledger-workspace, image-slot, and fixture tests pass; no other file changes.

## 3. Read-first list

- Review-B F1-F3, N1-N4 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/review-B.md`)
- Review-A N1-N2 (same folder, `review-A.md`)
- `.claude/skills/arch-plan-satellite-network/scripts/{network-plan,link-allocator,init}.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (`ForbiddenRule` only)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts`
- `.claude/skills/arch-discover-page-schema/entity-intake.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/finalize/update-ledger.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: the three plan scripts + their tests; `schema-mapper.ts` (comment only);
`satellite-ledger-cli.ts` + its test; the two docs. For criterion 1 prefer a required `siteId`
argument on `allocateSiteLinks` (the pinned interface could not express the established content);
update the brief-5 tests accordingly. For criterion 2 keep the per-site `failed`-entry and
`planSiteId` behavior identical; only the rename phase moves after all drift checks.

## 5. Do-not, reasons and exceptions

- Do not change allocation math, quotas, link-id derivation, or any producer module beyond the
  `site_id` threading. Reason: repair, not redesign. Exception: none.
- Do not change `createNetworkLedger`'s signature to take a path. Reason: design-pinned. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: math stays frozen because criteria pin it; the ledger API stays stable because the
  design pins it; `issues/` stays untouched because the lifecycle rejects it; scope changes come
  back as mismatches unless B revises this brief.

## 6. Ordered steps

1. Config site_id threading with file-content tests (criterion 1).
2. Two-phase pass 2 with the two-site no-write drift test (criterion 2).
3. Init guards + seeds reorder with tests (criteria 4-6).
4. CLI JSON halt + tests (criterion 8).
5. Doc fixes + comment (criteria 3, 7, 9).
6. Suite reconciliation (criterion 10); run section 7.

Advisory size: about 7 files, under 28 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new and touched test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-10 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
