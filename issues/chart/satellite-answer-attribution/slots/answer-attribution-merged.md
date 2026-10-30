# answer-attribution merged notes (A answer-attribution-A.md, B answer-attribution-B.md, C answer-attribution-C.md)

## Q1 built answer author/url, about node
- Omit `Answer.author`, `Answer.url` and the about `#answer-author` node; keep `#publisher` (B,C). Reason: nothing visible supports any author; author and url are recommended only; a field that does not exist cannot drift back (C); publishing is not authorship (B). Cost: recommended properties absent.
- Publisher reference as author (A). Rejected by B (no authorship evidence) and C (keeps a claim with no eligibility gain, renderer must check the node exists, audit must parse `@id`-only authors).
- Client expert when visibly credited: rejected (A,B,C), no per-answer provenance, needs a new flag; a credited shared expert is still a cross-site tie (C).
- `Answer.url` = own page: rejected (A,B,C), no answer anchor contract.
- Evidence: Google QAPage docs 2026-10-29, Answer requires only `text`, author/url recommended (A,B,C); structured-data policies, marked-up content must be visible and true (B,C). Templates: author and `Answer.url` client-bound; nothing references `#answer-author` by `@id` (C).
- Pitfalls: about node left behind (B,C) removed by dropping the node and stripping refs; differently nested Answer or `suggestedAnswer` (C) removed by matching by `@type` Answer and `@id` suffix, not path; `dev-render-satellite/test/fixture-ctx.ts` `patchLocalQaAuthors` rewrites fixture authors to Person (C), leaf updates or deletes it.

## Q2 rule owner
- Renderer only at `site-dist.ts` `fillSchemaPayload` for local_qa, reusing removed-id/ref stripping; templates, `schema-mapper.ts`, stored schema, config `expert_name`/`expert_title` unchanged; next frozen renderer version; existing networks repin and rebuild (A,B,C).
- Rejected: planner change for new networks (two owners forever, not future-only without versioned plan rules) (A,B,C); drift exception (A,B,C); deleting expert fields (B,C), changes stored bytes and accepted configs.
- Docs: SKILL step 5 must separate stored binding from published output (A,B); downstream-contract doc lines in discover and render skills naming the strip and why fields stay (C).
- Pitfalls: helper proven but not the frozen entry (B) removed by exercising the released frozen renderer on a legacy stored payload; broad recursive deletion (B) removed by local_qa scope from existing site metadata; claiming deployed networks repaired (B,C) removed by stating repin and rebuild per site.

## Q3 audit
- Remove both client-binding rules: `networkQAChecks` author-type expectation and per-site `assertAnswerAuthorOrigin` (`CLIENT_ORIGIN_VIOLATION`) (B found the second; A,C did not name it).
- Refuse an `Answer` with `author` or `url`, and any `#answer-author` node or reference, on question and about pages (B,C). Collector widens past `question_detail` (B,C); check property existence, not inline `@type` (B).
- Host rule: refuse any `url`/`sameAs`/`@id` whose parsed host equals the client `primary_site` host in local_qa graphs (C), parsed hosts, unparseable value refused (C). Rejected by B (strings cannot establish authorship). A had a name and host scan; names rejected (B,C): `Answer.text` holds body prose that mentions the client.
- Scope: package local_qa sites at every renderer version, halt naming the repin (A,B); all versions package and pooled (C).
- Rejected: delete only (A,B,C); require publisher author (B,C).
- Proof: legacy-input frozen render passes; deliberate reinsertion of author, url and about node fails; a legitimate client mention passes (B).

## Open questions
- QAPage eligibility: Google says no QAPage for a single site-written answer with no way for users to add answers (A,B); `answerCount` missing (B). Off this chart's destination.
- Acceptance boundary: framework renderer and audit proven on fixtures vs repairing a named existing network (B).
- `expert_bio` slot name on the about page claims a biography (C). Off destination.
- What ever retires the renderer strip (C): accept never.

## Where slots differ
1. Q1 author: publisher reference (A) vs omit (B,C).
2. Q3 host rule: add (C) vs none (B).
3. Q3 scope: package only (A,B) vs package and pooled (C).
