'use strict';
window.LuisaDifficulty = (() => {
  const levels = Object.freeze(['easy', 'medium', 'difficult', 'very-difficult']);
  const colours = ['#518440', '#efae19', '#df641e', '#c6263d'];
  const name = level => level.charAt(0).toUpperCase() + level.slice(1).replace('-', ' ');
  function rating(id, skill, number) {
    // Integral and Practice use source IDs. Skill aliases share their original.
    const key = skill && !skill.startsWith('im/') ?
      (skill === '2.30' && number === 4 ? '2.20:13' : skill + ':' + number) : id;
    const level = levels[window.LuisaRatings[key] - 1];
    if (!level) throw Error('Missing difficulty for ' + id);
    return level;
  }
  function chillies(level, decorative = false, doc = document) {
    if (!doc.getElementById('lu-glazed')) {
      doc.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="lu-finish" x1="0" y1=".3" x2=".98" y2=".54">
    <stop stop-color="#371209" stop-opacity=".23"/><stop offset=".16" stop-color="white" stop-opacity=".06"/>
    <stop offset=".32" stop-color="#fff7cf" stop-opacity=".27"/><stop offset=".52" stop-color="white" stop-opacity="0"/>
    <stop offset=".86" stop-color="#430c0e" stop-opacity=".25"/><stop offset="1" stop-color="#440c0e" stop-opacity=".4"/>
  </linearGradient>
  <linearGradient id="lu-metal" x1=".1" y1="0" x2=".9" y2=".2">
    <stop stop-color="#8e6127"/><stop offset=".4" stop-color="#d5ae62"/><stop offset=".65" stop-color="#f3d392"/><stop offset="1" stop-color="#966720"/>
  </linearGradient>
  <path id="lu-pod" d="M17.8 14C7.6 13 5.6 20 7.2 30.8C9 42.8 8.6 51.3 2 58.8C1 60 1.8 61 3.4 60.4C16 55.4 25.1 40.5 27.2 27.5C28.5 19.3 25.3 14.6 17.8 14Z"/>
  <path id="lu-calyx" d="M15.9 14.1C16.3 7.4 19.6 2.2 26.2 1.4C28 1.2 28.3 3.4 26.6 3.8C21.3 5 19.7 9.9 19.8 13.7C23.2 14.6 25.2 16 26.1 18.8L20.7 17.5L17 20.1L14 17.1L8.2 18.4Q10 14.1 15.9 14.1Z"/>
  <g id="lu-glazed">
    <use href="#lu-pod" fill="currentColor"/>
    <use href="#lu-pod" fill="url(#lu-finish)"/>
    <path d="M11 34Q6.4 20 14 19.8C16.9 20.6 11.4 23.8 11 34" fill="white" opacity=".75"/>
    <path d="M6.5 57Q20.7 43.2 23.7 23Q24.9 42.2 6.5 57" fill="#fff0cb" opacity=".34"/>
    <use href="#lu-calyx" fill="url(#lu-metal)"/>
  </g>
  <g id="lu-silver"><use href="#lu-pod" fill="#e0e5e8"/><use href="#lu-calyx" fill="#b9c5cb"/></g>
</defs></svg>`);
    }
    const count = levels.indexOf(level) + 1;
    const badge = doc.createElement('span');
    badge.className = 'lu-chillies';
    if (decorative) badge.setAttribute('aria-hidden', 'true');
    else {
      badge.setAttribute('role', 'img');
      badge.setAttribute('aria-label', 'Difficulty: ' + name(level) + ' (' + count + ' of 4)');
    }
    badge.style.color = colours[count - 1];
    badge.innerHTML = levels.map((_, i) =>
      `<svg aria-hidden="true" viewBox="0 0 32 62"><use href="#lu-${i < count ? 'glazed' : 'silver'}"/></svg>`).join('');
    return badge;
  }
  return Object.freeze({levels, name, rating, chillies});
})();
