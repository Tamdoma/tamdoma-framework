# Sub-brief 4 — conversion-chain contract repair (production-compare, in-branch fix wave)

## 1. Goal

Repair the conversion-chain content loss that blocks this leaf's integration proof: seeded EmDash blocks drop `body` and nested `blocks` from `body_prose` sections, every `cta`/`contact_form` headline, and all of `client_gallery`'s `images`/`items`, because the kit block-map rows no longer declare the fields the fixture data (and the kit's own data template) carry. The failing tests in `build-seed.test.ts` — red on main before this leaf, documented in the leaf plan — are the contract spec.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` passes fully (currently 5 fail / 12 pass: `happy path builds setup and fill seeds`, `IMAGE_TOO_LARGE`, `IMAGE_FILE_MISSING`, `LOSSY_MARKDOWN`, `METADATA_IN_CONTENT` — all red because fields never map, so validation and media tracking never engage).
2. After build-seed on the main fixture, the home entry's `body_prose` block carries `heading`, `body`, and `blocks` (nested heading/content/shape items); the `cta` blocks carry their headline text; the `client_gallery` block carries `images` with `media_path`/`media_path_alt` and `items` with title/description.
3. `bun test ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts` stays green (the fixture-root-routes conversion must still seed).
4. `bunx emdash seed --validate`-equivalent behavior still passes — build-seed runs `checkSeed` internally; if nested repeaters inside block fields are schema-invalid the seed write itself will fail, which is a design-level mismatch you must surface, not work around.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/block-map.json` — the 16 rows; study `cta` (declares `heading`, evidence uses `headline`), `body-prose` (declares no `body`/`blocks`), `client-gallery` (declares `headline`/`subhead`/`photos`, evidence uses `images`/`items`)
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `mapRowFields` (copies only declared fields; images tracked only for `type: "image"`), `mapRepeaterItems` (same inside repeaters, image sub-fields supported)
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — the failing assertions at lines ~160-250 are the exact expected shapes; read them before writing code
- `.claude/skills/dev-build-emdash/test/fixture/src/data/pages/home.json` + `about.json` + `src/data/locations/*.json` — the data shapes that must survive: `story.body` (markdown text), `story.blocks[].{heading,content,shape}`, `gallery.images[].{slot,media_path,media_path_alt}`, `gallery.items[].{title,description}`, `cta/contact_form.headline`
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json` — the kit's own data template uses `headline` for cta (evidence the `cta` row's `heading` drifted)
- `.claude/skills/dev-build-emdash/test/fixture/src/components/comp-section-*.astro` — the components consume `headline` (cta), `blocks[].shape` (body-prose `data-shape` attribute), `images[].mediaPath` (gallery)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-astro/kit/emdash/block-map.json`
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` (only if the row declarations alone do not suffice — investigate first; the mapping machinery itself looks correct)
- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` (same: only if schema generation mishandles the new rows)

Interface notes:
- `cta` row: the evidence (kit template, fixture data, fixture components) uniformly uses `headline`. Decide replace vs add on that evidence; document the choice in your report. `heading` has no observed producer anywhere.
- `body-prose` row: `body` text markdown + `blocks` repeater of `{heading text, content text markdown, shape string}`.
- `client-gallery` row: `items` repeater `{title, description}` and `images` repeater with `slot` string, `media_path` **type `image`**, `media_path_alt` string — the image type is what engages media tracking (`trackImage`), which is what the negative tests and the media pipeline need. The `photos` shape has no observed producer; removal vs keeping is your evidence call, documented.
- The markdown validation (`assertMarkdownRoundTrip`) must engage for markdown fields — the LOSSY_MARKDOWN negative test passes only when conversion reaches it.
- `form_id` in contact_form data is intentionally dropped (rendered nowhere) — do not declare it; confirm it drops silently as today.
- Check for overlap: `build-seed.ts` is owned by the sibling leaf in merge (seed-fits-emdash) — do not edit it; the row declarations alone should suffice because `buildPageEntry` already copies whatever rows declare.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not edit fixture data, fixture components, or dist trees — the fixture is the evidence the rows must fit, not the reverse.
- Do not edit `build-seed.ts` (sibling overlap), `compare.ts`, `normalize.ts`, `crawl-compare.ts`, `write-profile.ts`, or any kit file other than `block-map.json`.
- Do not weaken validation to make negative tests pass — the negative tests must pass because validation now engages on real content, not because it is bypassed.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

These exclusions exist because tests are the leaf's contract, parallel workers share the lane, and unattended runs must not hang; the exceptions are exactly those stated and no others.

## 6. Ordered steps

1. Read the read-first files, especially build-seed.test.ts's failing assertions — they are the spec.
2. Rework the three block-map rows (cta, body-prose, client-gallery) to the evidence shapes.
3. Run the targeted tests (section 7). The suite takes minutes (build-seed conversions); run once in foreground with timeout above 15 minutes.
4. If failures remain, investigate whether `offer-content.ts`/`block-mapping.ts` need changes; prefer no change there.
5. Also verify the locations collection entries (north-town/south-ville body_prose blocks carry the same nested content — the suite's assertions cover some of this; read what they assert).
6. Commit exactly one commit containing all unit work, message naming the unit.

Advisory size: 1-3 files, under 30 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts
bun test ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Never run akrogon verify or integration suites — those are A's.

## 8. Done-when, evidence and report

All commands in section 7 exit 0. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
