# Worker brief U3 — display-copy route and batch repair surface (plan wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/home-display-copy-u3` (detached at leaf HEAD `69c9d4a44`; run `bun install --frozen-lockfile --backend=copyfile` there first). U1 already landed: `subroutines/targeted/display-copy.md`, `subroutines/targeted/repair-display.md`, `scripts/check-home-display.ts` and `scripts/home-display.ts` exist — read them before editing docs. `gate-repairs.ts` `ROUTE_KINDS` is owned by U2 — do NOT touch it (revised from the plan, implementation note).

## 1. Goal

Plan decisions D7 and the doc/config half of D6: register the `display-copy` route on `write-satellite-content`, declare the `home-display-complete` blocking gate, and let `write-satellite-batch` dispatch `display` repair units to `targeted/repair-display`.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-content/SKILL.md`: `routes:` gains `display-copy: [targeted/display-copy]`; `inputs.required.mode` enum gains `display-copy`; the `variants` block stays unchanged for the phase routes (the display route's required inputs live on the subroutine frontmatter — see read-first lesson note); `## Outputs` gains `04-content/home-display.json`; if any `inputs` variant lists `mode` values by hand in `when:` matchers, leave them — the route's receiving manifest is the subroutine's, not the variant's.
2. `.claude/skills/write-satellite-content/verification-gates.json`: new blocking gate `{id: "home-display-complete", routes: ["display-copy"], blocking: true, type: "script", script: "scripts/check-home-display.ts", args: ["${network_config_path}", "${network_root}", "${site_id}", "${providers_path}"], description: "...", timeout_ms: 30000}` mirroring `chrome-copy-complete`.
3. `.claude/skills/write-satellite-content/kit/quickref.md`: Modes list gains one line for `display-copy` (one site, writes `04-content/home-display.json`); keep it one line, matching style.
4. `.claude/skills/write-satellite-batch/SKILL.md`: `subroutines.repairs` gains `display: targeted/repair-display`; the unit-handling section gains one line for `display` repair units (rewrite only the named `home-display.json` per its injected subroutine, run no assembly, write no page body or evidence draft — like the `chrome` line).
5. `subroutines/targeted/display-copy.md` already exists (U1) — verify its frontmatter declares `inputs.required` keys `network_config_path` (type path), `network_root` (type path, `path_class: workspace-artifact-root`), `providers_path` (type path), `site_id` (type string) — the gate's `${site_id}` arg binds only because the subroutine declares it (skill-completion resolves `${key}` from `handoff.inputs[key]` typed by `loadDeclaredArgTypes`, first declaration wins; `site_id` is declared nowhere else in this skill today). If a required key is missing from the frontmatter, add it.
6. `subroutines/targeted/repair-display.md` already exists (U1) — verify `name`, `parent_skill`, and `inputs.required` of `path`, `spec_path`, `output_path` (mirroring `repair-chrome.md`); add nothing else.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-homepage-design/home-display-copy/plan.md` — D6, D7 and the implementation note (display-copy.md/repair-display.md moved to U1; gate-repairs.ts moved to U2)
- `.claude/skills/write-satellite-content/SKILL.md` — routes map, inputs.required, Outputs
- `.claude/skills/write-satellite-content/verification-gates.json` — `chrome-copy-complete` precedent
- `.claude/skills/write-satellite-content/kit/quickref.md` — Modes section
- `.claude/skills/write-satellite-batch/SKILL.md` — `subroutines.repairs` and unit-handling bullets (:95–:98)
- `.claude/skills/write-satellite-content/subroutines/targeted/display-copy.md`, `repair-display.md` — landed by U1, verify frontmatter per criterion 5/6
- `.claude/hooks/posttool/skill-completion.ts` :1074 `bindDeclaredKey` and `.claude/hooks/infrastructure/subroutine-registry.ts` `loadDeclaredArgTypes` (:177) — why `site_id` must be declared on the subroutine
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/SKILL.md`, `.claude/skills/write-satellite-content/verification-gates.json`, `.claude/skills/write-satellite-content/kit/quickref.md`, `.claude/skills/write-satellite-batch/SKILL.md`, and frontmatter-only corrections to `subroutines/targeted/display-copy.md` / `repair-display.md` if a declared key is missing.

No code. No test files. The `display-copy.md` subroutine already declares inputs per U1; check and correct.

## 5. Do-not, reasons and exceptions

- Do not edit `gate-repairs.ts` — U2 owns the `ROUTE_KINDS['content-verify']` `'display'` entry (its tests need it; overlap resolved at cherry-pick). Exception: none.
- Do not edit `verify-network.ts`, `home-display.ts`, `check-home-display.ts` or any test. Exception: none.
- Do not change the `prep`/`finalize`/`verify` routes, the `chrome-copy-complete` gate, or existing quickref lines. Exception: none.
- Do not invent a route for `repair-display` — repairs inject by `repair.kind` through `write-satellite-batch`'s `repairs` map, not the parent skill's `routes` map. Exception: none.
- The `mode` enum value must be `display-copy` exactly (handoff `mode` field, matching the route key). Exception: none.
- Return a mismatch with evidence instead of widening scope. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`; read the plan and the landed U1 files.
2. `SKILL.md`: add `display-copy: [targeted/display-copy]` under `verify:` in `routes:`; add `display-copy` to the `mode` enum `values:`; add `04-content/home-display.json` under `## Outputs`.
3. `verification-gates.json`: append the `home-display-complete` gate object to `gates`.
4. `kit/quickref.md`: add the `display-copy` mode line.
5. `write-satellite-batch/SKILL.md`: add `display: targeted/repair-display` under `repairs:` and one unit-handling line mirroring the `chrome` unit line (:95).
6. Verify `display-copy.md` and `repair-display.md` frontmatter against criteria 5/6; patch only missing keys.
7. Confirm `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t catalog` stays green (catalog test) and `bun -e 'JSON.parse(require("fs").readFileSync(".claude/skills/write-satellite-content/verification-gates.json","utf8"))'` parses.
8. Commit on detached HEAD: `feat(home-display-copy): register display-copy route, gate and batch repair surface`.

Advisory: 4–6 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t catalog` — green
- `bun -e 'JSON.parse(require("fs").readFileSync(".claude/skills/write-satellite-content/verification-gates.json","utf8"))'` — exits 0
- `git diff --check` — no whitespace errors

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria met, one commit, commit ID reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
