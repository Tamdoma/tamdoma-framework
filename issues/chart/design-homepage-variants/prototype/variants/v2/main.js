(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SWEEP_MS = 260;
  const HORIZONTAL_KEYS = { ArrowLeft: -1, ArrowRight: 1 };
  const LIST_KEYS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 };

  // Laser line crosses the target left to right; the target is revealed behind it.
  const sweep = (sweepEl, target) => {
    if (reducedMotion.matches) return;
    const timing = { duration: SWEEP_MS, easing: 'linear' };
    sweepEl.firstElementChild.animate(
      [{ transform: 'translateX(0%)', opacity: 1 }, { transform: 'translateX(100%)', opacity: 1 }],
      timing
    );
    target.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], timing);
  };

  const makeTabs = (list, tabs, panels, keys, onChange) => {
    let current = -1;
    list.setAttribute('role', 'tablist');
    list.hidden = false;

    const select = (index, animate) => {
      if (index === current) return;
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      current = index;
      onChange(index, animate);
    };

    tabs.forEach((tab, i) => {
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', () => select(i, true));
      tab.addEventListener('keydown', (event) => {
        const target = event.key === 'Home' ? 0
          : event.key === 'End' ? tabs.length - 1
          : event.key in keys ? (i + keys[event.key] + tabs.length) % tabs.length
          : null;
        if (target === null) return;
        event.preventDefault();
        tabs[target].focus();
        select(target, true);
      });
    });

    return { select, indexOf: (id) => panels.findIndex((panel) => panel.id === id) };
  };

  // Treatment explorer
  const explorer = document.querySelector('[data-explorer]');
  const familySwitch = explorer.querySelector('[data-family-switch]');
  const families = [...explorer.querySelectorAll('[data-family]')];
  const bodySweep = explorer.querySelector('[data-explorer-body] > .sweep');

  const treatmentTabs = families.map((family) => {
    const list = family.querySelector('[data-t-list]');
    const tabs = [...list.querySelectorAll('button')];
    const panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));
    const stageSweep = family.querySelector('[data-stage] > .sweep');
    list.setAttribute('aria-orientation', 'vertical');
    const set = makeTabs(list, tabs, panels, LIST_KEYS, (i, animate) => {
      if (animate) sweep(stageSweep, panels[i]);
    });
    set.select(0, false);
    return set;
  });

  const familyTabs = makeTabs(
    familySwitch,
    [...familySwitch.querySelectorAll('button')],
    families,
    HORIZONTAL_KEYS,
    (i, animate) => {
      explorer.dataset.tone = families[i].dataset.tone;
      if (animate) sweep(bodySweep, families[i]);
    }
  );
  familyTabs.select(0, false);
  explorer.classList.add('is-enhanced');

  // Open the family (and treatment) a link or URL hash points at.
  const showTarget = (id, animate) => {
    const el = id ? document.getElementById(id) : null;
    const familyIndex = el ? families.findIndex((family) => family.contains(el)) : -1;
    if (familyIndex < 0) return;
    familyTabs.select(familyIndex, animate);
    const treatmentIndex = treatmentTabs[familyIndex].indexOf(id);
    if (treatmentIndex >= 0) treatmentTabs[familyIndex].select(treatmentIndex, animate);
  };

  showTarget(decodeURIComponent(location.hash.slice(1)), false);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) showTarget(link.getAttribute('href').slice(1), true);
  });
  window.addEventListener('hashchange', () => showTarget(decodeURIComponent(location.hash.slice(1)), true));

  // Hero scan line: scroll-linked. Native CSS handles it where view timelines exist.
  const hero = document.querySelector('.hero');
  const scan = hero.querySelector('.hero-scan');
  if (!CSS.supports('animation-timeline: view()') && !reducedMotion.matches) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = hero.getBoundingClientRect();
      const start = Math.min(0, window.innerHeight - rect.height);
      const progress = Math.min(1, Math.max(0, (start - rect.top) / (start + rect.height)));
      scan.style.transform = `translateX(${18 + 70 * progress}%)`;
    };
    const request = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }
})();
