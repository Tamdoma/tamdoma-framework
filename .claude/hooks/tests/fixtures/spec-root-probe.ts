import * as path from 'path';
import {
  businessDir,
  repoRoot,
  resolveRepoPathField,
  rootSpecDir,
  TEST_SPEC_ROOT_ENV
} from '../../infrastructure/paths';

const expectedRoot = process.argv[2];
if (expectedRoot) {
  if (process.env[TEST_SPEC_ROOT_ENV]) {
    throw new Error(`${TEST_SPEC_ROOT_ENV} must be unset for the production-default probe`);
  }
  const productionRoot = path.join(repoRoot(), '.spec');
  const expectedPaths: readonly [actual: string, expected: string][] = [
    [expectedRoot, productionRoot],
    [rootSpecDir(), productionRoot],
    [businessDir(), path.join(productionRoot, 'shared', 'business')],
    [resolveRepoPathField('.spec/example.md'), path.join(productionRoot, 'example.md')],
    [resolveRepoPathField('/.spec/example.md'), path.join(productionRoot, 'example.md')]
  ];
  const mismatch = expectedPaths.find(([actual, expected]) => actual !== expected);
  if (mismatch) {
    throw new Error(`Expected production path ${mismatch[1]}, received ${mismatch[0]}`);
  }
}

console.log(rootSpecDir());
