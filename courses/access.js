// The school server supplies the permitted classes and an opaque account scope.
// This is only presentation state. The server protects teacher files separately.
(() => {
  'use strict';
  const meta = document.querySelector('meta[name="igcse-access"]');
  const owner = meta?.content === 'owner';
  const bookletOnly = meta?.content === 'booklet';
  const teacher = (owner || meta?.content === 'teacher') && document.documentElement.dataset.luisaEdition !== 'student';
  const classes = new Set((meta?.dataset.classes || '').split(',')
    .map(code => code.trim().toUpperCase().replace('-MA-', ''))
    .filter(code => /^[SRH][A-Z0-9]+$/.test(code)));
  function classCode(year) {
    const prefix = {9:'S', 10:'R', 11:'H'}[year];
    const matches = [...classes].filter(code => code.startsWith(prefix));
    return matches.length === 1 ? matches[0] : '';
  }
  // Never let an incomplete school session fall back to another visitor's progress.
  const scope = meta?.dataset.scope || (!meta && window.LUISA_RESUME?.edition === 'owner' ? 'public' : crypto.randomUUID());
  function groupKey(year) {
    return `${scope}:2026-27:${year}:${classCode(year)}`;
  }
  window.IGCSE_ACCESS = Object.freeze({owner, teacher, bookletOnly, classCode, groupKey});
})();
