import * as path from 'node:path';
import { expect, test } from 'bun:test';
import { buildSpecIndex, type UnitSpec } from '../../skills/test-content-quality/scripts/content-depth-core';
import { validateMetaJargon } from '../../skills/test-content-quality/scripts/meta-jargon-core';

const recordingRoot: string = path.join(__dirname, 'fixtures/client-voice-spine/website');
const contentRoot: string = path.join(recordingRoot, 'happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook');

for (const caseName of ['happy', 'neutral']) {
  test('content-quality accepts the recorded ' + caseName + ' prep specs without vocabulary exemptions', (): void => {
    const specRoot: string = path.join(recordingRoot, caseName, 'artifacts/workspaces/website/context/writing/hollow-brook/unit-specs');
    const specs: Map<string, UnitSpec> = buildSpecIndex(specRoot);
    expect(specs.size).toBe(4);
    for (const [outputRelpath, spec] of specs) {
      expect(spec.inputs.voice?.vocabulary.use).toEqual([]);
      expect(validateMetaJargon(path.join(contentRoot, outputRelpath), contentRoot, specs)).toEqual([]);
    }
  });
}
