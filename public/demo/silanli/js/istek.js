// Ölçü ve istekten tasarım üretir. Sayfaya dokunmaz: "Ölçünüzle başlayın" ve "Yazarak başlayın" aynı işlevleri kullanır.
// istek: { tur, g, y, d (mm), malzeme, kapakMalzeme, kapakStil, acilim, kulp, ayak, isik, led, keson,
//   cekmece, raf, kapak, aski: sayı | true (var, sayısı yazılmadı) | false (istenmiyor),
//   yan: { cekmece, raf, keson: 'sag' | 'sol' | 'iki' }, tabla (mm), koseYaricap (mm, masa), kose: 'sag' | 'sol' | true (köşe dolap) }
// Karşılanamayan istek sessizce değişmez: yapilamayan listesine nedeniyle yazılır.
import { T, TIPLER, yeniOrnek, kur, fiyat, cm, KAPAKLAR, ACILIM } from './mobilya.js';
import { GOVDE_MALZEME, MALZEME } from './ayar.js';
import { LIM, BOLUM, yeniDuzen, duzelt, tablaKal, enAz, uygunSayi, sayili, bolumYap, bolumSil, kolonEkle, kolonSil, ayakKoy, duzenUygula } from './dolap.js';
import { ayakBoyu, TABLA } from './teker.js';
import { KESON, kesonYerleri, kesonDenet } from './keson.js';
import { KOSE_TIP, koseYap } from './kose.js';
import { KULP } from './kulp.js';
import { temizTasarim } from './dogrula.js';
export { cumleCoz } from './cumle.js';

const EKSEN = [['g', 'genişlik', 'geniş'], ['y', 'yükseklik', 'yüksek'], ['d', 'derinlik', 'derin']];
const var_ = v => Number.isFinite(v), top = l => l.reduce((a, b) => a + b, 0);
// Türün sınırı dışında kalan ölçüler: [{ a, metin }]
export function sinirDisi(tip, o) {
  return EKSEN.flatMap(([a, ad, sifat]) => {
    const [az, cok] = TIPLER[tip][a], v = o[a]; if (!var_(v) || v >= az && v <= cok) return [];
    return [{ a, sinir: v < az ? az : cok, metin: v < az ? `en az ${cm(az)} cm ${sifat} olur, siz ${cm(v)} cm yazdınız` : `en çok ${cm(cok)} cm ${sifat} olur, siz ${cm(v)} cm yazdınız`, ad }];
  });
}

// --- Sütun ve bölümler ---
const ic = b => BOLUM[b.t].ic, icBoy = p => p.y - ayakBoyu(p.ayak) - T - tablaKal(p), cekmeceMi = b => ic(b) === 'cekmece';
const gereken = k => top(k.bol.map(enAz)) + (k.bol.length - 1) * T, bosId = k => { let i = 0; while (k.bol.some(b => b.id === i)) i++; return i; };
const dolaplar = p => p.kolon.filter(k => !k.diz), toplamCekmece = p => top(p.kolon.flatMap(k => k.bol.filter(cekmeceMi).map(b => b.n)));
const askiSay = p => p.kolon.flatMap(k => k.bol).filter(b => ic(b) === 'aski').length;
export const kapakSay = (p, k = kur(p)) => Object.values(k.gruplar).filter(g => g.tip !== 'cekmece').length;
// Sütundaki raf: bölümlerin içindekiler ve iki açık bölümü ayıranlar. Çekmecenin üstünü örten raf sayılmaz
const rafSay = k => top(k.bol.map(b => ic(b) === 'raf' ? b.n : 0)) + k.bol.slice(1).filter((b, i) => !cekmeceMi(b) && !cekmeceMi(k.bol[i])).length;
const degistir = (k, b, t, n) => { const i = k.bol.indexOf(b), y = bolumYap(t, b.h, { id: b.id }); if (n && sayili(t)) y.n = n; k.bol[i] = y; return y; };
const enBuyuk = l => l.reduce((a, b) => !a || b.h > a.h ? b : a, null);
const DAR = { dolap: 350, vestiyer: 350 }; // varsayım: sütun bundan dar kalıyorsa sütun azaltılır; 90 cm'yi geçince raf sarkmasın diye artar

