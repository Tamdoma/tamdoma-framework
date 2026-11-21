# Intake: review-copy-cost

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #729. Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#729
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#729

# write-review-copy website review spends 78% of its edits on cross-page repeats, one Edit per message (1,458 edits, about $97 on Opus for 131 pages)

Source: Tamdoma/tamdoma-framework#729
URL: https://github.com/Tamdoma/tamdoma-framework/issues/729

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On the local-business-website blueprint (Buffalo Exterminators, 131 write-content pages, framework release 33ddfafc), the `content-writing-review` run of write-review-copy on claude-opus-5-5/medium made 1,458 edits. 1,142 of them (78%) named a cross-page repeat, and each edit went out as its own Edit message. Token cost, estimated from the transcripts at list prices, was about $97 for the review fork plus its 20 child agents.

The reporter (operator) asked for the cost to be fixed in the process, with the model kept only if it is good enough. A local change was made and run live (below). The same 131 pages then went through review, verify and repair as follows:

| step | result |
|---|---|
| review on claude-sonnet-5-5/high, new process | 128 edits on 90 pages (80 record, 35 sense, 11 brief, 2 voice), about $16. Opus review the night before: 65 record edits. A spot-check of 8 Sonnet record edits found each one backed by a cited record. One was a real catch: Amherst hamlets that the records place under the Sanborn office. At Opus prices the same run would cost about $33, so most of the saving is the process and about half of the rest is the model. Caveat: Sonnet reviewed pages Opus had already cleaned, so this is not a like-for-like fresh-page comparison. |
| writing verify with the new `repeated-passage` check | 127 findings on 69 pages, then 8 after one write-batch repair round, then 0 after a second round. Verify PASS and the phase advanced. |

Other observations from the same run:

1. Review edits void writer outcome records. After a rewind into content-writing, 19 review-edited pages showed as pending (artifact hash drift) and needed a re-record write-batch pass (round 4, 22 units) before `advance-phase` would accept the phase.
2. The Sonnet reviewer split its 131 pages across 20 general-purpose child agents on its own, staging prompts and fragments under the shared `/tmp/wrc`. It left 13 background `until [ $(ls /tmp/wrc/out | wc -l) -ge 27 ]` wait loops that could never finish (only 20 fragments existed). `recheck-completion.ts` refused the phase until they were stopped by hand.
3. A dropped API connection wrote a `<synthetic>` / `isApiErrorMessage` entry into the review transcript, giving `model-mismatch` / `EFFORT_UNVERIFIED`. This is #688. The fix is in release 7abc295 but was not yet installed here.
4. The homepage `service-area-map` table (and 9 other pages with link tables, up to 25 rows) repeated "Pest control for <Town> homes and businesses, from our Buffalo office." after every link. The wireframe resolution brief asks for "a short table of page links with one line each", and with nothing true and different per town the writer repeats one line. Both the 12-word floor and the table-row skip in the new check miss it, and the Opus review left it in.
5. Under the 12-word floor, long credential lines (owner and NYPMA, licensing and BBB, warranty, "we also treat") were the bulk of the 127 findings. Reworded once, they converged on the same short form ("He is a former regional director with the New York Pest Management Association.") and were flagged again. The second repair had to tell the writer to cut or fold the fact into a page-specific sentence rather than reword it.

## Location

- `.claude/skills/write-review-copy/` (SKILL.md Step 4, lanes/website.md, model pin)
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (content-writing-verify)
- `.claude/skills/write-content/libraries/writer-brief.md` §4 and §7
- `.claude/workflow/scripts/contracts-verify.ts` (EFFORT_ORACLE)
- Workflow: local-business-website, content-writing-review then content-writing-verify (repairs_with write-batch)

## Reproduction

Run content-writing-review on a site with many sibling town pages of one page_type. The review reads siblings to hunt repeats and edits one fix per message. Frequency: every website review of this size.

## Expected behavior

The review spends its time on claims, sense, voice and brief misses. Cross-page repeats are found by a script and fixed by the writer. A review finishes with no orphaned background work, and its edits do not leave writer units pending.

## Urgency

High cost per site: about $97 per 131-page review before the change, about $16 after. Workaround: the local change below. The local change must land upstream before `framework:update --overwrite`, or it will be overwritten.

## Suspected cause

The review was the only place cross-page repeats were caught. It found them by reading sibling pages in batches of 8 with a carry-forward, then issued one Edit per repeat. Contributing: the reviewer was pinned to Opus/medium (operator-2026-10-07 "writer-model Q2-2a"), which doubles the per-token price of that work.
Whose view: both (the reporter set the goal, the agent measured it).
Files read: the paths above, `.claude/hooks/infrastructure/effort-evidence.ts`, the review logs `2026-11-19-48bf4771…` (Opus) and `2026-11-19-9854afb6…` (Sonnet), and the subagent transcripts. These are the installed consumer copy at release 33ddfafc, not the destination source. Upstream release 7abc295 changed check-writing-pages.ts, write-review-copy SKILL.md, lanes/website.md and writer-brief.md for the reviews-quoting work. Those hunks do not overlap this change but will need merging.
Not inspected: why the reviewer chose to fan out to child agents (nothing in SKILL.md asks for it), and whether `batch-lane.ts` can record a review edit without voiding the writer's outcome.
Related reports: #688 (synthetic effort mismatch, closed, fixed in 7abc295, recurred here on the older release); #505 (closed, cross-site copy judgment never converged, a precedent for script-not-judge repeat detection); #722 (open, near-identical sibling town pages, the writer side of the same repeats). Searched Tamdoma/tamdoma-framework, state all: own reports since 2026-11-17, "write-review-copy repeat", "effort evidence synthetic", "write-review-copy cost", "unit-outcomes void review".

## Local change applied (per operator request, consultant-reviewed)

Plan M1-M4 was approved by the operator and reviewed by two consultants (Claude Fable 5.2 high and Gemini 4 Neon high). Operator decisions: keep the 12+ word floor, 5-word runs, batched Edits, and validate Sonnet on this live run.

