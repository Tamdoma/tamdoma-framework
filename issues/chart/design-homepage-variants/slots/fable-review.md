# Fable review: design-homepage-variants

Scope: big misses and cost/speed only. Decided forks are not re-argued. Post-merge E2E and Lens testing are out (e2e-proof Correction 3, pre-selection-review Correction), so nothing below proposes them.

## Findings

### FB1 · Variant file layout is undecided, and the live framework assumes one flat HTML file per variant

What was missed: no fork says whether a variant is one self-contained HTML file or a folder (`index.html` + CSS + JS + SVG). The prototype produced folders (`prototype/variants/v1/{index.html,styles.css,sketch.js,logo.svg}`), and every downstream consumer in the live code assumes a flat file named `variant-NN-[style].html`:

- `design-create-mockup/subroutines/prep/variant-planner.md:229-234`: manifest `path` is `variant-NN-[style-name].html`; `_shared/scripts/sync-manifest.sh:31-33` marks a unit complete only when that one file exists.
- `design-create-mockup/subroutines/finalize/variant-assembler.md:935-938`: globs `output_path/variant-*.html` and checks the filename pattern.
- `dev-lens-connector/scripts/generate-gallery.ts:15-16`: the gallery lists only top-level `*.html` and skips `index.html`. A folder-per-variant layout publishes an empty gallery.
- `design-create-components/subroutines/analysis/section-extraction.md:27,33-35`: parses "the chosen variant HTML file". External CSS/JS is never read.
- `design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:176`: `final.html` is written "in the directory of `chosen_variant_path`". With folders, three `final.html` candidates share nothing.
- `integrations/lens/README.md:141`: upload mirrors a whole folder and allows `.css .js .svg .woff2` etc., so either layout uploads.

Why it matters: the implementer must pick one, and the wrong pick breaks the gallery, the assembler count check, the manifest sync and component extraction. M2-A ("the variant's own motion code carries forward") and K3-A ("no mandatory template") both depend on this.

Fork:
- O1: one self-contained HTML per variant (`variant-NN-[slug].html`, motion CSS/JS inline), shared binary assets (logo copies, SVG textures, local fonts) in one sibling `assets/` folder referenced relatively. No downstream change except the assembler/content-verify globs ignoring `assets/`.
- O2: folder per variant (`variant-NN-[slug]/index.html` + files). Update the gallery generator, assembler glob, manifest `path`, `chosen_variant_path` semantics, refine output path, section extraction and content coverage to read a folder.
- O3: O1 now, O2 later if a variant needs more than inline code can hold.

Recommendation: O1. Prototype CSS was 10-17 KB and JS 1-5 KB per variant (`prototype/variants/*`), so inlining costs nothing, and every consumer keeps working. It also cuts builder Write turns to one file (see CS1).

### FB2 · The rendered review (P1-A) needs two browser primitives the framework connector does not have

What was missed: P1-A requires evidence that "reduced motion and failed JS leave content visible" and that signature motion runs, and `test-audit-design-impeccable` must route browser evidence through `connectors/browser-automation` and must not call raw tooling (`test-audit-design-impeccable/SKILL.md:107,140,149`). The connector's control path (`_shared/subroutines/connectors/browser-automation.md:35-64`) has viewport, scroll, keypress, eval, screenshot and network, but no `prefers-reduced-motion` emulation and no script-disable. `Emulation.setEmulatedMedia` exists only in the screenshot render path (`.claude/browser-core/scripts/render.mjs:965`), and `setScriptExecutionDisabled` appears nowhere in `cdp-core.mjs`. The prototype reviewer got these results only by writing its own CDP script (`prototype/review/review.md`, "Browser and method").

Why it matters: under P1-A "no browser means missing evidence, never a pass". With the connector as it is, the reviewer either breaks the connector rule or the phase can never pass on those two checks.

Fork:
- O1: add `emulate_media <target> <reduced-motion|none>` and `set_script_enabled <target> <true|false>` to browser-core's control path, plus a `wheel` scroll if `scroll` does not send real wheel events (the prototype needed them for scroll-driven motion). One kit recipe then covers P1 (see CS2).
- O2: accept "source read" as the evidence class for those two checks (the prototype labelled them "browser emulation + source"). Cheaper, weaker, and the no-JS case is easy to get wrong from source alone.
- O3: drop the two checks from P1.

Recommendation: O1. It is a small addition to `cdp-core.mjs` next to the existing `Emulation.*` overrides (`cdp-core.mjs:1838-1956`), and it is what makes CS2 possible.

### FB3 · The prototype cost baseline was taken at effort `high`, and effort was not recorded

What was missed: every prototype subagent ran at `effort: "high"` (transcripts under `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5ed8dd1c-b045-489d-a0aa-4c1b9ef39afc/subagents/agent-*.jsonl`, fields `effort` and `perTurnEffort`, `message.model` `claude-opus-5-5`). `prototype/review/measurements.md` records tokens, tool uses and duration but no effort. e2e-proof E2-A says "model requested and resolved is recorded"; the model is, the effort is not. The sibling chart pins `design-variant-batch` and the audit skill at medium.