// Türün örneğini verilen ölçüye getirir. Ölçü değişmez, sütun ve bölüm sayısı ölçüye uyar
function olcule(tip, o, n) {
  const p = yeniDuzen(yeniOrnek(tip)); for (const [a] of EKSEN) if (var_(o[a])) p[a] = o[a];
  if (!p.kolon) return p;
  if (tip === 'calisma') { if (p.g >= 2000) { const { y } = p; duzenUygula(p, 'iki'); p.y = y; } }
  else {
    const en = m => (p.g - (m + 1) * T) / m, orta = () => Math.floor(p.kolon.length / 2), azalt = () => { const g = p.g; kolonSil(p, orta()); p.g = g; };
    if (n) { while (p.kolon.length > n) azalt(); while (p.kolon.length < n && typeof kolonEkle(p, orta(), true) !== 'string'); }
    else { while (p.kolon.length > 1 && en(p.kolon.length) < (DAR[tip] || 280)) azalt(); while (en(p.kolon.length) > 900 && typeof kolonEkle(p, orta(), true) !== 'string'); }
  }
  return p;
}
// Bölümler yüksekliğe sığana kadar raf ve çekmece azalır, yetmezse bölüm kalkar
function sigdir(p) {
  p.kolon.forEach((k, c) => {
    if (k.diz) return; const H = icBoy(p);
    while (p.tip === 'kitaplik' && k.bol.length > 2 && k.bol.every(b => b.t === 'bos') && (H - (k.bol.length - 1) * T) / k.bol.length < 240) bolumSil(p, c, 1);
    for (let i = 0; i < 99 && gereken(k) > H; i++) { const b = k.bol.filter(b => b.n > 1).sort((a, b) => enAz(b) - enAz(a))[0]; if (b) b.n--; else if (k.bol.length > 1) bolumSil(p, c, k.bol.length - 1); else { degistir(k, k.bol[0], 'bos'); break; } }
  });
  duzelt(p);
}

const ortadan = l => { const m = (l.length - 1) / 2; return [...l.keys()].sort((a, b) => Math.abs(a - m) - Math.abs(b - m) || a - b).map(i => l[i]); };
const yandan = (l, yan) => yan === 'sag' ? [...l].reverse() : yan === 'sol' ? [...l] : yan === 'iki' ? l.map((_, i) => i % 2 ? l[l.length - 1 - (i >> 1)] : l[i >> 1]) : ortadan(l);
const YAN = { sag: 'sağda', sol: 'solda', iki: 'iki yanda' };
const kaldir = (p, k, f) => { for (const b of [...k.bol]) if (f(b)) degistir(k, b, p.tip === 'dolap' ? 'katli' : 'bos'); };

