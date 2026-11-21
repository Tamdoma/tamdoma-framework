# Leaf review D: dist-checker-truth

Slot D, 2026-11-21, main 2321ad03bc. Read as the implementer: all four drafts under `slots/leaf-drafts/`. Disagreements only. Paths relative to `.claude/skills/` unless they start with `issues/`, `learnings/` or `package.json`. Every result is from a command run today. Prototypes ran in memory. No repo file changed. Scratch files deleted.

Every done-criterion can pass inside its leaf's ownership. I prototyped both walker leaves against every input the criteria name, and I built the kit leaf's fixture in the last round. No pick is reopened. The disagreements are about wording, two pinned positions and missing proof rows.

| Leaf | Result |
|---|---|
| `bracket-asterisk-markers` | X1, X2, X3, L1 |
| `reject-literal-removal` | X1, X3, L2, L3 |
| `image-notes-astro-comment` | X1, L4 |
| `leak-raw-comment-skip` | X1, X2, X3 |

## Across leaves

### X1. Criteria name test files, an assertion and commands that only the merge check runs

Rule: `chart-issues/assets/shapes.md`, the done-criterion line and the audit paragraph. A criterion states an observable result, "never a test file, assertion or test count", and never cites a `merge_checks` command.

Facts: `issues/config.yaml` sets `checks: cheap: bun run framework:verify:cheap` and `merge_checks: verify: bun run framework:verify`. None of the commands the drafts name is in `framework:verify:cheap`. `test:sb-markdown-leak` runs in `rest-b`, `test:sb-pitch-markdown-leak`, `test:consent-ad-signals` and `test:script-execution-gate` in `rest-c`, `test:remote-image` in `rest-d`. All four groups hang off `framework:verify:core`.

Clear cases, with the smallest rewording:

| Leaf, criterion | Names | Rewording |
|---|---|---|
| `reject-literal-removal` 1 | test file `consent-ad-signals.test.ts`, "an added assertion" | "Proof: the leaf's own test of that fixture run." |
| `reject-literal-removal` 2 | `consent-ad-signals.test.ts`, the path `dev-build-emdash/test/simple-banner.test.ts` | "Every consent-ad-signals fixture with a missing or dead reject control still fails the gate and names its case. The gate self-test and the emdash simple-banner gate run still pass." |
| `reject-literal-removal` 3 | "in the same test" | Drop the clause. `adsoff-pass` names the fixture already. |
| `image-notes-astro-comment` 2 | `run.js` | Drop "resolved from `run.js`'s source directory". The design's Fact for the plan holds it. |
| `bracket-asterisk-markers` 4, `leak-raw-comment-skip` 6 | "`framework:verify:rest-b` lists it" | Keep "`bun run test:markdown-leak-walker` runs the walker folder's tests". The list entry is a line in the merge check, not a result. Both designs' Leaf architecture already state it. |

Less certain, A's call on how far the rule reaches: `bracket-asterisk-markers` 3, `leak-raw-comment-skip` 5 and `image-notes-astro-comment` 4 cite sub-commands of the merge check as proof. If the rule covers sub-commands, state the result: "both gate self-tests keep their verdicts, pass fixture exit 0 and fail fixture exit 1".

One fact for `reject-literal-removal` 2: no verify group runs `simple-banner.test.ts`. Its only package script is `test:emdash-conversion`, and no `*verify*` script lists that. The implementer runs it by hand, and the merge gate will not catch a later break there.

### X2. "The identical package script" is not identical unless both positions are pinned

Both walker designs say each leaf adds the same script and lists it "beside `test:sb-markdown-leak`", and that "whichever lands second finds the line present". Tested in a temp git repo, second leaf rebased onto the first:

| Second leaf's edit | Rebase result |
|---|---|
| Same key line at the same place, token after `test:sb-markdown-leak` | clean, one key, one token |
| Same key line at another place in `scripts` | clean, and `package.json` now holds the key twice |
| Token before `test:sb-markdown-leak` instead of after | conflict |

Nothing catches the duplicate key: `lint` is `biome lint .claude integrations shared` and does not read the root `package.json`.

Smallest correction, same sentence in both designs: the script line goes directly after the `test:sb-markdown-leak` script line, and the list token goes directly after `test:sb-markdown-leak` in `framework:verify:rest-b`.

### X3. "Red on main" and three pre-existing parts rest on no proof row

The audit paragraph refuses a criterion whose pre-existing key part rests "only on a proof's `limits` or on no proof". The walker leaves' readiness files hold only the two self-tests, whose `limits` say "exit codes only". These observations from today can fill the rows (record: this file).

`bracket-asterisk-markers`, direct `scanHtml` on main:

