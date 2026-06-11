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
const DRAFT_SCRIPT = resolve(HERE, '..', 'scripts', 'research-article-draft.mjs');
const DELIVERABLES_SCRIPT = resolve(HERE, '..', 'scripts', 'research-article-deliverables.mjs');

function artifact(frontmatter, body) {
  const yaml = Object.entries(frontmatter)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? JSON.stringify(value) : value}`)
    .join('\n');
  return `---\n${yaml}\n---\n\n${body.trim()}\n`;
}

function createRuntime() {
  const root = mkdtempSync(resolve(tmpdir(), 'research-article-runtime-'));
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

Clearwater Solar helps Florida homeowners compare public solar suitability signals before requesting a quote. The campaign covers 2026 access data, Rank 1 and Rank 2 outcomes, 2,800 sunshine hours, 14.7 cents electricity prices, 8.4 years payback, 12% normalized advantage, and 5 key findings.
`));

  writeFileSync(resolve(root, 'selected-angle.md'), artifact(baseHeader, `
# Selected Angle

## Selected Claim

Clearwater Solar's study ranks Clearwater Rank 1 and St. Petersburg Rank 2 because 2,800 sunshine hours, 14.7 cents electricity prices, and 8.4 years payback combine into a 12% normalized advantage.
`));

  writeFileSync(resolve(root, 'research-bundle.md'), artifact(baseHeader, `
# Research Bundle

## Evidence Ledger

| Source owner | Title | URL | Access status | Usage notes |
|---|---|---|---|---|
| National Oceanic and Atmospheric Administration | NOAA Climate Normals sunshine observations | https://example.test/noaa-sunshine | 2026 access | Monthly sunshine baseline supporting 2,800 sunshine hours. |
| U.S. Energy Information Administration | Florida residential electricity price table | https://example.test/eia-prices | 2026 access | Utility price input supporting 14.7 cents electricity prices. |
| U.S. Census Bureau | City population table | https://example.test/census-cities | 2026 access | Municipality eligibility filter supporting Rank 1 and Rank 2 comparisons. |

## Method

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years. Clearwater is Rank 1, St. Petersburg is Rank 2, the strongest model input is 2,800 sunshine hours, the electricity value is 14.7 cents, the payback value is 8.4 years, and the normalized advantage is 12%.

## Findings

Clearwater and St. Petersburg rank highest in the sample because they combine strong sunshine availability with above-baseline electricity cost exposure. The approved story can support 5 key findings.

## Limitations

The estimate does not account for property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption. The ranking supports a public-interest comparison, not a quote or guarantee for any homeowner.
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

The source set is adequate for a local ranking. Clearwater is Rank 1 and St. Petersburg is Rank 2. The 2,800 sunshine hours, 14.7 cents electricity value, 8.4 years payback value, 12% normalized advantage, and 5 key findings are supported.

## Required Repairs

No repairs are required before writing.
`));

  writeFileSync(resolve(root, 'press-release.md'), artifact({
    ...baseHeader,
    status: 'draft',
    consumed_research_qa: 'research-qa.md',
    placeholder_scan: 'clear',
    styling_source: 'operator-approved:test; evidence:package.json',
    deliverable_run_date: '2026-06-10',
  }, `
# Press Release

## Headline

Clearwater Solar Study Ranks Clearwater No. 1 for Solar Suitability

## Body

### Opening - Strongest Finding

Clearwater Solar reported that Clearwater is Rank 1 and St. Petersburg is Rank 2 after comparing 2,800 sunshine hours, 14.7 cents electricity prices, and 8.4 years payback signals.

### Methodology Summary

The study uses public data, keeps the 12% normalized advantage inside the approved method, and does not account for property-level roof shade, financing terms, insurance, or household-specific consumption.

### Sources

- National Oceanic and Atmospheric Administration
- U.S. Energy Information Administration
- U.S. Census Bureau

## Boilerplate

Clearwater Solar helps Florida homeowners compare solar suitability signals before requesting a quote.
`));

  return root;
}

