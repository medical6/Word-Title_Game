// Letter Quilt page: screens, moving tiles, saving progress. Rules live in engine.js, drawings in art.js.
{
const $ = id => document.getElementById(id), Q = window.LQ, A = window.ART, KEY = 'letter-quilt';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---- Saved progress (this browser only)
const fresh = () => ({ v: 1, stars: {}, trophies: {}, style: 'sunshine', sound: true, helped: false, game: null,
  stats: { games: 0, wins: 0, words: 0, best: 0, bestWord: '', bestWordScore: 0, longest: '', days: 0, lastDay: '' } });
let S = fresh(), storeOK = true;
function clean(d) {                 // accepts saved data only in the shape this page writes
  const f = fresh(); if (!d || typeof d !== 'object' || d.v !== 1) return null;
  const num = x => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0, word = x => /^[A-Z]{0,13}$/.test(x) ? x : '';
  for (const L of Q.LEVELS) { const m = num(d.stars?.[L.n]) & 7; if (m & 1) f.stars[L.n] = m; }
  for (const t of TROPHIES) if (d.trophies?.[t.id]) f.trophies[t.id] = 1;
  for (const k of ['games', 'wins', 'words', 'best', 'bestWordScore', 'days']) f.stats[k] = num(d.stats?.[k]);
  for (const k of ['bestWord', 'longest']) f.stats[k] = word(d.stats?.[k]);
  f.stats.lastDay = /^[\d-]{0,10}$/.test(d.stats?.lastDay) ? d.stats.lastDay : '';
  f.sound = d.sound !== false; f.helped = !!d.helped;
  f.style = STYLES.some(s => s.id === d.style) ? d.style : 'sunshine';
  const g = d.game;
  if (g && Q.LEVELS[g.n - 1] && Array.isArray(g.board) && g.board.length === Q.LEVELS[g.n - 1].size ** 2 && Array.isArray(g.racks)) f.game = g;
  return f;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); storeOK = true; } catch { storeOK = false; } }

// ---- Trophies and prizes
const won = n => (S.stars[n] || 0) & 1;
const rowDone = t => Q.LEVELS.filter(L => L.t === t).every(L => won(L.n));
const wins = () => Q.LEVELS.filter(L => won(L.n)).length;
// r is the finished or current game, with .me (this game's bests) and .result once it is over
const TROPHIES = [
  ['first', 'First stitch', 'Win a level', 'ros', '#e2433f', '1', () => wins() >= 1],
  ['w30', 'Neat play', 'Score 30 in one turn', 'ros', '#e8730c', '30', g => g?.me.word >= 30],
  ['w50', 'Dazzling play', 'Score 50 in one turn', 'ros', '#c2367f', '50', g => g?.me.word >= 50],
  ['seven', 'Long thread', 'Make a 7-letter word', 'ros', '#2b62b8', '7', g => g?.me.len >= 7],
  ['full', 'Whole rack', 'Play all 7 tiles in one turn', 'ros', '#7a2f86', '7+', g => g?.me.full],
  ['qz', 'Rare button', 'Play the Q or the Z', 'ros', '#1f8a8a', 'QZ', g => g?.me.qz],
  ['hunter', 'Bonus hunter', 'Cover 8 bonus squares in a game', 'ros', '#c77d00', '×8', g => g?.me.bonus >= 8],
  ['solo', 'All my own work', 'Win without a hint', 'ros', '#3f7f3a', '✓', g => g?.result?.win && !g.used],
  ['by50', 'Miles ahead', 'Win by 50 points', 'ros', '#b8433c', '+50', g => g?.result?.win && g.score[0] - g.score[1] >= 50],
  ['s200', 'High scorer', 'Score 200 in a game', 'ros', '#2b62b8', '200', g => g?.result && g.score[0] >= 200],
  ['s300', 'Sky scorer', 'Score 300 in a game', 'ros', '#6a3fa0', '300', g => g?.result && g.score[0] >= 300],
  ['star3', 'Three stars', 'Earn all 3 stars on a level', 'ros', '#c77d00', '★', () => Object.values(S.stars).some(m => m === 7)],
  ['w100', 'Wordsmith', 'Play 100 words', 'ros', '#0f7f78', '100', () => S.stats.words >= 100],
  ['w1000', 'Word weaver', 'Play 1,000 words', 'ros', '#c2367f', '1k', () => S.stats.words >= 1000],
  ['d7', 'Regular', 'Play on any 7 days', 'ros', '#e2433f', '7d', () => S.stats.days >= 7],
  ['d30', 'Old friend', 'Play on any 30 days', 'ros', '#3f7f3a', '30d', () => S.stats.days >= 30],
  ['easy', 'Easy cup', 'Finish the Easy row', 'cup', '#1f8a8a', '1', () => rowDone(0)],
  ['medium', 'Medium cup', 'Finish the Medium row', 'cup', '#2b62b8', '2', () => rowDone(1)],
  ['hard', 'Hard cup', 'Finish the Hard row', 'cup', '#c2367f', '3', () => rowDone(2)],
  ['expert', 'Expert cup', 'Finish the Expert row', 'cup', '#7a2f86', '4', () => rowDone(3)],
  ['quilt', 'Golden cup', 'Finish the whole quilt', 'cup', '#c77d00', '★', () => wins() === 24],
].map(([id, name, how, kind, colour, glyph, test]) => ({ id, name, how, kind, colour, glyph, test }));
const STYLES = [
  ['sunshine', 'Sunshine', '', () => true], ['rose', 'Rose', 'Win 3 levels', () => wins() >= 3], ['sky', 'Sky', 'Finish the Easy row', () => rowDone(0)],
  ['mint', 'Mint', 'Finish the Medium row', () => rowDone(1)], ['lilac', 'Lilac', 'Finish the Hard row', () => rowDone(2)], ['night', 'Starlight', 'Finish the Expert row', () => rowDone(3)],
].map(([id, name, how, test]) => ({ id, name, how, test }));
function award(g) {                 // returns prizes won just now
  const got = [];
  for (const t of TROPHIES) if (!S.trophies[t.id] && t.test(g)) { S.trophies[t.id] = 1; got.push(t); }
  return got;
}
const art = (t, on) => A.trophy(t.kind, t.colour, t.glyph, on);

