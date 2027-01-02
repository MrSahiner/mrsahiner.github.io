// Saklanan veya bağlantıyla gelen tasarımı doğrular: yalnızca bilinen alanlar, bilinen seçenekler ve sınırlı sayılar geçer.
import { KENAR_BICIM, KENAR_SINIR } from './tabla-kenar.js';
import { GOVDE_MALZEME as MALZEME, KABLO } from './ayar.js';
import { TIPLER, ORNEKLER, ACILIM, KAPAKLAR, CNC_KAPAK, KAPAK_TEK, yaziDesen } from './mobilya.js';
import { SINIR, kesisiyor, olculeriYaz, raflariAyir, rafSikisik } from './serbest-model.js';
import { bicimNeden, kavisli, kavKoy } from './kenar.js';
import { birlikDuzelt, DILIM } from './birlesik.js';
import { AYAK_MODEL, AYAK_SINIR, KESIT } from './ayak.js';
import { KULP, KULP_RENK } from './kulp.js';
import { MOTIF, FONT, DESEN_RENK, DESEN_SINIR, YUZEY, yeniKimlik } from './desen.js';
import { temizDuvar, duvarli } from './duvar.js';
import { kesonOlur, kesonSuz } from './keson.js';
import { TABLA } from './teker.js';
import { kavisSuz } from './yan-kavis.js';
import { LIM, SECENEK, bolumler, sayili, uygunSayi, duzelt } from './dolap.js';
import { KOSE, KOSE_TIP, KOL2 } from './kose.js';

