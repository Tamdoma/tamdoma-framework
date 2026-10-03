import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { escapeText, svgDocument, tag } from '../../../shared/logo-templates/_lib/svg-string-builder.mjs';

test('svg string builder escapes text and attributes deterministically', () => {
  assert.equal(escapeText('A&B <C> "D"'), 'A&amp;B &lt;C&gt; &quot;D&quot;');
  assert.equal(tag('g', { id: 'x&y' }, ['body']), '<g id="x&amp;y">body</g>');
  assert.equal(svgDocument({ viewBox: '0 0 1 1' }, []), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>');
});


