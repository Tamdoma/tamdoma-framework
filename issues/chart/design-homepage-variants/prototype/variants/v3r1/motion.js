// JS path for browsers without CSS scroll timelines (Firefox, older Safari).
// Writes the same --enter, --drift and --settle values the CSS view() timelines produce.
(() => {
  if (CSS.supports("animation-timeline: view()")) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const chapters = [...document.querySelectorAll(".ch")];
  const settles = [...document.querySelectorAll(".settle")];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  // entry range: top edge from viewport bottom until fully entered (or covering the viewport)
  const entry = (r, vh) => clamp01((vh - r.top) / Math.min(r.height, vh));
  let ticking = false;

  const update = () => {
    ticking = false;
    if (reduce.matches) return;
    const vh = window.innerHeight;
    for (const el of chapters) {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--enter", entry(r, vh).toFixed(4));
      // cover range: top edge at viewport bottom until bottom edge at viewport top
      el.style.setProperty("--drift", clamp01((vh - r.top) / (vh + r.height)).toFixed(4));
    }
    for (const el of settles) {
      el.style.setProperty("--settle", entry(el.getBoundingClientRect(), vh).toFixed(4));
    }
  };

  const request = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  const clear = () => {
    for (const el of [...chapters, ...settles]) {
      el.style.removeProperty("--enter");
      el.style.removeProperty("--drift");
      el.style.removeProperty("--settle");
    }
  };

  const start = () => {
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request, { passive: true });
    update();
  };

  const stop = () => {
    removeEventListener("scroll", request);
    removeEventListener("resize", request);
    clear();
  };

  reduce.addEventListener("change", () => (reduce.matches ? stop() : start()));
  if (!reduce.matches) start();
})();