- Criterion 1 inputs are all red. Both Korvat lines and `[*] a [*]` give one `italic-leak` each. `(**) i (**)` gives two `bold-leak`. The `&#42;` forms give the same findings. `alt="(*) a (*)"` gives `italic-leak:alt`. `alt` is in `_shared/constants/writer-content-attributes.json`.
- With the blanking prototyped in `collectPatternFindings`, all eight inputs give no finding.
- Criterion 2 inputs give the named reasons on main and with the prototype, at the same line and column: `(*) *stvarno* (*)` one `italic-leak@1:8`, `Polje (*) je *obvezno*` `italic-leak@1:17`, `(\*) da (\*)` `italic-leak@1:6`, the `**24-hour**` line two `bold-leak` and no italic, `(*] a [*)` `italic-leak@1:5`, `[*](/info)` `markdown-link-leak@1:4`.
- Fixture finding counts are unchanged with the prototype: astro pass 0, fail 19. Pitch pass 0, fail 11.

`leak-raw-comment-skip`, direct `scanHtml` on main and with a prototype (parse5 parse with source locations, blank comment and excluded-element ranges keeping line breaks, then the existing scans):

- Criterion 1 is red on main for all four inputs. The notes input gives `html-comment-leak@3:1`. The `alt="**draft**"` comment gives one `html-comment-leak` and two `bold-leak:alt`. `verify-404/comment-only-noindex/dist/404.html` gives `html-comment-leak@5:49`. `20-commented-redirect/candidate/dist/offer-b/index.html` gives `html-comment-leak@5:108`. The prototype gives no finding on all four.
- Criteria 2, 3 and 4 all pass with the prototype. Red on main today: the `<pre>` in a comment case (only `html-comment-leak`, the bold leak is lost), the `<pre><!-- </pre> -->` case (three findings), the unclosed comment (reports `bold-leak`), and the line case (reports line 5, the prototype reports line 7).
- Fixture finding counts are unchanged with the prototype: 0 and 19, 0 and 11.
- parse5 is usable from the CommonJS walker: `node_modules/parse5/package.json` is 7.3.0 with `exports.require: ./dist/cjs/index.js`. It is under `dependencies` in the framework's `package.json` (line 244). The Buffalo consumer root declares it too (`package.json` line 249) and has it installed, which matters because the walker runs in consumer repos.

`reject-literal-removal`: the readiness row shows the line three times in the self-test fixtures, not on `accept-pass`. I ran the body of `hasDataConsentReject` on every `consent-ad-signals/*/dist/index.html`. It returns false for all twelve, `accept-pass` and `adsoff-pass` included. So the line prints on each today and criterion 1 is red on main. `runGate` in the test already returns `stderr`.

## Per leaf

### L1. `bracket-asterisk-markers` design, "Open for the plan": the stated reason is wrong

The design says blanking before every rule gives the same result "because only those rules match `*`". `markdown-link-leak` (`\[[^\]]+\]\(\/[^)]+\)`) and `image-leak` both accept `[*]`. The result is still the same, for a different reason: a blanked `[ ]` still satisfies them. Verified with blanking before every rule: `[*](/info)` reports `markdown-link-leak@1:4`. None of the 14 lexeme terms holds `*`, `(` or `[`.

Smallest correction: replace the reason with "blanked brackets still match the link and image rules (criterion 2's `[*](/info)` case)".

### L2. `reject-literal-removal`: "lock 5a" points at a decision the design does not carry

The brief's Why says "lock 5a lets such banners pass". The design's binding section quotes this session's signpost 5a, which is about proof and split. The decision meant is another chart's:

- `issues/chart/site-output-signal/forks/signposts.md` 5a: "A check runs only on evidence the site can have."
- `issues/chart/site-output-signal/forks/consent-ad-signals.md` Taken: "With `ad_signals` absent or false that update grants no ad signal, and nothing more is required, so installed sites without a reject marker or restore call still pass (C, lock 5a)."

An implementer reading the design alone finds a 5a that says nothing about banners.

Smallest correction: the brief says "the consent-ad-signals design lets such banners pass", and the design's binding section adds that Taken sentence verbatim with its path. Criterion 3 is that decision's regression check.

### L3. `reject-literal-removal` criterion 5: the `Applied` line cannot name its own commit

The criterion allows "`<commit or file>`" and requires the same diff. A diff cannot hold its own hash. The lesson rule's form is "`<file:line or commit>`", and the commit form is what `/learn-issues` uses for a stop already on main.

Smallest correction: "ends with `Applied <YYYY-MM-DD> by <file:line>: <what stops it>`".

### L4. `image-notes-astro-comment`: the design misses one consumer of `run.js`

`dev-build-astro/test/remote-image/proxy-control.js` is the first step of `test:remote-image`. It spawns `run.js` on a page that attempts a build-time fetch and asserts `result.status === 1`. It reads nothing else from the run.

The leaf still holds: with the two new checks, that control run exits 1 before and after the template edit, and the final `run.js` step is the one that goes red then green. Smallest correction: add `proxy-control.js` to the design's consumer line with that note, so the plan does not add a check that exits with another code or skips on a failed earlier check.
