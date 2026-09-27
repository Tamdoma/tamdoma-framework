# Review B: satellite-generator-opus

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `e5de556b919aebed323c6f4c82eca6b0932291d6`
Scope: 11 files under `.claude/skills/write-satellite-content/` only; no `issues/` files on branch; no `AREA.md` in diff.

## Verification evidence (reviewer-run at head)

- `bun content-weaver-contract.test.ts` → 42 unique `ok -` lines, exit 0 (report said 40; immaterial undercount, all pass).
- `bun test ./review-page-contracts.test.ts` → 11 pass, 0 fail.
- Fixture: 14 entries, sorted keys, texts byte-identical to base, keys fully re-keyed, all `model_id: replay` + fixture evidence.
- `grep -rn "temperature|logit_bias" scripts/` → no matches. No `ANTHROPIC_MODEL_ID`, `request.temperature`, or temperature mentions left in skill code or skill `.md` docs.
- `derivePageSeed` `model_id: "claude-opus-4-7"` input untouched (line 447). Rekey script has no `fetch` reference.
- SKILL.md unchanged (line 9 `effort: medium` is `opus-effort-pins` scope per design exclusion); no other doc page makes a claim about the changed behavior, so no documented behavior changed beyond the updated probe doc.
- Relying on the implementation report for parity/contracts/selftest/rekey-rerun/e2e-break evidence (same head, no code change since).

## Findings

No Fix. All done-criteria hold: builder shape and key absence (C1), text-only mapping with `ANTHROPIC_NO_TEXT_BLOCKS` carrying model and block types (C2), stubbed-fetch evidence incl. dated pass-through, both mismatch rejections with structured fields, capture-blocked and dispatch-blocked writes, 400 surfacing (C3), deterministic rekey with preserved texts and fixture evidence (C4), seed-sensitive key (C5), both suites green plus lint-clean touched files with the repo-wide lint failure confined to untouched files (C6, pre-existing per the red-baseline lesson), hermetic e2e with both evidence records (C7), clean scripts grep (C8). Fetch stubs sit at the HTTP boundary with the real API-key check intact, per design; not mocks of the unit under test.

- N1: no persistent suite test asserts the uncaptured-cache miss (`LLM_REPLAY_CACHE_MISS`), so C5's "miss without capture throws" rests only on deleted temp-script evidence. Pre-existing unchanged path, low regression risk; durable criteria deserve durable checks.
- N2: the `generateAnthropic` evidence test uses a text-only stub and does not capture the outgoing fetch body, while done-criterion 3 describes a thinking-plus-text stub capturing the body. Substance is covered (mapper unit test plus e2e stubbed capture through the real dispatch); this is letter-fidelity only.

## Verdict

`nits`
