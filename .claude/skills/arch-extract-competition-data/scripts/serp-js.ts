// Page scripts the reader runs through javascript_tool on a Google results page, 4 per page load for results 1-3, 4-6, 7-9 and 10.
// Each is a one-line IIFE over the same selection returning compact JSON: {"b":1} on a CAPTCHA, else {"r":[[host/path, title], ...]}
// and, on the city script for results 1-3, "f" (the footer location line).
// ponytail: the Chrome extension cuts tool output near 1,000-1,300 characters, so each script returns at most 3 results,
// with paths cut at 200 and titles at 90 characters. Raise them only if the extension's output ceiling grows.
const LINKS = String.raw`const d=document;if(location.pathname.startsWith('/sorry')||d.querySelector('#captcha-form,iframe[src*="recaptcha"]'))return JSON.stringify({b:1});const k=[],r=[];for(const h of d.querySelectorAll('#rso a h3')){const a=h.closest('a'),o=a.hostname.replace(/^www\./,''),x=o+a.pathname;if(!/(^|\.)google\.com$/.test(a.hostname)&&!k.includes(x)&&k.length<10){k.push(x);r.push([o+a.pathname.slice(0,200),h.innerText.slice(0,90)])}}`;
const FOOTER = String.raw`const f=(d.querySelector('#footcnt')?.innerText??'').split('\n').find(l=>/\s-\s/.test(l))??'';`;
const RANGES: [number, number][] = [
  [0, 3],
  [3, 6],
  [6, 9],
  [9, 10]
];
const script = (body: string): string => `(()=>{${LINKS}${body}})()`;

export const CITY_JS: string[] = RANGES.map(([from, to]: [number, number], index: number) =>
  script(index === 0 ? `${FOOTER}return JSON.stringify({r:r.slice(${from},${to}),f})` : `return JSON.stringify({r:r.slice(${from},${to})})`)
);

export const AREA_JS: string[] = RANGES.map(([from, to]: [number, number]) => script(`return JSON.stringify({r:r.slice(${from},${to})})`));
