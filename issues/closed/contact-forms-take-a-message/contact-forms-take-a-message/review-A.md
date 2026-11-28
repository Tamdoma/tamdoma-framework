# Review A: contact-forms-take-a-message

check.review, slot A, 2026-11-25. Blind initial review.

- Base: `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`
- Reviewed head: `d75ffa8b427924cce7dce13f8f074c890c87657b`
- Verdict: `fix`

## Scope read

`brief.md`, `design.md`, `plan.md` (no implementation notes), `implementation/report.md`, the diff `32ce6d03d3..d75ffa8b42` (4 product files, 1 skill doc, 2 test files, 1 fixture), and the consumers named in C4.

## Verification evidence

- `akrogon verify` green on the reviewed head: `implementation/check-cheap-1795566771554-2747724.log` (includes `test:satellite-fixture-network`, determinism 353 files, 0 mismatches).
- Criterion proofs C1-C7 green. Logs are listed in `implementation/report.md`. C1-C5 ran on the tree committed unchanged as `c4730a3f64`. U2 touched only the fixture, which only the C6 case reads.
- Owned suites: 141 pass, 0 fail on the reviewed head (`implementation/check-regress-owned-1795566743431-2730043.log`).
- No rerun here: no code changed since those runs and no specific concern needs one.

## Criteria against the diff

- C1, C3: `openContactPairs` (`site-draws.ts:388-398`) applies the profile tier, then the pair tier, over `drawableContactPairs()`. `drawContactPair` keeps the lesson-50 shape. The widened set is all other sites (preceding exclusions plus every peer), so the profile tier holds network-wide while a fresh profile remains. A pick is kept in the pair tier only when no other site holds its exact pair. Traced: matches design 1a and X1.
- C2: both guards compare with `drawableContactPairs().length`. For up to 22 sites the widened open set holds at most 21 used distinct drawable pairs, so `hashIndex` never gets length 0 when a guard passes. Used no-message pairs match no drawable pair, so they remove nothing. See N1 for the plan guard's firing side.
- C4: the replay at `site-draws.ts:1069` is unchanged and has no drawable filter. The catalog keeps all 16 ids. `check-site-design.ts:190`, `design-prep.ts:856` and `site-package-render.ts:643` resolve by id and are untouched.
- C5: `generate-sitemap.ts:755` uses `drawableContactPairs()[0]`.
- C6: the baseline moved only the four `03-ia/sitemap.json` hashes, and the `_note` names the moved pairs. The drawn pair enters the sitemap only at `generate-sitemap.ts:755`, so no other key can depend on it.
- C7: `git diff --exit-code` exit 0.
- Design exclusions hold: no new profile, no renderer change, `dev-render-satellite` untouched, `checkContactForm` untouched, writer brief untouched.

## Tests

- New cases read their oracle from catalog fields (`MESSAGE_PROFILES`/`MESSAGE_PAIRS`), never a hand list, as the brief requires.
- The three deleted `contact-form-profiles criterion 5` cases are false under design 1a (16-distinct ceiling, 17-site refusal) or duplicated by the criterion-3 reservation case. The reasons are in the `Test-Change` trailer of `1aac21d5a4`.
- The baseline change carries its `Test-Change` trailer in `d75ffa8b42`, citing criterion 6.
- No test mocks the unit under test.

## Docs

The changed behavior is the contact pair fallback and the draw pool. `arch-differentiate-satellite-anatomy/SKILL.md` describes the fallback in two places. The diff updated line 115, but line 48 is stale (F1). `arch-plan-satellite-network/SKILL.md:96` names only the draw owner and stays true. No `AREA.md` is in the diff.

## Fix

### F1. The skill's input contract still says the contact_pair default is "the first vocabulary pair"

- Where: `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:48`, the `contact_pair` optional input description in the skill frontmatter. It reads: "Field-profile/layout pair stamped on the contact page; defaults to the first vocabulary pair."
- Realistic source: this frontmatter is the skill's declared input contract. An agent or handoff writer reads it whenever it calls `generateSitemap` without a drawn pair (the `buildPages` fallback path C5 covers).
- Consequence today: the same file now states two different defaults. Line 115 (updated in this diff) says the first drawable pair, whose profile has a message field. Line 48 says the first vocabulary pair, which names `contactPairs()[0]` over all 16 profiles, the pool this leaf excludes. A reader cannot tell which pool the fallback uses. The line becomes a false claim as soon as the catalog order puts a no-message profile first, and no check guards it.
- Gap hit: the plan's doc line for the fallback wording, and implement's rule to update any doc the diff makes stale.
- Repair: a docs-only edit of line 48 to match line 115. No product or test change, and no proof changes.

## Nits

### N1. The `network-plan.ts` contact guard's firing side is not observed

- Concern: `network-plan.ts:1094` halts `identity_pool_exhausted` at more than 20 sites, before the contact guard at `:1100`. The identity pool is read from the repo source (`entitySkillData`), not the test's temp root, so no test can stage a bigger pool. A break that removes the plan guard entirely passes every test. A break that tightens it (V6, `> 16`) is caught by the 20-site plan.
- Why deferred: no real network can reach the guard today, because the identity pool caps every plan at 20 sites. The firing side is the same expression as the preview guard, which is proven at 22 and 23 sites. The plan and report already record this as an open limitation.
- What would promote it: the identity pool growing past 22 records, which makes a 23-site plan reachable. Then the 23-site plan case becomes writable and required.

## Operator actions

None.
