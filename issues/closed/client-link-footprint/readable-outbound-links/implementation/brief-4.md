# Brief U4: instruction and kit docs

## 1. Goal

Implement plan checklist item 12 (criterion 6): every live doc the leaf affects
teaches writer-written links and the review citation form, each with plain words and
one example where the plan requires it.

## 2. Numbered acceptance criteria

- AC4.1: `per-site.md` step 3 (the writer brief) plus `page-kind-provider_review.md`,
  `page-kind-topn_list.md` (including the rank-item link ban), and
  `page-kind-comparison.md` each describe the citation form in plain words with one
  example. Shared source line form: `Source: [Name](profile-url), YYYY-MM-DD`;
  website-only form: `Source: host, YYYY-MM-DD` with a scheme-less host, or the host
  named inline in plain text.
- AC4.2: `Source: <url>` appears nowhere under `.claude/skills/`; every remaining
  `[[DILUTOR_PLACEHOLDER_N]]` under `.claude/skills/` is gone except the inert
  `dilutor_placeholder_token` config key and its test fixtures (plan D16).
- AC4.3: `SKILL.md` (write-satellite-content), `dilutor-injection.md`, all other
  page-kind files, `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`,
  `anchor-text-probe.md` (title-as-anchor passes on YES), both `kit/quickref.md`
  files, `write-satellite-batch/SKILL.md` (final-body hash without injection helpers,
  evidence draft gains claim bindings), `search-pools-citations.md` (probe every
  citation through Bash), `search-providers.md` (capture GBP, resolve share links,
  confirm provider and city), `build-pools-file.md` (`POOLS_SOURCE_REJECTED`), and
  `build-providers-file.md` (`PROVIDERS_GBP_INVALID`) match landed code behavior.
  Finding codes taught: `dilutor_link_missing`, `dilutor_link_duplicate`,
  `dilutor_anchor_empty`, `dilutor_anchor_is_url`, `outbound_link_unplanned`,
  `claim_binding_missing`, `claim_binding_unknown_fact`,
  `claim_binding_wrong_provider`, `provider_link_wrong_target`,
  `provider_website_linked`, `rank_item_link_forbidden`, `client_link_misplaced`,
  `raw_url_in_text`.
- AC4.4: `dilutor_placeholder_count` labels become `dilutor_link_count` (prose only,
  meaning brief `dilutors[]` length). No subroutine manifest `inputs:`/`outputs:` are
  added, removed, or renamed.

## 3. Read-first list

- The plan's checklist item 12 (binding doc list; B holds the plan).
- `write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (pattern to copy
  for citation prose plus example).
- `write-satellite-content/subroutines/phases/per-site.md`.
- `arch-discover-providers/subroutines/discovery/search-pools-citations.md`.
- This skill folder's `ponytail.md` (ask B for path if unreachable; smallest diff,
  no new abstractions).

## 4. Change list and needed interfaces

Files owned: exactly the doc files named in AC4.1-AC4.4 (29 files, prose only).
Binding facts this unit needs (copied from the plan, verified against landed code
with grep before writing): probe usage
`bun scripts/probe-source.ts --url <https-url>`; halt codes `POOLS_SOURCE_REJECTED`
(`url -> reason`), `PROVIDERS_GBP_INVALID`, `PROBE_TRANSPORT_FAILED`; GBP URL rule
(place path or search with `api=1`, `query`, `query_place_id`); claim binding shape
`{claim, provider, dossier_ref: {kind, key}, source_url, observed_at}`; rank item =
`^\d+\.\s` line on `topn_list`, item 1 client-URL-only, items 2+ link-free.

- No prerequisites must land first, but this unit runs after U1/U2 so doc claims can
  be grepped against landed code. If a binding fact above contradicts landed code,
  that is a mismatch, not a doc edit.

## 5. Do-not, reasons and exceptions

- Do not edit code, schemas, or tests: docs only. Exception: none.
- Do not add, remove, or rename subroutine manifest inputs/outputs: prose-only edits
  keep `contracts:verify` stable. Exception: none.
- Do not touch historical `issues/` content or the `dilutor_placeholder_token` config
  key: frozen by the plan. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: prose only, manifests frozen, history frozen, and mismatch rather than
  rescoping.

## 6. Ordered steps

1. Grep every binding fact in section 4 against the landed worktree; record hits.
2. Review page-kind files plus `per-site.md` (AC4.1): prose plus one example each.
3. Remaining page-kind files plus `SKILL.md`, `dilutor-injection.md`,
   `anchor-text-probe.md`, batch SKILL, quickrefs (AC4.2-AC4.4).
4. Repair docs finding codes (AC4.3).
5. Research-side docs (AC4.3).
6. Run the AC4.2 greps plus section 7, then reread section 8 and fill the report.
   Grep-absence checks must exclude their own scope per the known lesson (build the
   pattern without the literal or scope the search away from the check itself).

Advisory size: about 29 small files and under 40 turns; work clearly beyond it
returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC4.1-AC4.4 hold with pasted grep evidence and section 7 passes. Commit
only owned paths in the worktree and return the commit ID with pasted command
results. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