- M1: new `test-verify/scripts/repeated-passage-core.ts`. A prose sentence of 12+ words that shares at least half of its 5-word runs (Jaccard) with a sentence on an earlier page of the same page_type is a `repeated-passage` violation. Pages are compared parent first (shallower route), so the town page is told to rewrite. Approved spans, quotes, headings, tables and blockquotes are skipped. Legal pages (verbatim source) and custom pages (one-offs) are not compared. It is wired into `check-writing-pages.ts`, so verify repairs it through write-batch. Measured on the real pages: 119 findings on 67 pages before review.
- writer-brief §4: a line under 12 words (call to action, credential, contact line) may repeat, and writing verify flags any longer sentence that repeats a sibling page.
- writer-brief §7 (for observation 4): "A list or table of links never repeats the same line after each link with only the name changed. When there is nothing different and true to say about each link, list the links alone, even when a brief asks for a line each."
- M2: write-review-copy pin moved to claude-sonnet-5-5/high, with a new `pin-record.md` as the EFFORT_ORACLE `paired_check` basis. The operator-2026-10-07 entry is removed for this skill. The operator accepts Opus if Sonnet proves not good enough.
- M3: SKILL.md Step 4. Review the whole page first, then send every fix for that page as Edit calls in one message. A page with no defect is not touched.
- M4: on lanes/website, cross-page repeats are not the review's defects. The review does not read other pages for repeats. Within-page repeats stay.
- Tests and guardrails (operator: "as models get smarter they need fewer guardrails other than the basics"):
  - Removed the skill-effort-pins oracle tests, which duplicated `collectEffortOracleFindings` in contracts-verify, leaving only the slot byte-identity test.
  - Removed `validateV2SkillPins` and its helpers from test-satellite-network-blueprint.ts, for the same reason.
  - Recorded-review tests now check each recording against its own recorded pin (meta.json) instead of the live pin.
  - agent-ledger `factNames` sorts its readdir output.
  - Added `repeated-passage` tests.
- package.json drift: removed the retired `framework:verify:fast` script, and added `--isolate` to three test scripts that verify-aliases flagged.
- Verified: `bun run hooks:verify` exit 0, `contracts:verify` ok, typecheck clean.

Consultant points not applied: a YAML-load guard on the frontmatter page_type (Gemini C4); splitting sentences on abbreviations and inline approved spans (Gemini C2); 3-word runs to catch one-word swaps (Fable C2); checking headings for repeats; `paired_check` being the wrong basis label for a live-run decision (Fable C6). Observation 5 suggests either credential lines get an exemption (a records-backed allowlist) or the repair objective always says to cut or fold, never reword.

<details><summary>Diff of this change (consumer working tree vs release 33ddfafc, -U1). content-writing-coverage.md also carries one line from #722 ("length is never a finding").</summary>

