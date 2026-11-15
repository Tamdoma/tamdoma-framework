# Leaf review D: photo-generate

R1 Criterion 2, first half, is not the leaf's to prove. Draft: brief.md line 14, "A gate run answered `done`, `skip` or `keep` without an approved plan makes no Images API call".
Evidence: `photo-gate.ts` `runPhotoGate` makes no network call and never invokes the new CLI; the design excludes any gate change. The claim is true before the leaf starts, so no deliberate break in leaf code can turn its test red.
Fix: reword to the CLI's own behavior: "Run without an approval matching the plan's hash, the CLI makes no Images API call and exits non-zero naming the hash." Keep the gate fact as a design line.

R2 Criterion 1's retention clause and criterion 6's agent half are instruction text, not outcomes. Draft: brief.md line 13 "while every photo a touched site already had stays placed"; line 18 "the placement lane leaves out a generated photo that shows a recognizable face"; design.md line 23 admits "instruction text with no test" and a placements file hand-built with the old entry.
Evidence: `replyEntries` returns only the supplied group, so the retention test passes on existing gate code alone. standing-design.md: a test exists only as proof of a criterion; shapes.md: a criterion is an observable result in the leaf's ownership.
Fix: cut both clauses from the criteria. State them as one criterion the leaf can show: "`photo-gate.md` placement instructions state the retained-entries rule and the recognizable-face rule." Criterion 1 keeps only "saved files are accepted by `photo-gate.ts --reply done --placements`".

R3 The face rule needs a way to tell a generated file from a dropped one, and the design forbids it. Draft: design.md line 21 "a generated candidate showing a recognizable face is left out"; line 41 "`photo-generation.json` is new and read only by this CLI".
Evidence: photo-gate.md Placement agent instructions say file names and generation prompts are never evidence. Operator stock photos may show faces, so the rule cannot apply to all candidates.
Fix: decide now. Simplest: the placement agent reads `00-network/photo-generation.json` `file` entries to know which candidates are generated. Change line 41 to name the placement lane as a second reader.

R4 A network failure after send has two conflicting outcomes. Draft: brief.md line 15 "a request that times out after it was sent is recorded `uncertain`"; line 16 "A 429, 5xx or network error is retried"; design.md line 23 lists "a socket error after send" as a test input.
Evidence: no draft line says whether an `uncertain` attempt is retried in the same run, whether it is called again on rerun, or whether earlier failed attempts count against the attempt bound. No timeout value is given (P3 saw 10.3 to 11.4 s).
Fix: decide now. Proposal: an error before the request is sent is transient and retried. A timeout or socket error after send is recorded `uncertain`, not retried in that run, and a rerun calls it again only under a new approval. State the timeout (for example 120 s).

R5 Plan shape, approval and file naming should be decided now, not left open. Draft: design.md line 28 "exact flag names open for the plan"; line 43 "Open for the plan: where the plan file and the approval record live".
Evidence: criteria 2, 3 and 5 depend on these. The design gives no saved-file name, so a changed prompt may overwrite the old file or leave a second candidate in the drop folder. B8 needs a per-job field saying whether "Treatment or equipment visible" applies, and no draft line names it or the sitemap `page_kind` values it maps from.
Fix: fix these in the design.
- Plan: `00-network/photo-generation-plan.json` with `model, size, quality, attempt_bound, sites[{site_id, direction, jobs[{page, subject, treatment_visible}], skipped[{page, reason}]}]`.
- Hash: sha256 of the plan file bytes.
- Approval: no approval record file. The CLI with `--plan` alone prints the job count, settings and hash and makes no call. The operator's reply quotes the hash. The agent reruns with `--approve <hash>`. Provenance already stores the plan hash.
- File name: one deterministic name per job that the same job overwrites.

R6 The design never states the constraint block or prompt order, and its copy of pick 3a still carries the replaced line. Draft: design.md line 9 "people unidentifiable or absent"; line 23 "The CLI's constraint block must equal the recorded prompt's constraint text".
Evidence: the full text and the order `${subject}. ${direction}. ${CONSTRAINTS}` exist only in `slots/p3/p3.ts`, an untracked chart file. The fixtures do not hold the prompt (response keys: `created, background, data, output_format, quality, safety_identifier, size, usage`). shapes.md: each design is self-contained.
Fix: quote the P3 `CONSTRAINTS` string and the join order verbatim in D1. Say the "Treatment or equipment visible." sentence is dropped for non-treatment jobs, and that this variant was never sent to the model.

R7 Fixture facts are off. Draft: design.md line 38 "`data[].b64_json`"; brief.md line 13 "request id".
Evidence: `slots/p3/site-01-response.json` `data[0]` also holds `generation_id`. The request id is the `x-request-id` header (`p3.ts`), so the body fixtures do not contain it.
Fix: say the replay builds the response with the header value from forks/producer-shape.md (req_0777…, req_c469…) and that this is recorded data, or record `generation_id` in provenance and drop the header field.

R8 `registerSecret` call is redundant. Draft: design.md line 28 "passed to `registerSecret`".
Evidence: `secret-env/index.ts` `readSecret` already calls `registerSecret(value)`, and `resolveSecret` goes through it. `resolveSecret` reads `process.env`, not a file, so "read from the consumer repo's `.env`" holds only when bun runs from the consumer root.
Fix: drop the `registerSecret` clause. State that the CLI runs with the consumer repo as cwd.

R9 Criterion 5 guards a case that does not occur and has no outcome value. Draft: brief.md line 17; design.md line 14 [C4].
Evidence: P2 and P3 sent the same subject four times and got four different sha256 values, and the API has no seed (design.md line 38). The test can only pass by replaying one fixture twice. The outcome set `saved, failed, uncertain` has no value for a refused duplicate.
Fix: remove criterion 5 and the byte-duplicate refusal as redundant under the operator's "do more with less" instruction. Visual sameness stays with the placement agent. If kept, name the recorded outcome.
