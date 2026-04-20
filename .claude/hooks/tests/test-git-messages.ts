#!/usr/bin/env bun
/**
 * UNIT TESTS â€” git-messages.ts
 *
 * Tests commit message templates, branch type resolution, and sanitization.
 */

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

function runTests(): TestResult[] {
  const results: TestResult[] = [];

  function test(name: string, fn: () => void): void {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (e: any) {
      results.push({ name, passed: false, error: e.message });
    }
  }

  function assert(condition: boolean, msg: string): void {
    if (!condition) throw new Error(`Assertion failed: ${msg}`);
  }

  const {
    resolveBranchType, buildBranchName,
    buildPhaseCommitMessage, buildTaskCommitMessage, buildMergeCommitMessage,
    extractLogSummary
  } = require('../infrastructure/git-messages');

  // =========================================================================
  // Branch Type Resolution
  // =========================================================================

  test('resolveBranchType: dev-* => feature/', () => {
    assert(resolveBranchType('dev-create-landing') === 'feature/', 'dev => feature');
  });

  test('resolveBranchType: dev-fix-* => bugfix/', () => {
    assert(resolveBranchType('dev-fix-login-bug') === 'bugfix/', 'dev-fix => bugfix');
  });

  test('resolveBranchType: improve-* => refactor/', () => {
    assert(resolveBranchType('improve-performance') === 'refactor/', 'improve => refactor');
  });

  test('resolveBranchType: test-* => test/', () => {
    assert(resolveBranchType('test-audit-seo') === 'test/', 'test => test');
  });

  test('resolveBranchType: admin-* => chore/', () => {
    assert(resolveBranchType('admin-cleanup') === 'chore/', 'admin => chore');
  });

  test('resolveBranchType: meta-* => chore/', () => {
    assert(resolveBranchType('meta-update-framework') === 'chore/', 'meta => chore');
  });

  test('resolveBranchType: write-* => feature/', () => {
    assert(resolveBranchType('write-blog-post') === 'feature/', 'write => feature');
  });

  test('resolveBranchType: arch-* => feature/', () => {
    assert(resolveBranchType('arch-design-api') === 'feature/', 'arch => feature');
  });

  test('resolveBranchType: design-* => feature/', () => {
    assert(resolveBranchType('design-landing-page') === 'feature/', 'design => feature');
  });

  test('resolveBranchType: cast-* => chore/', () => {
    assert(resolveBranchType('cast-broadcast-update') === 'chore/', 'cast => chore');
  });

  test('resolveBranchType: unknown => feature/', () => {
    assert(resolveBranchType('unknown-skill') === 'feature/', 'unknown => feature');
  });

  // =========================================================================
  // Branch Naming
  // =========================================================================

  test('buildBranchName: Blueprint mode with blueprint', () => {
    const name = buildBranchName({ mode: 'blueprint', blueprint: 'seo-overhaul', skill: 'dev-create-pages' });
    assert(name.startsWith('feature/'), `should start with feature/, got ${name}`);
    assert(name.includes('seo-overhaul'), `should include blueprint, got ${name}`);
  });

  test('buildBranchName: Direct mode with skill', () => {
    const name = buildBranchName({ mode: 'direct', skill: 'dev-fix-login-bug' });
    assert(name.startsWith('bugfix/'), `should start with bugfix/, got ${name}`);
    assert(name.includes('dev-fix-login-bug'), `should include skill, got ${name}`);
  });

  test('buildBranchName: fallback', () => {
    const name = buildBranchName({ mode: 'direct' });
    assert(name.includes('auto-branch'), `should use fallback, got ${name}`);
  });

  // =========================================================================
  // Commit Messages
  // =========================================================================

  test('buildPhaseCommitMessage: basic', () => {
    const msg = buildPhaseCommitMessage({
      phase: 'seo-planning',
      total: 5,
      phaseIndex: 0,
      blueprint: 'seo-overhaul',
      skill: 'dev-create-pages'
    });
    assert(msg.includes('feat(seo-overhaul)'), `should have type(scope), got: ${msg}`);
    assert(msg.includes('1/5'), 'should have index');
  });

  test('buildPhaseCommitMessage: with deliverables and co-author', () => {
    const msg = buildPhaseCommitMessage({
      phase: 'seo-planning',
      total: 5,
      phaseIndex: 2,
      blueprint: 'seo-overhaul',
      skill: 'test-audit-seo',
      deliverables: ['.spec/seo/report.md'],
      coAuthor: 'Claude <noreply@anthropic.com>'
    });
    assert(msg.includes('- .spec/seo/report.md'), 'should list deliverables');
    assert(msg.includes('Co-Authored-By: Claude'), 'should have co-author');
    assert(msg.includes('test(seo-overhaul)'), 'test prefix -> test type');
  });

  test('buildTaskCommitMessage: basic', () => {
    const msg = buildTaskCommitMessage({ skill: 'dev-fix-login-bug' });
    assert(msg.startsWith('fix:'), `should start with fix:, got: ${msg}`);
  });

  test('buildTaskCommitMessage: with summary', () => {
    const msg = buildTaskCommitMessage({
      skill: 'improve-perf',
      summary: 'optimize database queries',
      coAuthor: 'Claude <noreply@anthropic.com>'
    });
    assert(msg.includes('refactor: optimize database queries'), `got: ${msg}`);
    assert(msg.includes('Co-Authored-By:'), 'co-author');
  });

  test('buildMergeCommitMessage: basic', () => {
    const msg = buildMergeCommitMessage({ branch: 'feature/seo-overhaul' });
    assert(msg === 'merge: feature/seo-overhaul', `got: ${msg}`);
  });

  test('buildMergeCommitMessage: with stats', () => {
    const msg = buildMergeCommitMessage({
      branch: 'feature/seo-overhaul',
      phasesCompleted: 5,
      totalCommits: 12
    });
    assert(msg.includes('5 phases'), 'should include phases');
    assert(msg.includes('12 commits'), 'should include commits');
  });

  // =========================================================================
  // Log Summary Extraction
  // =========================================================================

  test('extractLogSummary: strips frontmatter', () => {
    const content = `---
title: Test
---

# Header

This is the summary paragraph.

More content here.`;
    const result = extractLogSummary(content);
    assert(result === 'This is the summary paragraph.', `got: ${result}`);
  });

  test('extractLogSummary: truncates long text', () => {
    const long = 'a'.repeat(100);
    const content = `---\ntitle: x\n---\n\n${long}`;
    const result = extractLogSummary(content);
    assert(result.length <= 72, `length ${result.length} should be <= 72`);
    assert(result.endsWith('...'), 'should end with ellipsis');
  });

  test('extractLogSummary: fallback for empty content', () => {
    const result = extractLogSummary('---\ntitle: x\n---\n\n');
    assert(result === 'automated commit', `got: ${result}`);
  });

  return results;
}

// ============================================================================
// Runner
// ============================================================================

if (require.main === module) {
  console.log('Git Messages Tests');
  console.log('==================\n');

  const results = runTests();

  let passed = 0;
  let failed = 0;

  for (const r of results) {
    if (r.passed) {
      console.log(`  âœ“ ${r.name}`);
      passed++;
    } else {
      console.log(`  âœ— ${r.name}: ${r.error}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed out of ${results.length}`);

  if (failed > 0) {
    process.exit(1);
  }
}

export { runTests };
