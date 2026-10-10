# Review A: satellite-writing-brief

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
- Reviewed head: `d201f3f2a253ee9bba13ba8cdaea7532e22bd428`
- Verdict: **nits**

A implemented this leaf, so this review is a self-review. It judges the diff against brief C1-C5, design scope 1a/3a, plan D1-D14 and N1-N6.

## Verification evidence

The code has not changed since the implement pass's final proofs, so I reused that evidence. Logs are in `implementation/logs/final-*.log`, all on d201f3f2a:

- Checks: parity, contracts, test and test_changed exit 0. selftest exits 0 with 2501 pass, 10 todo and 0 fail (103s).
- Suites:
  - spine: 5 pass, 8 todo
  - test:satellite-content: 253 pass
  - page-kind-brief-fields: 3 pass
  - replay suites: 62 pass
  - audit, anatomy, entity-identity, pool-smell, satellite-network, network-plan, provider-discovery and fixture-network: all exit 0
- `--print-plan` exits 0.

New probes for this review:

- `git grep` outside `.claude` and `issues/` for `llm-tic|universal-bans|check-llm-tic|banned_token|universal_voice_bans|banned-word-fragment|personaPromptFragment|reroll` returns nothing.
- At base, the removed keys appear only in the scripts, docs and tests that the diff edits. No committed replay recording carried them, which confirms D12 (no re-record).
- The recorded writer transcript (`recording/dispatch-1/transcript.jsonl`) has no `banned_tokens`, reroll or ban list. Spine test (c) asserts this.
- The transcript mentions `banned-words` once, through `_principles/principles-write.md`. There is no Read of `humanizer-contract/rules/banned-words.md`. See Nit 2.
- `git log --format=%(trailers)` shows 22 `Test-Change` trailers, one per changed or deleted old test or fixture file. Each cites brief scope 1a (ban rule removed) or the kept formulaic pattern rule. The new files (`page-kind-brief-fields.test.ts`, `client-voice-spine.test.ts`, the seed and the recording) need no trailer.
- `page-kind-brief-fields.test.ts` (a) checks every `editorial_identity.<x>` and `supplied_facts.<x>` named in the subroutines against the brief schema. (c) runs real prep and `inject-context.ts` and checks that the rendered writer context carries `## Writing brief` and no ban text. That covers C2 at the real boundary, not a mock.
- quickref `## Writing brief` states voice from `editorial_identity` ("never the client's"), facts only from supplied facts and provider context, job from page kind, plain sentences, and no counts or bans. That is C3, backed by the D11 judged check in `implementation/judged-check.md`.
- `repair-paragraphs.md` lost its `banned_token` item and nothing else. The brief's "paragraph repair loses its mechanics" outcome holds.
- No `AREA.md` is in the diff. Documented behavior changed only in the quickrefs and SKILL.md files that the diff edits. I found one stale claim outside them (Nit 1).

## Fixes

None.

## Nits

1. `.claude/skills/write-satellite-content/data/provider-capabilities.json:7` still says "Banned-token correctness comes from deterministic post-generation scanning." This diff removed that scanning, so the claim is now false.
   - Deferred because nothing reads the file. A `git grep provider-capabilities` over `.claude` finds no reader, and the writer transcript does not contain it. A maintainer could be misled, but no runtime is affected.
   - Promote to Fix if any script or writer context reads `notes`.
2. The satellite writer context still says "Compose under `humanizer-contract`" and names the `banned-words` rule, through `_principles/principles-write.md:26`. The recorded run did not load the word list itself.
   - Deferred because plan N6 and limitation L3 assign this file to website-writing-brief, which removes it from every writing lane.
   - Promote to Fix if website-writing-brief merges without removing it, or if a recorded satellite writer Reads `rules/banned-words.md`. Either would break C1's "spawned context contains no banned-token list".
3. `write-satellite-batch/SKILL.md` references `m.injectDilutors`, which does not exist (report F2).
   - Deferred because the reference is present at base and this diff does not touch it.
   - Promote to Fix if a batch worker run fails on it.
4. Config schema 0.6.0 keeps `weaver_reroll_ceiling_per_run`, `banned_word_threshold_per_1k_words` and `sentence_length_variance_{min,max}`, and nothing reads them. Fixtures and `run-fixtures.ts` still set them (L1).
   - Deferred because removing them needs a config version and migration decision (plan D8).
   - Promote to Fix if a reader of these keys returns.

## Operator actions

None.