function rafKoy(p, q, not) {
  const n = q.raf, yan = q.yan?.raf, az = p.tip === 'dolap' || p.tip === 'vestiyer', t = p.tip === 'dolap' ? 'katli' : p.tip === 'ayakkabilik' ? 'ayakkabi' : 'raf'; let l = dolaplar(p);
  if (n === false) { for (const k of l) for (const b of [...k.bol]) if (['raf', 'ayakkabi'].includes(ic(b))) degistir(k, b, 'bos'); if (l.some(k => rafSay(k))) for (const k of l) { const c = p.kolon.indexOf(k); for (let i = k.bol.length - 1; i > 0; i--) if (!cekmeceMi(k.bol[i]) && !cekmeceMi(k.bol[i - 1])) bolumSil(p, c, i); } return; }
  if (n === true && !yan && l.some(k => rafSay(k) || k.bol.some(b => ic(b) === 'ayakkabi'))) return;
  if (yan === 'iki') l = [...new Set([l[0], l.at(-1)])]; else if (yan) l = yandan(l, yan).slice(0, 1); else if (!az && p.tip !== 'ayakkabilik') { const s = l.filter(k => !k.bol.some(cekmeceMi) || p.tip === 'kitaplik'); if (s.length) l = s; } else if (az) l = [l.find(k => k.bol.some(b => ic(b) === 'raf')) || l.at(-1)];
  let en = 0;
  for (const k of l) {
    const H = icBoy(p) - (!az && q.cekmece && l.length === 1 && dolaplar(p).length === 1 ? T + 1 + Math.min(var_(q.cekmece) ? q.cekmece : 1, 8) * (LIM.cekmece + 3) : 0); let istenen = n === true ? uygunSayi(t, H) : n; // tek sütunda çekmeceye de yer kalır
    if (az) { const b = k.bol.find(b => ic(b) === 'raf') || enBuyuk(k.bol.filter(b => !cekmeceMi(b))) || k.bol[0]; const y = degistir(k, b, t, 1), pay = H - gereken(k) + enAz(y); while (y.n < Math.min(istenen, 8) && enAz({ ...y, n: y.n + 1 }) <= pay) y.n++; y.h = Math.max(y.h, enAz(y)); en = Math.max(en, y.n); continue; }
    const iki = p.tip === 'kitaplik' && q.kapak !== undefined && q.kapak !== false && istenen > 3, sig = m => p.tip === 'ayakkabilik' ? m * 150 <= H : (m + 1) * LIM.raf + m * T <= H; // kapaklı kitaplıkta kapak alttaki iki gözü örter
    let m = Math.min(istenen, iki ? 10 : 8); while (m > 1 && !sig(m)) m--; if (!sig(m)) { k.bol = [{ id: 0, t: 'bos', h: H }]; k.kapak = []; continue; } k.kapak = p.tip === 'ayakkabilik' ? k.kapak.slice(0, 1).map(() => ({ a: 0, b: 0 })) : [];
    k.bol = iki && m > 3 ? [{ id: 0, t, h: H * 0.34, n: 1 }, { id: 1, t, h: H * 0.66, n: m - 2 }] : [{ id: 0, t, h: H, n: m }]; en = Math.max(en, m);
  }
  if (!en) not.push({ a: 'raf', t: 'Bu yüksekliğe raf sığmıyor.' }); else if (n !== true && en < n) not.push({ a: 'raf', t: `${n} raf bir sütuna sığmıyor; en çok ${en} raf kondu.` });
}

function cekmeceKoy(p, q, not) {
  const n = q.cekmece, yan = q.yan?.cekmece, tur = p.tip === 'dolap' ? 'camasir' : 'cekmece';
  if (n === false) { for (const k of dolaplar(p)) kaldir(p, k, cekmeceMi); if (p.tip === 'komodin' || p.tip === 'keson' || p.tip === 'calisma') for (const k of dolaplar(p)) for (const b of [...k.bol]) if (b.t === 'bos' && b.h > 300) degistir(k, b, 'raf', 1); return; }
  if (p.tip === 'calisma' && yan) { const { g, y } = p; duzenUygula(p, yan); Object.assign(p, { g, y }); }
  const l = dolaplar(p), dolu_ = (q.kapak || q.raf) && l.every(k => k.bol.every(cekmeceMi)); // bütün sütunlar çekmeceyse kapağa ve rafa yer açılır
  if (!yan && !dolu_ && (n === true ? toplamCekmece(p) > 0 : toplamCekmece(p) === n)) return;
  const tek = l.length === 1, H = icBoy(p), alcak = H < 700, ekle = !alcak || tek && (q.raf || q.kapak);
  if (yan && p.tip !== 'calisma' && tek) not.push({ a: 'yan', t: `Çekmece ${YAN[yan]} istendi; bu genişlikte tek sütun var, sağ ve sol ayrılmaz.` });
  for (const k of l) kaldir(p, k, cekmeceMi);
  if (ekle) for (const k of l) { const c = p.kolon.indexOf(k); while (k.bol.length > 2 && !alcak && k.bol[0].t === 'bos' && k.bol[0].h < 600 && p.tip === 'kitaplik' && k.bol.length > 4) bolumSil(p, c, 0); }
  const yer = k => ekle ? alcak ? H - gereken(k) - T : Math.min(1200, H * 0.62, H - gereken(k) - T) : H, dolu = k => Math.max(0, Math.min(8, LIM.bol > k.bol.length || !ekle ? Math.floor((yer(k) - 1) / (ekle && !alcak ? 130 : LIM.cekmece + 3)) : 0)), rahat = k => Math.min(dolu(k), Math.max(1, Math.round(yer(k) / 200)), 4);
  const sira = yandan(l, yan), hedef = n === true ? top(sira.slice(0, yan === 'iki' ? 2 : 1).map(k => Math.min(3, rahat(k)))) : n, sayi = new Map(sira.map(k => [k, 0]));
  let m = yan === 'iki' ? Math.min(2, sira.length) : 1; while (m < sira.length && top(sira.slice(0, m).map(rahat)) < hedef) m++;
  let kalan = hedef; const koy = ust => { while (kalan > 0) { const k = sira.slice(0, m).filter(k => sayi.get(k) < ust(k)).sort((a, b) => sayi.get(a) - sayi.get(b))[0]; if (!k) return; sayi.set(k, sayi.get(k) + 1); kalan--; } };
  koy(rahat); koy(dolu);
  for (const [k, a] of sayi) {
    if (!a) continue;
    if (!ekle) { k.bol = [{ id: 0, t: tur, h: H, n: a }]; k.kapak = []; continue; }
    const b = { id: bosId(k), t: tur, h: Math.min(a * 200, Math.max(yer(k), enAz({ t: tur, n: a }))), n: a };
    if (alcak) k.bol.push(b); else { for (const z of k.kapak) { z.a++; z.b++; } k.bol.unshift(b); }
  }
  if (kalan > 0) not.push({ a: 'cekmece', t: `${n} çekmece bu ölçüye sığmıyor; ${hedef - kalan ? `en çok ${hedef - kalan} çekmece kondu` : 'çekmece konamadı'}.` });
}

