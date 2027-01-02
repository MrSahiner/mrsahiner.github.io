// "Evime girer mi?": parçalar ve kurulu gövdeler kapıdan, koridordan, asansörden ve merdivenden geçiyor mu, odada dikilebiliyor mu. Saf hesaptır, ölçüler mm.
// Hesap tutucudur: eğme ve çevirme tek düzlemde denenir; iki yönde birden eğmek denenmez. Emin olunamayan yerde "sınırda" denir.
import { kur, cm, T, kolAdi, camAyna, grupYuzu } from './mobilya.js';
import { ust, ortakYan } from './serbest-model.js';
import { degmeler } from './birlesik.js';
import { parcaKutu } from './ayir.js';

// Her engelde iki kenarın toplamında bırakılan pay ve ölçülmeyen yerler için kabuller (mm). Hepsi varsayımdır, ekranda da yazılır
export const PAY = { kapi: 20, koridor: 40, asansor: 20, merdiven: 40, oda: 20 };
export const VARSAY = { koridorTavan: 2400, merdivenTavan: 2200, egim: 33, duvar: 200 };
export const VARSAYIMLAR = [
  `Paylar: kapı ve asansörde ${cm(PAY.kapi)} cm, koridor ve merdivende ${cm(PAY.koridor)} cm (el payı), tavanda ${cm(PAY.oda)} cm. Payı yemeden geçmiyorsa “sınırda” yazar.`,
  `Koridorun tavanı ${cm(VARSAY.koridorTavan)} cm sayılır. Merdivenin tavan yüksekliğini yazmazsanız ${cm(VARSAY.merdivenTavan)} cm, eğimi ${VARSAY.egim}° alınır. Kapının duvarı ${cm(VARSAY.duvar)} cm kalın sayılır.`,
  'Parça parça: levhalar tek tek taşınır, gövde evinizde birleştirilir. Çekmece kutuları ve camlı kapaklar atölyede birleşmiş gelir.',
  'Kurulu: gövde atölyede birleşir; kulplar sökülür, kapaklar ve ayaklar üstündedir.',
  'Parça yatırılır, yan çevrilir ya da tek yönde eğilir. İki yönde birden eğmek denenmez; denense geçebilecek bir parça burada “geçmez” görünebilir.',
  'Ambalaj, süpürgelik, kapı kolu, tırabzan ve tavandan sarkan lamba hesapta yoktur.'];

// Yazılan ölçülerin alanları: [alan, ad]. ist: isteğe bağlı
export const ALANLAR = {
  kapi: { ad: 'En dar kapı', ne: 'Açık kapının iki kasası arası', al: [['g', 'En'], ['y', 'Boy']] },
  koridor: { ad: 'Koridor', ne: 'Köşe dönülüyorsa dönünce genişliği de yazın', al: [['g', 'En'], ['g2', 'Dönünce en', 'ist']] },
  asansor: { ad: 'Asansör', ne: 'Kapısı ve kabinin içi', al: [['kg', 'Kapı eni'], ['ky', 'Kapı boyu'], ['g', 'Kabin eni'], ['d', 'Kabin derinliği'], ['y', 'Kabin boyu']] },
  merdiven: { ad: 'Merdiven', ne: 'Dönülüyorsa sahanlığın derinliğini de yazın', al: [['g', 'En'], ['s', 'Sahanlık', 'ist'], ['t', 'Tavan', 'ist']] },
  oda: { ad: 'Oda', ne: 'Mobilyanın kurulacağı oda', al: [['t', 'Tavan yüksekliği']] },
};
const SINIR = [100, 20000];
// Saklanan ya da yazılan ölçüyü süzer; bilinmeyen alan düşer, boş kalan engel yazılmaz
export function sigarTemiz(ham) {
  const o = {}; if (!ham || typeof ham !== 'object') return o;
  for (const [e, A] of Object.entries(ALANLAR)) for (const [a] of A.al) { const v = ham[e]?.[a]; if (Number.isFinite(v) && v >= SINIR[0] && v <= SINIR[1]) (o[e] ??= {})[a] = Math.round(v); }
  return o;
}
export const eksikler = ev => Object.entries(ALANLAR).flatMap(([e, A]) => ev[e] ? [{ e, l: A.al.filter(([a, , ist]) => !ist && !ev[e][a]).map(q => q[1]) }].filter(q => q.l.length) : []);

