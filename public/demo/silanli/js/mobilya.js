// Parametrik mobilya modeli. Her mobilya, gerçek ölçülü (mm) parçaların listesidir.
// 3B görünüm, teknik çizim, fiyat, kesim listesi ve plaka yerleşimi aynı listeden üretilir.
// Eksenler: x sağa, y yukarı, z öne. Orijin zeminin ortası.
import { FIYAT, MALZEME, BICAK } from './ayar.js';
import { kenarHesap } from './tabla-kenar.js';
import { serbestMasa, serbestDolap, icNokta, icinde, asili } from './serbest-model.js';
import { kulpKoy, KULP } from './kulp.js';
import { dolapKur } from './dolap.js';
import { koseKur, kollu, koseOzet, KOL_AD } from './kose.js';
import { ekKur, ekUyari, ekKisa, ledToplam } from './ekler.js';
import { katla, tablaSarkar, devrilme, tekerMi } from './teker.js';
import { kesonEkle } from './keson.js';
import { kavisUyari } from './yan-kavis.js';
import { dolular, desenFiyat, desenAdi, yeniDesen, yuzeySinir, merkezi, kopyaYerleri, kapladigi, DESEN_SINIR } from './desen.js';

export const T = 18;
export const kutu = (ad, w, h, d, x, y, z, o = {}) => ({ ad, b: [w, h, d], p: [x, y, z], m: 'govde', damar: 'y', ...o });

export const TIPLER = { // sıra tür seçimindeki sıradır: salon, yatak odası, giriş, çalışma
  kitaplik: { ad: 'Kitaplık', g: [600, 2600], y: [800, 2600], d: [220, 450], sutun: [1, 6], sira: [2, 7] },
  tv:       { ad: 'TV ünitesi', g: [1000, 2700], y: [350, 800], d: [350, 550], sutun: [1, 5], sira: [1, 2] },
  konsol:   { ad: 'Konsol', g: [700, 2200], y: [650, 1100], d: [300, 500], sutun: [1, 4], sira: [1, 3] },
  dolap:    { ad: 'Gardırop', g: [800, 2700], y: [1800, 2600], d: [500, 650], sutun: [1, 5], sira: [1, 3] },
  // Aşağıdaki dört türün ölçü sınırları varsayımdır; yalnız bağımsız sütun modeliyle saklanır
  komodin:  { ad: 'Komodin', g: [350, 900], y: [350, 800], d: [300, 550], sutun: [1, 2] },
  vestiyer: { ad: 'Vestiyer', g: [600, 2400], y: [1700, 2600], d: [300, 650], sutun: [1, 4] },
  ayakkabilik: { ad: 'Ayakkabılık', g: [400, 2400], y: [450, 2400], d: [250, 450], sutun: [1, 4] },
  calisma:  { ad: 'Çalışma masası', g: [900, 2600], y: [600, 850], d: [450, 800], sutun: [2, 4] },
  keson:    { ad: 'Keson', g: [300, 600], y: [400, 700], d: [350, 700], sutun: [1, 2] },
  masa:     { ad: 'Masa', g: [900, 2600], y: [450, 780], d: [600, 1100] },
};

export const SERBEST_TIPLER = { smasa: { ad: 'Serbest masa' }, sdolap: { ad: 'Serbest dolap' } };
export const tipAdi = p => (TIPLER[p.tip] || SERBEST_TIPLER[p.tip])?.ad || p.tip;

// Örnek tasarımı sütun modelinde yazar
function sutunlu(tip, g, y, d, o, kolon) {
  return { tip, g, y, d, ...o, yazi: '', kolon: kolon.map(([w, bol, kapak = [], diz], id) => ({ id, w, ...(diz && { diz }), bol: bol.map(([t, h, n], i) => ({ id: i, t, h, ...(n && { n }) })), kapak: kapak.map(([a, b]) => ({ a, b })) })) };
}
export const ORNEKLER = {
  kitaplik: { tip: 'kitaplik', g: 1800, y: 2100, d: 320, sutun: 3, sira: 5, malzeme: 'mese', kapakMalzeme: 'mese', kapak: 'duz', kulp: 'siyah', ayak: 'baza', yazi: '',
    hucre: { '0-0': 1, '1-0': 1, '2-0': 1, '2-2': 2, '2-1': 2 } },
  tv: { tip: 'tv', g: 2000, y: 520, d: 420, sutun: 3, sira: 1, malzeme: 'ceviz', kapakMalzeme: 'ceviz', kapak: 'yivli', kulp: 'gizli', ayak: 'metal', yazi: '', hucre: { '0-0': 1, '2-0': 1 } },
  dolap: { tip: 'dolap', g: 2000, y: 2350, d: 600, sutun: 4, sira: 2, malzeme: 'mese', kapakMalzeme: 'adacayi', kapak: 'cerceve', kulp: 'pirinc', ayak: 'baza', yazi: '',
    hucre: { '0-0': 1, '1-0': 1, '3-0': 1, '0-1': 1, '1-1': 1, '2-1': 1, '3-1': 1 } },
  konsol: { tip: 'konsol', g: 1400, y: 820, d: 400, sutun: 3, sira: 2, malzeme: 'mese', kapakMalzeme: 'gece', kapak: 'baklava', kulp: 'pirinc', ayak: 'ahsap', yazi: '',
    hucre: { '0-0': 1, '1-0': 1, '2-0': 1, '0-1': 2, '1-1': 2, '2-1': 2 } },
  // Sütunlu örnekler: w iç genişlik, bölümler alttan üste [bölüm, iç boy, sayı]
  komodin: sutunlu('komodin', 500, 550, 420, { malzeme: 'mese', kapakMalzeme: 'mese', kapak: 'duz', kulp: 'pirinc', ayak: 'ahsap' }, [[464, [['cekmece', 364, 2]]]]),
  vestiyer: sutunlu('vestiyer', 1600, 2100, 550, { malzeme: 'mese', kapakMalzeme: 'adacayi', kapak: 'duz', kulp: 'pirinc', ayak: 'baza' },
    [[880, [['ayakkabi', 420, 2], ['ceket', 1136], ['valiz', 402]], [[0, 0], [2, 2]]], [666, [['ayakkabi', 420, 2], ['raf', 1136, 3], ['valiz', 402]], [[0, 0], [1, 1], [2, 2]]]]),
  ayakkabilik: sutunlu('ayakkabilik', 1000, 1100, 350, { malzeme: 'mese', kapakMalzeme: 'gece', kapak: 'duz', kulp: 'siyah', ayak: 'ahsap' },
    [[473, [['ayakkabi', 914, 4]], [[0, 0]]], [473, [['ayakkabi', 914, 4]], [[0, 0]]]]),
  calisma: sutunlu('calisma', 1600, 750, 600, { malzeme: 'mese', kapakMalzeme: 'mese', kapak: 'duz', kulp: 'siyah', ayak: 'metal' },
    [[1066, [['bos', 564]], [], 1], [480, [['cekmece', 564, 3]]]]),
  keson: sutunlu('keson', 400, 550, 500, { malzeme: 'mese', kapakMalzeme: 'mese', kapak: 'duz', kulp: 'siyah', ayak: 'tekerlek' }, [[364, [['cekmece', 439, 3]]]]),
  masa: { tip: 'masa', g: 1800, y: 750, d: 900, malzeme: 'mese', masaAyak: 'dort', kose: 60, yazi: '' },
};

// Yeni başlanan tasarım. Masanın 36 mm tablası iki kat levha olarak yazılır; tabla alanı olmayan eski masa da 36 mm'dir ama kesim listesinde tek parçadır
export const yeniOrnek = tip => ({ ...structuredClone(ORNEKLER[tip]), ...(tip === 'masa' && { tabla: 36 }) });

