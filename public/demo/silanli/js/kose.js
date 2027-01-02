// Köşe (planda L) dolap: birinci kol arka duvarda, ikinci kol yan duvarda. Ölçüler mm.
// p.kosede: { yon: 'sag' | 'sol', tur: 'kor' | 'lraf', g, d (ikinci kolun gövde eni ve derinliği), dolgu, agiz, raf, kolon, desen? }
// Birinci kol p'nin kendisidir; p.g birinci kolun gövde enidir. İkinci kol aynı dolapKur ile kendi ekseninde kurulur, sonra planda 90° döner.
// Parça ölçüsü ve yeri kolun kendi eksenindedir; kesim, bant ve CNC bu yüzden düz dolaptakiyle aynıdır. Parça ve grup kolunu taşır: kol 1, 2 ya da 0 (köşe birimi).
// İkinci kolun sütun kimlikleri 50'den başlar: kulp, kablo ve seçim anahtarları iki kolda çakışmaz. Yükseklik, renk, kapak, kulp ve ayak ortaktır.
import { MALZEME } from './ayar.js';
import { tekerKoy, ayakBoyu } from './teker.js';
import { T, TIPLER, kutu, kur, malz, kabarti, arkalikEn, cm } from './mobilya.js';
import { LIM, yerler, kolBoy, kolDer, duzelt, kolonEn, kolonSil } from './dolap.js';

export const KOL2 = 50, KOSE_TIP = ['dolap', 'kitaplik'];
// Varsayımlar (mm): marangoz kendi ölçüsüne göre değiştirir
export const KOSE = {
  dolgu: [20, 300], ilkDolgu: 50, // kesilip takılabilen en dar çıta, yeni köşedeki ilk çıta
  agiz: [200, 600], ilkAgiz: 300, // L rafın iki ön kenarının görünen boyu
  pay: 5, // açılan kapak ile öbür kolun arasında kalan boşluk
  enazAgiz: 200, rahatAgiz: 450, rahatSutun: 350, // kör sütunda kapak takılabilen en dar ağız, rahat ağız, öbür sütunların rahat eni
  uzan: 500, // ağızdan yana doğru kolun yetiştiği yer
  bindirme: 60, // birinci koldaki çıtanın ikinci kolun arkasına giren kısmı
  rafAra: 120, rafHedef: 340, sarkma: 900, geri: 30, // L rafların en az arası, yeni köşedeki arası, sarkma sınırı, ön kenarın geri çekilmesi
};
export const KOL_AD = { 1: '1. kol', 2: '2. kol', 0: 'köşe' };
const sik = (v, a, b) => Math.min(b, Math.max(a, v)), top = l => l.reduce((a, b) => a + b, 0), sm = v => cm(Math.round(v)), uc = p => p.kosede.yon === 'sag' ? 1 : -1;
const sonKolon = (l, yan) => yan === 'sag' ? l.at(-1) : l[0], kol2mi = a => parseInt(a) >= KOL2, ayir = (o, iki) => Object.fromEntries(Object.entries(o || {}).filter(([a]) => kol2mi(a) === iki));

