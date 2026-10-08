import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const documents: readonly string[] = [
  '../../skills/design-create-mockup/subroutines/prep/variant-planner.md',
  '../../skills/admin-design-mini-blueprint/SKILL.md',
];

for (const document of documents) {
  test(`${document} examples use supported handoff fields`, (): void => {
    const text: string = readFileSync(resolve(import.meta.dir, document), 'utf8');
    const examples: readonly string[] = [...text.matchAll(/^```(?:json|yaml)\s*\n([\s\S]*?)^```/gm)]
      .map((match: RegExpMatchArray): string => match[1]);
    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      expect(example).not.toMatch(/^\s*["']?(?:subroutines|deliverable_path)["']?\s*:/m);
    }
  });
}
