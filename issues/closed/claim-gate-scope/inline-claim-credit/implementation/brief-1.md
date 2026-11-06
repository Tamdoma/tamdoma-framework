# Worker brief U1: inline claim credit — content-weaver-contract.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/inline-claim-credit-u1`
Leaf: `inline-claim-credit` (repo `framework`). Plan decisions D1–D5 + D7.

## 1. Goal

Make the satellite claim gates accept honest inline credit, per plan D1–D5:
provider-name digits and letter-attached digit runs stop demanding bindings,
heading figures are credited by same-binding sentences inside their section,
non-Google bindings credit by naming their source host inside the sentence,
and `urlHost` normalizes host comparisons (lowercase, strip `www.`).

## 2. Numbered acceptance criteria

From `plan.md` (criteria 1–3, 5), proven by the committed tests:

1. `assertClaimBindings` passes on a dossier with numbers {57,1,190,4.9} and provider "Perfect Med Spa 57" when the body prints the name, "GLP-1", "glp-3"; fails `CLAIM_BINDING_MISSING` on standalone 57/1/190, "4.9-star", "190-review".
2. A `##` heading printing a bound figure passes when a non-heading sentence in its section (through the next heading of equal or higher level, subsections included) prints a number of the same resolved binding with that binding's credit form in-sentence; fails `CLAIM_BINDING_WRONG_PROVIDER` when the section credits only a different binding of the same provider, the crediting sentence sits in the next section, or the sentence prints the figure without its credit form.
3. A non-Google binding (or a Google kind for a no-profile provider, or any binding whose source_url is not the provider's profile) is credited by naming `urlHost(binding.source_url)` inside the sentence, accepting optional `www.` and any case; naming a different host or only a later sentence fails. Google-form bindings (google_rating/google_review_count of a provider with `google_business_profile`, or `source_url === gbp.value`) still need the inline profile link in the sentence.
4. Page-level `Source: [Name](gbp), YYYY-MM-DD` credit keeps working including for heading figures (5a: `sharedProviders` untouched).
5. `assertFieldClaimCoverage` uses the same digit rules and name masking.

All of these are already written in `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` under `describe("inline-claim-credit")` and `home-display.test.ts` "display-field digit rules". They are currently red; you run them, you never edit them. A planned test that stays red once your code is correct is a mismatch you return, not a test fix.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — the functions you edit (see §4). Existing pattern to copy: the offset-preserving `Source:`/rank-marker masks in `assertClaimBindings`' `reviewText` construction and the `escapeRegExp` + boundary-regex pair already used by the host check.
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyHeadings` (already imported into the contract); returns `{line, text, tag}`, 1-based body lines, ATX+setext, fences excluded.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` `describe("inline-claim-credit")` — the exact expectations.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

All edits are inside `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, in the number/claim/link functions only (`dossierNumberSet` through `assertClaimBindings`, `assertFieldClaimCoverage`, `urlHost`, `claimSentences`, `assertNumberCoverage`). You own this file; unit U2 owns `check-review-edit.ts`; nothing is shared.

- `urlHost(url)`: return the host lowercased with a leading `www.` stripped. This feeds `websiteHostByName`, `providerByWebsiteHost`, `bindingHost` in `assertClaimBindings`, and `targetHost` inside `assertPageLinks` (PROVIDER_WEBSITE_LINKED then also catches `WWW.`-spelled provider-site links — sanctioned).
- Printed-number scan (D1): extract `printedNumbers(text): number[]` — `matchAll(/\d+(?:\.\d+)?/g)` minus any match whose left neighbour is `[A-Za-z]`, or is `-` preceded by `[A-Za-z]`. Use it in `assertNumberCoverage` in place of the bare matchAll, and reuse it for the section-credit scan so the same rule decides what a sentence prints.
- Provider-name mask (D2): in `assertClaimBindings` mask every `geography.providers[].name` in `reviewText`, offset-preserving (spaces), longest-name-first, bounded by `(?<![A-Za-z0-9])name(?![A-Za-z0-9])` on the escaped name. In `assertFieldClaimCoverage` apply the same mask to its `prose` before `claimSentences`.
- Heading sections (D3): parse `findBodyHeadings(prose)`; a sentence is a heading sentence when its start offset falls on a heading line; its section covers its line through the line before the next heading of equal or higher level (next heading whose numeric level ≤ this heading's level). For a heading sentence's figure, `covered(entry, headingSentence)` is true when a non-heading sentence inside the section prints a number in `entry.numbers` (via `printedNumbers`) and itself meets the credit form; then `sharedProviders.has(provider)` still covers (criterion 4 above). Heading sentences never credit anything.
- Credit form (D4): `googleForm(entry)` as in §2.3. Google-form → inline anchor to `gbp.value` inside the sentence (existing `proseStart` window). Otherwise → sentence text names the normalized `urlHost(binding.source_url)` with optional leading `www.` and case-insensitive match: `new RegExp("(?<![A-Za-z0-9.:/-])(?:www\\\\.)?" + escapeRegExp(host) + "(?![A-Za-z0-9-])", "i")`. This replaces the old `websiteForm` body-wide `linkStripped` match — the host is now required inside the sentence's own text. `|| sharedProviders.has(name)` covers both forms.
- Exported signatures: `assertClaimBindings`, `assertFieldClaimCoverage`, `runReviewPageChecks`, `bodyLinks`, etc. must not change (sibling leaf constraint). Add internal helpers only.
- Callers `assemble-page.ts:661`, `verify-network.ts:693`, `home-display.ts:82` need no change — verify by reading those call sites, not by editing.
- Comments: update only comments that describe rules you changed (the `Source:` mask comment, the `assertNumberCoverage` comment, the `websiteForm`/host comment). No doc files.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, `.md`, or anything outside `content-weaver-contract.ts` — scope lock; exception: a mismatch return to A with evidence.
- Do not touch `runEntries`, `sourcedProperNouns`, `buildReviewProperNounAllowlist`, `extractPageSubjectEntities`, `buildPageProperNounAllowlist`, `assertKnownProperNouns`, `unknownProperNoun` or any proper-noun surface — owned by the parallel leaf page-noun-builder; exception: none, return a mismatch.
- Do not remove or change `sharedProviders`, `BODY_LINK_SENTINEL`, dilutor/sentinel/link-placement checks, `resolveBinding`, `dossierNumberSet` — 5a keeps page-level credit; exception: none.
- Do not change any exported signature or add optional parameters — sibling-leaf contract ("no exported signature changes except additive optional inputs", and this leaf needs none); exception: a mismatch return.
- Do not widen matching beyond the stated rules (e.g. do not strip other `www.` prefixes inside words, do not treat non-ASCII as letters) — spec bounds; exception: none.
- Do not mask digits inside headings differently from body text — the digit rule is uniform, only credit location differs; exception: none.

Restating: exclusions are scope locks; the only exception channel is a mismatch return to A with evidence and the smallest brief correction.

## 6. Ordered steps

1. Read the functions listed in §3/§4 and the new test block.
2. Change `urlHost` (normalization) — acceptance: host compare is case/`www.`-insensitive everywhere it is used.
3. Add `printedNumbers` and apply it in `assertNumberCoverage`; add the provider-name mask in both callers.
4. Rework `assertClaimBindings`' `covered` closure into `sentenceCredit(entry, sentence)` + heading-section logic per §2.
5. Run the targeted command in §7; every inline-claim-credit test must pass and no other test in the file may regress. Iterate on failures inside your file only.
6. Commit on the detached HEAD with a `feat(inline-claim-credit)`-style message; report the commit ID.

Advisory size: 1 file, under ~15 turns. Clearly beyond that returns a mismatch with evidence.

## 7. Commands

Inside the worktree first:

```
bun install --frozen-lockfile --backend=copyfile
```

Targeted test runs (keep output via run-check and cite the `check <label>:` line):

```
akrogon run-check --name u1-contract -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
akrogon run-check --name u1-display -- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts
```

Do not run `akrogon verify` or other suites — A owns those.

## 8. Done-when, evidence and report

Every inline-claim-credit test green and the rest of `content-weaver-contract.test.ts` and `home-display.test.ts` green; one commit on the detached HEAD; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
