import { resolveReceivingManifest, resolveRouteEntries } from './.claude/hooks/infrastructure/subroutine-registry';
for (const route of [null, 'per-pitch', 'default']) {
  try {
    const m = resolveReceivingManifest('dev-cf-pages-deploy', route);
    if (m.kind === 'manifest') {
      const req = ((m.manifest as any).required || []).map((e: any) => e.key);
      const vars = ((m.manifest as any).variants || []).map((v: any) => JSON.stringify(v.when));
      console.log(route, '-> file', m.file, '| required:', JSON.stringify(req), '| variants:', JSON.stringify(vars));
    } else console.log(route, '-> none');
  } catch (e) { console.log(route, '-> THROW', String(e)); }
}
console.log('routeEntries:', JSON.stringify(resolveRouteEntries('dev-cf-pages-deploy', { name: 'deploy', route: 'per-pitch' } as any)));
