# Source read C: "Building with Claude Sonnet 5.5"

Slot C, 2026-09-28. URL read today: https://claude.dev/blog/building-with-claude-sonnet-5-5/ (Addy Osmani, published 2026-09-28, claude.dev Playbooks). Read in full via the raw page. Comparison tag per quote: [vs Opus 5.5], [vs Sonnet 5], [none].

## 1. Findings from the article

- S1 [vs Opus 5.5] Selection table: "Well-defined agent tasks you run repeatedly: investigation, review, drafting" start with Sonnet 5.5. "Complex work requiring careful judgment, including long-horizon agentic coding and knowledge work" and "The hardest problems, where you need the most intelligence" start with Opus 5.5. Prose: "Opus 5.5 is built for complex work requiring careful judgment."
- S2 [none] "Sonnet 5.5 fits best when the task has a clear spec and a way to check the result." Then, quoting the prompting guide, "for the hardest long-horizon work, an Opus model is the better choice."
- S3 [none] "It also creates polished documents, slides and spreadsheets, and it has a strong eye for design." Table row: "Polished documents, slides and spreadsheets, such as one-pagers, diagrams, summary slides, document edits and spreadsheet cleanup, where an eye for design helps." No claim about brand identity, layout invention, or long-form copy.
- S4 [vs Sonnet 5] "It's a clear upgrade over Sonnet 5 and is smarter, more efficient and 30% faster. The per-token price is unchanged and because Sonnet 5.5 typically needs far fewer tokens to do the same work, it costs up to 30% less for most work."
- S5 [vs Opus 5.5] Pricing table: input $2 vs $4, output $10 vs $20, 5-minute cache write $2.50 vs $5, 1-hour cache write $4 vs $8, cache read $0.20 vs $0.20.
- S6 [none] "Note that surfaces can ship with different default efforts for Sonnet, such as high on Claude Platform and medium in Claude Code." Model table: "Default effort: high on the Claude API; medium in Claude Code."
- S7 [none] Claude Code section: "From Claude Code v2.1.284 (Agent SDK for TypeScript v0.3.284 or later), the sonnet alias resolves to Sonnet 5.5 on the Claude API. It runs at medium effort by default, with the 1M context window native. You can't turn thinking off for Sonnet 5.5 in Claude Code, and effort sets how much the model thinks. Sonnet 5.5 has no fast mode. The default model stays Opus 5.5, so switch with /model sonnet for well-scoped tasks."
- S8 [vs Sonnet 5] Tuning: "Effort levels are recalibrated, so a level doesn't produce the same amount of thinking as it did on Sonnet 5, and your old setting won't carry over. Start with high unless your workload is agentic or latency-sensitive. For agentic coding and multistep tool use, start with medium for well-specified tasks and move to high for harder or longer ones."
- S9 [none] "Sonnet 5.5 generally checks its work before reporting a change as done, but at low effort it sometimes skips a check that exercises the change." The article reprints the prompting guide's system-prompt paragraph as the fix.
- S10 [none] Epic Games (Daniel Vogel, COO): "cleared the same quality bar you'd expect from a higher-tier model, holding up on a system design audit and a data-flow review ... handled multi-hour tasks, and delivered with less prescriptive prompting." The higher-tier model is not named.
- S11 [none] "Sonnet 5.5 uses the high-resolution image tier, up to 2576 pixels on the long edge, and a 2000×1500 image costs about 2.5 times as many tokens as on Sonnet 4.6, Sonnet 4.5 or Haiku 4.5. If you don't need the detail, downscale before you send." No Opus 5.5 image figure given.
- S12 [none] "Tokenizer: Same as Sonnet 5." "Minimum cacheable prompt: 512 tokens (1,024 on Sonnet 5)."
- S13 [vs Sonnet 5] "Existing Sonnet 5 prompts should perform well without changes. If your prompts carry workarounds such as refusal steering, tool-call retry shims, or 'do not be lazy,' remove them and re-run your evals before tuning anything else."
- S14 [none] "Claude Haiku 5.5 will join the family in the coming weeks for high-volume, low-latency workflows."
- S15 [none] Refusals: "the first Sonnet model with cybersecurity safeguards similar to those on our most capable models. Most routine software development is unaffected." Server-side fallback retries cyber and frontier_llm on Sonnet 5 only.

Not in the article: any writing or design eval against Opus 5.5, any tokens-per-task figure against Opus 5.5, any statement about Claude Code auto mode.

## 2. Changes to the merged map

### Research

- M1 cost: no change. S5 repeats the pricing page. S4's "up to 30% less" is vs Sonnet 5 and adds nothing about Opus 5.5.
- M2 speed: no change on the number. S7 confirms "Sonnet 5.5 has no fast mode" with a primary source, which was C's unsourced line.
- M3 writer: narrow it. S3 is the vendor's whole writing and design claim. It names documents, slides, spreadsheets, diagrams, summary slides, document edits and spreadsheet cleanup. It does not name long-form copy, brand identity or layout invention. The map should say "strong writer" is a claim about polished short documents, not about the framework's page copy.
- M5 effort: change. S6 and S7 say Sonnet 5.5's default in Claude Code is medium, not high. C's line "Keeping the label medium while switching models lowers effort twice" is wrong for this repo's surface. Both models default to medium in Claude Code. Delete it. R3 in map-C and the second half of G4 fall with it. The recalibration point (S8) stands: the Opus medium pin still does not carry over as a measured setting.
- M6 tokenizer: no change. S12 confirms same as Sonnet 5.
- M7 auto mode: change. S7 gives a concrete version gate, Claude Code v2.1.284. The installed host reports 2.1.284 (claude --version, today). The repo floor is 2.1.280 (`.claude/hooks/infrastructure/effort-guard.ts:10`), so the evidence hook would accept a host that predates Sonnet 5.5 resolution. Whether auto mode honors the pin is still unstated; S7 only covers the sonnet alias and /model.
- New research row, image cost: S11. Skills that read capture files (test-rendered-satellite-batch, test-audit-design-impeccable) would pay the high-resolution image tier on Sonnet 5.5. No Opus 5.5 comparison is published, so the paired check for any capture-reading skill must record image tokens, and those two skills are keep-Opus anyway.

