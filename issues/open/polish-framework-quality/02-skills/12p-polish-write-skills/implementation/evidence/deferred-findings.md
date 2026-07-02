# Deferred-Findings Slate — polish-write-skills

Subordinate to `implementation/plan.md`. Seven items, each a behavior change if fixed — recorded only, repaired nowhere in this leaf. Line references are the worktree at branch point `c36b7720`.

## 1. Pass-1/pass-2 checklist gap (ESCALATION — both readings filed)

`write-content/SKILL.md:369–383` (§4b Apply Humanizer Contract) mandates all 11 pass-1 **and pass-2** rule IDs at draft time, including `filler-substitutions` and `voice-and-rhythm`. The Validation Checklist at `SKILL.md:470–474` checks only pass-1: hard-fail (`chatbot-artifacts`, `knowledge-cutoff`) plus the seven density-capped rules — the two pass-2 rules appear in no checklist item, and `## Validation Contract` (:446–452) says the deterministic validator checks pass-1 rules only.

- Reading A: the checklist is incomplete and should gain a pass-2 line (behavior: adds a review obligation).
- Reading B: pass-2 is deliberately draft-time-only guidance, deterministically unvalidated, and §4b overstates it as a checked contract (behavior: weakens §4b's wording).

Choosing either reading changes what writers/validators are accountable for → escalated, not picked.

## 2. Version-pin desync (ESCALATION)

`write-content/libraries/humanizer-seo-reconciliation.md:3` pins `humanizer-contract@2.5.1` and `seo-conversion-blueprint@6.0`. The blueprint side is consistent (`libraries/seo-conversion-blueprint.md:1` declares `Version: 6.0`), but the live `../_shared/libraries/humanizer-contract/INDEX.md` declares **no version at all** — the `@2.5.1` pin references a version the pinned surface cannot confirm. Fixing either side (adding a version declaration to the shared INDEX, or re-pinning) is a cross-leaf contract change (`_shared` is leaf-05 territory, untouchable from this leaf). Pin lines untouched in Stage 3.

## 3. `write-network-link-plan` `_schema_version: "0.1.0"` outlier

All other write-* skills declare `_schema_version: "3.0.0"`; `write-network-link-plan/SKILL.md:4` declares `"0.1.0"`. Aligning it is a registry-consumed frontmatter change (frozen surface, Decision-bound).

## 4. Hardcoded model fallback in `anthropic.ts`

`write-pbn-content/scripts/llm/anthropic.ts:23` falls back to a hardcoded `"claude-opus-4-7"` model ID when no model is configured. Removing or updating the fallback changes live weave behavior.

## 5. `run-drip-cadence.ts` `main()` has no catch

Top-level invocation (`run-drip-cadence.ts:693`) lets `DripCadenceError` escape as a raw Bun stack trace instead of a structured error print + controlled exit. Adding a catch changes the CLI's error output contract (the fixture test currently string-matches stderr content).

## 6. Broad catch in `competitor-content-metrics.js:134`

The fetch loop swallows all errors per URL. Narrowing it changes failure semantics of competitor research. File also stays `.js` (flat rule, no conversion).

## 7. `write-content` SKILL.md vs `library-injection.ts` contract collision (hardened by Stage-1 probe)

`SKILL.md:151–152` declares `context_loading.mode: legacy_full` while `SKILL.md:53–137` advertises dispatch variants with `subroutines: ["units/*"]` and `["batch/batch-writer"]`. Live probe (see `dedup-ledger.md` Stage-1 verdict) shows `library-injection.ts:149–157` **blocks the spawn** (`library-mode-mismatch-plural`) for every such advertised route; only whole-skill spawns receive the three default_load libraries. Resolving the collision (conditional mode, variant removal, or rule change) is a routing behavior change owned outside this leaf. The inline humanizer blocks in the 16 unit files are treated as the sole humanizer delivery on unit routes and are preserved verbatim.