function validArticle() {
  return '```markdown\n' + `
# Research Article

## Title

Clearwater Solar ranks local solar suitability signals

## Summary

Clearwater ranks first in the comparison because the approved public-source method combines sunshine, electricity price, and payback signals.

## Article Body

### SEO Title

Clearwater Solar study ranks Clearwater No. 1 for solar suitability using public data [1].

### H1 Headline

Clearwater Solar ranks Clearwater Rank 1 in local solar suitability study [1].

### Timely-hook intro

Clearwater Solar is publishing the research article as Florida homeowners compare public solar suitability signals before requesting quotes [2].

### The short version

Clearwater is Rank 1 and St. Petersburg is Rank 2 because 2,800 sunshine hours, 14.7 cents electricity prices, and 8.4 years payback signals combine into a 12% normalized advantage [1][2][3].

### Main ranking/comparison table

| Rank | Municipality | Sunshine hours | Electricity price | Payback signal |
|---|---|---|---|---|
| 1 | Clearwater | 2,800 sunshine hours | 14.7 cents | 8.4 years |
| 2 | St. Petersburg | 2,800 sunshine hours | 14.7 cents | 8.4 years |

### Key findings

- Clearwater is Rank 1 in the approved comparison [1].
- St. Petersburg is Rank 2 in the approved comparison [3].
- The method uses 2,800 sunshine hours as a public sunshine baseline [1].
- The method uses 14.7 cents electricity prices as a public price input [2].
- The analysis presents 5 key findings and a 12% normalized advantage without making a household-specific quote [2].

### Client expertise interpretation

Clearwater Solar can explain how public data helps homeowners ask better questions before requesting a quote [2].

### Practical implications

The comparison helps readers understand why sunshine, residential electricity prices, and payback years matter before an individual quote [1][2].

### What the study does and does not say

The study supports a public-interest comparison. It does not account for property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption [3].

### Full methodology

Each municipality is scored from normalized sunshine hours, residential electricity price, and estimated simple payback years. The ranking favors shorter payback periods and higher sunshine availability [1][2][3].

### Data limitations

The ranking is not a quote or guarantee for any homeowner, and it depends on public data available at 2026 access time [3].

### Suggested graphics

Use a simple ranking table and a map-style graphic that labels Clearwater as Rank 1 and St. Petersburg as Rank 2 [3].

### Media-ready hooks

The media hook is that Clearwater Solar found Clearwater at Rank 1 after comparing 2,800 sunshine hours, 14.7 cents electricity prices, and 8.4 years payback signals [1][2].

### Sources

- [1] Source owner: National Oceanic and Atmospheric Administration; Title: NOAA Climate Normals sunshine observations; URL: https://example.test/noaa-sunshine; Access status: 2026 access; Usage notes: Monthly sunshine baseline supporting 2,800 sunshine hours.
- [2] Source owner: U.S. Energy Information Administration; Title: Florida residential electricity price table; URL: https://example.test/eia-prices; Access status: 2026 access; Usage notes: Utility price input supporting 14.7 cents electricity prices.
- [3] Source owner: U.S. Census Bureau; Title: City population table; URL: https://example.test/census-cities; Access status: 2026 access; Usage notes: Municipality eligibility filter supporting Rank 1 and Rank 2 comparisons.
`.trim() + '\n```';
}

