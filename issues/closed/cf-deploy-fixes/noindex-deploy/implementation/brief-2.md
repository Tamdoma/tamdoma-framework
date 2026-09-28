# Brief 2: all-noindex doc updates

## 1. Goal

Implement plan D10 for leaf `noindex-deploy`: every agent-doc claim describing the finalizer/sitemap requirement gains the all-noindex exception, with version numbers matching the new contracts.

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/noindex-deploy-u2` (detached at leaf HEAD). Commit only this brief's chunk there.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/SKILL.md` prep invariant (:234) and bring-up sitemap invariant (:241) state the all-noindex exception.
2. `subroutines/prep/emit-deploy-config.md` step 1 states the finalizer-pair skip when the built dist is all-noindex and the build-before-prep requirement (prep does not build; no local dist means no skip).
3. `kit/quickref.md` bring-up sitemap claim (:6), seed `_schema_version` (:29, :32, `3.0.0` to `4.0.0`), and artifact-authority claim (:105) match the new behavior; `finalizer_contract_version` is described as omitted when the pair check was skipped.
4. No other sentence in the three files contradicts the new behavior (grep-verified per file).

## 3. Read-first list

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/cf-deploy-fixes/noindex-deploy/plan.md` (D5-D8, D10, L1 for exact behavior wording)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (:230-245)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (Procedure)
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` (:1-10, :25-35, :100-110)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

Owns: `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `kit/quickref.md` under `.claude/skills/dev-cf-workers-deploy/`. No prerequisites; independent of the code brief. Binding facts (do not re-derive): skip reason string `all_noindex`; prep evidence field `sitemap_skip: { reason, page_count }`; project config version `4.0.0`; prep evidence version `3.0.0`; `finalizer_contract_version` optional, omitted on skip; bring-up records `sitemap_verification: { skipped: true, reason: "all_noindex" }`; dry-run unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch code, schemas, or tests: owned by brief 1; parallel edits would conflict on cherry-pick.
- Do not rewrite surrounding doc sections: minimal diffs keep review cheap and avoid stale-claim drift.
- Do not change scope or an interface on conflict: return a mismatch with evidence instead; the exception is a revised brief from B authorizing that change.
- Reasons restated: file ownership prevents pick conflicts; minimal diffs prevent new stale claims; mismatch return keeps the plan authoritative; B revision is the only exception.

## 6. Ordered steps

1. Grep each owned file for `sitemap|finalizer|artifact_authority|3\.0\.0|2\.0\.0` and list every claim describing the changed surface (criterion 4).
2. Edit `SKILL.md` invariants (criterion 1).
3. Edit `emit-deploy-config.md` step 1 (criterion 2).
4. Edit `kit/quickref.md` lines (criterion 3).
5. Re-grep to confirm no contradicting sentence remains (criterion 4).

Advisory size: about 3 files, under 14 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root after `bun install`:

```sh
export AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d
bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with checks passing. Paste command results and the before/after grep hit lists.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
