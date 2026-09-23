## 

1\. Scroll-Driven Techniques

## 

1.1. Scroll scrubbing (scroll-linked animation)

Animation position bound to scroll position: plays forward and backward as the user scrolls. The umbrella term for most high-end page motion.

-   Use for: hero choreography, section transitions, anything that should feel "owned" by the user's input.
    
-   Core impl: \`requestAnimationFrame\` loop reading \`scrollY\`, or native CSS \`animation-timeline\`.
    

## 

1.2. Scroll-driven animations (native CSS)

The platform name for scrubbing. Two timelines:

-   \`animation-timeline: scroll()\`: progress of the whole page/scroller
    
-   \`animation-timeline: view()\`: progress of an individual element through the viewport
    

css

```css
.bar-fill {
  animation: grow linear both;
  animation-timeline: view();
  animation-range: entry 20% cover 50%;
}
```

-   Fallback: JS rAF computing per-element progress: \`(vh -
    
    ) / (vh + rect.height)\`, clamped 0-1. One shared rAF pass keeps all effects in sync.
    

## 

1.3. View progress

Each element's own 0->1 journey through the viewport. The key concept for per-section animation that stays independent of page length.

## 

1.4. SVG line drawing

A path draws itself by animating \`stroke-dashoffset\` from path length to 0.

javascript

```lua
const len = path.getTotalLength();

path.style.strokeDasharray = len;

// scrub: path.style.strokeDashoffset = len * (1 - progress);
```

## 

1.5. Motion along a path

Place an object anywhere on an SVG curve and orient it to the curve's tangent.

# 

1\. Scroll-Driven Techniques

javascript

```javascript
const pt = path.getPointAtLength(len * p);

const pt2 = path.getPointAtLength(Math.min(len * p + 2, len));

const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;

marker.setAttribute('transform', `translate(${pt.x} ${pt.y}) 

rotate(${ang})`);
```

## 

1\. 6. Parallax

Layers translating at different scroll speeds for depth.

-   Core impl: data-speed attributes; in the scroll pass:
    
    .transform = translateY(offset \* speed); scale slightly (>1) to avoid edge gaps.
    

## 

1.7. Scrollytelling counters

Numbers whose value is bound to scroll position (not a time-based count-up).

-   Core impl: el.textContent = format(target \* easeOut(clamp((viewProgress - .15) / .55))).
    

## 

1.8. Text fill on scroll (ink-fill)

Outlined type fills solid as it crosses the viewport.

-   Core impl: two stacked copies of the text (outlined base + solid copy); scrub the solid copy's clip-path: inset(0 X% 0 0) from 100% → 0.
    

## 

1.9. Scroll progress indicator

Fixed bar (scaleX with transform-origin: 0 50%) or readout mapped to \`scrollY / (docHeight - vh).

## 

1.10. Velocity-reactive motion

Respond to scroll speed, not just position.

-   Core impl: smooth velocity: vel += ((y - lastY) - vel) \* 0.12; feed into marquee speed, skew, or blur.
    

## 

2\. Entrance & Reveal Techniques

## 

2.1. Masked line reveal (split-line reveal)

Text lines slide up from behind their own overflow: hidden wrappers.

htmlbars

```php-template
<span class="line-mask">
  <span>The headline line</span>
</span>
```

css

```css
.line-mask {
  display: block; overflow: hidden;
}

.line-mask > span {
  display: block;
  transform: translateY(115%); 
  transition: transform 1.1s cubic-bezier(.19,1,.22,1);
}

.lines-in .line-mask > span {
  transform: none;
}
```

## 

2.2. Staggered reveals

Same animation, offset per item via a delay custom property.

css

```css
.reveal {
  opacity: 0;
  transform: translateY(30px);
  transition:
    opacity 1s var(--ease-out),
    transform 1s var(--ease-out);
  transition-delay: var(--d, 0ms);
}

