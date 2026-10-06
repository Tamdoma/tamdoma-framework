# Implementation report: design-system-contradictions

Base `e612d10ee`, reviewed implementation head `52202e30f`, repair head `e8b0a8b8d` on branch `design-system-contradictions`. Pipeline: U1 scanner → U2 blind judge → U3 second agent → U4 fixer (all separate subagents, per design).

## Done-criteria proof

1. **Scan record** — `implementation/scan.md` (16 candidates, both sides quoted with file:line), `implementation/judge.md` (16 blind picks), `implementation/rows.md` (final classes, verified evidence, typed verdicts, judge blind score 10/10 on evidenced rows).
2. **True rows fixed, one initial commit each** — 5 initial commits on the lane (worker hashes `4caff5f97`, `2776c3675`, `8d583e699`, `451efd142`, `64a2e8daa` cherry-picked to lane hashes below). `git log` shows one commit per row; losing-side grep at head returns no occurrences of "MUST be Google Font" or "cyan-600 | cyan-400" under the skill.
3. **Look-alike/unsure/seed rows unchanged** — `git diff e612d10ee..HEAD --name-only` = `kit/pattern-brief-template.yaml`, `kit/quickref.md` (row 6 repair), `libraries/tailwind-colors.md`, `libraries/wcag-contrast.md` (row 8 prose only — zero table rows in its diff); `description:` frontmatter untouched; no file outside the skill touched.

## Fix commits (lane hashes)