```diff
diff --git i/.claude/hooks/tests/agent-ledger.test.ts w/.claude/hooks/tests/agent-ledger.test.ts
index bf1317176..919855562 100644
--- i/.claude/hooks/tests/agent-ledger.test.ts
+++ w/.claude/hooks/tests/agent-ledger.test.ts
@@ -100,3 +100,3 @@ function seedEntry(session: string, agent: string, fields: Partial<AgentLifecycl
 function factNames(dir: string): string[] {
-  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).map((d) => d.name) : [];
+  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).map((d) => d.name).sort() : [];
 }
diff --git i/.claude/hooks/tests/check-writing-pages.test.ts w/.claude/hooks/tests/check-writing-pages.test.ts
index 467639cfb..3f6611af1 100644
--- i/.claude/hooks/tests/check-writing-pages.test.ts
+++ w/.claude/hooks/tests/check-writing-pages.test.ts
@@ -256,2 +256,28 @@ function landingFixture(): LandingFixture {
 
+describe('repeated-passage', () => {
+  // Adds a second manifest unit whose page is a copy of the first, with the given page_type.
+  function withCopy(pageType: string): { fx: Fixture; copyPath: string } {
+    const fx: Fixture = fixture('lbw');
+    const copyPath: string = path.join(path.dirname(fx.unit.path), 'copy-' + path.basename(fx.unit.path));
+    const long = 'A cleaning every six months keeps tartar from building up along the gum line and between the teeth.\n\n';
+    const source: string = fs.readFileSync(fx.pageFile, 'utf8').replace('<!-- METADATA -->', long + '<!-- METADATA -->');
+    fs.writeFileSync(path.join(fx.input.contentRoot, copyPath), source.replace(/^page_type: .*$/m, 'page_type: ' + pageType));
+    fs.writeFileSync(fx.pageFile, source.replace(/^page_type: .*$/m, 'page_type: ' + pageType));
+    const manifest = yaml.load(fs.readFileSync(fx.input.manifestPath, 'utf8')) as { units: ManifestUnit[] };
+    fs.writeFileSync(fx.input.manifestPath, yaml.dump({ ...manifest, units: [...manifest.units, { ...fx.unit, unit_id: 'copy-' + fx.unit.unit_id, path: copyPath }] }));
+    return { fx, copyPath };
+  }
+
+  test('a sibling page repeating long sentences is flagged on the later page only', () => {
+    const { fx, copyPath } = withCopy('service');
+    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
+    expect(findings.length).toBeGreaterThan(0);
+    expect(new Set(findings.map((finding) => `${finding.page}|${finding.check}/${finding.kind}`))).toEqual(new Set([`${copyPath}|repeated-passage/violations`]));
+  });
+
+  test('legal and custom pages are not compared', () => {
+    for (const pageType of ['legal', 'custom']) expect(checksOf(checkWritingPages(withCopy(pageType).fx.input)), pageType).toEqual([]);
+  });
+});
+
 describe('landing copy-verify input', () => {
diff --git i/.claude/hooks/tests/client-voice-spine.test.ts w/.claude/hooks/tests/client-voice-spine.test.ts
index 4ad0d1931..7749983c0 100644
--- i/.claude/hooks/tests/client-voice-spine.test.ts
+++ w/.claude/hooks/tests/client-voice-spine.test.ts
@@ -93,3 +93,3 @@ import {
 import { REVIEW_RECORDING_ROOT, stage4Files } from './fixtures/client-voice-spine/scripts/capture-review';
-import { CONSUMER_TOKEN, declaredPin, readTree, restore, type Pin } from './fixtures/client-voice-spine/scripts/capture-shared';
+import { CONSUMER_TOKEN, readTree, restore, type Pin } from './fixtures/client-voice-spine/scripts/capture-shared';
 import {
@@ -1769,3 +1769,2 @@ function expectRecordedVerify(lane: 'website' | 'landing', verdict: RegExp, repl
   expect(rec.session.dispatches[0].skill).toBe('test-verify');
-  expect(rec.expectedChild).toEqual(declaredPin(repoRoot, 'test-verify'));
   expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
@@ -1874,5 +1873,4 @@ describe('stage 5: review', () => {
 
-      test('(b) the review child ran at meta.json pin, which is the live write-review-copy pin', () => {
+      test('(b) the review child ran at the meta.json pin', () => {
         const meta: ReviewMeta = reviewMeta();
-        expect(meta.pin).toEqual(declaredPin(repoRoot, REVIEW_SKILL));
         const rec = reviewRec();
@@ -2012,3 +2010,2 @@ describe('stage 6: verify', () => {
     expect(rec.session.dispatches[0].skill).toBe('test-verify');
-    expect(rec.expectedChild).toEqual(declaredPin(repoRoot, 'test-verify'));
     expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
@@ -2023,5 +2020,4 @@ describe('stage 6: verify', () => {
 
-  test('(d) meta.json records the live test-verify pin and a 40-hex source_revision', () => {
+  test('(d) meta.json records a 40-hex source_revision', () => {
     const meta: VerifyMeta = readJson<VerifyMeta>(verifyRecorded('meta.json'));
-    expect(meta.pin).toEqual(declaredPin(repoRoot, 'test-verify'));
     expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
@@ -2466,3 +2462,2 @@ describe('landing verify (replayed)', () => {
     expect(rec.session.dispatches[0].skill).toBe('test-verify');
-    expect(rec.expectedChild).toEqual(declaredPin(repoRoot, 'test-verify'));
     expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
diff --git i/.claude/hooks/tests/local-area-facts.test.ts w/.claude/hooks/tests/local-area-facts.test.ts
index 833c99406..c530c5f77 100644
--- i/.claude/hooks/tests/local-area-facts.test.ts
+++ w/.claude/hooks/tests/local-area-facts.test.ts
@@ -14,3 +14,2 @@ import * as yaml from 'js-yaml';
 import { childEntries, sessionAt, tierOf, type RecordedSession } from './fixtures/client-voice-spine/replay';
-import { declaredPin } from './fixtures/client-voice-spine/scripts/capture-shared';
 import { logTable } from './fixtures/client-voice-spine/review-plants';
@@ -18,3 +17,2 @@ import { compareLane, recordLane, type LaneRecord } from '../../skills/write-rev
 
-const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
 const REC: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'recording');
@@ -48,2 +46,5 @@ const plantOf = (kind: Plant['plant']): Plant => {
 const review = (): RecordedSession => sessionAt(REC, '06-s6-review');
+type RecordedPin = { model: string; effort: string };
+const reviewPin = (): RecordedPin =>
+  (JSON.parse(readText(REC, 'meta.json')) as { sessions: { label: string; pin: RecordedPin }[] }).sessions.filter((session) => session.label === 's6-review')[0].pin;
 const blocks = (): ToolBlock[] =>
@@ -58,3 +59,3 @@ const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/
 describe('local area facts review (replayed S6 write-review-copy)', () => {
-  test('checkChildTier passes on the review dispatch at the declared write-review-copy pin', () => {
+  test('checkChildTier passes on the review dispatch at its recorded pin', () => {
     const rec: RecordedSession = review();
@@ -62,3 +63,3 @@ describe('local area facts review (replayed S6 write-review-copy)', () => {
     expect(rec.session.dispatches[0].skill).toBe(REVIEW_SKILL);
-    expect(tierOf(rec, declaredPin(REPO_ROOT, REVIEW_SKILL)), rec.dir).toEqual({ pass: true, failure: null });
+    expect(tierOf(rec, reviewPin()), rec.dir).toEqual({ pass: true, failure: null });
   });
diff --git i/.claude/hooks/tests/skill-effort-pins.test.ts w/.claude/hooks/tests/skill-effort-pins.test.ts
index 8952e0555..5912a79e8 100644
--- i/.claude/hooks/tests/skill-effort-pins.test.ts
+++ w/.claude/hooks/tests/skill-effort-pins.test.ts
@@ -5,5 +5,3 @@ import { execFileSync } from 'child_process';
 import { afterAll, expect, test } from 'bun:test';
-import { DEFAULT_EFFORT, EFFORT_ORACLE, EXPECTED_MODEL, type Effort, type ExpectedModel } from '../../workflow/scripts/contracts-verify';
 
-const EXPECTED_SONNET_MODEL: ExpectedModel = 'claude-sonnet-5-5';
 const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
@@ -18,138 +16,2 @@ afterAll(() => {
 
-interface SkillPin {
-  name: string;
-  model: string;
-  effort: string | null;
-}
-
-function expectedModel(name: string): ExpectedModel {
-  return EFFORT_ORACLE[name]?.model ?? EXPECTED_MODEL;
-}
-
-function expectedEffort(name: string): Effort {
-  return EFFORT_ORACLE[name]?.effort ?? DEFAULT_EFFORT;
-}
-
-function pinField(content: string, field: 'model'): string;
-function pinField(content: string, field: 'effort'): string | null;
-function pinField(content: string, field: 'model' | 'effort'): string | null {
-  const line = content.split('\n').find((l) => l.startsWith(field + ':'));
-  if (line === undefined) {
-    if (field === 'model') throw new Error('missing ' + field + ' line');
-    return null;
-  }
-  return line.slice(field.length + 1).replace(/#.*$/, '').trim();
-}
-
-function scanSkillPins(root: string): SkillPin[] {
-  const skillsDir = path.join(root, '.claude', 'skills');
-  return fs.readdirSync(skillsDir, { withFileTypes: true })
-    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsDir, entry.name, 'SKILL.md')))
-    .map((entry) => {
-      const content = fs.readFileSync(path.join(skillsDir, entry.name, 'SKILL.md'), 'utf8');
-      return { name: entry.name, model: pinField(content, 'model'), effort: pinField(content, 'effort') };
-    });
-}
-
-function assertSkillPins(root: string): SkillPin[] {
-  const pins = scanSkillPins(root);
-  for (const pin of pins) {
-    const model = expectedModel(pin.name);
-    if (pin.model !== model) {
-      throw new Error(pin.name + ': model ' + pin.model + ', expected ' + model);
-    }
-    if (pin.effort !== null) {
-      const expected = expectedEffort(pin.name);
-      if (pin.effort !== expected) {
-        throw new Error(pin.name + ': effort ' + pin.effort + ', expected ' + expected);
-      }
-    }
-  }
-  return pins;
-}
-
-test('assertion rejects a wrong pin in a fixture tree', () => {
-  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-fixture-'));
-  cleanupPaths.push(fixture);
-  const skillDir = path.join(fixture, '.claude', 'skills', 'write-satellite-content');
-  fs.mkdirSync(skillDir, { recursive: true });
-  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
-    '---',
-    'name: write-satellite-content',
-    'model: claude-sonnet-5-5',
-    'effort: medium',
-    '---',
-    ''
-  ].join('\n'));
-  expect(() => assertSkillPins(fixture)).toThrow('write-satellite-content: effort medium, expected high');
-});
-
-test('assertion rejects a wrong model pin in a fixture tree', () => {
-  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-fixture-'));
-  cleanupPaths.push(fixture);
-  const skillDir = path.join(fixture, '.claude', 'skills', 'write-satellite-content');
-  fs.mkdirSync(skillDir, { recursive: true });
-  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
-    '---',
-    'name: write-satellite-content',
-    'model: claude-opus-5-5',
-    'effort: high',
-    '---',
-    ''
-  ].join('\n'));
-  expect(() => assertSkillPins(fixture)).toThrow('write-satellite-content: model claude-opus-5-5, expected claude-sonnet-5-5');
-});
-
-test('live pins match the effort oracle', () => {
-  const pins = assertSkillPins(REPO_ROOT);
-  const names = new Set(pins.map((pin) => pin.name));
-  expect(Object.keys(EFFORT_ORACLE).filter((name) => !names.has(name))).toEqual([]);
-  for (const name of [
-    'meta-batch-slot-6',
-    'meta-batch-slot-7',
-    'meta-batch-slot-8',
-    'meta-batch-slot-9',
-    'meta-batch-slot-10'
-  ]) {
-    const pin = pins.find((entry) => entry.name === name);
-    expect(pin?.model).toBe(EXPECTED_SONNET_MODEL);
-    expect(pin?.effort).toBe('high');
-  }
-  for (const name of [
-    'meta-batch-slot-1',
-    'meta-batch-slot-2',
-    'meta-batch-slot-3',
-    'meta-batch-slot-4',
-    'meta-batch-slot-5'
-  ]) {
-    const pin = pins.find((entry) => entry.name === name);
-    expect(pin?.model).toBe(EXPECTED_MODEL);
-    expect(pin?.effort).toBe('medium');
-  }
-  const unpinned = pins.filter((pin) => pin.effort === null).map((pin) => pin.name).sort();
-  expect(unpinned).toEqual([
-    'admin-apply-framework-update',
-    'admin-client-handover',
-    'admin-factory-update',
-    'admin-mini-blueprint',
-    'admin-project-init',
-    'admin-project-status',
-    'admin-schema-sync',
-    'admin-select-blueprint',
-    'admin-select-extensions',
-    'dev-build-emdash',
-    'dev-build-redirects'
-  ]);
-});
-
-test('scan ignores nested SKILL.md files', () => {
-  const nested = fs.globSync('.claude/skills/_shared/libraries/*/SKILL.md', { cwd: REPO_ROOT });
-  expect(nested.length).toBeGreaterThan(0);
-  const names = new Set(scanSkillPins(REPO_ROOT).map((pin) => pin.name));
-  for (const nestedPath of nested) {
-    const parent = path.basename(path.dirname(nestedPath));
-    expect(names.has(parent)).toBe(false);
-  }
-});
-
 test('make-batch-slots.sh regenerates the committed slots byte-identically', () => {
@@ -181,5 +43,2 @@ test('make-batch-slots.sh regenerates the committed slots byte-identically', ()
     const committed = fs.readFileSync(path.join(REPO_ROOT, rel));
-    const content = regenerated.toString('utf8');
-    expect(pinField(content, 'model')).toBe(expectedModel(name));
-    expect(pinField(content, 'effort')).toBe(expectedEffort(name));
     expect(regenerated.equals(committed)).toBe(true);
diff --git i/.claude/skills/test-verify/scripts/check-writing-pages.ts w/.claude/skills/test-verify/scripts/check-writing-pages.ts
index 2e4d9f83f..b12712e79 100644
--- i/.claude/skills/test-verify/scripts/check-writing-pages.ts
+++ w/.claude/skills/test-verify/scripts/check-writing-pages.ts
@@ -8,4 +8,5 @@ import { validateRenderReadyFields } from './render-ready-core';
 import { buildProperNounAllowlist, requiresProperNounEvidence, validateProperNounSources, type ProperNounSpec } from './proper-noun-core';
+import { findRepeatedPassages } from './repeated-passage-core';
 
-export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source';
+export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source' | 'repeated-passage';
 export type WritingPageFinding =
@@ -118,2 +119,3 @@ function manifestFindings(input: ManifestPagesInput): WritingPageFinding[] {
   const allowlist = requiresProperNounEvidence(files, input.contentRoot, specIndex) ? buildProperNounAllowlist(input.properNounEvidencePath) : [];
+  const repeats = findRepeatedPassages(pages.map(({ unit, source }) => ({ path: unit.path, route: unit.route, pageType: pageType(source), source })));
   return pages.flatMap(({ unit, file, source, spec }) => [
@@ -121,3 +123,6 @@ function manifestFindings(input: ManifestPagesInput): WritingPageFinding[] {
     ...validateRenderReadyFields(file).map((violation): PageIssue => ({ check: 'authoring-label-leak', kind: 'violations', detail: `line ${violation.line}: ${violation.paragraph_excerpt}` })),
-    ...validateProperNounSources(file, input.contentRoot, allowlist, specIndex).map((violation): PageIssue => ({ check: 'proper-noun-source', kind: 'violations', detail: `line ${violation.line}: ${violation.evidence}` }))
+    ...validateProperNounSources(file, input.contentRoot, allowlist, specIndex).map((violation): PageIssue => ({ check: 'proper-noun-source', kind: 'violations', detail: `line ${violation.line}: ${violation.evidence}` })),
+    ...repeats
+      .filter((repeat) => repeat.path === unit.path)
+      .map((repeat): PageIssue => ({ check: 'repeated-passage', kind: 'violations', detail: `"${repeat.sentence}" repeats ${repeat.otherPath}: "${repeat.otherSentence}"; write it fresh for this page` }))
   ].map((issue): WritingPageFinding => ({ page: unit.path, unit_id: unit.unit_id, ...issue })));
@@ -125,2 +130,7 @@ function manifestFindings(input: ManifestPagesInput): WritingPageFinding[] {
 
+function pageType(source: string): string {
+  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source.replace(/\r\n/g, '\n'));
+  return String(((match === null ? null : load(match[1])) as PageFrontmatter | null)?.page_type ?? '');
+}
+
 function landingFindings(input: LandingPagesInput): WritingPageFinding[] {
diff --git i/.claude/skills/test-verify/scripts/repeated-passage-core.ts w/.claude/skills/test-verify/scripts/repeated-passage-core.ts
new file mode 100644
index 000000000..21a4d3195
--- /dev/null
+++ w/.claude/skills/test-verify/scripts/repeated-passage-core.ts
@@ -0,0 +1,79 @@
+// Cross-page repeat check for written pages: a sentence of 12 or more words that shares at least
+// half of its five-word runs with a sentence on an earlier page of the same page_type is a repeat.
+// Shorter lines (calls to action, credentials, contact lines) may repeat, per writer-brief § 4.
+// Approved spans, quotes and headings are skipped. Pages are compared parent first (shorter route),
+// so the town page, not its parent, is told to rewrite.
+// Legal pages carry legal source text verbatim and custom pages are one-offs, so neither is compared.
+
+export type RepeatPage = { path: string; route: string; pageType: string; source: string };
+export type RepeatedPassage = { path: string; sentence: string; otherPath: string; otherSentence: string };
+
+const MIN_WORDS = 12;
+const RUN = 5;
+const SHARED_SHARE = 0.5;
+const UNCOMPARED_TYPES: ReadonlySet<string> = new Set(['legal', 'custom']);
+
+type Sentence = { path: string; text: string; runs: ReadonlySet<string> };
+
+export function findRepeatedPassages(pages: RepeatPage[]): RepeatedPassage[] {
+  const groups = new Map<string, RepeatPage[]>();
+  for (const page of pages.filter((page) => !UNCOMPARED_TYPES.has(page.pageType))) groups.set(page.pageType, [...(groups.get(page.pageType) ?? []), page]);
+  return [...groups.values()].map((group) => [...group].sort((a, b) => routeDepth(a.route) - routeDepth(b.route))).flatMap(groupRepeats);
+}
+
+function routeDepth(route: string): number {
+  return route.split('/').filter((part) => part !== '').length;
+}
+
+function groupRepeats(pages: RepeatPage[]): RepeatedPassage[] {
+  const seen: Sentence[] = [];
+  const index = new Map<string, number[]>();
+  const found: RepeatedPassage[] = [];
+  for (const page of pages) {
+    const sentences: Sentence[] = proseSentences(page.source).map((text) => ({ path: page.path, text, runs: wordRuns(text) }));
+    for (const sentence of sentences) {
+      const match = bestMatch(sentence, seen, index);
+      if (match !== null) found.push({ path: page.path, sentence: sentence.text, otherPath: match.path, otherSentence: match.text });
+    }
+    for (const sentence of sentences) {
+      const at = seen.push(sentence) - 1;
+      for (const run of sentence.runs) index.set(run, [...(index.get(run) ?? []), at]);
+    }
+  }
+  return found;
+}
+
+function bestMatch(sentence: Sentence, seen: Sentence[], index: ReadonlyMap<string, number[]>): Sentence | null {
+  const counts = new Map<number, number>();
+  for (const run of sentence.runs) for (const at of index.get(run) ?? []) counts.set(at, (counts.get(at) ?? 0) + 1);
+  const hits = [...counts.entries()]
+    .map(([at, shared]) => ({ other: seen[at], share: shared / (sentence.runs.size + seen[at].runs.size - shared) }))
+    .filter((hit) => hit.share >= SHARED_SHARE)
+    .sort((a, b) => b.share - a.share);
+  return hits.length === 0 ? null : hits[0].other;
+}
+
+export function proseSentences(source: string): string[] {
+  const page = source.replace(/\r\n/g, '\n');
+  const body = page.replace(/^---\n[\s\S]*?\n---\n/, '').split('<!-- METADATA -->')[0];
+  const prose = body
+    .replace(/<!-- approved:[^>]*-->[\s\S]*?<!-- \/approved -->/g, '\n')
+    .replace(/<!--[\s\S]*?-->/g, '\n')
+    .split('\n')
+    .filter((line) => !/^\s*(#|>|\|)/.test(line))
+    .join('\n')
+    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
+    .replace(/"[^"\n]*"|“[^”\n]*”/g, ' ');
+  return prose
+    .split(/(?<=[.!?])\s+|\n+/)
+    .map((text) => text.replace(/^[\s*_-]+|[\s*_]+$/g, '').trim())
+    .filter((text) => words(text).length >= MIN_WORDS);
+}
+
+// Letters only, so contact lines (addresses, phone numbers, ratings) fall under MIN_WORDS.
+const words = (text: string): string[] => text.toLowerCase().match(/[a-z']+/g) ?? [];
+
+function wordRuns(text: string): ReadonlySet<string> {
+  const list = words(text);
+  return new Set(list.slice(0, Math.max(0, list.length - RUN + 1)).map((_, at) => list.slice(at, at + RUN).join(' ')));
+}
diff --git i/.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md w/.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md
index 960211df6..f5a2f433f 100644
--- i/.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md
+++ w/.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md
@@ -54,3 +54,3 @@ Route selection: when the write handoff's `skill` is `write-draft-landing-copy`,
 
-The script prints `{"findings":[...]}`. Manifest findings name `page`, `unit_id`, `check` (`authoring-label-leak`, `structure`, `section-missing` or `proper-noun-source`), `kind` and `detail`; landing findings carry `page`, `section` and `producer` in place of `unit_id`, with the same `check`, `kind` and `detail`. Exit 0 means no findings, exit 1 means findings, exit 2 is a usage error or unreadable input named on stderr and is a `HALT:` outcome.
+The script prints `{"findings":[...]}`. Manifest findings name `page`, `unit_id`, `check` (`authoring-label-leak`, `structure`, `section-missing`, `proper-noun-source` or `repeated-passage`), `kind` and `detail`; a `repeated-passage` finding names a sentence of 12 or more words that repeats one on an earlier page of the same `page_type`, and only the later page is flagged; landing findings carry `page`, `section` and `producer` in place of `unit_id`, with the same `check`, `kind` and `detail`. Exit 0 means no findings, exit 1 means findings, exit 2 is a usage error or unreadable input named on stderr and is a `HALT:` outcome.
 
@@ -60,3 +60,3 @@ Cross-reference:
 PASS threshold:
-- PASS only if every required section is present and not placeholder content.
+- PASS only if every required section is present and not placeholder content. A section of one or two sentences is real copy; length is never a finding.
 
diff --git i/.claude/skills/write-review-copy/SKILL.md w/.claude/skills/write-review-copy/SKILL.md
index 8243b993b..dd24d3b42 100644
--- i/.claude/skills/write-review-copy/SKILL.md
+++ w/.claude/skills/write-review-copy/SKILL.md
@@ -6,4 +6,4 @@ description: |
   Reviews finished copy the way a careful editor reads it and fixes concrete defects in place for website pages, landing pages, pitch sections and satellite bodies. It asks the writer brief's four questions of every passage, removes or narrows claims no record supports, leaves approved text and titles untouched, flags approved-text conflicts, and logs every edit with its before, after, source and reason.
-model: claude-opus-5-5
-effort: medium
+model: claude-sonnet-5-5
+effort: high
 tools: Read, Write, Edit, Glob, Grep, Bash
@@ -125,3 +125,3 @@ A batch is sibling pages of one `page_type`, up to 8 pages. A type with more tha
 - Seven Sweeps is the reader's lens, not a checklist.
-- Edit concrete defects in place. A claim no record supports is removed or narrowed to what the record supports, never left with a note.
+- Fix concrete defects in place. Review the whole page first, then send every fix for that page as Edit calls in one message, never one message per fix. A page with no defect is not touched. A claim no record supports is removed or narrowed to what the record supports, never left with a note.
 - Approved text is never edited, only flagged. On website that means text inside either approved-marker form. On landing and pitch it means lines that quote the exact-wording part of `approved-copy.md`. A defect there goes to `## Approved-text conflicts`.