export const KAPAKLAR = { duz: 'Düz', cerceve: 'Çerçeveli', yivli: 'Yivli', dalga: 'Dalga', baklava: 'Baklava', ayna: 'Aynalı', camSeffaf: 'Cam, saydam', camBuzlu: 'Cam, buzlu' };
export const CNC_KAPAK = Object.fromEntries(Object.entries(KAPAKLAR).slice(0, 5)); // çekmece önüne yalnız bunlar
export const KAPAK_TEK = { duz: 'Düz', ayna: 'Aynalı', camSeffaf: 'Cam, saydam', camBuzlu: 'Cam, buzlu' }; // tek kapağa verilebilenler
export const camli = st => st === 'camSeffaf' || st === 'camBuzlu';
export const camAyna = st => st === 'ayna' || camli(st);
export const grupYuzu = (p, g) => g.tip === 'cekmece' ? g.islem : g.yuzey || p.kapak;
export const CAM_RAF = 8, CAM_ACIKLIK = 600; // varsayım: cam raf kalınlığı ve uyarısız en geniş açıklık (mm)
export const CAM_RAF_KURAL = 'Cam yalnız taşıyıcı olmayan ara raflarda olur; üst ve alt tabla, sütun bölen raflar ile kapak ve çekmece bölümlerini ayıran raflar ahşap kalır.';
export const rafParca = (cam, w, d, x, y, z) => cam ? kutu('Cam raf', w, CAM_RAF, d, x, y, z, { m: 'camRaf', damar: 'x', siparis: [w, d] }) : kutu('Raf', w, T, d, x, y, z, { damar: 'x' });
export const CERCEVE = 70; // varsayım: cam kapak çerçevesinin eni (mm)
const BINI = 8, CERCEVE_ENAZ = 220; // varsayım: camın çerçeve lambasına her kenarda bindiği pay ve çerçeve kurulabilen en dar kapak
// Serbest modülün kendi açılışı ve kapak yüzeyi genel seçimin yerine geçer
export const modulP = (p, m) => m.acilim || m.kapakYuz ? { ...p, ...(m.acilim && { acilim: m.acilim }), ...(m.kapakYuz && { kapak: m.kapakYuz, tek: true }) } : p;
// Kapağın parçaları: düz ya da işlemeli levha, levha üstüne ayna, ya da çerçeve ile cam
function kapakParca(s, g, p, ad, w, h, x, y, z, o) {
  let st = p.kapak; if (p.tek) g.yuzey = st;
  if (camli(st) && Math.min(w, h) < CERCEVE_ENAZ) { st = g.yuzey = 'duz'; g.yok = 'dar'; }
  if (camli(st)) {
    const E = CERCEVE, iw = w - 2 * E, ih = h - 2 * E;
    for (const i of [-1, 1]) s.push(kutu('Cam çerçeve, dikey', E, h, T, x + i * (w - E) / 2, y, z, o), kutu('Cam çerçeve, yatay', iw, E, T, x, y + i * (h - E) / 2, z, { ...o, damar: 'x' }));
    s.push(kutu('Kapak camı', iw, ih, 4, x, y, z, { ...o, m: st, siparis: [ih + 2 * BINI, iw + 2 * BINI] }));
  } else {
    s.push(kutu(ad, w, h, T, x, y, z, o), ...yuzey(st, w, h, x, y, z + 9, o));
    if (st === 'ayna') s.push(kutu('Kapak aynası', w - 6, h - 6, 4, x, y, z + 11, { ...o, m: 'ayna' })); // varsayım: kenardan 3 mm içeride
  }
}
export const cekmeceYuzeyi = p => p.cekmeceYuzey || (p.kapak === 'yivli' ? 'yivli' : 'duz');
export const EN_AZ_BOLME = 120; // bölmenin en az iç yüksekliği (mm)
export const siraSiniri = p => { const T = TIPLER[p.tip].sira; let m = T[1]; while (m > T[0] && kasaBolme({ ...p, sira: m }) < EN_AZ_BOLME) m--; return [T[0], kasaBolme({ ...p, sira: m }) < EN_AZ_BOLME && m > 1 ? 1 : m]; };
const kasaBolme = p => (p.y - (p.ayak === 'baza' ? 70 : 150) - 2 * T - (p.sira - 1) * T) * Math.min(...oranlar(p));

export function oranlar(p) {
  const m = p.sira;
  if (p.tip === 'dolap' && m === 2) return [0.8, 0.2];
  if (p.tip === 'dolap' && m === 3) return [0.2, 0.62, 0.18];
  if (p.tip === 'konsol' && m === 2) return [0.68, 0.32];
  return Array(m).fill(1 / m);
}

// Kapak yüzeyindeki CNC işlemesi (kesim listesine girmez)
function yuzey(stil, w, h, x, y, z, o) {
  const s = [], sus = { ...o, sus: true };
  if (stil === 'yivli') {
    const n = Math.max(3, Math.round(w / 26)), a = w / n;
    for (let i = 0; i < n; i++) s.push(kutu('yiv', a - 9, h, 9, x - w / 2 + a * (i + 0.5), y, z + 4.5, sus));
  } else if (stil === 'cerceve') {
    const k = Math.min(70, w * 0.22, h * 0.3);
    s.push(kutu('ç', k, h, 7, x - (w - k) / 2, y, z + 3.5, sus), kutu('ç', k, h, 7, x + (w - k) / 2, y, z + 3.5, sus),
      kutu('ç', w - 2 * k, k, 7, x, y + (h - k) / 2, z + 3.5, { ...sus, damar: 'x' }), kutu('ç', w - 2 * k, k, 7, x, y - (h - k) / 2, z + 3.5, { ...sus, damar: 'x' }));
  } else if (stil === 'dalga') { // yan yana kıvrılan dikey çıtalar
    const A = Math.min(12, w * 0.04), n = Math.max(3, Math.round(w / 42)), a = (w - 2 * A) / n, m = Math.max(8, Math.round(h / 26));
    const kiv = i => { const t = i / m; return [A * Math.sin(t * h / 300 * 2 * Math.PI), h * (t - 0.5)]; }, l = [...Array(m + 1).keys()].map(kiv), yr = a / 2 - 4;
    for (let i = 0; i < n; i++) s.push({ ad: 'dalga', sekil: [...l.map(([u, v]) => [u + yr, v]), ...[...l].reverse().map(([u, v]) => [u - yr, v])], eksen: 'z', kal: 7, pah: 2, b: [a, h, 7], p: [x - w / 2 + A + a * (i + 0.5), y, z + 3.5], m: o.m, damar: 'y', ...sus });
  } else if (stil === 'baklava') {
    const nx = Math.max(2, Math.round(w / 90)), ny = Math.max(1, Math.round(h / 130)), a = w / nx, b = h / ny, g = 5;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const cx = x - w / 2 + a * (i + 0.5), cy = y - h / 2 + b * (j + 0.5);
      s.push({ ad: 'baklava', sekil: [[0, b / 2 - g], [a / 2 - g, 0], [0, -b / 2 + g], [-a / 2 + g, 0]], eksen: 'z', kal: 6, pah: 3, b: [a, b, 6], p: [cx, cy, z + 3], m: o.m, damar: 'y', ...sus });
    }
  }
  return s;
}