### Classification rows

- Agreed candidates, script wrappers at low (admin-satellite-help, admin-satellite-status, dev-index-urls, dev-render-satellite): no change. S2 fits exactly: clear spec, script exit code as the check.
- write-batch, write-satellite-batch, write-draft-pitch-copy, cast-draft-changelog effort: change C's position. S1 puts "drafting" under repeatable agent tasks for Sonnet, and S8 says medium for well-specified agentic and multistep tool-use work. In Claude Code medium is also the model default (S6). C moves the writing start pin from high to medium, with high as the escalation if the paired record at medium fails. This resolves the (B) vs (C) effort split in favor of B, and withdraws X4 of map-rebuttal-C.
- design rows: no change in membership. S3's "eye for design" covers polish on documents and slides. It supports design-create-components and design-compose-batch (bounded polish over an existing set) and gives nothing for design-create-mockup, design-variant-batch or the design-impeccable audit (invention and judgment, S1's Opus column).
- test-check-batch, test-rendered-satellite-batch, audit skills: S1 lists "review" as a Sonnet task and S10 reports an audit holding up. Neither is evidence against Opus 5.5 (S10 names no model). No change: judgment reviews stay Opus, and test-check-batch stays with B per map-rebuttal-C X12.
- Lifecycle satellite actions, deploy skills, resume-state, arch-define-entity, arch-plan-satellite-network: no change from map-rebuttal-C. S2 is the test: script-relayed skills have a mechanical check, so low. admin-create-resume-state and dev-cf-workers-deploy keep the medium C already conceded.
- Split table effort labels generally: any row where the only difference is medium vs high should default to medium after S6 and S8, because medium is now both the vendor's agentic start and the Claude Code default.

### Forks

- G1 destination: no change. S14 (Haiku 5.5 in weeks) confirms the oracle should carry a model field rather than a second constant.
- G2 evidence gate: no change to structure. S2 sharpens the promotion rule: a candidate must have "a way to check the result" that exists today. Rows without a mechanical gate (copy, mockups) need the blind read; rows with one do not.
- G3 batch pool: no change. The article says nothing about subagent pools.
- G4 effort: change. Replace "Writing starts medium (B) or high (C)" with "Writing starts medium". Delete "Never carry the Opus medium label over unmeasured" as stated; replace with "the Opus medium pin is not a measured Sonnet setting (S8), so every moved skill gets a paired record at its start pin."
- G5 runtime proof: change. Add the version gate: the pilot must run on Claude Code 2.1.284 or later (S7), and the repo floor at `effort-guard.ts:10` should move from 2.1.280 to 2.1.284 in the same change as the first Sonnet pin, so the evidence hook rejects a host that cannot resolve the model.
- G6 templates: no change. S7 "The default model stays Opus 5.5" matches keeping Opus in the scaffolds.
- G7 rollout: no change.

### Risks

- K1 silent fallback: sharpen. The concrete precondition is host version below 2.1.284 (S7). Raising the floor turns a silent fallback into a hook block.
- K3 fluent but wrong: no change.
- K4 low skips checks: sharpen with S9. The specific failure is a script-wrapper worker reporting DONE without running its script. The declared-output existence checks in the hooks catch a missing artifact but not a stale one. The paired record for low rows should compare artifact hashes, not just presence.
- K5 cost: no change. S4's 30% is vs Sonnet 5.
- New risk K7, image tokens: S11. Capture-reading skills cost more per image on Sonnet 5.5 than on earlier Sonnets; Opus 5.5 figure unknown. Applies only if a capture-reading skill is ever trialed.
- New risk K8, prompt drift: S13 says Sonnet 5 workarounds should be removed. The framework's kits were written for Opus 5.5, not Sonnet 5, so no removal is indicated, but a moved skill's kit has never been run on any Sonnet. The paired record is the only check.

## 3. Recommended answers to destination-and-gate Q1 to Q5

- Q1: Per-skill `{ model, effort, basis }` in the existing oracle with Opus 5.5 as the default. Reason: S7 keeps Opus 5.5 as the Claude Code default and S14 adds a third model within weeks, so a global flip would be re-done twice.
- Q2: Every skill, every route it runs. Reason: S8 says a level "won't carry over" and to sweep per workload. A representative per class proves the class, not the route, and the oracle basis is recorded per skill.
- Q3: Mechanical gates decide wherever one exists. An operator blind read decides only for copy and mockup rows, which have no mechanical gate. Reason: S2 makes "a way to check the result" the fit criterion. A second thinking agent as judge adds a model opinion where the framework already has a script.
- Q4: Inside implementation leaves that flip a pin only when the record passes. Reason: the version gate (S7) and the pool coupling (G3) mean a trial has to run against a live host and a scratch consumer, which is leaf work, not chart work.
- Q5: Quality holds and measured cost per accepted result is lower. Reason: the article's only cost saving is vs Sonnet 5 (S4). Against Opus 5.5 it publishes per-token prices only (S5), and cache reads are equal, so the per-task saving on cached kits is unproven until measured.
