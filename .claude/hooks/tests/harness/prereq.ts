import * as fs from 'fs';

/**
 * Prereq checks shared between the owner tests and prereq-fails.test.ts.
 * They live here, not exported from the owner test files, because bun test
 * runs the test() calls of any imported module — importing a test file would
 * rerun its suite inside the importer.
 */

/** Stage-1 recording gate used by csp-spine.test.ts stage-1 load(). */
export const requireStage1Recording = (sessionPath: string): void => {
  if (!fs.existsSync(sessionPath)) {
    throw new Error('MISSING_PREREQ(csp-spine stage-1 recording): fixtures/csp-spine/recordings/stage-1/session.json absent. Provide it: it is committed at .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1; recapture with .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1');
  }
};

/**
 * manifest-enforcement escape-link setup: link a file under .spec/ at an
 * outside target, falling back to a dir junction. Returns the created link
 * path; throws the MISSING_PREREQ when neither attempt is permitted.
 */
export const tryCreateEscapeLinks = (outsideFile: string, outsideDir: string, fileLinkPath: string, dirLinkPath: string): string => {
  try {
    fs.symlinkSync(outsideFile, fileLinkPath, 'file');
    return fileLinkPath;
  } catch {
    try {
      fs.symlinkSync(outsideDir, dirLinkPath, 'junction');
      return dirLinkPath;
    } catch {
      throw new Error('MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync under .spec/ manifest escape test. Provide it: run hooks tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)');
    }
  }
};

/** lens-closure escape-link setup: link deliverable evidence at an outside target. */
export const linkEvidenceOutside = (target: string, link: string): void => {
  try {
    fs.symlinkSync(target, link, 'file');
  } catch {
    throw new Error("MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync for deliverable evidence path. Provide it: run integration tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)");
  }
};
