# Brief 4b: blueprint + map wiring (re-delegation)

Supersedes `brief-4.md`: workers sa-4 and sa-5 produced zero edits (verified via `git status` and `grep` on all four targets — blueprint still names `arch-create-ia`). Remainder equals the full original scope; no landed work to avoid.

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/planner-provider-file`. All paths below are relative to it. Do not touch `issues/` in the worktree.

## 1. Goal

Implement plan decisions D11 and D12: the `per-site-ia` phase names the planner across blueprint, enumeration test, runbook, and input map, and the dead `site-tree.json` map entries point at the real artifact.

## 2. Numbered acceptance criteria

- AC1: `.claude/workspaces/seo/blueprints/satellite-network.md` `per-site-ia` phase skill is `arch-differentiate-satellite-anatomy`; nothing else in the manifest changes.
- AC2: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `expectedPhases` `per-site-ia` row (line ~53) names `arch-differentiate-satellite-anatomy`; nothing else changes.
- AC3: `.claude/workspaces/seo/satellite-network/runbook.md` row 3 skill cell names `arch-differentiate-satellite-anatomy` and the note says the phase generates `03-ia/sitemap.json`; no other row changes.
- AC4: `.claude/workspaces/seo/satellite-network/phase-input-map.json` `per-site-ia` is exactly `["01-persona/persona.json", "00-network/providers.json"]`, and the three `03-ia/site-tree.json` entries become `03-ia/sitemap.json`; `grep -rn "site-tree\.json" .claude/` returns nothing.
- AC5: Section 7 commands pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md` (lines 1–30: phase manifest pattern to copy exactly, including key order)
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/runbook.md` (Phase Reference table)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`expectedPhases`, `normalizePhase` — field order is significant)
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files: the four files in AC1–AC4. Nothing else.

Binding facts: skill name `arch-differentiate-satellite-anatomy` spelled exactly; map order `01-persona/persona.json` first, `00-network/providers.json` second; rename target `03-ia/sitemap.json` in the `per-site-design-system`, `per-site-schema-discovery`, and `per-site-authority-links` entries only.

## 5. Do-not, reasons and exceptions

- Do not touch `arch-create-ia`, wrapper/ledger code, wrapper tests, or planner files: excluded or owned by brief 5 / landed briefs. Exception: none.
- Do not reword other blueprint phases, runbook rows, or map entries: the enumeration test stringifies phases exactly. Exception: none.
- Do not add phases or change checkpoint/parallel flags: locked blueprint scope. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because each guards exact-match tests or another brief's scope; the only way past one is a mismatch return plus a revised brief from B.

## 6. Ordered steps

1. Edit the blueprint manifest (AC1) and the enumeration-test row (AC2), preserving key/field order.
2. Edit runbook row 3 (AC3) and the phase-input map (AC4).
3. Grep `site-tree\.json` + `arch-create-ia` in the four files to confirm the intended before/after; run section 7 (AC5).

Advisory size: about 4 files, under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results. One-liner-class edits per file; no new tests owed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
