// Chapter colour blend, fallback driver.
// Browsers with native scroll-driven animations run the CSS path in styles.css and skip this.
// Everywhere else, one rAF pass writes each chapter's view progress as --entry and --cover,
// and the same CSS keyframes are scrubbed through a paused animation with a negative delay.
if (!CSS.supports("animation-timeline: view()")) {
  const root = document.documentElement;
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    for (const chapter of chapters) {
      const rect = chapter.getBoundingClientRect();
      const entry = clamp((vh - rect.top) / Math.min(vh, rect.height));
      const cover = clamp((vh - rect.top) / (vh + rect.height));
      chapter.style.setProperty("--entry", entry.toFixed(4));
      chapter.style.setProperty("--cover", cover.toFixed(4));
    }
  };

  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  update();
  root.classList.add("scroll-js");
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
}