function kasa(p) {
  const { g: W, y: H, d: D, sutun: n, sira: m } = p, s = [], gruplar = {}, hucreler = [];
  const ay = p.ayak === 'baza' ? 70 : 150, gh = H - ay, IH = gh - 2 * T, cw = (W - 2 * T - (n - 1) * T) / n;
  const oy = ay + gh / 2;
  s.push(kutu('Yan panel', T, gh, D, -(W - T) / 2, oy, 0), kutu('Yan panel', T, gh, D, (W - T) / 2, oy, 0));
  s.push(kutu('Üst tabla', W - 2 * T, T, D, 0, H - T / 2, 0, { damar: 'x' }), kutu('Alt tabla', W - 2 * T, T, D, 0, ay + T / 2, 0, { damar: 'x' }));
  const an = Math.min(W, IH) > arkalikEn(p) ? 2 : 1, aw = (W - 2 * T) / an; // plakaya sığmayan arkalık ikiye bölünür
  for (let i = 0; i < an; i++) s.push(kutu('Arkalık', aw, IH, 8, (i - (an - 1) / 2) * aw, oy, -D / 2 + 6, { m: 'arka', damar: aw > arkalikEn(p) ? 'x' : 'y' }));
  const id = D - 30, iz = -5; // içteki parçalar öne ve arkaya göre geride durur
  const or = oranlar(p), net = IH - (m - 1) * T;
  // Sürgülü kapak yan yana kapaklı sütunları birlikte örter; iç bölmeler ray payı kadar geri çekilir
  const dizi = p.acilim === 'surgu' ? surguDizi(p, cw) : [], ic = dizi.length ? { d: D - 72, z: -26 } : { d: id, z: iz }, dizide = (c, r) => dizi.find(q => q.r === r && c >= q.a && c <= q.b);
  for (let c = 1; c < n; c++) s.push(kutu('Ara dikme', T, IH, ic.d, -W / 2 + T + c * (cw + T) - T / 2, oy, ic.z));
  for (let c = 0; c < n; c++) {
    let y = ay + T; const x = -W / 2 + T + c * (cw + T) + cw / 2;
    for (let r = 0; r < m; r++) {
      const h = net * or[r], cy = y + h / 2, k = `${c}-${r}`, tur = p.hucre?.[k] || 0;
      hucreler.push({ k, x, y: cy, w: cw, h, tur });
      if (p.tip === 'dolap' && h > 900) {
        s.push(kutu('Askı borusu', cw, 24, 24, x, y + h - 70, 0, { m: 'metal', damar: 'x' }));
      }
      const dz = dizide(c, r);
      if (!dz) cephe(s, gruplar, { k, x, y, cw, h, tur, D, id, p, solda: c < n / 2 });
      else if (c === dz.a) { const w = (dz.b - dz.a + 1) * (cw + T) - T; surguKapak(s, gruplar, { k, x: x - cw / 2 + w / 2, y, cw: w, h, D, p }); }
      if (dizi.length && c < n - 1 && !(dz && dz === dizide(c + 1, r))) s.push(kutu('Ön dikme', T, h, 42, x + (cw + T) / 2, cy, D / 2 - 41));
      y += h;
      if (r < m - 1) { s.push(kutu('Raf', cw, T, ic.d, x, y + T / 2, ic.z, { damar: 'x' })); y += T; }
    }
  }
  if (dizi.length) { let y = ay + T; for (let r = 0; r < m - 1; r++) { y += net * or[r] + T; s.push(kutu('Ön kayıt', W - 2 * T, T, 42, 0, y - T / 2, D / 2 - 41, { damar: 'x' })); } }
  if (p.ayak === 'baza') s.push(kutu('Baza', W - 40, 70, T, 0, 35, D / 2 - 40, { damar: 'x' }), kutu('Baza', W - 40, 70, T, 0, 35, -D / 2 + 30, { damar: 'x' }));
  else {
    const metal = p.ayak === 'metal', k = metal ? 22 : 44, xs = W > 1700 ? [-1, 0, 1] : [-1, 1];
    for (const i of xs) for (const j of [-1, 1]) s.push(kutu('Ayak', k, ay, k, i * (W / 2 - 70), ay / 2, j * (D / 2 - 55), { m: metal ? 'metal' : 'govde', masif: true }));
    if (metal) for (const j of [-1, 1]) s.push(kutu('Kuşak', W - 140, 20, 20, 0, ay - 10, j * (D / 2 - 55), { m: 'metal', damar: 'x' }));
  }
  return { parcalar: s, gruplar, hucreler, yuz: [{ yuzey: 'ust', x: 0, y: 0, w: W - 2 * T, h: D, n: H }, ...['sag', 'sol'].map(yuzey => ({ yuzey, x: 0, y: oy, w: D, h: gh, n: W / 2 }))] };
}

const RAY = [250, 300, 350, 400, 450, 500, 550], rayBoyu = (D, st) => RAY.filter(r => r <= D - 38 - KABARTI[st]).at(-1) || 0; // satılan ray boyları
// Bir bölmenin kapağı veya çekmeceleri
// adet verilirse çekmece sayısı odur, verilmezse boya göre bulunur
export function cephe(s, gruplar, { k, x, y, cw, h, tur, D, p, solda, adet: istenen, en = cw }) { // en: kapak sayısına karar verilen genişlik; ortak yan panel kapak düzenini değiştirmesin
  const cy = y + h / 2, ac = p.acilim || 'mentese', uygun = acilimUygun(ac, en, h);
  if (tur === 1 && ac !== 'mentese' && uygun) return ozelKapak(s, gruplar, { k, x, y, cw, h, D, p, solda, en });
  if (tur === 1) {
    const kn = en > 620 ? 2 : 1, kw = (cw - 4 - (kn - 1) * 3) / kn;
    for (let i = 0; i < kn; i++) {
      const gr = `${k}k${i}`, kx = x - cw / 2 + 2 + kw / 2 + i * (kw + 3), sol = kn === 2 ? i === 0 : solda;
      const inc = kabarti(p);
      const kz = D / 2 - 9 - inc, o = { m: 'kapak', grup: gr };
      gruplar[gr] = { tip: 'kapak', x: kx + (sol ? -kw / 2 : kw / 2), z: kz, yon: sol ? -1 : 1, pan: { x: kx, y: cy, w: kw, h: h - 4 }, n: kz + 9 + yuzN(p.kapak), ...(!uygun && { yedek: ac }) };
      kapakParca(s, gruplar[gr], p, 'Kapak', kw, h - 4, kx, cy, kz, o);
      const hx = kx + (sol ? 1 : -1) * (kw / 2 - 34), hy = h > 900 ? y + h * 0.45 : cy;
      kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: gruplar[gr].pan, yan: sol ? 1 : -1, hx, hy, z: D / 2, boy: Math.min(180, h * 0.45), yon: 'y' });
    }
  } else if (tur === 2) {
    const adet = istenen || Math.max(1, Math.round(h / 260)), hh = (h - 4 - (adet - 1) * 3) / adet;
    for (let i = 0; i < adet; i++) {
      const gr = `${k}c${i}`, yy = y + 2 + hh / 2 + i * (hh + 3), o = { grup: gr }, kh = hh * 0.65;
      const st = cekmeceYuzeyi(p), kz = D / 2 - 9 - KABARTI[st], ray = rayBoyu(D, st), dd = ray || D - 60; // sığ dolapta metal ray yerine ahşap kızak
      gruplar[gr] = { tip: 'cekmece', git: dd * 0.6, ray, derin: dd, islem: st, pan: { x, y: yy, w: cw - 4, h: hh }, n: kz + 9 + yuzN(st) };
      s.push(kutu('Çekmece önü', cw - 4, hh, T, x, yy, kz, { m: 'kapak', damar: 'x', ...o }), ...yuzey(st, cw - 4, hh, x, yy, kz + 9, { m: 'kapak', ...o }));
      const cz = kz - 9 - dd / 2;
      s.push(kutu('Çekmece yanı', 12, kh, dd, x - cw / 2 + 20, yy - 8, cz, { m: 'ic', damar: 'z', ...o }), kutu('Çekmece yanı', 12, kh, dd, x + cw / 2 - 20, yy - 8, cz, { m: 'ic', damar: 'z', ...o }),
        kutu('Çekmece arkası', cw - 64, kh, 12, x, yy - 8, cz - dd / 2 + 6, { m: 'ic', damar: 'x', ...o }), kutu('Çekmece tabanı', cw - 52, 8, dd, x, yy - kh / 2 - 4, cz, { m: 'arka', damar: 'x', ...o }));
      kulpKoy(s, gruplar, p, { gr, tur: 'cekmece', pan: gruplar[gr].pan, yan: 0, hx: x, hy: yy, z: D / 2, boy: Math.min(200, cw * 0.4), yon: 'x' });
    }
  }
}

