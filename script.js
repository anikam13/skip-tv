// Skip landing page. No libraries. Elements marked data-animation in index.html are the places to develop further.
{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');

/* ---------- 1. The match goes from the phone to the TV ---------- */

// Where the TV's glass sits in room.jpg, in the picture's original pixels.
const ROOM = { w: 1536, h: 902, x: 386, y: 100, tw: 778, th: 379 };
const cast = $('cast'), stage = $('stage'), room = $('room'), screen = $('screen'), words = $('words'), hand = $('hand'), thumb = $('thumb');
let L = null;

const clamp = v => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const span = (p, a, b) => ease(clamp((p - a) / (b - a)));

function layout() {
  const W = stage.clientWidth, H = stage.clientHeight, tall = W / H < .85;
  stage.classList.toggle('tall', tall);
  // Room size at camera scale 1: covers a wide window; on a phone the TV fills the width instead.
  const iw = tall ? W * .92 * ROOM.w / ROOM.tw : Math.max(W, H * ROOM.w / ROOM.h);
  const k = iw / ROOM.w, tw = ROOM.tw * k, th = ROOM.th * k;
  const cap = f => H * f / th;                      // the scale at which the TV is this share of the height
  const s0 = tall ? 1 : Math.min(1.36, cap(.62)), s2 = tall ? 1 : Math.max(1, Math.min(1.5, cap(.68), W * .94 / tw));
  // Height of the TV's centre at a given scale. Never leaves a gap above the picture.
  const top = (ROOM.y + ROOM.th / 2) * k;
  const cy = (s, f) => tall ? H * f : Math.min(H * f, top * s);
  L = { W, H, tall, k, iw, tw, th, top, s0, s2, y0: cy(s0, .43), y1: cy(1, .36), y2: cy(s2, .42) };
  // On a phone: the TV near the top with the words on it, the buttons under it, then the phone.
  const spare = Math.max(0, H - 640);
  if (tall) { L.y0 = 78 + th / 2 + spare * .16; L.y1 = H * .36; L.y2 = H * .42; }

  room.style.width = iw * s2 + 'px'; room.style.height = iw * ROOM.h / ROOM.w * s2 + 'px';
  screen.style.width = tw * s2 + 'px'; screen.style.height = th * s2 + 'px';

  // Words start on the dark TV.
  if (tall) {
    words.style.cssText = `width:${W}px;height:${th}px;--h:${tw * .097}px;--gap:${40 + spare * .1}px`;
    L.low = Math.min(H * .87, L.y0 + th / 2 + 40 + spare * .1 + words.querySelector('.acts').offsetHeight + 34 + spare * .08);
  } else {
    words.style.cssText = `width:${tw * s0}px;height:${th * s0}px;--h:${tw * s0 * .084}px`;
  }

  const pw = tall ? Math.min(W * .66, H * .34) : Math.min(330, Math.max(210, H * .35));
  hand.style.width = pw + 'px'; hand.style.transform = 'none';
  thumb.style.height = thumb.clientWidth * th / tw + 'px';
  const a = hand.getBoundingClientRect(), b = thumb.getBoundingClientRect();
  L.pw = pw; L.ph = pw * 852 / 393; L.px = (W - pw) / 2;
  L.bx = b.left - a.left; L.by = b.top - a.top; L.bw = b.width;
  draw();
}

function draw() {
  if (!L) return;
  const r = cast.getBoundingClientRect();
  let p = clamp(-r.top / (cast.offsetHeight - L.H));
  if (still.matches) p = p < .2 ? 0 : p < .55 ? .3 : 1;      // reduced motion: three stills instead of a move

  const back = span(p, .02, .24), press = span(p, .3, .34) - span(p, .34, .38), fly = span(p, .37, .6), push = span(p, .6, .8), panel = span(p, .68, .86);

  // Camera
  const s = mix(mix(L.s0, 1, back), L.s2, push), cy = mix(mix(L.y0, L.y1, back), L.y2, push);
  const x = L.W / 2 - (ROOM.x + ROOM.tw / 2) * L.k * s, y = cy - L.top * s;
  room.style.transform = `translate(${x}px,${y}px) scale(${s / L.s2})`;
  $('dim').style.opacity = mix(mix(.3, .46, back), .08, fly);
  $('light').style.opacity = fly * (1 - push * .55);

  // Words
  const gone = span(p, .03, .17);
  words.style.opacity = 1 - gone;
  words.style.visibility = gone > .98 ? 'hidden' : 'visible';
  if (!L.tall) { const z = s / L.s0; words.style.transform = `translate(${L.W / 2 - L.tw * L.s0 / 2 * z}px,${cy - L.th * L.s0 / 2 * z}px) scale(${z})`; }
  else words.style.transform = `translateY(${cy - L.th / 2}px)`;

  // Phone
  const low = L.tall ? L.low : L.H * .845, high = L.tall ? L.H * .54 : Math.max(L.y1 + L.th / 2 + 18, L.H * .5);
  const py = mix(mix(low, high, back), L.H * 1.12, span(p, .62, .8));
  hand.style.transform = `translate(${L.px}px,${py}px)`;
  $('send').style.transform = `scale(${1 - press * .06})`;
  $('watch').style.opacity = 1 - span(p, .4, .45);
  $('remote').style.opacity = span(p, .45, .52);
  thumb.firstElementChild.style.opacity = p > .37 ? 0 : 1;

  // The match: from the phone's player to the TV's glass, on a slight arc
  const full = L.tw * s, from = L.bw / (L.tw * L.s2), to = s / L.s2, z = mix(from, to, fly);
  const fx = L.px + L.bx, fy = py + L.by, tx = L.W / 2 - full / 2, ty = cy - L.th * s / 2;
  screen.style.transform = `translate(${mix(fx, tx, fly)}px,${mix(fy, ty, fly) - Math.sin(fly * Math.PI) * L.H * .035}px) scale(${z})`;
  screen.style.opacity = p > .37 ? 1 : 0;
  screen.style.borderRadius = Math.sin(fly * Math.PI) * 26 + 'px';
  $('score').style.transform = `translateX(${(1 - panel) * 101}%)`;
  $('pic').style.transform = `translateX(${panel * -16}%)`;

  const end = span(p, .8, .92);
  $('after').style.opacity = end; $('after').style.transform = `translateY(${(1 - end) * 24}px)`;
}

let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } }, { passive: true });
new ResizeObserver(layout).observe(stage);
document.fonts.ready.then(layout);