function askiKoy(p, q, not) {
  const n = q.aski; if (p.tip !== 'dolap' && p.tip !== 'vestiyer') { if (n !== false) not.push({ a: 'aski', t: `${TIPLER[p.tip].ad} modelinde askı bölümü yok; askı gardırop ve vestiyerde olur.` }); return; }
  const raf = p.tip === 'dolap' ? 'katli' : 'raf', hep = () => p.kolon.flatMap(k => k.bol.map(b => [k, b])), askilar = () => hep().filter(([, b]) => ic(b) === 'aski');
  if (n === true && askiSay(p)) return; const hedef = n === true ? 1 : n || 0;
  while (askiSay(p) > hedef) degistir(...askilar().at(-1), raf);
  while (askiSay(p) < hedef) { const b = hep().filter(([, b]) => ic(b) !== 'aski' && !cekmeceMi(b) && b.h >= 900).sort((a, b) => b[1].h - a[1].h)[0]; if (!b) break; degistir(...b, 'ceket'); }
  if (askiSay(p) < hedef) not.push({ a: 'aski', t: `${hedef} askı bölümü yan yana sığmıyor; ${askiSay(p)} askı bölümü kondu.` });
}

// Sütunda kapağın örteceği bölümler. kip: tam (çekmece dışındaki bütün boy), alt (alttaki göz), ayri (alt ve üst ayrı kapak)
function kapat(k, kip) {
  let a = 0, son = []; const par = []; k.bol.forEach((b, i) => { if (cekmeceMi(b)) a = i + 1; else par.push([a, i]); }); for (const [u, v] of par) if (!son.length || v - u > son[1] - son[0]) son = [u, v];
  k.kapak = []; if (!son.length) return; const [u, v] = son;
  k.kapak = kip === 'alt' ? [{ a: u, b: u }] : kip === 'ayri' && v > u ? [{ a: u, b: v - 1 }, { a: v, b: v }] : [{ a: u, b: v }];
}
function kapakKoy(p, q, not) {
  const n = q.kapak; if (n === false) { for (const k of p.kolon) k.kapak = []; return; }
  duzelt(p); const say = () => kapakSay(p), ilk = say(); if (n === true ? ilk : ilk === n) return;
  if (q.cekmece === undefined && dolaplar(p).every(k => k.bol.every(cekmeceMi))) for (const k of dolaplar(p)) for (const b of [...k.bol]) degistir(k, b, b.h >= 2 * LIM.raf + T ? 'raf' : 'bos', 1); // çekmece istenmediyse modelin çekmeceleri kapaklı bölüme döner
  const l = dolaplar(p).filter(k => k.bol.some(b => !cekmeceMi(b))), once = l.map(k => k.kapak), kipler = p.tip === 'kitaplik' && p.y > 1200 ? ['alt', 'tam', 'ayri'] : ['tam', 'alt', 'ayri'], kur_ = (s, kip) => { const sec = s.length; l.forEach(k => { k.kapak = []; }); for (let i = 0; i < sec; i++) kapat(s[i], kip); };
  if (!l.length) { not.push({ a: 'kapak', t: 'Bütün sütunlar çekmece oldu, kapağa yer kalmadı.' }); return; }
  if (n === true) return kur_(l, kipler[0]);
  let yakin = [Math.abs(ilk - n), null]; const sayilar = [...l.keys()].map(i => i + 1); if (p.tip === 'dolap' || p.tip === 'vestiyer') sayilar.reverse(); // gardıropta önce bütün sütunlar kapatılır
  for (const kip of kipler) for (const s of sayilar) {
    const sec = s === 1 ? ortadan(l).slice(0, 1) : yandan(l, 'iki').slice(0, s); kur_(sec, kip); const v = say(); if (v === n) return;
    if (Math.abs(v - n) < yakin[0]) yakin = [Math.abs(v - n), [sec, kip]];
  }
  if (yakin[1]) kur_(...yakin[1]); else l.forEach((k, i) => { k.kapak = once[i]; });
  not.push({ a: 'kapak', t: `${n} kapak bu ölçü ve düzende kurulamadı; ${say()} kapak var.` });
}

