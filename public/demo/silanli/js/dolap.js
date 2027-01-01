// Hazır dolapların modeli: her sütunun kendi genişliği, boyu, derinliği ve bölümleri vardır. Ölçüler mm.
// p.kolon: [{ id, w (iç genişlik), h? (dış boy), d? (derinlik), bol: [{ id, t, h (iç boy), n?, s? (yapım seçeneği), sabit? }], kapak: [{ a, b, ac? }] }]
// bol alttan üste sıralıdır. Kapak a..b bölümlerini birlikte örter. h ve d yoksa dolabın ölçüsü geçerlidir.
import { FIYAT } from './ayar.js';
import { T, TIPLER, kutu, cephe, surguKapak, kabarti, oranlar, acilimUygun } from './mobilya.js';

export const LIM = { w: [200, 1230], bolum: 120, raf: 120, cekmece: 100, kolon: 8, kolonH: 350, kolonD: 200, bol: 10 };
// enaz: kullanışlı en küçük iç boy, altı uyarı verir. ara: raf arası ya da çekmece başına en küçük boy
export const BOLUM = {
  bos: { ad: 'Açık' },
  raf: { ad: 'Raflı', ic: 'raf', hedef: 320 },
  cekmece: { ad: 'Çekmeceli', ic: 'cekmece', hedef: 230 },
  ceket: { ad: 'Ceket ve gömlek', kisa: 'Ceket', ic: 'aski', enaz: 1000, oner: 1050, gar: true },
  elbise: { ad: 'Elbise ve palto', kisa: 'Elbise', ic: 'aski', enaz: 1500, oner: 1550, gar: true },
  pantolon: { ad: 'Pantolon', ic: 'pantolon', enaz: 700, oner: 750, gar: true },
  katli: { ad: 'Katlı giysi', kisa: 'Katlı', ic: 'raf', ara: 300, hedef: 330, gar: true },
  camasir: { ad: 'Çamaşır ve çorap', kisa: 'Çamaşır', ic: 'cekmece', ara: 150, hedef: 190, gar: true },
  ayakkabi: { ad: 'Ayakkabı', ic: 'ayakkabi', ara: 180, hedef: 200, gar: true },
  valiz: { ad: 'Çanta, valiz, yorgan', kisa: 'Valiz', enaz: 400, oner: 420, gar: true },
};
// Bölümün yapım seçeneği (b.s). İlki varsayılandır ve saklanmaz
export const SECENEK = {
  ayakkabi: { egik: { ad: 'Eğimli raf' }, duz: { ad: 'Düz raf' } },
  pantolon: { askilik: { ad: 'Çekmeli askılık', enaz: 700 }, boru: { ad: 'Boru, katlı', enaz: 700 }, boy: { ad: 'Boru, boydan', enaz: 1200 } },
};
export const secenek = b => SECENEK[b.t] && (SECENEK[b.t][b.s] ? b.s : Object.keys(SECENEK[b.t])[0]);
const gerekli = b => SECENEK[b.t]?.[secenek(b)].enaz || BOLUM[b.t].enaz; // kullanışlı en küçük iç boy
export const bolumler = tip => Object.entries(BOLUM).filter(([k, b]) => tip === 'dolap' ? !['raf', 'cekmece'].includes(k) : !b.gar).map(q => q[0]);
export const sayili = t => ['raf', 'cekmece', 'ayakkabi'].includes(BOLUM[t].ic); // raf veya çekmece sayısı seçilen bölüm
const rafli = t => ['raf', 'ayakkabi'].includes(BOLUM[t].ic);
const ayakBoy = p => p.ayak === 'baza' ? 70 : 150, top = l => l.reduce((a, b) => a + b, 0), sik = (v, a, b) => Math.min(b, Math.max(a, v)), sm = v => (v / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
export const kolBoy = (p, k) => k.h || p.y, kolDer = (p, k) => k.d || p.d, icBoy = (p, k) => kolBoy(p, k) - ayakBoy(p) - 2 * T;
export const enAz = b => b.t === 'ayakkabi' ? Math.max(LIM.bolum, b.n * 150) : BOLUM[b.t].ic === 'raf' ? (b.n + 1) * LIM.raf + b.n * T : BOLUM[b.t].ic === 'cekmece' ? Math.max(LIM.bolum, b.n * (LIM.cekmece + 3) + 1) : LIM.bolum;
const kolEnAz = (p, k) => ayakBoy(p) + 2 * T + top(k.bol.map(enAz)) + (k.bol.length - 1) * T;
export const uygunSayi = (t, h) => { const B = BOLUM[t], n = Math.round(h / B.hedef) - (B.ic === 'raf' ? 1 : 0), m = B.ic === 'raf' ? Math.floor((h - LIM.raf) / (LIM.raf + T)) : Math.floor((h - 1) / (B.ic === 'ayakkabi' ? 150 : LIM.cekmece + 3)); return sik(n, 1, Math.max(1, Math.min(8, m))); };
const yeniId = l => { const s = new Set(l.map(q => q.id)); let i = 0; while (s.has(i)) i++; return i; };

// Parçaları toplam ölçüye dağıtır: önce serbest olanlar oranlı değişir, yetmezse elle yazılanlar da
function dagit(v, toplam, enaz, encok, sabit = []) {
  const r = v.map((q, i) => sik(q, enaz[i], encok[i]));
  for (let t = 0; t < 40; t++) {
    const f = toplam - top(r); if (Math.abs(f) < 0.005) break;
    const oynar = r.map((_, i) => i).filter(i => f > 0 ? r[i] < encok[i] - 1e-6 : r[i] > enaz[i] + 1e-6), l = [0, 1, 2].map(s => oynar.filter(i => (sabit[i] || 0) <= s)).find(q => q.length); if (!l) break;
    const S = top(l.map(i => r[i])); for (const i of l) r[i] = sik(r[i] + f * r[i] / S, enaz[i], encok[i]);
  }
  return r;
}
const cekmeceMi = b => BOLUM[b.t].ic === 'cekmece';
function bolDagit(p, k, tut = -1) { // tut: az önce elle değiştirilen bölüm
  const serbest = k.bol.some(b => !cekmeceMi(b) && !b.sabit), IH = icBoy(p, k) - (k.bol.length - 1) * T;
  dagit(k.bol.map(b => b.h), IH, k.bol.map(enAz), k.bol.map(() => 9999), k.bol.map((b, i) => i === tut ? 2 : b.sabit || serbest && cekmeceMi(b) ? 1 : 0)).forEach((h, i) => k.bol[i].h = h);
}
const enDagit = (p, tut = -1) => dagit(p.kolon.map(k => k.w), p.g - (p.kolon.length + 1) * T, p.kolon.map(() => LIM.w[0]), p.kolon.map(() => LIM.w[1]), p.kolon.map((k, i) => i === tut ? 2 : k.sabit ? 1 : 0)).forEach((w, i) => p.kolon[i].w = w);

// Bölümler verilen boya sığana kadar raf ve çekmece sayısını azaltır; azaltırsa true
function azalt(p, k, ust) {
  let oldu = false;
  for (let t = 0; t < 99 && kolEnAz(p, k) > ust; t++) { const b = k.bol.filter(b => b.n > 1).sort((u, v) => enAz(v) - enAz(u))[0]; if (b) b.n--; else { const r = k.bol.find(b => b.t === 'raf' || b.t === 'katli'); if (!r) break; r.t = 'bos'; delete r.n; } oldu = true; }
  return oldu;
}

// Ölçüleri kurallara uydurur. Dönen: kullanıcıya söylenecek nedenler
export function duzelt(p, tut = {}) {
  const not = [], S = TIPLER[p.tip], ad = S.ad, n = p.kolon.length, say = (a, v, [l, u], ne) => { const y = Math.round(sik(v || l, l, u)); if (v > u + 0.5) not.push(`${ad} ${ne} en çok ${sm(u)} cm olabilir.`); else if (v < l - 0.5) not.push(`${ad} ${ne} en az ${sm(l)} cm olabilir.`); p[a] = y; };
  const g0 = Math.ceil(n * LIM.w[0] + (n + 1) * T), g1 = Math.floor(n * LIM.w[1] + (n + 1) * T);
  say('g', p.g, S.g, 'genişliği'); if (p.g < g0 || p.g > g1) not.length = 0; say('y', p.y, S.y, 'yüksekliği'); say('d', p.d, S.d, 'derinliği'); // sütun sınırı daha darsa yalnız o söylenir
  if (p.g < g0) { not.push(`${n} sütun için genişlik en az ${sm(g0)} cm olmalı. Daha dar bir dolap için sütun silin.`); p.g = g0; }
  if (p.g > g1) { not.push(`${n} sütunla genişlik en çok ${sm(g1)} cm olur, raflar sarkar. Daha geniş bir dolap için sütun ekleyin.`); p.g = g1; }
  for (const k of p.kolon) { if (k.h) { k.h = Math.round(Math.max(LIM.kolonH, k.h)); if (k.h >= p.y) delete k.h; } if (k.d) { k.d = Math.round(Math.max(LIM.kolonD, k.d)); if (k.d >= p.d) delete k.d; } }
  for (const a of ['h', 'd']) { const A = a === 'h' ? 'y' : 'd'; if (p.kolon.every(k => k[a])) { const m = Math.max(...p.kolon.map(k => k[a])); if (m >= S[A][0]) p[A] = m; for (const k of p.kolon) if (k[a] >= m) delete k[a]; } } // en yüksek sütun dolabın boyudur
  for (const k of p.kolon) if (azalt(p, k, S.y[1])) not.push(`${ad} en çok ${sm(S.y[1])} cm yüksek olabilir. Bölümler sığsın diye raf veya çekmece sayısı azaltıldı.`);
  for (const k of p.kolon) { const e = Math.ceil(kolEnAz(p, k)); if (kolBoy(p, k) < e) { if (k.h && e < p.y) k.h = e; else { delete k.h; if (p.y < e) { p.y = e; } } not.push(`Bu bölümler için yükseklik en az ${sm(e)} cm olmalı. Daha alçak yapmak için bölüm silin veya raf azaltın.`); } }
  enDagit(p, tut.kolon); p.kolon.forEach((k, c) => bolDagit(p, k, c === tut.c ? tut.i : -1));
  for (const k of p.kolon) k.kapak = k.kapak.filter(q => q.a <= q.b && q.b < k.bol.length).sort((a, b) => a.a - b.a).filter((q, i, l) => !i || q.a > l[i - 1].b);
  return [...new Set(not)];
}

// Sütun ve sıra sayılı eski tasarımı bağımsız sütunlara çevirir; görünüş ve fiyat değişmez
export function yeniDuzen(ham) {
  if (!ham || ham.kolon || !ham.hucre) return ham;
  const { sutun, sira, hucre, ...p } = structuredClone(ham), or = oranlar(ham), w = (p.g - (sutun + 1) * T) / sutun, net = p.y - ayakBoy(p) - 2 * T - (sira - 1) * T;
  p.kolon = [...Array(sutun).keys()].map(c => ({ id: c, w, kapak: [...Array(sira).keys()].filter(r => hucre[`${c}-${r}`] === 1).map(r => ({ a: r, b: r })),
    bol: or.map((o, r) => { const h = net * o, t = hucre[`${c}-${r}`] === 2 ? p.tip === 'dolap' ? 'camasir' : 'cekmece' : p.tip === 'dolap' && h > 900 ? h >= 1500 ? 'elbise' : 'ceket' : 'bos'; return { id: r, t, h, ...(BOLUM[t].ic === 'cekmece' && { n: Math.max(1, Math.round(h / 260)) }) }; }) }));
  return p;
}

// --- Parçalar ---
const kapakAcilim = (p, q) => q.ac || p.acilim || 'mentese', kapakP = (p, q) => q.ac ? { ...p, acilim: q.ac } : p;
export const kapakBul = (k, i) => k.kapak.find(q => q.a <= i && i <= q.b);
export function yerler(p) { // sütun ve bölümlerin yeri (dolabın ortasına ve zemine göre)
  let x = -p.g / 2 + T; const ay = ayakBoy(p);
  return p.kolon.map(k => { const s = { x: x + k.w / 2, w: k.w, h: kolBoy(p, k), d: kolDer(p, k), ay, bol: [] }; let y = ay + T; for (const b of k.bol) { s.bol.push({ y, h: b.h }); y += b.h + T; } x += k.w + T; return s; });
}
function grupKaydir(g, dz) { if ('z' in g) g.z += dz; if (g.n !== undefined) g.n += dz; if (g.kulp && 'z' in g.kulp) g.kulp.z += dz; }

export function dolapKur(p) {
  const s = [], gruplar = {}, hucreler = [], Y = yerler(p), K = p.kolon, n = K.length, W = p.g, ay = ayakBoy(p), D = Math.max(...Y.map(q => q.d)), dik = i => i < n ? Y[i].x - Y[i].w / 2 - T / 2 : Y[n - 1].x + Y[n - 1].w / 2 + T / 2; let pantolon = 0;
  const oz = i => `${Y[i].h}|${Y[i].d}`, govde = []; for (let c = 0; c < n; c++) c && oz(c) === oz(c - 1) ? govde.at(-1).b = c : govde.push({ a: c, b: c }); // aynı boy ve derinlikteki sütunlar tek gövdedir
  const yaz = (z, f) => { const l = [], g = {}; f(l, g); for (const q of l) { q.p = [q.p[0], q.p[1], q.p[2] + z]; s.push(q); } for (const [k, v] of Object.entries(g)) { grupKaydir(v, z); gruplar[k] = v; } };
  const panel = (ad, i, h, d) => s.push(kutu(ad, T, h - ay, d, dik(i), ay + (h - ay) / 2, (d - D) / 2));
  panel('Yan panel', 0, Y[0].h, Y[0].d); panel('Yan panel', n, Y[n - 1].h, Y[n - 1].d);
  for (const { a } of govde.slice(1)) panel('Ara yan panel', a, Math.max(Y[a].h, Y[a - 1].h), Math.max(Y[a].d, Y[a - 1].d));
  for (const { a, b } of govde) yaz((Y[a].d - D) / 2, (s, gruplar) => {
    const d = Y[a].d, H = Y[a].h, x0 = dik(a) + T / 2, x1 = dik(b + 1) - T / 2, iw = x1 - x0, ox = (x0 + x1) / 2, IH = H - ay - 2 * T, oy = ay + (H - ay) / 2;
    s.push(kutu('Üst tabla', iw, T, d, ox, H - T / 2, 0, { damar: 'x' }), kutu('Alt tabla', iw, T, d, ox, ay + T / 2, 0, { damar: 'x' }));
    const an = Math.min(iw + 2 * T, IH) > 2080 ? 2 : 1, aw = iw / an; for (let i = 0; i < an; i++) s.push(kutu('Arkalık', aw, IH, 8, ox + (i - (an - 1) / 2) * aw, oy, -d / 2 + 6, { m: 'arka', damar: aw > 2080 ? 'x' : 'y' }));
    // Yan yana, aynı hizadaki sürgülü kapaklar birleşir
    const surgu = []; for (let c = a; c <= b; c++) for (const q of K[c].kapak) if (kapakAcilim(p, q) === 'surgu') { const y = Y[c].bol[q.a].y, u = Y[c].bol[q.b], h = u.y + u.h - y, e = surgu.find(z => z.b === c - 1 && Math.abs(z.y - y) < 1 && Math.abs(z.h - h) < 1); if (e) { e.b = c; e.l.push(q); } else surgu.push({ a: c, b: c, y, h, l: [q], q }); }
    const ray = surgu.filter(z => acilimUygun('surgu', dik(z.b + 1) - dik(z.a) - T, 0)), rayda = new Set(ray.flatMap(z => z.l)), ic = ray.length ? { d: d - 72, z: -26 } : { d: d - 30, z: -5 }, inc = kabarti(p) || 0;
    const arka = { d: d - 16 - T - inc, z: (4 - T - inc) / 2 }; // kapağın arkasında kalan raflar kapağa değmez
    for (let c = a + 1; c <= b; c++) s.push(kutu('Ara dikme', T, IH, ic.d, dik(c), oy, ic.z));
    for (let c = a; c <= b; c++) {
      const k = K[c], x = Y[c].x, cw = k.w;
      k.bol.forEach((bo, i) => {
        const { y, h } = Y[c].bol[i], kp = kapakBul(k, i), kid = `${k.id}-${bo.id}`, tur = BOLUM[bo.t].ic, r = kp ? ray.length ? ic : arka : ic, ro = r.d / 2 + r.z;
        hucreler.push({ k: kid, c, i, x, y: y + h / 2, w: cw, h, tur: kp ? 1 : tur === 'cekmece' ? 2 : 0, d, z: (d - D) / 2 });
        if (tur === 'raf') for (let j = 1; j <= bo.n; j++) s.push(kutu('Raf', cw, T, r.d, x, y + (h + T) * j / (bo.n + 1) - T / 2, r.z, { damar: 'x' }));
        if (tur === 'aski') s.push(kutu('Askı borusu', cw, 24, 24, x, y + h - 70, 0, { m: 'metal', damar: 'x' }));
        if (secenek(bo) === 'duz') for (let j = 1; j < bo.n; j++) s.push(kutu('Raf', cw, T, r.d, x, y + (h + T) * j / bo.n - T / 2, r.z, { damar: 'x' })); // ilk kat bölümün tabanıdır
        else if (tur === 'ayakkabi') { const L = Math.min(330, r.d - 20), e = 0.24; for (let j = 0; j < bo.n; j++) { const Yy = y + 62 + h * j / bo.n, z = ro - 12 - L / 2; s.push(kutu('Eğimli raf', cw - 2, T, L, x, Yy, z, { damar: 'x', r: [e, 0, 0] }), kutu('Topuk çıtası', cw - 20, 8, 8, x, Yy - Math.sin(e) * (L / 2 - 20) + 22, z + Math.cos(e) * (L / 2 - 20), { m: 'metal', damar: 'x' })); } }
        if (tur === 'pantolon' && secenek(bo) !== 'askilik') s.push(kutu('Askı borusu', cw, 24, 24, x, y + h - 70, 0, { m: 'metal', damar: 'x' }));
        else if (tur === 'pantolon') { pantolon++; const L = Math.min(460, r.d - 30), z = ro - 15 - L / 2, Yy = y + h - 60, m = Math.max(2, Math.floor((cw - 60) / 62)); s.push(kutu('Pantolon askılığı', cw - 30, 12, 20, x, Yy, z - L / 2, { m: 'metal', damar: 'x' }), ...[-1, 1].map(j => kutu('kol', 12, 24, L, x + j * (cw / 2 - 9), Yy, z, { m: 'metal', parcasi: true }))); for (let j = 0; j < m; j++) s.push(kutu('kol', 8, 8, L, x + ((j + 0.5) / m - 0.5) * (cw - 60), Yy, z, { m: 'metal', parcasi: true })); }
        if (tur === 'cekmece') {
          if (!kp) cephe(s, gruplar, { k: kid, x, y, cw, h, tur: 2, adet: bo.n, D: d, p });
          else { // kapağın arkasındaki çekmece kulpsuzdur, menteşeye çarpmasın diye iki yandan dikmeyle daraltılır
            const g = {}, o = d / 2 - ro + 4; cephe(s, g, { k: kid + 'i', x, y, cw: cw - 2 * T, h, tur: 2, adet: bo.n, D: d - 2 * o, p: { ...p, cekmeceYuzey: 'duz', kulp: 'gizli', kulpAyar: undefined, kulpOzel: undefined } });
            for (const q of Object.values(g)) Object.assign(q, { kulpsuz: true, ic: true }); Object.assign(gruplar, g); for (const j of [-1, 1]) s.push(kutu('Çekmece dikmesi', T, h, d - o - 75, x + j * (cw - T) / 2, y + h / 2, (o - 75) / 2)); // önde menteşeye yer kalır
          }
        }
        if (i < k.bol.length - 1) { const ayni = kp && kapakBul(k, i + 1) === kp, q = ayni && !ray.length ? arka : ic; s.push(kutu('Raf', cw, T, q.d, x, y + h + T / 2, q.z, { damar: 'x' })); if (ray.length && !(ayni && rayda.has(kp))) { const o = ayni ? inc : 0; s.push(kutu('Ön kayıt', cw, T, 42 - o, x, y + h + T / 2, d / 2 - 41 - o / 2, { damar: 'x' })); } } // ikisini birden örten kapağa değmez
      });
      for (const q of k.kapak) if (!rayda.has(q)) { const y = Y[c].bol[q.a].y, u = Y[c].bol[q.b]; cephe(s, gruplar, { k: `${k.id}-${k.bol[q.a].id}`, x, y, cw, h: u.y + u.h - y, tur: 1, D: d, p: kapakP(p, q), solda: c < n / 2 }); }
    }
    for (const z of ray) { const u = dik(z.a) + T / 2, v = dik(z.b + 1) - T / 2; surguKapak(s, gruplar, { k: `${K[z.a].id}-${K[z.a].bol[z.q.a].id}`, x: (u + v) / 2, y: z.y, cw: v - u, h: z.h, D: d, p: kapakP(p, z.q) }); }
    if (ray.length) for (let c = a + 1; c <= b; c++) { // sürgünün örtmediği yerde dikmenin önü doldurulur
      const ort = ray.filter(z => z.a < c && c <= z.b).sort((u, v) => u.y - v.y); let y = ay + T; for (const z of [...ort, { y: H - T, h: 0 }]) { if (z.y - y > 20) s.push(kutu('Ön dikme', T, z.y - y, 42, dik(c), (y + z.y) / 2, d / 2 - 41)); y = z.y + z.h; }
    }
    if (p.ayak === 'baza') for (const z of [d / 2 - 40, -d / 2 + 30]) s.push(kutu('Baza', iw + 2 * T - 40, 70, T, ox, 35, z, { damar: 'x' }));
  });
  if (p.ayak !== 'baza') { // gövde birleşimlerinde tek ayak ortaktır
    const metal = p.ayak === 'metal', k = metal ? 22 : 44, xs = new Map(), ekle = (x, d) => xs.set(x, Math.min(d, xs.get(x) ?? 1e9));
    ekle(-W / 2 + 70, Y[0].d); for (const { a, b } of govde) { if (a) ekle(dik(a), Math.min(Y[a].d, Y[a - 1].d)); if (dik(b + 1) - dik(a) + T > 1700) ekle((dik(a) + dik(b + 1)) / 2, Y[a].d); } ekle(W / 2 - 70, Y[n - 1].d);
    for (const [x, d] of xs) for (const z of [-D / 2 + 55, -D / 2 + d - 55]) s.push(kutu('Ayak', k, ay, k, x, ay / 2, z, { m: metal ? 'metal' : 'govde', masif: true }));
    if (metal) { const d = Math.min(...Y.map(q => q.d)); for (const z of [-D / 2 + 55, -D / 2 + d - 55]) s.push(kutu('Kuşak', W - 140, 20, 20, 0, ay - 10, z, { m: 'metal', damar: 'x' })); }
  }
  const us = govde.map(({ a, b }) => ({ h: Y[a].h, d: Y[a].d, x: (dik(a) + dik(b + 1)) / 2, w: dik(b + 1) - dik(a) - T })).filter(q => q.h === p.y).sort((a, b) => b.w - a.w)[0];
  const yuz = [...(us ? [{ yuzey: 'ust', x: us.x, y: -(us.d - D) / 2, w: us.w, h: us.d, n: us.h }] : []), ...[['sag', n - 1, 1], ['sol', 0, -1]].map(([yuzey, c, i]) => ({ yuzey, x: -i * (Y[c].d - D) / 2, y: ay + (Y[c].h - ay) / 2, w: Y[c].d, h: Y[c].h - ay, n: W / 2 }))];
  const sirali = Object.fromEntries(Object.entries(gruplar).sort((a, b) => (a[1].tip === 'cekmece') - (b[1].tip === 'cekmece'))); // kulp ayarı önce kapağı seçer
  return { parcalar: s, gruplar: sirali, hucreler, yuz, ...(pantolon && { aksesuar: { 'Pantolon askılığı': pantolon * FIYAT.ic.pantolon } }) };
}

// --- Kullanışlılık uyarıları ---
export function bolumUyari(p, k, b) {
  const B = BOLUM[b.t], c = [], kisa = v => Math.round(v / 10).toLocaleString('tr-TR');
  const en = gerekli(b), ne = b.t === 'pantolon' && secenek(b) === 'boy' ? 'Boydan asılan pantolon' : B.ad;
  if (en && b.h < en - 5) c.push(`${ne} için ${kisa(en)} cm yükseklik gerekir, burada ${kisa(b.h)} cm var.`);
  if (B.ara) { const a = rafli(b.t) && b.t !== 'ayakkabi' ? (b.h - b.n * T) / (b.n + 1) : secenek(b) === 'duz' ? (b.h - (b.n - 1) * T) / b.n : b.h / b.n; if (a < B.ara - 5) c.push(`${B.ic === 'cekmece' ? 'Çekmeceler' : 'Raf araları'} ${kisa(a)} cm kalıyor; ${B.ad.toLocaleLowerCase('tr')} için en az ${kisa(B.ara)} cm önerilir.`); }
  if (B.ic === 'cekmece') { const y = b.h / b.n; if (y > 420) c.push(`Çekmece ${kisa(y)} cm yüksek oluyor. Sayıyı artırın.`); }
  if (['aski', 'pantolon'].includes(B.ic) && kolDer(p, k) < 530) c.push(`Askı için derinlik en az 53 cm olmalı, burada ${sm(kolDer(p, k))} cm var.`);
  return c;
}
export function dolapUyari(p) {
  const l = []; p.kolon.forEach((k, c) => k.bol.forEach(b => bolumUyari(p, k, b).forEach(t => l.push(`${c + 1}. sütun: ${t}`))));
  const Y = yerler(p); p.kolon.forEach((k, c) => { const i = k.bol.findIndex((b, i) => cekmeceMi(b) && Y[c].bol[i].y + b.h > 1450); if (i >= 0) l.push(`${c + 1}. sütun: En üstteki çekmecenin içi görünmez, 145 cm’nin altına alın.`); });
  const genis = p.kolon.map((k, c) => [c, k.w]).filter(q => q[1] > 900); if (genis.length) l.push(`${genis.map(q => q[0] + 1 + '.').join(' ve ')} sütunda raf boyu 90 cm’yi geçiyor, ağır yükte sarkabilir. Sütun eklemek daha sağlam olur.`);
  return l;
}
export const duvaraSabit = p => !!p.kolon && p.y > 1200 && p.kolon.some(k => kolBoy(p, k) / kolDer(p, k) > 3);

// --- Düzenleme işlemleri. Değişmezse nedenini döndürür. ---
const yerAc = (k, i, n) => { for (const q of k.kapak) { if (q.a > i) q.a += n; if (q.b >= i) q.b += n; } };
export function bolumYap(t, h, es = {}) { const b = { ...es, t, h }; delete b.s; if (sayili(t)) b.n = uygunSayi(t, h); else delete b.n; return b; }
export function bolumEkle(p, c, i, t) { // seçilen bölümü böler, yenisi üstüne gelir; öbür bölümler yerinde kalır
  const k = p.kolon[c], e = k.bol[i], B = BOLUM[t]; if (k.bol.length >= LIM.bol) return `Bir sütunda en çok ${LIM.bol} bölüm olur.`;
  const bosluk = e.h - enAz(e) - T; if (bosluk < LIM.bolum) return 'Bu bölüm bölünemeyecek kadar alçak. Önce yüksekliğini artırın.';
  const h = sik(B.oner || (B.ic === 'cekmece' ? 3 * B.hedef : B.ic ? 2 * B.hedef : (e.h - T) / 2), LIM.bolum, bosluk), y = bolumYap(t, h, { id: yeniId(k.bol) }); e.h -= h + T; delete e.sabit; yerAc(k, i, 1); k.bol.splice(i + 1, 0, y); return '';
}
export function bolumSil(p, c, i) { // boşalan yer alttaki (yoksa üstteki) bölüme geçer
  const k = p.kolon[c]; if (k.bol.length < 2) return 'Sütunda en az bir bölüm kalmalı. Sütunu silebilirsiniz.'; const [b] = k.bol.splice(i, 1); k.bol[Math.max(0, i - 1)].h += b.h + T; delete k.bol[Math.max(0, i - 1)].sabit;
  k.kapak = k.kapak.map(q => ({ ...q, a: q.a > i ? q.a - 1 : q.a, b: q.b >= i ? q.b - 1 : q.b })).filter(q => q.a <= q.b); return '';
}
export function bolumTasi(p, c, i, y) { const l = p.kolon[c].bol, j = i + y; if (!l[j]) return i; [l[i], l[j]] = [l[j], l[i]]; return j; }
export function bolumTur(p, c, i, t) { // dolabın en çok boyuna da sığmayacaksa değişmez
  const k = p.kolon[c], b = k.bol[i], y = bolumYap(t, b.h, { id: b.id, ...(b.sabit && { sabit: 1 }) }), u = TIPLER[p.tip].y[1]; k.bol[i] = y; if (kolEnAz(p, k) <= u) return '';
  k.bol[i] = b; return `${BOLUM[t].ad} bölüm en az ${sm(enAz(y))} cm ister, bu sütunda o kadar yer yok. Önce başka bir bölümü silin.`;
}
export function bolumSecenek(p, c, i, v) { const b = p.kolon[c].bol[i]; if (!SECENEK[b.t]?.[v]) return; if (v === Object.keys(SECENEK[b.t])[0]) delete b.s; else b.s = v; }
export function ayakKoy(p, v) { // ayak değişince iç boy değişir
  const e = p.ayak, u = TIPLER[p.tip].y[1]; p.ayak = v; if (p.kolon.every(k => kolEnAz(p, k) <= u)) return ''; p.ayak = e; return 'Bu ayak daha yüksek, bölümler sığmıyor. Önce bir bölüm silin veya raf azaltın.';
}
export function bolumSayi(p, c, i, y) { const b = p.kolon[c].bol[i], n = b.n + y, e = enAz({ ...b, n }); if (n < 1 || n > 8) return 'Sayı 1 ile 8 arasında olabilir.'; if (e > b.h + 0.5) return 'Bu yüksekliğe daha fazlası sığmaz. Önce bölümü yükseltin.'; b.n = n; return ''; }
export function bolumBoy(p, c, i, h) {
  const k = p.kolon[c], b = k.bol[i], e = enAz(b), u = icBoy(p, k) - (k.bol.length - 1) * T - top(k.bol.filter(q => q !== b).map(enAz)), v = sik(h, e, u); if (k.bol.length < 2) return 'Sütunda tek bölüm var. Boyunu değiştirmek için sütunun yüksekliğini değiştirin ya da bölüm ekleyin.';
  b.h = v; b.sabit = 1; bolDagit(p, k, i); return h > u + 0.5 ? `Bu bölüm en çok ${sm(u)} cm olabilir; kalan bölümlere yer gerekir.` : h < e - 0.5 ? `Bu bölüm en az ${sm(e)} cm olmalı.` : '';
}
export function rafKaydir(k, i, h) { // i ile i+1 arasındaki çizgi; yalnız iki komşu değişir
  const a = k.bol[i], b = k.bol[i + 1], t = a.h + b.h, v = sik(h, enAz(a), t - enAz(b)); a.h = v; b.h = t - v; return h < v - 0.5 ? `Alttaki bölüm en az ${sm(enAz(a))} cm olmalı.` : h > v + 0.5 ? `Üstteki bölüm en az ${sm(enAz(b))} cm olmalı.` : '';
}
export function dikmeKaydir(p, c, w) { // yalnız iki komşu sütun değişir
  const a = p.kolon[c], b = p.kolon[c + 1], t = a.w + b.w, v = sik(w, Math.max(LIM.w[0], t - LIM.w[1]), Math.min(LIM.w[1], t - LIM.w[0])); a.w = v; b.w = t - v; return Math.abs(w - v) > 0.5 ? `Bir sütun ${sm(LIM.w[0])} ile ${sm(LIM.w[1])} cm arasında olabilir.` : '';
}
export function kolonEn(p, c, w) {
  const k = p.kolon[c], n = p.kolon.length, v = sik(w, ...LIM.w); let not = w > LIM.w[1] + 0.5 ? `Bir sütun en çok ${sm(LIM.w[1])} cm olabilir.` : w < LIM.w[0] - 0.5 ? `Bir sütun en az ${sm(LIM.w[0])} cm olabilir.` : '';
  if (n === 1) { p.g = Math.round(v + 2 * T); k.w = v; return not; }
  const ic = p.g - (n + 1) * T, en = ic - (n - 1) * LIM.w[0], az = ic - (n - 1) * LIM.w[1], u = sik(v, az, en); if (Math.abs(u - v) > 0.5) not = `Dolabın genişliğiyle bu sütun ${sm(Math.max(az, LIM.w[0]))} ile ${sm(Math.min(en, LIM.w[1]))} cm arasında olabilir.`;
  k.w = u; k.sabit = 1; enDagit(p, c); return not;
}
export function kolonOlcu(p, c, a, v) { // a: 'h' ya da 'd'
  const k = p.kolon[c], A = a === 'h' ? 'y' : 'd', l = a === 'h' ? Math.max(LIM.kolonH, kolEnAz(p, k)) : LIM.kolonD, ne = a === 'h' ? 'Yükseklik' : 'Derinlik';
  const not = v > p[A] + 0.5 ? `${ne} dolabın ölçüsünü (${sm(p[A])} cm) geçemez. Önce Boyut adımından dolabı büyütün.` : v < l - 0.5 ? `Bu sütunun ${ne.toLocaleLowerCase('tr')} ölçüsü en az ${sm(Math.ceil(l))} cm olabilir.` : ''; k[a] = Math.round(sik(v, l, p[A])); if (k[a] >= p[A]) delete k[a]; return not;
}
export function kolonEkle(p, c, kopya) { // sütunun sağına; dolabın genişliği yetiyorsa aynı kalır
  const n = p.kolon.length, S = TIPLER[p.tip]; if (n >= LIM.kolon) return `En çok ${LIM.kolon} sütun eklenebilir.`; const e = p.kolon[c], az = Math.ceil((n + 1) * LIM.w[0] + (n + 2) * T); if (az > S.g[1]) return 'Yeni sütuna yer kalmadı. Önce bir sütun silin.';
  const y = structuredClone(e); y.id = yeniId(p.kolon); if (!kopya) { y.kapak = []; y.bol = [{ id: 0, t: 'bos', h: icBoy(p, e) }]; if (p.tip === 'kitaplik' || p.tip === 'dolap') y.bol[0] = bolumYap(p.tip === 'dolap' ? 'katli' : 'raf', y.bol[0].h, { id: 0 }); } delete y.sabit;
  y.w = e.w; const not = p.g < az ? `Yeni sütun sığsın diye genişlik ${sm(az)} cm oldu.` : ''; if (not) p.g = az; p.kolon.splice(c + 1, 0, y); return { not };
}
export function kolonSil(p, c) { if (p.kolon.length < 2) return 'En az bir sütun kalmalı.'; p.kolon.splice(c, 1); const g1 = Math.floor(p.kolon.length * LIM.w[1] + (p.kolon.length + 1) * T); if (p.g > g1) p.g = g1; return ''; }
export function kolonTasi(p, c, y) { const l = p.kolon, j = c + y; if (!l[j]) return c; [l[c], l[j]] = [l[j], l[c]]; return j; }
export function kapakKoy(k, a, b, ac) { k.kapak = k.kapak.filter(q => q.b < a || q.a > b); k.kapak.push({ a, b, ...(ac && { ac }) }); k.kapak.sort((u, v) => u.a - v.a); }
export const kapakKaldir = (k, i) => { k.kapak = k.kapak.filter(q => !(q.a <= i && i <= q.b)); };

// --- Hazır iç düzenler: [ad, sütunlar]. Sütun: [en payı, [[bölüm, boy, sayı]...] alttan üste, kapaklar [[a, b]...], boy ve derinlik oranı] ---
const C = (w, bol, kapak = [], o = {}) => ({ w, bol, kapak, ...o });
export const DUZEN = {
  dolap: {
    tek: ['Tek kişilik', [C(1, [['camasir', 560, 3], ['ceket', 1180], ['valiz', 420]], [[0, 1], [2, 2]]), C(1, [['elbise', 1760], ['valiz', 420]], [[0, 0], [1, 1]])]],
    cift: ['Çift kişilik', [C(1, [['elbise', 1760], ['valiz', 420]], [[0, 0], [1, 1]]), C(1, [['camasir', 560, 3], ['ceket', 1180], ['valiz', 420]], [[0, 1], [2, 2]]), C(1, [['camasir', 560, 3], ['ceket', 1180], ['valiz', 420]], [[0, 1], [2, 2]]), C(1, [['elbise', 1760], ['valiz', 420]], [[0, 0], [1, 1]])]],
    aski: ['Çok askılı', [C(1, [['pantolon', 800], ['ceket', 1040], ['valiz', 400]], [[0, 1], [2, 2]]), C(1, [['elbise', 1800], ['valiz', 400]], [[0, 0], [1, 1]]), C(1, [['ceket', 1040], ['ceket', 1040]], [[0, 1]])]],
    raf: ['Çok raflı', [C(1, [['camasir', 580, 3], ['katli', 1250, 3], ['valiz', 400]], [[0, 1], [2, 2]]), C(1.2, [['ceket', 1780], ['valiz', 400]], [[0, 0], [1, 1]]), C(1, [['ayakkabi', 620, 3], ['katli', 1210, 3], ['valiz', 400]], [[0, 1], [2, 2]])]],
    pantolon: ['Pantolon ve ceket', [C(1, [['ayakkabi', 400, 2], ['pantolon', 760], ['ceket', 1040]], [[0, 2]]), C(1, [['ayakkabi', 400, 2], ['pantolon', 760], ['ceket', 1040]], [[0, 2]])]],
    acik: ['Açık gardırop', [C(1, [['ayakkabi', 420, 2], ['elbise', 1800]]), C(0.8, [['camasir', 760, 4], ['katli', 1450, 3]]), C(1, [['pantolon', 800], ['ceket', 1040], ['valiz', 370]])]],
    basamak: ['Basamaklı', [C(1, [['elbise', 1760], ['valiz', 420]], [[0, 0], [1, 1]]), C(1, [['camasir', 560, 3], ['ceket', 1080]], [[0, 1]], { h: 0.76 }), C(0.8, [['camasir', 760, 4], ['bos', 300]], [], { h: 0.5 })]],
  },
  kitaplik: {
    kare: ['Eşit raflar', [C(1, [['raf', 2000, 5]]), C(1, [['raf', 2000, 5]]), C(1, [['raf', 2000, 5]])]],
    alt: ['Altı kapaklı', [C(1, [['raf', 620, 1], ['raf', 1400, 3]], [[0, 0]]), C(1, [['raf', 620, 1], ['raf', 1400, 3]], [[0, 0]]), C(1, [['raf', 620, 1], ['raf', 1400, 3]], [[0, 0]])]],
    cekmece: ['Ortası çekmeceli', [C(1, [['bos', 420], ['raf', 1600, 4]], [[0, 0]]), C(1.2, [['cekmece', 640, 3], ['bos', 450], ['raf', 900, 2]]), C(1, [['bos', 420], ['raf', 1600, 4]], [[0, 0]])]],
    genis: ['Ortası geniş', [C(0.7, [['raf', 2000, 5]]), C(1.5, [['cekmece', 420, 2], ['bos', 760], ['raf', 800, 1]]), C(0.7, [['raf', 2000, 5]])]],
    basamak: ['Basamaklı', [C(1, [['raf', 2000, 5]]), C(1, [['raf', 1500, 4]], [], { h: 0.8 }), C(1, [['bos', 420], ['raf', 800, 2]], [[0, 0]], { h: 0.58 }), C(1, [['cekmece', 600, 2]], [], { h: 0.36 })]],
    karisik: ['Kaydırmalı', [C(0.9, [['bos', 300], ['bos', 520], ['bos', 330], ['bos', 800]], [[2, 2]]), C(1.3, [['cekmece', 400, 2], ['bos', 330], ['bos', 620], ['bos', 330]], []), C(0.9, [['bos', 520], ['bos', 330], ['bos', 330], ['bos', 420]], [[0, 0]])]],
  },
  tv: {
    yan: ['Yanları kapaklı', [C(1, [['raf', 350, 1]], [[0, 0]]), C(1, [['bos', 350]]), C(1, [['raf', 350, 1]], [[0, 0]])]],
    cekmece: ['Ortası çekmeceli', [C(1, [['bos', 350]], [[0, 0]]), C(1.3, [['cekmece', 180, 1], ['bos', 150]]), C(1, [['bos', 350]], [[0, 0]])]],
    iki: ['İki geniş kapak', [C(1, [['raf', 350, 1]], [[0, 0]]), C(1, [['raf', 350, 1]], [[0, 0]])]],
    acik: ['Açık raflı', [C(0.7, [['raf', 350, 1]]), C(1.4, [['bos', 170], ['bos', 150]]), C(0.7, [['raf', 350, 1]])]],
    cok: ['Çekmeceli', [C(1, [['cekmece', 350, 2]]), C(1, [['bos', 350]]), C(1, [['cekmece', 350, 2]])]],
    kayik: ['Sağa kaydırmalı', [C(1.5, [['bos', 350]]), C(0.8, [['cekmece', 350, 2]]), C(0.8, [['bos', 350]], [[0, 0]])]],
  },
  konsol: {
    klasik: ['Üstü çekmeceli', [C(1, [['bos', 400], ['cekmece', 190, 1]], [[0, 0]]), C(1, [['bos', 400], ['cekmece', 190, 1]], [[0, 0]]), C(1, [['bos', 400], ['cekmece', 190, 1]], [[0, 0]])]],
    kapak: ['Tam kapaklı', [C(1, [['raf', 620, 1]], [[0, 0]]), C(1, [['raf', 620, 1]], [[0, 0]])]],
    cekmece: ['Tam çekmeceli', [C(1, [['cekmece', 620, 3]]), C(1, [['cekmece', 620, 3]])]],
    orta: ['Ortası çekmeceli', [C(1, [['raf', 620, 1]], [[0, 0]]), C(0.9, [['cekmece', 620, 3]]), C(1, [['raf', 620, 1]], [[0, 0]])]],
    acik: ['Ortası açık', [C(0.8, [['raf', 620, 1]], [[0, 0]]), C(1.3, [['cekmece', 190, 1], ['bos', 400]]), C(0.8, [['raf', 620, 1]], [[0, 0]])]],
    sise: ['Şişe ve servis', [C(1, [['raf', 620, 1]], [[0, 0]]), C(0.5, [['raf', 620, 4]]), C(1, [['bos', 400], ['cekmece', 190, 1]], [[0, 0]])]],
  },
};
export function duzenUygula(p, ad) { // ölçüler, renkler ve kulplar kalır
  const [, l] = DUZEN[p.tip][ad], n = l.length, IG = p.g - (n + 1) * T, S = top(l.map(q => q.w)); delete p.kulpOzel; for (const a of ['sutun', 'sira', 'hucre']) delete p[a];
  p.kolon = l.map((q, c) => ({ id: c, w: IG * q.w / S, ...(q.h && { h: Math.round(p.y * q.h / 10) * 10 }), ...(q.d && { d: Math.round(p.d * q.d / 10) * 10 }), bol: q.bol.map(([t, h, m], i) => ({ id: i, t, h, ...(m && { n: m }) })), kapak: q.kapak.map(([a, b]) => ({ a, b })) }));
  for (const k of p.kolon) azalt(p, k, kolBoy(p, k)); // alçak dolapta raf ve çekmece sayısı azalır
  return duzelt(p);
}
