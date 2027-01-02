// Atölye dosyaları: her düz parçanın gerçek dış hattı, üstüne düşen desen, delikler ve DXF/SVG çıktısı.
// Ölçüler mm. Koordinatlar parçanın sol alt köşesinden başlar, yüze karşıdan bakılır, y yukarıdır.
import { kenarYazi, bicak } from './tabla-kenar.js';
import { MALZEME } from './ayar.js';
import { kur, malz, CERCEVE, KAPAKLAR, cekmeceYuzeyi, bantYeri, camAyna, grupYuzu, kolAdi } from './mobilya.js';
import { katla } from './teker.js';
import { icinde } from './serbest-model.js';
import { desenYolu, kopyaYerleri, merkezi, dolular, desenAdi, yaziFont } from './desen.js';

const y2 = v => Math.round(v * 100) / 100 + 0, RAD = Math.PI / 180;
// Çizgiyi çokgenin içinde kalan parçalarına böler (içbükey tablada da doğru çalışır)
export function icteKalan(l, cok) {
  const s = []; let c = null;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = [0, 1];
    for (let j = 0; j < cok.length; j++) { const e = cok[j], f = cok[(j + 1) % cok.length], ex = f[0] - e[0], ey = f[1] - e[1], n = dx * ey - dy * ex; if (Math.abs(n) < 1e-12) continue; const u = ((e[0] - a[0]) * ey - (e[1] - a[1]) * ex) / n, v = ((e[0] - a[0]) * dy - (e[1] - a[1]) * dx) / n; if (u > 0 && u < 1 && v >= 0 && v <= 1) t.push(u); }
    t.sort((p, q) => p - q);
    for (let j = 1; j < t.length; j++) {
      if (t[j] - t[j - 1] < 1e-9) continue; const m = (t[j] + t[j - 1]) / 2; if (!icinde(cok, a[0] + dx * m, a[1] + dy * m)) { c = null; continue; }
      const p = [a[0] + dx * t[j - 1], a[1] + dy * t[j - 1]], q = [a[0] + dx * t[j], a[1] + dy * t[j]]; if (!c || Math.hypot(c.at(-1)[0] - p[0], c.at(-1)[1] - p[1]) > 1e-6) s.push(c = [p]); c.push(q);
    }
  }
  return s;
}
// Kapalı bir alanı dışbükey parçaya göre keser (içi boşaltılacak alanlar)
function alanKes(l, cok) {
  let alan = 0; cok.forEach(([x, y], i) => { const [a, b] = cok[(i + 1) % cok.length]; alan += x * b - a * y; }); const yon = Math.sign(alan) || 1; let s = l;
  for (let i = 0; i < cok.length && s.length; i++) {
    const [ex, ey] = cok[i], [fx, fy] = cok[(i + 1) % cok.length], ic = ([x, y]) => yon * ((fx - ex) * (y - ey) - (fy - ey) * (x - ex)), o = [];
    s.forEach((p, j) => { const q = s[(j + 1) % s.length], a = ic(p), b = ic(q); if (a >= 0) o.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); s = o;
  }
  return s.length > 2 ? [...s, s[0]] : null;
}
const disbukey = c => { let y = 0; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length], d = c[(i + 2) % c.length], n = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]); if (Math.abs(n) < 1e-6) continue; if (y && Math.sign(n) !== y) return false; y = Math.sign(n); } return true; };

