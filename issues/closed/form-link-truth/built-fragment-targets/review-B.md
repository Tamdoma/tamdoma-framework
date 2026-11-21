# Slot B review

- Date: 2026-11-21
- Phase: `check.review`
- Base: `45c0e04784eb0e6f1627c743f91f0a9be7fad71b` (`origin/main`)
- Head: `022b74d0668841d47f9e727bc4be79a55fe323f8`
- Verdict: `fix`

## Fixes

### F1. Criterion 2 misses the negative text directive and the trailing-slash variant with a fragment

The `fragment-targets` fixture puts both section directives in `dist/index.html:4-5`, which has `id="section"`. Plain dead IDs prove ordinary fragment failures and leave a bug that skips every text directive undetected. The fixture checks `/About#gone`, a case variant, while `ok-variations` checks `/about/` without a fragment. A trailing-slash variant with a missing fragment could gain an extra `missing-fragment` finding and both fixtures would pass.

The mandated full self-test passed with both defects deliberately injected in memory and the checkout unchanged (`check review-b-c2-coverage: 0`, `implementation/check-review-b-c2-coverage-1795258623539-990089.log`). The brief's criterion 2 explicitly requires the directive to fail when the named ID is absent and the slash variant to emit only `variant-of`. Add both inputs to the existing `fragment-targets` proof and run the planned self-test after updating the fixture and expected output. Correct the C2 proof account in the implementation report. The earlier red from missing `here` and `section` fixture IDs demonstrates that unexpected findings fail the assertion. It does not exercise either missing path.

### F2. Post-build instructions still direct fragment repairs to the link

`dev-build-astro/SKILL.md:305` routes `build-verify` through `subroutines/phases/post-build-gate.md`. Both updated gate descriptions (lines 118 and 295) include `missing-fragment` in the failures, then tell the build runner to replace every affected href at its origin. The combined row at line 347 repeats that default for both emitted finding prefixes before adding the fragment-specific guidance. For the Buffalo `#inspection-form` failure in the brief, the same delivered instructions direct a link replacement and explain that the intended form may need to be restored in composition. That leaves the existing wrong-owner instruction in the path that motivated the leaf. Apply the brief's remedy consistently in both descriptions and give `missing-fragment` the separate row specified by D7, so ordinary URL repairs and missing target repairs each identify their owner.

## Verification

- C1: Read the fail-before record `implementation/check-fragment-targets-red-1795258174492-879335.log`. The old gate reported only the case variant. The planned full href-gate self-test passed after the last fixture and implementation edits (`implementation/check-href-gate-selftest-1795258291311-910946.log`), including the same-page and cross-route grouped findings. C2 has the proof gaps above.
- C3: The planned nav-closure self-test passed after the shared-library edit (`implementation/check-nav-closure-selftest-1795258293503-911278.log`). Its imported contracts are unchanged. Only href-gate consumes `resolveHref`.
- Configured `cheap`: Recorded exit 0 in `issues/timings.jsonl` for `implementation/check-cheap-1795258471399-944529.log`. The receipt's verified commit `748e82fb02` has the same tree as the reviewed head. The planned self-test commands ran separately. No runner or planned test was skipped, filtered, or disabled. No proof command was replaced.
- Documentation and pointers: Read both routed gate descriptions and the remediation table, both gate registries, and the held `gate-route-binding-rerecord` draft. The draft names this leaf as a prerequisite. No `AREA.md` changes. F2 concerns the Astro phase document named in the plan.
- No grants or env inputs. Implementation and review logs and the leaf's timing rows show local checks and setup only. No paid or covered live operation. `git diff --check` passed.

## Test-Change trailers

Checked `origin/main..HEAD` against `src/test-files.ts`. The fixture paths match the `fixtures` segment rule. The CLI script does not match that rule and is cited because its planned test body was frozen. No pre-existing fixture or assertion from base was changed or removed. Paths below are relative to `.claude/skills/dev-build-astro/scripts/`.

| Commit | Trailer path | Cited source and judgment |
| --- | --- | --- |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/.build-published.json` | The trailer also mentions `dist/.build-origin.json`. Both new records declare the fixture URL policy and routes used by the CLI. The exact path in the trailer is only `.build-published.json`. The origin record is a new fixture and did not change after planning. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/astro.config.mjs` | Pins the static build, consistent with the built-page fixture and C1/C2. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/dist/index.html` | Adds real href inputs to the gate's fixture, including the brief's reported `#inspection-form`. The directives and variant coverage have the F1 gap. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/dist/about.html` | Supplies existing, contact-form and café IDs and absent targets, consistent with C1/C2. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/dist/products/widget-a.html` | Supplies the main ID and the required `#missing` href. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/dist/_redirects` | Both 200 rewrites target built pages and exercise the terminal ID contract in C2. |
| `614427e32d` | `fixtures/href-gate/fragment-targets/project/dist/docs/spec.pdf` | Provides the exact built non-HTML target from C2. |
| `614427e32d` | `verify-href-gate.js` | Adds the expected detail and grouped output for the new case, citing the self-test addition. The missing array contains 11 fragment findings and one variant finding. |
| `add631807f` | `fixtures/href-gate/fragment-targets/project/dist/index.html` | The prior kept red run showed `#here` had no target on this page. The C2 existing-ID success case justifies supplying it. Expected findings stayed the same. |
| `add631807f` | `fixtures/href-gate/fragment-targets/project/dist/products/widget-a.html` | The same red run showed `/products/widget-a#section` had no target. C2 justifies supplying it for the selected success input. Expected findings stayed the same. |
| `022b74d06` | `verify-href-gate.js` | Trailer-only citation for the frozen script. The range adds the case and preserves existing assertions. |

