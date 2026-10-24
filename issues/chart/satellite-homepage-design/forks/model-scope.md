# Model scope

## Question

Q2. Within the saved design (design-form D1 to D6), who supplies the homepage headline and short display copy, the palette and the fonts?

### Carries

- design-form D2: text enters the design only through bindings to existing ids.
- Operator 2026-10-23 and the 2026-09-23 lock (see design-form Carries).
- Opening map K3 (`slots/map-merged.md`), rebuttal B1 on fonts.

## Findings

- The h1 is `source.title`, so the home h1 is "Home" (`.claude/skills/dev-render-satellite/scripts/render-page.ts:280-281`). (A,B)
- Home body copy is written and verified by the content lane (`write-satellite-content/SKILL.md:80`, `targeted/page-kind-home`), with proper-noun and claim checks at assembly (`write-satellite-content/SKILL.md:115`). (A)
- The palette is derived by hash from `persona_id` (`design-create-design-system/scripts/generate-satellite-tokens.ts:263-300`) and rewritten on every build (`dev-render-satellite/scripts/site-dist.ts:737-742`). Contrast halts at build (`scripts/tokens-css.ts:5-6`). (A,B)
- Fonts are delivered from a per-version manifest, 14 families with regular and bold faces (`dev-render-satellite/fonts.json`, loaded at `scripts/profiles.ts:245`), files and licences copied at `site-dist.ts:687`. (B; family count A, 2026-10-23)

Options, headline and display copy:

- O1. The content lane's home unit also writes a headline and any short display lines, verified with the rest of home copy. The design binds to them.
- O2. The design step writes them and copy verification checks them afterwards. Adds a second copy writer and a second verification path.

Options, palette:

- O3. The design supplies the palette as semantic token values in the existing tokens schema. For a designed site the build uses those values instead of the hash generator, and the existing contrast halt still runs.
- O4. Keep the hash palette and let the design only reference it.

Options, fonts:

- O5. The design chooses heading and body families from the delivered font manifest or system stacks. New families enter through a renderer version's manifest.
- O6. The design may add any font per site, with per-site licence and delivery records.

## Taken

A's pick (autopilot, 2026-10-23): O1, O3, O5.

Reason: O1 keeps one writer and one verification path for all copy, so a headline cannot carry an unchecked claim. O3 gives the model the palette #366 asks for while keeping the one schema that tokens-css and the contrast check already read. O5 gives 14 families plus system stacks, enough for clear difference between ten sites, with no new licence or delivery machinery.

Rejected: O2 duplicates copy verification. O4 leaves the colour unchosen, against the operator's direction. O6 adds licence and delivery work no current need asks for.

Operator correction 2026-10-23: fonts take O6 over O5 (D9). The O5 reason and the O6 rejection above no longer bind; the operator's words make font choice part of the unconstrained design.

Binding decisions:

- D7. Headline and short display lines are written by a new content-lane route, run at the start of the design phase for each site entering design, into a sidecar file beside the home body (not front matter, so `subroutines/targeted/page-kind-home.md:5` and `:14` stay as they are). It is verified with the content lane's existing proper-noun and claim checks. The h1 binds to the headline, never to the page title. Sites that do not enter design never need the file. (B rebuttal B1)
- D8. The design's palette is written in the satellite tokens schema. For a site with a saved design the build reads it instead of calling the hash generator. Sites without a design keep the hash palette.
- D9. Reopened by the operator correction 2026-10-23 ("they should not have any con constrictions or constraints when it comes to the actual design"): the design may choose any openly licensed font family (for example from Google Fonts or Fontsource). The design step fetches the woff2 files and licence once, saves them with the site's design, and records their source, so render stays offline and reproducible. The 14-family manifest stays for sites without a design. (O6 taken over O5)

Consultant rebuttal: B1 (`../slots/forks-rebuttal-B.md`) showed legacy sites have no way to get a headline without rewriting the home body. A accepted and D7 now runs a bounded display-copy route inside the design phase.

Consultant dissent: none. B allowed either headline owner under copy verification (map D2) and accepted no specific font rule (rebuttal B1 left it open).

## Proofs

- P2. Font fetch (2026-10-23, read-only public calls, no account). Commands: `curl https://api.fontsource.org/v1/fonts/fraunces`, then the `variants.400.normal.latin.url.woff2` URL it returned (`https://cdn.jsdelivr.net/fontsource/fonts/fraunces@latest/latin-400-normal.woff2`), then `https://cdn.jsdelivr.net/npm/@fontsource/fraunces/LICENSE`, run from the session scratchpad with curl 8.23.0. Identity: anonymous. Observed: metadata 200 with `license` "OFL-1.1", `version` "v38", `lastModified` "2025-09-10"; woff2 200, 17968 bytes, `wOF2` magic; licence 200 with the SIL Open Font License 1.1 text. Cleanup: scratch folder removed and absence checked. Limits: proves the metadata, file and licence URLs and the licence field for one family. The `@latest` URL is not pinned, so the design step records the `version` field and saved bytes, not the URL, as the source. It does not prove Google Fonts, rate limits or every family's licence field.
