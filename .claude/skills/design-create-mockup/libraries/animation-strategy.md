# Animation Library Strategy

## Tiered Escalation Model

**Rule: Start at the lowest tier that meets your needs. Only ONE JavaScript animation library per page.**

The canonical reveal vocabulary is `_shared/libraries/motion-vocabulary/README.md`. Use `data-animate` plus optional `data-delay` for framework-owned reveal effects in every tier.

| Tier | Library | CDN Size | Use When |
|------|---------|----------|----------|
| **1 (Default)** | Tailwind CSS | 0 KB (included) | Hover states, fades, transforms, keyframes, IntersectionObserver + class toggle |
| **2 (Escalate)** | GSAP (`gsap@3` + ScrollTrigger) | ~45 KB | Complex timelines, scroll pinning/scrubbing, SVG morphing, kinetic typography |
| **3 (Escalate)** | Motion.js (`motion@11`) | ~18 KB | Spring physics, declarative `inView`/`scroll` API, stagger orchestration |

### One-Library Rule

A page must use **at most one** JavaScript animation library. Loading both GSAP and Motion.js on the same page is a **Severity: High** QA violation. Tailwind CSS (Tier 1) is always available since it's the styling framework — it doesn't count as a "library" for this rule.

---

## Decision Matrix

Use this matrix to determine the correct tier for each animation need:

| Animation Need | Tier | Why |
|----------------|------|-----|
| Hover color/scale/shadow | 1 | Tailwind `transition-*` + `hover:` classes |
| Fade in on load | 1 | CSS `@keyframes` + `animation` |
| Slide in on scroll | 1 | IntersectionObserver + Tailwind class toggle |
| Button press/bounce | 1 | Tailwind `active:scale-95` |
| Focus ring animation | 1 | Tailwind `focus-visible:ring-*` |
| Staggered children on scroll | 1 or 2 | CSS `animation-delay` (Tier 1) or GSAP stagger (Tier 2 if complex) |
| Scroll-driven progress bar | 2 | GSAP ScrollTrigger `scrub` |
| Pin section during scroll | 2 | GSAP ScrollTrigger `pin` |
| SVG path morphing | 2 | GSAP MorphSVG or MotionPath |
| Complex multi-step timeline | 2 | GSAP `gsap.timeline()` |
| Kinetic typography (letter-by-letter) | 2 | GSAP SplitText + timeline |
| Spring physics (bounce, elastic) | 3 | Motion.js spring easing |
| Declarative `inView` with stagger | 3 | Motion.js `inView` + `stagger` |
| Scroll-linked parallax (declarative) | 3 | Motion.js `scroll` API |
| Gesture-driven animations | 3 | Motion.js (React) or GSAP Draggable |

### Escalation Triggers

**Escalate to Tier 2 (GSAP) when you need:**
- Scroll pinning (section stays fixed while content scrolls through)
- Scrub animations (animation progress tied 1:1 to scroll position)
- SVG morphing or path animation
- Complex timelines with labels, callbacks, and nested sequences
- Kinetic typography with per-character control

**Escalate to Tier 3 (Motion.js) when you need:**
- Spring/elastic physics (natural overshoot, bounce-back)
- Declarative `inView`/`scroll` API (cleaner than imperative GSAP for simple cases)
- Stagger orchestration with minimal boilerplate
- React integration (Motion for React)

---

## Tier 1 Patterns: Tailwind CSS

### Hover Transitions

```html
<!-- Scale on hover -->
<button class="transition-transform duration-200 hover:scale-105">
  Get Started
</button>

<!-- Color + shadow on hover -->
<div class="transition-all duration-300 hover:shadow-xl hover:bg-brand-primary-50">
  Card content
</div>
```

### CSS Keyframe Animations

```html
<style>
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fade-up {
    animation: fade-up 0.6s ease-out both;
  }
</style>

<!-- Hero elements with staggered delay -->
<h1 class="animate-fade-up" style="animation-delay: 0s">Headline</h1>
<p class="animate-fade-up" style="animation-delay: 0.1s">Subheadline</p>
<a class="animate-fade-up" style="animation-delay: 0.2s">CTA Button</a>
```

### IntersectionObserver + Class Toggle

```html
<style>
  [data-animate] { opacity: 0; transform: translateY(30px); transition: all 0.6s ease-out; transition-delay: var(--motion-delay, 0ms); }
  [data-animate].motion-visible { opacity: 1; transform: translateY(0); }
</style>

<section data-animate="fade-up" data-delay="100ms">Content</section>

<script>
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('motion-visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('[data-animate]').forEach((el, index) => {
    el.style.setProperty('--motion-delay', el.dataset.delay || `${index * 100}ms`);
    observer.observe(el);
  });
</script>
```

The inline observer is the mockup preview driver for the same vocabulary mounted by the Astro and pitch build kits.

---

## Tier 2 CDN Setup: GSAP

```html
<!-- GSAP Core + ScrollTrigger -->
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"
        crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js"
        crossorigin="anonymous"></script>
```

