/* The temporary Cloudflare picker uses only published display labels. */
window.luisaOwnerWheel = function (asset) {
  let snapshot;
  const prefix = 'luisa-al-wheel-v1:';
  const fallback = new Map();

  function read(key) {
    try { return localStorage.getItem(prefix + key) ?? fallback.get(key); }
    catch { return fallback.get(key); }
  }
  function write(key, value) {
    fallback.set(key, value);
    try { localStorage.setItem(prefix + key, value); } catch { /* Still usable in this tab. */ }
  }
  async function classes() {
    if (!snapshot) {
      snapshot = fetch(asset).then(response => {
        if (!response.ok) throw Error('Open Luisa online or download a chapter to prepare the name wheel.');
        return response.json();
      }).catch(error => { snapshot = undefined; throw error; });
    }
    return snapshot;
  }
  async function meta() {
    const labels = Object.keys(await classes());
    const saved = read('selected');
    return {classes: labels.map(label => ({code: label, label})), suggested: labels.includes(saved) ? saved : labels[0], lesson: 'local'};
  }
  async function roster(code) {
    const list = await classes();
    if (!Object.prototype.hasOwnProperty.call(list, code)) throw Error('Choose a class.');
    return {members: list[code].map((name, id) => ({id, name}))};
  }
  async function draw(code, repeats) {
    const {members} = await roster(code);
    function pick() {
      const now = Date.now();
      let saved;
      try { saved = JSON.parse(read('round:' + code)); } catch { /* First draw. */ }
      const signature = JSON.stringify(members.map(p => p.name));
      const valid = saved?.roster === signature && saved.started <= now && now - saved.started < 2400000 && Array.isArray(saved.used);
      const round = valid ? saved : {roster: signature, used: [], started: now};
      let pool = repeats ? members : members.filter(p => !round.used.includes(p.id));
      if (!pool.length) {
        round.used = [];
        round.started = now;
        pool = members;
      }
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      if (!round.used.includes(chosen.id)) round.used.push(chosen.id);
      write('round:' + code, JSON.stringify(round));
      write('selected', code);
      return {members, chosen};
    }
    return navigator.locks ? navigator.locks.request(prefix + code, pick) : pick();
  }
  return {meta, roster, draw};
};
