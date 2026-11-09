# Sub-brief 3: EmDash branch — U3

Worktree: `/home/ivan/.akrogon/worktrees/framework/social-preview-card-u3` (create it yourself: `git -C /home/ivan/.akrogon/worktrees/framework/social-preview-card worktree add --detach /home/ivan/.akrogon/worktrees/framework/social-preview-card-u3 HEAD` — lane HEAD is `930df88932`, leaf `social-preview-card`, repo framework. If the path exists and is occupied, stop and report it.)

## 1. Goal

Implement plan decisions D6–D9, D10(rest): EmDash pages emit the default `/og-image.jpg` social card on the approved static origin; `crawl-compare` captures each same-site social image's bytes into `dist-emdash`; the `sitemap-shape` EmDash branch (already implemented by U2) checks them. Brief done-criteria 7–10.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t "social"` → 3 pass, 0 fail: (a) "crawled pages carry production social tags and dist-emdash holds the served card bytes" — every crawled non-404 page carries exactly one `og:image` == `twitter:image` = `https://fixture-static.test/og-image.jpg`, `dist-emdash/og-image.jpg` is byte-identical to `public/og-image.jpg`, and `verify-sitemap.js --runtime emdash` exits 0 on the real `dist-emdash`; (b)+(c) the two negative tests exit 1 naming `SOCIAL_IMAGE_FETCH_FAILED` + the URL.
2. `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` → all pass including the 6 social cases (already green — do not break).
3. `dev-build-emdash/verification-gates.json` `sitemap-shape` description mentions the social check; `subroutines/convert.md` documents the card step before crawl-compare.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — currently emits `og:image`/`twitter:image` only when `seo.ogImage` (lines ~81, ~90). `seo.canonical` carries the pinned production origin on every crawled route.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — line ~375–385: `staticOrigin = readBuildOrigin(staticDir)` and the kit substitution chain (`"[JSON_LD_BY_ROUTE]"`, `jsStringLiteral`) where your token replacement belongs.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — `readBuildOrigin`, `staticDistDir` (tries `dist` then `dist-static`).
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — route capture loop, `dist-emdash` writers, `.build-origin.json` written with `site: origin` (transport), `CodedError` + failure codes list in header doc.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — `verifyEmdashDist` already collects pages + checks them (U2's work); read it only to understand what dist-emdash layout it expects (image at `dist-emdash<pathname>`).
- `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — the 3 social tests (locked, read them); `setupFilledProject`, `beforeConvert` hook.
- `.claude/skills/dev-build-emdash/subroutines/convert.md` — conversion step list where the card step lands.

## 4. Change list and needed interfaces

Owned paths:

- EDIT `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — add frontmatter: `const SOCIAL_IMAGE_ORIGIN = "[SOCIAL_IMAGE_ORIGIN]";` then a try-chained base so an unsubstituted pattern still renders:
  ```ts
  let socialBase: URL;
  try { socialBase = new URL(SOCIAL_IMAGE_ORIGIN); }
  catch { try { socialBase = new URL(seo.canonical); } catch { socialBase = Astro.url; } }
  const socialImage = new URL(seo.ogImage ?? "/og-image.jpg", socialBase).href;
  ```
  Replace the two `{seo.ogImage && …}` conditionals so `og:image`/`twitter:image` emit unconditionally with `content={socialImage}`. Add one comment line: default social card, write-profile pins `[SOCIAL_IMAGE_ORIGIN]` to the approved static origin.
- EDIT `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — in the layout substitution chain (~line 379) add `.replace('"[SOCIAL_IMAGE_ORIGIN]"', () => jsStringLiteral(staticOrigin ?? ""))` (match how `jsStringLiteral` is used for the analytics slots; if it returns a quoted literal, replace the whole `'"[SOCIAL_IMAGE_ORIGIN]"'` token including the pattern's quotes — inspect the file and pick the exact form that produces `const SOCIAL_IMAGE_ORIGIN = "https://fixture-static.test"` in the output).
- EDIT `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` —
  * import `readBuildOrigin` from `./lib/convert-shared` and `sharp` (already a dep of this package via lib/compare).
  * In `main`, before the route loop, compute `const approvedSite = readBuildOrigin(staticDir)` (`staticDir` is already computed as `dist-static` — check; `readBuildOrigin` takes the dist DIR). If it returns null, treat no URL as same-site.
  * Inside the route loop after `capturePage`, parse the captured `emdash.html` head for `meta[property="og:image"]`/`meta[name="twitter:image"]` content values (a small regex or node-html-parser — lib/compare already imports `parse` from node-html-parser); collect absolute `http(s)` URLs whose `new URL(u).host` equals `new URL(approvedSite).host` into a `Map<pathname,url>` (dedupe by URL).
  * After the route loop, for each distinct URL fetch `origin + url.pathname` (the crawled runtime — NEVER the tag's own host; fixture-static.test is unresolvable), require `res.ok` AND `sharp` decodes the body (await `sharp(buf).metadata()` succeeds), else throw `CodedError("SOCIAL_IMAGE_FETCH_FAILED", url)` — exit 1 via the existing catch. Write the bytes to `path.join(outDir, pathname)` (mkdir parents first), before `.build-origin.json` is written so the tree hash covers them.
  * Add `SOCIAL_IMAGE_FETCH_FAILED` to the header's failure-codes doc.
- EDIT `.claude/skills/dev-build-emdash/verification-gates.json` — extend `sitemap-shape` description with the social check (mirror the dev-build-astro wording).
- EDIT `.claude/skills/dev-build-emdash/subroutines/convert.md` — add a step between fill-local (step 3) and crawl-compare (step 4): run `bun .claude/skills/dev-build-astro/scripts/social-card.ts --project-path <project_path> --design-system <design_system_path>` to write `public/og-image.jpg` so the crawl serves it; a missing input halts `SOCIAL_CARD_INPUT_MISSING:<input>`.

Must land first: U1 `social-card.ts` + U2 `verifyEmdashDist` social check — both already on HEAD `930df88932`. Shared test resource: the real local EmDash server — your targeted tests share it with nobody (you are the only worker).

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, or `patch-social-tags.ts` — locked; a red test is your code bug or a mismatch to A.
- Do not change `rewriteStaticRoute`'s `ogImage: null` — the layout supplies the default; entry/home/offer routes keep their `getSeoMeta` calls unchanged (a site-setting `defaultOgImage` must keep winning, D8).
- Do not fetch the tag URL's own host in crawl-compare — the production origin is unreachable in tests and forbidden by design (transport only).
- Do not touch `verify-sitemap.js`, `social-card.ts`, or static fixtures — U1/U2 own them.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.
- Restated: locked tests stay; other units' paths are returned as mismatch, never edited.

## 6. Ordered steps

1. Create the u3 worktree; `bun install --frozen-lockfile --backend=copyfile` inside it.
2. Edit the kit layout + write-profile substitution; quick grep that a converted layout would carry the origin literal.
3. Edit crawl-compare (parse + collect + fetch + save + error code + doc line).
4. Docs: verification-gates.json + convert.md.
5. Run the two commands below; iterate until green.

Advisory size: ~4 files, under 30 turns (each crawl test is ~40–90 s).

## 7. Commands

- `akrogon run-check --name crawl-social -- bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t "social"`
- `akrogon run-check --name sitemap-emdash-gate -- bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`

Run only these. `akrogon verify`, criterion proofs and `checks` belong to A.

## 8. Done-when, evidence and report

Both commands green through cited `check` lines; commit(s) on the detached HEAD containing only owned paths; report the commit ID. No `Test-Change:` trailers needed (you touch no test path).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
