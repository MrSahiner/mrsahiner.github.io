// CNC ile işlenen yazı ve desenler. Her öğe bir yüzeyde durur, mm ölçülüdür.
// { id, tur: 'yazi'|'motif'|'cizim', yuzey: 'on'|'ust'|'sag'|'sol', u, v (merkez, yüzeyin 0..1 oranı), g, h (mm), aci (derece),
//   kal (kesici çapı mm), dolu (içi oyuk), renk, ayna, motif, adim (tekrar aralığı mm), yazi, font, yol ([[x,y]..] çizgileri, -0.5..0.5), tekrar: { n, ara, yon } }
import { FIYAT } from './ayar.js';

export const YUZEY = { on: 'Ön yüz', ust: 'Üst tabla', sag: 'Sağ yan', sol: 'Sol yan' };
export const FONT = { duz: ['Düz', '640 {}px Archivo'], kalin: ['Kalın', '900 {}px Archivo'], klasik: ['Klasik', '600 {}px Georgia,"Times New Roman",serif'], el: ['El yazısı', '400 {}px "Segoe Script","Snell Roundhand","Brush Script MT",cursive'] };
export const DESEN_RENK = { dogal: ['Doğal oyma', ''], siyah: ['Siyah dolgu', '#17181a'], beyaz: ['Beyaz dolgu', '#f6f4ee'], pirinc: ['Pirinç rengi dolgu', '#c79a4e'] };
export const DESEN_SINIR = { g: [20, 3000], h: [15, 2600], kal: [2, 20], adim: [25, 400], adet: 40, nokta: 6000 };

