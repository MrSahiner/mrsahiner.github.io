// Desen ve kulp çizim alanı: mobilyanın bir yüzünde yazı, motif ve serbest çizim yerleştirilir; ön yüzde kulplar sürüklenir.
import { kur, cm, ilkYer, desenTasma } from './mobilya.js';
import { gecmisHtml } from './tasarim.js';
import * as D from './desen.js';
import { gorunus } from './cizim.js';
import { icinde } from './serbest-model.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';

const kac = s => String(s).replace(/[&"<>]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]), sik = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)), y1 = v => Math.round(v * 10) / 10, RAD = Math.PI / 180;
let olcCtx; // yazının doğal en/boy oranı
export const yaziEni = it => { olcCtx ??= document.createElement('canvas').getContext('2d'); olcCtx.font = D.yaziFont(it, 100); return Math.max(D.DESEN_SINIR.g[0], olcCtx.measureText(it.yazi || ' ').width * it.h / 100); };
const ARAC = { sec: 'Seç ve taşı', serbest: 'Elle çiz', cizgi: 'Düz çizgi', kare: 'Dikdörtgen', daire: 'Daire' };
const sade = (l, e) => { // çizgideki gereksiz noktaları atar
  if (l.length < 3) return l; const [a, b] = [l[0], l.at(-1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let m = 0, k = 0;
  for (let i = 1; i < l.length - 1; i++) { const q = Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 ? Math.hypot(l[i][0] - a[0], l[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / u; if (q > m) { m = q; k = i; } }
  return m > e ? [...sade(l.slice(0, k + 1), e).slice(0, -1), ...sade(l.slice(k), e)] : [a, b];
};
// SVG dosyasından yalnızca geometri alınır; betik, bağlantı ve stil kullanılmaz
export function svgOku(metin) {
  const belge = new DOMParser().parseFromString(metin, 'image/svg+xml'), kok = belge.documentElement, NS = 'http://www.w3.org/2000/svg'; if (belge.querySelector('parsererror') || kok.localName !== 'svg') return null;
  const SEKIL = { path: ['d'], rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x1', 'y1', 'x2', 'y2'], polyline: ['points'], polygon: ['points'] }, temiz = document.createElementNS(NS, 'svg'), l = []; temiz.setAttribute('style', 'position:absolute;width:100px;height:100px;visibility:hidden;pointer-events:none');
  const kopya = (e, ust) => { for (const c of e.children) { const a = c.localName === 'g' || c.localName === 'a' || c.localName === 'svg' ? document.createElementNS(NS, 'g') : SEKIL[c.localName] && l.length < 400 ? document.createElementNS(NS, c.localName) : null; if (!a) continue; if (c.getAttribute('transform')) a.setAttribute('transform', c.getAttribute('transform')); for (const k of SEKIL[c.localName] || []) if (c.getAttribute(k) !== null) a.setAttribute(k, c.getAttribute(k)); ust.append(a); if (SEKIL[c.localName]) l.push(a); else kopya(c, a); } };
  kopya(kok, temiz); document.body.append(temiz);
  try {
    const ters = temiz.getScreenCTM().inverse(), uz = l.map(e => { try { return e.getTotalLength(); } catch { return 0; } }), yollar = [], pay = Math.min(260, Math.floor(5200 / Math.max(1, l.filter((_, i) => uz[i]).length)));
    l.forEach((e, i) => { if (!uz[i]) return; const m = ters.multiply(e.getScreenCTM()), n = Math.max(12, pay), adim = uz[i] / n; let c = null, o = null; for (let q = 0; q <= n; q++) { const P = e.getPointAtLength(q * adim); if (!o || Math.hypot(P.x - o.x, P.y - o.y) > adim * 1.6) yollar.push(c = []); o = P; const t = P.matrixTransform(m); c.push([t.x, -t.y]); } });
    return yollar.filter(y => y.length > 1);
  } finally { temiz.remove(); }
}
function kutula(yollar) { const X = yollar.flat().map(q => q[0]), Y = yollar.flat().map(q => q[1]), a = (l, f) => l.reduce((p, q) => f(p, q)), x0 = a(X, Math.min), x1 = a(X, Math.max), y0 = a(Y, Math.min), yy = a(Y, Math.max); return { cx: (x0 + x1) / 2, cy: (y0 + yy) / 2, g: x1 - x0, h: yy - y0 }; }
const birimle = (yollar, b) => yollar.map(l => l.map(([x, y]) => [b.g ? Math.round((x - b.cx) / b.g * 1e4) / 1e4 : 0, b.h ? Math.round((y - b.cy) / b.h * 1e4) / 1e4 : 0]));

// d: { p, kaydet(alan), desen() (yalnız çizimi yenile), hafif(), hepsi(), geri(), gecmisVar(), yeniAdim(), kapat(), bak(yüzey) }
export function yuzeyKur(svg, form, d) {
  let yz = 'on', sec = null, bak = null, sur = null, arac = 'sec', kapsam = 'hepsi', izgara = true, uyari = '', alt = '', k = null, cizilen = null, oranli = true, ayrinti = false, kilavuz = '';
  const oge = () => sec?.t === 'd' ? d.p.desen?.find(q => q.id === sec.id) : null, grp = () => sec?.t === 'k' ? k?.gruplar[sec.gr] : null;
  const yuvarla = v => izgara ? Math.round(v / 5) * 5 : Math.round(v * 10) / 10, sinir = () => D.yuzeySinir(d.p, yz);
  const koy = (it, x, y) => { const b = sinir(); it.u = sik((x - b.x0) / (b.x1 - b.x0), 0, 1); it.v = sik((y - b.y0) / (b.y1 - b.y0), 0, 1); };
  const kulpVar = () => yz === 'on' && Object.values(k.gruplar).some(g => g.kulp && !g.kulpsuz);

  // --- Çizim ---
  function bakis() {
    const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return; const b = sinir(), s = Math.max((b.x1 - b.x0) / (r.width - 70), (b.y1 - b.y0) / (r.height - 90)), w = r.width * s, h = r.height * s;
    bak = { s, w, h, x: (b.x0 + b.x1) / 2 - w / 2, y: -(b.y0 + b.y1) / 2 - h / 2 - 8 * s }; svg.setAttribute('viewBox', `${bak.x} ${bak.y} ${w} ${h}`);
  }
  const olcum = it => { const t = it.tekrar, n = t?.n || 1, a = (n - 1) * (t?.ara || 0), x = t?.yon !== 'y'; return { W: x ? n * it.g + a : it.g, H: x ? it.h : n * it.h + a, n, a, x }; };
  function ciz(tam = true) {
    if (tam || !k) { k = kur(d.p); alt = ''; } if (!sur || !bak) bakis(); if (!bak) return;
    const p = d.p, s = bak.s, b = sinir(), od = svg.contains(document.activeElement) && document.activeElement.dataset; let h = '';
    alt ||= gorunus(p, yz, { olcu: false, desen: false, cizgi: '#ffffffb8', dolgu: '#1d3f9e' }).ic;
    const ad = 100; for (let x = Math.ceil(bak.x / ad) * ad; x < bak.x + bak.w; x += ad) h += `M${x} ${bak.y}v${bak.h}`; for (let y = Math.ceil(bak.y / ad) * ad; y < bak.y + bak.h; y += ad) h += `M${bak.x} ${y}h${bak.w}`;
    h = `<path class="izgara" d="${h}"/><g class="alt-cizim">${alt}</g>`;
    for (const it of D.dolular(p)) if (it.yuzey === yz) { const [x, y] = D.merkezi(p, it), o = olcum(it), sc = sec?.id === it.id; h += `<g class="desen${sc ? ' secili' : ''}" data-d="${it.id}" tabindex="0" role="button" aria-label="${kac(D.desenAdi(it))}, ok tuşlarıyla taşınır">${D.desenSvg(p, it, sc ? '#ffd9d2' : '#fff')}<rect class="kutu" x="${-o.W / 2 - 4 * s}" y="${-o.H / 2 - 4 * s}" width="${o.W + 8 * s}" height="${o.H + 8 * s}" transform="translate(${x} ${-y}) rotate(${-(it.aci || 0)})"/></g>`; }
    if (yz === 'on') for (const [gr, g] of Object.entries(k.gruplar)) { const q = g.kulp; if (!q || g.kulpsuz || q.model === 'gizli') continue; const w = Math.max(q.yw, 26 * s), hh = Math.max(q.yh, 26 * s); h += `<rect class="kulp-tut${sec?.gr === gr ? ' secili' : ''}" data-k="${gr}" tabindex="0" role="button" aria-label="Kulp, ${KULP[q.model].ad}, ok tuşlarıyla taşınır" x="${q.hx - w / 2}" y="${-q.hy - hh / 2}" width="${w}" height="${hh}"/>`; }
    h += kilavuz; const it = oge();
    if (it && it.yuzey === yz && arac === 'sec') {
      const [x, y] = D.merkezi(p, it), o = olcum(it), t = (a, c, ad, cl = '') => `<g class="tut boyut ${cl}" data-b="${ad}" transform="translate(${a * o.W / 2} ${-c * o.H / 2}) scale(${s})"><circle class="alan0" r="18"/><rect x="-6" y="-6" width="12" height="12" rx="2"/></g>`;
      h += `<g transform="translate(${x} ${-y}) rotate(${-(it.aci || 0)})">${t(-1, -1, '-1,-1')}${t(1, -1, '1,-1')}${t(1, 1, '1,1')}${t(-1, 1, '-1,1')}${it.tur === 'yazi' || oranli ? '' : t(1, 0, '1,0') + t(-1, 0, '-1,0') + t(0, 1, '0,1') + t(0, -1, '0,-1')}<g class="tut don" data-b="don" transform="translate(0 ${-o.H / 2 - 30 * s}) scale(${s})"><path d="M0 6V24"/><circle class="alan0" r="18"/><circle r="8"/><path d="M-3.5 1A3.6 3.6 0 1 1 1 3.5"/></g></g>`;
      const kb = D.kapladigi(p, it); h += `<text class="orta vurgu" x="${x}" y="${-kb.y0 + 22 * s}" font-size="${14 * s}">${cm(Math.round(it.g))} × ${cm(Math.round(it.h))}</text>`;
    }
    if (sur?.yol) h += `<path class="yeni-cizgi" d="${D.yolD([sur.yol])}"/>`;
    svg.innerHTML = h; svg.classList.toggle('ciziyor', arac !== 'sec');
    if (od && (od.d || od.k)) svg.querySelector(od.d ? `[data-d="${od.d}"]` : `[data-k="${od.k}"]`)?.focus({ preventScroll: true });
  }

  // --- Öğe işlemleri ---
  function ekle(o, sakla) { const p = d.p; if ((p.desen?.length || 0) >= D.DESEN_SINIR.adet) { uyari = `En fazla ${D.DESEN_SINIR.adet} desen eklenebilir.`; formCiz(); return null; } if (!sakla) d.kaydet(); const it = D.yeniDesen({ yuzey: yz, ...o }); (p.desen ??= []).push(it); sec = { t: 'd', id: it.id }; return it; }
  function yer() { // seçili yüzeyde boş ve büyük bir alanın ortası
    const p = d.p, y = ilkYer(p); if (y.yuzey === yz) return y; const b = sinir(), q = k.yuz.filter(a => a.yuzey === yz).sort((a, c) => c.w * c.h - a.w * a.h)[0]; if (!q) return { u: 0.5, v: 0.5, en: (b.x1 - b.x0) / 2, boy: (b.y1 - b.y0) / 2 };
    return { u: (q.x - b.x0) / (b.x1 - b.x0), v: (q.y - b.y0) / (b.y1 - b.y0), en: q.w * 0.8, boy: q.h * 0.7 };
  }
  function motifEkle(m) { const y = yer(), o = D.MOTIF[m].oran || 1; let h = Math.min(y.boy, y.en / o, 420); const it = ekle({ tur: 'motif', motif: m, u: y.u, v: y.v, g: Math.round(Math.max(40, h * o)), h: Math.round(Math.max(40, h)), kal: 4, ...((D.MOTIF[m].doku || D.MOTIF[m].sik) && { adim: Math.round(sik(h / 5, 25, 120)) }) }); if (it) bitir2(); }
  function yaziEkle(metin) { if (!metin.trim()) { uyari = 'Önce yazıyı girin.'; return formCiz(); } const y = yer(), it = ekle({ tur: 'yazi', yazi: metin.trim(), font: 'duz', u: y.u, v: y.v, h: Math.min(90, y.boy * 0.6), g: 100 }); if (!it) return; it.g = yaziEni(it); if (it.g > y.en) { it.h = Math.max(15, it.h * y.en / it.g); it.g = yaziEni(it); } bitir2(); }
  const bitir2 = () => { d.hepsi(); };
  function sil() { const it = oge(); if (it) { d.kaydet(); d.p.desen = d.p.desen.filter(q => q !== it); sec = null; cizilen = null; } else if (grp()) { d.kaydet(); (d.p.kulpOzel ??= {})[sec.gr] = { ...d.p.kulpOzel[sec.gr], model: 'gizli' }; sec = null; } bitir2(); }
  function kopyala() { const it = oge(); if (!it) return; const b = sinir(), y = ekle({ ...structuredClone(it), id: D.yeniKimlik() }); if (y) { y.u = sik(it.u + 40 / (b.x1 - b.x0), 0, 1); y.v = sik(it.v - 40 / (b.y1 - b.y0), 0, 1); } bitir2(); }
  function cizimBirlestir(yol) { // araç açık kaldıkça çizgiler aynı çizime eklenir
    const p = d.p; d.kaydet(); let it = cizilen && p.desen?.find(q => q.id === cizilen.id); const l = it ? [...cizilen.yol, yol] : [yol], n = l.reduce((a, q) => a + q.length, 0); if (n > D.DESEN_SINIR.nokta) { uyari = 'Bu çizim çok ayrıntılı oldu. Yeni bir çizime başlamak için önce “Seç ve taşı”ya basın.'; return bitir2(); }
    const b = kutula(l), g = Math.max(D.DESEN_SINIR.g[0], b.g), h = Math.max(D.DESEN_SINIR.h[0], b.h); if (!it) it = ekle({ tur: 'cizim', kal: 5 }, true); if (!it) return bitir2(); it.yol = birimle(l, { ...b, g, h }); it.g = g; it.h = h; const s = sinir(); it.u = (b.cx - s.x0) / (s.x1 - s.x0); it.v = (b.cy - s.y0) / (s.y1 - s.y0); cizilen = { id: it.id, yol: l }; sec = { t: 'd', id: it.id }; bitir2();
  }
  async function dosyaAl(f) {
    try { if (f.size > 2e6) throw 0; const l = svgOku(await f.text()); if (!l?.length) throw 0; const b = kutula(l), y = yer(), o = Math.min(y.en / (b.g || 1), y.boy / (b.h || 1)), it = ekle({ tur: 'cizim', ad: f.name.replace(/\.svg$/i, '').slice(0, 40), kal: 3, u: y.u, v: y.v, g: Math.max(20, b.g * o), h: Math.max(15, b.h * o), yol: birimle(l, b) }); if (it) bitir2(); }
    catch { uyari = 'Bu dosyada kullanılabilir çizgi bulunamadı. En fazla 2 MB büyüklüğünde, çizgilerden oluşan bir SVG seçin (yazılar önce eğriye çevrilmeli).'; formCiz(); }
  }
  // --- Kulp ayarı ---
  const tur = () => grp() ? grp().kulp.tur === 'cekmece' ? 'cekmece' : 'kapak' : null;
  function kulpYaz(o, t = tur()) { // kapsam 'tek' ise yalnız seçili kapak, değilse aynı türün hepsi
    const p = d.p; if (kapsam === 'tek' && sec?.gr) { p.kulpOzel = { ...p.kulpOzel, [sec.gr]: { ...p.kulpOzel?.[sec.gr], ...o } }; return; }
    p.kulpAyar = { kapak: {}, cekmece: {}, ...p.kulpAyar }; p.kulpAyar[t] = { ...p.kulpAyar[t], ...o };
    for (const [gr, a] of Object.entries(p.kulpOzel || {})) if ((k.gruplar[gr]?.kulp?.tur === 'cekmece' ? 'cekmece' : 'kapak') === t) for (const a2 in o) delete a[a2];
  }
  function kulpTasi(gr, x, y) { const g = k.gruplar[gr], n = g.pan, q = g.kulp; kulpYaz({ v: Math.round(sik((y - n.y + n.h / 2) / n.h, 0, 1) * 1000) / 1000, ...(q.yan ? { kenar: Math.round(Math.max(5, q.yan * (n.x + q.yan * n.w / 2 - x))) } : { u: Math.round(sik((x - n.x + n.w / 2) / n.w, 0, 1) * 1000) / 1000 }) }); }

  // --- Fare, dokunma, klavye ---
  const konum = e => { const r = svg.getBoundingClientRect(); return [bak.x + (e.clientX - r.left) * bak.s, -(bak.y + (e.clientY - r.top) * bak.s)]; };
  svg.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || !bak) return; const [x, y] = konum(e); e.preventDefault(); svg.setPointerCapture(e.pointerId);
    if (arac !== 'sec') { sur = { t: 'ciz', x: yuvarla(x), y: yuvarla(y), yol: [[x, y]] }; return; }
    const B = e.target.closest('[data-b]'), D0 = e.target.closest('[data-d]'), K0 = e.target.closest('[data-k]'), it = B ? oge() : D0 && d.p.desen.find(q => q.id === D0.dataset.d);
    if (!it && !K0) { sec = null; ciz(false); return formCiz(); }
    cizilen = null; if (it) { sec = { t: 'd', id: it.id }; const [mx, my] = D.merkezi(d.p, it); sur = { t: B ? B.dataset.b : 'tasi', x, y, mx, my, it: { ...it }, o: olcum(it) }; }
    else { if (sec?.gr !== K0.dataset.k) kapsam = d.p.kulpOzel?.[K0.dataset.k] ? 'tek' : 'hepsi'; sec = { t: 'k', gr: K0.dataset.k }; const q = k.gruplar[sec.gr].kulp; sur = { t: 'kulp', x, y, mx: q.hx, my: q.hy }; }
    sur.sx = e.clientX; sur.sy = e.clientY; ciz(false);
  });
  function yapis(it, x, y) { // yüzey ve kapak ortalarına, komşu desenlere yapış
    const b = sinir(), e = 7 * bak.s, X = [(b.x0 + b.x1) / 2, ...k.yuz.filter(q => q.yuzey === yz).map(q => q.x)], Y = [(b.y0 + b.y1) / 2, ...k.yuz.filter(q => q.yuzey === yz).map(q => q.y)]; for (const q of d.p.desen) if (q !== it && q.yuzey === yz) { const m = D.merkezi(d.p, q); X.push(m[0]); Y.push(m[1]); }
    const en = (l, v) => l.reduce((a, q) => Math.abs(q - v) < Math.abs(a - v) ? q : a, Infinity), gx = en(X, x), gy = en(Y, y), ox = Math.abs(gx - x) < e, oy = Math.abs(gy - y) < e; kilavuz = (ox ? `<path class="kilavuz" d="M${gx} ${bak.y}v${bak.h}"/>` : '') + (oy ? `<path class="kilavuz" d="M${bak.x} ${-gy}h${bak.w}"/>` : ''); return [ox ? gx : yuvarla(x), oy ? gy : yuvarla(y)];
  }
  svg.addEventListener('pointermove', e => {
    const s = sur; if (!s) return; const [x, y] = konum(e);
    if (s.t === 'ciz') { const X = yuvarla(x), Y = yuvarla(y); if (arac === 'serbest') { const o = s.yol.at(-1); if (Math.hypot(o[0] - x, o[1] - y) > 1.5 * bak.s) s.yol.push([x, y]); } else if (arac === 'cizgi') { let a = X, c = Y; if (e.shiftKey) Math.abs(X - s.x) > Math.abs(Y - s.y) ? c = s.y : a = s.x; s.yol = [[s.x, s.y], [a, c]]; } else if (arac === 'kare') s.yol = [[s.x, s.y], [X, s.y], [X, Y], [s.x, Y], [s.x, s.y]]; else { const rx = (X - s.x) / 2, ry = e.shiftKey ? rx : (Y - s.y) / 2; s.yol = [...Array(49).keys()].map(i => [s.x + rx + Math.cos(i * Math.PI / 24) * rx, s.y + ry + Math.sin(i * Math.PI / 24) * ry]); } return ciz(false); }
    if (!s.oynadi) { if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 4) return; s.oynadi = true; d.kaydet(); }
    if (s.t === 'kulp') { kulpTasi(sec.gr, yuvarla(s.mx + x - s.x), yuvarla(s.my + y - s.y)); d.hafif(); return ciz(); }
    const it = oge(); if (!it) return; const S = D.DESEN_SINIR;
    if (s.t === 'tasi') koy(it, ...yapis(it, s.mx + x - s.x, s.my + y - s.y));
    else if (s.t === 'don') { let a = Math.atan2(y - s.my, x - s.mx) / RAD - 90; const y15 = Math.round(a / 15) * 15; if (Math.abs(a - y15) < 3 || e.shiftKey) a = y15; it.aci = Math.round(((a % 360) + 540) % 360 - 180); }
    else { // karşı köşe yerinde kalır
      const [i, j] = s.t.split(',').map(Number), a = (it.aci || 0) * RAD, c = Math.cos(a), q = Math.sin(a), o = s.o, ax = s.mx + (-i * o.W / 2) * c - (-j * o.H / 2) * q, ay = s.my + (-i * o.W / 2) * q + (-j * o.H / 2) * c, dx = x - ax, dy = y - ay; let W = i ? Math.max(1, i * (dx * c + dy * q)) : o.W, H = j ? Math.max(1, j * (-dx * q + dy * c)) : o.H;
      let g = i ? (o.x ? (W - o.a) / o.n : W) : s.it.g, h = j ? (o.x ? H : (H - o.a) / o.n) : s.it.h; if (i && j && (it.tur === 'yazi' || oranli !== e.shiftKey)) { const m = Math.max(g / s.it.g, h / s.it.h, S.g[0] / s.it.g, S.h[0] / s.it.h); g = s.it.g * m; h = s.it.h * m; }
      it.g = sik(yuvarla(g), ...S.g); it.h = it.tur === 'yazi' || i && j && oranli !== e.shiftKey ? sik(it.g * s.it.h / s.it.g, ...S.h) : sik(yuvarla(h), ...S.h); if (it.tur === 'cizim' || it.tur === 'motif') it.h = y1(it.h);
      const n = olcum(it); koy(it, ax + i * n.W / 2 * c - j * n.H / 2 * q, ay + i * n.W / 2 * q + j * n.H / 2 * c);
    }
    d.desen(); ciz(false);
  });
  const bitir = e => {
    const s = sur; sur = null; kilavuz = ''; if (!s) return; if (e?.type === 'pointercancel' && s.t === 'ciz') return ciz(false);
    if (s.t === 'ciz') { const l = arac === 'serbest' ? sade(s.yol, Math.max(0.8, bak.s * 0.7)) : s.yol, b = kutula(l); if (l.length < 2 || Math.max(b.g, b.h) < 8) return ciz(false); return cizimBirlestir(l); }
    if (s.oynadi) d.hepsi(); else { ciz(false); formCiz(); }
  };
  svg.addEventListener('pointerup', bitir); svg.addEventListener('pointercancel', bitir);
  svg.addEventListener('keydown', e => {
    const h = e.target.closest?.('[data-d],[data-k]'); if (!h) return; const A = e.shiftKey ? 50 : 5, [dx, dy] = { ArrowLeft: [-A, 0], ArrowRight: [A, 0], ArrowUp: [0, A], ArrowDown: [0, -A] }[e.key] || [];
    const yeni = h.dataset.d ? { t: 'd', id: h.dataset.d } : { t: 'k', gr: h.dataset.k };
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec = yeni; ciz(false); return formCiz(); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sec = yeni; return sil(); }
    if (dx === undefined) return; e.preventDefault(); sec = yeni; d.kaydet('yz' + (yeni.id || yeni.gr)); if (yeni.t === 'd') { const it = oge(), [x, y] = D.merkezi(d.p, it); koy(it, x + dx, y + dy); } else { const q = grp().kulp; kulpTasi(sec.gr, q.hx + dx, q.hy + dy); } d.hepsi();
  });

  // --- Form ---
  const surgu = (id, ad, v, a, b, adim = 1, birim = 'cm') => { const o = birim === 'cm' ? 10 : 1; return `<div class="surgu"><label for="z-${id}">${ad}</label><input type="range" id="z-${id}" data-o="${o}" min="${a}" max="${Math.max(a, b)}" step="${adim}" value="${v}"><span class="sayi"><input type="number" id="w-${id}" data-o="${o}" min="${a / o}" max="${b / o}" step="${o === 10 ? 0.1 : adim}" value="${y1(v / o)}" aria-label="${ad}"> ${birim}</span></div>`; };
  const radyo = (ad, alan, l, v) => `<fieldset><legend>${ad}</legend><div class="secenek">${Object.entries(l).map(([a, b]) => `<label><input type="radio" name="z-${alan}" value="${a}" ${a === String(v) ? 'checked' : ''}><span>${b}</span></label>`).join('')}</div></fieldset>`;
  const onay = (id, ad, v) => `<label class="onay"><input type="checkbox" id="z-${id}" ${v ? 'checked' : ''}><span>${ad}</span></label>`, dugme = (is, ad, ek = '') => `<button type="button" class="btn bos" data-is="${is}" ${ek}>${ad}</button>`;
  const resim = m => { const M = D.MOTIF[m], o = M.oran || 1, g = 60 * Math.min(1, o), h = 60 / Math.max(1, o); return `<button type="button" data-motif="${m}"><svg viewBox="-32 -32 64 64" aria-hidden="true"><path d="${D.yolD(D.desenYolu({ tur: 'motif', motif: m, g, h: Math.max(h, 30), adim: 14 }))}"/></svg><span>${M.ad}</span></button>`; };
  let galeri = '';
  const tasma = it => desenTasma(d.p, it, k); // işlenemeyecek kısmın oranı
  function uyarilar() {
    const l = uyari ? [[uyari, 1]] : [], it = oge(), p = d.p; if (it) { const t = tasma(it); if (t > 0.03) l.push([`Desenin yaklaşık yüzde ${Math.round(t * 100)} kadarı ${yz === 'on' ? 'açık bölmeye veya mobilyanın dışına' : 'yüzeyin dışına'} geliyor. O kısım işlenmez${t > 0.97 ? ', ücreti de alınmaz' : ''}.`]); }
    if (yz === 'on' && !k.yuz.some(q => q.yuzey === 'on')) l.push(['Ön yüzde kapak veya çekmece yok. Desen işlemek için önce bir bölmeyi kapaklı yapın.']); else if (yz === 'on' && it && ['yivli', 'dalga', 'baklava'].includes(p.kapak)) l.push(['Kapak yüzeyi yivli, dalgalı veya baklava iken desen zor okunur. Tasarıma dönüp kapak yüzeyini “Düz” yapmanız iyi olur.']);
    return l.map(([t, h]) => `<p class="not${h ? ' kotu' : ''}">${t}</p>`).join('');
  }
  function ogeForm(it) {
    const b = sinir(), [x, y] = D.merkezi(d.p, it), S = D.DESEN_SINIR, mg = Math.min(S.g[1], (b.x1 - b.x0) * 1.2), mh = Math.min(S.h[1], (b.y1 - b.y0) * 1.2), M = it.tur === 'motif' && D.MOTIF[it.motif];
    return `<fieldset class="secim-kutu"><legend>${kac(D.desenAdi(it))}</legend>
      ${it.tur === 'yazi' ? `<div class="alan"><label for="z-yazi">Yazı</label><input id="z-yazi" maxlength="60" value="${kac(it.yazi)}" autocomplete="off"></div>${radyo('Yazı tipi', 'font', Object.fromEntries(Object.entries(D.FONT).map(([a, q]) => [a, q[0]])), it.font || 'duz')}${surgu('h', 'Harf boyu', it.h, S.h[0], mh)}${surgu('g', 'Genişlik', it.g, S.g[0], mg)}` : surgu('g', 'Genişlik', it.g, S.g[0], mg) + surgu('h', 'Yükseklik', it.h, S.h[0], mh) + onay('oranli', 'En ve boy aynı oranda değişsin', oranli)}
      ${surgu('x', yz === 'on' || yz === 'ust' ? 'Soldan' : yz === 'sag' ? 'Önden' : 'Arkadan', x - b.x0, 0, b.x1 - b.x0)}${surgu('y', yz === 'ust' ? 'Önden' : 'Yerden', y - b.y0, 0, b.y1 - b.y0)}
      <div class="ikili2">${dugme('ortax', 'Yatayda ortala')}${dugme('ortay', 'Dikeyde ortala')}</div>${surgu('aci', 'Açı', it.aci || 0, -180, 180, 1, '°')}
      ${radyo('Oyuğun rengi', 'renk', Object.fromEntries(Object.entries(D.DESEN_RENK).map(([a, q]) => [a, q[0]])), it.renk || 'dogal')}
      <details class="ayrinti" ${ayrinti ? 'open' : ''}><summary>Ayrıntılı ayarlar</summary><div class="ayrinti-ic">${it.tur === 'yazi' && it.dolu !== false ? '' : surgu('kal', 'Kesici çapı', it.kal, 2, 20, 0.5, 'mm')}${M && (M.doku || M.sik) ? surgu('adim', 'Desen aralığı', it.adim || 80, S.adim[0], S.adim[1]) : ''}${onay('dolu', it.tur === 'yazi' ? 'Harflerin içi oyulsun' : 'Kapalı şekillerin içi oyulsun', it.tur === 'yazi' ? it.dolu !== false : it.dolu)}${onay('ayna', 'Aynala', it.ayna)}
        ${surgu('tn', 'Yan yana adet', it.tekrar?.n || 1, 1, 20, 1, 'adet')}${it.tekrar?.n > 1 ? surgu('tara', 'Aradaki boşluk', it.tekrar.ara || 0, -200, 800) + radyo('Sıralama yönü', 'tyon', { x: 'Yan yana', y: 'Alt alta' }, it.tekrar.yon || 'x') : ''}</div></details>
      <div class="ikili2">${dugme('kopya', 'Kopyala')}${dugme('sil', 'Sil')}</div></fieldset>`;
  }
  function kulpForm() {
    const g = grp(); if (!g) return `<fieldset><legend>Kulplar</legend><p class="soluk kucuk">Çizimde bir kulba dokunun: sürükleyip yerini, buradan modelini, boyunu ve rengini değiştirin.</p>${Object.values(k.gruplar).some(q => q.kulp?.model === 'gizli' && !q.kulpsuz) ? `<div class="ikili2">${dugme('kulpekle', 'Kulpsuz kapağa kulp ekle')}</div>` : ''}</fieldset>`;
    const q = g.kulp, n = g.pan, t = tur(), a = kulpAyari(d.p, t, sec.gr), K = KULP[q.model], uz = q.yon === 'y' ? n.h : n.w;
    return `<fieldset class="secim-kutu"><legend>${t === 'cekmece' ? 'Seçili çekmecenin kulbu' : 'Seçili kapağın kulbu'}</legend>
      ${radyo('Nereye uygulansın?', 'kapsam', { hepsi: t === 'cekmece' ? 'Bütün çekmeceler' : 'Bütün kapaklar', tek: t === 'cekmece' ? 'Yalnız bu çekmece' : 'Yalnız bu kapak' }, kapsam)}
      ${radyo('Model', 'kmodel', Object.fromEntries(Object.entries(KULP).map(([m, o]) => [m, o.ad])), a.model)}
      ${q.gomme ? '<p class="not">Sürgülü kapakta kulp çıkıntı yapamaz, gömme yapılır.</p>' : ''}
      ${q.model === 'gizli' ? '' : `${K.sabitRenk ? '' : radyo('Renk', 'krenk', KULP_RENK, q.renk)}
      ${q.model === 'boydan' && !q.gomme ? '' : surgu('kboy', K.donen ? 'Boy' : 'Çap', q.boy, q.gomme ? 60 : K.boy[0], Math.min(q.gomme ? 1200 : K.boy[1], uz - 8))}
      ${q.model === 'boydan' && !q.gomme ? '' : (q.yan ? surgu('kkenar', 'Kenardan', Math.round(q.yan * (n.x + q.yan * n.w / 2 - q.hx)), Math.ceil(q.yw / 2), n.w - q.yw / 2) : surgu('ku', 'Soldan', Math.round(q.hx - n.x + n.w / 2), Math.ceil(q.yw / 2), n.w - q.yw / 2)) + surgu('kv', 'Alttan', Math.round(q.hy - n.y + n.h / 2), Math.ceil(q.yh / 2), n.h - q.yh / 2)}
      ${K.donen && !q.gomme ? radyo('Yön', 'kyon', { y: 'Dikey', x: 'Yatay' }, q.yon) : ''}${!q.yan && q.model !== 'boydan' ? radyo('Adet', 'kadet', { 1: 'Tek', 2: 'Çift' }, q.adet || 1) : ''}`}
      <div class="ikili2">${dugme('kulpsifir', 'Bu ayarları sıfırla')}</div></fieldset>`;
  }
  function formCiz() {
    const p = d.p; k ??= kur(p); const o = document.activeElement, od = form.contains(o) && (o.id ? '#' + o.id : ['is', 'motif', 'arac', 'oge'].filter(a => o.dataset[a]).map(a => `[data-${a}="${o.dataset[a]}"]`)[0] || (o.name && `[name="${o.name}"]:checked`)), it = oge(), l = D.dolular(p), yl = D.yazilabilir(p); if (sec && !it && !grp()) sec = null;
    galeri ||= Object.keys(D.MOTIF).map(resim).join('');
    form.innerHTML = `<div class="tas-bas"><h2 class="yz-bas">Desen ve kulp</h2>${gecmisHtml('z', d.gecmisVar(), d.ileriVar())}<button type="button" class="btn" data-is="kapat">Bitti</button></div>
    <div role="status" class="yz-durum">${uyarilar()}</div>
    ${yl.length > 1 ? radyo('Hangi yüz?', 'yuz', Object.fromEntries(yl.map(a => [a, D.YUZEY[a]])), yz) : ''}
    ${it ? ogeForm(it) : ''}${kulpVar() ? kulpForm() : ''}
    <fieldset><legend>Hazır desen ekle</legend><div class="sekiller motifler">${galeri}</div></fieldset>
    <fieldset><legend>Yazı ekle</legend><div class="yz-yazi"><input id="z-yeni" maxlength="60" aria-label="Eklenecek yazı" placeholder="İsim, tarih veya söz" autocomplete="off">${dugme('yaziekle', 'Ekle')}</div></fieldset>
    <fieldset><legend>Kendiniz çizin</legend><div class="secenek">${Object.entries(ARAC).map(([a, b]) => `<button type="button" class="arac" data-arac="${a}" aria-pressed="${a === arac}">${b}</button>`).join('')}</div>
      <p class="soluk kucuk">${arac === 'sec' ? 'Bir araç seçip çizim alanında sürükleyin. Araç açık kaldıkça çizgiler aynı desene eklenir.' : 'Çizim alanında sürükleyin. Bitince “Seç ve taşı”ya basıp deseni taşıyın veya boyutlandırın.'}</p>
      ${onay('izgara', 'Yarım santimlik ızgaraya otursun', izgara)}
      <div class="alan"><label for="z-dosya">Kendi çiziminizi yükleyin (SVG)</label><input type="file" id="z-dosya" accept=".svg,image/svg+xml"></div></fieldset>
    ${l.length ? `<fieldset><legend>Eklediğiniz desenler (${l.length})</legend><ul class="yz-liste">${l.map(q => `<li><button type="button" data-oge="${q.id}" aria-pressed="${q === it}"><b>${kac(D.desenAdi(q))}</b><span>${D.YUZEY[q.yuzey]}, ${cm(Math.round(q.g))} × ${cm(Math.round(q.h))} cm</span></button></li>`).join('')}</ul></fieldset>` : ''}`;
    uyari = ''; if (od) form.querySelector(od)?.focus({ preventScroll: true });
  }
  function alanYaz(id, v) { // sürgü ve sayı kutusu: mm veya derece
    const p = d.p, it = oge(), S = D.DESEN_SINIR; if (!Number.isFinite(v)) return false;
    if (id[0] === 'k' && id !== 'kal') { const g = grp(), n = g?.pan, q = g?.kulp; if (!g) return false; if (id === 'kboy') kulpYaz({ boy: v }); if (id === 'kkenar') kulpYaz({ kenar: v }); if (id === 'ku') kulpYaz({ u: v / n.w }); if (id === 'kv') kulpYaz({ v: v / n.h }); d.hafif(); ciz(); return true; }
    if (!it) return false; const b = sinir(), r = it.h / it.g;
    if (id === 'g') { it.g = sik(v, ...S.g); if (it.tur !== 'yazi' && oranli) it.h = sik(it.g * r, ...S.h); } else if (id === 'h') { it.h = sik(v, ...S.h); if (it.tur === 'yazi' || oranli) it.g = sik(it.h / r, ...S.g); }
    else if (id === 'x') it.u = sik(v / (b.x1 - b.x0), 0, 1); else if (id === 'y') it.v = sik(v / (b.y1 - b.y0), 0, 1); else if (id === 'aci') it.aci = sik(v, -180, 180); else if (id === 'kal') it.kal = sik(v, ...S.kal); else if (id === 'adim') it.adim = sik(v, ...S.adim);
    else if (id === 'tn') it.tekrar = v > 1 ? { ara: 40, yon: 'x', ...it.tekrar, n: Math.round(sik(v, 1, 20)) } : undefined; else if (id === 'tara' && it.tekrar) it.tekrar.ara = v;
    if (!it.tekrar) delete it.tekrar; cizilen = null; d.desen(); ciz(false); return true;
  }
  const deger = id => { const it = oge(), b = sinir(), g = grp(); if (id === 'kboy') return g.kulp.boy; if (!it) return null; const [x, y] = D.merkezi(d.p, it); return { g: it.g, h: it.h, x: x - b.x0, y: y - b.y0, aci: it.aci || 0, kal: it.kal, adim: it.adim, tn: it.tekrar?.n || 1, tara: it.tekrar?.ara }[id]; };
  function esitle(ha) { for (const e of form.querySelectorAll('input[id^="z-"][type=range]')) { const id = e.id.slice(2), v = deger(id); if (v === null || v === undefined || !Number.isFinite(v)) continue; const n = form.querySelector('#w-' + id); if (e !== ha) e.value = v; if (n !== ha) n.value = y1(v / +e.dataset.o); } form.querySelector('.yz-durum').innerHTML = uyarilar(); }
  form.addEventListener('input', e => {
    const t = e.target, id = t.id.slice(2);
    if (t.type === 'range') { d.kaydet('yz' + id); alanYaz(id, +t.value); const n = form.querySelector('#w-' + id); if (n) n.value = y1(t.value / t.dataset.o); esitle(t); }
    else if (id === 'yazi') { const it = oge(); d.kaydet('yzyazi'); const o = it.g / yaziEni(it); it.yazi = t.value; it.g = sik(yaziEni(it) * o, ...D.DESEN_SINIR.g); d.desen(); ciz(false); }
  });
  form.addEventListener('change', e => {
    const t = e.target, id = t.id.slice(2), it = oge(), v = t.value;
    if (t.type === 'range') { d.yeniAdim(); return d.hepsi(); }
    if (t.type === 'number') { if (v === '') { t.value = y1(form.querySelector('#z-' + id).value / t.dataset.o); return; } const tek = !it?.tekrar; d.kaydet(); alanYaz(id, +v * t.dataset.o); if (id === 'tn' && tek === !!oge()?.tekrar) return d.hepsi(); // boşluk ayarı görünür veya kalkar
      esitle(t); const g = deger(id); if (Number.isFinite(g)) t.value = y1(g / t.dataset.o); return d.sakla(); } // form yeniden çizilmez, tıklanan düğme kaybolmasın
    if (id === 'yazi') { d.yeniAdim(); return d.sakla(); } if (id === 'yeni') return; if (id === 'dosya') { if (t.files[0]) dosyaAl(t.files[0]); return; }
    if (id === 'oranli') { oranli = t.checked; return ciz(false); } if (id === 'izgara') { izgara = t.checked; return; }
    const ad = t.name?.slice(2); if (ad === 'yuz') { yz = v; sec = null; cizilen = null; bak = null; alt = ''; ciz(); formCiz(); return d.bak(yz); } if (ad === 'kapsam') { kapsam = v; return; }
    d.kaydet();
    if (ad === 'kmodel') { kulpYaz({ model: v, boy: undefined, yon: undefined, ...(KULP[v].renk !== undefined && { renk: undefined }) }); } else if (ad === 'krenk') kulpYaz({ renk: v }); else if (ad === 'kyon') kulpYaz({ yon: v }); else if (ad === 'kadet') kulpYaz({ adet: +v });
    else if (it) { if (ad === 'font') { it.font = v; it.g = yaziEni(it); } else if (ad === 'renk') it.renk = v; else if (ad === 'tyon') it.tekrar.yon = v; else if (id === 'dolu') it.dolu = t.checked; else if (id === 'ayna') it.ayna = t.checked || undefined; }
    d.hepsi();
  });
  form.addEventListener('keydown', e => { if (e.target.id === 'z-yeni' && e.key === 'Enter') { e.preventDefault(); yaziEkle(e.target.value); } });
  form.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const is = b.dataset.is, it = oge();
    if (b.id === 'z-geri' || b.id === 'z-ileri') return b.id === 'z-geri' ? d.geri() : d.ileriAl(); if (b.dataset.motif) { arac = 'sec'; cizilen = null; motifEkle(b.dataset.motif); form.scrollIntoView?.({ block: 'nearest' }); d.basa(); return; }
    if (b.dataset.arac) { arac = b.dataset.arac; cizilen = null; if (arac !== 'sec') { sec = null; d.cizimeGec(); } ciz(false); return formCiz(); }
    if (b.dataset.oge) { const q = d.p.desen.find(a => a.id === b.dataset.oge); arac = 'sec'; cizilen = null; if (q.yuzey !== yz) { yz = q.yuzey; bak = null; d.bak(yz); } sec = { t: 'd', id: q.id }; ciz(); formCiz(); return d.basa(); }
    if (is === 'kapat') return d.kapat(); if (is === 'yaziekle') { yaziEkle(form.querySelector('#z-yeni').value); return d.basa(); } if (is === 'sil') return sil(); if (is === 'kopya') return kopyala();
    if (is === 'ortax' || is === 'ortay') { d.kaydet(); const s = sinir(), [x, y] = D.merkezi(d.p, it), q = k.yuz.filter(a => a.yuzey === yz).find(a => Math.abs(a.x - x) <= a.w / 2 && Math.abs(a.y - y) <= a.h / 2 && a.w > it.g && a.h > it.h) || { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2 }; koy(it, is === 'ortax' ? q.x : x, is === 'ortay' ? q.y : y); return d.hepsi(); }
    if (is === 'kulpekle') { const [gr, g] = Object.entries(k.gruplar).find(q => q[1].kulp?.model === 'gizli' && !q[1].kulpsuz); sec = { t: 'k', gr }; kapsam = 'tek'; d.kaydet(); const komsu = Object.values(k.gruplar).find(q => q.kulp && q.kulp.model !== 'gizli' && q.kulp.tur === g.kulp.tur)?.kulp; (d.p.kulpOzel ??= {})[gr] = { ...d.p.kulpOzel[gr], model: komsu?.model || 'siyah' }; return d.hepsi(); }
    if (is === 'kulpsifir') { d.kaydet(); const t = tur(); if (kapsam === 'tek') delete d.p.kulpOzel?.[sec.gr]; else { if (d.p.kulpAyar) d.p.kulpAyar[t] = {}; for (const gr of Object.keys(d.p.kulpOzel || {})) if ((k.gruplar[gr]?.kulp?.tur === 'cekmece' ? 'cekmece' : 'kapak') === t) delete d.p.kulpOzel[gr]; } return d.hepsi(); }
  });
  form.addEventListener('toggle', e => { if (e.target.classList.contains('ayrinti')) ayrinti = e.target.open; }, true);
  new ResizeObserver(() => { if (svg.getBoundingClientRect().width) { bak = null; ciz(false); } }).observe(svg.parentElement);
  return {
    ciz, form: formCiz, yuz: () => yz,
    birak: () => { cizilen = null; sec = null; sur = null; }, // geri alınan çizgi yeni çizgiye eklenmesin
    ac(hedef) { const l = D.yazilabilir(d.p); k = kur(d.p); alt = ''; bak = null; sec = null; cizilen = null; arac = 'sec'; uyari = ''; yz = hedef === 'kulp' ? 'on' : ilkYer(d.p).yuzey; if (d.p.desen?.length && hedef !== 'kulp') yz = d.p.desen[0].yuzey; if (k.yuz.some(q => q.yuzey === 'on') && !d.p.desen?.length) yz = 'on'; if (!l.includes(yz)) yz = l[0];
      if (hedef === 'kulp') { const kl = Object.entries(k.gruplar).filter(a => a[1].kulp && !a[1].kulpsuz), q = kl.find(a => a[1].kulp.model !== 'gizli') || kl[0]; if (q) { sec = { t: 'k', gr: q[0] }; kapsam = 'hepsi'; } } },
  };
}