const KAPAK = /kapak$|Çekmece önü|Kepenk|^Cam çerçeve/i;
// Kulbun delikleri ve cepleri (parçanın dünya koordinatında)
function kulpIsle(g, yol, delik) {
  const q = g.kulp; if (!q || g.kulpsuz || q.model === 'gizli') return;
  const d = q.yon === 'y', b = q.boy, del = (x, y) => delik.push({ x, y, cap: 5, derin: 0, ad: 'Kulp vidası', arka: false }), cift = (X, k) => { for (const i of [-1, 1]) del(X + (d ? 0 : i * k), q.hy + (d ? i * k : 0)); };
  for (const X of q.adet === 2 ? [g.pan.x - g.pan.w / 4, g.pan.x + g.pan.w / 4] : [q.hx]) {
    if (q.gomme || q.model === 'oyuk') { const r = 13, l = b / 2 - r, a = []; for (const s of [1, -1]) for (let i = 0; i <= 12; i++) { const t = (s > 0 ? -90 : 90) * RAD + i / 12 * Math.PI, u = s * l + Math.cos(t) * r, v = Math.sin(t) * r; a.push(d ? [X - v, q.hy + u] : [X + u, q.hy + v]); } yol.push({ yol: [...a, a[0]], cap: 6, tip: 'cep', ad: q.gomme ? 'Gömme kulp yuvası' : 'Oyuk kulp' }); }
    else if (q.model === 'siyah') cift(X, b / 2 - 12); else if (q.model === 'ince') cift(X, b / 2 - 4); else if (q.model === 'yay') cift(X, b / 2); else if (q.model === 'deri') cift(X, b / 2 - 7);
    else if (q.model === 'kabuk') for (const i of [-1, 1]) del(X + i * b * 0.3, q.hy + b * 0.1); else if (q.model === 'halka') del(X, q.hy + b / 2 - 4); else if (q.model !== 'boydan') del(X, q.hy);
  }
}
const YUVA_ARA = 40, EK_UZAK = 17.5 + 20; // varsayım: iki yuvanın merkezi en az 40 mm aralıklı; yuvanın kenarı cam çerçevenin ek yerinden en az 20 mm uzakta
// ekler: cam çerçevede dikey ve yatay parçanın birleştiği yerler (x)
function menteseIsle(g, x0, x1, y0, y1, delik, raflar = [], ekler = [], uyari = []) { // 35 mm menteşe yuvası, arka yüzden 13 mm derin
  const y = g.pan, cok = (a, n) => [...Array(n).keys()].map(i => a[0] + (a[1] - a[0]) * i / (n - 1)), pay = v => Math.max(20, Math.min(100, v * 0.2)), del = (x, Y) => delik.push({ x, y: Y, cap: 35, derin: 13, ad: 'Menteşe yuvası', arka: true });
  const boy = g.mh || y1 - y0; // eğimli kapakta menteşe kenarının boyu
  const bos = Y => raflar.every(r => Math.abs(Y - r) >= 33.9), sikisik = l => l.some((v, i) => i && Math.abs(v - l[i - 1]) < YUVA_ARA);
  // menteşe tablası rafa denk gelmesin; kaydırılan yuva öncekine yaklaşmasın
  const kaydir = (l, Y) => { const uzak = v => l.every(q => Math.abs(q - v) >= YUVA_ARA); l.push(bos(Y) ? Y : raflar.flatMap(r => [r - 34, r + 34]).filter(v => v >= y0 + 20 && v <= y1 - 20 && bos(v) && uzak(v)).sort((a, b) => Math.abs(a - Y) - Math.abs(b - Y))[0] ?? Y); return l; };
  const yakin = l => { if (sikisik(l)) uyari.push('İki menteşe yuvası birbirine çok yakın, yerlerini elle ayarlayın.'); return l; };
  if (g.tip === 'kapak' && !g.x0Kat) {
    const ilk = cok([y0 + pay(boy), y0 + boy - pay(boy)], boy > 1800 ? 4 : boy > 900 ? 3 : 2), kay = ilk.reduce(kaydir, []), l = yakin(sikisik(kay) ? ilk : kay);
    if (!l.every(bos)) uyari.push('Menteşe yuvası rafa denk geliyor, yerini elle ayarlayın.');
    for (const Y of l) del(g.yon < 0 ? x0 + 22.5 : x1 - 22.5, Y);
  } else if (g.tip === 'devrik') {
    const uzak = v => ekler.every(e => Math.abs(v - e) >= EK_UZAK - 1e-6), kenar = v => Math.min(v - x0, x1 - v), fark = (a, b) => Math.abs(a - b) < 0.01 ? 0 : a - b;
    const ekten = X => { if (uzak(X)) return X; const v = ekler.flatMap(e => [e - EK_UZAK, e + EK_UZAK]).filter(v => kenar(v) >= 20 && uzak(v)).sort((a, b) => fark(Math.abs(a - X), Math.abs(b - X)) || kenar(a) - kenar(b))[0]; if (v === undefined) uyari.push('Menteşe yuvası çerçevenin ek yerine denk geliyor, yerini elle ayarlayın.'); return v ?? X; };
    for (const X of yakin(cok([x0 + pay(y.w), x1 - pay(y.w)], y.w > 900 ? 3 : 2).map(ekten))) del(X, g.yon < 0 ? y1 - 22.5 : y0 + 22.5);
  }
}