const tur = 2 * Math.PI, egri = (n, f) => [...Array(n + 1).keys()].map(i => f(i / n));
const cem = (r, x = 0, y = 0, n = 40) => egri(n, t => [x + Math.cos(t * tur) * r, y + Math.sin(t * tur) * r]);
const cok = (n, r, b = 0, x = 0, y = 0) => egri(n, t => [x + Math.cos(t * tur + b) * r, y + Math.sin(t * tur + b) * r]);
const don = (yol, a) => yol.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
const petal = (r0, r1, en) => egri(20, t => { const q = t < 0.5 ? t * 2 : 2 - t * 2; return [r0 + (r1 - r0) * q, (t < 0.5 ? 1 : -1) * Math.sin(q * Math.PI) * en]; });
const sar = (n, f) => [...Array(n).keys()].map(i => don(f, i / n * tur));
// birim: -1..1 kutusunda çizilir ve ölçüye uzatılır; doku: mm cinsinden tekrar eder ve kutuya göre kırpılır
export const MOTIF = {
  yildiz: { ad: 'Sekiz köşe yıldız', birim: () => { const k = cok(4, 0.98, Math.PI / 4).map(([x, y]) => [x * 1, y * 1]); return [k, don(k, Math.PI / 4), cok(8, 0.52, Math.PI / 8), ...sar(8, [[0.3, 0], [0.52 * Math.cos(Math.PI / 8), 0]]), cem(0.3)]; } },
  rozet: { ad: 'Çiçek rozet', birim: () => [...sar(12, petal(0.2, 0.96, 0.13)), ...sar(12, petal(0.2, 0.6, 0.06)), cem(0.2), cem(0.09)] },
  mandala: { ad: 'Mandala', birim: () => [cem(0.98, 0, 0, 72), cem(0.9, 0, 0, 72), ...sar(16, petal(0.58, 0.9, 0.1)), cem(0.58, 0, 0, 56), ...sar(8, petal(0.18, 0.58, 0.13)), ...sar(16, cem(0.03, 0.5, 0, 10)), cem(0.18), cem(0.08)] },
  gunes: { ad: 'Güneş', birim: () => [cem(0.3), ...sar(24, [[0.38, 0], [0.7, 0]]), ...sar(12, [[0.38, 0], [0.98, 0]])] },
  yaprak: { ad: 'Yapraklı dal', oran: 2, birim: () => { const s = t => [t * 2 - 1, 0.35 * Math.sin(t * Math.PI * 1.1) - 0.15], l = [egri(40, s)]; for (let i = 1; i < 11; i++) { const [x, y] = s(i / 11); for (const j of [-1, 1]) l.push(petal(0, 0.42, 0.075).map(([a, b]) => { const c = j * 0.95, q = [a * Math.cos(c) - b * Math.sin(c), a * Math.sin(c) + b * Math.cos(c)]; return [x + q[0] * 0.55, y + q[1] * 1.5]; })); } return l; } },
  agac: { ad: 'Ağaç', oran: 0.9, birim: () => { const l = [], dal = (x, y, a, u, n) => { const X = x + Math.cos(a) * u, Y = y + Math.sin(a) * u; l.push([[x, y], [X, Y]]); if (!n) return l.push(cem(0.022, X, Y, 8)); dal(X, Y, a + 0.44, u * 0.74, n - 1); dal(X, Y, a - 0.4, u * 0.76, n - 1); if (n > 3) dal(X, Y, a + 0.03, u * 0.62, n - 2); }; dal(0, -0.98, Math.PI / 2, 0.54, 5); return l; } },
  dag: { ad: 'Dağ çizgileri', oran: 2, birim: () => [...Array(6).keys()].map(k => egri(60, t => [t * 2 - 1, -0.95 + k * 0.17 + (0.35 + k * 0.1) * Math.max(0, Math.abs(Math.sin(t * 5.3 + k * 0.9)) * 0.7 + 0.35 * Math.sin(t * 11 + k * 1.7) * 0.6)])) },
  halkalar: { ad: 'İç içe halkalar', birim: (g, h, a) => { const n = Math.max(2, Math.min(24, Math.round(Math.min(g, h) / 2 / a))); return [...Array(n).keys()].map(i => cem((i + 1) / n * 0.98, 0, 0, 60)); }, sik: true },
  cerceve: { ad: 'Çerçeve', oran: 1.4, doku: (g, h, a) => { const f = e => { const x = g / 2 - e, y = h / 2 - e, k = Math.min(a, x * 0.4, y * 0.4), q = []; for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const c = [i * x, j * y]; q.push(...egri(8, t => { const b = t * Math.PI / 2, u = i * j > 0 ? b : Math.PI / 2 - b; return [c[0] - i * k * Math.cos(u), c[1] - j * k * Math.sin(u)]; }).reverse()); } q.push(q[0]); return q; }; return [f(0), f(a * 0.3)]; } },
  dalga: { ad: 'Dalga', oran: 2, doku: (g, h, a) => { const l = []; for (let y = -h / 2 - a; y < h / 2 + a; y += a * 0.6) l.push(egri(Math.min(160, Math.ceil(g / 12)), t => { const x = (t - 0.5) * g; return [x, y + a * 0.45 * Math.sin(x / a * 1.6 + y * 0.004)]; })); return l; } },
  petek: { ad: 'Petek', oran: 1.5, doku: (g, h, a) => { const l = [], R = a / 2, H = R * Math.sqrt(3); let i = 0; for (let x = -g / 2 - R; x < g / 2 + R; x += 1.5 * R, i++) for (let y = -h / 2 - H + (i % 2 ? H / 2 : 0); y < h / 2 + H; y += H) l.push(egri(3, t => [x + R * Math.cos(t * Math.PI), y + R * Math.sin(t * Math.PI)])); return l; } },
  kafes: { ad: 'Çapraz kafes', oran: 1.5, doku: (g, h, a) => { const l = [], u = g + h; for (let c = -u; c < u; c += a) l.push([[c - u, -u], [c + u, u]], [[c - u, u], [c + u, -u]]); return l; } },
  balik: { ad: 'Balıksırtı', oran: 1.5, doku: (g, h, a) => { const l = []; for (let x = -g / 2; x < g / 2; x += a) { l.push([[x, -h / 2], [x, h / 2]]); const i = Math.round((x + g / 2) / a) % 2 ? 1 : -1; for (let y = -h / 2 - a; y < h / 2 + a; y += a * 0.35) l.push([[x, y], [x + a, y + i * a * 0.6]]); } return l; } },
  yelpaze: { ad: 'Yelpaze', oran: 1.5, doku: (g, h, a) => { const l = [], r = a / 2; let j = 0; for (let y = -h / 2 - r; y < h / 2 + r; y += r, j++) for (let x = -g / 2 - a + (j % 2 ? r : 0); x < g / 2 + a; x += a) for (const k of [1, 0.7, 0.4]) l.push(egri(12, t => [x + r * k * Math.cos(t * Math.PI), y + r * k * Math.sin(t * Math.PI)])); return l; } },
};
function kirp(yollar, X, Y) { // çizgileri kutuya kırpar
  const s = [];
  for (const y of yollar) { let c = null;
    for (let i = 1; i < y.length; i++) {
      const [a, b] = [y[i - 1], y[i]], dx = b[0] - a[0], dy = b[1] - a[1]; let t0 = 0, t1 = 1, ok = true;
      for (const [p, q] of [[-dx, a[0] + X], [dx, X - a[0]], [-dy, a[1] + Y], [dy, Y - a[1]]]) { if (!p) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } }
      if (!ok || t0 >= t1) { c = null; continue; }
      const A = [a[0] + dx * t0, a[1] + dy * t0], B = [a[0] + dx * t1, a[1] + dy * t1]; if (!c || t0 > 0) s.push(c = [A]); c.push(B); if (t1 < 1) c = null;
    } }
  return s;
}
const bellek = new Map();
export function desenYolu(it) { // öğenin kendi merkezine göre kesici yolları (mm, y yukarı)
  const { g, h } = it, ay = it.ayna ? -1 : 1; if (it.tur === 'yazi') return [];
  if (it.tur === 'cizim') return (it.yol || []).map(l => l.map(([x, y]) => [x * g * ay, y * h]));
  const k = [it.motif, g, h, it.adim, ay].join(); let s = bellek.get(k); if (s) return s;
  const M = MOTIF[it.motif] || MOTIF.yildiz, a = Math.max(it.adim || 80, Math.sqrt(g * h) / 45);
  s = M.doku ? it.motif === 'cerceve' ? M.doku(g, h, a) : kirp(M.doku(g, h, a), g / 2, h / 2) : M.birim(g, h, a).map(l => l.map(([x, y]) => [x * g / 2, y * h / 2]));
  if (ay < 0) s = s.map(l => l.map(([x, y]) => [-x, y])); if (bellek.size > 60) bellek.clear(); bellek.set(k, s); return s;
}
export const kopyaYerleri = it => { const n = Math.max(1, it.tekrar?.n || 1), a = it.tekrar?.ara ?? 0, x = it.tekrar?.yon !== 'y', b = (x ? it.g : it.h) + a; return [...Array(n).keys()].map(i => { const o = (i - (n - 1) / 2) * b; return x ? [o, 0] : [0, -o]; }); };
export const yazan = p => p.y > 1100 && p.tip !== 'smasa' && p.tip !== 'masa' && p.tip !== 'sdolap';

