// Köşe dolabın çizimleri: kolların yan yana ön görünüşü ve ölçülü plan. Parçalar kur(p) listesinden gelir, köşe ölçüleri kose.js'tedir
import { kur, cm } from './mobilya.js';
import { yerler } from './dolap.js';
import { gorunus, izdusum } from './cizim.js';
import { konum, plana, acikAlan, korAlan } from './kose.js';

const y1 = v => Math.round(v * 10) / 10, yaz = v => cm(Math.round(v)), ince = 'vector-effect:non-scaling-stroke';
const yazi = (x, y, t, fs, renk, o = {}) => `<text transform="translate(${y1(x)} ${y1(y)})${o.dik ? ' rotate(-90)' : ''}" text-anchor="${o.yer || 'middle'}" style="font-size:${y1(fs)}px;font-weight:600;fill:${renk};stroke:${o.zemin || 'none'};stroke-width:${o.zemin ? y1(fs * 0.25) : 0};paint-order:stroke">${t}</text>`;
const sira = (p, k) => { const [a, b, c] = k.kollar, l = c ? [a, c, b] : [a, b]; return p.kosede.yon === 'sag' ? l : l.reverse(); }; // odanın içinden bakınca soldan sağa
// Köşe biriminin sınırı, parçalarından
export const birimSinir = (q, yz) => { const n = q.k.parcalar.flatMap(s => izdusum(s, yz).yol); return { x0: Math.min(...n.map(a => a[0])), x1: Math.max(...n.map(a => a[0])), y0: yz === 'ust' ? Math.min(...n.map(a => a[1])) : 0, y1: Math.max(...n.map(a => a[1])) }; };

export function koseGorunus(p, yz, o) {
  if (yz === 'ust') return planCiz(p, o);
  const k = kur(p), l = (yz === 'on' ? sira(p, k) : k.kollar.filter(q => q.no)).map(q => ({ q, r: gorunus(q.p, yz, { ...o, _k: q.k, _b: q.no ? null : birimSinir(q, yz) }) }));
  const boy = Math.max(...l.map(a => -a.r.kutu[1])), alt = Math.max(...l.map(a => a.r.kutu[1] + a.r.kutu[3])), bas = o.olcu ? boy * 0.09 : 0, ara = o.olcu ? boy * 0.03 : 0; let x = 0, ic = '';
  for (const { q, r } of l) { ic += `<g transform="translate(${y1(x - r.kutu[0])} 0)">${r.tam}${o.olcu ? yazi(r.kutu[0] + r.kutu[2] / 2, -boy - bas * 0.3, q.no ? `${q.no}. kol, ${yz === 'on' ? 'önden' : 'yandan'}` : 'Köşe L raflar', boy * 0.04, o.metin) : ''}</g>`; x += r.kutu[2] + ara; }
  const kutu = [0, -boy - bas, x - ara, boy + bas + alt].map(y1);
  return { ic, kutu, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kutu.join(' ')}" role="img" aria-label="${yz === 'on' ? 'Önden' : 'Yandan'} görünüş, iki kol">${ic}</svg>` };
}

