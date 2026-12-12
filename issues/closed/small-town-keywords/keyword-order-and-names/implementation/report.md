# Implementation report: keyword-order-and-names

Inline mode, slot A implemented the leaf itself. No workers.

Base: `8e582250a540c336253273186290714da0cc1a01` (origin/main at fetch before the first unit and again before verify; branch already sat on it plus the plan test commit `e8fb71258e`, so no rebase moved it).
Head: `bba712ab72` (trailer-only empty commit over `0dcd4e841e` citing the fixture README; tree identical to the verified head).

## Changed files and reasons

Product commit `0c08cd7435` (fix: rank tied volumes by answer place and refuse rejected keyword texts):

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`
  - `cutIdeas`: each row's place is its index in its answer divided by that answer's seed count; rows ordered by place (stable), first entry per keyword kept (its best place), then ordered by volume with the stable `byValueDesc`, sliced at the cap. The A-to-Z tie-break leaves the cut; `candidates.yaml` is still written A to Z and the cap stays 300.
  - New `KEYWORD_REFUSED` code. `buildPlan` (both routes) checks every text the run sends before any write: offering seeds (names, aliases, matched categories, solution-for-industry seeds), city phrases, region phrases. Allowed characters are Unicode letters and marks, decimal digits, space, and `& ' + - . /`; over 80 code points or over 10 words also refuse. A part failing alone is listed once with its record (heading or bullet `file:line`, `facts/services.yaml: aliases.<key>`, `facts/gbp-profiles.yaml: <office>.secondary_categories` or `.primary_category` or `.read_place`, `facts/market.yaml: regions[<i>]`) and suppresses every text built from it; a composite failing only combined is listed with both records. One line lists every refusal with its reasons; nothing is stripped or written.
  - `Named` now carries its `file:line` source; `offeringsChecked` carries seed provenance into `buildPlan` while public `offerings` keeps its signature and output.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`: header names `KEYWORD_REFUSED` among the exit-1 codes.
- `subroutines/prep/{local,national,ecommerce}-offerings.md` step 4 and `subroutines/targeted/select-office.md` step 7: `KEYWORD_REFUSED` halts to the operator, who renames the record (criterion 5).

Test commit `979107020f` (with `Test-Change:` trailer):

- `.claude/hooks/tests/ia-spine.test.ts`: `replayCase` now asks that the recorded candidates cover today's cut instead of equalling it (plan G7); stage 2 header comment names the relaxed replay and the two refusal behaviors. Saved candidates and groups stay the replay input; no file under `fixtures/ia-spine/phrases/` changes (criterion 2 evidence: the diff below names none).
- `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 2 paragraph: today's cut may be smaller than the saved candidates, and a smaller cut alone regenerates nothing.

Census commit `0dcd4e841e`:

- `.claude/test-growth/keyword-order-and-names.md`: reason file for the +165-line `.claude/hooks` test census rise (the four plan steps plus the relaxation), required by `check:test-census` on the first verify.

## Commands and results

All test runs through `akrogon run-check`; logs under this folder's `implementation/`.

- `bun run hooks:typecheck` during implementation: green (no errors).
- `akrogon run-check --name criteria-green1 -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "keyword-order-and-names criterion"` on the uncommitted product code later committed as `0c08cd7435`: 4 pass, 0 fail. Log: `check-criteria-green1-1796928420889-744494.log`.
- Deliberate break for criterion 4 (never red at plan): narrowed the allow-list to letters, decimal digits and space, then `akrogon run-check --name criterion4-break -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "keyword-order-and-names criterion 4"`: 1 fail as required — `plan-keywords: KEYWORD_REFUSED: "glp-1" (refused character "-"; services/glp1.md:1); "heating & cooling" ...; "men's health" ...; "niagen / nad+" ...; "st. john" ...`, expected status 0, received 1. Break reverted before committing. Log: `check-criterion4-break-1796928426935-744880.log`.
- `akrogon run-check --name stage2 -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 2: phrases"` on the uncommitted code later committed as `0c08cd7435` + `979107020f`: 27 pass, 0 fail (3.17s), including every `replayCase` (buffalo, national, e-commerce) and all four criterion steps. Log: `check-stage2-1796928440748-745527.log`.
- `akrogon verify` on `979107020f`: red, only `check:test-census` (+165 lines, no reason file). Log: `check-cheap-1796928493098-750532.log`. Fixed by `0dcd4e841e`.
- `akrogon verify` on `0dcd4e841e`: green (`verify leaf 0dcd4e841e...: green`; setup 0, cheap 0). Logs: `check-setup-1796928513802-753871.log`, `check-cheap-1796928522767-753871.log`.

## Criterion proofs

- Criterion 1: stage 2 step "the cut breaks volume ties by place in the answer, counted against its seed count" — pass on `0c08cd7435` code (criteria-green1 and stage2 runs above).
- Criterion 2: `replayCase` relaxed at implement; all stage 2 replay tests pass on `979107020f` code, and the diff from base names no file under `phrases/<case>/`.
- Criterion 3: stage 2 local multi-record refusal step and national/e-commerce step — pass (status 1, one `KEYWORD_REFUSED` line, no `plan.yaml`/`ideas-tasks.json` written, failing parts not repeated in composites).
- Criterion 4: valid-names step — pass on the committed allow-list; red under the deliberate narrowing recorded above, then restored.
- Criterion 5: the four subroutine docs listed above each carry the `KEYWORD_REFUSED` halt-to-operator instruction; read for review, no test (plan G9).

## Limitations

None known. No paid or model call was made; the recorded runs replay from saved answers.
