import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import postcss from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-system-contradictions/node_modules/postcss';
import { contrastRatio, parseColor } from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-system-contradictions/.claude/skills/test-audit-satellite-network/scripts/contrast-core';

const markdown: string = readFileSync(process.argv[2], 'utf8');
const css: string = markdown.split('```css\n')[1].split('\n```')[0];
const declarations: Map<string, string> = new Map<string, string>();
postcss.parse(css).walkDecls((declaration: postcss.Declaration): void => {
  declarations.set(declaration.prop, declaration.value);
});
const accentReference: string = declarations.get('--color-brand-accent')!;
const accent: string = declarations.get(accentReference.slice(4, -1))!;
const onAccent: string = declarations.get('--color-brand-on-accent')!;
const actual: number = contrastRatio(parseColor(accent), parseColor(onAccent));
const expected: number = Number(process.argv[3]);
console.log({ accentReference, accent, onAccent, actual, expected });
assert(Math.abs(actual - expected) < 0.000001);