function runDraft(runtimeRoot, draftText, extraArgs = []) {
  const draftPath = resolve(runtimeRoot, 'chatgpt-draft.md');
  writeFileSync(draftPath, draftText);
  return spawnSync(process.execPath, [
    DRAFT_SCRIPT,
    '--runtime-root',
    runtimeRoot,
    '--draft-markdown',
    draftPath,
    ...extraArgs,
  ], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function runDeliverables(runtimeRoot, outputRoot = resolve(runtimeRoot, 'out'), extraArgs = []) {
  return spawnSync(process.execPath, [
    DELIVERABLES_SCRIPT,
    '--runtime-root',
    runtimeRoot,
    '--output-root',
    outputRoot,
    ...extraArgs,
  ], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

test('research-article-draft requires approved QA', () => {
  const runtimeRoot = createRuntime();
  try {
    writeFileSync(resolve(runtimeRoot, 'research-qa.md'), artifact({
      _schema_version: '1.0.0',
      status: 'revise',
      source_inputs: [],
      handoff_notes: 'fixture',
      client_slug: 'clearwater-solar',
      run_id: 'fixture-run',
      produced_by_phase: 'test',
      issues_found: [],
    }, '# Research QA\n\n## Verdict\n\nRevise.'));
    const result = runDraft(runtimeRoot, validArticle());
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /status: approved/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft requires press release continuity input', () => {
  const runtimeRoot = createRuntime();
  try {
    rmSync(resolve(runtimeRoot, 'press-release.md'));
    const result = runDraft(runtimeRoot, validArticle());
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /press-release\.md/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft writes prompt-output with editorial and expertise rules', () => {
  const runtimeRoot = createRuntime();
  try {
    const promptPath = resolve(runtimeRoot, 'prompt.txt');
    const result = runDraft(runtimeRoot, validArticle(), ['--prompt-output', promptPath]);
    assert.equal(result.status, 0, result.stderr);
    const prompt = readFileSync(promptPath, 'utf8');
    assert.match(prompt, /Make the research the hero/);
    assert.match(prompt, /Provide advice or takeaways only where the client has expertise/);
    assert.match(prompt, /rigorous human editorial pass/);
    assert.match(prompt, /corporate-blog language/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft requires one pure fenced markdown block', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, `Intro\n\n${validArticle()}`);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /RESEARCH_ARTICLE_DRAFT_BLOCK_INVALID/);
    assert.equal(existsSync(resolve(runtimeRoot, 'research-article.md')), false);

    const multiBlock = runDraft(runtimeRoot, `${validArticle()}\n` + '```markdown\n# Extra block\n```');
    assert.notEqual(multiBlock.status, 0);
    assert.match(multiBlock.stderr, /RESEARCH_ARTICLE_DRAFT_BLOCK_INVALID/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects missing, duplicated, or out-of-order PHASE 17 sections', () => {
  const runtimeRoot = createRuntime();
  try {
    const missing = runDraft(runtimeRoot, validArticle().replace('### Practical implications', '### Practical use'));
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID/);

    const duplicated = runDraft(runtimeRoot, validArticle().replace('### Data limitations', '### Full methodology'));
    assert.notEqual(duplicated.status, 0);
    assert.match(duplicated.stderr, /RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID/);

    const seoTitle = `### SEO Title

Clearwater Solar study ranks Clearwater No. 1 for solar suitability using public data [1].`;
    const h1Headline = `### H1 Headline

Clearwater Solar ranks Clearwater Rank 1 in local solar suitability study [1].`;
    const outOfOrder = runDraft(runtimeRoot, validArticle().replace(`${seoTitle}\n\n${h1Headline}`, `${h1Headline}\n\n${seoTitle}`));
    assert.notEqual(outOfOrder.status, 0);
    assert.match(outOfOrder.stderr, /RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects missing main table', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validArticle().replace('| Rank | Municipality | Sunshine hours | Electricity price | Payback signal |\n|---|---|---|---|---|\n| 1 | Clearwater | 2,800 sunshine hours | 14.7 cents | 8.4 years |\n| 2 | St. Petersburg | 2,800 sunshine hours | 14.7 cents | 8.4 years |', 'Clearwater ranks first.'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Main ranking\/comparison table/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects citation failures', () => {
  const runtimeRoot = createRuntime();
  try {
    const orphan = runDraft(runtimeRoot, validArticle().replace('public data [1].', 'public data [9].'));
    assert.notEqual(orphan.status, 0);
    assert.match(orphan.stderr, /CITATION_BIJECTION/);

    const unreferenced = runDraft(runtimeRoot, validArticle().replace('### Sources\n\n', '### Sources\n\n- [4] Source owner: U.S. Census Bureau; Title: City population table; URL: https://example.test/census-cities; Access status: 2026 access; Usage notes: Municipality eligibility filter supporting Rank 1 and Rank 2 comparisons.\n'));
    assert.notEqual(unreferenced.status, 0);
    assert.match(unreferenced.stderr, /not referenced or marked background/);

    const bracket = runDraft(runtimeRoot, validArticle().replace('public data helps', '[check source] public data helps'));
    assert.notEqual(bracket.status, 0);
    assert.match(bracket.stderr, /NON_NUMERIC_BRACKET_MARKER/);

    const codeSpan = runDraft(runtimeRoot, validArticle().replace('Use a simple ranking table', 'Use `chart [note] and marker [9]` plus a simple ranking table'));
    assert.equal(codeSpan.status, 0, codeSpan.stderr);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects sources outside the evidence ledger', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validArticle().replace('https://example.test/noaa-sunshine', 'https://example.test/unapproved'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SOURCE_OUTSIDE_EVIDENCE_LEDGER/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects unsupported digit-bearing claims', () => {
  const runtimeRoot = createRuntime();
  try {
    const percentage = runDraft(runtimeRoot, validArticle().replace('12% normalized advantage', '37% normalized advantage'));
    assert.notEqual(percentage.status, 0);
    assert.match(percentage.stderr, /UNSUPPORTED_NUMERIC_CLAIM/);

    const bareDigit = runDraft(runtimeRoot, validArticle().replace('5 key findings', '11 key findings'));
    assert.notEqual(bareDigit.status, 0);
    assert.match(bareDigit.stderr, /UNSUPPORTED_NUMERIC_CLAIM/);

    const genericUnit = runDraft(runtimeRoot, validArticle().replace('public sunshine baseline [1]', 'public sunshine baseline plus 44 gigawatts [1]'));
    assert.notEqual(genericUnit.status, 0);
    assert.match(genericUnit.stderr, /UNSUPPORTED_NUMERIC_CLAIM/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects press-release continuity drift', () => {
  const runtimeRoot = createRuntime();
  try {
    writeFileSync(resolve(runtimeRoot, 'press-release.md'), readFileSync(resolve(runtimeRoot, 'press-release.md'), 'utf8')
      .replace('## Body', '## Body\n\n### Dateline\n\nCLEARWATER, Fla., June 10, 2026')
      .replace('Clearwater Solar helps Florida homeowners compare solar suitability signals before requesting a quote.', 'Clearwater Solar has served Florida homeowners for 15 years while helping them compare solar suitability signals before requesting a quote.'));
    const pressReleaseOnlyNumbers = runDraft(runtimeRoot, validArticle());
    assert.equal(pressReleaseOnlyNumbers.status, 0, pressReleaseOnlyNumbers.stderr);

    const driftRoot = createRuntime();
    try {
      writeFileSync(resolve(driftRoot, 'press-release.md'), readFileSync(resolve(driftRoot, 'press-release.md'), 'utf8').replace('14.7 cents electricity prices', '99.9 cents electricity prices'));
      const missingPressReleaseNumber = runDraft(driftRoot, validArticle());
      assert.notEqual(missingPressReleaseNumber.status, 0);
      assert.match(missingPressReleaseNumber.stderr, /PRESS_RELEASE_NUMERIC_DRIFT/);
    } finally {
      rmSync(driftRoot, { recursive: true, force: true });
    }

    const caveatRoot = createRuntime();
    try {
      const weakenedCaveat = runDraft(caveatRoot, validArticle().replace('It does not account for property-level roof shade, panel orientation, financing terms, incentives, insurance, or household-specific consumption [3].', 'It is useful for every homeowner [3].'));
      assert.notEqual(weakenedCaveat.status, 0);
      assert.match(weakenedCaveat.stderr, /PRESS_RELEASE_CAVEAT_DRIFT/);
    } finally {
      rmSync(caveatRoot, { recursive: true, force: true });
    }
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects press-release entity and ranking continuity drift', () => {
  const runtimeRoot = createRuntime();
  try {
    writeFileSync(resolve(runtimeRoot, 'press-release.md'), readFileSync(resolve(runtimeRoot, 'press-release.md'), 'utf8').replace('14.7 cents electricity prices', '99.9 cents electricity prices'));
    const numericDrift = runDraft(runtimeRoot, validArticle());
    assert.notEqual(numericDrift.status, 0);
    assert.match(numericDrift.stderr, /PRESS_RELEASE_NUMERIC_DRIFT/);

    const entityRoot = createRuntime();
    try {
      const entityDrift = runDraft(entityRoot, validArticle().replaceAll('Clearwater Solar', 'Bayview Energy'));
      assert.notEqual(entityDrift.status, 0);
      assert.match(entityDrift.stderr, /PRESS_RELEASE_ENTITY_DRIFT/);
    } finally {
      rmSync(entityRoot, { recursive: true, force: true });
    }

    const rankingRoot = createRuntime();
    try {
      const rankingDrift = runDraft(rankingRoot, validArticle()
        .replaceAll('Clearwater Rank 1', 'Clearwater Rank 2')
        .replaceAll('Clearwater is Rank 1', 'Clearwater is Rank 2'));
      assert.notEqual(rankingDrift.status, 0);
      assert.match(rankingDrift.stderr, /PRESS_RELEASE_RANKING_DRIFT/);
    } finally {
      rmSync(rankingRoot, { recursive: true, force: true });
    }
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects placeholders in the body', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, validArticle().replace('Clearwater ranks first in the comparison', '<FILL: ranking>'));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /unresolved placeholders/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft handles revision request and blocked-data sidecars', () => {
  const runtimeRoot = createRuntime();
  try {
    const revision = runDraft(runtimeRoot, '```markdown\nREVISION REQUEST: Add source support for the ranking.\n```');
    assert.notEqual(revision.status, 0);
    assert.match(revision.stderr, /RESEARCH_ARTICLE_REVISION_REQUESTED/);
    assert.equal(existsSync(resolve(runtimeRoot, 'research-article-revision-request.md')), true);
    assert.equal(existsSync(resolve(runtimeRoot, 'research-article.md')), false);

    const blockedRoot = createRuntime();
    try {
      const blocked = runDraft(blockedRoot, '```markdown\nRESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED\n\nThe available source set cannot calculate a defensible ranking.\n```');
      assert.notEqual(blocked.status, 0);
      assert.match(blocked.stderr, /RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED/);
      assert.equal(existsSync(resolve(blockedRoot, 'research-article-blocked-brief.md')), true);
      assert.equal(existsSync(resolve(blockedRoot, 'research-article-revision-request.md')), true);
      assert.equal(existsSync(resolve(blockedRoot, 'research-article.md')), false);
      assert.equal(existsSync(resolve(blockedRoot, 'out')), false);
    } finally {
      rmSync(blockedRoot, { recursive: true, force: true });
    }
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-draft rejects decorated blocked label as invalid article shape', () => {
  const runtimeRoot = createRuntime();
  try {
    const result = runDraft(runtimeRoot, '```markdown\n# RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED\n\nThe available source set cannot calculate a defensible ranking.\n```');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /RESEARCH_ARTICLE_SHAPE_INVALID/);
    assert.equal(existsSync(resolve(runtimeRoot, 'research-article-blocked-brief.md')), false);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article happy path writes runtime artifact, hard deliverable, and notes', () => {
  const runtimeRoot = createRuntime();
  try {
    const draft = runDraft(runtimeRoot, validArticle());
    assert.equal(draft.status, 0, draft.stderr);
    const draftPayload = JSON.parse(draft.stdout.trim());
    assert.match(draftPayload.deliverable_run_date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(existsSync(resolve(runtimeRoot, 'research-article-continuity.json')), true);

    const runtimeArticle = readFileSync(resolve(runtimeRoot, 'research-article.md'), 'utf8');
    assert.match(runtimeArticle, /deliverable_run_date: "?\d{4}-\d{2}-\d{2}"?/);
    assert.match(runtimeArticle, /produced_by_phase: pr-research-article/);

    const outputRoot = resolve(runtimeRoot, 'out');
    const deliverables = runDeliverables(runtimeRoot, outputRoot);
    assert.equal(deliverables.status, 0, deliverables.stderr);
    const notes = JSON.parse(readFileSync(resolve(runtimeRoot, 'research-article-deliverable-notes.json'), 'utf8'));
    assert.equal(notes.checkpoint.number, 5);
    assert.equal(notes.handoff.id, 'PCC-DLPR-007');
    assert.equal(notes.final_review_barrier.id, 'PCC-DLPR-011');
    assert.equal(notes.verification.placeholders, 'clear');
    assert.equal(notes.verification.citations, 'bijective');

    const hardMarkdown = readFileSync(resolve(REPO_ROOT, notes.markdown_deliverable), 'utf8');
    assert.equal(hardMarkdown.startsWith('---'), false);
    assert.match(hardMarkdown, /### Sources/);
    assert.doesNotMatch(hardMarkdown, /<FILL:/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-deliverables rejects run-date and notes forks', () => {
  const runtimeRoot = createRuntime();
  try {
    const draft = runDraft(runtimeRoot, validArticle());
    assert.equal(draft.status, 0, draft.stderr);

    const runDateFork = runDeliverables(runtimeRoot, resolve(runtimeRoot, 'out'), ['--run-date', '1999-01-01']);
    assert.notEqual(runDateFork.status, 0);
    assert.match(runDateFork.stderr, /Run date mismatch: research-article\.md uses/);

    writeFileSync(resolve(runtimeRoot, 'research-article-deliverable-notes.json'), JSON.stringify({ run_date: '1999-01-01' }));
    const notesFork = runDeliverables(runtimeRoot, resolve(runtimeRoot, 'out'));
    assert.notEqual(notesFork.status, 0);
    assert.match(notesFork.stderr, /existing notes use 1999-01-01/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test('research-article-deliverables rejects missing and blocked runtime article', () => {
  const runtimeRoot = createRuntime();
  try {
    writeFileSync(resolve(runtimeRoot, 'research-article-continuity.json'), JSON.stringify({ status: 'clear' }));
    const missing = runDeliverables(runtimeRoot, resolve(runtimeRoot, 'out'));
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /research-article\.md/);

    writeFileSync(resolve(runtimeRoot, 'research-article.md'), artifact({
      _schema_version: '1.0.0',
      status: 'draft',
      source_inputs: [],
      handoff_notes: 'fixture',
      client_slug: 'clearwater-solar',
      run_id: 'fixture-run',
      produced_by_phase: 'pr-research-article',
      consumed_research_qa: 'research-qa.md',
      placeholder_scan: 'clear',
      deliverable_run_date: '2026-06-10',
    }, 'RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED\n\nNo final article.'));
    const blocked = runDeliverables(runtimeRoot, resolve(runtimeRoot, 'out'));
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stderr, /RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});
