// Drawings: quilt blocks, animal faces and trophies, all as SVG text.
(function () {
'use strict';
// Each quilt block is a grid. '.' cloth, A/B whole patches, 1-4 half patches in colour A (corner filled:
// 1 top-left, 2 top-right, 3 bottom-right, 4 bottom-left), 5-8 the same in B, h/v hourglasses in A, H/V in B.
const cabin = Array.from({ length: 49 }, (_, i) => { const r = (i / 7) | 0, c = i % 7, k = Math.min(r, c, 6 - r, 6 - c); return k === 3 ? 'B' : r + c < 6 ? (k % 2 ? '.' : 'A') : (k % 2 ? 'A' : 'B'); }).join('');
const BLOCKS = [
  ['Nine Patch', 'A.A.B.A.A'], ['Pinwheel', '4132'], ['Shoo Fly', '3.4.A.2.1'], ['Checkerboard', 'A.B..A.BB.A..B.A'], ['Friendship Star', '.3.2A4.1.'], ['Diamond', '3421'],
  ['Flying Geese', '3434787834347878'], ['Broken Dishes', '4185327685417632'], ['Hourglass', 'hVhVhVhVh'], ['Rail Fence', 'AAAA.B...A.BBBBA.BA.BAAAA.B...A.BBBB'], ['Bow Ties', 'hHHh'], ['Mountains', '3434AAAA7878BBBB'],
  ['Ohio Star', '.h.vAv.h.'], ['Stairway', 'A..BBA...BA...BA'], ['Windmill', '4BA1A41BB32A3AB2'], ['Courtyard', 'AAAAAA...AA.B.AA...AAAAAA'], ['Diamonds', '3478216578346521'], ['Crossroads', 'A.B.A.A.A.B.A.B.A.A.A.B.A'],
  ['Sawtooth Star', '.43.2BB13BB4.12.'], ['Snow Star', '5h6vAv8h7'], ['Evening Star', '.43.28513764.12.'], ['Log Cabin', cabin], ['Medallion', '3AAA4A5B6AABABAA8B7A2AAA1'], ['Grand Star', 'BhAhBvABAvABABAvABAvBhAhB'],
];
const FABRICS = [['#e2433f', '#1f8a8a', '#fff1d6'], ['#2b62b8', '#f2a900', '#eaf3ff'], ['#c2367f', '#3f7f3a', '#ffeaf3'], ['#e8730c', '#6a3fa0', '#fff3e0'], ['#0f7f78', '#e2433f', '#e6f7f4'], ['#7a2f86', '#f2a900', '#f7ecff']];
const TRI = { 1: '0 0 1 0 0 1', 2: '0 0 1 0 1 1', 3: '1 0 1 1 0 1', 4: '0 0 0 1 1 1' };
function block(n) {
  const [name, g] = BLOCKS[n], s = Math.sqrt(g.length), [A, B, bg] = FABRICS[(n * 5 + ((n / 6) | 0)) % 6];
  let o = '';
  [...g].forEach((c, i) => {
    if (c === '.') return;
    const x = i % s, y = (i / s) | 0, up = c.toUpperCase();
    let pts, f = /[A1234hv]/.test(c) ? A : B;
    if (c === 'A' || c === 'B') pts = ['0 0 1 0 1 1 0 1'];
    else if (up === 'H') pts = ['0 0 .5 .5 0 1', '1 0 .5 .5 1 1'];
    else if (up === 'V') pts = ['0 0 .5 .5 1 0', '0 1 .5 .5 1 1'];
    else pts = [TRI[c > 4 ? c - 4 : c]];
    for (const p of pts) o += `<polygon fill="${f}" stroke="${f}" stroke-width=".015" points="${p.split(' ').map((v, k) => +v + (k % 2 ? y : x)).join(' ')}"/>`;
  });
  const d = s * .05;
  return `<svg viewBox="0 0 ${s} ${s}" role="img" aria-label="${name}"><rect width="${s}" height="${s}" fill="${bg}"/>${o}<rect x="${d}" y="${d}" width="${s - 2 * d}" height="${s - 2 * d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${s * .014}" stroke-dasharray="${s * .045} ${s * .03}"/></svg>`;
}

const eyes = (y, r = 3.2, dx = 10) => `<circle cx="${32 - dx}" cy="${y}" r="${r}" fill="#2a1430"/><circle cx="${32 + dx}" cy="${y}" r="${r}" fill="#2a1430"/><circle cx="${33 - dx}" cy="${y - 1}" r="1" fill="#fff"/><circle cx="${33 + dx}" cy="${y - 1}" r="1" fill="#fff"/>`;
const FACES = {
  mouse: `<circle cx="14" cy="19" r="12" fill="#9aa3b5"/><circle cx="50" cy="19" r="12" fill="#9aa3b5"/><circle cx="14" cy="19" r="7" fill="#f5b5c4"/><circle cx="50" cy="19" r="7" fill="#f5b5c4"/><ellipse cx="32" cy="38" rx="20" ry="19" fill="#b9c1d0"/><path d="M12 38a20 19 0 0 0 40 0q-20 12-40 0" fill="#a3acbe"/>${eyes(35)}<circle cx="32" cy="45" r="3.4" fill="#e2607d"/>`,
  cat: `<path d="M10 8l18 13H12zM54 8L36 21h16z" fill="#e8730c"/><path d="M14 14l9 7h-8zM50 14l-9 7h8z" fill="#ffc9b0"/><ellipse cx="32" cy="37" rx="23" ry="20" fill="#f58a2a"/><path d="M29 17h6l-3 10zM20 19l5 0-1 7zM44 19l-5 0 1 7z" fill="#c95a05"/><ellipse cx="32" cy="46" rx="11" ry="8" fill="#ffe7d0"/>${eyes(35)}<path d="M28.500 42h7L32 46z" fill="#d8456a"/><path d="M4 41l12 2M4 49l12-2M60 41l-12 2M60 49l-12-2" stroke="#fff" stroke-width="1.500"/>`,
  owl: `<path d="M10 8q10 2 22 8 12-6 22-8l-2 22H12z" fill="#7a5a3a"/><ellipse cx="32" cy="38" rx="23" ry="22" fill="#94703f"/><path d="M17 46q15 14 30 0-3 13-15 14-12-1-15-14" fill="#e9cfa0"/><circle cx="22" cy="31" r="11" fill="#fff3d6"/><circle cx="42" cy="31" r="11" fill="#fff3d6"/>${eyes(31, 5)}<path d="M28 38h8l-4 8z" fill="#f2a900"/>`,
  fox: `<path d="M8 6l20 14-16 12zM56 6L36 20l16 12z" fill="#d9481c"/><path d="M13 13l9 7-8 6zM51 13l-9 7 8 6z" fill="#3b1c22"/><path d="M8 30q24-22 48 0-4 20-24 29Q12 50 8 30" fill="#ee5f2b"/><path d="M8 30q14 2 24 29Q12 50 8 30M56 30q-14 2-24 29 20-9 24-29" fill="#fff4ea"/>${eyes(36, 3, 9)}<circle cx="32" cy="56" r="4" fill="#2a1430"/>`,
  you: `<circle cx="32" cy="32" r="26" fill="#1f8a8a"/><path d="M14 50 50 14" stroke="#fff" stroke-width="4" stroke-linecap="round"/><ellipse cx="46.500" cy="17.500" rx="2" ry="4.500" transform="rotate(45 46.500 17.500)" fill="#1f8a8a"/><path d="M48 16q10 14-4 18t-10 12 12 6" fill="none" stroke="#ffd43b" stroke-width="3" stroke-linecap="round"/>`,
};
const face = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${FACES[k]}</svg>`;

// glyph is a short text shown on the trophy
function trophy(kind, colour, glyph, won) {
  const c = won ? colour : 'var(--off)', d = won ? 'rgba(0,0,0,.22)' : 'transparent', ink = won ? '#fff' : 'var(--offink)';
  const t = y => `<text x="32" y="${y}" text-anchor="middle" font-size="${glyph.length > 2 ? 12 : 16}" font-weight="700" fill="${ink}">${glyph}</text>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">` + (kind === 'cup'
    ? `<path d="M16 12H6q0 18 14 20M48 12h10q0 18-14 20" fill="none" stroke="${c}" stroke-width="4"/><path d="M14 6h36v14q0 20-18 22Q14 40 14 20z" fill="${c}"/><path d="M38 6h12v14q0 20-18 22 8-10 6-36" fill="${d}"/><path d="M28 40h8v9h-8zM18 49h28v9H18z" fill="${c}"/><path d="M18 54h28v4H18z" fill="${d}"/>${t(27)}`
    : `<path d="M20 36l-6 24 10-5 6 7 2-20zM44 36l6 24-10-5-6 7-2-20z" fill="${c}"/><path d="M44 36l6 24-10-5-6 7-2-20z" fill="${d}"/><g fill="${c}">${Array.from({ length: 12 }, (_, i) => `<circle cx="${32 + 17 * Math.cos(i * Math.PI / 6)}" cy="${24 + 17 * Math.sin(i * Math.PI / 6)}" r="6"/>`).join('')}<circle cx="32" cy="24" r="17"/></g><circle cx="32" cy="24" r="14" fill="${d}"/>${t(29.5)}`) + '</svg>';
}
const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.700 7.300.8-5.400 4.900 1.500 7.200L12 18l-6.400 3.600 1.500-7.200L1.700 9.500 9 8.700z"/></svg>`;
window.ART = { block, blockName: n => BLOCKS[n][0], face, trophy, star };
})();
