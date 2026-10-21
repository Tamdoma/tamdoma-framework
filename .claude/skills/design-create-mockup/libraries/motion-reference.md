# Motion Reference

On-demand examples for variant motion. Read this only when a brief's motion direction calls for a technique you want a concrete starting point for. These are examples with capability notes, not a menu: the brief says what moves and why, the builder invents the choreography.

Prefer native CSS and WAAPI. Load at most one JavaScript animation engine per page, and only when the design needs something the platform cannot do (pin+scrub timelines, spring physics, per-character control).

## Scroll-driven motion

### Native CSS scroll timelines

`animation-timeline: scroll()` tracks the whole scroller; `animation-timeline: view()` tracks one element's own journey through the viewport, independent of page length.

```css
.bar-fill {
  animation: grow linear both;
  animation-timeline: view();
  animation-range: entry 20% cover 50%;
}
```

Capability note: `scroll()`/`view()` work in Chrome/Edge 115+ and Safari 26; Firefox stable lacks them. Pick the path by capability, not by browser name:

```javascript
const hasScrollTimeline = CSS.supports('animation-timeline: view()');
```

### JS fallback: per-element view progress

When scroll timelines are unsupported, compute each element's clamped 0-1 progress in one shared rAF pass:

```javascript
const rect = el.getBoundingClientRect();
const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
```

`progress` is 0 when the element's top enters at the viewport bottom and 1 when its bottom leaves at the top. Drive any effect from it.

### Scroll progress indicator

Fixed bar: `scaleX` with `transform-origin: 0 50%`, driven by `scrollY / (docHeight - vh)` or `animation-timeline: scroll()`.

### SVG line drawing

A path draws itself by animating `stroke-dashoffset` from its length to 0.

```javascript
const len = path.getTotalLength();
path.style.strokeDasharray = len;
// scrub: path.style.strokeDashoffset = len * (1 - progress);
```

### Motion along a path

Place an object on an SVG curve, oriented to the tangent:

```javascript
const pt = path.getPointAtLength(len * p);
const pt2 = path.getPointAtLength(Math.min(len * p + 2, len));
const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
marker.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${ang})`);
```

### Parallax

Layers translate at different scroll speeds via `data-speed` attributes; in the scroll pass set `transform = translateY(offset * speed)`. Scale layers slightly above 1 to avoid edge gaps.

### Scroll-bound counters

Numbers bound to scroll position, not a timer:

```javascript
el.textContent = format(target * easeOut(clamp((viewProgress - 0.15) / 0.55)));
```

### Text fill on scroll (ink-fill)

Two stacked copies of the text: an outlined base and a solid copy whose `clip-path: inset(0 X% 0 0)` scrubs from 100% to 0.

### Velocity-reactive motion

Smooth scroll velocity, then feed it into marquee speed, skew, or blur:

```javascript
vel += ((y - lastY) - vel) * 0.12;
```

## Entrance and reveal

### Masked line reveal

For below-fold content only, lines slide up from behind their own `overflow: hidden` wrappers.

```html
<span class="line-mask"><span>The headline line</span></span>
```

```css
.line-mask { display: block; overflow: hidden; }
.line-mask > span {
  display: block;
  transform: translateY(115%);
  transition: transform 1.1s cubic-bezier(.19,1,.22,1);
}
.lines-in .line-mask > span { transform: none; }
```

Hero and first-viewport content uses transform-only motion with opacity 1 outside clipping wrappers; keep every line visible from the start.

### Staggered reveals

One IntersectionObserver adds `.in`; a per-item custom property offsets the delay.

```css
.reveal {
  transform: translateY(30px);
  transition: transform 1s var(--ease-out);
  transition-delay: var(--d, 0ms);
}
.reveal.in { transform: none; }
```

Stagger with inline `style="--d:150ms"`. Hero and first-viewport content uses transform-only motion with opacity 1; items stay painted, they only move.

### Clip-path reveal

Images expand from an inset crop to full frame.

```css
.clip-reveal {
  clip-path: inset(12% 8% round 28px);
  transition: clip-path 1.2s var(--ease-out);
}
.clip-reveal.in { clip-path: inset(0 round 28px); }
```

## Interaction

### Magnetic buttons

On `mousemove`, translate toward the cursor: `dx = e.clientX - centerX`, apply `translate(dx*0.18, dy*0.28)`, reset on leave. Pointer-fine devices only.

### Comparison slider

Two stacked images; the top layer is clipped by a pointer-controlled divider. CSS var `--pos` set from `clientX`; `.after { clip-path: inset(0 0 0 var(--pos)); }`.

### Hover background wipe

Row background sweeps in via origin swap; pair with title translate-x and arrow slide-in for index rows.

```css
.row-wipe::before {
  transform: scaleY(0);
  transform-origin: 50% 100%;
  transition: transform .5s var(--ease-out);
}
.row-wipe:hover::before {
  transform: scaleY(1);
  transform-origin: 50% 0%;
}
```

### Hide-on-scroll nav

Compare current `scrollY` against the last frame's; toggle a `translateY(-110%)` class past a small threshold.

### Infinite marquee

Duplicated content track translating `-50%` in a linear infinite keyframe loop; pause on hover. Never put `white-space: nowrap` on the container; scope it to single-line items or child text blocks render as one overflowing line.

## Engine examples (only when justified)

### GSAP pin + scrub

A pinned section whose timeline progress is bound to scroll:

```javascript
const tl = gsap.timeline({
  scrollTrigger: {
    trigger: '.scrollytelling-section',
    start: 'top top',
    end: '+=200%',
    pin: true,
    scrub: 1
  }
});
tl.from('.step-1', { opacity: 0, y: 50 })
  .to('.step-1', { opacity: 0, y: -50 })
  .from('.step-2', { opacity: 0, y: 50 });
