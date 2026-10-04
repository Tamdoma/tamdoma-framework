import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..', '..', '..', '..', '..');
const DRAFT_SCRIPT = resolve(HERE, '..', 'scripts', 'journalist-pitch-draft.mjs');
const DELIVERABLES_SCRIPT = resolve(HERE, '..', 'scripts', 'journalist-pitch-deliverables.mjs');

function artifact(frontmatter, body) {
  const yaml = Object.entries(frontmatter)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? JSON.stringify(value) : value}`)
    .join('\n');
  return `---\n${yaml}\n---\n\n${body.trim()}\n`;
}

function createRuntime() {
  const root = mkdtempSync(resolve(tmpdir(), 'journalist-pitch-runtime-'));
  const baseHeader = {
    _schema_version: '1.0.0',
    status: 'ready',
    source_inputs: [],
    handoff_notes: 'fixture',
    client_slug: 'clearwater-solar',
    run_id: 'fixture-run',
    produced_by_phase: 'test',
  };

  writeFileSync(resolve(root, 'business-context.md'), artifact(baseHeader, `
# Business Context

Client name: Clearwater Solar

Clearwater Solar helps Florida homeowners compare public solar suitability signals before requesting a quote.
`));

  writeFileSync(resolve(root, 'selected-angle.md'), artifact(baseHeader, `
# Selected Angle

## Selected Claim

Clearwater, St. Petersburg, and Largo rank highest because sunshine availability, residential electricity prices, and payback years combine into a public-interest comparison.
`));

  writeFileSync(resolve(root, 'research-bundle.md'), artifact(baseHeader, `
# Research Bundle

## Evidence Ledger

| Source | Publisher | Date | Usage |
|---|---|---|---|
| NOAA Climate Normals sunshine observations | National Oceanic and Atmospheric Administration | 2026 access | Monthly sunshine baseline. |
| Florida residential electricity price table | U.S. Energy Information Administration | 2026 access | Utility price input for payback estimate. |
| City population table | U.S. Census Bureau | 2026 access | Municipality eligibility filter. |
| Cision journalist preference survey | Axios summary | 2023 access | 68% of journalists want original research and trend data in pitches. |

## Method

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years. The ranking favors shorter payback periods and higher sunshine availability.

## Findings

Clearwater, St. Petersburg, and Largo rank highest in the sample because they combine strong sunshine availability with above-baseline electricity cost exposure. The supporting journalist preference source says 68% of journalists want original research and trend data in pitches.

## Limitations

The estimate does not include property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption. The ranking supports a public-interest comparison, not a quote or guarantee for any homeowner.
`));

  writeFileSync(resolve(root, 'research-qa.md'), artifact({
    ...baseHeader,
    status: 'approved',
    issues_found: [],
  }, `
# Research QA

## Verdict

Approved. The evidence ledger names public sources, the method is repeatable, and the limitations prevent the result from becoming a homeowner-specific savings claim.

## Checks

The source set is adequate for a local ranking. The method can be reconstructed from the stated inputs. The claim boundary is explicit enough for press release, article, and pitch drafts.

## Required Repairs

No repairs are required before writing.
`));

  writeFileSync(resolve(root, 'press-release.md'), artifact({
    ...baseHeader,
    status: 'draft',
    produced_by_phase: 'pr-press-release',
    consumed_research_qa: 'research-qa.md',
    placeholder_scan: 'clear',
    styling_source: 'operator-approved:fixture; evidence:https://example.com/style',
    deliverable_run_date: '2026-06-10',
  }, `
# Press Release

## Headline

Clearwater Solar Study Highlights Local Solar Suitability Signals

## Body

Clearwater, St. Petersburg, and Largo rank highest because sunshine availability, residential electricity prices, and payback years combine into a stronger public-interest comparison for Florida homeowners.

## Boilerplate