// ---- Sound
let ac;
function tones(list) {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    list.forEach(([f, at, len = .12]) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
    });
  } catch {}
}
const SND = { tap: [[320, 0, .06]], word: [[523, 0], [659, .08], [784, .16, .2]], them: [[392, 0], [440, .09, .16]], win: [[523, 0], [659, .12], [784, .24], [1047, .36, .5]], end: [[523, 0], [440, .15, .3]] };

// ---- Word list
let ready = false, loading = null, pct = 0;
function words() {
  return loading = loading || (async () => {
    const r = await fetch('words.txt'); if (!r.ok) throw Error(r.status);
    let text = '';
    if (r.body) {
      const rd = r.body.getReader(), td = new TextDecoder(); let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; text += td.decode(value, { stream: true }); pct = Math.min(99, Math.round(n / 16107)); progress(); }
    } else text = await r.text();
    if (Q.loadWords(text) < 100000) throw Error('short');
    ready = true;
  })().catch(e => { loading = null; throw e; });
}
function progress() { const m = $('loadp'); if (m) m.textContent = `Getting the words ready, ${pct}%`; }

// ---- Dialog
const dlg = $('dlg');
let onclose = null;
function open(html, acts = {}, closed = null) {
  onclose = null; if (dlg.open) dlg.close();
  $('dlgb').innerHTML = html; const h = $('dlgb').querySelector('h2'); if (h) h.id = 'dlgt';
  $('dlgb').onclick = e => { const b = e.target.closest('[data-do]'); if (!b) return; const f = acts[b.dataset.do]; if (f) f(b); else shut(); };
  dlg.showModal(); dlg.scrollTop = 0; onclose = closed;
}
const shut = () => dlg.close();
// close events arrive late, so one from a dialog already replaced by another is ignored
dlg.addEventListener('close', () => { if (dlg.open) return; const f = onclose; onclose = null; if (f) f(); });
dlg.addEventListener('click', e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) shut(); } });