`748e82fb02` has no `Test-Change` trailer and only changes the phase document.

## 2026-11-21 check.repair

Reviewed both initial verdicts on `022b74d0668841d47f9e727bc4be79a55fe323f8` (base `45c0e04784eb0e6f1627c743f91f0a9be7fad71b`). A reported no Fixes. Repaired head `6b3d0d45e043aff0b9eef7c44387d5a945c3192f`.

**F2 repaired in `6b3d0d45e`.** Before, both `href-gate` descriptions said “Repair replaces each href at its origin,” and the table applied that advice to both finding prefixes. Now both descriptions point to the same Failure Recovery table. The URL-resolution row names its scope, and the dedicated `missing-fragment` row says “If the section should show a form, restore it in composition. If the link points to the wrong target, fix the link at its origin.” The row specifies a server-rendered target ID and a build rerun. Confirmed that both links resolve to the Failure Recovery heading in the phase file.

`check repair-b-href-gate: 0` on the repaired head, `implementation/check-repair-b-href-gate-1795258784163-1100760.log`, ran the planned full href-gate self-test and still reported the fixture's `#inspection-form` finding. The remaining C2 proof gaps are below. The C3 script, fixture and inputs did not change, so its recorded green proof still applies. The worktree was clean and `git diff --check` passed.

### Handed to A

- **F1** — Criterion 2 needs two cases and their expected findings in the existing `bun .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` runner. Add `#section:~:text=term` on a page without `id="section"` and expect `missing-fragment`. Add `/about/#gone` and expect only `variant-of:/about`. Keep the positive directive case, run the full self-test with the updated inputs, and update the implementation proof account. The kept coverage probe in the initial review demonstrates the two gaps.

## 2026-11-21 check.review after repair

Verdict `ready`. Reviewed `37b67b5d4702617fde23e3a439b714d661e3e9f1` against base `45c0e04784eb0e6f1627c743f91f0a9be7fad71b`. The range-diff from the initial review shows the original four commits unchanged and the two repair commits added.

- **F1 closed** in `37b67b5d47`. The existing case now checks `#section:~:text=term` on a page without the ID and retains the success case with the ID. It also checks that `/about/#gone` emits only the URL variant finding. Both new inputs have grouped assertions. A's deliberate break for all text directives suppresses the required finding and turns the test red (`implementation/check-f1-break-directive-1795258858673-1197173.log`). A's variant break affects both case and slash variants. I checked the slash branch independently by adding the fragment check only for trailing-slash variants in memory. The new fixture fails on the extra fragment finding (`check recheck-b-break-slash: 1`, `implementation/check-recheck-b-break-slash-1795258991451-1299783.log)). The planned full href-gate self-test passes on the committed repair head (`check recheck-b-href-gate: 0`, `implementation/check-recheck-b-href-gate-1795259009698-1305606.log`).
- **F2 closed** in `6b3d0d45e`. Both routed descriptions link to Failure Recovery, which has a dedicated missing-fragment row with the server-rendered target, composition and link-source repairs, and build rerun.
- Checked the repair's three `Test-Change` trailers. `dist/about.html` cites C2's missing-ID directive case, `dist/products/widget-a.html` cites C2's trailing-slash-only finding, and `verify-href-gate.js` cites F1 for the added detail and grouped assertions. The two HTML paths match the test-file rule. The script's embedded self-test is included in the frozen citations. All existing expectations were preserved.
- C3 passed on this head (`implementation/check-nav-closure-selftest-1795258879216-1233385.log`). Receipt `28392e63-6f49-4d01-a622-ee8008cad742` records configured `cheap` exit 0 and a completed run for this exact head and tree, with `implementation/check-cheap-1795258912048-1235247.log`. No proof command changed. Review used local setup and checks only. `git diff --check` passed, and the worktree was clean.

## 2026-11-21 merge attempt e19c7ba3-8540-48e6-a6a3-c4cde34e4237

Rebase target `8b476dd775572c231499f06a597569263f36ceed`. Reviewed head before rebase `37b67b5d4702617fde23e3a439b714d661e3e9f1`. Rebased top `3b02872bddeda13ba9af0c496a2282361719069b`. Range-diff from the reviewed branch shows six equivalent patches and no conflict edits. The worktree is clean and the rebased diff passes `git diff --check`.

Land verification receipt `b7c515db-8c58-43e4-85bf-7094c6504b8d` records `bun run framework:verify` exit 1 on that top (`implementation/check-verify-1795270897813-1011437.log`). The sole red test was `c2: a Botpoison form whose SDK script is blocked posts without _botpoison and is a distinct finding` in `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:207`: expected `missing_botpoison_field`, received `no_post`. The form-delivery suite reported 19 pass and 1 fail. Its local browser fixture exercises form submission with intercepted provider requests. The leaf changes the separate href gate, with no touched form-delivery, dependency, or runner files. The same run passed the href-gate and nav-closure fixtures. The exact rebase target has a whole-green merge receipt `680c66b4-de72-41a3-a55a-5a69f9d6b023`.

Started the prescribed unchanged retry `akrogon verify --attempt e19c7ba3-8540-48e6-a6a3-c4cde34e4237`, run `783d7ff7-303c-4a73-ae34-78fadb4ea0e4`. No grant-covered operations are required.

The unchanged retry finished green. Receipt `783d7ff7-303c-4a73-ae34-78fadb4ea0e4` records `bun run framework:verify` exit 0 on `3b02872bddeda13ba9af0c496a2282361719069b` (`implementation/check-verify-1795271714076-1387321.log`). The originally failing Botpoison test passed, along with the href-gate and nav-closure fixtures. The first result was inconsistent with the retry. No code changed between runs.
