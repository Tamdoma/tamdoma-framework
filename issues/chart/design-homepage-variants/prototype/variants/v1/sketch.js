// Scroll-linked line drawing for browsers without CSS view timelines (e.g. Firefox).
// Mirrors the CSS path: each .sk element draws over `cover var(--a)` to `cover var(--b)`
// of its nearest .sk-scope. Loaded in <head> so lines start hidden before first paint.
(() => {
  const nativeTimelines =
    CSS.supports("view-timeline", "--sk block") &&
    CSS.supports("animation-range", "cover 0% cover 100%");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (nativeTimelines || reducedMotion.matches) return;

  const root = document.documentElement;
  root.classList.add("sk-js");

  const clamp01 = (n) => Math.min(1, Math.max(0, n));

  const kindOf = (el) =>
    el instanceof SVGElement ? "path" : el.classList.contains("rule-y") ? "y" : "x";

  const paint = (item, t) => {
    if (item.kind === "path") item.el.style.strokeDashoffset = String(1.01 * (1 - t));
    else item.el.style.transform = item.kind === "y" ? `scaleY(${t})` : `scaleX(${t})`;
  };

  const start = () => {
    const items = [...document.querySelectorAll(".sk")].map((el) => {
      const cs = getComputedStyle(el);
      return {
        el,
        kind: kindOf(el),
        scope: el.closest(".sk-scope"),
        a: parseFloat(cs.getPropertyValue("--a")) / 100,
        b: parseFloat(cs.getPropertyValue("--b")) / 100,
      };
    });

    let queued = false;

    const frame = () => {
      queued = false;
      const vh = window.innerHeight;
      const progress = new Map();
      for (const item of items) {
        if (!progress.has(item.scope)) {
          const r = item.scope.getBoundingClientRect();
          progress.set(item.scope, (vh - r.top) / (vh + r.height));
        }
        paint(item, clamp01((progress.get(item.scope) - item.a) / (item.b - item.a)));
      }
    };

    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(frame);
    };

    const stop = () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      root.classList.remove("sk-js");
      for (const { el } of items) {
        el.style.strokeDashoffset = "";
        el.style.transform = "";
      }
    };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    reducedMotion.addEventListener("change", (e) => { if (e.matches) stop(); }, { once: true });
    frame();
  };

  document.addEventListener("DOMContentLoaded", start);
})();