// --- Geometri ---
// p × q dikdörtgen W × H açıklığa düz ya da döndürülerek girer mi
export function dikdortgenGecer(p, q, W, H) {
  if (p < q) [p, q] = [q, p]; if (W < H) [W, H] = [H, W]; if (q > H) return false; if (p <= W) return true;
  return H >= (2 * p * q * W + (p * p - q * q) * Math.sqrt(p * p + q * q - W * W)) / (p * p + q * q);
}
// Tabanı l × w olan yük, eni a ve b olan iki koridorun dik köşesinden döner mi.
// Açı boyunca üç durum izlenir: yük birinci koridora sığıyor, ikinciye sığıyor, köşede iç köşeye değmeden duruyor. Köşede durabildiği kesintisiz bir açı aralığı iki koridoru birbirine bağlıyorsa döner
const ADIM = 360, TRIG = [...Array(ADIM + 1).keys()].map(i => { const t = i / ADIM * Math.PI / 2; return [Math.sin(t), Math.cos(t)]; });
export function koseDoner(l, w, a, b) {
  for (const [u, v] of [[l, w], [w, l]]) {
    let A = false, B = false;
    for (const [S, C] of TRIG) {
      const bir = u * S + v * C <= a, iki = u * C + v * S <= b; if (bir && iki) return true;
      if (a * C + b * S - u * S * C < v) { A = B = false; continue; } A ||= bir; B ||= iki; if (A && B) return true;
    }
  }
  return false;
}
// Koridorun yan duvarındaki kapıdan: yük koridorda eğik durup kendi boyunca kayarak kapıdan çıkar (b: kapının eni), ya da köşe gibi dönerek geçer
export function yandanGecer(l, w, a, b, tk = VARSAY.duvar) {
  return koseDoner(l, w, a, b) || [[l, w], [w, l]].some(([u, v]) => TRIG.some(([S, C]) => u * S + v * C <= a && v + tk * C <= b * S));
}
// p × q yüz düşey düzlemde eğilince, yüksekliği H'yi aşmadan yatayda kaplayabileceği en kısa uzunluk; sığmazsa sonsuz
export function egikUzunluk(p, q, H) { let m = Infinity; for (const [S, C] of TRIG) if (p * S + q * C <= H + 1e-6) m = Math.min(m, p * C + q * S); return m; }