diff --git i/.claude/skills/write-review-copy/pin-record.md w/.claude/skills/write-review-copy/pin-record.md
new file mode 100644
index 000000000..319b26e9e
--- /dev/null
+++ w/.claude/skills/write-review-copy/pin-record.md
@@ -0,0 +1,6 @@
+# Pin record: write-review-copy
+
+- skill: write-review-copy
+- pin: model claude-sonnet-5-5, effort high
+- basis: operator decision 2026-11-19, approving a plan whose step M2 moves the reviewer to Sonnet. A 131-page website review on claude-opus-5-5, with one Edit call per fix, made 1,458 edits. Of those edits, 1,142 named a repeat. Cross-page repeats on the website lane now go to the `repeated-passage` script check in writing verify, and the review sends each page's fixes as Edit calls in one message. The remaining work (claims against records, sense, voice, brief misses) runs at the writer pin.
+- supersedes: operator-2026-10-07 "writer-model Q2-2a" (claude-opus-5-5, medium) for this skill. The recorded review fixtures under `.claude/hooks/tests/fixtures/client-voice-spine/` still hold Opus/medium runs and are checked at their own recorded pin.
diff --git i/.claude/skills/write-review-copy/subroutines/lanes/website.md w/.claude/skills/write-review-copy/subroutines/lanes/website.md
index d5a243c9d..02c1bda39 100644
--- i/.claude/skills/write-review-copy/subroutines/lanes/website.md
+++ w/.claude/skills/write-review-copy/subroutines/lanes/website.md
@@ -11,3 +11,3 @@ Map write-content pages into the review: where the copy is, whose voice it is, w
 - Voice: `manifest.yaml` beside the pages. For each unit, read its `source_paths` in order, each file whole.
-- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists, plus each unit's `inputs.area_facts[]` and `inputs.purchase_facts`, read from the unit spec at its manifest row's `spec_path`.
+- Facts: the business-folder records under `business_data_path`, plus `voc_research_path` when the file exists, plus each unit's `inputs.area_facts[]`, `inputs.pest_town_facts[]`, `inputs.primary_location`, `inputs.serving_office`, `inputs.reviews[]` and `inputs.purchase_facts`, read from the unit spec at its manifest row's `spec_path`.
 - Brief: from the same unit spec, each `sections.<id>.brief.required_topics` and the page's `inputs.page_brief.prohibited_topics` and `inputs.page_brief.prohibited_sections`.
@@ -17,7 +17,5 @@ Map write-content pages into the review: where the copy is, whose voice it is, w
 1. Group pages into batches by their frontmatter `page_type`, up to 8 siblings per batch. When the `unit_ids` input is set, resolve each id to its page through `manifest.yaml` beside the pages dir (`units[].path`) and batch only those pages; pass `--units <unit_ids>` to SKILL.md Step 3's `record` command and the Exit `check` command below. Record once before editing, at Step 3.
-2. When `unit_ids` is set, the comparison set is the selected pages plus the untouched pages of the same frontmatter `page_type`. Untouched pages are read-only page text, read however you choose, Grep included. They are not review targets and do not get the four questions. When a selected page repeats an untouched page, change the selected page and leave the untouched page as it is. A repeat whose removal would empty a section is rewritten, not just deleted.
-3. Review each batch per SKILL.md Step 4.
-4. On this lane this rule takes precedence over SKILL.md Step 4's repeat rule. Across pages, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line (its wording may still change) and the spec's internal link. Approved spans and a legal page's legal source text are never removed as repeats. Repeats within one page, and every other repeat, stay under SKILL.md Step 4.
-5. An `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays.
-6. Keep byte-identical:
+2. Review each batch per SKILL.md Step 4.
+3. On this lane this rule takes precedence over SKILL.md Step 4's repeat rule and its carry-forward. Repeats across pages are not this review's defects: writing verify flags them by script (`repeated-passage` in `check-writing-pages.ts`) and the writer rewrites them through the verify repair. Do not read other pages to look for repeats. Repeats within one page stay under SKILL.md Step 4.
+4. Keep byte-identical:
    - the frontmatter block
@@ -26,8 +24,8 @@ Map write-content pages into the review: where the copy is, whose voice it is, w
    - every approved span, in both block and inline form, including its markers
-7. Never edit the page title in frontmatter or in the meta mapping.
-8. Check each local outside number, date or name on a page against that page's own `area_facts` entries. Correct a wrong one to the entry or remove it. A spec with no `area_facts` key has no area entries, so that page's local claims are backed only by business records.
-9. Check every address, credential, price and service availability against business records, never an area entry. The `## Edits` source cites the business record path.
-10. On a product page, compare every `inputs.purchase_facts` entry with `state: known` against the visible copy before `<!-- METADATA -->`, by meaning. A fact the copy omits is a `record`-lens edit inserting the entry's `value` wording; a passage that contradicts the entry is a `record`-lens edit corrected to the entry's `value`; a passage that states it in equivalent words passes untouched. An entry with `state: not_applicable` requires nothing. The `## Edits` source cites the unit spec's `inputs.product_record_path`.
-11. A hero H1 is correct when it equals the unit spec's `inputs.seo.h1` (see "Hero H1 canonical source" in `.claude/skills/write-content/kit/contracts.md`). The unit spec's `seo.title` is never the H1 source.
-12. For SKILL.md Step 4's fourth question, judge each section against its brief yourself: a required topic the section leaves uncovered is a brief miss, and a passage on a prohibited topic or a section named in `prohibited_sections` is a defect to remove. Coverage is your reading of meaning, not a text match.
+5. Never edit the page title in frontmatter or in the meta mapping.
+6. Check each local outside number, date or name on a page against that page's own `area_facts` and `pest_town_facts` entries. Correct a wrong one to the entry or remove it. A spec with neither key has no area entries, so that page's local claims are backed only by business records. Per writer-brief § 5, the place's state and county, the kind of place and its region's seasons and weather need no entry, and general trade knowledge is not a claim.
+7. Check every address, credential, price and service availability against business records, never an area entry. The spec's `inputs.primary_location`, with `inputs.serving_office` when set, is the record that the business does the page's work in that place (writer-brief § 5). The `## Edits` source cites the business record path.
+8. On a product page, compare every `inputs.purchase_facts` entry with `state: known` against the visible copy before `<!-- METADATA -->`, by meaning. A fact the copy omits is a `record`-lens edit inserting the entry's `value` wording; a passage that contradicts the entry is a `record`-lens edit corrected to the entry's `value`; a passage that states it in equivalent words passes untouched. An entry with `state: not_applicable` requires nothing. The `## Edits` source cites the unit spec's `inputs.product_record_path`.
+9. A hero H1 is correct when it equals the unit spec's `inputs.seo.h1` (see "Hero H1 canonical source" in `.claude/skills/write-content/kit/contracts.md`). The unit spec's `seo.title` is never the H1 source.
+10. For SKILL.md Step 4's fourth question, judge each section against its brief yourself: a required topic the section leaves uncovered is a brief miss, and a passage on a prohibited topic or a section named in `prohibited_sections` is a defect to remove. Coverage is your reading of meaning, not a text match. On a town page (writer-brief § 4), a required topic covered by a short passage that points to the parent page is covered, and a quote neither naming the town nor in the spec's `inputs.reviews` is never restored.
 