Why it matters: the 130-145k per builder, 174k reviewer and 202k repair numbers are high-effort numbers. K4-A's before/after record in the implementation leaf will compare against them. Opus 5.5 at medium is documented as the default and as matching Opus 5 at high (`platform.claude.com/docs/en/build-with-claude/effort`, carried in forks/effort-table.md), so the implementation's numbers will drop for a reason unrelated to the context trim unless effort is in the record.

Fork:
- O1: add an `effort` column to measurements.md now from the transcript fields, and require the implementation leaf's K4 record to carry effective model and effort per worker (the opus-effort-tiers N3-A evidence gives this for free once merged).
- O2: O1 plus one builder rerun at medium on the same brief to get one comparable number (about 100k tokens, 10 minutes).
- O3: leave as is and note the baseline as high-effort in the chart.

Recommendation: O1. O2 only if the operator wants a medium-vs-high number before the leaf ships.

## Cost and speed

### CS1 · Builders do not get a browser. Keep `design-variant-batch` at `allowed-tools: [Read, Write]`

Change: e2e-proof.md:49 already names builder self-testing as "the largest avoidable cost" but leaves it as a finding, not a decision, and K2-A says nothing about Bash. Make it a decision: keep the worker's tool list as it is today (`design-variant-batch/SKILL.md:9`, Read and Write only). Self-testing then cannot happen, by construction rather than by instruction. The shared review is the one browser pass.

Saving: the prototype builders used 39, 30 and 43 tool uses and most were Chrome harness loops (`measurements.md` notes). A read-inputs, write-outputs build is 5-10 turns. Estimate 30-45% of builder tokens (about 40-60k each, 120-180k per run) and wall time from 21.9 min to roughly 10-12 min, since v3's 1,316 s was set by its test loops and v1 without a long loop took 702 s.

Why quality holds: every functional defect a builder could catch is on P1's list and gets a targeted repair. The only repair the prototype needed was structural (P2), which self-testing cannot catch. If P1 failure rates rise in practice, the middle step is letting a builder run the CS2 recipe once, not free-form scripting.

### CS2 · One kit-owned review recipe replaces the reviewer's hand-written harness

Change: after FB2, ship one script in the mockup kit that runs browser-core per variant and emits JSON: scrollWidth vs viewport at 360 and 1440 while scrolling, console errors, request hosts, focus order, computed contrast pairs, animation count under reduced motion, text opacity with JS off, plus full-page screenshots at both widths. The reviewer reads the JSON and screenshots and judges only what a script cannot: readability, motion quality, distinctness.

Saving: the prototype reviewer spent 174k tokens and 51 tool uses, most of them building and driving `cr.py`. Estimate 80-100k tokens and 15-20 tool uses, 11.5 min down to about 5.

Why quality holds: the checks are the same eleven, now deterministic and identical across variants and runs, and the JSON is hashed with the files it tested.

### CS3 · The P2 repair worker gets its own prior files, never siblings

Change: P2-A already allows this ("never sibling HTML"). Give the rebuild worker its previous HTML/CSS/JS with the revised brief. The prototype repair read only the brief and the shared inputs (`measurements.md`) and rebuilt type, colour and motion from nothing.

Saving: the repair cost 202k tokens, 70 tool uses and 27.1 min, more than the original build. Estimate 100-130k and 12-15 min.

Why quality holds: the parts that passed P1 are kept verbatim and only the named structural overlap changes. The recheck is P2 plus P1 on the rebuilt file only, which CS2 makes cheap. The prototype skipped the recheck entirely; with CS2 there is no reason to.

### CS4 · Distinctness (P2) from a structure signature, not full source

Change: the CS2 script also dumps each variant's section order (`data-section` or heading order) and a per-section layout signature (grid/flex column count, list vs poster, accordion present). The reviewer compares three signatures and six screenshots.

Saving: reading three variants' source is 90-150 KB (`prototype/variants/*`: 9-27 KB HTML plus 10-17 KB CSS plus JS each), about 25-35k tokens per review.

Why quality holds: the prototype's P2 findings were exactly section-order and layout-shape overlaps (`review.md`, "P2: distinctness"), which the signature captures directly.

### CS5 · Builders and reviewer at medium (the sibling chart's pin) instead of the prototype's high

Change: none here; the pin is decided in opus-effort-tiers. Record it (FB3) so the saving is attributable.

Saving: unknown until measured. Opus 5.5 docs say medium is the default and thinks less per turn than high; the prototype numbers are the high-effort ceiling.

Why quality holds: documented as matching Opus 5 at high on coding and knowledge work. The K4 record is the check.

## Confidence

FB1 high (six consumers read, all assume a flat file). FB2 high on the connector gap (grep of `cdp-core.mjs` and the ops table), medium on whether `scroll` sends wheel events. FB3 high (transcript fields read directly). CS1-CS4 estimates are from the prototype's tool-use counts and file sizes, not measured. Not checked: `validate-parallel-execution.ts` behaviour with `units_per_agent_per_round: 1`, the mockup-content-coverage glob, and the advertising-landing-page blueprint's validator wiring.