const UC = [[0, 1, 2], [1, 0, 2], [2, 0, 1]]; // biri ayrılır, kalan ikisi bir yüzü verir
// Aşağıdakiler nasıl geçtiğini döndürür: 0 düz, 1 yan çevirerek ya da yatırarak, 2 eğerek; geçmezse -1. o: { g, y, d }, y dik duruştaki boy
function kapidan(o, W, H) {
  if (Math.min(o.g, o.d) <= W && o.y <= H) return 0; const l = [o.g, o.y, o.d];
  if (UC.some(([, i, j]) => l[i] <= W && l[j] <= H || l[j] <= W && l[i] <= H)) return 1;
  return UC.some(([, i, j]) => dikdortgenGecer(l[i], l[j], W, H)) ? 2 : -1;
}
function donerek(o, a, b, H, gecer = koseDoner) {
  if (o.y <= H && gecer(o.g, o.d, a, b)) return 0; const l = [o.g, o.y, o.d];
  if (UC.some(([k, i, j]) => l[k] <= H && gecer(l[i], l[j], a, b))) return 1;
  return UC.some(([k, i, j]) => { const u = egikUzunluk(l[i], l[j], H); return u < Infinity && gecer(u, l[k], a, b); }) ? 2 : -1;
}
function duzKoridor(o, W, H) { if (Math.min(o.g, o.d) <= W && o.y <= H) return 0; const [, b, c] = [o.g, o.y, o.d].sort((x, y) => y - x); return c <= W && b <= H || b <= W && c <= H ? 1 : -1; }
function kutuya(o, W, D, H) { // W × D tabanlı, H yüksek boşluk
  if (o.y <= H && (o.g <= W && o.d <= D || o.d <= W && o.g <= D)) return 0; const l = [o.g, o.y, o.d], K = [[W, D, H], [D, W, H], [H, W, D]];
  if (UC.some(([k, i, j]) => K.some(([e, u, v]) => l[k] <= e && (l[i] <= u && l[j] <= v || l[j] <= u && l[i] <= v)))) return 1;
  return UC.some(([k, i, j]) => K.some(([e, u, v]) => l[k] <= e && dikdortgenGecer(l[i], l[j], u, v))) ? 2 : -1;
}
const EG = VARSAY.egim * Math.PI / 180;
function koldan(o, W, H) { // merdiven kolu: dik taşınan yük basamak yükseldikçe tavana yaklaşır, yatırılan yük eğime paralel gider
  for (const [e, u] of [[o.g, o.d], [o.d, o.g]]) if (e <= W && o.y + u * Math.tan(EG) <= H) return 0;
  const [, b, c] = [o.g, o.y, o.d].sort((x, y) => y - x), h = H * Math.cos(EG); return c <= W && b <= h || b <= W && c <= h ? 1 : -1;
}
const enKotu = l => l.includes(-1) ? -1 : Math.max(...l);
// Her engelin denemesi: (yük, ölçüler, pay) → nasıl. ad: eksik yazılırken alanın adı
const DENE = {
  kapi: { f: (o, E, P) => kapidan(o, E.g - P, E.y - P), ad: { g: 'kapının eni', y: 'kapının boyu' } },
  koridor: { f: (o, E, P) => duzKoridor(o, E.g - P, VARSAY.koridorTavan), ad: { g: 'koridorun eni' } },
  donus: { f: (o, E, P) => donerek(o, E.g - P, E.g2 - P, VARSAY.koridorTavan), ad: { g: 'koridorun eni', g2: 'dönünce koridorun eni' } },
  asansor: { f: (o, E, P) => kutuya(o, Math.min(E.g, E.kg) - P, E.d - P, Math.min(E.y, E.ky) - P), ad: { kg: 'asansör kapısının eni', ky: 'asansör kapısının boyu', g: 'kabinin eni', d: 'kabinin derinliği', y: 'kabinin boyu' } },
  kol: { f: (o, E, P) => koldan(o, E.g - P, E.t - P), ad: { g: 'merdivenin eni', t: 'merdivenin tavanı' } },
  sahanlik: { f: (o, E, P) => donerek(o, E.g - P, E.s - P, E.t - P), ad: { g: 'merdivenin eni', s: 'sahanlığın derinliği', t: 'merdivenin tavanı' } },
};
const enAz = (f, a, b) => { if (!f(b)) return null; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; f(m) ? b = m : a = m; } return b; };
// Geçmiyorsa tek bir ölçünün en az ne kadar büyümesi gerektiği; tek ölçü yetmiyorsa hepsi birden
function eksikBul(D, o, E, P) {
  let m = null; for (const a of Object.keys(D.ad)) { const v = enAz(x => D.f(o, { ...E, [a]: E[a] + x }, P) >= 0, 0, 4000); if (v !== null && (!m || v < m.mm)) m = { alan: D.ad[a], mm: v }; }
  if (m) return m; const v = enAz(x => D.f(o, Object.fromEntries(Object.entries(E).map(([a, q]) => [a, q + x])), P) >= 0, 0, 6000); return v === null ? null : { alan: 'ölçülerin her biri', mm: v };
}
const sm = v => cm(Math.ceil(v - 0.05)), NASIL = ['Düz geçer.', 'Yan çevirerek ya da yatırarak geçer.', 'Eğerek geçer.'];
// Dönen: { durum: 'gecer' | 'egerek' | 'sinir' | 'gecmez', neden, eksik? }
function dene(ad, o, E, P) {
  const D = DENE[ad], n = D.f(o, E, P); if (n >= 0) return { durum: n && !(o.levha && n === 1) ? 'egerek' : 'gecer', neden: o.levha && n === 1 ? NASIL[0] : NASIL[n] };
  const eksik = eksikBul(D, o, E, P); if (D.f(o, E, 0) >= 0) return { durum: 'sinir', neden: `Ancak ${cm(P)} cm payı yiyerek geçer; ${eksik.alan} ${sm(eksik.mm)} cm dar.`, eksik };
  return { durum: 'gecmez', neden: eksik ? `${eksik.alan[0].toLocaleUpperCase('tr')}${eksik.alan.slice(1)} ${sm(eksik.mm)} cm eksik.` : 'Hiçbir duruşta geçmiyor.', eksik };
}
const AGIR = { gecer: 0, egerek: 1, sinir: 2, gecmez: 3 };
const ekle = (q, t) => ({ ...q, neden: `${t} ${q.neden}` });