// --- Kapağın açılış biçimleri ---
export const ACILIM = { mentese: 'Yana açılan', surgu: 'Sürgülü', katlanir: 'Katlanır', yukari: 'Yukarı kalkan', asagi: 'Aşağı açılan', kepenk: 'Kepenk' };
export const acilimUygun = (a, w, h) => a === 'surgu' ? w >= 600 : a === 'katlanir' ? w >= 280 : a === 'yukari' || a === 'asagi' ? h <= 1000 : true;
const NEDEN = { surgu: 'Sürgülü kapak için en az 60 cm genişlik gerekir', katlanir: 'Katlanır kapak için en az 28 cm genişlik gerekir', yukari: 'Yukarı kalkan kapak en fazla 100 cm yükseklikte olur', asagi: 'Aşağı açılan kapak en fazla 100 cm yükseklikte olur' };
export function yedekNotu(k) { // uymayan bölmeler yana açılan kalır, müşteriye söylenir. g.yedek: o kapağın istenen ama olmayan açılışı
  const l = Object.entries(k.gruplar).filter(q => q[1].yedek), n = new Set(l.map(q => q[0].replace(/k\d+$/, ''))).size, ne = [...new Set(l.map(q => NEDEN[q[1].yedek] || 'Seçtiğiniz açılış o bölmenin ölçüsüne veya eğimine uymuyor'))];
  return n ? `${n} bölmede kapak yana açılan olarak kaldı. ${ne.join('. ')}.` : '';
}
function surguDizi(p, cw) { // yan yana kapaklı sütunlar: { r, a, b }
  const l = [];
  for (let r = 0; r < p.sira; r++) for (let c = 0, a = -1; c <= p.sutun; c++) {
    const v = c < p.sutun && p.hucre?.[`${c}-${r}`] === 1; if (v && a < 0) a = c;
    if (!v && a >= 0) { if (acilimUygun('surgu', (c - a) * (cw + T) - T, 0)) l.push({ r, a, b: c - 1 }); a = -1; }
  }
  return l;
}
export const kabarti = p => KABARTI[p.kapak];
const KABARTI = { duz: 0, yivli: 9, cerceve: 7, dalga: 7, baklava: 7, ayna: 4, camSeffaf: 0, camBuzlu: 0 }, yuzN = k => k === 'cerceve' ? 0 : KABARTI[k]; // desen çerçevenin içindeki düz yüze işlenir
export function surguKapak(s, gruplar, { k, x, y, cw, h, D, p }) { // iki ray, üst üste binen kapaklar
  const n = Math.max(2, Math.ceil(cw / 1100)), B = 30, kw = (cw - 4 + (n - 1) * B) / n, inc = kabarti(p), cy = y + h / 2;
  for (let i = 0; i < n; i++) {
    const gr = `${k}s${i}`, arka = i % 2, kx = x - cw / 2 + 2 + kw / 2 + i * (kw - B), kz = D / 2 - 9 - inc - (arka ? 22 + inc : 0), o = { m: 'kapak', grup: gr };
    gruplar[gr] = { tip: 'surgu', acilim: 'surgu', git: i === 0 ? kw - B : i === 3 ? B - kw : 0, pan: { x: kx, y: cy, w: kw, h: h - 4 }, n: kz + 9 + yuzN(p.kapak) };
    kapakParca(s, gruplar[gr], p, 'Sürgülü kapak', kw, h - 4, kx, cy, kz, o);
    const yan = i === n - 1 ? 1 : -1; kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: gruplar[gr].pan, yan, hx: kx + yan * (kw / 2 - 36), hy: h > 900 ? y + h * 0.45 : cy, z: D / 2, zg: kz + 9 + inc + 0.5, boy: Math.min(190, h * 0.4), yon: 'y', gomme: true }); // gömme kulp
  }
  for (const [a, b] of [[y + 1, 'alt'], [y + h - 1, 'üst']]) s.push(kutu(`Ray, ${b}`, cw, 2, 50, x, a, D / 2 - 34, { m: 'metal', damar: 'x', sus: true }));
}
function ozelKapak(s, gruplar, { k, x, y, cw, h, D, p, solda, en = cw }) {
  const ac = p.acilim, inc = kabarti(p), kz = D / 2 - 9 - inc, cy = y + h / 2;
  if (ac === 'surgu') return surguKapak(s, gruplar, { k, x, y, cw, h, D, p });
  if (ac === 'katlanir') { // yan yana menteşeli iki kanat; genişte iki takım
    const tk = en > 620 ? 2 : 1, w = (cw - 4 - (tk * 2 - 1) * 3) / (tk * 2);
    for (let i = 0; i < tk; i++) {
      const sol = tk === 2 ? !i : solda, yon = sol ? -1 : 1, x0 = sol ? x - cw / 2 + 2 : x + cw / 2 - 2, ara = w + 3;
      for (let j = 0; j < 2; j++) {
        const gr = `${k}f${i}${j}`, kx = x0 - yon * (w / 2 + j * ara), o = { m: 'kapak', grup: gr };
        gruplar[gr] = j ? { tip: 'kat', x: x0 - yon * ara, x0, w: ara, z: kz - 9, yon, acilim: ac } : { tip: 'kapak', aci: 1.36, x: x0, z: kz - 9, yon, acilim: ac, kulpsuz: true };
        Object.assign(gruplar[gr], { pan: { x: kx, y: cy, w, h: h - 4 }, n: kz + 9 + yuzN(p.kapak) });
        kapakParca(s, gruplar[gr], p, 'Katlanır kapak', w, h - 4, kx, cy, kz, o);
        if (j) kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: gruplar[gr].pan, yan: yon, hx: kx + yon * (w / 2 - 30), hy: h > 900 ? y + h * 0.45 : cy, z: kz + 9 + inc, boy: Math.min(180, h * 0.45), yon: 'y' });
      }
    }
  } else if (ac === 'kepenk') { // çıtalar yukarıda sarılır
    const n = Math.max(3, Math.round((h - 4) / 42)), b = (h - 4) / n, gr = `${k}r`; gruplar[gr] = { tip: 'kepenk', acilim: ac, yuzey: 'duz', kulpsuz: true, x, y: y + h - 2, z: D / 2 - 14, pan: { x, y: cy, w: cw - 4, h: h - 4 }, n: D / 2 };
    for (let i = 0; i < n; i++) s.push(kutu(i ? 'Kepenk çıtası' : 'Kepenk tutamağı', cw - 4, b - 3, i ? 10 : 18, x, y + 2 + b * (i + 0.5), D / 2 - (i ? 14 : 10), { m: 'kapak', damar: 'x', grup: gr }));
  } else {
    const yuk = ac === 'yukari', gr = `${k}d`, o = { m: 'kapak', grup: gr }; gruplar[gr] = { tip: 'devrik', acilim: ac, x, y: yuk ? y + h - 2 : y + 2, z: kz, yon: yuk ? -1 : 1, pan: { x, y: cy, w: cw - 4, h: h - 4 }, n: kz + 9 + yuzN(p.kapak) };
    kapakParca(s, gruplar[gr], p, yuk ? 'Kalkar kapak' : 'Düşer kapak', cw - 4, h - 4, x, cy, kz, o);
    kulpKoy(s, gruplar, p, { gr, tur: 'kapak', pan: gruplar[gr].pan, yan: 0, hx: x, hy: yuk ? y + 36 : y + h - 36, z: D / 2, boy: Math.min(200, cw * 0.4), yon: 'x' });
  }
}

const yuvarlak = (w, d, r) => {
  const a = [], k = Math.min(r, w / 2, d / 2);
  if (k < 2) return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  for (const [sx, sy, b] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]])
    for (let i = 0; i <= 10; i++) { const t = (b + i * 9) * Math.PI / 180; a.push([sx * (w / 2 - k) + Math.cos(t) * k, sy * (d / 2 - k) + Math.sin(t) * k]); }
  return a;
};

function masa(p) {
  const { g: W, y: H, d: D } = p, t = p.tabla || 36, s = [], h = H - t;
  s.push({ ad: 'Tabla', sekil: yuvarlak(W, D, p.kose), eksen: 'y', kal: t, pah: 3, b: [W, t, D], p: [0, H - t / 2, 0], m: 'govde', damar: 'x', sekilli: p.kose >= 2, ...(p.tabla === 36 && { kat: 2 }) });
  const kh = kenarHesap(p, s[0].sekil, t); if (kh) s[0].kenar = kh;
  const a = p.masaAyak;
  if (a === 'dort') {
    const k = 68, R = Math.min(p.kose, W / 2, D / 2), cek = [110, 100].map(v => Math.max(v, R - (R - 12) * Math.SQRT1_2 + k / 2)), x = W / 2 - cek[0], z = D / 2 - cek[1]; // köşe yuvarlandıkça ayak içeri girer
    for (const i of [-1, 1]) for (const j of [-1, 1]) s.push(kutu('Ayak', k, h, k, i * x, h / 2, j * z, { masif: true }));
    for (const j of [-1, 1]) s.push(kutu('Kayıt', 2 * x - k, 85, 24, 0, h - 43, j * z, { damar: 'x' }));
    for (const i of [-1, 1]) s.push(kutu('Kayıt', 24, 85, 2 * z - k, i * x, h - 43, 0, { damar: 'z' }));
  } else if (a === 'metal') {
    const x = W / 2 - 220, z = D / 2 - 90;
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) s.push(kutu('Profil', 60, h - 30, 30, i * x, h / 2, j * z, { m: 'metal' }));
      s.push(kutu('Profil', 60, 15, 2 * z + 30, i * x, h - 7.5, 0, { m: 'metal' }), kutu('Profil', 60, 15, 2 * z + 30, i * x, 7.5, 0, { m: 'metal' }));
    }
  } else {
    const x = W / 2 - 240, z = D / 2 - 130, L = Math.hypot(2 * z, h) - 34, ac = Math.atan2(2 * z, h);
    for (const i of [-1, 1]) for (const j of [-1, 1]) s.push(kutu('Çapraz ayak', 58, L, 80, i * x + j * 29, h / 2, 0, { r: [j * ac, 0, 0], masif: true }));
    s.push(kutu('Bağlantı kirişi', 2 * x - 116, 90, 40, 0, h / 2, 0, { damar: 'x' }));
  }
  return { parcalar: s, gruplar: {}, hucreler: [], yuz: [{ yuzey: 'ust', x: 0, y: 0, w: W, h: D, n: H, sekil: s[0].sekil }] };
}

