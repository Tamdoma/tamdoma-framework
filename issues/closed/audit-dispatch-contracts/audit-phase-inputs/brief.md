# Brief: audit-phase-inputs

## What
Remove the required `handoff` input declaration from the nine phase subroutines that declare it: test-audit-technical-seo `phases/whole-skill-{setup,crawl,planning,validation}.md`, test-audit-backlink-portfolio `phases/whole-skill-{setup,pull,analysis,review}.md`, and meta-create-skill `phases/whole-skill-default.md`. Add a contracts-verify rule that refuses any subroutine declaring `handoff` as an input key. Technical SEO and skill-creation phases become dispatchable.

## Why
The validator reads `inputs[input.key]` (`.claude/hooks/validation/validate-handoff-schema.ts:995-1006`), so a phase that declares the invocation envelope as a nested `handoff` input can never be satisfied by a real handoff, and pretool-skill blocks every dispatch (#216, #222). The contracts rule removes the class, not just these nine cases.

## Done-criteria
1. A handoff for each of technical SEO's setup, crawl, planning and validation phases and meta-create-skill's default phase, carrying that phase's documented flat inputs and no nested `inputs.handoff`, is admitted by handoff validation; on the base commit the same handoffs are refused with `Missing required input: handoff`.
2. The contracts checker refuses a subroutine that declares `handoff` as an input key, naming the file and key, and accepts the nine phase subroutines after their declarations are removed. (A,B)
