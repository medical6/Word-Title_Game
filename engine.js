// Letter Quilt rules: word list, scoring, move finding and the computer player. No page code here.
(function (root) {
'use strict';

const VALUES = {A:1,B:3,C:3,D:2,E:1,F:4,G:3,H:3,I:1,J:9,K:5,L:2,M:3,N:1,O:1,P:3,Q:12,R:1,S:1,T:1,U:2,V:5,W:4,X:8,Y:4,Z:10,'?':0};
const RACK = 7, FULL_RACK = 40;

// Boards are drawn from one corner's worth of [rowsFromCentre, colsFromCentre] and mirrored eight ways.
const BOARDS = {
  11: { bag: {E:6,A:5,I:4,O:4,T:3,R:3,N:3,S:3,L:2,D:2,U:2,G:2,M:1,H:1,P:1,B:1,C:1,Y:1,W:1,F:1,K:1,V:1,J:1,X:1,Q:1,Z:1,'?':2},
    '3W': [[4,4]], '2W': [[2,2],[5,1]], '3L': [[3,0],[5,3]], '2L': [[3,2],[5,5]] },
  13: { bag: {E:9,A:7,I:6,O:6,T:4,R:4,N:4,S:4,L:3,D:3,U:3,G:2,M:2,H:2,P:2,B:2,C:2,Y:2,W:1,F:2,K:1,V:1,J:1,X:1,Q:1,Z:1,'?':2},
    '3W': [[5,5],[6,0]], '2W': [[3,3],[6,3],[4,0]], '3L': [[4,2],[6,5]], '2L': [[1,1],[2,0],[5,1]] },
};

function layout(N) {
  const m = (N - 1) / 2, g = Array(N * N).fill('');
  for (const k of ['2L', '3L', '2W', '3W'])
    for (const [a, b] of BOARDS[N][k])
      for (const [y, x] of [[a, b], [b, a]])
        for (const sy of [-1, 1]) for (const sx of [-1, 1]) g[(m + sy * y) * N + m + sx * x] = k;
  g[m * N + m] = 'C';
  return g;
}
const layouts = { 11: layout(11), 13: layout(13) };

// ---- Word list as a trie. Each line is a word plus an optional familiarity digit:
// 1 very common ... 3 known, none = unusual, 5 = allowed for the player but never played or hinted by the computer.
let kid, sib, let_, term, count;
function loadWords(text) {
  const cap = 600000;
  kid = new Int32Array(cap); sib = new Int32Array(cap); let_ = new Uint8Array(cap); term = new Uint8Array(cap);
  count = 1;
  const path = [0], last = [0];   // node and last child at each depth
  let prev = '', words = 0;
  for (const line of text.split('\n')) {
    if (!line) continue;
    const d = line.charCodeAt(line.length - 1), t = d < 58 ? d - 48 : 4, w = d < 58 ? line.slice(0, -1) : line;
    let i = 0; while (i < prev.length && i < w.length && prev[i] === w[i]) i++;
    for (; i < w.length; i++) {
      const n = count++;
      let_[n] = w.charCodeAt(i) - 97;
      if (last[i]) sib[last[i]] = n; else kid[path[i]] = n;
      last[i] = n; path[i + 1] = n; last[i + 1] = 0;
    }
    term[path[w.length]] = t; prev = w; words++;
  }
  return words;
}
function tier(word) {            // 0 = not a word
  let n = 0;
  for (let i = 0; i < word.length; i++) {
    const c = word.charCodeAt(i) - 65;
    for (n = kid[n]; n && let_[n] !== c; n = sib[n]);
    if (!n) return 0;
  }
  return term[n];
}

// ---- Board: array of N*N, null or {l: letter, b: true if a blank tile}
const val = t => t.b ? 0 : VALUES[t.l];

// Checks and scores tiles put down this turn. put = [{i, l, b}]
function evaluate(N, board, put) {
  if (!put.length) return { ok: false, why: '' };
  const L = layouts[N], c = (N * N - 1) / 2, now = new Map(put.map(p => [p.i, p]));
  const at = i => now.get(i) || board[i];
  const rows = new Set(put.map(p => (p.i / N) | 0)), cols = new Set(put.map(p => p.i % N));
  if (rows.size > 1 && cols.size > 1) return { ok: false, why: 'Keep your tiles in one row or column.' };
  const run = (i, step) => {     // the full word through square i, or null if it is one letter long
    const edge = j => step === 1 ? j % N : (j / N) | 0;
    while (edge(i) > 0 && at(i - step)) i -= step;
    const cells = [i];
    while (edge(i) < N - 1 && at(i + step)) cells.push(i += step);
    return cells.length > 1 ? cells : null;
  };
  const empty = !board.some(Boolean);
  let step = rows.size === 1 && cols.size > 1 ? 1 : cols.size === 1 && rows.size > 1 ? N : 0;
  if (!step) step = run(put[0].i, 1) ? 1 : N;
  const main = run(put[0].i, step);
  if (!main) return { ok: false, why: empty ? 'The first word needs at least two letters.' : 'Join your tiles to a word on the board.' };
  if (put.some(p => !main.includes(p.i))) return { ok: false, why: 'Your tiles need to be side by side, with no gaps.' };
  if (empty ? !now.has(c) : false) return { ok: false, why: 'The first word goes across the star in the middle.' };
  const runs = [main];
  for (const p of put) { const r = run(p.i, step === 1 ? N : 1); if (r) runs.push(r); }
  if (!empty && runs.length === 1 && main.length === put.length) return { ok: false, why: 'Join your tiles to a word on the board.' };
  let score = 0;
  const words = runs.map(cells => {
    let s = 0, mul = 1, w = '';
    for (const i of cells) {
      const t = at(i); let v = val(t); w += t.l;
      if (now.has(i)) { const b = L[i]; if (b === '2L') v *= 2; else if (b === '3L') v *= 3; else if (b === '2W') mul *= 2; else if (b === '3W') mul *= 3; }
      s += v;
    }
    score += s * mul;
    return { w, cells, score: s * mul };
  });
  if (put.length === RACK) score += FULL_RACK;
  const bad = words.filter(w => !tier(w.w)).map(w => w.w);
  return bad.length ? { ok: false, why: bad.join(' and ') + (bad.length > 1 ? ' aren’t' : ' isn’t') + ' in the word list.', bad, words, score }
    : { ok: true, words, score, full: put.length === RACK, bonus: put.map(p => L[p.i]).filter(Boolean) };
}

// Every legal play for a rack, using main words up to a familiarity tier.
function moves(N, board, rack, maxTier) {
  const L = layouts[N], out = [], empty = !board.some(Boolean), mid = (N - 1) / 2;
  const have = new Int8Array(27);
  for (const t of rack) have[t === '?' ? 26 : t.charCodeAt(0) - 65]++;
  for (let dir = 0; dir < 2; dir++) {
    const id = dir ? (r, k) => k * N + r : (r, k) => r * N + k;   // r = line, k = place along it
    for (let r = 0; r < N; r++) {
      const line = [], cross = [], anchor = [];
      let any = false;
      for (let k = 0; k < N; k++) {
        const t = board[id(r, k)];
        line.push(t);
        let c = null, a = empty && r === mid && k === mid;
        if (!t) {
          let up = '', down = '', s = 0;
          for (let q = r - 1; q >= 0 && board[id(q, k)]; q--) { const x = board[id(q, k)]; up = x.l + up; s += val(x); }
          for (let q = r + 1; q < N && board[id(q, k)]; q++) { const x = board[id(q, k)]; down += x.l; s += val(x); }
          if (up || down) {
            a = true; let mask = 0;
            for (let z = 0; z < 26; z++) { const w = tier(up + String.fromCharCode(65 + z) + down); if (w && w < 5) mask |= 1 << z; }
            c = { mask, s };
          }
          if ((k && board[id(r, k - 1)]) || (k < N - 1 && board[id(r, k + 1)])) a = true;
        }
        cross.push(c); anchor.push(a); any = any || a;
      }
      if (!any) continue;
      const put = [];
      const walk = (k, node, sum, mul, side, hit, word) => {
        if ((k === N || !line[k]) && hit && put.length && word.length > 1) {
          const t = term[node];
          if (t && t <= maxTier) out.push({ word, tier: t, score: sum * mul + side + (put.length === RACK ? FULL_RACK : 0), put: put.map(p => ({ ...p })) });
        }
        if (k === N) return;
        if (line[k]) {
          const c = line[k].l.charCodeAt(0) - 65;
          for (let n = kid[node]; n; n = sib[n]) if (let_[n] === c) { walk(k + 1, n, sum + val(line[k]), mul, side, hit, word + line[k].l); break; }
          return;
        }
        if (put.length === rack.length) return;
        const b = L[id(r, k)], lm = b === '2L' ? 2 : b === '3L' ? 3 : 1, wm = b === '2W' ? 2 : b === '3W' ? 3 : 1, x = cross[k];
        for (let n = kid[node]; n; n = sib[n]) {
          const c = let_[n];
          if (x && !(x.mask >> c & 1)) continue;
          const ch = String.fromCharCode(65 + c);
          for (const s of [c, 26]) {
            if (!have[s]) continue;
            const v = s === 26 ? 0 : VALUES[ch] * lm;
            have[s]--; put.push({ i: id(r, k), l: ch, b: s === 26 });
            walk(k + 1, n, sum + v, mul * wm, side + (x ? (x.s + v) * wm : 0), hit || anchor[k], word + ch);
            put.pop(); have[s]++;
          }
        }
      };
      for (let s = 0; s < N; s++) {
        if (s && line[s - 1]) continue;
        let gap = 0, ok = false;
        for (let k = s; k < N && gap <= rack.length; k++) { if (anchor[k] && gap < rack.length) { ok = true; break; } if (!line[k]) gap++; }
        if (ok) walk(s, 0, 0, 1, 0, false, '');
      }
    }
  }
  return out;
}

// Computer's choice. skill: {tier, aim 0..1 (share of the best score it aims for), cap}
function choose(N, board, rack, skill, rnd = Math.random) {
  const all = moves(N, board, rack, skill.tier);
  if (!all.length) return null;
  const worth = m => m.score - (skill.aim > .8 && m.put.some(p => p.b) && m.score < 32 ? 12 : 0);
  all.sort((a, b) => worth(b) - worth(a));
  if (skill.aim >= 1) return all[0];
  const goal = Math.min(skill.cap || 999, worth(all[0]) * Math.min(1, skill.aim + (rnd() - .5) * .25));
  const near = all.map(m => [Math.abs(worth(m) - goal) + (m.word.length < 3 ? 2 : 0) + rnd(), m]).sort((a, b) => a[0] - b[0]);
  return near[0][1];
}

function newBag(N, rnd = Math.random) {
  const b = [];
  for (const [l, n] of Object.entries(BOARDS[N].bag)) for (let i = 0; i < n; i++) b.push(l);
  for (let i = b.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
// Draws up to seven; gently swaps out racks with no vowels or no consonants while there is choice in the bag.
function draw(bag, rack) {
  const V = /[AEIOU?]/;
  while (rack.length < RACK && bag.length) {
    let k = bag.length - 1;
    if (rack.length === RACK - 1 && bag.length > 6) {
      const v = rack.filter(l => V.test(l)).length;
      if (v < 2 || v === rack.length) for (let j = k; j >= 0; j--) if (V.test(bag[j]) === (v < 2)) { k = j; break; }
    }
    rack.push(bag.splice(k, 1)[0]);
  }
  return rack;
}

// ---- The 24 levels, six for each difficulty
const TIERS = [
  { id: 'easy', name: 'Easy', who: 'Pip', kind: 'mouse', blurb: 'Pip the mouse plays short, everyday words.' },
  { id: 'medium', name: 'Medium', who: 'Tess', kind: 'cat', blurb: 'Tess the cat knows more words and likes the bonus squares.' },
  { id: 'hard', name: 'Hard', who: 'Otis', kind: 'owl', blurb: 'Otis the owl plays on the big board and rarely misses.' },
  { id: 'expert', name: 'Expert', who: 'Red', kind: 'fox', blurb: 'Red the fox knows the unusual words too.' },
];
const SK = [
  [1,.3,10],[1,.36,12],[1,.42,14],[1,.48,16],[1,.54,18],[1,.6,20],
  [2,.4,16],[2,.44,18],[2,.48,20],[2,.52,22],[2,.56,24],[2,.6,26],
  [3,.46,22],[3,.5,24],[3,.54,27],[3,.58,30],[3,.62,34],[3,.68,38],
  [4,.6,34],[4,.66,38],[4,.72,44],[4,.8,52],[4,.9,0],[4,1,0]];
const EXTRA = [['len',4],['word',12],['margin',10],['len',5],['word',18],['nohint'],
  ['len',5],['word',22],['bonus',4],['margin',20],['rare'],['nohint'],
  ['len',6],['word',28],['bonus',6],['rare'],['margin',25],['nohint'],
  ['word',30],['len',6],['rare'],['bonus',7],['margin',15],['len',7]];
const SCORES = [100,110,120,130,140,150, 130,140,145,150,160,170, 200,210,220,230,240,250, 230,240,250,260,275,290];
const LEVELS = SK.map(([t, aim, cap], i) => ({ n: i + 1, t: (i / 6) | 0, size: i < 12 ? 11 : 13, skill: { tier: t, aim, cap }, score: SCORES[i], extra: EXTRA[i], hints: [5, 4, 3, 2][(i / 6) | 0] }));

root.LQ = { VALUES, RACK, FULL_RACK, layouts, loadWords, tier, evaluate, moves, choose, newBag, draw, TIERS, LEVELS };
})(typeof window === 'undefined' ? globalThis : window);