> **Version policy:** URLs above use floating major versions (`@3`) for prototype convenience. For production with SRI, pin to an exact version (e.g., `gsap@3.12.5`) and generate `integrity` hashes via [srihash.org](https://www.srihash.org/) or `openssl dgst -sha384 -binary <file> | openssl base64 -A`. Omit `integrity` rather than using placeholder values. Always include `crossorigin="anonymous"`.

> **Required:** Wrap all GSAP usage with the CDN Resilience Contract guard (see above). Never use bare `gsap.registerPlugin(ScrollTrigger)` — it crashes if the CDN is unreachable.

See `gsap-patterns.md` for full pattern reference.

---

## Tier 3 CDN Setup: Motion.js

```html
<!-- Motion One -->
<script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js"
        crossorigin="anonymous"></script>
```

> **Version policy:** URL above uses a floating major version (`@11`) for prototype convenience. For production with SRI, pin to an exact version (e.g., `motion@11.11.1`) and generate `integrity` hashes via [srihash.org](https://www.srihash.org/). Omit `integrity` rather than using placeholder values. Always include `crossorigin="anonymous"`.

> **Required:** Wrap all Motion.js usage with the CDN Resilience Contract guard (see above). Never use bare `const { animate } = Motion` — it crashes if the CDN is unreachable.

See `motion-patterns.md` for full pattern reference.

---

## Side-by-Side: Hero Fade-Up in All 3 Tiers

### Tier 1 (Tailwind CSS)

```html
<style>
  @keyframes fade-up { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
  .hero-animate { animation: fade-up 0.6s ease-out both; }
</style>

<section data-section="hero">
  <h1 class="hero-animate" style="animation-delay: 0s">Bold Headline</h1>
  <p class="hero-animate" style="animation-delay: 0.1s">Supporting text</p>
  <a class="hero-animate" style="animation-delay: 0.2s">Call to Action</a>
</section>
```

### Tier 2 (GSAP)

```html
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
<!-- In production, wrap with CDN Resilience Contract guard (see above) -->

<section data-section="hero">
  <h1 data-animate="fade-up">Bold Headline</h1>
  <p data-animate="fade-up">Supporting text</p>
  <a data-animate="fade-up">Call to Action</a>
</section>

<script>
  gsap.from('[data-section="hero"] [data-animate="fade-up"]', {
    y: 30, opacity: 0, duration: 0.6, stagger: 0.1, ease: "power2.out"
  });
</script>
```

### Tier 3 (Motion.js)

```html
<script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js"></script>
<!-- In production, wrap with CDN Resilience Contract guard (see above) -->

<section data-section="hero">
  <h1 data-animate="fade-up">Bold Headline</h1>
  <p data-animate="fade-up">Supporting text</p>
  <a data-animate="fade-up">Call to Action</a>
</section>

<script>
  const { animate, stagger } = Motion;
  const heroEls = document.querySelectorAll('[data-section="hero"] [data-animate="fade-up"]');
  animate(heroEls, { opacity: [0, 1], y: [30, 0] }, { duration: 0.6, delay: stagger(0.1), easing: 'ease-out' });
</script>
```

---

## Mapping DNA Motion Sub-Types to Tiers

| DNA Motion Sub-type | Recommended Tier | Notes |
|---------------------|------------------|-------|
| Static | 1 (Tailwind) | No animation needed |
| Micro-Interactions | 1 (Tailwind) | `transition-*` + `hover:` classes |
| Parallax | 2 (GSAP) or 3 (Motion.js) | GSAP ScrollTrigger for pin/scrub; Motion.js `scroll` for simple parallax |
| Kinetic Typography | 2 (GSAP) | Timeline + per-character control |
| Scrollytelling | 2 (GSAP) | ScrollTrigger pin + scrub |
| Immersive 3D | 2 (GSAP) + WebGL | GSAP for DOM; Three.js/WebGL for 3D |
| Cinematic | 2 (GSAP) or 3 (Motion.js) | GSAP timeline for complex sequences; Motion.js for simpler fades |
| Playful / Bouncy | 3 (Motion.js) or 2 (GSAP) | Motion.js spring physics; GSAP elastic easing |

---

## Accessibility: prefers-reduced-motion

**Required for ALL tiers.** Every page must respect the user's motion preference.

### Tier 1 (CSS)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Tier 2 (GSAP)

```javascript
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) {
  gsap.globalTimeline.timeScale(1000); // effectively instant
  ScrollTrigger.getAll().forEach(st => st.kill());
}
```

### Tier 3 (Motion.js)

```javascript
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) {
  document.querySelectorAll('[data-animate]').forEach(el => {
    el.style.opacity = '1';
    el.style.transform = 'none';
  });
}
```

---

## CDN Resilience Contract

**Applies to:** Tier 2 (GSAP) and Tier 3 (Motion.js) only. Tier 1 (Tailwind CSS + IntersectionObserver) has no CDN dependency.

When a page uses a CDN-loaded animation library, the CDN may be unreachable (network failure, blocked by firewall, CDN outage). Elements pre-hidden with `opacity: 0` or `transform` for animation must still become visible. Every Tier 2/3 page **must** include the following guard pattern.

### Canonical Guard Pattern

The pattern uses three script blocks. The fallback function is defined in global scope **before** CDN script tags so that `onerror` handlers can call it immediately on load failure.

```html
<!-- ── CDN Resilience: Step 1 — Define fallback (before CDN scripts) ── -->
<script>
  var _cdnFallbackDone = false;
  function revealAllAnimatedElements() {
    if (_cdnFallbackDone) return;
    _cdnFallbackDone = true;
    document.querySelectorAll('[data-animate], .reveal, [style*="opacity: 0"], [style*="opacity:0"]').forEach(function(el) {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.visibility = 'visible';
    });
  }
</script>

<!-- ── CDN Resilience: Step 2 — Load library with onerror fallback ── -->
<!-- Tier 2 (GSAP): -->
<!-- <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"
        crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->
<!-- <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js"
        crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->

<!-- Tier 3 (Motion.js): -->
<!-- <script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js"
        crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->

<!-- ── CDN Resilience: Step 3 — Guarded init with timer + clearTimeout ── -->
<script>
  var _cdnFallbackTimer = setTimeout(revealAllAnimatedElements, 3000);

  // ── Tier 2 (GSAP) guard ──
  // if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
  //   try {
  //     gsap.registerPlugin(ScrollTrigger);
  //     clearTimeout(_cdnFallbackTimer);
  //     _cdnFallbackDone = true;
  //     // ... animation code ...
  //   } catch (e) {
  //     revealAllAnimatedElements();
  //   }
  // } else {
  //   revealAllAnimatedElements();
  // }

  // ── Tier 3 (Motion.js) guard ──
  // if (typeof Motion !== 'undefined') {
  //   try {
  //     const { animate, stagger, inView, scroll } = Motion;
  //     clearTimeout(_cdnFallbackTimer);
  //     _cdnFallbackDone = true;
  //     // ... animation code ...
  //   } catch (e) {
  //     revealAllAnimatedElements();
  //   }
  // } else {
  //   revealAllAnimatedElements();
  // }
</script>
```

### Guard Requirements

| Requirement | Detail |
|-------------|--------|
| **Dependency check** | GSAP: `typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined'` (both required — partial load is possible). Motion.js: `typeof Motion !== 'undefined'` |
| **Fallback timer** | `var _cdnFallbackTimer = setTimeout(revealAllAnimatedElements, 3000)` — 3-second timeout as backup for network timeouts |
| **Timer clear** | `clearTimeout(_cdnFallbackTimer); _cdnFallbackDone = true;` — must be called after successful library init to prevent the timer from overriding active animations |
| **onerror handler** | `onerror="revealAllAnimatedElements()"` on every CDN `<script>` tag — provides instant fallback on load failure without waiting for the 3s timer |
| **Global scope** | Fallback function defined in a separate `<script>` block **before** CDN tags — required for `onerror` attribute access (IIFE scoping would hide it) |
| **One-shot guard** | `if (_cdnFallbackDone) return` prevents double-execution if multiple recovery paths trigger |
| **try/catch wrap** | All animation code inside `try { ... } catch (e) { revealAllAnimatedElements(); }` |
| **Reveal selector** | Must cover `[data-animate]`, `.reveal`, and any inline `opacity: 0` styles |

### Prohibited Patterns (Tier 2/3)

These patterns are **Severity: High** violations when used without the CDN Resilience guard:

| Prohibited | Why | Required Instead |
|------------|-----|-----------------|
| Bare `gsap.registerPlugin(ScrollTrigger)` | Crashes if GSAP CDN fails | Wrap in `typeof gsap !== 'undefined'` guard |
| Bare `const { animate } = Motion` | Crashes if Motion.js CDN fails | Wrap in `typeof Motion !== 'undefined'` guard |
| CSS-only `opacity: 0` pre-hide without JS fallback | Elements stay permanently invisible | Include `revealAllAnimatedElements()` fallback |
| SRI placeholder hashes (e.g., `sha384-...` with dummy values) | Browser rejects script (hash mismatch) | Generate real hash via srihash.org or omit `integrity` entirely |
| Missing `clearTimeout` after successful init | Fallback timer fires at 3s and overrides active animations | Call `clearTimeout(_cdnFallbackTimer); _cdnFallbackDone = true;` after `registerPlugin` or destructuring |
| CDN `<script>` without `onerror` | Load failure waits for 3s timeout instead of recovering instantly | Add `onerror="revealAllAnimatedElements()"` on every CDN script tag |

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Default tier for new mockups? | Tier 1 (Tailwind CSS) |
| Can I mix Tier 1 + Tier 2? | Yes — Tailwind transitions + GSAP for complex parts |
| Can I mix Tier 1 + Tier 3? | Yes — Tailwind transitions + Motion.js for complex parts |
| Can I mix Tier 2 + Tier 3? | **No** — one JS library per page |
| Which tier for simple landing pages? | Tier 1 |
| Which tier for scroll-heavy storytelling? | Tier 2 (GSAP) |
| Which tier for playful/bouncy UIs? | Tier 3 (Motion.js) |
| Do I need reduced-motion for Tier 1? | Yes — CSS `prefers-reduced-motion` media query |