// Yüzeyin sınırı (mm). on: x ve yükseklik; ust: x ve arka yön; sag/sol: karşıdan bakınca
export function yuzeySinir(p, yz) { const g = p.g / 2, d = p.d / 2; return yz === 'on' ? { x0: -g, x1: g, y0: 0, y1: p.y } : yz === 'ust' ? { x0: -g, x1: g, y0: -d, y1: d } : { x0: -d, x1: d, y0: 0, y1: p.y }; }
export const merkezi = (p, it) => { const b = yuzeySinir(p, it.yuzey); return [b.x0 + it.u * (b.x1 - b.x0), b.y0 + it.v * (b.y1 - b.y0)]; };
export function kapladigi(p, it) { // dönme ve tekrar dahil dış kutu
  const [cx, cy] = merkezi(p, it), a = (it.aci || 0) * Math.PI / 180, l = kopyaYerleri(it), k = []; for (const [ox, oy] of [l[0], l.at(-1)]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = ox + i * it.g / 2, y = oy + j * it.h / 2; k.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]); }
  const X = k.map(q => q[0]), Y = k.map(q => q[1]); return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y), kose: k };
}
export function yazilabilir(p) { return p.tip === 'masa' || p.tip === 'smasa' ? ['ust'] : p.tip === 'sdolap' ? ['on', 'sag', 'sol'] : ['on', 'ust', 'sag', 'sol']; }