Clearwater Solar helps Florida homeowners compare public solar suitability signals before requesting a quote.
`));

  writeFileSync(resolve(root, 'research-article.md'), artifact({
    ...baseHeader,
    status: 'draft',
    produced_by_phase: 'pr-research-article',
    consumed_research_qa: 'research-qa.md',
    placeholder_scan: 'clear',
    deliverable_run_date: '2026-06-10',
  }, `
# Research Article

## Title

Florida Solar Suitability Signals by Municipality

## Article

The article explains how Clearwater, St. Petersburg, and Largo rank highest using public sunshine availability, residential electricity prices, and payback years. It repeats the limitation that the ranking is a public-interest comparison, not a household-specific quote.
`));

  return root;
}

function validDraft() {
  return '```markdown\n' + `
# Journalist Pitch

## Subject Line

- Clearwater Solar study gives Florida homeowners a public data signal
- 68% of journalists want original research and trend data
- For {{local-beat}}: Clearwater solar data compares sunshine and payback

## Pitch

Hi {{first-name}}, Clearwater Solar has a public-interest study that compares Florida municipalities using sunshine availability, residential electricity prices, and estimated payback years. Clearwater, St. Petersburg, and Largo rank highest in the sample because they combine stronger sunshine exposure with above-baseline electricity cost pressure. The angle is useful for {{local-beat}} because it gives readers a simple local ranking without turning the finding into a household-specific savings claim. The supporting research bundle also notes that 68% of journalists want original research and trend data in pitches, so the story can stand on the data rather than client promotion. I can share the release, research article, source table, methodology caveat, and a short spokesperson comment if this is useful for your coverage planning.

## Supporting Links

### Assets

- Press release: runtime press-release.md
- Research article: runtime research-article.md
- Data table: research-bundle.md Evidence Ledger

### Data Table

- Municipality ranking table from research-bundle.md

### Beat Hooks

- Florida energy reporters
- Local consumer finance writers
- Home improvement and housing editors

### Personalization Fields

- first-name - recipient first name
- local-beat - recipient beat category
`.trim() + '\n```';
}