/* ---------- 2. iPhone screens ---------- */

$('channels').innerHTML = [
  ['HS', '#ff8a3d,#d9471f', 'Hills v Harbour', 'Harbour Sports', 72], ['NN', '#6f7dff,#3437cc', 'The Evening Report', 'Night News', 38],
  ['CO', '#ff4f7a,#a8205a', 'Paper Tigers', 'Cinema One', 55], ['KB', '#ffc93d,#e5801a', 'Supper Club', 'Kitchen Bright', 20],
  ['WL', '#2fbf71,#147a45', 'Glasswing', 'Wild Life', 84], ['AV', '#c26bff,#7426cf', 'Late Set', 'Avenue Music', 47], ['MS', '#8d97ab,#3b4252', 'Tide Tables', 'Marine Station', 64]
].map(c => `<div class="chan"><i style="background:linear-gradient(160deg,${c[1]})">${c[0]}</i><b>${c[2]}</b><small>${c[3]}</small><u style="--v:${c[4]}%"></u></div>`).join('');

$('games').innerHTML = [
  ['HIL', 'Hills', 'Need 53', 'HAR', 'Harbour', '#4d5566', '#a86a12'], ['BAY', '52', 'Q2 8:40', 'ORC', '44', '#a8205a', '#3437cc', 1],
  ['SUM', 'Summit', '9:30 PM', 'DEL', 'Delta', '#147a45', '#7426cf'], ['FOX', 'Foxes', '10:00 PM', 'PIR', 'Piers', '#d9471f', '#3b4252']
].map(g => `<div class="game" style="background:linear-gradient(100deg,${g[5]}cc,#1b1c22 50%,${g[6]}cc)"><div>${g[0]}<b>${g[1]}</b></div><p>${g[2]}</p><div${g[7] ? ' class="lo"' : ''}>${g[3]}<b>${g[4]}</b></div></div>`).join('');

$('posters').innerHTML = ['paper-tigers', 'lamplighter', 'mango-season', 'night-market', 'orbit-nine', 'second-serve'].map(n => `<img src="assets/${n}.jpg" alt="" loading="lazy">`).join('');