// Bir kolun düz dolap gibi görünüşü. _kose yalnız hesap içindir, saklanmaz. Dizi ve nesneler ortaktır: içleri değişince tasarım da değişir
export function kolP(p, n) {
  const { kosede: K, ...q } = p; if (!K) return p;
  const karsi = K.yon === 'sag' ? 'sol' : 'sag', i2 = { d: K.d }, d2 = kolDer(i2, sonKolon(K.kolon, karsi)), kor = K.tur === 'kor', on = p.g / 2 - d2, d1 = Math.max(...yerler(p).filter(r => { const x = uc(p) * r.x; return x + r.w / 2 + T >= on && x - r.w / 2 - T <= on + T; }).map(r => r.d), 0) || p.d; // ikinci kolun ön yüzüne bakan sütunun derinliği
  if (q.kulpOzel) { q.kulpOzel = ayir(p.kulpOzel, n === 2); if (!Object.keys(q.kulpOzel).length) delete q.kulpOzel; }
  if (n === 1) return { ...q, _kose: { no: 1, uc: K.yon, kor: kor ? K.d + K.dolgu : 0, der: d2 } };
  delete q.desen; delete q.duvar;
  return { ...q, g: K.g, d: K.d, kolon: K.kolon, ...(K.desen && { desen: K.desen }), _kose: { no: 2, uc: karsi, kor: 0, cita: kor ? K.dolgu + p.d - d1 : 0 } };
}
function kolYaz(p, n, v) {
  const K = p.kosede, { _kose, ...q } = v, koru = ['kosede', 'kulpOzel', ...(n === 2 ? ['g', 'd', 'kolon', 'desen', 'duvar'] : [])];
  if (n === 2) {
    const s = new Set(q.kolon.map(k => k.id)); for (const k of q.kolon) if (k.id < KOL2) { let i = KOL2; while (s.has(i)) i++; s.add(i); k.id = i; }
    Object.assign(K, { g: q.g, d: q.d, kolon: q.kolon }); if (q.desen) K.desen = q.desen; else delete K.desen;
  }
  const ko = { ...ayir(p.kulpOzel, n !== 2), ...q.kulpOzel }; if (Object.keys(ko).length) p.kulpOzel = ko; else delete p.kulpOzel;
  for (const a of Object.keys(p)) if (!koru.includes(a) && !(a in q)) delete p[a];
  for (const a in q) if (!koru.includes(a)) p[a] = q[a];
}
// Düz dolap işlemini seçili kolda çalıştırır; köşe yoksa işlem tasarımın kendisindedir
export function kolYap(p, n, f) { if (!p.kosede) return f(p); const v = kolP(p, n), r = f(v); kolYaz(p, n, v); return r; }
// Desen ve kulp çizim alanı için canlı görünüş: okunan ve yazılan alan doğrudan seçili koldadır
export function kolCanli(al, n) {
  const ikinci = ['g', 'd', 'kolon', 'desen'];
  return new Proxy({}, {
    get: (_, a) => { const p = al(); return a === 'kosede' ? undefined : a === '_kose' ? kolP(p, n)._kose : n === 2 && a === 'duvar' ? undefined : n === 2 && ikinci.includes(a) ? p.kosede[a] : p[a]; },
    set: (_, a, v) => { const p = al(), o = n === 2 && ikinci.includes(a) ? p.kosede : p; if (v === undefined) delete o[a]; else o[a] = v; return true; },
    deleteProperty: (_, a) => { const p = al(); delete (n === 2 && ikinci.includes(a) ? p.kosede : p)[a]; return true; },
    has: (_, a) => a !== 'kosede' && a in al(), ownKeys: () => Object.keys(kolP(al(), n)), getOwnPropertyDescriptor: (_, a) => ({ enumerable: true, configurable: true, value: kolP(al(), n)[a] }),
  });
}
// Hesabı kol kol yapmak için: [[kolun tasarımı, kolun parçaları]]. Düz dolapta tek çift vardır
export const kollu = (p, k) => p.kosede ? (k?.kollar || kur(p).kollar).filter(q => q.no).map(q => [q.p, q.k]) : [[p, k]];

// Planda yerler: orijin birinci kolun ortası. b: ikinci kolun dönüşü, xc: yan duvarın yüzü, bosluk: ikinci kolun birinci kolun önünden uzaklığı
export function konum(p) {
  const K = p.kosede, s = uc(p), ek = K.tur === 'kor' ? 0 : K.d + K.agiz, bosluk = K.tur === 'kor' ? K.dolgu : K.agiz, xc = s * (p.g / 2 + ek);
  return { s, bosluk, xc, b: -s * Math.PI / 2, x: xc - s * K.d / 2, z: p.d / 2 + bosluk + K.g / 2, duvar1: p.g + ek, duvar2: p.d + bosluk + K.g };
}
// Kolun eksenindeki noktayı plana taşır
export const plana = (p, no, x, z) => { if (no !== 2) return [x, z]; const k = konum(p); return k.s > 0 ? [k.x - z, k.z + x] : [k.x + z, k.z - x]; };