```

### GSAP batched reveals

One ScrollTrigger for a group instead of one per element:

```javascript
ScrollTrigger.batch('[data-animate="fade-up"]', {
  onEnter: (batch) => gsap.from(batch, { y: 40, opacity: 0, duration: 0.6, stagger: 0.1, overwrite: true }),
  start: 'top 85%'
});
```

### Motion.js inView + stagger

```javascript
const { animate, stagger, inView } = Motion;
inView(el, () => {
  animate(cards, { opacity: [0, 1], y: [20, 0] }, { duration: 0.4, delay: stagger(0.1) });
});
```

### CDN guard

Any CDN-loaded engine can fail. Define a reveal fallback before the CDN tags, add `onerror` to each tag, and guard init:

```html
<script>
  var _cdnFallbackDone = false;
  function revealAllAnimatedElements() {
    if (_cdnFallbackDone) return;
    _cdnFallbackDone = true;
    document.querySelectorAll('[data-animate], [style*="opacity: 0"], [style*="opacity:0"]').forEach(function(el) {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.visibility = 'visible';
    });
  }
</script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"
        crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script>
<script>
  var _cdnFallbackTimer = setTimeout(revealAllAnimatedElements, 3000);
  if (typeof gsap !== 'undefined') {
    try {
      clearTimeout(_cdnFallbackTimer);
      _cdnFallbackDone = true;
      // animation code
    } catch (e) { revealAllAnimatedElements(); }
  } else { revealAllAnimatedElements(); }
</script>
```

## System rules

1. One rAF pass for bespoke JS: when you write your own scroll loop, drive every JS scroll effect from a single `requestAnimationFrame` pass so nothing desyncs. Native CSS timelines manage themselves and are exempt.
2. Compositor-friendly properties only: transform, opacity, clip-path, and SVG stroke (`stroke-dashoffset`). Never animate layout properties per frame.
3. Passive, ticked listeners: `{ passive: true }` plus a `ticking` flag so at most one rAF is queued per scroll event.
4. One easing family per variant: define easing custom properties (for example `--ease-out: cubic-bezier(.19,1,.22,1)`) and choreograph with delays, not long durations.
5. `prefers-reduced-motion`: every effect needs a static final state set once; skip loops entirely.
6. Content visible without JS: nothing stays hidden if scripts never run; pre-hide only after JS has started.
