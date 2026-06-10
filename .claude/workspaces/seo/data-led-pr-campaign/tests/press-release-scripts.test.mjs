import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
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
const DRAFT_SCRIPT = resolve(HERE, '..', 'scripts', 'press-release-draft.mjs');
const DELIVERABLES_SCRIPT = resolve(HERE, '..', 'scripts', 'press-release-deliverables.mjs');

function artifact(frontmatter, body) {
  const yaml = Object.entries(frontmatter)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? JSON.stringify(value) : value}`)
    .join('\n');
  return `---\n${yaml}\n---\n\n${body.trim()}\n`;
}

function createRuntime() {
  const root = mkdtempSync(resolve(tmpdir(), 'press-release-runtime-'));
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

## Method

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years. The ranking favors shorter payback periods and higher sunshine availability.

## Findings

Clearwater, St. Petersburg, and Largo rank highest in the sample because they combine strong sunshine availability with above-baseline electricity cost exposure.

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

  return root;
}

function validDraft() {
  return '```markdown\n' + `
# Press Release

## Headline

Clearwater Solar Study Highlights Local Solar Suitability Signals

## Body

### Subheadline

Public sources point to Clearwater, St. Petersburg, and Largo as strong local examples for solar suitability.

### Dateline

CLEARWATER, Fla. - Clearwater Solar released a public-interest comparison for local homeowners.

### Opening - Strongest Finding

Clearwater, St. Petersburg, and Largo rank highest in the sample because sunshine availability, residential electricity prices, and payback years combine into a stronger comparison.

### Study Explanation

The analysis compares municipalities using public sources and keeps the result separate from a household-specific quote.

### Top Findings

- Clearwater combines strong sunshine availability with above-baseline electricity cost exposure.
- St. Petersburg and Largo also perform well in the local ranking.

### Summary Table

| Area | Finding |
|---|---|
| Clearwater | Strong sunshine availability and electricity cost exposure |
| St. Petersburg | Strong local comparison signal |
| Largo | Strong local comparison signal |

### Expert Quote

"Public data can help homeowners ask better questions before they request a quote," said a Clearwater Solar spokesperson.

### Why Now

Homeowners are comparing solar options more carefully as electricity costs and household budgets remain visible planning issues.

### Additional Findings

The result is a public-interest comparison and does not account for property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption.

### Methodology Summary

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years, with the ranking favoring shorter payback periods and higher sunshine availability.

### Sources

- NOAA Climate Normals sunshine observations
- Florida residential electricity price table
- City population table

## Boilerplate

Clearwater Solar helps Florida homeowners compare solar suitability signals before requesting a quote.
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

test('press-release-draft requires one pure fenced markdown block', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, `Intro\n\n${validDraft()}`);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /PRESS_RELEASE_DRAFT_BLOCK_INVALID/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft rejects missing PHASE 16 body sections', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validDraft().replace('### Why Now', '### Why This Matters'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /PRESS_RELEASE_PHASE16_STRUCTURE_INVALID/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft rejects out-of-order PHASE 16 body sections', () => {
  const runtimeRoot = createRuntime();
  try {
    const whyNow = `### Why Now

Homeowners are comparing solar options more carefully as electricity costs and household budgets remain visible planning issues.`;
    const additionalFindings = `### Additional Findings

The result is a public-interest comparison and does not account for property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption.`;
    const result = runDraft(runtimeRoot, validDraft().replace(`${whyNow}\n\n${additionalFindings}`, `${additionalFindings}\n\n${whyNow}`));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /body sections must appear in order/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft rejects unsupported numeric claims', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validDraft().replace('stronger comparison.', '37% stronger comparison.'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /PRESS_RELEASE_UNSUPPORTED_NUMERIC_CLAIM/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft rejects unsupported digit-bearing claims outside known units', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validDraft().replace('stronger comparison.', '12 states stronger comparison.'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /PRESS_RELEASE_UNSUPPORTED_NUMERIC_CLAIM/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft rejects drafts that drift from approved QA terms', () => {
  const runtimeRoot = createRuntime();
  try {
    writeFileSync(resolve(runtimeRoot, 'research-qa.md'), artifact({
      _schema_version: '1.0.0',
      status: 'approved',
      source_inputs: [],
      handoff_notes: 'fixture',
      client_slug: 'clearwater-solar',
      run_id: 'fixture-run',
      produced_by_phase: 'test',
      issues_found: [],
    }, `
# Research QA

## Verdict

Approved only for marina lease pricing because audited harbor revenue records establish the claim boundary.

## Checks

Harbor contracts, berth occupancy, marina waitlists, and vessel categories are the required public support.
`));
    const result = runDraft(runtimeRoot, validDraft());
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /PRESS_RELEASE_QA_ALIGNMENT/);
    assert.equal(existsSync(resolve(runtimeRoot, 'press-release.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-draft writes draft-time deliverable date', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validDraft());
    assert.equal(result.status, 0, result.stderr);
    const payload = JSON.parse(result.stdout.trim());
    assert.match(payload.deliverable_run_date, /^\d{4}-\d{2}-\d{2}$/);
    const pressRelease = readFileSync(resolve(runtimeRoot, 'press-release.md'), 'utf8');
    assert.match(pressRelease, new RegExp(`deliverable_run_date: "?${payload.deliverable_run_date}"?`));
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-deliverables rejects run dates that differ from draft-time date', () => {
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
    assert.match(result.stderr, /Run date mismatch: press-release\.md uses/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('press-release-deliverables rejects existing notes that fork from draft-time date', () => {
  const runtimeRoot = createRuntime();
  try {
    const draft = runDraft(runtimeRoot, validDraft());
    assert.equal(draft.status, 0, draft.stderr);
    writeFileSync(resolve(runtimeRoot, 'press-release-render-notes.json'), JSON.stringify({ run_date: '1999-01-01' }));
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