// --- Köşe birimi: L raflar, iki arkalık ve ayak ---
function lBirim(p) {
  const K = p.kosede, s = uc(p), { xc } = konum(p), x0 = p.g / 2, X = Math.abs(xc), a = -p.d / 2, on = p.d / 2 + K.agiz, k1 = sonKolon(p.kolon, K.yon), k2 = sonKolon(K.kolon, K.yon === 'sag' ? 'sol' : 'sag');
  const d1 = kolDer(p, k1), d2 = kolDer({ d: K.d }, k2), H = Math.min(kolBoy(p, k1), kolBoy(p, k2)), ay = yerler(p)[0].ay, IH = H - ay - 2 * T, l = [], koy = (ad, w, h, d, x, y, z, o) => l.push(kutu(ad, w, h, d, s * x, y, z, o)); let iki = false;
  const M = MALZEME[malz(p, 'govde')].plaka, damar = MALZEME[malz(p, 'govde')].damar;
  // arka: duvardan içeri pay, on: ön kenardan geri çekilme
  const lLevha = (ad, y, arka, geri) => {
    const u = X - arka, v = a + arka, f1 = a + d1 - geri, f2 = X - d2 + geri, w = u - x0, d = on - v, sigar = (b, e) => b <= M.boy && e <= M.en;
    if (sigar(w, d) || !damar && sigar(d, w)) {
      const cx = (x0 + u) / 2, cz = (v + on) / 2, yol = [[x0, v], [u, v], [u, on], [f2, on], [f2, f1], [x0, f1]].map(([x, z]) => [s * (x - cx), cz - z]);
      return l.push({ ad, sekil: s > 0 ? yol.reverse() : yol, eksen: 'y', kal: T, pah: 1, b: [w, T, d], p: [s * cx, y, cz], m: 'govde', damar: 'x', sekilli: true });
    }
    iki = true; koy(`${ad}, uzun parça`, w, T, f1 - v, (x0 + u) / 2, y, (v + f1) / 2, { damar: 'x' }); koy(`${ad}, kısa parça`, u - f2, T, on - f1, (f2 + u) / 2, y, (f1 + on) / 2, { damar: 'z' });
  };
  lLevha('Köşe L üst tabla', H - T / 2, 0, 0); lLevha('Köşe L alt tabla', ay + T / 2, 0, 0);
  const n = lRafSayisi(K.raf, IH); for (let i = 1; i <= n; i++) lLevha('Köşe L raf', ay + T + (IH + T) * i / (n + 1) - T / 2, 10, KOSE.geri);
  const oy = ay + (H - ay) / 2, e = arkalikEn(p), bol = w => Math.min(w, IH) > e ? 2 : 1, w1 = X - x0, w2 = on - a - 10, n1 = bol(w1), n2 = bol(w2);
  for (let i = 0; i < n1; i++) koy('Köşe arkalık', w1 / n1, IH, 8, x0 + w1 / n1 * (i + 0.5), oy, a + 6, { m: 'arka', damar: w1 / n1 > e ? 'x' : 'y' });
  for (let i = 0; i < n2; i++) koy('Köşe arkalık', 8, IH, w2 / n2, X - 6, oy, a + 10 + w2 / n2 * (i + 0.5), { m: 'arka', damar: w2 / n2 > e ? 'z' : 'y' });
  if (p.ayak === 'baza') {
    const f1 = a + d1 - 40, f2 = X - d2 + 40; koy('Köşe bazası', f2 - T / 2 - x0, 70, T, (x0 + f2 - T / 2) / 2, 35, f1, { damar: 'x' }); koy('Köşe bazası', T, 70, on - f1 + T / 2, f2, 35, (f1 - T / 2 + on) / 2, { damar: 'z' }); koy('Köşe bazası', w1, 70, T, (x0 + X) / 2, 35, a + 30, { damar: 'x' });
  } else for (const [x, z] of [[X - 55, a + 55], [X - d2 + 55, a + d1 - 55]]) p.ayak === 'tekerlek' ? tekerKoy(l, s * x, z) : koy('Ayak', p.ayak === 'metal' ? 22 : 44, ay, p.ayak === 'metal' ? 22 : 44, x, ay / 2, z, { m: p.ayak === 'metal' ? 'metal' : 'govde', masif: true });
  return { parcalar: l, gruplar: {}, hucreler: [], yuz: [], led: [], delikler: [], iki, H, ay };
}
const rafEnCok = IH => Math.max(0, Math.floor((IH - KOSE.rafAra) / (KOSE.rafAra + T)));
export const lRafSayisi = (n, IH) => sik(n, 0, Math.min(8, rafEnCok(IH)));