// Ölçülü plan: duvarlar, iki kol, kör alan (taralı), dolgu, kapakların açılma yayları. o.kucuk: yalnız ana ölçüler
function planCiz(p, o) {
  const K = p.kosede, k = kur(p), kn = konum(p), s = kn.s, kor = korAlan(p), x0 = -s * p.g / 2, X = kn.xc, z0 = -p.d / 2, z1 = z0 + kn.duvar2, px = Math.max(kn.duvar1, kn.duvar2) / 100, fs = px * (o.kucuk ? 4.6 : 2.6), cs = `fill:none;stroke:${o.metin};stroke-width:1;${ince}`; let h = '';
  const cizgi = (v, ek = '') => `<path d="${v}" style="${cs}${ek}"/>`, yol = (l, kapa = true) => 'M' + l.map(q => `${y1(q[0])} ${y1(q[1])}`).join('L') + (kapa ? 'Z' : '');
  // duvarlar: içleri taralı kalın çizgi yerine dolu şerit
  h += `<path d="${yol([[x0 - s * px * 4, z0 - px], [X + s * px, z0 - px], [X + s * px, z1 + px * 4], [X + s * px * 3, z1 + px * 4], [X + s * px * 3, z0 - px * 3], [x0 - s * px * 4, z0 - px * 3]])}" style="fill:${o.metin};fill-opacity:.28;stroke:none"/>`;
  for (const q of k.kollar) for (const { s: t, yol: l, acik } of q.k.parcalar.filter(t => (o.kulp || t.ad !== 'kulp') && !(o.kucuk && t.sus)).map(t => ({ s: t, ...izdusum(t, 'ust') })).sort((a, b) => a.z - b.z)) h += `<path d="${yol(l.map(a => plana(p, q.no, a[0], -a[1])), !acik)}" style="fill:${acik ? 'none' : t.ad === 'kulp' ? o.cizgi : o.dolgu};stroke:${o.cizgi};stroke-width:${t.sus ? 0.6 : 1.2};${ince}"/>`;
  for (const q of k.kollar.filter(q => q.no)) for (const r of yerler(q.p).slice(0, -1)) { const x = r.x + r.w / 2 + 9; h += cizgi(yol([plana(p, q.no, x, -q.p.d / 2), plana(p, q.no, x, r.d - q.p.d / 2)], false), ';stroke-dasharray:3 3;opacity:.6'); } // üst tablanın altındaki dikmeler
  if (kor) { // kör alan: 45 derece tarama
    const c = yerler(p), d = (s > 0 ? c.at(-1) : c[0]).d, a = s * (p.g / 2 - kor.en), [u0, u1] = [Math.min(a, X), Math.max(a, X)], w = u1 - u0, ad = px * 3; let t = '';
    for (let i = ad; i < w + d; i += ad) { const a0 = Math.max(0, i - d), a1 = Math.min(w, i); t += `M${y1(u0 + a0)} ${y1(z0 + i - a0)}L${y1(u0 + a1)} ${y1(z0 + i - a1)}`; }
    h += `<g class="kor-tarama"><path d="M${y1(u0)} ${y1(z0)}H${y1(u1)}V${y1(z0 + d)}H${y1(u0)}Z${t}" style="fill:none;stroke:#a81f12;stroke-width:1;${ince}"/>${yazi((u0 + u1) / 2, z0 + d / 2 + fs * 0.35, 'kör alan', fs, '#a81f12', { zemin: o.dolgu })}</g>`;
  }
  if (!o.kucuk) for (const q of k.kollar) { const gor = new Set(); for (const g of Object.values(q.k.gruplar)) { // açılma yayı ve çekmece boyu; üst üste gelenler bir kez
    const a = acikAlan(p, q, g); if (!a || g.ic) continue; let v;
    if (g.tip === 'kapak') { const A = g.yon * (g.aci || 1.75), w = -g.yon * g.pan.w, l = [[0, 0]]; for (let i = 0; i <= 12; i++) { const t = A * i / 12; l.push([w * Math.cos(t), -w * Math.sin(t)]); } v = yol(l.map(([x, z]) => plana(p, q.no, g.x + x, g.z + z))); } else v = yol(a.yol);
    if (gor.has(v)) continue; gor.add(v); h += `<path class="acilma" d="${v}" style="fill:none;stroke:${g.bekler || g.sira ? '#a81f12' : o.cizgi};stroke-width:1;stroke-dasharray:5 3;${ince}"/>`;
  } }
  // ölçüler
  const yat = (a, b, z, yon = -1) => { const [u, v] = [Math.min(a, b), Math.max(a, b)]; return cizgi(`M${y1(u)} ${y1(z)}H${y1(v)}M${y1(u)} ${y1(z - px)}v${y1(2 * px)}M${y1(v)} ${y1(z - px)}v${y1(2 * px)}`) + yazi((u + v) / 2, yon < 0 ? z - px * 0.8 : z + fs * 1.05, yaz(v - u), fs, o.metin); };
  const dik = (a, b, x, yon = s) => cizgi(`M${y1(x)} ${y1(a)}V${y1(b)}M${y1(x - px)} ${y1(a)}h${y1(2 * px)}M${y1(x - px)} ${y1(b)}h${y1(2 * px)}`) + yazi(x + (yon > 0 ? fs * 1.05 : -px * 0.8), (a + b) / 2, yaz(b - a), fs, o.metin, { dik: true });
  const g2 = kn.z - K.g / 2, xi = X - s * K.d;
  h += yat(x0, X, z0 - px * 5) + dik(z0, z1, X + s * px * 5) + dik(z0, p.d / 2, x0 - s * px * 5, -s) + yat(xi, X, z1 + px * 5, 1);
  if (!o.kucuk) {
    if (kor) h += yat(x0, s * (p.g / 2 - kor.en), z0 - px * 10) + yat(s * (p.g / 2 - kor.en), X, z0 - px * 10); else h += yat(x0, s * p.g / 2, z0 - px * 10) + yat(s * p.g / 2, X, z0 - px * 10);
    h += dik(z0, p.d / 2, X + s * px * 10) + dik(p.d / 2, g2, X + s * px * 10) + dik(g2, z1, X + s * px * 10);
    if (kor) h += yazi(xi - s * px * 2, p.d / 2 + Math.max(fs * 1.2, (g2 - p.d / 2) / 2 + fs * 0.3), `dolgu ${yaz(K.dolgu)}`, fs, o.metin, { yer: s > 0 ? 'end' : 'start', zemin: o.dolgu });
    for (const q of k.kollar.filter(q => q.no)) { const [x, z] = plana(p, q.no, 0, 0); h += yazi(x, z + fs * 0.35, `${q.no}. kol`, fs * 1.15, o.metin, { zemin: o.dolgu, dik: q.no === 2 }); }
  }
  const dis = px * (o.kucuk ? 12 : 15), ic = px * 10, n = o.kucuk ? [] : k.kollar.flatMap(q => Object.values(q.k.gruplar).flatMap(g => g.ic ? [] : acikAlan(p, q, g)?.yol || [])), A = [x0 - s * ic, X + s * dis, ...n.map(q => q[0])], B = [z0 - dis, z1 + ic, ...n.map(q => q[1])], kutu = [Math.min(...A), Math.min(...B), Math.max(...A) - Math.min(...A), Math.max(...B) - Math.min(...B)].map(y1);
  return { ic: h, kutu, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kutu.join(' ')}" role="img" aria-label="Plan: arka duvar ${yaz(kn.duvar1)} cm, yan duvar ${yaz(kn.duvar2)} cm${kor ? `, kör alan ${yaz(kor.en)} cm` : ''}">${h}</svg>` };
}
export const planSvg = p => koseGorunus(p, 'ust', { kulp: false, desen: false, olcu: true, cizgi: 'currentColor', dolgu: 'var(--background)', metin: 'currentColor', kucuk: true }).svg;
