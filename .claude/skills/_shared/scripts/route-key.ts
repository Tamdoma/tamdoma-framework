// One trailing-slash route key shared by every route comparison: strips the
// trailing '/' characters so '/x' and '/x/' are the same route, and a route
// that is nothing but slashes keys to '/'. Pure: no fs, no env, no case
// folding, no .html or /index handling.

export const routeKey = (route: string): string => {
  const key = route.replace(/\/+$/, '');
  return key === '' ? '/' : key;
};
