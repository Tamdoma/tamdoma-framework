#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  MOTION_SELECTOR,
  VISIBLE_CLASS,
  FAILURE_CODES,
  MotionVocabularyInputError,
  analyzeAstroSource,
  collectAstroSourceRecords,
  extractObserverContract
} = require('../../_shared/libraries/motion-vocabulary');
const { runMotionRuntimeFixtures } = require('./motion-runtime-fixtures');

function verifyProject(projectPath) {
  const srcPath = path.join(projectPath, 'src');
  const observerPath = path.join(srcPath, 'scripts', 'motion-observer.js');
  if (!fs.existsSync(observerPath)) {
    console.error(`${FAILURE_CODES.CONTRACT_DRIFT}:src/scripts/motion-observer.js:1:${MOTION_SELECTOR}`);
    return 1;
  }

  const contract = extractObserverContract(fs.readFileSync(observerPath, 'utf8'));
  if (contract.selector !== MOTION_SELECTOR || contract.visibleClass !== VISIBLE_CLASS) {
    console.error(`${FAILURE_CODES.CONTRACT_DRIFT}:src/scripts/motion-observer.js:1:${contract.selector ?? '<missing-selector>'}`);
    return 1;
  }

  let findings;
  try {
    findings = analyzeAstroSource(collectAstroSourceRecords(srcPath));
  } catch (error) {
    if (error instanceof MotionVocabularyInputError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }
  for (const finding of findings) {
    console.error(`${finding.code}:${finding.file}:${finding.line}:${finding.selector}`);
  }
  if (findings.length > 0) {
    console.log(`motion-coverage: ${findings.length} findings`);
    return 1;
  }
  console.log('motion-coverage: ok');
  return 0;
}

async function selfTest() {
  const fixtureRoot = process.env.MOTION_COVERAGE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'motion-coverage');
  let failures = 0;
  const cases = [['pass', 0], ['fail', 1], ['frontmatter-driver', 0], ['frontmatter-empty', 0], ['frontmatter-comment-division', 0]];
  for (const [name, expected] of cases) {
    const status = verifyProject(path.join(fixtureRoot, name));
    if (status !== expected) {
      console.error(`[FAIL] fixture ${name}: expected exit ${expected}, got ${status}`);
      failures += 1;
    }
  }
  if (failures === 0) console.log('[PASS] motion coverage integration fixtures verified');
  if (await runMotionRuntimeFixtures(path.join(__dirname, '..', 'kit')) !== 0) failures += 1;
  else console.log('[PASS] motion-runtime browser fixtures verified');
  return failures === 0 ? 0 : 1;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  selfTest()
    .then((code) => { process.exitCode = code; })
    .catch((error) => { console.error(error); process.exitCode = 1; });
} else {
  process.exit(verifyProject(path.resolve(args[0] || '.')));
}
