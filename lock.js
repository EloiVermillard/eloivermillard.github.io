/* Video links are stored encrypted (AES-GCM, key derived from the access code with PBKDF2).
   The code itself is never written in this repository. */
(() => {
  const forms = [...document.querySelectorAll('form.lock')];
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const clean = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  async function open(form, code) {
    const [salt, iv, data] = form.dataset.box.split('.').map(bytes);
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const url = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data));
    const link = document.createElement('a');
    link.className = 'btn full';
    link.href = url;
    link.textContent = form.dataset.link;
    const box = document.createElement('div');
    box.className = 'actions';
    box.append(link);
    form.replaceWith(box);
    return link;
  }

  forms.forEach(form => form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = form.querySelector('input'), button = form.querySelector('button'), note = form.querySelector('[role=status]');
    const code = clean(input.value);
    note.textContent = '';
    button.disabled = true;
    try {
      const link = await open(form, code);
      link.focus();
      // The same code opens the other video during this visit
      try { sessionStorage.setItem('video-code', code); } catch {}
    } catch {
      note.textContent = form.dataset.error;
      button.disabled = false;
      input.select();
    }
  }));

  let known = null;
  try { known = sessionStorage.getItem('video-code'); } catch {}
  if (known) forms.forEach(form => open(form, known).catch(() => {}));
})();
