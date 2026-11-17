// A write-content unit spec after the prep carry step: the route's stem list, each section's brief,
// the page-level brief fields, the meta-mapping H1 and no word target.
import { expect } from 'bun:test';
import { sectionBriefs, type RouteView } from '../../../skills/_shared/libraries/wireframe/wireframe';

export type CarriedSpec = {
  route: string;
  inputs: {
    seo: { h1?: string };
    sections?: string[] | null;
    target_word_count?: number | null;
    page_brief?: { stem: string; blocks: unknown; prohibited_topics: unknown; prohibited_sections: unknown };
  };
  sections?: Record<string, Record<string, unknown>>;
};

export function expectCarriedSpec(spec: CarriedSpec, view: RouteView, h1: string): void {
  expect(spec.inputs.sections, spec.route).toEqual(view.sections);
  expect(spec.inputs.target_word_count, spec.route).toBeNull();
  expect(spec.inputs.seo.h1, spec.route).toBe(h1);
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
