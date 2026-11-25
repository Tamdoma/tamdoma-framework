// A write-content unit spec after the prep carry step: the route's stem list, each section's brief,
// the page-level brief fields and no word target. Specs carry no SEO keys
// (specs-hold-no-copies): the meta-mapping H1 row is checked by the carry
// script but never written into the spec.
import { expect } from 'bun:test';
import { sectionBriefs, type RouteView } from '../../../skills/_shared/libraries/wireframe/wireframe';

export type CarriedSpec = {
  route: string;
  inputs: {
    sections?: string[] | null;
    target_word_count?: number | null;
    page_brief?: { stem: string; blocks: unknown; prohibited_topics: unknown; prohibited_sections: unknown };
  };
  sections?: Record<string, Record<string, unknown>>;
};

export function expectCarriedSpec(spec: CarriedSpec, view: RouteView): void {
  expect(spec.inputs.sections, spec.route).toEqual(view.sections);
  expect(spec.inputs.target_word_count, spec.route).toBeNull();
  expect('seo' in spec.inputs, spec.route + ' carries seo keys').toBe(false);
  expect(spec.inputs.page_brief, spec.route).toEqual({
    stem: view.stem,
    blocks: view.stem_brief.blocks,
    prohibited_topics: view.page_brief?.prohibited_topics ?? [],
    prohibited_sections: (view.page_brief ?? view.stem_brief).prohibited_sections
  });
  const briefs = sectionBriefs(view);
  expect(Object.keys(briefs).sort(), spec.route).toEqual([...view.sections].sort());
  for (const id of view.sections) expect(spec.sections?.[id]?.brief, `${spec.route} ${id}`).toEqual(briefs[id]);
}