const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const NAV = [['Home', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'], ['Live TV', '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 4l4 4 4-4"/>'], ['Movies & TV', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M16 3v18M4 9h4M4 15h4M16 9h4M16 15h4"/>'], ['Search', '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>']];
document.querySelectorAll('.nav').forEach(n => { n.innerHTML = NAV.map((t, i) => { const e = +n.dataset.on === i ? 'b' : 'span'; return `<${e}>${line(t[1])}${t[0].replace('&', '&amp;')}</${e}>`; }).join(''); });

/* ---------- 3. TV home screen: choose a coloured tile ---------- */

const poster = (n, f) => `<div class="card p${f ? ' f' : ''}"><img src="assets/${n}.jpg" alt=""></div>`;
const G = c => ({ // Skip's own tile symbols (base/app/js/home.js, tools/build-ui.js); c is the detail colour
  search: '<circle cx="52" cy="44" r="27" fill="none" stroke="#fff" stroke-width="11"/><path d="M72 64L94 86" stroke="#fff" stroke-width="13" stroke-linecap="round"/>',
  tv: `<path d="M60 30L44 12M60 30L78 14" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="16" y="30" width="88" height="58" rx="12" fill="#fff"/><rect x="26" y="40" width="68" height="38" rx="6" fill="${c}"/>`,
  sports: `<circle cx="60" cy="50" r="38" fill="#fff"/><path d="M60 12v76M22 50h76M34 22a42 42 0 0 1 0 56M86 22a42 42 0 0 0 0 56" fill="none" stroke="${c}" stroke-width="5"/>`,
  movies: `<path d="M16 36L100 22L97 8L13 22Z" fill="#fff"/><path d="M33 19l8 12M55 15l8 12M77 12l8 12" stroke="${c}" stroke-width="7"/><rect x="16" y="42" width="88" height="48" rx="8" fill="#fff"/><path d="M16 58h88" stroke="${c}" stroke-width="5"/>`,
  series: `<path d="M38 12h44M26 24h68" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="14" y="34" width="92" height="56" rx="10" fill="#fff"/><path d="M52 50L74 62L52 74Z" fill="${c}"/>`,
  music: '<path d="M40 25L100 11V70H92V26.9L48 37.1V82H40Z" fill="#fff"/><ellipse cx="33" cy="82" rx="15" ry="11" fill="#fff"/><ellipse cx="85" cy="70" rx="15" ry="11" fill="#fff"/>',
  games: `<path d="M30 30h60a22 22 0 0 1 21 28l-6 20a12 12 0 0 1-20 4l-9-10H44l-9 10a12 12 0 0 1-20-4l-6-20a22 22 0 0 1 21-28z" fill="#fff"/><path d="M36 44v16M28 52h16" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="80" cy="46" r="5" fill="${c}"/><circle cx="90" cy="58" r="5" fill="${c}"/>`,
  settings: `<path d="M50.8 20.4L53.2 10.6L66.8 10.6L69.2 20.4L74.5 22.6L83.1 17.3L92.7 26.9L87.4 35.5L89.6 40.8L99.4 43.2L99.4 56.8L89.6 59.2L87.4 64.5L92.7 73.1L83.1 82.7L74.5 77.4L69.2 79.6L66.8 89.4L53.2 89.4L50.8 79.6L45.5 77.4L36.9 82.7L27.3 73.1L32.6 64.5L30.4 59.2L20.6 56.8L20.6 43.2L30.4 40.8L32.6 35.5L27.3 26.9L36.9 17.3L45.5 22.6Z" fill="#fff"/><circle cx="60" cy="50" r="13" fill="${c}"/>`
});
const TILES = [
  { k: 'search', a: '#8d97ab', b: '#3b4252' },
  { k: 'tv', n: 'Live TV', a: '#2fbf71', b: '#147a45', pic: 'cricket', h: 'Hills v Harbour', t: ['Live', 'Harbour Sports'],
    c: '<div class="card f"><small>Harbour Sports</small><b>Hills v Harbour</b><small>1 h 10 min left</small></div><div class="card"><small>Night News</small><b>The Evening Report</b><small>18 min left</small></div><div class="card"><small>Cinema One</small><b>Paper Tigers</b><small>52 min left</small></div>' },
  { k: 'sports', n: 'Sports', a: '#ff8a3d', b: '#d9471f', pic: 'basketball-wide', h: 'Lakeside at Metro', t: ['Live', 'Q3 4:12'],
    c: '<div class="card f"><table><tr><th><th>Q1<th>Q2<th>Q3<th>T<tr><td>Metro<td>24<td>31<td>22<td>77<tr><td>Lakeside<td>28<td>22<td>24<td>74</table><small>Adeyemi 26 PTS, 8 REB</small></div><div class="card"><small>Cricket</small><b>Hills v Harbour</b><small>Need 53, 187/4</small></div><div class="card"><small>9:30 PM</small><b>Summit v Delta</b><small>Basketball</small></div>' },
  { k: 'movies', n: 'Movies', a: '#ff4f7a', b: '#a8205a', pic: 'northbound-wide', h: 'Northbound', t: ['2026', '1 h 52 min', 'Thriller'],
    c: ['northbound', 'paper-tigers', 'mango-season', 'salt-road', 'glasswing', 'second-serve', 'low-tide'].map((n, i) => poster(n, !i)).join('') },
  { k: 'series', n: 'TV Series', a: '#6f7dff', b: '#3437cc', pic: 'lamplighter-wide', h: 'The Lamplighter', t: ['Season 2', 'Episode 4', '38 min left'],
    c: ['lamplighter', 'night-market', 'deep-field', 'monsoon-house', 'orbit-nine', 'low-tide', 'glasswing'].map((n, i) => poster(n, !i)).join('') },
  { k: 'music', a: '#c26bff', b: '#7426cf' }, { k: 'games', a: '#ffc93d', b: '#e5801a' }, { k: 'settings', a: '#8d97ab', b: '#3b4252' }
];
const live = TILES.filter(t => t.n), dock = $('dock');
dock.innerHTML = TILES.map(t => {
  const st = `style="background:linear-gradient(160deg,${t.a},${t.b})"`, g = `<svg viewBox="0 0 120 100" aria-hidden="true">${G(t.b)[t.k]}</svg>`;
  return t.n ? `<button class="tile" type="button" id="tile-${t.k}" data-k="${t.k}" aria-label="${t.n}" aria-pressed="false" ${st}>${g}</button>` : `<span class="tile" aria-hidden="true" ${st}>${g}</span>`;
}).join('') + '<span class="lab" id="lab"></span>';
$('tints').innerHTML = live.map(t => `<i data-k="${t.k}" style="background:radial-gradient(80% 62% at 12% 100%,${t.a}a6,${t.b}5c 42%,transparent 76%)"></i>`).join('');
$('backs').innerHTML = live.map(t => `<div data-k="${t.k}" style="background-image:url(assets/${t.pic}.jpg)"></div>`).join('');

function choose(k, quiet) {
  const t = live.find(x => x.k === k);
  document.querySelectorAll('#tints i,#backs div').forEach(e => e.classList.toggle('on', e.dataset.k === k));
  dock.querySelectorAll('button').forEach(b => {
    const on = b.dataset.k === k, d = TILES.find(x => x.k === b.dataset.k);
    b.setAttribute('aria-pressed', on);
    // Focused tile: white with the symbol in the destination's darker colour
    let g = G(on ? '#f5f5f2' : d.b)[d.k]; if (on) g = g.replaceAll('#fff"', d.b + '"');
    b.firstElementChild.innerHTML = g;
  });
  $('lab').textContent = t.n;
  const f = $('feature');
  f.classList.remove('swap');
  f.innerHTML = `<h3>${t.h}</h3><div class="t">${t.t.map(x => `<span>${x}</span>`).join('')}</div><div class="cards">${t.c}</div>`;
  if (!quiet) { void f.offsetWidth; f.classList.add('swap'); }
}
dock.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.k); });
dock.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
  const n = live[live.findIndex(t => t.k === document.activeElement.dataset.k) + d];
  if (n) { e.preventDefault(); $('tile-' + n.k).focus(); choose(n.k); }
});
choose('movies', true);

/* ---------- Entrances: once each ---------- */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .08, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.rise,.trio-phones').forEach(e => seen.observe(e));
}