| Lane | Worker | Row | Fix |
|---|---|---|---|
| `9ceef3b64` | `4caff5f97` | 1 | Info → blue family: Blue header gains "(Info)", Cyan/Sky block removed, semantic row `cyan-600/400` → `blue-600/400`; F1 repair restores cyan shades without the Info label |
| `89ac9068d` | `2776c3675` | 2 | "MUST be Google Font" → "any source is valid" (`pattern-brief-template.yaml:56,59`) |
| `213bbeff1` | `8d583e699` | 5 | Accent example `brand-600` → `brand-700` (teal-600 computes 3.7443, fails the file's own both-ways 4.5 contract; teal-700 = 5.4733) |
| `fab0bb564` | `451efd142` | 6 | `typography_class` → `discovery_answers.typography_class` (`:56,59`; field confirmed at SKILL.md:263) |
| `52202e30f` | `64a2e8daa` | 8 | "-600 or darker guarantees AA" restricted to named passing families (`tailwind-colors.md`, `wcag-contrast.md:107` prose) |

All commits carry `k4-policy` prefix: every accepted row was evidence-decided with the judge's pick; no count-rule ties occurred. No existing test or fixture changed. Row 5 changes a byte-stable fenced CSS output example. Its K4 functional proof is recorded below. Absence of losing strings in hook/workflow/test/script files does not exempt an output example from that proof.

## Seed candidates for later issues

Cross-boundary rows (outside side, or sibling-owned surface): 3 (large-text px def vs `contrast-core.ts` 24px), 4 (`per-site-design-system` vs v2 absent-token list — skill side confirmed live via `verification-gates.json:7` + fixture consumer), 9–11 (`wcag-contrast.md` tables — sibling `stale-and-math-facts` owns), 12 (3:1 large-text doc vs enforced 4.5 gate). Row 9's green-600 "4.5 AA" and row 10's gray-500 "4.6 AA" are computed wrong — full per-row diffs in `scan.md`/`rows.md`.

## K11 recordings (unused-looking or externally-decided text kept)

- Row 4: `per-site-design-system` dispatch text (SKILL.md:182,319, satellite-tokens.md:28) — phase is live for gate+fixture consumers; blueprint-absent-token check does not reach skill files.
- Rows 3/12: `18px`/`14px` large-text doc phrasing stays — deciding side outside the skill.

## Commands run (wall time, exit)

| Command | Base `e612d10ee` | Head `52202e30f` |
|---|---|---|
| `bun run hooks:parity` | 17 pass (1.1s) | 17 pass (1.1s) |
| `bun run contracts:verify` | ok (2 pre-existing warnings, test-audit-backlink-portfolio) | same |
| `bun run hooks:selftest` | 2196 pass (119.8s) | 2196 pass (115.1s) |
| `bun run test:token-contrast` | pass (0.03s) | pass (0.03s) |

Logs: `${TMPDIR}/dsc/{base,head}-*.log`. `bun install` run first (lesson 2026-10-05). No check regressed vs base; base itself green.

## Changed files and reasons

- `.claude/skills/design-create-design-system/kit/pattern-brief-template.yaml` — rows 2, 6
- `.claude/skills/design-create-design-system/kit/quickref.md` — F2, remaining row 6 occurrence
- `.claude/skills/design-create-design-system/libraries/tailwind-colors.md` — rows 1, 5, 8
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` — row 8 prose occurrence only
- Leaf artifacts: `implementation/{scan,judge,rows,fixes,report}.md`, `implementation/brief-{1..4}.md`

## Known limitations

- Judge blind-score denominator counts outside-evidence seed rows 3 and 12; in-skill-only count is 5/5 (100% either way).

## Unverified criteria

None.

## check.repair — 2026-10-05

- F1: `f8c3d5db2` restores the original eleven cyan shades under `### Cyan/Sky`, retaining blue Info assignments. The only contradictory content was the Info association, not the cyan data.
- F2: `524420f60` changes the remaining quickref condition from `typography_class` to `discovery_answers.typography_class`. The chosen side now appears at every occurrence.
- F3: `e8b0a8b8d` records proof for row 5. This is an evidence-only commit because the corrected CSS already meets the contract; its artifacts live in this authoritative leaf rather than the code worktree.

### Row 5 byte-stable CSS proof

Old output: `--color-brand-accent: var(--color-brand-600);  /* 4.5:1 on white */`.
New output: `--color-brand-accent: var(--color-brand-700);  /* 5.47:1 on white */`.
Evidence: the library's existing both-ways ≥4.5 contract, live `contrast-core.ts` formula, and parsed example declarations. The old computed expectation is `3.7442568195065666`; the new computed expectation is `5.473250081210842`. These are reconstructed numeric output probes, not previously existing test files. The original example's 4.5 comment is false.

Affected readers: the library mapped by SKILL.md into `full`, `tokens/color-system`, `finalize/brand-tokens`, `finalize/satellite-tokens`, and `targeted/apply-change`, plus deeper-library loads from the kit quickref. The example names `global.css` as its output. No repository parser or existing test directly consumes this Markdown CSS example. The proof parses its actual CSS with the installed PostCSS parser, resolves the accent variable, then calls the existing contrast computation. It tests executable numeric behavior, not prose spelling.

Retained coverage: existing test files and fixtures are unchanged, counts do not decrease. The old and new numeric probes each contain one case and one assertion. Both matching probes pass, and both cross-directions fail. The CSS diff remains limited to row 5's selected shade and numeric comment; all primitive declarations and the tint/on-accent declarations stay unchanged.

Run from the issue worktree:

```sh
leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions
old_example=$(mktemp)
git show e612d10ee:.claude/skills/design-create-design-system/libraries/tailwind-colors.md > "$old_example"
bun "$leaf/implementation/teal-example-proof.ts" "$old_example" 3.7442568195065666
bun "$leaf/implementation/teal-example-proof.ts" .claude/skills/design-create-design-system/libraries/tailwind-colors.md 3.7442568195065666
bun "$leaf/implementation/teal-example-proof.ts" "$old_example" 5.473250081210842
bun "$leaf/implementation/teal-example-proof.ts" .claude/skills/design-create-design-system/libraries/tailwind-colors.md 5.473250081210842
rm "$old_example"
```

Results in command order: exit 0, exit 1 (`ERR_ASSERTION`, actual 5.473250081210842 versus old expected 3.7442568195065666), exit 1 (`ERR_ASSERTION`, actual 3.7442568195065666 versus new expected 5.473250081210842), exit 0. Both failing terminal outputs are retained in `implementation/teal-old-on-new.log` and `implementation/teal-new-on-old.log`.

### Repair verification

Repair head `e8b0a8b8d`: `bun install` completed with no dependency changes. `hooks:parity` 17 pass, `contracts:verify` ok with unchanged warnings, `hooks:selftest` 2196 pass (114.56s), `test:token-contrast` self-test PASS plus 1 runner test pass. Configured `checks.test` and `checks.test_changed` combined commands also exited 0 with the configured AKROGON_BASE. Logs are under `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.JZBwgiYboH`. Merge checks belong to the merge phase and were not run here.

Done-criteria rechecked: all scan/decision artifacts remain present; every accepted row has its named initial commit and each repair has its own named commit. A live losing-side search returned no unqualified typography_class, Google Font mandate, cyan Info mapping, or Cyan/Sky Info header. Cyan's eleven shade declarations match the base byte-for-byte. Only four owned skill Markdown/YAML files differ from base. SKILL.md, its description, excluded contrast tables, all scripts, existing tests and fixtures are unchanged. No operator actions or Handed to A items remain.

## check.fix — 2026-10-05 (merge-routed red check)

Finding: `bun run framework:verify` red at rebased head `988f1eee2` — nested `hooks:selftest` failed `write-lane-reachability.test.ts:912` ("spawned Bash hook blocks compact…"), a 5000ms timeout on `sh -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"`. Leaf diff: zero code — 4 skill markdown files + leaf artifacts.

Base-run comparison (rule: red with no cause in leaf diff): base worktree at `33d21cb7b`, `bun install`, `bun run framework:verify`. Result: the failing test **passed at base inside framework:verify** ([4018.93ms], line 71 of `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.bSKhrYeXFB/base-verify.log`). The base run itself wedged later: `bun test --isolate ./.claude/hooks/tests` alive 50+ min with zero I/O and zero log writes after ~20:57; killed and worktree removed (incomplete base run recorded — the compared test result was already terminal before the wedge). Concurrent load: a second `framework:verify` (pid 47572, another leaf's merge) ran during both the leaf's red run and the base run.

Rerun at leaf head `988f1eee2`: `bun run framework:verify` fully green — `verify:fast` (hooks:selftest 0 fail including write-lane-reachability) + `verify:core` Done 1875.83s, no failures. Log: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.bSKhrYeXFB/head-verify.log`. Removed regenerate `__pycache__` artifact; worktree clean.

Conclusion: flake under concurrent-suite load (spawn-time budget), not a leaf defect and not a base defect. No code change made; no commits added in this repair.
