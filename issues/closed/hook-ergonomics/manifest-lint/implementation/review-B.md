# Review B: manifest-lint

Base: e84cb611378bd537cb5c07c7fe352b8f66e02c21
Reviewed head: 29716fb37

## Verification evidence

- `bun run hooks:selftest` — 1461 pass, 0 fail (run by B post-worker).
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=e84cb6… bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing outputs_written warnings).
- No AREA.md files in the diff; that check is vacuous.
- `verified_inputs: []` fixture additions verified correct: pre-retype the arch-create-analytics-config manifest had no `type: path` inputs, so `manifestHasVerifiableEntries` was false; the retype makes the field required at dispatch, and `[]` passes because enforcement only checks keys present in `inputs`.

## Findings

### Fix

**F1 — `collectInputEntries` misses `variants[].optional`; a live `type: object` escapes the lint.**

`collectInputEntries` (validate-handoff-schema.test.ts, new code) collects `required`, `optional`, and `variants[].required` but not `variants[].optional`. Live evidence: `.claude/skills/dev-lens-connector/SKILL.md` declares `gallery_presentation` as `type: object` inside `variants[].optional` (the `target: connectors/publish` variant, ~line 63–69). The scan never sees it. The existing allowlist entry `dev-lens-connector/connectors/publish:gallery_presentation` comes from the subroutine's own top-level optional — a different manifest entry — so the SKILL.md occurrence is undetected and uncatalogued.

This violates done criterion 1/plan D3: the rule is "`type: object` rejected on any manifest input, required and optional alike," and a new `type: object` added to any `variants[].optional` would pass the lint silently. Reproducible: add `{ key: 'x', type: 'object' }` to a `variants[].optional` block in any skill manifest; `live manifests carry no unlisted type: object inputs` still passes.

Smallest repair: extend `collectInputEntries` to also yield `variants[].optional` entries (section label `variants.optional`), and add `dev-lens-connector:gallery_presentation` to `KNOWN_OBJECT_INPUT_DEFECTS`. Rule 2's `skillOptionalOnlyKeys` should also treat `variants[].optional` keys as optional for the same reason.

## Verdict

fix — one defect against criterion 1; everything else verified clean.