const say = (v, a, b, y) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : y, sec = (v, o, y) => typeof v === 'string' && Object.hasOwn(o, v) ? v : y, nesne = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const bos = o => Object.fromEntries(Object.entries(o).filter(q => q[1] !== undefined)), hepsi = Number.MAX_SAFE_INTEGER;
const AYAK = { baza: 1, metal: 1, ahsap: 1, tekerlek: 1 }, MASA_AYAK = { dort: 1, metal: 1, capraz: 1 };
const kulp = a => bos({ model: sec(a.model, KULP), renk: sec(a.renk, KULP_RENK), boy: say(a.boy, 10, 1200), yon: a.yon === 'x' || a.yon === 'y' ? a.yon : undefined, kenar: say(a.kenar, 5, 1200), u: say(a.u, 0, 1), v: say(a.v, 0, 1), adet: a.adet === 2 ? 2 : undefined });
function desen(a) {
  a = nesne(a); if (!['yazi', 'motif', 'cizim'].includes(a.tur)) return null; const S = DESEN_SINIR, t = nesne(a.tekrar); let n = 0;
  const yol = a.tur === 'cizim' && Array.isArray(a.yol) ? a.yol.slice(0, 1500).map(l => Array.isArray(l) ? l.filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) && n++ < S.nokta).map(q => [say(q[0], -0.6, 0.6), say(q[1], -0.6, 0.6)]) : []).filter(l => l.length > 1) : undefined;
  if (a.tur === 'cizim' && !yol?.length) return null;
  return bos({ id: typeof a.id === 'string' && /^[\w-]{1,30}$/.test(a.id) ? a.id : yeniKimlik(), tur: a.tur, yuzey: sec(a.yuzey, YUZEY, 'on'), u: say(a.u, 0, 1, 0.5), v: say(a.v, 0, 1, 0.5), g: say(a.g, ...S.g, 200), h: say(a.h, ...S.h, 200), aci: say(a.aci, -360, 360, 0), kal: say(a.kal, ...S.kal, 5),
    renk: sec(a.renk, DESEN_RENK, 'dogal'), dolu: typeof a.dolu === 'boolean' ? a.dolu : undefined, ayna: a.ayna === true || undefined, motif: a.tur === 'motif' ? sec(a.motif, MOTIF, 'yildiz') : undefined, adim: say(a.adim, ...S.adim), yazi: a.tur === 'yazi' ? String(a.yazi ?? '').slice(0, 60) : undefined, font: a.tur === 'yazi' ? sec(a.font, FONT, 'duz') : undefined,
    ad: typeof a.ad === 'string' ? a.ad.slice(0, 40) : undefined, yol, tekrar: t.n > 1 ? { n: Math.round(say(t.n, 1, 20)), ara: say(t.ara, -500, 2000, 0), yon: t.yon === 'y' ? 'y' : 'x' } : undefined });
}
const hucre = v => [0, 1, 2].includes(v) ? v : 0;
// Kablo delikleri: yalnız bilinen yüzey, çap ve oran
const kablo = (l, masa) => {
  const s = (Array.isArray(l) ? l : []).slice(0, KABLO.enCok).map(q => nesne(q)).filter(q => (masa ? ['tabla'] : ['arka', 'ust', 'raf']).includes(q.s) && (q.s !== 'raf' || Number.isInteger(q.r) && q.r >= 0 && q.r < 40))
    .map(q => bos({ s: q.s, r: q.s === 'raf' ? q.r : undefined, u: say(q.u, 0, 1, 0.5), v: say(q.v, 0, 1, 0.5), cap: KABLO.caplar.includes(q.cap) ? q.cap : KABLO.cap }));
  return s.length ? s : undefined;
};
// Bağımsız sütunlu dolap: yapısı bozuksa null döner, yalnız sınırı aşan ölçü kırpılır
function kolonSuz(ham, tip) {
  const dizi = (v, az, cok) => Array.isArray(v) && v.length >= az && v.length <= cok, kimlik = (v, s) => Number.isInteger(v) && v >= 0 && v <= 99 && !s.has(v) && !!s.add(v), turler = bolumler(tip), K = TIPLER[tip], ids = new Set();
  if (!dizi(ham, 1, LIM.kolon)) return null;
  const l = ham.map(q => {
    const k = nesne(q), bids = new Set();
    if (!kimlik(k.id, ids) || !Number.isFinite(k.w) || ![k.h, k.d].every(v => v === undefined || Number.isFinite(v)) || !dizi(k.bol, 1, LIM.bol) || !dizi(k.kapak, 0, LIM.bol)) return null;
    const bol = k.bol.map(q => {
      const b = nesne(q); if (!kimlik(b.id, bids) || !turler.includes(b.t) || !Number.isFinite(b.h)) return null;
      const h = say(b.h, LIM.bolum, K.y[1]), O = SECENEK[b.t];
      return bos({ id: b.id, t: b.t, h, n: sayili(b.t) ? Number.isInteger(b.n) && b.n >= 1 && b.n <= 8 ? b.n : uygunSayi(b.t, h) : undefined, s: O && b.s !== Object.keys(O)[0] ? sec(b.s, O) : undefined, sabit: b.sabit === 1 ? 1 : undefined });
    });
    if (bol.includes(null) || !k.kapak.every(q => Number.isInteger(nesne(q).a) && Number.isInteger(q.b))) return null;
    return bos({ id: k.id, w: say(k.w, ...LIM.w), h: say(k.h, LIM.kolonH, K.y[1]), d: say(k.d, LIM.kolonD, K.d[1]), sabit: k.sabit === 1 ? 1 : undefined, cam: k.cam === 1 ? 1 : undefined, led: k.led === 1 ? 1 : undefined, diz: k.diz === 1 && tip === 'calisma' ? 1 : undefined, arkaliksiz: k.arkaliksiz === 1 ? 1 : undefined, kablo: kablo(k.kablo), bol, kapak: k.kapak.filter(q => q.a >= 0 && q.a <= q.b && q.b < bol.length).map(q => bos({ a: q.a, b: q.b, ac: sec(q.ac, ACILIM), yuz: sec(q.yuz, KAPAK_TEK) })) });
  });
  return l.includes(null) ? null : l;
}
// Köşe dolabın ikinci kolu. Yapısı bozuksa null: kol sessizce düşmez, tasarım açılmaz
function koseSuz(ham, tip) {
  const K = nesne(ham), S = TIPLER[tip]; if (!['sag', 'sol'].includes(K.yon) || !['kor', 'lraf'].includes(K.tur) || ![K.g, K.d].every(Number.isFinite)) return null;
  const kolon = kolonSuz(K.kolon, tip); if (!kolon || kolon.some(k => k.id < KOL2)) return null;
  const l = (Array.isArray(K.desen) ? K.desen : []).slice(0, DESEN_SINIR.adet).map(desen).filter(Boolean);
  return { yon: K.yon, tur: K.tur, g: Math.round(say(K.g, ...S.g)), d: Math.round(say(K.d, ...S.d)), dolgu: Math.round(say(K.dolgu, ...KOSE.dolgu, KOSE.ilkDolgu)), agiz: Math.round(say(K.agiz, ...KOSE.agiz, KOSE.ilkAgiz)), raf: Math.round(say(K.raf, 0, 8, 4)), kolon, ...(l.length && { desen: l }) };
}
export function temizTasarim(ham) {
  try {
    const t = nesne(ham), kasa = TIPLER[t.tip], s = { tip: t.tip }; if (!kasa && !['smasa', 'sdolap'].includes(t.tip) || !Object.hasOwn(MALZEME, t.malzeme)) return null;
    s.malzeme = t.malzeme; const masa = t.tip === 'masa' || t.tip === 'smasa';
    if (!masa) Object.assign(s, bos({ mentese: t.mentese === 'yavas' ? 'yavas' : undefined, ray: ['yavas', 'tam'].includes(t.ray) ? t.ray : undefined }));
    if (!masa) { Object.assign(s, bos({ kapakMalzeme: sec(t.kapakMalzeme, MALZEME, t.malzeme), kapak: sec(t.kapak, KAPAKLAR, 'duz'), cekmeceYuzey: sec(t.cekmeceYuzey, CNC_KAPAK), kulp: sec(t.kulp, KULP, 'siyah'), ayak: sec(t.ayak, AYAK, 'baza'), acilim: sec(t.acilim, ACILIM) }));
      const ka = nesne(t.kulpAyar), ko = Object.entries(nesne(t.kulpOzel)).filter(q => /^[\w:-]{2,12}$/.test(q[0]) && q[0] !== '__proto__').slice(0, 200);
      if (Object.keys(ka).length) s.kulpAyar = { kapak: kulp(nesne(ka.kapak)), cekmece: kulp(nesne(ka.cekmece)) }; if (ko.length) s.kulpOzel = Object.fromEntries(ko.map(([k, a]) => [k, kulp(nesne(a))])); }
    if (s.ayak === 'tekerlek' && (t.tip === 'calisma' || kasa && t.kolon === undefined)) s.ayak = 'baza'; // çalışma masasının yanları zemine basar; sıra sayılı eski modelde tekerlek yoktur
    if ((t.tip === 'masa' || t.tip === 'calisma') && Number.isInteger(t.tabla) && Object.hasOwn(TABLA, t.tabla) && !(t.tip === 'calisma' && t.tabla === 18)) s.tabla = t.tabla;
    const ks = kesonOlur(t) && kesonSuz(t.keson); if (ks) s.keson = ks;
    if (kasa) {
      const O = ORNEKLER[t.tip]; for (const a of ['g', 'y', 'd']) s[a] = Math.round(say(t[a], ...kasa[a], O[a]));
      if (masa) Object.assign(s, { masaAyak: sec(t.masaAyak, MASA_AYAK, 'dort'), kose: say(t.kose, 0, 400, 60) });
      else if (t.kolon !== undefined) { s.kolon = kolonSuz(t.kolon, t.tip); if (!s.kolon) return null; if (t.kosede !== undefined && KOSE_TIP.includes(t.tip)) { s.kosede = koseSuz(t.kosede, t.tip); if (!s.kosede || s.kolon.some(k => k.id >= KOL2)) return null; } duzelt(s); if (s.y > kasa.y[1]) return null; const yk = t.tip !== 'calisma' && kavisSuz(t.yanKavis); if (yk) s.yanKavis = yk; } // bölümler türün en büyük boyuna sığmıyor
      else if (O.kolon) return null; // yeni türlerde sıra sayılı eski model yoktur
      else { s.sutun = Math.round(say(t.sutun, ...kasa.sutun, O.sutun)); s.sira = Math.round(say(t.sira, ...kasa.sira, O.sira)); s.hucre = Object.fromEntries(Object.entries(nesne(t.hucre)).filter(q => /^\d-\d$/.test(q[0])).map(([k, v]) => [k, hucre(v)])); }
    } else if (masa) {
      if (!Array.isArray(t.kose) || t.kose.length < 3 || t.kose.length > 20 || !Array.isArray(t.ayaklar)) return null;
      const xy = q => ({ x: say(q.x, -3000, 3000, 0), y: say(q.y, -3000, 3000, 0) });
      Object.assign(s, { y: say(t.y, 350, 1100, 750), kalinlik: say(t.kalinlik, 18, 60, 36), simetri: !!t.simetri, oran: !!t.oran, ayakMetal: !!t.ayakMetal, kose: t.kose.map(q => kavKoy({ ...xy(q), r: say(q.r, 0, 1000, 40) }, say(q.kav, -1400, 1400, 0))), ayaklar: t.ayaklar.slice(0, 8).map(xy) });
      if (kesisiyor(s.kose) || kavisli(s.kose) && bicimNeden(s.kose)) return null; const o = nesne(t.ayakOzel);
      if (Array.isArray(o.nokta) && o.nokta.length > 1 && o.nokta.length <= AYAK_SINIR.nokta) { const l = o.nokta.map(q => ({ u: say(q.u, 0, 1, 0), r: say(q.r, ...AYAK_SINIR.r, 30) })); if (l[0].u === 0 && l.at(-1).u === 1 && l.every((q, i) => !i || q.u > l[i - 1].u)) s.ayakOzel = { nokta: l, kesit: sec(o.kesit, KESIT, 'yuvarlak'), burgu: say(o.burgu, 0, 540, 0), egim: say(o.egim, 0, 12, 0), kavis: say(o.kavis, 0, 45, 0), yumusak: !!o.yumusak }; }
      s.ayakBicim = t.ayakBicim === 'ozel' && s.ayakOzel ? 'ozel' : sec(t.ayakBicim, AYAK_MODEL, 'konik');
    } else {
      if (!Array.isArray(t.moduller) || !t.moduller.length || t.moduller.length > 14) return null; const L = SINIR;
      s.moduller = t.moduller.map(m => { const raf = (Array.isArray(m.raf) ? m.raf : []).filter(v => v > 0 && v < 1).slice(0, 16).sort((a, b) => a - b), h = say(m.h, ...L.mh, 900); return bos({ x: say(m.x, -hepsi, 9000, 0), y: say(m.y, 0, L.y, 0), g: say(m.g, m.birlik ? DILIM : L.mg[0], L.mg[1], 450), h, h2: say(m.h2, ...L.mh, h), d: say(m.d, ...L.md, 400), raf, hucre: [...Array(raf.length + 1).keys()].map(i => hucre(m.hucre?.[i])), egimli: m.egimli === true || undefined, aski: m.aski === true || undefined, camRaf: m.camRaf === true || undefined, led: m.led === true || undefined, arkaliksiz: m.arkaliksiz === true || undefined, kablo: kablo(m.kablo), malzeme: sec(m.malzeme, MALZEME), kapakMalzeme: sec(m.kapakMalzeme, MALZEME), acilim: sec(m.acilim, ACILIM), kapakYuz: sec(m.kapakYuz, KAPAK_TEK), yanKavis: kavisSuz(m.yanKavis), birlik: Number.isInteger(m.birlik) && m.birlik > 0 && m.birlik < 99 ? m.birlik : undefined }); }); birlikDuzelt(s);
      if (s.moduller.some(m => rafSikisik(s, m) && (!raflariAyir(s, m) || rafSikisik(s, m)))) return null; // ekrandaki kuralla aynı: sıkışan raf aralanır, bölme sığmıyorsa tasarım açılmaz (eksi ölçülü parça çıkar)
    }
    if (t.tip === 'sdolap' && t.tekPanel === true) s.tekPanel = true;
    const dv = duvarli(s) && temizDuvar(t.duvar); if (dv) s.duvar = dv; if (!kasa) olculeriYaz(s); if (dv) s.duvar = temizDuvar(s.duvar); // duvar bilgisi bozuksa yalnız o atılır
    if (!masa && t.isik === 'soguk') s.isik = 'soguk';
    if (masa && sec(t.kenarBicim, KENAR_BICIM) && t.kenarBicim !== 'duz') { s.kenarBicim = t.kenarBicim; for (const [a, u] of [['kenarOlcu', KENAR_SINIR.alt[1]], ['kenarDerin', KENAR_SINIR.derin[1]]]) { const v = Math.round(say(t[a], 0, u, 0)); if (v > 0 && (a === 'kenarOlcu' || s.kenarBicim === 'alt-pah')) s[a] = v; } }
    if (masa && kablo(t.kablo, true)) s.kablo = kablo(t.kablo, true);
    s.yazi = ''; const d = (Array.isArray(t.desen) ? t.desen : []).slice(0, DESEN_SINIR.adet).map(desen).filter(Boolean); if (d.length) s.desen = d;
    if (typeof t.yazi === 'string' && t.yazi.trim()) (s.desen ??= []).push(yaziDesen(s, t.yazi.trim().slice(0, 60))); // eski kayıtlardaki yazı
    return s;
  } catch { return null; }
}

