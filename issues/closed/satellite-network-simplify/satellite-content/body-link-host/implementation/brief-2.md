# Brief-2: refusal-aware payload check + tests + docs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/body-link-host-u2`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-content/body-link-host/implementation/brief-2.md`.

## 1. Goal

Implement plan C3-C7 (D2, D3, D4, D6, D7): make `checkLinkPayload` excuse a missing planned link only on a matching refusal, extend the client-link tests, and update the three audit docs that describe the surface.

## 2. Numbered acceptance criteria

- AC1: `checkLinkPayload` passes a missing planned link iff `04-content/refusals.json` holds an entry with equal `page_slug` and equal normalized `planned_target_url` (both sides via `URL.canParse` + `new URL(url).href`). Unparsable refusal URLs never match. Anchor, position, and reason are not part of the key. Missing file means zero refusals, no halt.
- AC2: details shape is `stableJson({planned, present, missing, refused})`; `present` keeps its rendered-count meaning; both arrays sorted by the existing comparator; pass iff `missing` is empty; refused links stay listed in `refused`.
- AC3: tests cover present-passes, refused-and-missing passes with the entry in `refused`, missing-no-refusal fails, refusal-different-target fails with `refused` empty. Tests first: red on old code (new `refused` expectations fail), then green.
- AC4: the three audit docs below name the refused-aware behavior; `bun run test:audit-satellite-network` green; section-7 command passes.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` near line 807 (`checkLinkPayload`, `plannedClientLink`, `evaluateClientLink`; `existsSync`, `join`, `readJson` already imported).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` near line 620 (pattern to copy: `makeClientLinkSite`, `clientLinkPassCase`, `clientLinkFailureCase`, `nestedMissing`, registration near line 2144).
- `.claude/skills/write-satellite-content/data/refusals.schema.json` (refusal entry shape).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

This unit owns exactly these paths; no prerequisite chunk; no shared test resource with the sibling unit (it touches only batch files).

1. `scripts/audit-core.ts`: add a `refusalTargets(siteRoot)` helper returning `Set<string>` of `page_slug + "\n" + new URL(planned_target_url).href` for well-formed entries (`existsSync` guard, skip non-string fields and unparsable URLs). In `checkLinkPayload`, rename current `missing` to `allMissing`, split into `refused` (key in set) and `missing` (key not in set), both sorted; details per AC2 with `present = planned - allMissing.length`; throw only when `missing` is non-empty.
2. `test/run-fixtures.ts`: add a `writeRefusals(siteRoot, entries)` helper writing `04-content/refusals.json` (`{_schema_version: "1.0.0", iso_timestamp, refusals}` with full schema entries: `page_slug, planned_anchor, planned_position: "body", planned_target_url, reason: "no_natural_host", candidate_section_excerpt: "", probe_response: null, weaver_recommended_action`). Add `clientLinkRefusedCase` (`one-missing` site + refusal for slug `page-2` target `clientLinkNestedUrl` passes; details `planned 2, present 1, missing [], refused [nestedMissing('rendered_anchor_missing')]` parsed from the passing readiness) and `clientLinkWrongTargetCase` (`one-missing` + refusal for a different URL fails with `missing [nested...], refused []`). Update `clientLinkPassCase` to also require `refused` empty and `clientLinkFailureCase` expected details to include `refused: []`. Register both new cases after the existing client-link lines. Grep for any other exact-shape assertion on link-payload details and update only those.
3. `subroutines/validation/check-link-payload.md`: add `04-content/refusals.json` to Inputs and an excuse step (halt only when a placement is absent without a matching refusal for that page and target).
4. `kit/quickref.md`: change the `CLIENT_LINK_PAYLOAD_MISSING` row to absent-from-HTML-and-not-refused.
5. `SKILL.md`: add `refusals.json` to the `validation/check-link-payload` catalog row key inputs.

## 5. Do-not, reasons and exceptions

- Do not add position, anchor, or reason to the match key (locked D2: page plus target only). No exception.
- Do not touch `requiredInputPaths`, preflight, or add an audit-side refusals schema gate (D4: missing file is empty, finalize owns validity). No exception.
- Do not touch weaver, finalize, assembly, batch, or live-replay files (D8; sibling owns batch). Exception: a revised brief from B.
- Do not weaken any existing passing assertion to green (AC3 needs fail-first evidence on old code). No exception.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: key stays page plus target, missing file stays empty with no new halt, existing assertions only gain the `refused` field. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Install deps in the worktree: `bun install --frozen-lockfile`.
2. Edit the test file first (AC3): helper, two new cases, `refused` in existing expectations, registration. Run `bun run test:audit-satellite-network` red and paste the link-payload failures.
3. Edit `audit-core.ts` (AC1, AC2), rerun green.
4. Edit the three docs (AC4), rerun the suite green.
5. Run the section-7 command. Commit only this unit's five files. Paste all results in the report.

Advisory size: 5 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun run test:audit-satellite-network` for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red then green output and the section-7 result, and the commit holds only this unit's five files. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
