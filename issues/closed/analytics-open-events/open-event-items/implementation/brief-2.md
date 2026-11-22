# Sub-brief U2: ecommerce-website blueprint input + prose

## 1. Goal

Implement plan decision D7 in the leaf `open-event-items`: the `ecommerce-website` blueprint's `analytics-config` phase passes `inputs.ecommerce_platform: custom` so criterion 5's resolved handoff carries it, and the Phase 4h "E-commerce-specific tracking" text states the open-item rule.

## 2. Acceptance criteria

- `.claude/workspaces/website/blueprints/ecommerce-website.md` frontmatter `analytics-config` phase gains `ecommerce_platform: custom` inside its `inputs:` block (next to `privacy_context_path`), so `handoff-resolver`'s `effectivePhaseInputs` merge puts `inputs.ecommerce_platform: custom` into the resolved handoff.
- The Phase 4h "E-commerce-specific tracking:" prose block (around line 1122) is updated to state that storefront funnel events become a dated open item naming no established owner (replacing or amending the free-prose event list per plan D7).
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t "ecommerce_platform"` passes (the committed leaf case asserts `draft_handoff.inputs.ecommerce_platform === 'custom'` with source `blueprint_phase`).
- `bun test ./.claude/hooks/tests/analytics-preflight-election.test.ts` stays green (it reads the same blueprint frontmatter).

## 3. Read-first list

- `.claude/workspaces/website/blueprints/ecommerce-website.md` frontmatter phase list (~line 151) and Phase 4h prose (~line 1122).
- `.claude/hooks/tests/handoff-resolver.test.ts` — the leaf's new `ecommerce-website analytics-config phase resolves ecommerce_platform` case and the sibling `arch-create-analytics-config` draft test.
- `.claude/hooks/infrastructure/handoff-resolver.ts` `effectivePhaseInputs` (~line 700).
- `.claude/hooks/tests/analytics-preflight-election.test.ts` (blueprint parsing twin).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/workspaces/website/blueprints/ecommerce-website.md` only. Wave: 1, shares it with U1 (script + ACC edits); disjoint paths, no shared test resource. Creation commit: b9a3fdac5ce54e36a1e5fae82ad90b2b9fafa11b.

## 5. Do-not, reasons and exceptions

- Do not edit the planned test case — a red test is a mismatch returned to A.
- Do not change other phases, other blueprints (`local-business-website`, `national-brand-website`, `advertising-landing-page`), or the phase's `skill`/`route`/`scope`/`checkpoint` keys — only the `inputs` addition and the Phase 4h prose.
- Do not run `akrogon verify` — A owns it.
- Never run `git stash`; commit work-in-progress instead, and before returning `git reset --soft <creation commit>` and make one commit.
- Restated: scope changes return as a mismatch; only a revised brief from A authorizes them.

## 6. Ordered steps

1. Read the blueprint frontmatter `analytics-config` phase and Phase 4h section.
2. Add `ecommerce_platform: custom` to the phase `inputs:`.
3. Update the "E-commerce-specific tracking" text to the open-item rule.
4. Run the commands in section 7; commit.

Advisory size: 1 file and under 8 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t "ecommerce_platform"`
- `bun test ./.claude/hooks/tests/analytics-preflight-election.test.ts`

Install deps first if `node_modules` is absent: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

Both commands exit 0; the leaf case reports `custom` with `blueprint_phase` source; the blueprint diff is the two edits only.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
