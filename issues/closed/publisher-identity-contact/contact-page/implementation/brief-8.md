# Brief 8: kind-parity sweep for thank_you

## 1. Goal

Close the kind enumerations waves 1 found but no brief owned: schema enums, image-bootstrap parity partners, the weaver count test, the subroutine filename, and the stale kind count in docs. Unblocks brief 7. Extends D9.

## 2. Numbered acceptance criteria

1. `page-kind-thank-you.md` is renamed to `page-kind-thank_you.md` (matching the underscore convention of blog_post, service_city, topn_list) and the SKILL.md dispatch row names `targeted/page-kind-thank_you`.
2. `schema.schema.json` (arch-discover-page-schema) page_kind enum includes thank_you; a real thank_you sitemap page validates clean (no SCHEMA_INVALID).
3. `page-kind-anatomies.schema.json` admits the thank_you key.
4. Every `image-bootstrap-page-kind-parity` partner list includes thank_you with minimal entries mirroring the simplest existing kind: page-kind-slot-rules, prompt-components, page-kind-enum, fixtures/examples. The parity check passes.
5. `content-weaver-contract.test.ts` passes (kind count and filename expectations match the landed state).
6. `kit/quickref.md` no longer claims 14 canonical kinds.
7. A joint grep for remaining thank-you-less kind enumerations (kinds arrays, counts like 14/22, per-kind maps) across the touched skills finds no straggler that breaks a test.
8. `write-satellite-batch/SKILL.md` maps the thank_you unit_type so batch dispatch routes thank-you units instead of failing closed.
9. dev-render-satellite recorded fixtures gain contact and thank-you markdown for fixture sites so `bun test ./.claude/skills/dev-render-satellite/test/` passes.
10. Changed tests pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `.claude/skills/arch-discover-page-schema/schema.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`
- The `image-bootstrap-page-kind-parity` check source (locate via grep in test-satellite-network-blueprint)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the simplest existing kind entry in each partner file.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `write-satellite-content/subroutines/targeted/page-kind-thank-you.md` (rename to page-kind-thank_you.md via git mv, content unchanged)
- `write-satellite-content/SKILL.md` (dispatch row only)
- `write-satellite-content/test/content-weaver-contract.test.ts`
- `write-satellite-content/kit/quickref.md` (kind-count claim only)
- `workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`
- `arch-discover-page-schema/schema.schema.json`
- image-bootstrap parity partners located via the check (slot-rules, prompt-components, page-kind-enum, fixtures/examples)
- `write-satellite-batch/SKILL.md` (batch.units thank_you mapping only)
- `dev-render-satellite/test/fixtures/**` (contact and thank-you markdown for recorded fixture sites only)

Prerequisites: wave 1 landed (briefs 1, 3, 4). No shared test resource. Pinned: subroutine id is `targeted/page-kind-thank_you` (brief 5 consumes this).

## 5. Do-not, reasons and exceptions

- Do not touch pipeline, planner, mapper, or renderer source. Reason: other briefs own them. Exception: none.
- Do not add behavior to the parity entries; minimal mirror entries only. Reason: scope is kind admission, not image bootstrap. Exception: a revised brief from B.
- Do not weaken the parity check or the weaver test to pass; update their expectations to the locked 15-kind state. Reason: checks stay meaningful. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: parity data plus test expectations plus rename only, no behavior, no weakened checks; mismatch back to B for anything else.

## 6. Ordered steps

1. git mv the subroutine; fix the SKILL.md dispatch row (criterion 1).
2. Schema enums: schema.schema.json and page-kind-anatomies.schema.json (criteria 2, 3).
3. Locate the parity check; add minimal thank_you entries to each partner; run the check (criterion 4).
4. Weaver test expectations; run it (criterion 5).
5. quickref kind count (criterion 6).
6. Joint grep for stragglers; fix inside owned paths or report (criterion 7).
7. Batch unit_type mapping; verify a thank-you unit dispatches (criterion 8).
8. Render fixture markdown; run the dev-render-satellite test dir (criterion 9).
9. Run section 7 command; fix failures inside owned paths.

Advisory size: about 9 files, under 30 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-10 hold with pasted command output, including the parity check, weaver test, and render test-dir runs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