// Parça parça dış hat ve işlem: [{ s, kat, o }]; aynı parçalar birleştirilmez (parça numarası ve plaka dosyası kullanır)
export function cncHam(p, k = kur(p)) {
  const hep = [], ds = dolular(p), ust = Math.max(...k.parcalar.map(s => s.p[1] + s.b[1] / 2));
  const uc = k.yuz.filter(q => q.yuzey === 'sag' || q.yuzey === 'sol');
  for (const s of k.parcalar) {
    if (s.sus || s.m === 'metal' || s.masif || MALZEME[malz(p, s.m)].levha === false) continue; // cam ve ayna CNC'ye girmez
    const kal = s.sekil ? s.kal : Math.min(...s.b), e = s.sekil ? { x: 0, y: 1, z: 2 }[s.eksen] : s.b.indexOf(kal), [px, py, pz] = s.p, r = s.r?.[2] && e === 1;
    // Dünya koordinatından yüzün iki eksenine: önden (x, y), üstten (x, -z), yandan (∓z, y)
    let yz = e === 2 ? 'on' : e === 1 ? 'ust' : px < 0 ? 'sol' : 'sag', dis;
    if (s.sekil) dis = s.sekil.map(([a, b]) => e === 2 ? [a + px, b + py] : e === 1 ? [a + px, b - pz] : yz === 'sag' ? [a - pz, b + py] : [-a + pz, b + py]);
    else { const [cx, cy, w, h] = e === 2 ? [px, py, s.b[0], s.b[1]] : e === 1 ? [px, -pz, s.b[0], s.b[2]] : [yz === 'sag' ? -pz : pz, py, s.b[2], s.b[1]]; dis = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]; }
    const X = dis.map(q => q[0]), Y = dis.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), yollar = [], yazilar = [], delikler = [], uyari = [];
    const g = s.grup && KAPAK.test(s.ad) ? k.gruplar[s.grup] : null;
    const islenir = yz === 'on' ? !!g && !g.ic && !camAyna(grupYuzu(p, g)) : r ? false : yz === 'ust' ? /tabla/i.test(s.ad) && py + kal / 2 > ust - 2 && k.yuz.some(q => q.yuzey === 'ust') : s.ad === 'Yan panel' && uc.some(q => q.yuzey === yz && Math.abs(Math.abs(px) + kal / 2 - q.n) < 3 && Math.abs(q.y - (y0 + y1) / 2) < 40 && Math.abs(q.x - (x0 + x1) / 2) < 3);
    if (islenir) for (const it of ds) if (it.yuzey === yz) {
      const [cx, cy] = merkezi(p, it), a = (it.aci || 0) * RAD, C = Math.cos(a), S = Math.sin(a), ad = desenAdi(it);
      for (const [ox, oy] of kopyaYerleri(it)) {
        const don = ([x, y]) => [cx + (x + ox) * C - (y + oy) * S, cy + (x + ox) * S + (y + oy) * C];
        if (it.tur === 'yazi') {
          const kose = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => don([i * it.g / 2, j * it.h * 0.36])), n = kose.filter(q => icinde(dis, ...q)).length, [mx, my] = don([0, 0]); if (!n && !icinde(dis, mx, my)) continue;
          if (n < 4) uyari.push(`“${it.yazi}” yazısı parçanın kenarından taşıyor`); if (icinde(dis, mx, my)) yazilar.push({ metin: it.yazi, x: mx - x0, y: my - y0, g: it.g, h: it.h, aci: it.aci || 0, dolu: it.dolu !== false, cap: it.kal, ayna: !!it.ayna, yazitipi: yaziFont(it, 100) }); continue;
        }
        for (const l of desenYolu(it)) {
          const q = l.map(don), xs = q.map(v => v[0]), ys = q.map(v => v[1]); if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...ys) < y0 || Math.min(...ys) > y1) continue;
          const kapali = l.length > 2 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 0.01, tam = q.every(v => icinde(dis, ...v));
          if (it.dolu && kapali) { const db = tam || disbukey(dis), c = tam ? q : db ? alanKes(q.slice(0, -1), dis) : null; if (c) yollar.push({ yol: c, cap: it.kal, tip: 'cep', ad }); if (db) continue; uyari.push(`${ad} kenardan taşıyor, oyulacak alanı elle sınırlayın`); }
          for (const c of icteKalan(q, dis)) yollar.push({ yol: c, cap: it.kal, tip: 'cizgi', ad });
        }
      }
    }
    if (g && s.ad !== 'Kepenk çıtası' && s.ad !== 'Kepenk tutamağı') { kulpIsle(g, yollar, delikler); // yeni modelde bir kapak birkaç bölümü örtebilir, arkasındaki rafların ön kenarı menteşeden kaçırılır
      const raflar = p.kolon ? k.parcalar.filter(q => /^(Raf|Cam raf|Eğimli raf)$/.test(q.ad) && q.kol === s.kol && Math.abs(q.p[0] - g.pan.x) < (q.b[0] + g.pan.w) / 2).map(q => q.p[1] - Math.sin(q.r?.[0] || 0) * q.b[2] / 2) : [];
      // Cam kapağın çerçevesinde delikler bütün kapağa göre bulunur, her parçaya kendi üstüne düşen kalır
      const cerceve = s.ad.startsWith('Cam çerçeve'), [a0, a1, b0, b1] = cerceve ? [g.pan.x - g.pan.w / 2, g.pan.x + g.pan.w / 2, g.pan.y - g.pan.h / 2, g.pan.y + g.pan.h / 2] : [x0, x1, y0, y1];
      menteseIsle(g, a0, a1, b0, b1, delikler, raflar, cerceve ? [a0 + CERCEVE, a1 - CERCEVE] : [], uyari);
      if (g.tip === 'kat' || g.acilim === 'katlanir') uyari.push('Kanat arası menteşenin yuvası dosyada yok, yeri elle işaretlenir.');
      if (cerceve) { const icinde = (x, y) => x > x0 && x < x1 && y > y0 && y < y1; delikler.splice(0, Infinity, ...delikler.filter(q => icinde(q.x, q.y))); yollar.splice(0, Infinity, ...yollar.filter(q => icinde(q.yol.reduce((t, v) => t + v[0], 0) / q.yol.length, q.yol.reduce((t, v) => t + v[1], 0) / q.yol.length))); } }
    for (const d of k.delikler) if (d.uretim && d.parca === s) delikler.push({ x: d.x, y: d.y, cap: d.cap, derin: 0, ad: 'Kablo geçiş deliği', arka: false });
    const yer = q => [y2(q[0] - x0), y2(q[1] - y0)];
    const o = { ad: s.keson ? kolAdi(s) : s.ad, en: y2(x1 - x0), boy: y2(y1 - y0), kal, malzeme: MALZEME[malz(p, s.m)].ad, bant: bantYeri(p, s), dis: dis.map(yer), yollar: yollar.map(q => ({ ...q, yol: q.yol.map(yer) })), yazilar, delikler: delikler.map(q => { const [x, y] = yer([q.x, q.y]); return { ...q, x, y }; }), islem: '', uyari: [...new Set(uyari)] };
    if (g) { const st = s.ad === 'Çekmece önü' ? g.islem || cekmeceYuzeyi(p) : g.yuzey || p.kapak; if (st && st !== 'duz') o.islem = `Yüzey: ${KAPAKLAR[st].toLocaleLowerCase('tr')}`; }
    if (s.kenar?.w) { o.kenar = `Kenar işlemi: ${kenarYazi(s.kenar)}, ${Math.round(s.kenar.boy)} mm çevre, ${bicak(s.kenar)}; atölye bıçağına göre doğrulanır`; o.islem = [o.islem, `Kenar: ${kenarYazi(s.kenar)}`].filter(Boolean).join(', '); } // dış hat değişmez
    for (const [ad, kat] of katla(s) || [[o.ad, 0]]) { const q = !kat ? o : { ...o, ad, kal: kal / 2, ...(kat === 2 && { bant: '', yollar: [], yazilar: [], uyari: [] }) }; hep.push({ s, kat, o: q }); } // alt kata yalnız boydan boya delik açılır; kenar profili yapıştırmadan sonra işlenir
  }
  return hep;
}
export function cncParcalar(p, k) {
  const L = new Map();
  for (const { o } of cncHam(p, k)) { const a = JSON.stringify(o); L.has(a) ? L.get(a).adet++ : L.set(a, { id: 'p' + (L.size + 1), ...o, adet: 1 }); }
  return [...L.values()].sort((a, b) => (b.yollar.length + b.yazilar.length > 0) - (a.yollar.length + a.yazilar.length > 0));
}