// Yazılan engeller: [{ ad, dene(yük) }]
export function engeller(ev) {
  const l = [], tam = e => ev[e] && !eksikler({ [e]: ev[e] }).length;
  if (tam('kapi')) l.push({ id: 'kapi', ad: 'Kapı', dene: o => dene('kapi', o, ev.kapi, PAY.kapi) });
  if (tam('koridor')) { const { g, g2 } = ev.koridor; l.push({ id: 'koridor', ad: 'Koridor', dene: o => dene('koridor', o, { g }, PAY.koridor) }); if (g2) l.push({ id: 'donus', ad: 'Koridorun dönüşü', dene: o => dene('donus', o, { g, g2 }, PAY.koridor) });
    if (tam('kapi')) { const K = ev.kapi, son = g2 || g; l.push({ id: 'kapiDonus', ad: 'Koridordan kapıya dönüş', dene(o) { // kapının koridorun yanında mı ucunda mı olduğu bilinmez, o yüzden kesin “geçmez” denmez
      const P = PAY.koridor, D = { f: (q, E, pay) => donerek(q, E.g - pay, E.k - pay, K.y - PAY.kapi, yandanGecer), ad: { g: 'koridorun eni', k: 'kapının eni' } }, E = { g: son, k: K.g }, n = D.f(o, E, P); if (n >= 0) return { durum: n && !(o.levha && n === 1) ? 'egerek' : 'gecer', neden: o.levha && n === 1 ? NASIL[0] : NASIL[n] };
      const e = eksikBul(D, o, E, P); return { durum: 'sinir', eksik: e, neden: `Kapı koridorun yan duvarındaysa dönmüyor${e ? `; ${e.alan} ${sm(e.mm)} cm eksik` : ''}. Kapı koridorun tam karşısındaysa bu satır sizin için geçerli değil.` }; } }); } }
  if (tam('asansor')) l.push({ id: 'asansor', ad: 'Asansör', dene(o) {
    const E = ev.asansor, P = PAY.asansor, r = dene('asansor', o, E, P); if (r.durum !== 'gecmez') return r; // kapıdan geçtiği duruşla kabine girer
    return kapidan(o, E.kg - P, E.ky - P) >= 0 && kutuya(o, E.g - P, E.d - P, E.y - P) >= 0 ? { durum: 'sinir', eksik: r.eksik, neden: 'Kapıdan bir duruşta geçer, kabine başka bir duruşta sığar. Kapıda çevrilmesi gerekir; buna yer olup olmadığını hesap söyleyemez.' } : r; } });
  if (tam('merdiven')) { const E = { t: VARSAY.merdivenTavan, ...ev.merdiven }, P = PAY.merdiven; l.push({ id: 'merdiven', ad: E.s ? 'Merdiven ve sahanlık' : 'Merdiven (düz kol)', dene(o) {
    const a = dene('kol', o, { g: E.g, t: E.t }, P); if (!E.s) return ekle(a, a.durum === 'gecmez' ? 'Basamaklarda:' : 'Yalnız düz kol denendi, sahanlık yazılmadı.'); const b = dene('sahanlik', o, E, P); return AGIR[a.durum] > AGIR[b.durum] ? ekle(a, 'Basamaklarda:') : ekle(b, 'Sahanlıkta:'); } }); }
  return l;
}
// Kurulu gövdeyi odada dikme: yatık gövde kalkarken köşegeni tavana değmemeli
export function dikme(o, t) {
  const H = t - PAY.oda, ck = Math.hypot(o.y, Math.min(o.g, o.d)); if (ck <= H) return { durum: 'gecer', neden: `Yerde kurulup kaldırılabilir; köşegeni ${sm(ck)} cm.` };
  if (o.y > H) return o.y > t ? { durum: 'gecmez', neden: `Boyu tavandan ${sm(o.y - t)} cm uzun, odada duramaz.`, eksik: { mm: o.y - H }, boy: true } : { durum: 'sinir', neden: `Tavanla arasında yalnız ${cm(Math.floor(t - o.y))} cm kalıyor.`, eksik: { mm: o.y - H }, boy: true };
  return { durum: 'gecmez', yerinde: true, neden: `Yatık gövde dikilirken köşesi tavana takılır: köşegeni ${sm(ck)} cm, ${sm(ck - H)} cm eksik.`, eksik: { mm: ck - H } };
}