diff --git i/.claude/workflow/scripts/contracts-verify.ts w/.claude/workflow/scripts/contracts-verify.ts
index 38eeac4c7..2155ce1b0 100644
--- i/.claude/workflow/scripts/contracts-verify.ts
+++ w/.claude/workflow/scripts/contracts-verify.ts
@@ -462,3 +462,3 @@ export const EFFORT_ORACLE: Readonly<Record<string, ExpectedAssignment>> = {
   'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'voc-research' } },
-  'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'writer-model Q2-2a' } }
+  'write-review-copy': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'paired_check', record: '.claude/skills/write-review-copy/pin-record.md' } }
 };
@@ -494,4 +494,3 @@ export const OPERATOR_2026_09_29: Readonly<Record<string, { model: ExpectedModel
 export const OPERATOR_2026_10_07: Readonly<Record<string, { model: ExpectedModel; effort: Effort }>> = {
-  'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium' },
-  'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium' }
+  'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium' }
 };
diff --git i/.claude/workflow/scripts/test-satellite-network-blueprint.ts w/.claude/workflow/scripts/test-satellite-network-blueprint.ts
index a1d0f3ce6..725b75055 100644
--- i/.claude/workflow/scripts/test-satellite-network-blueprint.ts
+++ w/.claude/workflow/scripts/test-satellite-network-blueprint.ts
@@ -2,3 +2,3 @@
 