// --- Yalnızca galeride kullanılan atölye işleri ---
function bank({ g: W, y: H, d: D }) { // CNC ile dilimlenmiş dalgalı bank
  const n = Math.round(W / 36), s = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), a = Math.sin(u * Math.PI * 2 - 0.6) * 0.5 + 0.5, sirt = 90 + 330 * a, uc = D / 2 - 20 + 20 * Math.sin(u * 5), pr = [], oh = H - 25 * a;
    const nokta = [[-D / 2 + 30, 0], [-D / 2 + 110, 0], [-D / 2 + 170, 130], [uc - 200, 130], [uc - 130, 0], [uc - 40, 0], [uc - 15, 220], [uc, oh - 30], [uc - 30, oh], [40, oh - 22], [-D / 2 + 190, oh - 8], [-D / 2 + 120, oh + sirt * 0.45], [-D / 2 + 62, oh + sirt], [-D / 2 + 28, oh + sirt], [-D / 2 + 20, oh + sirt * 0.5], [-D / 2, H * 0.5]];
    const N = nokta.length;
    for (let k = 0; k < N; k++) for (let q = 0; q < 6; q++) { // Catmull-Rom yumuşatma
      const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(o => nokta[(k + o + N) % N]), t = q / 6;
      pr.push([0, 1].map(e => 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t * t + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t ** 3)));
    }
    s.push({ ad: 'Dilim', sekil: pr.map(([z, y]) => [-z, Math.max(0, y)]), eksen: 'x', kal: T, pah: 1, b: [T, H + sirt, D], p: [-W / 2 + W * u, 0, 0], m: 'govde', damar: 'z' });
  }
  for (const [y, z] of [[190, -120], [190, 120]]) s.push(kutu('Bağlantı mili', W, 22, 22, 0, y, z, { m: 'metal', damar: 'x' }));
  return { parcalar: s, gruplar: {}, hucreler: [] };
}
function altigen({ d: D }) { // Altıgen duvar rafı
  const s = [], R = 250, a = R * Math.sqrt(3) / 2;
  for (const [q, r] of [[-1.5, 0], [0, 1], [1.5, 0], [0, -1], [3, 1], [-3, 1]]) {
    const cx = q * R * 1.012, cy = 1450 + r * a * 1.012 + (0);
    for (let i = 0; i < 6; i++) { const t = (30 + i * 60) * Math.PI / 180; s.push(kutu('Altıgen kenarı', R - 10, T, D, cx + Math.cos(t) * (a - 9), cy + Math.sin(t) * (a - 9), 0, { r: [0, 0, t + Math.PI / 2], damar: 'x' })); }
  }
  return { parcalar: s, gruplar: {}, hucreler: [] };
}
function yatak({ g: W, y: H, d: D }) { // Çatılı çocuk yatağı (g: uzunluk, d: en)
  const s = [], k = 60, dik = 1150, x = W / 2 - k / 2, z = D / 2 - k / 2, cati = H - dik, L = Math.hypot(z, cati), ac = Math.atan2(z, cati);
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) s.push(kutu('Dikme', k, dik, k, i * x, dik / 2, j * z, { masif: true }), kutu('Çatı kirişi', k, L + 30, k, i * x, dik + cati / 2, j * z / 2, { r: [-j * ac, 0, 0], masif: true }));
    for (const y of [250, 480]) s.push(kutu('Baş tahtası', 24, 150, D - 2 * k, i * x, y, 0, { damar: 'z' }));
  }
  s.push(kutu('Mahya', W, k, k, 0, H, 0, { damar: 'x', masif: true }));
  for (const j of [-1, 1]) s.push(kutu('Yan kayıt', W - 2 * k, 150, 24, 0, 250, j * z, { damar: 'x' }), kutu('Saçak kirişi', W - 2 * k, k, k, 0, dik - 30, j * z, { damar: 'x', masif: true }));
  s.push(kutu('Korkuluk', W - 2 * k, 150, 24, 0, 480, -z, { damar: 'x' }));
  for (let i = 0; i < 12; i++) s.push(kutu('Lata', 80, T, D - 2 * k, -W / 2 + 130 + i * (W - 260) / 11, 235, 0, { damar: 'z' }));
  return { parcalar: s, gruplar: {}, hucreler: [] };
}

export function kur(p) {
  if (p.kosede) return koseKur(p); // iki kol ayrı kurulur, listeler birleşir
  const f = { masa, bank, altigen, yatak, smasa: serbestMasa, sdolap: serbestDolap }[p.tip] || (p.kolon ? dolapKur : kasa); // kasa: sütun ve sıra sayılı eski tasarımlar
  const k = f(p); // yuz: desen işlenebilen yüzler { yuzey, grup?, x, y, w, h, n: yüzün dış konumu, sekil? }
  k.yuz = [...Object.entries(k.gruplar).filter(q => q[1].pan && !q[1].ic).map(([grup, g]) => ({ yuzey: 'on', grup, ...g.pan, n: g.n, ...(camAyna(grupYuzu(p, g)) && { yasak: true }) })), ...(k.yuz || [])]; // yasak: cama ve aynaya CNC işlenmez
  return kesonEkle(p, ekKur(p, k)); // keson sonra eklenir: LED ve kablo deliği yalnız masanın parçalarına bakar
}

export const malz = (p, m) => MALZEME[m] ? m : m === 'kapak' ? p.kapakMalzeme || p.malzeme : m === 'arka' && MALZEME[p.malzeme].arkalik ? p.malzeme : m === 'arka' || m === 'ic' ? 'kayin' : p.malzeme; // arkalık gövdeyle aynı yüzeyli 8 mm levha
export const arkalikEn = p => MALZEME[malz(p, 'arka')].plaka.en - 20; // bundan geniş arkalık tek parça çıkmaz

// Kenar bandı yapıştırılacak kenarlar. Masif parçada ve boyanan levhada bant olmaz.
export function bantYeri(p, s) {
  if (s.masif || !MALZEME[malz(p, s.m)].bant || /Arkalık|yanı$|arkası$|tabanı$|arkalık|Baza|bazası|Kepenk/.test(s.ad)) return '';
  if (/^Köşe L/.test(s.ad)) return s.sekil ? 'İç köşe, iki kenar' : 'Ön kenar';
  return /kapak$|önü$|dolgusu$|^Cam çerçeve/i.test(s.ad) || p.tip === 'calisma' && s.ad === 'Üst tabla' && !s.keson ? 'Dört kenar' // masa tablasının her kenarı görünür
    : s.ad === 'Tabla' ? 'Bütün çevre' : /Kayıt|kiriş/.test(s.ad) ? '' : 'Ön kenar';
}

// Köşe dolapta parçanın adı kolunu da söyler; düz dolapta ad değişmez
export const kolAdi = s => s.kol ? `${s.ad} (${KOL_AD[s.kol]})` : s.keson ? `${s.ad} (keson)` : s.ad;
// Kesilecek her parça tek tek: [{ s (kur'un parçası), kat (0, 1, 2), r (kesim listesindeki satırı, adetsiz) }]. boy: damar yönü.
// Kesim listesi, parça numarası, etiket ve plaka dosyası buradan çıkar.
export function kesimParcalari(p, k = kur(p)) {
  const hep = [];
  for (const x of k.parcalar) {
    if (x.sus || x.m === 'metal') continue;
    const e = { x: 0, y: 1, z: 2 }[x.damar], kal = Math.min(...x.b), ki = x.b.indexOf(kal);
    const mal = malz(p, x.m), M = MALZEME[mal]; if (M.levha === false) continue; let boy = x.b[e], en = x.b[[0, 1, 2].find(i => i !== e && i !== ki) ?? 0];
    const o = { ad: kolAdi(x), boy: Math.round(boy), en: Math.round(en), kal: Math.round(kal), malzeme: x.masif && !M.masif ? `Kayın, ${M.ad.toLocaleLowerCase('tr').replace('mdf', 'MDF')} renginde` : M.ad, mal, masif: !!x.masif, bant: bantYeri(p, x) };
    if (x.sekilli) { // CNC'nin izleyeceği dış hat: [boy, en] ekseninde, sol üst köşeye göre, yüzü yukarı (aynalanmaz)
      const q = x.sekil.map(([a, b]) => x.eksen === 'z' ? [b, a] : x.eksen === 'x' ? [b, x.p[0] < 0 ? -a : a] : [a, -b]), m0 = Math.min(...q.map(c => c[0])), m1 = Math.min(...q.map(c => c[1]));
      o.yol = q.map(([a, b]) => [Math.round(a - m0), Math.round(b - m1)]);
      if (x.on) { o.on = x.on; o.bantBoy = Math.round(q.slice(1, x.on).reduce((t, c, i) => t + Math.hypot(c[0] - q[i][0], c[1] - q[i][1]), 0)); } // kavisli ön kenar: noktaların ilk on tanesi, bant boyu eğrinin boyudur
    }
    for (const [ad, kat] of katla(x) || [[o.ad, 0]]) hep.push({ s: x, kat, r: kat ? { ...o, ad, kal: o.kal / 2, bant: kat === 1 ? o.bant : '' } : o }); // iki kat tablanın bandı yapıştırmadan sonra bir kez çekilir
  }
  return hep;
}
// Aynı ölçülü parçaları birleştirilmiş kesim listesi
export function kesimListesi(p) {
  const L = new Map();
  for (const { r } of kesimParcalari(p)) { const k = Object.values(r).join('|'); L.has(k) ? L.get(k).adet++ : L.set(k, { ...r, adet: 1 }); }
  return [...L.values()].sort((a, b) => a.malzeme.localeCompare(b.malzeme, 'tr') || b.kal - a.kal || b.boy - a.boy);
}

