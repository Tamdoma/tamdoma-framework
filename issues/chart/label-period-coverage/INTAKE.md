# Intake: label-period-coverage

## Scope

A writer "label: body" line whose label holds an initial or abbreviation period counts as covered when the mockup renders label and body as separate elements.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1066
- Operator: door message 2026-12-15 (switch-on)

## Source: Tamdoma/tamdoma-framework#1066

# mockup-paragraph-coverage reports "Marine G.: Registered Nurse…" as MISSING: labelBodyPair refuses any label that contains a period

Source: Tamdoma/tamdoma-framework#1066
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1066

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

On a `local-business-website` run, the mockup content coverage check reported a writer line as missing in four of five homepage mockups, although each mockup renders it:

```
COVERAGE fail matched=208 missing=7 invented=62
```

Four of the seven misses were the same writer list item (`homepage.md` line 45):

```
- **Marine G.:** Registered Nurse specializing in IV therapy, formerly a physician in the Republic of Georgia.
```

Each of the four mockups renders the name as a heading (`Marine G.`) and the description as a separate paragraph, with no colon between them. The other team members in the same list, whose names have no period (for example `Maka Cavazos:`), matched in the same mockups.

The other three misses were unrelated (one mockup had dropped the copy's quotation marks) and are not part of this report.

## Location

`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`, function `labelBodyPair`, line 30:

```ts
if (label.length > 80 || /[.!?]/.test(label)) return undefined;
```

Run through `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify handoff>` in phase `mockups-content-verify` (`test-verify`, route `mockup-content`). Framework release `7b152ec225829b2ace77756bda0154ef50193d95`.

## Reproduction

1. Writer copy with a list item `**Marine G.:** Registered Nurse specializing in IV therapy…`.
2. Mockup HTML that renders `<h3>Marine G.</h3><p>Registered Nurse specializing in IV therapy…</p>`.
3. Run the coverage script. The sentence is reported `MISSING`.

Seen on every run until the mockups were changed. A label without a period in the same list matches.

## Expected behavior

A "label: body" line whose label is a name with an initial or abbreviation (`Marine G.`, `John D.`, `Dr. Smith`) counts as covered when the mockup renders the label and the body as separate elements, the same as a label without a period.

## Urgency

Any team, staff or author list where a name carries an initial or a title with a period fails `mockups-content-verify` on every mockup that renders the name as a heading. The failure is false: the copy is on the page.

Workaround used: four repair dispatches added a visually hidden colon after each team name (`<span class="dx-vh">:</span>`) so the full sentence matches as one string, followed by a rerun of finalize and the check. About 20 minutes of extra runs, and markup added to the mockups only to satisfy the checker.

## Suspected cause

Supported hypothesis: `labelBodyPair` rejects a label containing `.`, `!` or `?`, presumably so a full sentence that happens to contain `: ` is not treated as a label. A period inside an initial or abbreviation trips the same test, so the pair fallback never runs and the sentence falls through to `MISSING`. The whole-sentence match fails first because the mockup has no colon between the two elements.

Whose view: agent.

Files read: `scripts/lib/matcher.ts` (lines 14 to 32) in the consumer checkout's copy of the framework, which is an installed copy and not the destination source. The writer file `homepage.md` and the four mockups.

Not inspected: `normalizer.ts` and the sentence splitter. The same run skipped two fragments under 12 characters (`Cavazos.` and `**Dr.`) that the splitter cut out of a name, which suggests the splitter also treats abbreviation periods as sentence ends. That was not followed further. The hypothesis would be disproved if a label with a period matches when the mockup has no colon.

Related reports: Tamdoma/tamdoma-framework#1002 and Tamdoma/tamdoma-framework#912 (both closed) asked for label and body rendered as separate elements to count as covered. Their fix is the `labelBodyPair` rule this report is about, so this is a gap in that fix, not a recurrence. Tamdoma/tamdoma-framework#1058 (closed) is the same class in a different checker: the proper-noun check read "Dr. Cavazos. He" as one name. Searched Tamdoma/tamdoma-framework, all states: `labelBodyPair`, `mockup coverage label period`, `mockup-paragraph-coverage`, `coverage matcher colon label`, `mockup content initial abbreviation`, `labelBodyPair matcher period` (limits 5 to 8), plus the filing account's reports since 2026-12-09 (limit 40).

## Source: operator door message 2026-12-15 (switch-on)

Okay, I just pulled a batch of four issues. We need to chart them out. Full autopilot mode. The consultant is already active in this tab. When you're done, run Akrogon next.

## Agent findings

- No seed holds a decision heading (door-open seed scan 2026-12-15T09:48Z: none).
- All named code is unchanged on origin/main 4b52ec7220.
