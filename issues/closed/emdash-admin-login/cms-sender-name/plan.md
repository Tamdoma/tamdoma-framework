# Plan: cms-sender-name

Debate off (`debate: "no"`); direct synthesis from the brief and locked design. Design Q1 pick 1a and Q2 pick 2a stand. No `Missing:` env lines in `akrogon status`; `env_names` is empty. The live send proof stays in `readiness.yaml`; this leaf makes no outside call.

## Decisions

- **D1** — Pattern line becomes `plugins: [cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })],` in `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:69`. `[EMAIL_FROM]` stays a single-fill email; `[SITE_NAME]` now occurs twice in the file.
- **D2** — `write-profile.ts` `astroConfig` fill chain (lines 343-348): every placeholder gets the function-replacer form, `.replaceAll("[TOKEN]", () => escapeJsString(value))`. The lock binds only `[SITE_NAME]`; the plan resolves the design's open question by applying the same mechanism to `[EMAIL_FROM]`, `[LOGO_PATH]`, `[FAVICON_PATH]`, `[FOOTER_LABEL]` — `FOOTER_LABEL` is env-sourced so the `$`-sequence hazard exists there too, and one mechanism is simpler than two.
- **D3** — Fixture `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs:74` becomes `plugins: [cloudflareEmail({ from: { email: 'fixture@example.com', name: 'Fixture Site' } })],`, matching its `siteName: 'Fixture Site'`.
- **D4** — Doc statements are fixed text. `kit/README.md:351` usage line gains the sentence `[SITE_NAME] fills both the sender name (cloudflareEmail from.name) and the admin siteName.` `kit/quickref.md:60` gains `; [SITE_NAME] fills both the sender name and the admin siteName.`
- **D5** — Rerun title source unchanged. Verified at `write-profile.ts:312`: `/siteName\s*:\s*'((?:[^'\\]|\\.)*)'/` requires the literal `siteName`, so `name:` inside `from` cannot match; the rerun still reads `admin.siteName`.
- **D6** — No other consumer parses the `from:` shape (design's last open item, resolved): `run-upgrade.ts` and `spine.ts` hold zero `from:`/`cloudflareEmail`/`astro.config`/`siteName` matches. `convert-fit.ts` `astroConfigFindings` runs only on the first run over the *source* project's config and is skipped on rerun; `generatedFileFindings` compares `.emdash/written-hashes.json`, which write-profile writes and hashes — no change.
- **D7** — No backfill for existing sites (Q2 2a): no known broken site; both known live sites carry the hand fix.

## Read-first

- `docs/reference-index.md` (index; no linked AREA applies to this leaf)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (lines 290-420: fill chain, rerun regex, `put`)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (the one line)
- `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts` (`escapeJsString`)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (`runStdout`, `copyFixture("fixture")`, `baseArgs`, `TEST_EMDASH_*` env at module scope)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs`, `kit/README.md:351`, `kit/quickref.md:60`

## Interfaces

None new. Reuses `escapeJsString` (`lib/offer-routes.ts`) and the existing `runStdout`/`copyFixture`/`baseArgs` test harness.

## Units — one wave of two

Wave rule check: disjoint owned paths; U1's proof runs `dev-build-emdash/test/fixture` scratch copies, U2's proof reads the three kit files — no shared test resource, no ordering. Not serial-solo.

### U1 — named sender in the generated config

Owns:

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` — D1 line change
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — D2 chain rewrite

Proves criteria 1 and 2 via `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "sender name"`.

### U2 — fixture and kit docs

Owns:

- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` — D3 (`Test-Change:` trailer; the commit changing an existing fixture file carries it, citing criterion 3)
- `.claude/skills/dev-build-astro/kit/README.md` — D4 sentence at line 351
- `.claude/skills/dev-build-astro/kit/quickref.md` — D4 sentence at line 60

Proves criterion 3 via the observation command below.

## Tests written at plan.synthesis (committed before product code)

`.claude/skills/dev-build-emdash/test/write-profile.test.ts` (the commit carries `Test-Change:` trailers — it both changes the line-143 expectation and adds a case):

1. Line 143: `expect(config).toContain("from: 'cms@" + SENDER_VALUE + "'");` becomes the object form `from: { email: 'cms@<SENDER_VALUE>', name: 'Fixture Site' }`. Source: brief criterion 1 — the string `from` is the defect the leaf removes.
2. New test `sender name and admin siteName fill from the site title, including $&, across reruns`: `copyFixture("fixture")`; rewrite `src/layouts/BaseLayout.astro` `siteTitle = 'Fixture Site'` to `siteTitle = 'R&R $& Fixture'`; first `runStdout(baseArgs)` expects `from: { email: 'cms@<SENDER_VALUE>', name: 'R&R $& Fixture' }`, `siteName: 'R&R $& Fixture'`, and no `[SITE_NAME]` left; second `runStdout` expects the same two assertions — the name never drifts from `siteName`. Under the old `.replace` chain this fails red on three fronts: `name:` absent (no pattern slot), `[SITE_NAME]` literal reinserted by `$&` expansion, and `siteName` holding the unescaped expansion.

## Verification — criterion to observation

| # | Boundary | Before → after | Failure it catches | Command | Size | Rerun trigger |
|---|----------|----------------|--------------------|---------|------|---------------|
| 1 | `write-profile.ts` spawned over a fixture copy; written `astro.config.mjs` read back | `from: 'cms@…'` string, `[SITE_NAME]` single fill, `$&` titles corrupted → `from: { email, name }` object, both slots filled literally | `send_email` binding TypeError on nameless `from` = admin lockout (#353); `$&` corruption writes an unfilled literal into a live config | `akrogon run-check --name c1-sender-first-run -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "happy path converts the fixture|sender name"` | minutes (fixture copy + bun install inside write-profile) | any change to the pattern file, the fill chain, the fixture, or `extractSiteTitle` |
| 2 | Same test, second `runStdout` over the converted project | rerun re-emits whatever string form existed → rerun writes back the same `name`/`siteName` it read | sender name drifts from admin site name across reruns | `akrogon run-check --name c2-sender-rerun -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "sender name"` | minutes | fill chain, rerun regex (`write-profile.ts:312`), pattern file |
| 3 | Read the three kit files | fixture `from: 'fixture@example.com'` string + docs listing `[SITE_NAME]` as an admin fill only → object `from` + fixed D4 sentences | kit teaches the string `from` that 1.0.1 rejects at send time; docs misstate what `[SITE_NAME]` fills | `akrogon run-check --name c3-kit-docs -- sh -c "grep -nF \"from: { email: 'fixture@example.com', name: 'Fixture Site' }\" ./.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs && grep -nF '[SITE_NAME] fills both the sender name' ./.claude/skills/dev-build-astro/kit/README.md ./.claude/skills/dev-build-astro/kit/quickref.md"` | seconds | any edit to the three files |

Both commands run under `akrogon run-check`; `akrogon log <path>` reads a cited log. No `merge_checks` or whole-suite requirement — the brief names none. No outside call, no paid action, no restart boundaries (not a slow-run leaf beyond the fixture install inside the existing 120 s timeouts).

## Doc checklist

- `.claude/skills/dev-build-astro/kit/README.md` — human doc, D4 sentence (line 351)
- `.claude/skills/dev-build-astro/kit/quickref.md` — human doc, D4 sentence (line 60)
- No agent doc affected.

## Red evidence at plan time

Against pre-change code (`akrogon run-check`, logs under `implementation/`):

- `check c1-c2-red: 1 implementation/check-c1-c2-red-1792655615841-3553898.log` — `sender name … across reruns` fails at line 233: received `plugins: [cloudflareEmail({ from: 'cms@mail.u4-test-9c2b.invalid' })]` and `siteName: 'R&R const siteTitle = '` — the `$&` in the title expanded the matched text into the written config, exactly the corruption the function replacer prevents.
- `check c1-happy-red: 1 implementation/check-c1-happy-red-1792655624878-3555112.log` — `happy path converts the fixture` fails at line 143: emitted config still holds the string `from: 'cms@mail.u4-test-9c2b.invalid'`.

Criterion 3's command reads state that does not exist yet (object `from`, D4 sentences), so it fails until U2 lands by construction; its green run at review is the proof.