// Camcıya verilecek cam ve ayna ölçüleri; kesim listesine, plakaya ve CNC'ye girmez. boy: düşey ölçü
export function camListesi(p, k = kur(p)) {
  const L = new Map();
  for (const x of k.parcalar) {
    const M = MALZEME[malz(p, x.m)]; if (x.sus || x.m === 'metal' || M.levha !== false) continue;
    const ayna = x.m === 'ayna', g = k.gruplar[x.grup], q = g?.kulp, delik = ayna && q && !g.kulpsuz && !['gizli', 'boydan', 'oyuk'].includes(q.model) && !q.gomme;
    const [boy, en] = x.siparis || [x.b[1], x.b[0]];
    const o = { ad: kolAdi(x), boy: Math.round(boy), en: Math.round(en), kal: Math.round(Math.min(...x.b)), tur: M.ad, not: (ayna ? 'Kenar rodajlı' : 'Temperli, kenar rodajlı') + (delik ? ', kulp deliği açılacak' : '') }; // varsayım: rodaj ve temper
    const a = JSON.stringify(o); L.has(a) ? L.get(a).adet++ : L.set(a, { ...o, adet: 1 });
  }
  return [...L.values()].sort((a, b) => a.tur.localeCompare(b.tur, 'tr') || b.boy - a.boy);
}
// Kapaklarda birden çok yüzey varsa adetleriyle: "2 aynalı, 1 düz"
export function kapakDokumu(p, k = kur(p)) {
  const n = {}; for (const g of Object.values(k.gruplar)) if (g.tip !== 'cekmece') { const st = grupYuzu(p, g); n[st] = (n[st] || 0) + 1; }
  return Object.keys(n).some(st => st !== p.kapak && (camAyna(st) || camAyna(p.kapak))) ? Object.entries(n).map(([st, a]) => `${a} ${KAPAKLAR[st].toLocaleLowerCase('tr')}`).join('; ') : '';
}

// Sipariş özetindeki kısa satır: aynalı ya da cam kapak, cam raf, donanım kalitesi. Hiçbiri yoksa boş
export function ekSecim(p) {
  const k = kur(p); if (p.tip === 'masa' || p.tip === 'smasa') return ekKisa(p, k).join('; ');
  const  n = donanimAdedi(k), ad = s => s.toLocaleLowerCase('tr'), yuzler = kapakDokumu(p, k) || (Object.values(k.gruplar).some(g => g.tip !== 'cekmece' && camAyna(grupYuzu(p, g))) ? ad(KAPAKLAR[p.kapak]) : '');
  return [yuzler && `kapak: ${yuzler}`, k.parcalar.some(s => s.ad === 'Cam raf') && 'cam raf', p.mentese && n.mentese && `${ad(MENTESE[p.mentese])} menteşe`, p.ray && n.ray && (p.ray === 'tam' ? 'tam açılan ray' : 'yavaş kapanan ray'), ...ekKisa(p, k)].filter(Boolean).join('; ');
}
// Aynı levhadan çıkan parçaları malzemenin kendi plakasına dizer: raf (first-fit decreasing height) yöntemi.
// Damarlı malzemede parça döndürülmez. Damarsızda yalnız plaka azalıyorsa ya da parça başka türlü sığmıyorsa çeyrek tur döner (don).
// tek: yalnız bir levha (stoktaki kalan parça) doldurulur, sığmayanlar 'artan' olarak döner.
function plakala(ps, tek) {
  const { damar } = MALZEME[ps[0].mal], plaka = tek || MALZEME[ps[0].mal].plaka, cevir = q => ({ ...q, boy: q.en, en: q.boy, don: true, ...(q.yol && { yol: q.yol.map(([a, b]) => [q.en - b, a]) }) });
  const diz = l => {
    const plakalar = [], artan = [];
    for (const q of [...l].sort((a, b) => b.en - a.en || b.boy - a.boy)) {
      const w = q.boy + BICAK, h = q.en + BICAK; let ok = false;
      if (tek && (q.boy > plaka.boy || q.en > plaka.en)) { artan.push(q); continue; }
      for (const pl of plakalar) {
        const r = pl.raflar.find(r => r.h >= h && r.x + w <= plaka.boy + BICAK);
        if (r) { pl.parcalar.push({ ...q, x: r.x, y: r.y }); r.x += w; ok = true; break; }
        if (pl.alt + h <= plaka.en + BICAK) { pl.raflar.push({ y: pl.alt, h, x: w }); pl.parcalar.push({ ...q, x: 0, y: pl.alt }); pl.alt += h; ok = true; break; }
      }
      if (!ok && tek && plakalar.length) artan.push(q);
      else if (!ok) plakalar.push({ alt: h, raflar: [{ y: 0, h, x: w }], parcalar: [{ ...q, x: 0, y: 0 }] });
    }
    return tek ? [plakalar[0] || { raflar: [], parcalar: [] }, artan] : plakalar;
  };
  const yerlesik = q => q[0].parcalar.reduce((t, a) => t + a.boy * a.en, 0);
  if (tek) { const [pl, artan] = [diz(ps), ...(damar ? [] : [diz(ps.map(q => q.en > q.boy ? cevir(q) : q)), diz(ps.map(q => q.boy > q.en && q.boy <= plaka.en ? cevir(q) : q))])].reduce((a, b) => yerlesik(b) > yerlesik(a) ? b : a); return { ...pl, doluluk: yerlesik([pl]) / (plaka.boy * plaka.en), artan }; }
  const puan = l => l.length + 1000 * l.flatMap(pl => pl.parcalar).filter(q => q.boy > plaka.boy || q.en > plaka.en).length;
  const sonuc = [diz(ps), ...(damar ? [] : [diz(ps.map(q => q.en > q.boy ? cevir(q) : q)), diz(ps.map(q => q.boy > q.en && q.boy <= plaka.en ? cevir(q) : q))])].reduce((a, b) => puan(b) < puan(a) ? b : a);
  for (const pl of sonuc) pl.doluluk = pl.parcalar.reduce((t, q) => t + q.boy * q.en, 0) / (plaka.boy * plaka.en);
  return sonuc;
}
export const kalanaDiz = (ps, levha) => plakala(ps, levha);
// Kesim listesini levhaya göre ayırıp plakalara dizer. Masif parça plakadan kesilmez.
export function yerlestir(liste) {
  const gr = {};
  for (const s of liste) if (!s.masif) (gr[`${s.malzeme}, ${s.kal} mm`] ??= []).push(...Array(s.adet).fill(s));
  return Object.entries(gr).map(([ad, ps]) => ({ ad, plaka: MALZEME[ps[0].mal].plaka, plakalar: plakala(ps) }));
}
export const yerlesim = p => yerlestir(kesimListesi(p));