// "Tasarımlarım" kaydı: kimlik, ad, tasarım ve iki tarih tam olmalı
export function temizKayit(k) {
  const gun = z => typeof z === 'string' && z.length < 40 && Number.isFinite(Date.parse(z));
  if (!k || typeof k.id !== 'string' || !/^[\w-]{1,40}$/.test(k.id) || typeof k.ad !== 'string' || !k.ad.trim() || !gun(k.tarih?.olusma) || !gun(k.tarih.degisme)) return null;
  const tasarim = temizTasarim(k.tasarim);
  return tasarim && { id: k.id, ad: k.ad.trim().slice(0, 60), tasarim, tarih: { olusma: k.tarih.olusma, degisme: k.tarih.degisme } };
}

// --- Paylaşım bağlantısı: tasarım adresin # bölümünde taşınır, sunucuya gitmez ---
const b64 = b => btoa(b.reduce((s, c) => s + String.fromCharCode(c), '')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cevir = async (veri, akis) => new Uint8Array(await new Response(new Blob([veri]).stream().pipeThrough(akis)).arrayBuffer());
export const kodla = async p => b64(await cevir(new TextEncoder().encode(JSON.stringify(p)), new CompressionStream('deflate-raw')));
export async function kodCoz(k) {
  try { const b = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), a = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), l = []; let n = 0;
    for (;;) { const { done, value } = await a.read(); if (done) break; if ((n += value.length) > 2e6) { a.cancel(); return null; } l.push(value); }
    return temizTasarim(JSON.parse(await new Blob(l).text())); } catch { return null; }
}