.reveal.in {
  opacity: 1;
  transform: none;
}
```

Triggered by one IntersectionObserver; stagger with inline style="--d:150ms".

## 

2.3. Clip-path reveal

Images expand from an inset crop to full frame.

css

```css
.clip-reveal {
  clip-path: inset(12% 8% round 28px); transition: clip-path 1.2s var(--ease-out);
}

.clip-reveal.in {
  clip-path: inset(0 round 28px);
}
```

## 

2.4. Preloader curtain

Full-screen panel that holds brand briefly after load, then lifts ( translateY(-101%) ), handing off to hero entrance choreography.

## 

3\. Interaction Techniques

## 

3.1. Magnetic buttons

Element translates toward the cursor while hovered near its center.

\- Core impl: on mousemove: dx = e.clientX - centerX; apply translate(dx\*0.18, dy\*0.28); reset on leave. Pointer-fine devices only.

## 

3.2. Custom cursor (dot + trailing ring)

Small dot tracks instantly; ring follows with lerp easing.

javascript

```cpp
rx += (mx - rx) * 0.16; // per frame
```

Grow the ring on interactive-element hover; hide entirely on touch/coarse pointers.

## 

3.3. Comparison slider (before/after drag)

Two stacked images; top layer clipped by a pointer-controlled divider.

\- Core impl: CSS var --pos; .after { clip-path: inset(0 0 0 var(--pos)); }; pointer events set --pos from clientX.

## 

3.4. Hover background wipe

Row background sweeps in via origin swap.

css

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

Pair with title translate-x and arrow slide-in for editorial index rows.

## 

3.5. Hide-on-scroll nav

Header retreats scrolling down, returns scrolling up.

-   Core impl: compare current \`scrollY\` against last frame's; toggle a \`translateY(-110%)\` class past a small threshold.
    

## 

3.6. Infinite marquee

Duplicated content track translating \`-50%\` in a linear infinite keyframe loop; pause on hover.

-   Critical: never put \`white-space: nowrap\` on the container — scope it to single-line items only, or child text blocks will render as one endless overflowing line.
    

## 

4\. Layout & Typographic Composition

## 

4.1. Full-bleed split

50/50 sections touching viewport edges (no max-width wrapper). Constrain text sides with an inner \`max-width\` instead.

## 

4.2. Editorial index list

Hairline-divided full-width rows (number + big serif title + description + arrow) replacing card grids. Hover = wipe + title shift + arrow reveal.

## 

4.3. Sticky split layout

One grid column pinned with \`position: sticky; top: N\` while the other column scrolls past. Works inside any tall grid parent.

## 

4.4. Ghost typography

Oversized low-opacity or stroked text used as texture, not content.

-   outline: color: transparent; -webkit-text-stroke: 2px #101010;
    
-   ghost: opacity: .08 on a giant numeral;
    
-   steps: text-transparent with stroke-only numerals for lists;
    

## 

4.5. Grain overlay

Fixed SVG turbulence noise layer over everything at ~4% opacity for print-like texture.

css

```css
.grain::after {
  position: fixed; inset: -50%; width: 200%; height: 200%;
  background-image: url("data:image/svg+xml,...");
  opacity: .04;
  pointer-events: none;
}
```

## 

5\. System Rules (apply across all techniques)

1\. One rAF pass: drive every scroll effect from a single \`requestAnimationFrame\` loop so nothing desyncs.

2\. One easing family: define \`--ease-out: cubic-bezier(.19,1,.22,1)\` and \`--ease-soft: cubic-bezier(.33,1,.68,1)\`; choreograph with delays, not long durations.

3\. \`prefers-reduced-motion\` fallbacks: every effect needs a static final state set once; skip loops entirely.

4\. Transform and clip-path only: animate compositor-friendly properties; never animate layout properties per frame.

5\. Scroll listeners are passive + ticked: \`{ passive: true }\` plus a \`ticking\` flag so at most one rAF is queued.