const grupla = l => { const m = {}; for (const y of l) (m[y.ad + y.cap] ??= []).push(y); return Object.values(m); }; // iç içe alanlarda içteki ada olarak kalır
export const kac = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const yolD = (l, h) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${y2(x)} ${y2(h - y)}`).join('');
// Kesilen katmanlar: bir parçanın ya da bütün bir levhanın (ortak koordinatta) dış hatları, yolları, yazıları ve delikleri
export const parcaSvg = (ps, h) => `<g id="DIS_HAT" fill="none" stroke="#1d3f9e" stroke-width="2">${ps.map(q => `<path d="${yolD(q.dis, h)}Z"/>`).join('')}</g>
<g id="YOLLAR" stroke="#c42a18" stroke-linecap="round" stroke-linejoin="round">${ps.map(q => grupla(q.yollar.filter(y => y.tip === 'cep')).map(l => `<path d="${l.map(y => yolD(y.yol, h) + 'Z').join('')}" fill="#c42a18" fill-opacity=".35" fill-rule="evenodd" stroke-width="1"/>`).join('') + q.yollar.filter(y => y.tip !== 'cep').map(y => `<path d="${yolD(y.yol, h)}" fill="none" stroke-width="${y.cap}"/>`).join('')).join('')}</g>
<g id="YAZI" fill="#c42a18" text-anchor="middle">${ps.flatMap(q => q.yazilar).map(t => `<text transform="translate(${y2(t.x)} ${y2(h - t.y)}) rotate(${-t.aci})${t.ayna ? ' scale(-1 1)' : ''}" y="${y2(t.h * 0.34)}" textLength="${y2(t.g)}" lengthAdjust="spacingAndGlyphs" font-family="Archivo, Arial, sans-serif" font-weight="600" font-size="${y2(t.h)}">${kac(t.metin)}</text>`).join('')}</g>
<g id="DELIK" fill="none" stroke="#121a33" stroke-width="1">${ps.flatMap(q => q.delikler).map(d => `<circle cx="${d.x}" cy="${y2(h - d.y)}" r="${d.cap / 2}"${d.arka ? ' stroke-dasharray="5 3"' : ''}/>`).join('')}</g>`;
export function cncSvg(q) {
  const pay = 10, W = y2(q.en + 2 * pay), H = y2(q.boy + 2 * pay), h = q.boy;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="${-pay} ${-pay} ${W} ${H}" role="img" aria-label="${kac(q.ad)}, ${q.en} × ${q.boy} mm">
${q.kenar ? `<desc id="KENAR_NOTU">${kac(q.kenar)}</desc>\n` : ''}${parcaSvg([q], h)}
</svg>`;
}
// R12 ASCII DXF, birim mm. Katmanlar: DIS_HAT, KESICI_x, CEP_x, YAZI, DELIK_x, DELIK_ARKA_x, BILGI (kesilmez)
// Ortak yazıcı: katman tanımlar, çizgi, parça ve açıklama yazar
export function dxfYazici() {
  const v = [], kat = new Map([['DIS_HAT', 5]]), yaz = (...c) => v.push(...c), n = x => (Math.round(x * 1000) / 1000 + 0).toString(), ek = (ad, renk) => { if (!kat.has(ad)) kat.set(ad, renk); return ad; }, cap = c => String(c).replace(/\D/g, '_');
  const kacis = s => String(s).replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]/g, c => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const cizgi = (l, ad, kapat) => { const a = l[0], z = l.at(-1), es = l.length > 2 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.02; yaz(0, 'POLYLINE', 8, ad, 66, 1, 10, 0, 20, 0, 30, 0, 70, es || kapat ? 1 : 0); for (const [x, y] of es ? l.slice(0, -1) : l) yaz(0, 'VERTEX', 8, ad, 10, n(x), 20, n(y), 30, 0); yaz(0, 'SEQEND', 8, ad); };
  return { cizgi, kat: ek, metin: (x, y, boy, t, ad) => yaz(0, 'TEXT', 8, ad, 10, n(x), 20, n(y), 30, 0, 40, n(boy), 1, kacis(t)),
    parca(q, dx = 0, dy = 0) {
      const T = ([x, y]) => [x + dx, y + dy]; cizgi(q.dis.map(T), 'DIS_HAT', true);
      for (const y of q.yollar) if (y.yol.length > 1) cizgi(y.yol.map(T), ek((y.tip === 'cep' ? 'CEP_' : 'KESICI_') + cap(y.cap), y.tip === 'cep' ? 6 : 1), y.tip === 'cep');
      for (const d of q.delikler) yaz(0, 'CIRCLE', 8, ek((d.arka ? 'DELIK_ARKA_' : 'DELIK_') + cap(d.cap), 3), 10, n(d.x + dx), 20, n(d.y + dy), 30, 0, 40, n(d.cap / 2));
      for (const t of q.yazilar) { const a = t.aci * RAD, u = (i, j) => T([t.x + i * Math.cos(a) - j * Math.sin(a), t.y + i * Math.sin(a) + j * Math.cos(a)]), [x1, y1] = u(-t.g / 2, -t.h * 0.35), [x2, yy] = u(t.g / 2, -t.h * 0.35); yaz(0, 'TEXT', 8, ek('YAZI', 2), 10, n(x1), 20, n(y1), 30, 0, 40, n(t.h * 0.7), 1, kacis(t.metin), 50, n(t.aci), 71, t.ayna ? 2 : 0, 72, 5, 11, n(x2), 21, n(yy), 31, 0); }
    },
    bitir: () => [0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, kat.size, ...[...kat].flatMap(([ad, r]) => [0, 'LAYER', 2, ad, 70, 0, 62, r, 6, 'CONTINUOUS']), 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES', ...v, 0, 'ENDSEC', 0, 'EOF', ''].join('\r\n') };
}
export function cncDxf(liste) { // parçalar yan yana, levhaya dizilmeden
  const d = dxfYazici(); let dx = 0, dy = 0, satir = 0;
  for (const q of liste) {
    if (dx && dx + q.en > 6000) { dx = 0; dy += satir + 160; satir = 0; }
    d.parca(q, dx, dy);
    d.metin(dx, dy + q.boy + 25, 30, `${q.ad}, ${q.en} x ${q.boy} x ${q.kal} mm, ${q.adet} adet, ${q.malzeme}`, d.kat('BILGI', 8));
    if (q.kenar) d.metin(dx, dy + q.boy + 75, 30, q.kenar, d.kat('KENAR_NOTU', 4));
    dx += q.en + 120; satir = Math.max(satir, q.boy);
  }
  return d.bitir();
}