// --- Taşınan yükler ---
const kutu = l => { let b = null; for (const s of l) { const q = parcaKutu(s); b = b ? b.map((e, i) => [Math.min(e[0], q[i][0]), Math.max(e[1], q[i][1])]) : q; } return b; }, yukYap = (ad, l, ek) => { const b = kutu(l); return { ad, g: b[0][1] - b[0][0], y: b[1][1] - b[1][0], d: b[2][1] - b[2][0], adet: 1, ...ek }; };
function moduller(p, k) { // panelini paylaşan ya da birleşen modüller tek gövdedir
  const l = p.moduller, n = l.map((_, i) => i), bul = i => n[i] === i ? i : bul(n[i]); ortakYan(p).forEach((q, i) => { for (const j of [q.sol, q.sag]) if (j !== undefined) n[bul(i)] = bul(j); }); for (const c of degmeler(p)) n[bul(c.i)] = bul(c.j);
  const gr = {}; l.forEach((m, i) => (gr[bul(i)] ??= []).push(i)); const tek = Object.keys(gr).length === 1;
  return Object.values(gr).map(a => { const q = a.map(i => l[i]); return { ad: tek ? 'Gövde' : `${a.map(i => i + 1).join(' ve ')}. modül`, g: Math.max(...q.map(m => m.x + m.g)) - Math.min(...q.map(m => m.x)), y: Math.max(...q.map(ust)) - Math.min(...q.map(m => m.y)), d: Math.max(...q.map(m => m.d)), adet: 1 }; });
}
export function yukler(p, k = kur(p)) {
  const P = new Map(), koy = o => { const a = [Math.round(o.g), Math.round(o.y), Math.round(o.d)].sort((x, y) => y - x).join() + o.ad; P.has(a) ? P.get(a).adet++ : P.set(a, { ...o, adet: 1 }); };
  for (const s of k.parcalar) if (!s.sus && !s.parcasi && s.ad !== 'kulp') koy({ ad: kolAdi(s), g: s.b[0], y: s.b[1], d: s.b[2], levha: true });
  for (const g of Object.values(k.gruplar)) if (g.tip === 'cekmece') koy({ ad: 'Çekmece kutusu', g: g.pan.w, y: g.pan.h, d: (g.derin || 0) + T, levha: true }); else if (camAyna(grupYuzu(p, g))) koy({ ad: 'Camlı ya da aynalı kapak', g: g.pan.w, y: g.pan.h, d: T + 4, levha: true });
  const say = k.parcalar.filter(s => s.ad !== 'kulp'), G = p.kosede ? k.kollar.map(q => yukYap(q.no ? `${q.no}. kol` : 'Köşe birimi', q.k.parcalar.filter(s => s.ad !== 'kulp'))) : p.moduller ? moduller(p, k) : say.some(s => s.keson) ? [yukYap('Masa', say.filter(s => !s.keson)), yukYap('Keson', say.filter(s => s.keson))] : [yukYap(p.tip === 'masa' || p.tip === 'smasa' ? 'Masa' : 'Gövde', say)];
  return { parca: [...P.values()].sort((a, b) => b.g * b.y * b.d - a.g * a.y * a.d), govde: G };
}
// Yükün bir ölçüsü kısaltılsa geçer miydi: { alan, mm } en çok ölçü
function kisalt(o, e) {
  const l = o.levha ? ['g', 'y', 'd'].sort((a, b) => o[b] - o[a]).slice(0, 2) : ['g', 'y'], ad = o.levha ? { [l[0]]: 'uzun kenarı', [l[1]]: 'kısa kenarı' } : { g: 'genişliği', y: 'yüksekliği' };
  for (const a of l) { const gec = v => AGIR[e.dene({ ...o, [a]: v }).durum] < 2; if (!gec(100)) continue; let x = 100, y = o[a]; for (let i = 0; i < 22; i++) { const m = (x + y) / 2; gec(m) ? x = m : y = m; } if (x < o[a] * 0.55) continue; return { alan: ad[a], mm: Math.floor(x / 10) * 10 }; } // yarısından kısa öneri işe yaramaz
  return null;
}
// Bütün sonuç. ev: sigarTemiz çıktısı. { bos, eksik, parca: { durum, satir }, govde: { durum, satir }, oner: [] }
export function sigarMi(p, ev, k = kur(p)) {
  const E = engeller(ev), eksik = eksikler(ev), Y = yukler(p, k), t = ev.oda?.t; if (!E.length && !t) return { bos: true, eksik, parca: null, govde: null, oner: [] };
  const kotu = l => l.reduce((a, q) => AGIR[q.durum] > AGIR[a] ? q.durum : a, 'gecer'), oner = new Set();
  const satir = (e, L) => { // engelde en zorlanan yük yazılır; aynı durumda en çok eksiği olan, o da eşitse en büyüğü
    let m = null, say = 0; for (const o of L) { const r = e.dene(o); if (AGIR[r.durum] >= 2) say += o.adet; if (!m || AGIR[r.durum] > AGIR[m.r.durum] || r.durum === m.r.durum && (r.eksik?.mm || 0) > (m.r.eksik?.mm || 0) + 0.5) m = { o, r }; }
    return { engel: e.ad, id: e.id, yuk: m.o, durum: m.r.durum, neden: m.r.neden, eksik: m.r.eksik, say, kis: AGIR[m.r.durum] >= 2 ? kisalt(m.o, e) : null };
  };
  const ps = E.map(e => satir(e, Y.parca)), gs = E.flatMap(e => Y.govde.map(o => satir(e, [o])));
  if (t) for (const o of Y.govde) { const r = dikme(o, t), q = { engel: 'Odada dikme', id: 'oda', yuk: o, ...r, say: 0 }; gs.push(q); ps.push(r.yerinde ? { ...q, durum: 'sinir', etiket: 'Ayakta kurulmalı', neden: `${r.neden} Parçalar yerinde, ayakta birleştirilmeli.` } : q); }
  const olc = q => `${q.yuk.ad} ${q.kis.alan} en çok ${cm(q.kis.mm)} cm olursa rahat geçer (${q.engel.toLocaleLowerCase('tr')}).`;
  const G = kotu(gs), ayakta = ps.some(q => q.etiket), A = kotu(ps.filter(q => !q.etiket)); // ayakta kurma geçişe engel değildir, ayrıca söylenir
  if (AGIR[G] >= 2 && AGIR[A] < 2) oner.add('Mobilyayı parça parça getirip evinizde kurmak çözüyor.');
  for (const q of ps) if (AGIR[q.durum] >= 2 && q.id !== 'oda') { if (q.kis) oner.add(olc(q)); if (/tabla/i.test(q.yuk.ad) && q.yuk.ad !== 'Tabla') oner.add('Uzun tabla yerine yan yana iki ayrı gövde yapılabilir; serbest tasarımda modüllere bölebilirsiniz.'); else if (/arkalık/i.test(q.yuk.ad)) oner.add('Arkalık iki parça kesilebilir; siparişte nota yazın.'); else if (q.yuk.ad === 'Tabla') oner.add('Masa tablası iki parça yapılabilir; siparişte nota yazın, atölye birleşim yerini önerir.'); }
  if (AGIR[A] < 2) for (const q of gs) if (AGIR[q.durum] >= 2 && q.kis && q.id !== 'oda' && q.durum === 'gecmez') oner.add(`Kurulu gelsin isterseniz: ${olc(q)}`);
  if (gs.some(q => q.boy)) oner.add('Yüksekliği azaltın; tavanla arada 3–5 cm bırakmak takmayı kolaylaştırır.');
  return { bos: false, eksik, ayakta, parca: { durum: A, satir: ps }, govde: { durum: G, satir: gs }, oner: [...oner].slice(0, 6) };
}
export const ETIKET = { gecer: 'Geçer', egerek: 'Eğerek ya da çevirerek geçer', sinir: 'Sınırda, ölçüp bakın', gecmez: 'Geçmez' };
const OZET = { gecer: 'girer', egerek: 'eğerek ya da yan çevirerek girer', sinir: 'sınırda, ölçüp bakın', gecmez: 'girmez' };
export const ozetYazi = r => r.bos ? '' : `Parça parça ${OZET[r.parca.durum]}${r.ayakta ? ', odada ayakta kurulması gerekir' : ''}. Kurulu hâliyle ${OZET[r.govde.durum]}.`;
// Siparişe isteyenin eklediği kısa satırlar: yazılan ölçüler ve sonuç
export function sigarSatirlari(ev, sonuclar) { // sonuclar: [[mobilya adı, sigarMi sonucu]]
  return [...Object.entries(ALANLAR).filter(([e]) => ev[e]).map(([e, A]) => `${A.ad}: ${A.al.filter(([a]) => ev[e][a]).map(([a, ad]) => `${ad.toLocaleLowerCase('tr')} ${cm(ev[e][a])} cm`).join(', ')}`), ...sonuclar.filter(q => !q[1].bos).map(([ad, r]) => `${ad}: ${ozetYazi(r)}`)];
}
