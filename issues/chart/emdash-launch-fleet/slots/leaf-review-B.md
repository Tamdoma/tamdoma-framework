# Leaf review B: emdash-launch-fleet

Defects only. Tier **BT** = read or run on main 7197f08c06 on 2026-11-28. `EMDASH` = `.claude/skills/dev-build-emdash`, `FLEET` = `.claude/skills/admin-emdash-fleet`, `DEPLOY` = `.claude/skills/dev-cf-workers-deploy`.

## r2-list-cursor

No defect.

## launch-doc-rules

**1. brief.md, Done-criteria 1: "its "logo file missing" expectation is outdated".**
- Evidence: BT `grep -rn "logo file missing" EMDASH/test` is empty. The real case is `EMDASH/test/launch-preflight.test.ts:150-166`, "AC1 brand: missing logo or favicon halts naming the missing file". It asserts the message contains the absolute `brandDir` for the logo (`:158`) and for the favicon (`:164-165`).
- After the deletion both halves come from convert-fit, whose text is relative ("public/images/brand/favicon.svg and … are both missing", BT `EMDASH/scripts/lib/convert-fit.ts:211-226`). Both `toContain(brandDir)` assertions fail.
- Consequence: the brief names a string that does not exist and leaves the favicon half unnamed. The implementer meets a second red assertion the brief does not authorise changing. Name the case and both halves as outdated.

## fleet-app-root

**1. brief.md, What, bullet 4, and design.md, Owned: `admin-emdash-fleet/subroutines/backup.md` and `subroutines/{backup,health,schedule-install,register,setup}.md`.**
- Evidence: BT `ls FLEET/subroutines` shows only `phases`. The files are `FLEET/subroutines/phases/backup.md`, `health.md`, `schedule-install.md`, `register.md`, `setup.md`.
- Consequence: wrong paths in the owned list.

**2. brief.md, What, bullet 1, and design.md, Owned: only "the six scripts" and the drill's worktree runner are named for the signature change.**
- Evidence: BT `grep -rn "createFleetRunner(" .claude/skills` shows eleven more call sites that the new signature breaks: `FLEET/scripts/backup-site.ts:268,279`, `run-register.ts:116`, `run-restore-drill.ts:473`, `FLEET/test/wrangler-pin.test.ts:72,78,85,93,94`, `FLEET/test/live-probe.ts:159,230`.
- Consequence: three scripts and two test files outside the owned list must change. `live-probe.ts` is a live script, so no unit test shows if it is missed. Only the typecheck does.

**3. brief.md, What, bullet 2, and design.md, Owned: `--repo` is deleted from `run-setup.ts` and `setup.md`.**
- Evidence: BT `FLEET/SKILL.md:75` documents `run-setup.ts --repo <repo_root> --workspace <workspace>`. BT `FLEET/subroutines/phases/setup.md:26` holds the same command line in its body, separate from the `repo_root` input.
- Consequence: `SKILL.md` is not owned, so its command stays and fails `parseArgs` (strict mode rejects the unknown flag). The brief names only setup.md's input, not its command line.

No defect in Done-criteria 2, 3 and 4. For criterion 3, main does refuse: BT `validatePathSecurity("/home/u/.config/emdash-fleet/fleet.yaml", "fleet_path")` returns "must be repo-relative".

## gate-token-proof

**1. brief.md, Done-criteria 3: "Proof: a case in `dev-build-emdash/test/launch-sequence.test.ts` reading the file."**
- Evidence: launch receives `proveGate` as an injected dep, and that test file stubs it (BT `EMDASH/test/launch-sequence.test.ts:282-283,361`). The What puts the write inside the real `proveGate`.
- Consequence: with the stub, the file never holds `proofs.prove` whatever the real code does. The case is green only if the stub is made to write, which proves the stub. The proof belongs in `DEPLOY/test/access-gate.test.ts` on the real `proveGate` (file on disk after the call, before any close). The launch test can only show that launch passes `recordPath`.

**2. design.md, Owned: "`run-upgrade.ts` and `scripts/libraries/upgrade-plan.ts` (path plan probe target, prove call)".**
- Evidence: the probe list is built in `DEPLOY/scripts/libraries/access-gate.ts`, `probeExpectations` (BT `:233`, authed probes are `plan.allowPaths` mapped one to one). `upgrade-plan.ts:63` `FREEZE_ALLOW_PATHS` is the list of Access app destinations (BT `access-gate.ts:113-119`), not a probe list.
- Consequence: an implementer who follows the owned list changes `FREEZE_ALLOW_PATHS` to `/_emdash/api/health`. The Access app then covers only that route and the rest of `/_emdash/api` is ungated during the upgrade freeze. The target change belongs in `probeExpectations`. `upgrade-plan.ts` must stay unchanged. `run-access-gate.ts` path plans (`:82`) get the same probe target from the same function, and the brief does not name that consumer.

**3. design.md, Leaf architecture: four more `proveGate` stubs are not named.**
- Evidence: BT `EMDASH/scripts/spine.ts:421`, `EMDASH/test/upgrade.test.ts:341`, `EMDASH/test/launch-recovery.test.ts:655,767`. The design names `spine.ts` as open and the brief names "the `LaunchDeps` and upgrade deps types".
- Consequence: low. Extra parameters are legal in TypeScript, so these compile unchanged. Named so the plan does not treat them as missed.

No defect in Done-criteria 1, 2 and 4.

## first-boot-acceptance

**1. brief.md, What, bullet 3: "read from the seed at the lookup paths check 5 already uses".**
- Evidence: check 5 reads no seed today. The lookup is in check 1 (BT `EMDASH/scripts/verify-first-boot.ts:196-198`). Check 5 starts at `:864` and reads only `page-entry-map.json` (`:870`).
- Consequence: wrong name. The fork says "the existing lookup paths", which is right. The implementer looks for a seed read in check 5 that is not there, and may add a second copy of the loop instead of sharing check 1's.

**2. brief.md, Done-criteria 3: "finds them at the urlPattern URL".**
- Evidence: a collection's `urlPattern` can be null (BT `EMDASH/scripts/lib/block-mapping.ts:73,91`, and `:253` gives such a collection no `seo` support).
- Consequence: the criterion does not say what check 5 does then. Check 5 also sends `seo: { noIndex: true }` on create (BT `verify-first-boot.ts:926`), which such a collection does not support. Home has route `/`, so its collection very likely has a pattern, but the brief should say that a null pattern fails check 5 with that reason, as it does for a missing `text` field.

No defect in Done-criteria 1 and 2. The media-500 case the design names exists (BT `EMDASH/test/first-boot.test.ts:800`).