// ---- Home
const isOpen = L => L.n % 6 === 1 || won(L.n) || won(L.n - 1);
const nextLevel = () => Q.LEVELS.find(L => !won(L.n) && isOpen(L)) || Q.LEVELS[0];
const extraText = L => { const [k, n] = L.extra; return { len: `Make a word of ${n} letters or more`, word: `Score ${n} or more in one turn`, margin: `Win by ${n} points or more`, bonus: `Cover ${n} bonus squares`, rare: 'Play the J, Q, X or Z', nohint: 'Win without using a hint' }[k]; };
function home() {
  document.documentElement.dataset.tiles = S.style;
  const g = S.game, nx = nextLevel();
  $('go').textContent = g ? `Continue level ${g.n}` : wins() === 24 ? 'Play again' : `Play level ${nx.n}`;
  $('quilt').innerHTML = Q.TIERS.map((t, i) => `<div class="row"><div><span class="face">${A.face(t.kind)}</span><div><h2>${t.name}</h2><p>${t.blurb}</p></div></div><div class="blocks">` +
    Q.LEVELS.filter(L => L.t === i).map(L => { const m = S.stars[L.n] || 0, o = isOpen(L);
      return `<button data-n="${L.n}" class="${m ? 'won' : o ? 'open' : 'locked'}" aria-label="Level ${L.n}, ${m ? 'won, ' + plural(bits(m), 'star') : o ? 'ready to play' : 'locked'}">${m ? A.block(L.n - 1) + `<span class="pips">${[1, 2, 4].map(b => A.star(m & b)).join('')}</span>` : L.n}</button>`; }).join('') + '</div></div>').join('');
  $('trophycount').textContent = `${Object.keys(S.trophies).length} of ${TROPHIES.length} won`;
  $('trophies').innerHTML = TROPHIES.map(t => `<li>${art(t, S.trophies[t.id])}<b>${t.name}</b>${S.trophies[t.id] ? 'Won: ' + t.how[0].toLowerCase() + t.how.slice(1) : t.how}</li>`).join('');
  $('stylelist').innerHTML = STYLES.map(s => { const o = s.test(); return `<button data-style="${s.id}" data-tiles="${s.id}" aria-pressed="${S.style === s.id}" aria-disabled="${!o}"><span class="tile"><b>A</b></span><span>${s.name}<br>${o ? (S.style === s.id ? 'In use' : 'Tap to use') : s.how}</span></button>`; }).join('');
  const st = S.stats;
  $('stats').innerHTML = [['Levels won', `${wins()} of 24`], ['Games played', st.games], ['Best game', st.best], ['Words played', st.words], ['Best turn', st.bestWord ? `${esc(st.bestWord)} ${st.bestWordScore}` : 'None yet'], ['Longest word', esc(st.longest) || 'None yet']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
const goals = (L, m) => `<ul><li>${A.star(m & 1)}Win the game (a tie counts)</li><li>${A.star(m & 2)}Win with ${L.score} points or more</li><li>${A.star(m & 4)}Win, and: ${extraText(L)[0].toLowerCase() + extraText(L).slice(1)}</li></ul>`;
function levelCard(n) {
  const L = Q.LEVELS[n - 1], t = Q.TIERS[L.t], m = S.stars[n] || 0;
  if (!isOpen(L)) return open(`<h2>Level ${n}</h2><p>Win level ${n - 1} to open this one. Each difficulty’s first level is always open.</p><button data-do="x" class="main">OK</button>`);
  if (S.game?.n === n) return go();
  open(`<h2>Level ${n}</h2><p>${t.name}, against ${t.who} the ${t.kind} (the computer).${m ? ` You’ve won the ${A.blockName(n - 1)} block.` : ' Win it to sew a new block.'}</p>${m ? `<div class="big">${A.block(n - 1)}</div>` : ''}${goals(L, m)}${S.game ? `<p class="fine">This replaces your unfinished level ${S.game.n} game.</p>` : ''}<div class="two"><button data-do="x">Not now</button><button data-do="go" class="main">Play</button></div>`, { go: () => start(n) });
}
$('quilt').onclick = e => { const b = e.target.closest('[data-n]'); if (b) levelCard(+b.dataset.n); };
$('go').onclick = () => S.game ? go() : levelCard(nextLevel().n);
$('stylelist').onclick = e => { const b = e.target.closest('[data-style]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; S.style = b.dataset.style; save(); home(); };

// ---- Game
let G = null, sel = null, cur = null, busy = 0, note = '', ended = false;
const lvl = () => Q.LEVELS[G.n - 1], foe = () => Q.TIERS[lvl().t];
async function withWords(f) {
  if (ready) return f();
  let gone = false;
  open('<h2>One moment</h2><p id="loadp" role="status">Getting the words ready</p>', {}, () => { gone = true; }); progress();
  try { await words(); if (!gone) { onclose = null; shut(); f(); } }
  catch { if (!gone) open('<h2>The word list didn’t load</h2><p>Check that the phone is online, then try again.</p><button data-do="r" class="main">Try again</button>', { r: () => withWords(f) }); }
}
function start(n) {
  withWords(() => {
    shut();
    const L = Q.LEVELS[n - 1], bag = Q.newBag(L.size);
    const racks = [Q.draw(bag, []), Q.draw(bag, [])];
    S.game = { n, board: Array(L.size ** 2).fill(null), bag, racks, score: [0, 0], turn: 0, put: [], dry: 0, hints: L.hints, used: 0, log: [], last: [], tip: null, me: { len: 0, word: 0, bonus: 0, rare: false, qz: false, full: false }, result: null };
    if (S.stats.lastDay !== today()) { S.stats.lastDay = today(); S.stats.days++; }
    save(); go();
    if (!S.helped) { S.helped = true; save(); help(); }
  });
}
function go() { withWords(() => { shut(); if (location.hash === '#play') show(); else location.hash = 'play'; }); }
function show() {
  const p = location.hash === '#play' && S.game && ready;
  $('home').hidden = !!p; $('play').hidden = !p;
  if (dlg.open && !p) { onclose = null; shut(); }
  clearTimeout(busy); busy = 0;
  if (!p) { G = null; home(); return; }
  G = S.game; sel = cur = null; note = ''; ended = false;
  build(); render();
  if (G.result) finish(); else if (G.turn === 1) think();
}
function build() {
  const N = lvl().size, b = $('board'); b.style.setProperty('--n', N);
  b.innerHTML = Array.from({ length: N * N }, (_, i) => `<button data-i="${i}"></button>`).join('');
  $('rack').innerHTML = Array.from({ length: 7 }, (_, k) => `<button data-k="${k}"></button>`).join('');
  $('p0').firstElementChild.innerHTML = A.face('you'); $('p1').firstElementChild.innerHTML = A.face(foe().kind); $('n1').textContent = foe().who;
}
const face = (l, b) => `<b>${l === '?' ? '' : l}</b>${b || l === '?' ? '' : `<sub>${Q.VALUES[l]}</sub>`}`;
const squareName = { '2L': 'double letter', '3L': 'triple letter', '2W': 'double word', '3W': 'triple word', C: 'centre star', '': 'empty' };
const arrow = d => `<svg viewBox="0 0 24 24"><path d="${d === 1 ? 'M4 12h15M13 6l6 6-6 6' : 'M12 4v15M6 13l6 6 6-6'}"/></svg>`;
function render() {
  const N = lvl().size, X = Q.layouts[N], put = new Map(G.put.map(p => [p.i, p]));
  const ev = Q.evaluate(N, G.board, G.put);
  [...$('board').children].forEach((c, i) => {
    const t = G.board[i], p = put.get(i), k = X[i], at = `Row ${((i / N) | 0) + 1}, column ${i % N + 1}, `;
    let cls = 'x' + k, h = '', name;
    if (t || p) { const q = t || p; h = `<span class="tile${p ? ' new' : G.last.includes(i) ? ' last' : ''}${q.b ? ' blank' : ''}">${face(q.l, q.b)}</span>`; name = q.l + (p ? ', placed' : ''); }
    else if (cur?.i === i) { cls += ' cur'; h = arrow(cur.d); name = 'placing here'; }
    else { h = k === 'C' ? A.star(1) : k ? `<small>${k}</small>` : ''; name = squareName[k]; if (G.tip?.put.some(p => p.i === i)) cls += ' tip'; }
    if (c.className !== cls) c.className = cls;
    if (c._h !== h) { c.innerHTML = h; c._h = h; }
    c.setAttribute('aria-label', at + name);
  });
  const used = new Set(G.put.map(p => p.k));
  [...$('rack').children].forEach((b, k) => {
    const l = G.racks[0][k], on = l && !used.has(k);
    b.className = on ? 'tile' + (sel === k ? ' sel' : '') + (l === '?' ? ' blank' : '') : '';
    b.innerHTML = on ? face(l) : ''; b.setAttribute('aria-label', on ? (l === '?' ? 'Blank tile' : `${l}, ${plural(Q.VALUES[l], 'point')}`) : 'Empty space'); b.setAttribute('aria-pressed', sel === k);
  });
  $('s0').textContent = G.score[0]; $('s1').textContent = G.score[1];
  $('p0').classList.toggle('on', G.turn === 0 && !G.result); $('p1').classList.toggle('on', G.turn === 1 && !G.result);
  const mine = G.turn === 0 && !G.result;
  $('submit').textContent = ev.ok ? `Play ${ev.score}` : 'Play'; $('submit').setAttribute('aria-disabled', !(mine && ev.ok));
  $('mix').textContent = G.put.length ? 'Take back' : 'Shuffle';
  $('hint').textContent = G.tip ? 'Show me' : `Hint ${G.hints}`; $('hint').setAttribute('aria-disabled', !(mine && (G.hints || G.tip)));
  $('swap').setAttribute('aria-disabled', !mine);
  $('msg').textContent = G.put.length && mine ? (ev.ok ? `${ev.words.map(w => w.w).join(' + ')} scores ${ev.score}${ev.full ? ', with 40 for using every tile' : ''}` : ev.why)
    : note || (!G.log.length ? 'You start. Drag tiles across the star.' : 'Your turn.');
}
const say = t => { note = t; };

// Placing tiles. A put is {i: square, l: letter, b: blank?, k: rack slot}
const free = i => !G.board[i] && !G.put.some(p => p.i === i);
function place(k, i, then) {
  const l = G.racks[0][k]; if (!l || !(free(i) || G.put.some(p => p.i === i && p.k === k)) || G.result) return;
  const done = (ch, b) => {
    G.put = G.put.filter(p => p.k !== k); G.put.push({ i, l: ch, b, k }); sel = null;
    if (cur) { const N = lvl().size; let j = cur.i; while (j !== null && !free(j)) j = (cur.d === 1 ? j % N < N - 1 : j + N < N * N) ? j + cur.d : null; cur = j === null ? null : { i: j, d: cur.d }; }
    tones(SND.tap); save(); render(); if (then) then();
  };
  if (l !== '?') return done(l, false);
  const old = G.put.find(p => p.k === k); if (old) return done(old.l, true);
  open(`<h2>Blank tile</h2><p>Pick the letter it stands for. It scores nothing itself.</p><div class="abc">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => `<button data-do="l" data-l="${c}">${c}</button>`).join('')}</div><button data-do="x">Cancel</button>`, { l: b => { shut(); done(b.dataset.l, true); } });
}
const unput = k => { G.put = G.put.filter(p => p.k !== k); save(); render(); };
function rackSwap(a, b) {
  const r = G.racks[0]; if (a === b || a >= r.length || b >= r.length) return;
  [r[a], r[b]] = [r[b], r[a]]; for (const p of G.put) p.k = p.k === a ? b : p.k === b ? a : p.k; save();
}
$('board').onclick = e => {
  const c = e.target.closest('[data-i]'); if (!c || dragged || G.result) return; const i = +c.dataset.i, p = G.put.find(p => p.i === i);
  if (p) return unput(p.k);
  if (G.board[i]) return;
  if (sel !== null) return place(sel, i);
  const N = lvl().size; cur = cur?.i !== i ? { i, d: 1 } : cur.d === 1 ? { i, d: N } : null; render();
};
$('rack').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b || dragged || G.result) return; const k = +b.dataset.k;
  if (!b.classList.contains('tile')) { sel = null; return render(); }
  if (cur) return place(k, cur.i);
  if (sel !== null && sel !== k) { rackSwap(sel, k); sel = null; } else sel = sel === k ? null : k;
  render();
};
// Dragging
let drag = null, dragged = false;
const ghost = $('ghost');
$('play').addEventListener('pointerdown', e => {
  dragged = false; if (drag || G?.result || e.button) return;
  const b = e.target.closest('#rack .tile, #board button'); if (!b) return;
  let k; if (b.dataset.k) k = +b.dataset.k; else { const p = G.put.find(p => p.i === +b.dataset.i); if (!p) return; k = p.k; }
  drag = { k, id: e.pointerId, x: e.clientX, y: e.clientY, up: e.pointerType === 'mouse' ? 0 : 46, el: b, on: false, cell: null };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.on = true; const l = G.racks[0][drag.k], p = G.put.find(p => p.k === drag.k);
    ghost.className = 'tile' + (l === '?' ? ' blank' : ''); ghost.innerHTML = face(p ? p.l : l, l === '?'); ghost.hidden = false; drag.el.style.opacity = .3;
  }
  const x = e.clientX, y = e.clientY - drag.up; ghost.style.transform = `translate(${x - 28}px,${y - 28}px)`;
  const el = document.elementFromPoint(x, y)?.closest('#board button'); const own = el && G.put.find(p => p.i === +el.dataset.i)?.k === drag.k, cell = el && (own || free(+el.dataset.i)) ? el : null;
  if (cell !== drag.cell) { drag.cell?.classList.remove('aim'); cell?.classList.add('aim'); drag.cell = cell; }
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.on) return;
  ghost.hidden = true; d.el.style.opacity = ''; d.cell?.classList.remove('aim'); dragged = true; setTimeout(() => { dragged = false; }, 60);
  if (!G || e.type === 'pointercancel') return;
  const slot = document.elementFromPoint(e.clientX, e.clientY)?.closest('#rack button');
  if (d.cell) { cur = null; return place(d.k, +d.cell.dataset.i); }
  if (slot && !G.put.some(p => p.k === d.k)) { rackSwap(d.k, +slot.dataset.k); return render(); }
  unput(d.k);
};
// A phone can drop the click of a quick tap made right after a drag, so on touch the game acts on the tap itself
// and ignores the browser's own click that may follow.
let tap = null, tapped = null;
$('play').addEventListener('pointerdown', e => { const b = e.target.closest('button'); tap = b && e.pointerType === 'touch' && e.isPrimary ? { b, id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
const lift = e => {
  drop(e); const t = tap; if (!t || e.pointerId !== t.id) return; tap = null;
  if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12 && !dragged) { t.b.click(); tapped = { at: performance.now(), x: e.clientX, y: e.clientY }; }
};
addEventListener('click', e => { if (e.isTrusted && tapped && performance.now() - tapped.at < 400 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 14) { tapped = null; e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('pointerup', lift); addEventListener('pointercancel', drop);
addEventListener('keydown', e => {
  if (!G || dlg.open || G.result || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace' && G.put.length) { const p = G.put[G.put.length - 1]; if (cur) cur.i = p.i; return unput(p.k); }
  if (cur && /^[a-z]$/i.test(e.key)) { const used = new Set(G.put.map(p => p.k)), r = G.racks[0], L = e.key.toUpperCase(); let k = r.findIndex((l, j) => l === L && !used.has(j)); if (k >= 0) place(k, cur.i); }
});

// Turns
function commit(who, put, ev) {
  for (const p of put) G.board[p.i] = { l: p.l, b: !!p.b };
  G.score[who] += ev.score; G.last = put.map(p => p.i); G.dry = 0; G.tip = null;
  G.log.push({ who, w: ev.words.map(w => w.w).join(', '), s: ev.score });
}
$('submit').onclick = () => {
  if (G.turn || G.result) return;
  const ev = Q.evaluate(lvl().size, G.board, G.put);
  if (!ev.ok) { say(G.put.length ? ev.why : 'Place some tiles first, then press Play.'); return render(); }
  const put = G.put, r = G.racks[0], me = G.me, st = S.stats;
  commit(0, put, ev);
  const long = ev.words.reduce((a, w) => w.w.length > a.length ? w.w : a, '');
  me.len = Math.max(me.len, long.length); me.word = Math.max(me.word, ev.score); me.bonus += ev.bonus.length; me.full = me.full || ev.full;
  for (const p of put) if (!p.b) { if ('JQXZ'.includes(p.l)) me.rare = true; if ('QZ'.includes(p.l)) me.qz = true; }
  st.words += ev.words.length; if (ev.score > st.bestWordScore) { st.bestWordScore = ev.score; st.bestWord = ev.words[0].w; } if (long.length > st.longest.length) st.longest = long;
  const gone = new Set(put.map(p => p.k)); G.racks[0] = r.filter((_, k) => !gone.has(k)); G.put = []; Q.draw(G.bag, G.racks[0]);
  tones(SND.word);
  const got = award(G); if (got.length) (G.got = G.got || []).push(...got.map(t => t.id));
  say(got.length ? `New trophy: ${got.map(t => t.name).join(', ')}!` : `${ev.score} points.`);
  pass(!G.racks[0].length);
};
function pass(out) {
  sel = cur = null;
  if (out || G.dry >= 4) return finish();
  G.turn ^= 1; save(); render(); if (G.turn === 1) think();
}
function think() {
  const got = note.startsWith('New trophy') ? note + ' ' : '';
  say(`${got}${foe().who} is thinking…`); render();
  busy = setTimeout(() => {
    busy = 0; const N = lvl().size, r = G.racks[1], m = Q.choose(N, G.board, r, lvl().skill), who = foe().who;
    if (m) {
      const ev = Q.evaluate(N, G.board, m.put); commit(1, m.put, ev);
      for (const p of m.put) r.splice(r.indexOf(p.b ? '?' : p.l), 1);
      Q.draw(G.bag, r); G.put = G.put.filter(p => !G.board[p.i]);
      if (cur && G.board[cur.i]) cur = null;
      tones(SND.them); say(`${who} plays ${ev.words[0].w} for ${ev.score}. Your turn.`);
    } else {
      G.dry++; G.last = [];
      if (G.bag.length >= 7) { G.bag.unshift(...r); G.racks[1] = Q.draw(G.bag, []); say(`${who} swaps some tiles. Your turn.`); G.log.push({ who: 1, w: 'Swapped tiles', s: 0 }); }
      else { say(`${who} passes. Your turn.`); G.log.push({ who: 1, w: 'Passed', s: 0 }); }
    }
    pass(!G.racks[1].length);
  }, got ? 1900 : 1000);
}
$('mix').onclick = () => {
  if (G.result) return; sel = null;
  if (G.put.length) { G.put = []; }
  else { const r = G.racks[0]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } }
  tones(SND.tap); save(); render();
};
$('hint').onclick = () => {
  if (G.turn || G.result) return;
  const N = lvl().size;
  if (G.tip) { const r = G.racks[0], taken = new Set(); G.put = G.tip.put.map(p => { const k = r.findIndex((l, j) => !taken.has(j) && l === (p.b ? '?' : p.l)); taken.add(k); return { ...p, k }; }); G.tip = null; sel = cur = null; save(); return render(); }
  if (!G.hints) { say('No hints left in this game. Shuffle can help you see new words.'); return render(); }
  let m = Q.choose(N, G.board, G.racks[0], { tier: 3, aim: 1 }) || Q.choose(N, G.board, G.racks[0], { tier: 4, aim: 1 });
  G.put = []; sel = cur = null;
  if (!m) { say('There’s no word to make with these tiles. Try Swap.'); return render(); }
  G.hints--; G.used++; G.tip = { put: m.put };
  say(`There’s a ${m.word.length}-letter word worth ${m.score} on the outlined squares. Tap Show me to see it.`); save(); render();
};
$('swap').onclick = () => {
  if (G.turn || G.result) return;
  G.put = []; sel = cur = null; render();
  const n = G.bag.length;
  if (!n) return open('<h2>No tiles left to swap</h2><p>The bag is empty. If you can’t make a word, you can pass this turn.</p><div class="two"><button data-do="x">Keep playing</button><button data-do="p" class="main">Pass</button></div>', { p: () => { shut(); G.dry++; G.last = []; G.log.push({ who: 0, w: 'Passed', s: 0 }); G.tip = null; say(''); pass(false); } });
  open(`<h2>Swap tiles</h2><p>Tap the tiles to give back. You’ll get new ones, and it uses your turn.</p><div class="picks">${G.racks[0].map((l, k) => `<button class="tile" data-do="t" data-k="${k}" aria-pressed="false" aria-label="${l === '?' ? 'Blank' : l}">${face(l)}</button>`).join('')}</div><p class="fine" id="swapn">${plural(n, 'tile')} left in the bag.</p><div class="two"><button data-do="x">Cancel</button><button data-do="s" class="main">Swap</button></div>`, {
    t: b => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
    s: () => {
      const ks = [...$('dlgb').querySelectorAll('.picks [aria-pressed=true]')].map(b => +b.dataset.k);
      if (!ks.length || ks.length > n) { $('swapn').textContent = ks.length ? `Only ${plural(n, 'tile')} left in the bag. Pick fewer.` : 'Tap at least one tile first.'; return; }
      const r = G.racks[0], back = ks.map(k => r[k]), keep = r.filter((_, k) => !ks.includes(k));
      while (keep.length < r.length) keep.push(G.bag.pop());
      for (const l of back) G.bag.splice(Math.floor(Math.random() * (G.bag.length + 1)), 0, l);
      G.racks[0] = keep; G.dry++; G.last = []; G.tip = null; G.log.push({ who: 0, w: 'Swapped tiles', s: 0 }); say(''); shut(); pass(false);
    } });
};

function finish() {
  const L = lvl(), t = foe(), st = S.stats;
  if (!G.result) {
    const left = G.racks.map(r => r.reduce((a, l) => a + Q.VALUES[l], 0)), out = G.racks.findIndex(r => !r.length);
    G.put = []; G.score = G.score.map((s, w) => Math.max(0, s - left[w] + (w === out ? left[1 - w] : 0)));
    const win = G.score[0] >= G.score[1], [k, n] = L.extra, me = G.me;
    const x = { len: me.len >= n, word: me.word >= n, bonus: me.bonus >= n, rare: me.rare, margin: G.score[0] - G.score[1] >= n, nohint: !G.used }[k];
    const m = win ? 1 | (G.score[0] >= L.score ? 2 : 0) | (x ? 4 : 0) : 0, first = win && !won(G.n), had = STYLES.filter(s => s.test());
    G.result = { win, m, first, left, out };
    if (win) S.stars[G.n] = (S.stars[G.n] || 0) | m;
    st.games++; if (win) st.wins++; st.best = Math.max(st.best, G.score[0]);
    G.got = [...(G.got || []), ...award(G).map(t => t.id)]; G.result.styles = STYLES.filter(s => s.test() && !had.includes(s)).map(s => s.id);
    save(); tones(win ? SND.win : SND.end);
  }
  say('Game over.'); render(); if (ended) return; ended = true;
  const R = G.result, n = G.n, tie = G.score[0] === G.score[1], nx = Q.LEVELS[n];
  const got = TROPHIES.filter(t => G.got.includes(t.id)), sty = STYLES.filter(s => R.styles.includes(s.id));
  const leave = () => { S.game = null; save(); location.replace('#home'); };
  open(`<h2>${tie ? 'A tie, and that counts as a win!' : R.win ? 'You won!' : `${t.who} wins this one`}</h2>
<p>You scored <b>${G.score[0]}</b> and ${t.who} scored <b>${G.score[1]}</b>.${R.out >= 0 ? ` ${R.out ? t.who : 'You'} used every tile and gained the ${plural(R.left[1 - R.out], 'point')} left on the other rack.` : ' Unused tiles were taken off each score.'}</p>
${R.win ? `<div class="big">${A.block(n - 1)}</div><p style="text-align:center">${R.first ? `<b>${A.blockName(n - 1)}</b> is sewn into your quilt.` : `<b>${A.blockName(n - 1)}</b> is already in your quilt.`}</p>${goals(Q.LEVELS[n - 1], R.m)}` : `<p>${G.me.word ? `Your best turn scored ${G.me.word}. ` : ''}The level is here whenever you’d like another go.</p>`}
${got.length || sty.length ? `<ul>${got.map(t => `<li><span class="tro">${art(t, 1)}</span><span><b>${t.name}</b><br>${t.how}</span></li>`).join('')}${sty.map(s => `<li><span><b>New tile colour: ${s.name}</b><br>Choose it on the quilt page.</span></li>`).join('')}</ul>` : ''}
<div class="two"><button data-do="h">See my quilt</button>${R.win ? (nx ? '<button data-do="n" class="main">Next level</button>' : '<button data-do="h" class="main">Done</button>') : '<button data-do="a" class="main">Try again</button>'}</div>`,
  { h: () => { onclose = null; shut(); leave(); }, n: () => { onclose = null; shut(); leave(); levelLater(n + 1); }, a: () => { onclose = null; S.game = null; start(n); } }, leave);
}
const levelLater = n => setTimeout(() => levelCard(n), 60);

// ---- Menus
function help() {
  open(`<h2>How to play</h2><ul>
<li>Drag tiles from your rack to the board to make a word, then press Play. You can also tap a tile, then tap a square.</li>
<li>The first word crosses the star. After that, each new word joins one already there, reading across or down.</li>
<li><span class="key" style="background:var(--dl)">2L</span><span class="key" style="background:var(--tl)">3L</span>Doubles or triples that letter</li>
<li><span class="key" style="background:var(--dw)">2W</span><span class="key" style="background:var(--tw)">3W</span>Doubles or triples the whole word</li>
<li>Use all 7 tiles in one turn for 40 extra points. The plain tile can be any letter.</li>
<li>Stuck? Hint finds a word for you. Swap trades tiles but uses your turn.</li>
<li>If a word isn’t in the list, just try another. There’s no penalty and no timer.</li>
</ul><button data-do="x" class="main">Got it</button>`);
}
$('openhelp').onclick = help;
const code = () => btoa(JSON.stringify({ ...S, game: null }));
function settings() {
  open(`<h2>Settings</h2><button data-do="s" aria-pressed="${S.sound}">Sounds: ${S.sound ? 'on' : 'off'}</button>
<p class="fine">${storeOK ? 'Your quilt and trophies are saved in this browser, on this device. Copy a backup code now and then, or to move to a new phone.' : 'This browser isn’t letting the game save, so progress will be lost when you close it. Copy a backup code to keep it.'}</p>
<label for="code">Backup code</label><textarea id="code" spellcheck="false" autocomplete="off" placeholder="Paste a code here to restore it"></textarea><p class="fine" id="codemsg" role="status"></p>
<div class="two"><button data-do="c">Copy my code</button><button data-do="r">Restore</button></div>
<button data-do="e">Erase all progress</button>
<p class="fine">Word list: ENABLE, released to the public domain by its authors, with familiar words marked using SCOWL (© Kevin Atkinson). Fonts: Fredoka and Atkinson Hyperlegible.</p>
<button data-do="x" class="main">Done</button>`, {
    s: b => { S.sound = !S.sound; save(); b.textContent = `Sounds: ${S.sound ? 'on' : 'off'}`; b.setAttribute('aria-pressed', S.sound); tones(SND.word); },
    c: async () => { const t = $('code'); t.value = code(); t.select(); try { await navigator.clipboard.writeText(t.value); $('codemsg').textContent = 'Copied. Paste it somewhere safe, such as a note.'; } catch { $('codemsg').textContent = 'Copy the code above and keep it somewhere safe.'; } },
    r: b => {
      let d = null; try { d = clean(JSON.parse(atob($('code').value.trim()))); } catch {}
      if (!d) { $('codemsg').textContent = 'That code isn’t complete. Paste the whole code and try again.'; return; }
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap to replace'; $('codemsg').textContent = `This code has ${plural(Object.keys(d.stars).length, 'level')} won. It replaces the progress here.`; return; }
      S = d; save(); home(); shut();
    },
    e: b => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to erase everything'; return; } S = fresh(); save(); home(); shut(); },
  });
}
$('openset').onclick = settings;
$('back').onclick = () => location.replace('#home');
$('more').onclick = () => {
  const L = lvl();
  open(`<h2>Level ${G.n}</h2><p>${plural(G.bag.length, 'tile')} left in the bag. It’s ${G.turn ? foe().who + '’s' : 'your'} turn.</p>${goals(L, S.stars[G.n] || 0)}<div class="two"><button data-do="q">How to play</button><button data-do="x" class="main">Back to game</button></div>
${G.log.length ? `<h2 style="font-size:21px">Words so far</h2><ul class="log">${G.log.slice().reverse().map(m => `<li><span>${m.who ? foe().who : 'You'}: ${esc(m.w)}</span><b>${+m.s}</b></li>`).join('')}</ul>` : ''}`, { q: help });
};

// ---- Start
addEventListener('hashchange', show);
function boot(hot) {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { storeOK = false; }
  S = clean(hot?.v ? hot : d) || fresh();
  if (location.hash === '#play' && S.game) { home(); withWords(show); } else { show(); words().catch(() => {}); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(boot) : boot(hot?.data);
// When hosted as its own site: installable, and playable offline
if (window.top === window && window.isSecureContext && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