function kesonKoy(p, q, not) {
  const ist = p.tip === 'masa' && var_(q.cekmece) ? q.cekmece : KESON.ilk.n, n = Math.min(KESON.n[1], Math.max(KESON.n[0], ist));
  p.keson = { ...KESON.ilk, n, x: 0 }; const l = kesonYerleri(p, kur(p)); if (l.length) p.keson.x = (q.yan?.keson === 'sol' ? l[0] : l.at(-1))[1];
  const r = kesonDenet(p, kur(p)); if (!r.sigar) { if (!r.oner) { delete p.keson; not.push({ a: 'keson', t: `Keson masanın altına sığmıyor: ${r.neden.join('; ')}.` }); return; } p.keson = { ...r.oner }; not.push({ a: 'keson', t: `Keson bu masanın altına sığsın diye ${cm(r.oner.g)} × ${cm(r.oner.y)} × ${cm(r.oner.d)} cm oldu.` }); }
  if (n !== ist) not.push({ a: 'cekmece', t: `Masanın kesonunda ${KESON.n[0]} ile ${KESON.n[1]} arasında çekmece olur; ${n} çekmece kondu.` });
}

const AYAK = { baza: 1, metal: 1, ahsap: 1, tekerlek: 1 }, AYAK_AD = { baza: 'Baza', tekerlek: 'Tekerlek', capraz: 'Çapraz ayak', dort: 'Dört ayak', metal: 'Metal ayak', ahsap: 'Ahşap ayak' };
function kurulum(q, olcu, n) {
  const p = olcule(q.tur, olcu, n), not = [], ad = TIPLER[q.tur].ad, yok = (a, t) => not.push({ a, t }), masa = !p.kolon;
  // Renk ve ayrıntılar
  for (const a of ['malzeme', 'kapakMalzeme']) if (q[a] !== undefined) { if (!Object.hasOwn(GOVDE_MALZEME, q[a])) yok(a, `Bu malzeme gövdede ve kapakta kullanılmaz: ${MALZEME[q[a]]?.ad || 'bilinmeyen malzeme'}.`); else if (!masa || a === 'malzeme') p[a] = q[a]; }
  if (q.malzeme && !q.kapakMalzeme && !masa && Object.hasOwn(GOVDE_MALZEME, q.malzeme)) p.kapakMalzeme = q.malzeme;
  if (q.tabla !== undefined) { if (!masa && p.tip !== 'calisma') yok('tabla', `${ad} modelinde tabla kalınlığı seçilmez.`); else if (!Object.hasOwn(TABLA, q.tabla)) yok('tabla', `Tabla ${cm(q.tabla)} cm olmaz; 1,8, 3 ya da 3,6 cm seçilir.`); else if (p.tip === 'calisma' && q.tabla === 18) delete p.tabla; else p.tabla = q.tabla; }
  if (q.koseYaricap !== undefined) { if (!masa) yok('koseYaricap', 'Yuvarlak köşe yalnız masada seçilir.'); else { p.kose = Math.min(400, Math.max(0, q.koseYaricap)); if (p.kose !== q.koseYaricap) yok('koseYaricap', `Masanın köşesi en çok 40 cm yuvarlanır.`); } }
  if (q.ayak !== undefined) {
    if (masa) { const v = { ahsap: 'dort', dort: 'dort', metal: 'metal', capraz: 'capraz' }[q.ayak]; if (v) p.masaAyak = v; else yok('ayak', `${AYAK_AD[q.ayak]} masada olmaz; dört ayak, metal çerçeve ya da çapraz ayak seçilir.`); }
    else if (!AYAK[q.ayak]) yok('ayak', `${AYAK_AD[q.ayak]} yalnız masada olur.`);
    else if (p.tip === 'calisma' && q.ayak === 'tekerlek') yok('ayak', 'Çalışma masasının yanları zemine bastığı için tekerlek takılmaz.');
    else { const m = ayakKoy(p, q.ayak); if (m) yok('ayak', m); }
  }
  if (masa) {
    for (const [a, v] of [['raf', 'raf'], ['kapak', 'kapak'], ['aski', 'askı bölümü'], ['kapakStil', 'kapak'], ['acilim', 'kapak'], ['kulp', 'kulp'], ['led', 'raf altı LED']]) if (q[a] && !(a === 'kulp' && q.keson) && !(a !== 'kapak' && v === 'kapak' && q.kapak)) yok(a, `Masada ${v} yok.`);
    if (q.cekmece && !q.keson) yok('cekmece', 'Masada çekmece yok; çalışma masası seçin ya da altına tekerlekli keson ekleyin.');
    if (q.keson && Object.hasOwn(KULP, q.kulp)) p.kulp = q.kulp; if (q.keson && q.kapakMalzeme && Object.hasOwn(GOVDE_MALZEME, q.kapakMalzeme)) p.kapakMalzeme = q.kapakMalzeme;
  } else {
    sigdir(p); if (q.raf !== undefined) rafKoy(p, q, not); if (q.cekmece !== undefined) cekmeceKoy(p, q, not); if (q.raf || q.cekmece) duzelt(p); if (q.aski !== undefined) askiKoy(p, q, not);
    if (q.kulp !== undefined) { if (Object.hasOwn(KULP, q.kulp)) p.kulp = q.kulp; else yok('kulp', 'Bu kulp yok.'); }
    if (q.acilim !== undefined && Object.hasOwn(ACILIM, q.acilim)) p.acilim = q.acilim; if (q.kapakStil !== undefined && Object.hasOwn(KAPAKLAR, q.kapakStil)) p.kapak = q.kapakStil;
    const kapak = q.kapak ?? (q.kapakStil || q.acilim ? true : undefined); if (kapak !== undefined) kapakKoy(p, { ...q, kapak }, not);
    sigdir(p); const k = kur(p), g = Object.values(k.gruplar);
    if (q.acilim && q.acilim !== 'mentese' && (g.some(x => x.yedek) || !g.some(x => x.acilim === q.acilim))) yok('acilim', `${ACILIM[q.acilim]} kapak bu ölçüde ${g.some(x => x.acilim === q.acilim) ? 'bazı gözlere' : 'hiçbir göze'} uymuyor; oralarda yana açılan kapak kaldı.`);
    if (q.kapakStil && g.some(x => x.yok === 'dar')) yok('kapakStil', 'Camlı kapak için dar kalan kapaklar düz yapıldı.');
    if (q.led) { for (const k of dolaplar(p)) k.led = 1; if (!kur(p).led.length) { for (const k of p.kolon) delete k.led; yok('led', 'LED takılacak açık raf yok.'); } else if (q.isik === 'soguk') p.isik = 'soguk'; }
    // Sonucun denetimi: sayılar ekrandaki tasarımdan okunur
    const c = toplamCekmece(p), m = kapakSay(p), kalan = a => !not.some(x => x.a === a);
    if (var_(q.cekmece) && c !== q.cekmece && kalan('cekmece')) yok('cekmece', `${q.cekmece} çekmece istendi, ${c} çekmece kondu.`);
    if (var_(q.kapak) && m !== q.kapak && kalan('kapak')) yok('kapak', `${q.kapak} kapak istendi, ${m} kapak var.`);
    if (q.raf && p.tip === 'kitaplik' && var_(q.raf) && kalan('raf')) { const e = dolaplar(p).filter(k => k.bol.some(b => !cekmeceMi(b))).map(rafSay); if (e.some(v => v !== q.raf)) yok('raf', `Her sütunda ${q.raf} raf istendi; yer kalmadığı için bazı sütunlarda ${Math.min(...e)} raf var.`); }
  }
  if (q.keson && p.tip !== 'keson') { if (masa || p.tip === 'calisma') kesonKoy(p, q, not); else yok('keson', 'Keson yalnız masaların altına eklenir.'); }
  return { p, not };
}