export function koseKur(p) {
  const K = p.kosede, kn = konum(p), l = [1, 2].map(no => { const q = kolP(p, no); return { no, p: q, k: kur(q), ad: KOL_AD[no], yer: no === 2 ? { b: kn.b, x: kn.x, z: kn.z } : { b: 0, x: 0, z: 0 } }; });
  if (K.tur === 'lraf') { const { desen, duvar, kulpOzel, kosede, ...q } = p; l.push({ no: 0, p: q, k: lBirim(p), ad: KOL_AD[0], yer: { b: 0, x: 0, z: 0 } }); }
  for (const q of l) { for (const s of q.k.parcalar) s.kol = q.no; for (const g of Object.values(q.k.gruplar)) g.kol = q.no; for (const h of q.k.hucreler) h.kol = q.no; }
  // Köşedeki kapak çiftleri: ikisi tam açıkken çarpışıyorsa ya da hangisi önce açılsa öbürünün yolunu kapatıyorsa ikinci koldaki bekler; yalnız yolları kesişiyorsa sırayla açılır
  const A = yollar(p, l[0]), B = yollar(p, l[1]), bekler = [];
  for (const v of B) for (const u of A) {
    if (u.y[0] >= v.y[1] || v.y[0] >= u.y[1] || u.k[0] >= v.k[1] || v.k[0] >= u.k[1] || u.k[2] >= v.k[3] || v.k[2] >= u.k[3]) continue;
    const son = kesisir(u.l.at(-1), v.l.at(-1)), ikinci = v.l.some(q => kesisir(q, u.l.at(-1))), birinci = u.l.some(q => kesisir(q, v.l.at(-1))), birlikte = v.l.some((q, i) => kesisir(q, u.l[i]));
    if (son || ikinci && birinci) { bekler.push(v.g); continue; } if (!ikinci && !birinci && !birlikte) continue;
    const [once, sonra] = ikinci ? [v.g, u.g] : [u.g, v.g]; if (once.sira === 2 || sonra.sira === 1) bekler.push(v.g); else { once.sira = 1; sonra.sira = 2; }
  }
  for (const g of bekler) g.bekler = true; // ikisi aynı anda açık duramaz: 3B'de ikinci koldaki kapalı kalır, müşteriye söylenir
  for (const g of Object.values(l[1].k.gruplar)) if (g.ic && bekler.some(b => b.tip !== 'cekmece' && Math.abs(b.pan.x - g.pan.x) < (b.pan.w + g.pan.w) / 2 && Math.abs(b.pan.y - g.pan.y) < b.pan.h / 2)) g.bekler = true; // kapalı kapağın arkasındaki çekmece de bekler
  const hep = a => l.flatMap(q => q.k[a] || []), ak = {}; for (const q of l) for (const [a, b] of Object.entries(q.k.aksesuar || {})) ak[a] = (ak[a] || 0) + b;
  return { parcalar: hep('parcalar'), gruplar: Object.assign({}, ...l.map(q => q.k.gruplar)), hucreler: hep('hucreler'), yuz: l[0].k.yuz, led: hep('led'), delikler: hep('delikler'), kollar: l, ...(Object.keys(ak).length && { aksesuar: ak }) };
}