// --- Çizim: ctx, y yukarı mm eksenine ayarlanmış olmalı ---
export const yaziFont = (it, px) => (FONT[it.font] || FONT.duz)[1].replace('{}', px);
export function desenCiz(x, p, it, renk, parilti) {
  const [cx, cy] = merkezi(p, it), yol = desenYolu(it);
  x.save(); x.translate(cx, cy); x.rotate((it.aci || 0) * Math.PI / 180); x.lineCap = x.lineJoin = 'round';
  for (const [ox, oy] of kopyaYerleri(it)) for (const [c, e] of parilti ? [[parilti, 1], [renk, 0]] : [[renk, 0]]) {
    x.save(); x.translate(ox, oy - e * Math.max(1.2, it.kal * 0.3)); x.strokeStyle = x.fillStyle = c; x.lineWidth = it.kal;
    if (it.tur === 'yazi') { x.scale(it.ayna ? -1 : 1, -1); x.font = yaziFont(it, 100); x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(it.yazi).width || 1; x.scale(it.g / w, it.h / 100); it.dolu === false ? (x.lineWidth = it.kal * 100 / it.h, x.strokeText(it.yazi, 0, 6)) : x.fillText(it.yazi, 0, 6); }
    else { x.beginPath(); for (const l of yol) l.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (it.dolu) x.fill('evenodd'); x.stroke(); }
    x.restore();
  }
  x.restore();
}
const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), y1 = v => Math.round(v * 10) / 10;
export const yolD = l => l.map(q => 'M' + q.map(([a, b]) => `${y1(a)} ${y1(-b)}`).join('L')).join('');
export function desenSvg(p, it, renk = 'currentColor') { // y aşağı SVG ekseninde
  const [cx, cy] = merkezi(p, it), dl = it.dolu, d = yolD(desenYolu(it));
  return `<g transform="translate(${y1(cx)} ${y1(-cy)}) rotate(${-(it.aci || 0)})">${kopyaYerleri(it).map(([a, b]) => `<g transform="translate(${y1(a)} ${y1(-b)})">${it.tur === 'yazi' ? `<text transform="${it.ayna ? 'scale(-1 1)' : ''}" y="${y1(it.h * 0.34)}" text-anchor="middle" textLength="${y1(it.g)}" lengthAdjust="spacingAndGlyphs" style="font:${kac(yaziFont(it, it.h)).replace(/&quot;/g, "'")};fill:${dl === false ? 'none' : renk};stroke:${dl === false ? renk : 'none'};stroke-width:${dl === false ? it.kal : 0}">${kac(it.yazi)}</text>` : `<path d="${d}" style="fill:${dl ? renk : 'none'};fill-rule:evenodd;stroke:${renk};stroke-width:${it.kal};stroke-linecap:round;stroke-linejoin:round"/>`}</g>`).join('')}</g>`;
}
export const desenUzunluk = it => { let t = 0; for (const l of desenYolu(it)) for (let i = 1; i < l.length; i++) t += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return t * kopyaYerleri(it).length / 1000; }; // m
export const dolular = p => (p.desen || []).filter(it => it.tur !== 'yazi' || it.yazi?.trim());
export function desenFiyat(it) { const F = FIYAT.desen, n = kopyaYerleri(it).length; return (it.tur === 'yazi' ? FIYAT.yazi * n : F[it.tur] + desenUzunluk(it) * F.metre) + (it.renk && it.renk !== 'dogal' ? F.dolgu : 0); }
export const desenAdi = it => it.tur === 'yazi' ? `Yazı: ${it.yazi || 'boş'}` : it.tur === 'motif' ? (MOTIF[it.motif] || MOTIF.yildiz).ad : it.ad || 'Kendi çizimim';
let sayac = 0;
export const yeniKimlik = () => 'd' + Date.now().toString(36) + (sayac++).toString(36);
export const yeniDesen = o => ({ id: yeniKimlik(), yuzey: 'ust', u: 0.5, v: 0.5, g: 300, h: 300, aci: 0, kal: 5, renk: 'dogal', ...o });
