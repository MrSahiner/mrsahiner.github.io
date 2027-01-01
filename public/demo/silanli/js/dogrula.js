// Saklanan veya bağlantıyla gelen tasarımı doğrular: yalnızca bilinen alanlar, bilinen seçenekler ve sınırlı sayılar geçer.
import { MALZEME } from './ayar.js';
import { TIPLER, ORNEKLER, ACILIM, KAPAKLAR, yaziDesen } from './mobilya.js';
import { SINIR, kesisiyor, olculeriYaz } from './serbest-model.js';
import { AYAK_MODEL, AYAK_SINIR, KESIT } from './ayak.js';
import { KULP, KULP_RENK } from './kulp.js';
import { MOTIF, FONT, DESEN_RENK, DESEN_SINIR, YUZEY, yeniKimlik } from './desen.js';
import { LIM, SECENEK, bolumler, sayili, uygunSayi, duzelt } from './dolap.js';

const say = (v, a, b, y) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : y, sec = (v, o, y) => typeof v === 'string' && Object.hasOwn(o, v) ? v : y, nesne = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const bos = o => Object.fromEntries(Object.entries(o).filter(q => q[1] !== undefined)), hepsi = Number.MAX_SAFE_INTEGER;
const AYAK = { baza: 1, metal: 1, ahsap: 1 }, MASA_AYAK = { dort: 1, metal: 1, capraz: 1 };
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
    return bos({ id: k.id, w: say(k.w, ...LIM.w), h: say(k.h, LIM.kolonH, K.y[1]), d: say(k.d, LIM.kolonD, K.d[1]), sabit: k.sabit === 1 ? 1 : undefined, bol, kapak: k.kapak.filter(q => q.a >= 0 && q.a <= q.b && q.b < bol.length).map(q => bos({ a: q.a, b: q.b, ac: sec(q.ac, ACILIM) })) });
  });
  return l.includes(null) ? null : l;
}
export function temizTasarim(ham) {
  try {
    const t = nesne(ham), kasa = TIPLER[t.tip], s = { tip: t.tip }; if (!kasa && !['smasa', 'sdolap'].includes(t.tip) || !Object.hasOwn(MALZEME, t.malzeme)) return null;
    s.malzeme = t.malzeme; const masa = t.tip === 'masa' || t.tip === 'smasa';
    if (!masa) { Object.assign(s, bos({ kapakMalzeme: sec(t.kapakMalzeme, MALZEME, t.malzeme), kapak: sec(t.kapak, KAPAKLAR, 'duz'), cekmeceYuzey: sec(t.cekmeceYuzey, KAPAKLAR), kulp: sec(t.kulp, KULP, 'siyah'), ayak: sec(t.ayak, AYAK, 'baza'), acilim: sec(t.acilim, ACILIM) }));
      const ka = nesne(t.kulpAyar), ko = Object.entries(nesne(t.kulpOzel)).filter(q => /^[\w:-]{2,12}$/.test(q[0]) && q[0] !== '__proto__').slice(0, 200);
      if (Object.keys(ka).length) s.kulpAyar = { kapak: kulp(nesne(ka.kapak)), cekmece: kulp(nesne(ka.cekmece)) }; if (ko.length) s.kulpOzel = Object.fromEntries(ko.map(([k, a]) => [k, kulp(nesne(a))])); }
    if (kasa) {
      const O = ORNEKLER[t.tip]; for (const a of ['g', 'y', 'd']) s[a] = Math.round(say(t[a], ...kasa[a], O[a]));
      if (masa) Object.assign(s, { masaAyak: sec(t.masaAyak, MASA_AYAK, 'dort'), kose: say(t.kose, 0, 400, 60) });
      else if (t.kolon !== undefined) { s.kolon = kolonSuz(t.kolon, t.tip); if (!s.kolon) return null; duzelt(s); if (s.y > kasa.y[1]) return null; } // bölümler türün en büyük boyuna sığmıyor
      else { s.sutun = Math.round(say(t.sutun, ...kasa.sutun, O.sutun)); s.sira = Math.round(say(t.sira, ...kasa.sira, O.sira)); s.hucre = Object.fromEntries(Object.entries(nesne(t.hucre)).filter(q => /^\d-\d$/.test(q[0])).map(([k, v]) => [k, hucre(v)])); }
    } else if (masa) {
      if (!Array.isArray(t.kose) || t.kose.length < 3 || t.kose.length > 20 || !Array.isArray(t.ayaklar)) return null;
      const xy = q => ({ x: say(q.x, -3000, 3000, 0), y: say(q.y, -3000, 3000, 0) });
      Object.assign(s, { y: say(t.y, 350, 1100, 750), kalinlik: say(t.kalinlik, 18, 60, 36), simetri: !!t.simetri, oran: !!t.oran, ayakMetal: !!t.ayakMetal, kose: t.kose.map(q => ({ ...xy(q), r: say(q.r, 0, 1000, 40) })), ayaklar: t.ayaklar.slice(0, 8).map(xy) });
      if (kesisiyor(s.kose)) return null; const o = nesne(t.ayakOzel);
      if (Array.isArray(o.nokta) && o.nokta.length > 1 && o.nokta.length <= AYAK_SINIR.nokta) { const l = o.nokta.map(q => ({ u: say(q.u, 0, 1, 0), r: say(q.r, ...AYAK_SINIR.r, 30) })); if (l[0].u === 0 && l.at(-1).u === 1 && l.every((q, i) => !i || q.u > l[i - 1].u)) s.ayakOzel = { nokta: l, kesit: sec(o.kesit, KESIT, 'yuvarlak'), burgu: say(o.burgu, 0, 540, 0), egim: say(o.egim, 0, 12, 0), kavis: say(o.kavis, 0, 45, 0), yumusak: !!o.yumusak }; }
      s.ayakBicim = t.ayakBicim === 'ozel' && s.ayakOzel ? 'ozel' : sec(t.ayakBicim, AYAK_MODEL, 'konik');
    } else {
      if (!Array.isArray(t.moduller) || !t.moduller.length || t.moduller.length > 14) return null; const L = SINIR;
      s.moduller = t.moduller.map(m => { const raf = (Array.isArray(m.raf) ? m.raf : []).filter(v => v > 0 && v < 1).slice(0, 16).sort((a, b) => a - b), h = say(m.h, ...L.mh, 900); return bos({ x: say(m.x, -hepsi, 9000, 0), y: say(m.y, 0, L.y, 0), g: say(m.g, ...L.mg, 450), h, h2: say(m.h2, ...L.mh, h), d: say(m.d, ...L.md, 400), raf, hucre: [...Array(raf.length + 1).keys()].map(i => hucre(m.hucre?.[i])), egimli: m.egimli === true || undefined, aski: m.aski === true || undefined, malzeme: sec(m.malzeme, MALZEME), kapakMalzeme: sec(m.kapakMalzeme, MALZEME), acilim: sec(m.acilim, ACILIM) }); });
    }
    if (!kasa) olculeriYaz(s);
    s.yazi = ''; const d = (Array.isArray(t.desen) ? t.desen : []).slice(0, DESEN_SINIR.adet).map(desen).filter(Boolean); if (d.length) s.desen = d;
    if (typeof t.yazi === 'string' && t.yazi.trim()) (s.desen ??= []).push(yaziDesen(s, t.yazi.trim().slice(0, 60))); // eski kayıtlardaki yazı
    return s;
  } catch { return null; }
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
