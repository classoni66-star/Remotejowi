// Autofill forms on Greenhouse, Lever, Ashby.
chrome.storage.local.get(['name','email','phone','linkedin','github','location','skills'], (profile) => {
  if (!profile.email) return; // nothing to fill

  const fill = (el, value) => {
    if (!el || !value || el.value === value) return;
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // Heuristic matcher: look at name, id, placeholder, aria-label, associated <label>
  function labelFor(el) {
    if (el.labels && el.labels[0]) return el.labels[0].innerText;
    return '';
  }
  function signature(el) {
    return [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), labelFor(el)]
      .filter(Boolean).join(' ').toLowerCase();
  }

  const rules = [
    { keys: ['email'], value: profile.email },
    { keys: ['phone', 'mobile'], value: profile.phone },
    { keys: ['linkedin'], value: profile.linkedin },
    { keys: ['github', 'portfolio', 'website', 'url'], value: profile.github },
    { keys: ['location', 'city'], value: profile.location },
    { keys: ['full name', 'your name', 'legal name'], value: profile.name },
    { keys: ['first name', 'firstname'], value: (profile.name || '').split(' ')[0] },
    { keys: ['last name', 'lastname'], value: (profile.name || '').split(' ').slice(1).join(' ') },
  ];

  const inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]), textarea');
  inputs.forEach(el => {
    const sig = signature(el);
    for (const r of rules) {
      if (r.keys.some(k => sig.includes(k)) && r.value) { fill(el, r.value); break; }
    }
  });

  // Small corner badge so user knows it ran
  if (!document.getElementById('rj-badge')) {
    const badge = document.createElement('div');
    badge.id = 'rj-badge';
    badge.textContent = '⚡ Remotejowi autofilled';
    Object.assign(badge.style, {
      position: 'fixed', bottom: '16px', left: '16px', zIndex: 999999,
      background: '#8b5cf6', color: 'white', padding: '6px 12px',
      borderRadius: '8px', fontSize: '12px', fontWeight: '600', fontFamily: 'system-ui',
      boxShadow: '0 4px 16px rgba(139,92,246,0.4)',
    });
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 4000);
  }
});