export function istekten(istek) {
  const q = { ...istek }, yapilamayan = []; if (!Object.hasOwn(TIPLER, q.tur ?? '')) return { p: null, yapilamayan: ['Hangi mobilya olduğu yazılmamış.'] };
  for (const a of ['cekmece', 'raf', 'kapak', 'aski']) if (q[a] === 0) q[a] = false; else if (var_(q[a])) q[a] = Math.max(1, Math.round(q[a]));
  const olcu = {}; for (const [a] of EKSEN) if (var_(q[a])) olcu[a] = Math.round(q[a]);
  for (const s of sinirDisi(q.tur, olcu)) { olcu[s.a] = s.sinir; yapilamayan.push(`${TIPLER[q.tur].ad} ${s.metin}. Tasarım ${cm(s.sinir)} cm ${s.ad} ile kuruldu.`); }
  // Önce modelin kendi sütun sayısı, istenen adetler tutmazsa başka sütun sayıları denenir
  let en = kurulum(q, olcu); const adet = l => l.filter(x => ['cekmece', 'kapak', 'aski', 'yan'].includes(x.a)).length;
  if (adet(en.not) && en.p.kolon && q.tur !== 'calisma') for (let n = 1; n <= LIM.kolon && adet(en.not); n++) { const w = (en.p.g - (n + 1) * T) / n; if (w < 230 || w > 1000) continue; const d = kurulum(q, olcu, n); if (adet(d.not) < adet(en.not)) en = d; }
  const { p, not } = en, g = { g: p.g, y: p.y };
  if (q.kose) { const s = structuredClone(p), m = koseYap(p, q.kose === 'sol' ? 'sol' : 'sag'), bozuk = m || (p.g !== g.g || p.y !== g.y ? 'Köşe kolu bu ölçüyle kurulamadı.' : ''); if (bozuk) { for (const a of Object.keys(p)) delete p[a]; Object.assign(p, s); not.push({ a: 'kose', t: KOSE_TIP.includes(p.tip) ? bozuk : 'Köşe yalnız gardırop ve kitaplıkta yapılır.' }); } }
  const son = temizTasarim(p); if (!son) return { p: temizTasarim(olcule(q.tur, olcu)), yapilamayan: [...yapilamayan, 'İstekler birlikte kurulamadı; model hazır hâliyle açıldı.'] };
  for (const [a, ad] of EKSEN) if (var_(olcu[a]) && son[a] !== olcu[a]) yapilamayan.push(`İstenen ${ad} ${cm(olcu[a])} cm idi; bu düzenle ${cm(son[a])} cm oldu.`);
  return { p: son, yapilamayan: [...yapilamayan, ...new Set(not.map(x => x.t))] };
}

// O ölçüye kurulabilen modeller ve kurulamayanların nedeni. Yazılmayan ölçüde modelin kendi ölçüsü kullanılır
// ek: ölçü dışındaki istekler (renk, çekmece...); karşılanamayanı modelin yanında yazılır, modeli listeden düşürmez
export function uyanlar({ g, y, d } = {}, ek) {
  const olcu = {}; for (const [a, v] of Object.entries({ g, y, d })) if (var_(v)) olcu[a] = Math.round(v);
  const uyan = [], uymayan = [];
  for (const [tip, { ad }] of Object.entries(TIPLER)) {
    const l = sinirDisi(tip, olcu); if (l.length) { uymayan.push({ tip, ad, neden: l.map(s => s.metin) }); continue; }
    const { p, yapilamayan } = istekten({ tur: tip, ...olcu });
    if (yapilamayan.length) { uymayan.push({ tip, ad, neden: yapilamayan }); continue; }
    const e = ek && Object.keys(ek).length ? istekten({ ...ek, tur: tip, ...olcu }) : { p, yapilamayan }; uyan.push({ tip, ad, ...e, fiyat: fiyat(e.p).toplam });
  }
  return { uyan, uymayan };
}