// --- Kapak ve çekmecenin planda kapladığı yer ---
function cikinti(k, ad) { // kulbun kapak yüzünden çıkıntısı
  let m = 0; for (const s of k.parcalar) if (s.ad === 'kulp' && s.grup === ad) m = Math.max(m, s.p[2] + (s.boru ? Math.max(...s.boru.map(q => q[2])) + s.cap : s.b[2] / 2)); return m;
}
const yuzKab = (p, g) => kabarti({ kapak: g.yuzey || p.kapak });
function gruplar(q) { // kulp çıkıntısı ve ön yüz düzlemiyle birlikte
  return q._g ??= Object.entries(q.k.gruplar).filter(([, g]) => g.pan).map(([ad, g]) => { const h = q.k.hucreler.find(h => Math.abs(h.x - g.pan.x) < h.w / 2 + 1 && Math.abs(h.y - g.pan.y) < h.h / 2 + 1), on = h ? (h.z || 0) + (h.d || q.p.d) / 2 : q.p.d / 2; return { ad, g, on, kulp: Math.max(0, cikinti(q.k, ad) - on) }; });
}
// Açık haldeki plan alanı: { yol, y: [alt, üst] }. Yerinden çıkmayan kapakta null
export function acikAlan(p, q, g, t = 1) { // t: açılma oranı
  const r = gruplar(q).find(a => a.g === g); if (!r) return null; const { x, y, w, h } = g.pan; let yol, dy = [y - h / 2, y + h / 2];
  const duz = (a, b, z0, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]];
  if (g.tip === 'kapak') { const a = g.yon * (g.aci || 1.75) * t, C = Math.cos(a), S = Math.sin(a); yol = duz(0, -g.yon * w, -9, r.on - g.z + r.kulp).map(([u, v]) => [g.x + u * C + v * S, g.z - u * S + v * C]); }
  else if (g.tip === 'kat') yol = duz(g.x0, g.x0 - g.yon * (2 * g.w * Math.cos(1.36 * t) + 30), r.on, r.on + w * Math.sin(1.36 * t) / Math.sin(1.36) + r.kulp);
  else if (g.tip === 'cekmece') yol = duz(x - w / 2, x + w / 2, r.on - 20, r.on + g.git * t + r.kulp);
  else if (g.tip === 'devrik') { yol = duz(x - w / 2, x + w / 2, r.on, r.on + h); dy = g.yon < 0 ? [g.y - 40, g.y + 60] : [g.y - 60, g.y + 40]; }
  else return null;
  return { yol: yol.map(([a, b]) => plana(p, q.no, a, b)), y: dy };
}
const yollar = (p, q) => gruplar(q).map(({ g }) => { const l = [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(t => acikAlan(p, q, g, t)); if (!l[0]) return null; const n = l.flatMap(a => a.yol), X = n.map(a => a[0]), Z = n.map(a => a[1]); return { g, y: l[0].y, l: l.map(a => a.yol), k: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }; }).filter(Boolean); // açılma boyunca kapladığı yerler
function kesisir(a, b) { // dışbükey iki alan: ayıran eksen
  for (const l of [a, b]) for (let i = 0; i < l.length; i++) { const u = l[i], v = l[(i + 1) % l.length], n = [v[1] - u[1], u[0] - v[0]], iz = s => { const t = s.map(q => q[0] * n[0] + q[1] * n[1]); return [Math.min(...t), Math.max(...t)]; }, [a0, a1] = iz(a), [b0, b1] = iz(b), e = Math.hypot(...n); if (a1 <= b0 + 0.5 * e || b1 <= a0 + 0.5 * e) return false; }
  return true;
}
// En az dolgu: bir kolda açılan kapak ya da çekmece, öbür kolun kapalı yüzüne ve kulbuna KOSE.pay kadar uzak kalır.
// Gereken = öbür kolun kulp çıkıntısı + pay − açılan parçanın kendi kolunun köşe ucundan uzaklığı. Kör köşede birinci kolun ucu çıtanın kenarıdır
export function dolguEnaz(p, k = kur(p)) {
  const [a, b] = k.kollar, L = [a, b].map(q => {
    const ks = q.p._kose, s = ks.uc === 'sag' ? 1 : -1, u = s * (q.p.g / 2 - ks.kor), l = gruplar(q).filter(r => !r.g.ic);
    return { kulp: Math.max(0, ...l.map(r => r.kulp)), var: l.length > 0, uzak: Math.min(...l.map(({ g, on, kulp }) => {
      const e = s * (u - (g.pan.x + s * g.pan.w / 2)); if (g.tip !== 'kapak' || g.yon !== s) return e;
      return s * (u - g.x) - (g.acilim === 'katlanir' ? 18 + yuzKab(q.p, g) : on - g.z + kulp); })) }; // köşe yanında menteşeli kapak açılınca yüzü ve kulbu öbür kola döner
  });
  const ham = Math.max(...L.map((q, i) => q.var ? L[1 - i].kulp + KOSE.pay - q.uzak : 0), 0); return Math.max(KOSE.dolgu[0], Math.ceil((ham - 1e-6) / 5) * 5);
}
// Kör alan: { en, litre, erisilmez (litre), kapali: [sütun sırası], agiz: köşeye en yakın açık ağız }
export function korAlan(p) {
  const K = p.kosede; if (K?.tur !== 'kor') return null; const s = uc(p), xb = p.g / 2 - K.d - K.dolgu, r = { en: K.d + K.dolgu, litre: 0, erisilmez: 0, kapali: [], kirpik: [], agiz: null };
  yerler(p).forEach((q, c) => { const ic = s * q.x - q.w / 2, a = Math.min(q.w, xb - ic); if (a >= q.w - 0.01) return; const acik = Math.max(0, a), kor = q.w - acik, hac = w => Math.max(0, w) * (q.d - 30) * (q.h - q.ay - 2 * T) / 1e6, kap = acik < KOSE.enazAgiz;
    r.litre += hac(kor); r.erisilmez += hac(kap ? kor : kor - KOSE.uzan); if (kap) r.kapali.push(c); else { r.kirpik.push(c); r.agiz = acik; } });
  r.litre = Math.round(r.litre); r.erisilmez = Math.round(r.erisilmez); return r;
}

// "Duvarım" için birinci (arka) duvarın önden görünüşü: [düz görünüş, parçaları]. Mobilya köşeye dayalıdır; ikinci duvar girilmez.
// İkinci kol, yan duvar boyunca tek kutu sayılır. Yalnız hesap ve çizim içindir, saklanmaz
export function duvarGor(p, k = kur(p)) {
  const { kosede: K, ...q } = p, kn = konum(p), ox = kn.s * (kn.duvar1 - p.g) / 2, l = k.kollar.filter(r => r.no !== 2), kay = s => ({ ...s, p: [s.p[0] - ox, s.p[1], s.p[2]] });
  const kk = { parcalar: [...l.flatMap(r => r.k.parcalar.map(kay)), { ad: '2. kol', b: [K.d, p.y, K.g], p: [kn.x - ox, p.y / 2, kn.z], m: 'govde', damar: 'y' }], hucreler: [], led: [], delikler: [], yuz: [], gruplar: Object.fromEntries(Object.entries(k.kollar[0].k.gruplar).map(([a, g]) => [a, { ...g, ...(g.x !== undefined && { x: g.x - ox }), ...(g.pan && { pan: { ...g.pan, x: g.pan.x - ox } }) }])) };
  return [{ ...q, g: kn.duvar1, _kk: kk, ...(p.duvar && { duvar: { ...p.duvar, x: kn.s > 0 ? p.duvar.en - kn.duvar1 : 0 } }) }, kk];
}

// --- Söylenecekler: [{ t: metin, is?: düğmenin işi, ad?: düğmenin adı }] ---
export function koseNotlari(p, k = kur(p)) {
  const K = p.kosede, l = [], ez = dolguEnaz(p, k), ad = K.tur === 'kor' ? 'Köşe dolgusu' : 'L rafın ağzı', v = K.tur === 'kor' ? K.dolgu : K.agiz;
  if (v < ez) l.push({ t: `${ad} ${sm(v)} cm. Kapak, çekmece ve kulplar öbür kola çarpmasın diye en az ${sm(ez)} cm gerekir.`, is: 'yeter', ad: `Yeterli yap (${sm(ez)} cm)` });
  const o = korAlan(p); if (o) {
    const sira = l => l.map(c => c + 1 + '.').join(' ve ');
    if (o.kapali.length) l.push({ t: `1. kolun ${sira(o.kapali)} sütunu 2. kolun arkasında kalıyor, açık ağzı ${cm(KOSE.enazAgiz)} cm’den az. Buraya kapak ve çekmece yapılmaz; seçiminiz saklanır.` });
    if (o.erisilmez > 0 || o.kapali.length || o.agiz < KOSE.rahatAgiz - 0.5) l.push({ t: `Kör alan ${sm(o.en)} cm eninde, yaklaşık ${o.litre} litre; ${o.erisilmez ? `bunun yaklaşık ${o.erisilmez} litresine elle erişilemez` : `ağzı ${sm(o.agiz)} cm, uzanmak zor`}. Ulaşmak için köşe sütununun ağzı genişletilebilir ya da köşe açık L rafa çevrilebilir.`, is: 'erisim', ad: o.kapali.length ? 'Kör sütunu komşusuyla birleştir, ağzı genişlet' : 'Köşe sütununun ağzını genişlet' });
    else l.push({ t: `Kör alan ${sm(o.en)} cm eninde, yaklaşık ${o.litre} litre. ${sm(o.agiz)} cm’lik ağızdan uzanılarak kullanılır.` });
  }
  if (Object.values(k.gruplar).some(g => g.bekler)) l.push({ t: 'Köşede iki kolun kapak ya da çekmecesi aynı anda açılırsa çarpışır; önce biri kapatılır. 3B’de “Kapakları aç” deyince 2. koldaki kapalı kalır.' });
  if (Object.values(k.gruplar).some(g => g.sira && !g.bekler)) l.push({ t: 'Köşedeki kapakların açılma yolları kesişir: biri tam açıldıktan sonra öbürü açılır.' });
  if (Object.values(k.gruplar).some(g => g.sinirli)) l.push({ t: 'Köşe yanındaki kapak 90 derecede durur; menteşesine açı sınırlayıcı takılır.' });
  if (k.kollar[2]?.k.iki) l.push({ t: 'L raf bu ölçüde tek levhadan çıkmaz: iki parça kesilir, köşede birleştirilir ve ek yeri görünür.' });
  const kn = konum(p), b = Math.max(Math.abs(kn.xc) - p.g / 2, p.d + K.agiz); if (K.tur === 'lraf' && b > KOSE.sarkma) l.push({ t: `L rafın bir kolu ${sm(b)} cm; ağır yükte köşede sarkabilir. Duvara taşıyıcı çıta gerekir.` });
  return l;
}
// İş emri, yazdırma ve liste için köşenin satırları: [başlık, metin]
export function koseSatirlari(p) {
  const K = p.kosede, kn = konum(p), o = korAlan(p), yan = K.yon === 'sag' ? 'sağ' : 'sol';
  return [['Köşe', `${yan} köşe, ${K.tur === 'kor' ? `kör köşe, dolgu ${sm(K.dolgu)} cm` : `L raflı köşe, ${K.raf} ara raf, ağız ${sm(K.agiz)} cm`}`], ['Duvar boyları', `arka duvar ${sm(kn.duvar1)} cm, ${yan} duvar ${sm(kn.duvar2)} cm`], ...(o ? [['Kör alan', `${sm(o.en)} cm, yaklaşık ${o.litre} litre, ${o.erisilmez ? `${o.erisilmez} litresine elle erişilemez` : 'ağızdan uzanılır'}`]] : []),
    ['1. kol', `${sm(p.g)} cm en, ${sm(p.d)} cm derinlik`], ['2. kol', `${sm(K.g)} cm en, ${sm(K.d)} cm derinlik`]];
}
// Atölyede yapılış sırası ve yerinde bakılacaklar
export function birlesmeSirasi(p) {
  const K = p.kosede, kor = K.tur === 'kor', kn = konum(p);
  return [`Duvarların gönyesini ölçün: köşeden arka duvarda 60 cm, yan duvarda 80 cm işaretleyin, çapraz 100 cm olmalı. Fark varsa ${kor ? 'dolgu çıtası' : 'L raflar'} kesilmeden önce kaçıklığa göre düzeltilir.`,
    `1. kol arka duvara yerleşir, ${K.yon === 'sag' ? 'sağ' : 'sol'} ucu ${kor ? 'yan duvara dayanır' : `yan duvardan ${sm(kn.duvar1 - p.g)} cm uzakta kalır`}. Teraziye alınır.`,
    kor ? `1. kolun önündeki köşe dolgusu takılır; 2. kol bu çıtanın önüne, 1. kolun önünden ${sm(K.dolgu)} cm ileriye yerleşir.` : 'Köşe L alt tablası, arkalıkları, rafları ve üst tablası 1. kolun yan paneline bağlanır.',
    `2. kol yan duvara yerleşir ve ${kor ? 'dolgu çıtasıyla' : 'L tablalarla'} 1. kola bağlanır. Gövdeler birbirine vidalanmadan önce iki kolun üst kenarı aynı hizaya getirilir.`,
    'İki kol duvara sabitlenir, kapaklar en son takılır. Köşe yanındaki kapak ve çekmeceler tek tek açılıp öbür kola değmediği denenir.'];
}
export const koseOzet = p => { const k = konum(p); return `${sm(k.duvar1)} × ${sm(k.duvar2)} cm köşe`; };

// --- Düzenleme ---
// İki kolun ölçülerini kurallara uydurur; yükseklik ortaktır
export function koseDuzelt(p, tut) {
  const K = p.kosede, not = [], tek = (n, t) => {
    const ad = `${n}. kol: `; kolYap(p, n, v => { const y = v.y, l = (v._kose.alcak = v.kolon.every(k => k.h && k.h < y), duzelt(v, t)); not.push(...l.map(m => ad + m)); }); // bütün sütunları alçak kol, öbür kolun boyunu düşürmez
  };
  const oz = () => Math.max(...p.kolon.map(k => kolBoy(p, k)), ...K.kolon.map(k => kolBoy(p, k)));
  tek(1, tut); let y = p.y; tek(2); if (p.y !== y) { tek(1); y = p.y; tek(2); }
  const u = oz(); if (u < p.y && u >= TIPLER[p.tip].y[0]) { p.y = u; for (const k of [...p.kolon, ...K.kolon]) if (k.h >= u) delete k.h; }
  for (const [a, ad] of [['dolgu', 'Köşe dolgusu'], ['agiz', 'L rafın ağzı']]) { const v = K[a], [e, c] = KOSE[a]; K[a] = Math.round(sik(v, e, c)); if (v < e - 0.5 || v > c + 0.5) not.push(`${ad} ${cm(e)} ile ${cm(c)} cm arasında olabilir.`); }
  K.raf = Math.round(sik(K.raf, 0, 8)); return [...new Set(not)];
}
// Köşe yapar: birinci kol aynen kalır, ikinci kol köşeye en uzak sütunun düzenini alır
export function koseYap(p, yon) {
  if (!KOSE_TIP.includes(p.tip) || !p.kolon) return 'Köşe yalnız gardırop ve kitaplıkta yapılır.';
  const ornek = structuredClone(sonKolon(p.kolon, yon === 'sag' ? 'sol' : 'sag')), g = p.tip === 'dolap' ? 1000 : 900, n = 2, ay = ayakBoyu(p.ayak); for (const a of ['sabit', 'kablo', 'd']) delete ornek[a];
  p.kosede = { yon, tur: p.tip === 'kitaplik' ? 'lraf' : 'kor', g, d: p.d, dolgu: KOSE.ilkDolgu, agiz: KOSE.ilkAgiz, raf: Math.max(1, Math.round((p.y - ay - 2 * T) / KOSE.rafHedef) - 1), kolon: [...Array(n).keys()].map(i => ({ ...structuredClone(ornek), id: KOL2 + i, w: (g - (n + 1) * T) / n })) };
  koseDuzelt(p); yeterliYap(p, true); return '';
}
export const koseKaldir = p => { delete p.kosede; if (p.kulpOzel) { p.kulpOzel = ayir(p.kulpOzel, false); if (!Object.keys(p.kulpOzel).length) delete p.kulpOzel; } return ''; };
export function yeterliYap(p, ilk) { const K = p.kosede, a = K.tur === 'kor' ? 'dolgu' : 'agiz'; for (let i = 0; i < 4; i++) { const e = dolguEnaz(p); if (K[a] >= e) break; K[a] = e; } if (ilk && K.tur !== 'kor') { const q = { ...p, kosede: { ...K, tur: 'kor' } }; K.dolgu = Math.max(K.dolgu, dolguEnaz(q)); } return ''; }
// Köşedeki kör sütunlar komşusuna katılır, kalan köşe sütunu rahat ağız kadar genişler
export function erisimAc(p) {
  const K = p.kosede, c = () => K.yon === 'sag' ? p.kolon.length - 1 : 0, w = Math.min(LIM.w[1], K.d + K.dolgu - T + KOSE.rahatAgiz); let silinen = 0;
  for (let n = p.kolon.length; n > 1; n--) { // öbür sütunlar kullanışsız darlığa düşecekse bir sütun eksilir
    if ((p.g - (n + 1) * T - w) / (n - 1) >= KOSE.rahatSutun || n === 2 || p.g > (n - 1) * LIM.w[1] + n * T) break;
    kolYap(p, 1, v => kolonSil(v, c())); koseDuzelt(p); silinen++;
  }
  const n = p.kolon.length; if (n > 1 && p.kolon[c()].w < w) { kolYap(p, 1, v => kolonEn(v, c(), Math.min(w, p.g - (n + 1) * T - (n - 1) * LIM.w[0]))); koseDuzelt(p); }
  const o = korAlan(p), eksik = o.kapali.length ? 'Kör sütun bu genişlikte açılamıyor; 1. kolu genişletin ya da L raflı köşe seçin.' : o.agiz < KOSE.rahatAgiz - 0.5 ? `Ağız en çok ${sm(o.agiz)} cm olabildi; daha fazlası için 1. kolu genişletin.` : '';
  return [silinen && `${silinen} kör sütun komşusuna katıldı, içindeki düzen kalktı.`, eksik].filter(Boolean).join(' ') || `Köşe sütununun ağzı ${sm(o.agiz)} cm oldu.`;
}