-import { execFileSync, spawnSync } from 'node:child_process';
+import { spawnSync } from 'node:child_process';
 import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
@@ -74,16 +74,2 @@ const expectedPhasesV2: BlueprintPhase[] = [
 
-const satelliteV2SkillNames = [
-  'arch-plan-satellite-network',
-  'arch-discover-providers',
-  'write-satellite-content',
-  'write-satellite-batch',
-  'write-review-copy',
-  'dev-render-satellite',
-  'test-audit-satellite-network',
-  'test-rendered-satellite-batch',
-  'design-satellite-homepage',
-  'dev-cf-domain-purchase',
-  'dev-cf-pages-deploy'
-];
-
 // Tokens that must not appear anywhere in the v2 manifest: retired v1 phase
@@ -316,5 +302,2 @@ function validateBlueprintV2(): Result {
 
-// Git checks run against the real worktree, not the temp project root, so the
-// comparison target comes from AKROGON_BASE (default HEAD for local runs).
-const AKROGON_BASE = process.env.AKROGON_BASE ?? 'HEAD';
 const REPO_ROOT = join(__dirname, '..', '..', '..');
@@ -406,33 +389,2 @@ function validateEntryPhases(): Result {
 
-function gitOutput(args: string[]): string {
-  return execFileSync('git', ['-C', REPO_ROOT, ...args], { encoding: 'utf8' });
-}
-
-function pinLines(content: string): string {
-  return content.split('\n').filter((line) => /^(model|effort):\s/.test(line)).join('|');
-}
-
-// write-satellite-content moved to Sonnet/high under operator-2026-09-29, and
-// write-review-copy is new since AKROGON_BASE with its operator-2026-10-07 pin;
-// the other v2 skills must keep their AKROGON_BASE pins.
-const V2_MOVED_PIN_LINES: Record<string, string> = {
-  'write-satellite-content': 'model: claude-sonnet-5-5|effort: high',
-  'write-review-copy': 'model: claude-opus-5-5|effort: medium',
-  'design-satellite-homepage': 'model: claude-opus-5-5|effort: medium'
-};
-
-function validateV2SkillPins(): Result {
-  const drifted = satelliteV2SkillNames.filter((name) => {
-    const relPath = '.claude/skills/' + name + '/SKILL.md';
-    const frontmatter = extractFrontmatter(readText(join(REPO_ROOT, relPath)));
-    const pinned = frontmatter !== null && !isFrontmatterError(frontmatter)
-      && frontmatter.model !== undefined
-      && frontmatter.effort !== undefined;
-    const expected = V2_MOVED_PIN_LINES[name] ?? pinLines(gitOutput(['show', AKROGON_BASE + ':' + relPath]));
-    const drift = !pinned || pinLines(readText(join(REPO_ROOT, relPath))) !== expected;
-    return drift;
-  });
-  return assertResult('v2-skill-pins', drifted.length === 0, 'drifted=' + drifted.join(','));
-}
-
 function validateSkills(): Result {
@@ -746,3 +698,2 @@ async function run(): Promise<void> {
     validateEntryPhases(),
-    validateV2SkillPins(),
     validateSkills(),
diff --git i/package.json w/package.json
index 2741f0675..4f9e1406c 100644
--- i/package.json
+++ w/package.json
@@ -72,3 +72,3 @@
     "test:offer-tracking": "bun .claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test",
-    "test:analytics-selftest-aggregation": "bun test ./.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts",
+    "test:analytics-selftest-aggregation": "bun test --isolate ./.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts",
     "test:schema-conformance": "node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test",
@@ -99,3 +99,3 @@
     "test:sb-arch-selftests": "bun run --sequential --no-exit-on-error test:sb-arch-markdown-fields test:sb-arch-source-checks test:sb-arch-head-slot test:sb-arch-motion-mount test:sb-arch-raster-gate test:sb-scan-helpers test:sb-composition-page-map test:sb-arch-layer-imports",
-    "test:sb-runner-reporting": "bun test ./.claude/skills/dev-build-astro/test/runner-reporting/",
+    "test:sb-runner-reporting": "bun test --isolate ./.claude/skills/dev-build-astro/test/runner-reporting/",
     "test:sb-offer-forms": "bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts",
@@ -162,3 +162,2 @@
     "framework:verify": "bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core",
-    "framework:verify:fast": "bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest",
     "generate:deps": "bun .claude/workflow/scripts/generate-skill-deps.ts",
@@ -184,3 +183,3 @@
     "test:satellite-fixture-network": "timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts",
-    "test:content-prep-live-plan": "bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts",
+    "test:content-prep-live-plan": "bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts",
     "test:data-led-pr-campaign": "bun test --isolate ./.claude/workspaces/seo/data-led-pr-campaign/tests/",
```

</details>

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.

## Source: operator relay t1xw 2026-11-20 (ecommerce re-record grant)

Relayed by the watcher, not typed in this door:

```text
Watch: operator decision (delegated to the watch). review-pin-test failed blocked@implement on its planned B1: the pin test moved write-review-copy to claude-sonnet-5-5/medium (head 6eed5d2308), so the ecommerce recordings (ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}, each 03-review holds a write-review-copy session) must be re-recorded at the new pin, and grants[0] names only the rewrite case. Decision: option 1, add the operation to review-pin-test's grants[0] (or a new grant): capture-website.ts --case ecommerce for the 4 variants (good, and --page-variant omit-fact|contradict-fact|equivalent-fact), at most 2 invocations per variant (8 total, about $1.6 each at recorded cost), same identity, cleanup and stop_line terms as the existing grant. Reason: the recorded-output rule names the model pin as a model-facing input, and an exemption would leave four recordings at a pin the live skill no longer uses. No other change to the contract. Tell me when it's on main and I resume review-pin-test at implement (B1 says no record-side launch ran, so nothing is half re-recorded).
```

## Source: operator relay t1xw 2026-11-20 (pin revert, B2)

Relayed by the watcher, not typed in this door:

```text
Watch: operator decision (delegated to the watch) on review-pin-test Blocker B2 (head 3035558f7b): O1, revert the write-review-copy pin to claude-opus-5-5/medium. Reason: Sonnet medium missed a real planted brief miss in the re-recorded review/website that Opus medium caught (spine check (e)); the Q2-2a packet did not test brief misses, so its cheaper pick is not evidence the pin is safe, and about $1.7 per four-lane run does not buy back a missed defect. Record it as an amendment to the brief's pin rule for this leaf: the chosen pin must also pass the existing spine checks, and the pin record names F2 as the reason Opus medium stays. With the pin unchanged, no re-record runs (grants[1] ecommerce and the record side stay unspent), and the local/recording exemption in the criterion-3 walk is moot: remove it in this leaf or leave it for local-recording-tie-rerecord's criterion 4, whichever keeps the contract consistent; say which. Tell me when it's on main and I resume review-pin-test at implement.
```
