// Stub for https://unpkg.com/@botpoison/browser - replicates the real import-time
// behavior described in issues/seeds/17 (delegated submit listener, challenge,
// hidden _botpoison input, native form.submit() uncancellable by preventDefault).
//
// Dual-load note: static fixtures load this via a classic <script src> tag (the
// official snippet), AJAX fixtures via ESM import ... from unpkg...+?module.
// A classic script throws on static export syntax, so the spec serves this file
// as-is for ?module requests and strips the trailing export line for classic
// requests. Both variants install the same listener and global.

class Botpoison {
  constructor(opts) {
    this.publicKey = opts && opts.publicKey ? opts.publicKey : undefined;
  }
  async challenge() {
    if (globalThis.__BOTPOISON_FAIL__) {
      throw new Error('botpoison challenge failed (stub)');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
    return 'stub-solution-123';
  }
}

// Classic-script consumers use the global; module consumers use the export.
globalThis.Botpoison = Botpoison;

if (typeof document !== 'undefined' && !globalThis.__BOTPOISON_LISTENER_INSTALLED__) {
  globalThis.__BOTPOISON_LISTENER_INSTALLED__ = true;
  // Capture phase so the SDK runs before page bubble handlers even when the
  // async classic script lands after the inline script registered (deterministic
  // order for the mixed double-submit fixture).
  document.addEventListener('submit', async (event) => {
    const target = event.target;
    const form = target instanceof HTMLFormElement ? target : (target && target.closest ? target.closest('form') : null);
    if (!form || !form.hasAttribute('data-botpoison-public-key')) return;
    if (form.__botpoisonDone) return;
    event.preventDefault();
    try {
      const client = new Botpoison({ publicKey: form.getAttribute('data-botpoison-public-key') });
      const solution = await client.challenge();
      // Let a concurrent AJAX fetch dispatch before native navigation so the
      // mixed fixture deterministically records both submissions.
      await new Promise((resolve) => setTimeout(resolve, 30));
      let input = form.querySelector('input[name="_botpoison"]');
      if (!input) {
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = '_botpoison';
        form.appendChild(input);
      }
      input.value = solution;
    } catch {
      return;
    }
    HTMLFormElement.prototype.submit.call(form);
  }, true);
}

export default Botpoison;
