export function initMotion() {
  const reveal = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reveal.length === 0) {
    reveal.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  });
  reveal.forEach((el) => observer.observe(el));
}

export function teardownMotion() {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.remove('is-visible'));
}