const tablaMi = (p, s) => !s.keson && (s.ad === 'Tabla' || p.tip === 'calisma' && s.ad === 'Üst tabla');
const tekerTutar = l => Math.round(FIYAT.ayak.tekerlek / 4 * l.filter(tekerMi).length); // panelde dört tekerleğin fiyatı yazar, fazlası oranlanır
export function fiyat(p) {
  const k = kur(p), kalem = { Malzeme: 0, 'Kapak ve çekmece': 0, 'Ayak ve kulp': 0, 'Proje ve hazırlık': FIYAT.taban };
  for (const s of k.parcalar) {
    if (s.sus || s.m === 'metal') continue;
    const [a, b] = [...s.b].sort((x, y) => y - x), kal = Math.min(...s.b);
    kalem.Malzeme += a * b / 1e6 * (s.arkalik || s.m === 'arka' || s.m === 'ic' ? FIYAT.arkalikM2 : MALZEME[malz(p, s.m)].m2 * (tablaMi(p, s) ? kal > 30 ? FIYAT.tabla.ciftKat : kal === 30 && p.tip !== 'smasa' ? FIYAT.tabla.otuzKat : 1 : kal > 30 ? 1.7 : 1)); // çizilen masada 30 mm eskiden beri tek levha fiyatınadır
  }
  for (const g of Object.values(k.gruplar)) {
    kalem['Kapak ve çekmece'] += g.tip === 'cekmece' ? FIYAT.cekmece + FIYAT.cekmeceYuzey[g.islem] : FIYAT.kapak[g.yuzey || p.kapak];
    if (!g.kulpsuz) kalem['Ayak ve kulp'] += FIYAT.kulp[g.kulp?.model || 'gizli'] * (g.kulp?.adet || 1);
    if (g.acilim) kalem['Kapak mekanizması'] = (kalem['Kapak mekanizması'] || 0) + FIYAT.acilim[g.acilim];
  }
  const D = FIYAT.donanim, { mentese, ray } = donanimAdedi(k), fark = (p.mentese === 'yavas' ? mentese * D.yavasMentese : 0) + ray * ({ yavas: D.yavasRay, tam: D.tamRay }[p.ray] || 0);
  if (fark) kalem['Donanım kalitesi'] = fark;
  for (const [a, b] of Object.entries(k.aksesuar || {})) kalem[a] = b;
  if (k.ek) for (const [a, b] of Object.entries(k.ek)) kalem[a] = (kalem[a] || 0) + b;
  else kalem['Ayak ve kulp'] += p.tip === 'masa' ? FIYAT.masaAyak[p.masaAyak] : p.ayak === 'tekerlek' ? tekerTutar(k.parcalar.filter(s => !s.keson)) : (FIYAT.ayak[p.ayak] || 0) * (k.kollar?.length || 1); // varsayım: her kol ve köşe birimi için bir ayak takımı
  if (k.parcalar.some(s => s.keson)) kalem['Ayak ve kulp'] += tekerTutar(k.parcalar.filter(s => s.keson));
  const kh = k.parcalar.find(s => s.kenar)?.kenar; if (kh?.w) kalem['Kenar işleme'] = kh.boy / 1000 * FIYAT.kenarIslem[kh.bicim];
  for (const [pk, kk] of kollu(p, k)) for (const it of dolular(pk)) { if (desenTasma(pk, it, kk) > 0.97) continue; const a = it.tur === 'yazi' ? 'CNC yazı' : 'CNC desen'; kalem[a] = (kalem[a] || 0) + desenFiyat(it); } // parçaya düşmeyen desen işlenmez, ücreti de alınmaz
  const delik = k.delikler.filter(d => d.uretim).length; if (delik) kalem['Kablo deliği'] = delik * FIYAT.kablo;
  if (k.led.length) { const t = ledToplam(k); kalem['LED aydınlatma'] = t.metre * FIYAT.ledMetre + t.trafo * FIYAT.ledTrafo; }
  for (const a in kalem) kalem[a] = Math.round(kalem[a] / 1000) * 1000;
  const ham = Object.values(kalem).reduce((a, b) => a + b, 0), toplam = Math.round(ham / 10000) * 10000;
  return { kalem, toplam };
}
export const MENTESE = { standart: 'Standart', yavas: 'Yavaş kapanan' }, RAY_TURU = { standart: 'Standart', yavas: 'Yavaş kapanan', tam: 'Tam açılan ray' };
// Kalite seçiminin uygulandığı kapak ve metal raylı çekmece sayısı
export const donanimAdedi = k => { const l = Object.values(k.gruplar); return { mentese: l.filter(g => g.tip === 'kapak' || g.tip === 'devrik').length, ray: l.filter(g => g.tip === 'cekmece' && g.ray).length }; };
// Fiyat dökümü satırları; yuvarlama farkı ayrı satırda gösterilir ki toplam tutsun
export const kalemHtml = f => { const l = Object.entries(f.kalem).filter(q => q[1]), y = f.toplam - l.reduce((a, q) => a + q[1], 0); if (y) l.push(['Yuvarlama', y]); return l.map(([a, b]) => `<div><dt>${a}</dt><dd>${tl(b)}</dd></div>`).join(''); };
// Desenin işlenemeyecek (açık bölmeye, boşluğa veya dışarı gelen) kısmı, 0..1
export function desenTasma(p, it, k = kur(p)) {
  const a = (it.aci || 0) * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), [cx, cy] = merkezi(p, it), y = k.yuz.filter(q => q.yuzey === it.yuzey && !q.yasak), l = kopyaYerleri(it), N = 10; let dis = 0;
  for (const [ox, oy] of l) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = ox + ((i + 0.5) / N - 0.5) * it.g, v = oy + ((j + 0.5) / N - 0.5) * it.h * (it.tur === 'yazi' ? 0.72 : 1), X = cx + u * C - v * S, Y = cy + u * S + v * C; if (!y.some(q => Math.abs(X - q.x) <= q.w / 2 + 4 && Math.abs(Y - q.y) <= q.h / 2 + 4 && (!q.sekil || icinde(q.sekil, X - q.x, Y - q.y)))) dis++; }
  return dis / (l.length * N * N);
}
export function desenUyari(p, k = kur(p)) { // müşteriye ve atölyeye söylenecekler
  if (p.kosede) return kollu(p, k).flatMap(([a, b], i) => desenUyari(a, b).map(t => `${i + 1}. kol: ${t}`));
  const l = []; for (const it of dolular(p)) { const t = desenTasma(p, it, k), ad = desenAdi(it).replace(/^Yazı: (.*)$/, '“$1” yazısı'); if (t > 0.03 && camaDeger(p, it, k)) l.push(t > 0.97 ? `${ad} cam ya da aynalı kapağa denk geliyor. Cama ve aynaya CNC işlenmez; desen saklanır ama üretime geçmez, ücreti de eklenmedi.` : `${ad} cam ya da aynalı kapağa taşıyor. Cama ve aynaya CNC işlenmez, o kısım üretime geçmez.`); else if (t > 0.97) l.push(`${ad} bir kapağa veya yüzeye denk gelmiyor, işlenmeyecek. Ücreti fiyata eklenmedi.`); else if (t > 0.03) l.push(`${ad} yaklaşık yüzde ${Math.round(t * 100)} oranında boşluğa veya dışarı taşıyor. O kısım işlenmez.`); }
  return l;
}
export function camaDeger(p, it, k = kur(p)) { // desenin kapladığı alan cam ya da aynalı bir kapağa değiyor mu
  const b = kapladigi(p, it); return k.yuz.some(y => y.yasak && y.yuzey === it.yuzey && b.x0 < y.x + y.w / 2 && b.x1 > y.x - y.w / 2 && b.y0 < y.y + y.h / 2 && b.y1 > y.y - y.h / 2);
}
// Cam ve ayna seçiminde müşteriye ve atölyeye söylenecekler
function camUyari(p, k) {
  const l = new Set();
  for (const g of Object.values(k.gruplar)) {
    if (g.yok === 'egimli') l.add('Üstü eğimli modülün kapağı düz yapılır: eğik kesimde cam çerçeve ve ayna uygulanmıyor.');
    if (g.yok === 'dar') l.add(`${cm(CERCEVE_ENAZ)} cm’den dar ya da kısa kapakta cam çerçeve kurulamaz; o kapak düz yapılır.`);
    const q = g.kulp; if (g.tip !== 'cekmece' && camli(grupYuzu(p, g)) && q && !g.kulpsuz && q.model !== 'gizli' && Math.abs(q.hx - g.pan.x) < g.pan.w / 2 - CERCEVE && Math.abs(q.hy - g.pan.y) < g.pan.h / 2 - CERCEVE) l.add('Bir kulp camın ortasına geliyor. Kulbu çerçeveye alın; camın üstüne kulp takılmaz.');
  }
  const genis = Math.max(0, ...k.parcalar.filter(s => s.ad === 'Cam raf').map(s => s.b[0]));
  if (genis > CAM_ACIKLIK) l.add(`${cm(Math.round(genis))} cm genişliğinde cam raf var. ${cm(CAM_ACIKLIK)} cm’den geniş cam raf ağır yükte esner ve kırılabilir; bölmeyi daraltın ya da ahşap raf seçin.`);
  return [...l];
}
// Yüzeyi ince kaplama olan levhaya oyma istenmişse tek cümlelik bilgi; seçim engellenmez
export function malzemeUyari(p, k = kur(p)) {
  if (p.kosede) return [...new Set(kollu(p, k).flatMap(q => malzemeUyari(...q)))];
  const ince = m => !MALZEME[malz(p, m)].oyma, on = gr => k.parcalar.some(s => s.grup === gr && /kapak$|önü$|^Cam çerçeve/i.test(s.ad) && ince(s.m)), d = dolular(p).filter(it => desenTasma(p, it, k) <= 0.97);
  const oyuk = Object.entries(k.gruplar).some(([gr, g]) => grupYuzu(p, g) !== 'duz' && !camAyna(grupYuzu(p, g)) && on(gr)) || d.some(it => it.yuzey === 'on' ? k.yuz.some(y => y.grup && !y.yasak && on(y.grup)) : ince('govde'));
  return [...(oyuk ? ['Suntalam ve MDF lamın yüzeyi ince kaplamadır, oyulan yerde levhanın içi görünür; oymalı yüzeyde ahşap ya da lake daha iyi sonuç verir.'] : []), ...camUyari(p, k), ...kavisUyari(k), ...arkaUyari(p), ...tekerUyari(p, k), ...tablaUyari(p), ...ekUyari(p, k)];
}
// Tekerlekli mobilyada devrilme; serbest dolapta yalnız yere basan gövde tabandır, duvara asılan modül sayılmaz
function tekerUyari(p, k) {
  if (p.ayak !== 'tekerlek' || !k.parcalar.some(s => tekerMi(s) && !s.keson)) return [];
  if (!p.moduller) return [devrilme(p)].filter(Boolean);
  const yer = p.moduller.filter(m => m.y <= 0), ust = p.moduller.filter(m => !asili(p, m)), x = a => Math.min(...a.map(m => m.x)), t = { g: Math.max(...yer.map(m => m.x + m.g)) - x(yer), d: Math.max(...yer.map(m => m.d)), y: Math.max(...ust.map(m => m.y + Math.max(m.h, m.h2))) };
  return [devrilme(t), p.moduller.some(m => asili(p, m)) && 'Duvara asılan modüllere tekerlek takılmaz; tekerlek yalnız yere basan modüllerin altındadır.'].filter(Boolean);
}
// Kirişsiz masada (metal, çapraz ayak) tablanın ayaklar arasında taşıyabileceği açıklık kalınlığa bağlıdır. Kalınlığı seçilmemiş eski masada uyarı yoktur
function tablaUyari(p) {
  if (p.tip !== 'masa' || !p.tabla || p.masaAyak === 'dort') return []; const t = tablaSarkar(p.g - (p.masaAyak === 'metal' ? 440 : 480), p.tabla);
  return t ? [`${t} ${p.tabla < 36 ? 'Daha kalın tabla ya da' : 'Daha kısa masa ya da'} dört ayak seçin.`] : [];
}
// Arkalıksız bölüm: yüksek ya da geniş mobilya sallanır. Varsayım: 120 cm üstü yükseklik ya da 80 cm üstü genişlik
export const arkaSabit = p => !!(p.kolon || p.moduller)?.some(q => q.arkaliksiz) && (p.y > 1200 || p.g > 800);
const arkaUyari = p => arkaSabit(p) ? ['Arkalıksız gövde sallanabilir; bu ölçüde mobilya duvara sabitlenmeli.'] : [];
export function desenSigdir(p) { // taşan desenleri en yakın uygun yüzeye alır, gerekirse küçültür
  if (p.kosede) return kollu(p).reduce((n, q) => n + desenSigdir(q[0]), 0); // desen nesneleri kolla ortaktır
  const k = kur(p); let n = 0;
  for (const it of dolular(p)) {
    if (desenTasma(p, it, k) <= 0.03) continue; const [cx, cy] = merkezi(p, it), y = k.yuz.filter(q => q.yuzey === it.yuzey && !q.sekil && !q.yasak).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)), sek = k.yuz.find(q => q.yuzey === it.yuzey && q.sekil);
    let q = y[0]; if (sek && p.tip === 'smasa') { const i = icNokta(p); q = { x: i.x, y: i.y, w: i.r * 1.5, h: i.r * 1.3 }; } else q ??= sek; if (!q) continue;
    const kb = kapladigi(p, it), w = kb.x1 - kb.x0, h = kb.y1 - kb.y0, o = Math.min(1, q.w * 0.94 / w, q.h * 0.94 / h), S = DESEN_SINIR; if (o < 1) { it.g = Math.max(S.g[0], Math.floor(it.g * o)); it.h = Math.max(S.h[0], Math.floor(it.h * o)); if (it.tekrar) it.tekrar = { ...it.tekrar, ara: it.tekrar.ara * o }; }
    const b = yuzeySinir(p, it.yuzey), kb2 = kapladigi(p, it), W = (kb2.x1 - kb2.x0) / 2, H = (kb2.y1 - kb2.y0) / 2, sik = (v, m, e) => e <= 0 ? m : Math.min(m + e, Math.max(m - e, v)), X = sek ? q.x : sik(cx, q.x, q.w / 2 - W), Y = sek ? q.y : sik(cy, q.y, q.h / 2 - H);
    it.u = (X - b.x0) / (b.x1 - b.x0); it.v = (Y - b.y0) / (b.y1 - b.y0); n++;
  }
  return n;
}
// Yeni yazının veya desenin ilk yeri: ön yüz yerine görünür, boş bir yüzey
export function ilkYer(p) {
  if (p.tip === 'smasa') { const b = yuzeySinir(p, 'ust'), n = icNokta(p); return { yuzey: 'ust', u: (n.x - b.x0) / (b.x1 - b.x0), v: (n.y - b.y0) / (b.y1 - b.y0), en: n.r * 1.7, boy: n.r * 1.1 }; }
  if (p.tip === 'masa') return { yuzey: 'ust', u: 0.5, v: 0.5, en: p.g * 0.6, boy: p.d * 0.5 };
  if (p.tip === 'sdolap') { const k = kur(p), q = k.yuz.filter(y => y.yuzey === 'on' && !y.yasak).sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (q) return { yuzey: 'on', u: (q.x + p.g / 2) / p.g, v: q.y / p.y, en: q.w * 0.8, boy: q.h * 0.6 }; const s = k.yuz.filter(y => y.yuzey === 'sag').sort((a, b) => b.h - a.h)[0]; return { yuzey: 'sag', u: 0.5, v: s ? s.y / p.y : 0.5, en: p.d * 0.8, boy: (s?.h || p.y) * 0.5 }; }
  return p.y > 1100 ? { yuzey: 'sag', u: 0.5, v: 1 - 350 / p.y, en: p.d * 0.86, boy: 500 } : { yuzey: 'ust', u: 0.5, v: 0.5, en: p.g * 0.7, boy: p.d * 0.7 };
}
export function yaziDesen(p, yazi) { // kısa yoldan yazılan yazı
  const y = ilkYer(p); let h = 90, g = Math.max(20, yazi.length * 0.62 * h); if (g > y.en) { h = Math.max(15, h * y.en / g); g = Math.max(20, y.en); }
  const it = yeniDesen({ tur: 'yazi', yazi, font: 'duz', yuzey: y.yuzey, u: y.u, v: y.v, g, h });
  if (p.tip !== 'smasa' && p.tip !== 'sdolap' && y.yuzey === 'ust') { it.u = 1 - (g / 2 + 90) / p.g; it.v = (h / 2 + 50) / p.d; } return it; // masada ve alçak mobilyada sağ ön köşe
}
export const tl = k => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(k / 100);
export const cm = mm => (mm / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
export const olcu = p => p.kosede ? `${koseOzet(p)}, ${cm(p.y)} cm yüksek, ${p.kosede.d === p.d ? cm(p.d) : `${cm(p.d)} ve ${cm(p.kosede.d)}`} cm derin` : `${cm(p.g)} × ${cm(p.y)} × ${cm(p.d)} cm`;
export function sureHafta(p) { return 3 + (kollu(p).reduce((t, q) => t + dolular(q[0]).length, 0) > 3 ? 1 : 0) + (p.tip === 'masa' && !p.keson ? 0 : Math.ceil(Object.keys(kur(p).gruplar).length / 5)); }
