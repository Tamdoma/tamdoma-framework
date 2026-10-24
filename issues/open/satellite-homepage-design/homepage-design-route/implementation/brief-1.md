# Sub-brief 1: design-satellite-homepage skill surface + instructions check

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-design-route-u1`
Plan ref: `plan.md` D1, D7, D12, implementation notes N3/N4/N9. Brief done-criteria 2 and 3 (gate-file part).

## 1. Goal

Create `.claude/skills/design-satellite-homepage/` — SKILL.md (routed skill, `network-plan` + `default` routes, opus-5-5), the three subroutine markdown files, `verification-gates.json`, and `scripts/check-design-instructions.ts` — so criteria 2 (instructions carry only industry, copy, sidecar, photos, direction + the renderer's functional rules, with a drift check) and the gate-binding half of 3 hold.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — all 4 cases pass.
2. `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts --test-name-pattern 'gate file'` — the gate-binding case passes.
3. `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0 and its stdout contains `site-design`.
4. SKILL.md frontmatter parses: `model: claude-opus-5-5`, `effort: medium`, `routes` keys exactly `network-plan` and `default`, no `batch:`/`parallelizable`/`unit_execution`/`parallel_mode` keys.

## 3. Read-first list

- `.claude/skills/test-rendered-satellite-batch/SKILL.md` (the SKILL.md shape to copy: frontmatter + inject-context lines + Work section).
- `.claude/skills/dev-render-satellite/SKILL.md` routes frontmatter (`routes:` maps route name → subroutine paths relative to `subroutines/`).
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — `BINDING_RULE` (lines ~48-60) and `DESIGN_MIN_RENDERER` (~line 80).
- `.claude/skills/_shared/libraries/homepage-design.ts` — `HomepageDesignManifest` interface and `HomepageDesignFont` (~lines 30-55, 100-140).
- `.claude/skills/_shared/schemas/semantic-carrier-contract.ts` (entire file, 16 lines).
- `.claude/skills/design-create-design-system/verification-gates.json` (gate file shape).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` and `homepage-directions.test.ts` (the assertions; never edit).
- `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` — the palette object shape.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (create all):

- `.claude/skills/design-satellite-homepage/SKILL.md` — frontmatter:
  ```yaml
  name: design-satellite-homepage
  description: <one or two sentences: writes the network homepage directions file and each site's saved homepage design; renderer enforces bindings and head/chrome>
  context: fork
  agent: general-purpose
  background: true
  model: claude-opus-5-5
  effort: medium
  allowed-tools: [Read, Write, Bash]
  argument-hint: "[handoff-json-path]"
  argument-kind: handoff
  output-type: log
  inputs:
    required:
      - key: network_id
        type: string
      - key: manifest_path
        type: path
    optional:
      - key: directions_path
        type: path
      - key: network_config_path
        type: path
  routes:
    network-plan: [units/network-plan]
    default: [units/site-design, repairs/site-design-repair]
  ```
  Then the same `!` inject-context lines `test-rendered-satellite-batch` uses (pages 1–10), then a short `# Design Satellite Homepage` body: "Handoff path: $ARGUMENTS", a **Phase lane** section for the orchestrator (contract below), and a **Work** section telling the worker to read `inputs.manifest_path` + `work.items[].spec_path` and write the log-facts log to `outputs.log_path` with `units[]` naming every dispatched `unit_id`.

  The Phase lane section states this orchestrator contract verbatim in substance:
  1. Run `bun .claude/skills/design-satellite-homepage/scripts/design-prep.ts <network_id>` and read `<network_root>/00-network/homepage-design-prep.json`.
  2. When prep emits `homepage-design-handoffs/network-plan.json`, dispatch it first (one session).
  3. After the plan dispatch returns, re-run `design-prep.ts`, then dispatch (a) `display-copy-handoffs/<site>.json` on `write-satellite-content` for `needs_display_copy` sites, (b) `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network <id> --sites <ids>` for `needs_photo_gate` sites (operator-driven reply path), (c) site design handoffs in parallel, max 5.
  4. After each returned dispatch, run `record-design-step.ts --handoff <path> --step <plan|design|repair|display-copy> --site <id|-> --revision <n|null>`.
  5. When prep emits zero handoffs at entry, close the phase with `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`; otherwise close with `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.

- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — subroutine frontmatter `inputs.required`: `directions_path` (path), `network_config_path` (path). Body: read the config at `network_config_path`; write `<directions_path>` as a JSON array `[{site_id, direction}]` with exactly one direction per site listed in the spec; every direction names only industry-derived design ideas — never the client's name, brand, business_name_override, or domain, and no two sites share a direction. It runs `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <directions_path> <network_config_path>` before finishing and fixes+reruns on failure.

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — subroutine frontmatter `inputs.required`: `spec_path` (path). Body sections:
  - **Inputs**: the spec file at `work.items[0].spec_path` (YAML: `unit`, `site_id`, `industry`, `direction`, `home_body_path`, `home_display_path`, `photos_path`, `output_dir`, optional `repair: {reasons, revision, repairs_used}`); the site's verified home body, `home-display.json` sidecar and photos JSON at those spec paths. Give the design nothing else: no layout, no style guide, no section list, no catalog — the industry and the direction are the only steering.
  - **Functional rules** — quote `BINDING_RULE` verbatim (copy the exact 8 lines from `homepage-design-render.ts` lines 50-58, in a fenced block). Add the renderer-owned statement: the renderer owns `<head>`, the site header/chrome, nav chrome and the favicon; `home.html` is the `<body>` inner fragment only. Add the semantic-carrier rule: every element carrying text must carry exactly one surface class `bg-surface-{base,card,elevated}` and exactly one text-role class `text-role-{body,heading,muted,link,inverse}` (the palette's `semantic.colors.<scheme>.surface_foreground` declarations are what those classes resolve to).
  - **Output contract**: write under `<site_root>/05-design-system/homepage-design/` (`output_dir` in the spec resolves inside it): `manifest.json` exactly the `HomepageDesignManifest` shape — `{manifest_version: 1, direction: <spec direction>, palette: <tokens-yaml object per satellite-tokens.schema.json>, fonts: [<HomepageDesignFont entries>], revision, repairs_used, acceptance: null}`; `home.html` (the bound body fragment); `home.css` (verbatim design styles, styling only `bg-surface-*`/`text-role-*` carriers and `var(--design-font-heading)`/`var(--design-font-body)` hooks). For a create/redesign unit: `revision: 1` (or previous+1 for an operator-named redesign where the spec carries `repair: null` — spec `repairs_used`/`revision` fields absent means revision 1, repairs_used 0). For a repair unit (`spec.repair` present): `revision = spec.repair.revision`, `repairs_used = spec.repair.repairs_used + 1`... — wait, read this carefully: the spec's `repair.revision` is the manifest revision the worker raises to, and `repairs_used` becomes 1. Keep the rule as the spec defines: `revision: repair.revision`, `repairs_used: 1`. `acceptance: null`.
  - **Fonts**: for each chosen family run `bun .claude/skills/design-satellite-homepage/scripts/fetch-font.ts <family_id> <role> <fallback> <design_dir>`; it prints the manifest `fonts[]` entry JSON to stdout — paste it verbatim into `manifest.json`. A refusal exit (non-open licence or API error) means pick another family; never hand-write font files.
  - **Log**: write `outputs.log_path` as a log-facts log: frontmatter `skill`, `result: DONE`, `coverage: complete`, `units: [{unit_id: <id>, result: done, outputs: [<design dir path>], findings: []}]`.

- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — applies only when the spec carries a `repair` object. Restates the same output contract; the worker re-reads the existing `homepage-design/` files, applies the `repair.reasons` (binding-repair evidence or reviewer reasons) as the steering input, and writes the updated design with `revision`/`repairs_used` per the spec rule above.

- `.claude/skills/design-satellite-homepage/verification-gates.json`:
  ```json
  {
    "$schema": "verification-gates-v1",
    "skill": "design-satellite-homepage",
    "gates": [
      {
        "id": "homepage-directions-valid",
        "routes": ["network-plan"],
        "blocking": true,
        "type": "script",
        "script": "scripts/check-homepage-directions.ts",
        "args": ["${directions_path}", "${network_config_path}"],
        "description": "Refuses a directions file that names the client/brand/domain, duplicates a direction, or fails set-exact site coverage.",
        "timeout_ms": 15000
      }
    ]
  }
  ```

- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — CLI:
  - `--check-subroutines`: read `../subroutines/units/site-design.md` (resolve relative to the script's own dir), assert it contains the `BINDING_RULE` text verbatim (import `{ BINDING_RULE }` from `../../dev-render-satellite/scripts/homepage-design-render`; the embedded fenced block must equal `BINDING_RULE`), contains the semantic-carrier rule naming `bg-surface-` + `text-role-` (import the role arrays from `../../_shared/schemas/semantic-carrier-contract`), and the renderer-owned head/chrome statement; also scan `network-plan.md` + `site-design-repair.md` for forbidden steering content — reject on the literal field-name tokens `style_hints`, `section_list`, `layout_catalog`, `layout:` in subroutine prose. Print `OK site-design` (+ the other names) and exit 0; on any failure print the rule name and file, exit 1.
  - `--spec <file>`: parse the YAML (js-yaml, already a dep). Allow sets differ by `unit`: `unit: 'network-plan'` → keys ⊆ `{unit, industry, site_ids, directions_path, output}`; `unit: 'site'` → keys ⊆ `{unit, site_id, industry, direction, home_body_path, home_display_path, photos_path, output_dir, repair}`; `repair` object keys ⊆ `{reasons, revision, repairs_used}`. An undeclared key fails exit 1 naming the key; valid prints nothing extra, exit 0.
  - Usage errors → stderr + exit 2.

## 5. Do-not

- Do not edit any test file — a red planned test is a mismatch, not a fix target.
- Do not write `design-prep.ts`, `check-homepage-directions.ts`, `fetch-font.ts`, `record-design-step.ts` — unit 2 owns them.
- Do not touch `satellite-network-v2.md`, `package.json`, drivers, or `gate-repairs.ts` — units 3/4 own them.
- Do not add `kit/`, `libraries/`, `docs`, `inputs` fields beyond those listed, or a `batch:` block.
- Exception: return a mismatch (conflicting requirement + smallest brief correction) rather than widening scope; a revised brief from A authorizes any change.

Reasons restated: tests are A-owned proofs; unit boundaries keep waves parallel; frontmatter pins are locked plan decisions.

## 6. Ordered steps

1. Write `verification-gates.json`, `subroutines/units/network-plan.md`, `subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` (criteria 2, 3).
2. Write `scripts/check-design-instructions.ts` (criterion 1).
3. Write `SKILL.md` (criteria 2, 4).
4. Run the two targeted commands; iterate until green.

Size: ~6 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`
- `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts --test-name-pattern 'gate file'`
- `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines`

Run tests through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria green; commit your chunk on the worktree's current branch with message `feat(homepage-design-route): design-satellite-homepage skill surface and instructions check` and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