function runDraft(runtimeRoot, draftText) {
  const draftPath = resolve(runtimeRoot, 'chatgpt-draft.md');
  writeFileSync(draftPath, draftText);
  return spawnSync(process.execPath, [
    DRAFT_SCRIPT,
    '--runtime-root',
    runtimeRoot,
    '--draft-markdown',
    draftPath,
  ], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function expectDraftReject(name, mutate, pattern) {
  test(name, () => {
    const runtimeRoot = createRuntime();
    try {
      const result = runDraft(runtimeRoot, mutate(validDraft(), runtimeRoot));
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, pattern);
      assert.equal(existsSync(resolve(runtimeRoot, 'journalist-pitch.md')), false);
    } finally {
      rmSync(runtimeRoot, { recursive: true, force: true });
    }
  });
}

test('journalist-pitch-draft prompt mode writes next-step JSON without a real browser', () => {
  const runtimeRoot = createRuntime();
  try {
    const fakeBin = resolve(runtimeRoot, 'fake-bin');
    const promptPath = resolve(runtimeRoot, 'prompt.txt');
    const draftPath = resolve(runtimeRoot, 'missing-draft.md');
    mkdirSync(fakeBin, { recursive: true });
    writeFileSync(resolve(fakeBin, 'blepsis'), '#!/usr/bin/env node\nprocess.stdout.write(JSON.stringify({ok:true})+"\\n");\n');
    chmodSync(resolve(fakeBin, 'blepsis'), 0o755);
    const result = spawnSync(process.execPath, [
      DRAFT_SCRIPT,
      '--runtime-root',
      runtimeRoot,
      '--draft-markdown',
      draftPath,
      '--chatgpt-target',
      'composer',
      '--prompt-output',
      promptPath,
    ], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      env: { ...process.env, PATH: fakeBin + ':' + process.env.PATH },
    });
    assert.equal(result.status, 0, result.stderr);
    const promptText = readFileSync(promptPath, 'utf8');
    assert.match(promptText, /Draft the PR campaign journalist pitch/);
    assert.match(promptText, /why the target beat's readers care/);
    const payload = JSON.parse(result.stdout.trim());
    assert.equal(payload.status, 'prompt_sent');
    assert.match(payload.next, /Save ChatGPT's raw markdown block/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

expectDraftReject(
  'journalist-pitch-draft requires one pure fenced markdown block',
  (draft) => `Intro\n\n${draft}`,
  /JOURNALIST_PITCH_DRAFT_BLOCK_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects missing headings',
  (draft) => draft.replace('## Pitch', '## Email Pitch'),
  /JOURNALIST_PITCH_SHAPE_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects matrix-style output inside the pitch body',
  (draft) => draft.replace('The angle is useful', '| Beat | Pitch |\n|---|---|\n| Energy | Copy |\n\nThe angle is useful'),
  /JOURNALIST_PITCH_BODY_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects extra top-level deliverable types',
  (draft) => draft.replace('# Journalist Pitch', '# Journalist Pitch\n\n# Outreach Memo'),
  /JOURNALIST_PITCH_SCOPE_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects extra second-level sections',
  (draft) => draft.replace('## Supporting Links', '## Notes\n\n- Extra section.\n\n## Supporting Links'),
  /JOURNALIST_PITCH_SHAPE_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects QA status other than approved',
  (draft, runtimeRoot) => {
    const qa = readFileSync(resolve(runtimeRoot, 'research-qa.md'), 'utf8').replace('status: approved', 'status: revise');
    writeFileSync(resolve(runtimeRoot, 'research-qa.md'), qa);
    return draft;
  },
  /status: approved/
);

test('journalist-pitch-draft names missing required inputs', () => {
  const runtimeRoot = createRuntime();
  try {
    rmSync(resolve(runtimeRoot, 'research-article.md'));
    const result = runDraft(runtimeRoot, validDraft());
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Missing required runtime input: .*research-article\.md/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

expectDraftReject(
  'journalist-pitch-draft rejects subject-line counts outside 3-5',
  (draft) => draft.replace('- For {{local-beat}}: Clearwater solar data compares sunshine and payback\n', ''),
  /JOURNALIST_PITCH_SUBJECT_COUNT_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects labeled rows inside Pitch',
  (draft) => draft.replace('Hi {{first-name}},', 'CTA: Hi {{first-name}},'),
  /JOURNALIST_PITCH_BODY_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects missing required Supporting Links subsection',
  (draft) => draft.replace(/\n### Assets[\s\S]+?\n### Data Table/, '\n### Data Table'),
  /missing required subsection: Assets/
);

expectDraftReject(
  'journalist-pitch-draft rejects empty Supporting Links subsections',
  (draft) => draft.replace('### Data Table\n\n- Municipality ranking table from research-bundle.md', '### Data Table\n'),
  /JOURNALIST_PITCH_SUPPORT_SUBSECTION_EMPTY/
);

expectDraftReject(
  'journalist-pitch-draft rejects unknown Supporting Links subsections',
  (draft) => draft.replace('### Data Table', '### Outreach Targets'),
  /unknown subsection: Outreach Targets/
);

expectDraftReject(
  'journalist-pitch-draft rejects word-band failures',
  (draft) => draft.replace(/Hi \{\{first-name}}[\s\S]+?coverage planning\./, 'Short pitch with Clearwater, sunshine, prices, payback, local ranking, evidence, method, and limitations.'),
  /JOURNALIST_PITCH_WORD_COUNT_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects unsupported numeric claims',
  (draft) => draft.replace('rank highest in the sample', 'rank 43% higher in the sample'),
  /JOURNALIST_PITCH_UNSUPPORTED_NUMERIC_CLAIM/
);

expectDraftReject(
  'journalist-pitch-draft rejects drafts with no evidence-bound subject line',
  (draft) => draft
    .replace('Clearwater Solar study gives Florida homeowners a public data signal', 'A fresh local story idea for your morning meeting')
    .replace('68% of journalists want original research and trend data', 'A timely reader-focused angle for your audience')
    .replace('For {{local-beat}}: Clearwater solar data compares sunshine and payback', 'For {{local-beat}}: a useful trend to consider'),
  /JOURNALIST_PITCH_SUBJECT_EVIDENCE_MISSING/
);

expectDraftReject(
  'journalist-pitch-draft rejects tokens outside send-ready zones',
  (draft) => draft.replace('- first-name - recipient first name', '- {{first-name}} - recipient first name'),
  /JOURNALIST_PITCH_TOKEN_ZONE_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects legend parity failures for missing used fields',
  (draft) => draft.replace('- local-beat - recipient beat category', ''),
  /JOURNALIST_PITCH_TOKEN_LEGEND_MISMATCH/
);

expectDraftReject(
  'journalist-pitch-draft rejects legend parity failures for extra fields',
  (draft) => draft.replace('- local-beat - recipient beat category', '- local-beat - recipient beat category\n- extra-field - unused field'),
  /JOURNALIST_PITCH_TOKEN_LEGEND_MISMATCH/
);

expectDraftReject(
  'journalist-pitch-draft rejects uppercase mustache tokens',
  (draft) => draft.replace('{{first-name}}', '{{FirstName}}'),
  /JOURNALIST_PITCH_TOKEN_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects shared placeholder-scanner tokens',
  (draft) => draft.replace('source table, methodology caveat', 'source table, [TBD] methodology caveat'),
  /contains unresolved placeholders/
);

expectDraftReject(
  'journalist-pitch-draft rejects spam-language promises',
  (draft) => draft.replace('coverage planning', 'backlink planning'),
  /JOURNALIST_PITCH_SPAM_LANGUAGE_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects email and URL leakage inside Beat Hooks',
  (draft) => draft.replace('- Florida energy reporters', '- Florida energy reporters at https://example.com'),
  /JOURNALIST_PITCH_BEAT_HOOKS_INVALID/
);

expectDraftReject(
  'journalist-pitch-draft rejects campaign consistency drift',
  (draft, runtimeRoot) => {
    const header = {
      _schema_version: '1.0.0',
      status: 'draft',
      source_inputs: [],
      handoff_notes: 'fixture',
      client_slug: 'clearwater-solar',
      run_id: 'fixture-run',
      produced_by_phase: 'test',
      consumed_research_qa: 'research-qa.md',
      placeholder_scan: 'clear',
      deliverable_run_date: '2026-06-10',
    };
    const drift = artifact(header, `
# Divergent Copy

## Body

Audited harbor contracts show marina berth occupancy, vessel categories, slip pricing, dock waitlists, coastal lease revenue, mooring capacity, seasonal port access, and waterfront tourism pressure.
`);
    writeFileSync(resolve(runtimeRoot, 'press-release.md'), drift);
    writeFileSync(resolve(runtimeRoot, 'research-article.md'), drift);
    return draft;
  },
  /JOURNALIST_PITCH_CAMPAIGN_CONSISTENCY/
);

test('journalist-pitch-draft writes the runtime artifact with required frontmatter', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validDraft());
    assert.equal(result.status, 0, result.stderr);
    const payload = JSON.parse(result.stdout.trim());
    assert.match(payload.deliverable_run_date, /^\d{4}-\d{2}-\d{2}$/);
    const journalistPitch = readFileSync(resolve(runtimeRoot, 'journalist-pitch.md'), 'utf8');
    assert.match(journalistPitch, /produced_by_phase: pr-journalist-pitch/);
    assert.match(journalistPitch, /consumed_research_qa:/);
    assert.match(journalistPitch, /placeholder_scan: clear/);
    assert.match(journalistPitch, new RegExp(`deliverable_run_date: "?${payload.deliverable_run_date}"?`));
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('journalist-pitch-draft persists revision requests and fails', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, '```markdown\nREVISION REQUEST: missing source for the ranking.\n```');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /JOURNALIST_PITCH_REVISION_REQUESTED/);
    assert.match(readFileSync(resolve(runtimeRoot, 'journalist-pitch-revision-request.md'), 'utf8'), /missing source/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('journalist-pitch-deliverables writes the hard markdown deliverable and checkpoint notes', () => {
  const runtimeRoot = createRuntime();
  const outputRoot = resolve(runtimeRoot, 'deliverables');
  try {
    const draft = runDraft(runtimeRoot, validDraft());
    assert.equal(draft.status, 0, draft.stderr);
    const payload = JSON.parse(draft.stdout.trim());
    const deliverableDate = payload.deliverable_run_date.split('-').slice(1).join('-') + '-' + payload.deliverable_run_date.split('-')[0];
    const runtimePitchPath = resolve(runtimeRoot, 'journalist-pitch.md');
    const staleRuntimePitch = readFileSync(runtimePitchPath, 'utf8')
      .replace(/^consumed_research_qa:.+$/m, 'consumed_research_qa: stale')
      .replace(/^placeholder_scan:.+$/m, 'placeholder_scan: stale');
    writeFileSync(runtimePitchPath, staleRuntimePitch);
    const result = spawnSync(process.execPath, [
      DELIVERABLES_SCRIPT,
      '--runtime-root',
      runtimeRoot,
      '--output-root',
      outputRoot,
    ], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    const hardPath = resolve(outputRoot, `clearwater-solar-journalist-pitch-${deliverableDate}.md`);
    assert.equal(existsSync(hardPath), true);
    assert.doesNotMatch(readFileSync(hardPath, 'utf8'), /^---/);
    const refreshedRuntimePitch = readFileSync(runtimePitchPath, 'utf8');
    assert.doesNotMatch(refreshedRuntimePitch, /^consumed_research_qa: stale$/m);
    assert.match(refreshedRuntimePitch, /^placeholder_scan: clear$/m);
    const notes = JSON.parse(readFileSync(resolve(runtimeRoot, 'journalist-pitch-notes.json'), 'utf8'));
    assert.equal(notes.checkpoint.number, 6);
    assert.equal(notes.handoff.id, 'PCC-DLPR-008');
    assert.equal(notes.final_review_barrier.id, 'PCC-DLPR-012');
    assert.deepEqual(notes.personalization_legend_tokens, ['first-name', 'local-beat']);
    assert.equal(notes.verification.placeholders, 'clear');
    assert.equal(notes.verification.deliverable_path, notes.markdown_deliverable);
    assert.equal(notes.verification.consumed_qa_reference, notes.consumed_research_qa);
    assert.deepEqual(notes.verification.personalization_legend_tokens, ['first-name', 'local-beat']);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('journalist-pitch-deliverables rejects run dates that differ from draft-time date', () => {
  const runtimeRoot = createRuntime();
  try {
    const draft = runDraft(runtimeRoot, validDraft());
    assert.equal(draft.status, 0, draft.stderr);
    const result = spawnSync(process.execPath, [
      DELIVERABLES_SCRIPT,
      '--runtime-root',
      runtimeRoot,
      '--run-date',
      '1999-01-01',
    ], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Run date mismatch: journalist-pitch\.md uses/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('journalist-pitch-deliverables rejects existing notes that fork from draft-time date', () => {
  const runtimeRoot = createRuntime();
  try {
    const draft = runDraft(runtimeRoot, validDraft());
    assert.equal(draft.status, 0, draft.stderr);
    writeFileSync(resolve(runtimeRoot, 'journalist-pitch-notes.json'), JSON.stringify({ run_date: '1999-01-01' }));
    const result = spawnSync(process.execPath, [
      DELIVERABLES_SCRIPT,
      '--runtime-root',
      runtimeRoot,
    ], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /existing notes use 1999-01-01/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});
