# Review A: status-pages-get-a-writer

- Phase: check.review (initial, blind)
- Base: `1b553644eced5c73d531de504bdae29977604141`
- Reviewed head: `3470d74128cdceece51d083a98807252788c03b9`
- Verdict: **fix**

## Evidence used

- `implementation/report.md`: `akrogon verify` green on `3470d7412`.
- C1/C2 run on head: `check c1-c2-mapper: 0` (19 pass). Deliberate break: `check c1-deliberate-break: 1` (5 fail). Restore: `check c1-after-restore: 0`.
- `check c3-render: 0`, `check c5-text-pins: 0` (289 pass), `check mapper-consumers: 0`. All ran on `3470d7412`, after the last change to the test and to each file it exercises.
- Real render rerun here: the 10 `inject-context.ts write-batch` pages over `client-voice-spine/website/happy/.../website-writing-r1-b1.json` on `3470d7412`. Line numbers below are from that render.
- No reruns otherwise. The code has not changed since the cited runs.

## Plan and criteria check

- D1 / C1, C2: the diff is exactly the two planned lines in `map-unit-types.ts`. `classify` is untouched, so URL rules still bind first. The test is at the CLI boundary on hand IA files, with base red, B1, B2 and B3 red at planning and a deliberate break on head.
- D2: the flipped expectation cites the #718 lock. The refusal path is still proven by a LOCAL `SOLUTION` row.
- D3 / C3: the block is in Step 4 with every lock bullet: 40-80 words, no hook or sales copy, H1 plus outcome lines, the confirmation, error and other cases, phones from `inputs.offices`, a time only from a record, and `noindex` with the SEO plan.
- D4: Step 1, the Input list and `kit/contracts.md` all treat `seo.keywords` as used when present.
- D5 / C5: Step 2 reads gbp-profiles, `label` is the locations-record title and never the slug, the field is omitted without the record, and Step 2.6b, Custom Page Fields and contracts list it.
- D6 / C4: the P2 bullet and P4 sentence are present.
- D8 / C6: both statements are in `implementation/report.md`.
- Docs: the changed behavior is described only in the four owned docs. `arch-create-ia/SKILL.md:279` ("SECONDARY — Simple prose wrapper...") and `kit/quickref.md` stay true. No `AREA.md` is in the diff, and no other documented behavior changed.

## Fixes

### F1: The Status pages block does not override the other hero rules in the same worker context

- **Source:** the real write-batch render for a custom-page unit, which a LOCAL plan with `/thank-you` now produces since D1 maps it to `custom-page`. That render (above, on `3470d7412`) holds three hero rules beside the block:
  - line 867, `libraries/writer-brief.md` § Structural outputs: "The hero carries the hook display line, the value proposition and the CTA line (the button label)."
  - line 1868, custom-page Step 8: "Structural outputs per `libraries/writer-brief.md` § Structural outputs", the checklist the writer runs before writing the file.
  - line 576, `kit/contracts.md` Render-Ready Field Contract: "A missing hook, value, or CTA line is reported as a named missing value".
  The block at line 1832 says it "holds over the hero template and the display-line mapping above". It does not name these three rules.
- **Consequence today:** a status-page writer gets two rules that contradict each other. Its own Step 8 structural check demands a hook, value proposition and CTA line, which the block forbids, and the contract says to report them missing, which the block says not to do. Whichever the writer follows, one stated rule is broken. Criterion 3's "a hero of the spec's H1 and the outcome lines only" is not reliably carried as the page-type constraint the brief asks for.
- **Criterion:** brief criterion 3 (the rendered worker holds the Status pages block as a page-type constraint), design point 2 ("no hook, no value proposition, no CTA button line, whatever the hero id").
- **Repair (one sentence, owned file `custom-page.md`):** make the precedence sentence name the three rules. For example: "For these pages it holds over the hero template and the display-line mapping above, the hero line of `libraries/writer-brief.md` § Structural outputs that Step 8 checks, and the missing-line rule in `kit/contracts.md` § Render-Ready Field Contract." Proof: the C3 render command, read at the block.

## Nits

- **N1. National and ecommerce SEO plans lack the outcome title/H1 line.** `national-meta-tag-generation.md` and `ecommerce-meta-tag-generation.md` plan the H1 for NATIONAL and ECOMMERCE status pages. The brief names only the local file, and the report lists this as a limitation. Deferred because it is outside the brief. It becomes a Fix only if a brief or criterion names those scopes' outcome H1s.
- **N2. The `offices` shape in `kit/contracts.md` does not mark `label` optional.** The comment line reads `offices: [{label, phone}]`. Prep (Step 2) omits `label` when the locations record has no title. The `extract-unit-specs.md` text is clear, so no writer misreads it today. It becomes a Fix with a real spec whose label-less entry a reader rejects.
- **N3. Downstream extraction will report a missing value-prop line for status heroes.** `_shared/schemas/section-shape-contract.md:66` and `section-shape-contract.ts:209-210` say a missing hero writer line is reported, never filled. Status heroes have no value-proposition line by the lock's design, so composition and extraction may report it. That reporting is the intended behavior (report, never fill), and no gate halts on it. It becomes a Fix with a real extraction or composition run that stops on a status hero.

## Test-Change and proof audit

- `b866f7f5c` carries the `Test-Change:` trailer for `map-unit-types.test.ts`, citing the #718 lock for the flipped expectation. No later commit touches a test file.
- The planned tests ran through the plan's commands on the reviewed head, after the last change to each test and input. Nothing skips, filters or disables a planned test. The 5 url-rule skips are recorded-session tests that skip on base code too.
- Grants: none, and no paid activity in the artifacts.

## Operator actions

None.
