// Parçaları birbirinden ayırma ve parçanın sade dille anlatımı. Saf hesaptır; 3B görünüm ve montaj föyü aynı sonucu kullanır.
// Yöntem: her parça, orta noktasının çıkış noktasına uzaklığıyla orantılı kayar. Aralarında düz bir ayırma yüzeyi olan iki parça bu kaymada hiçbir anda iç içe geçmez.
// Çekmece, kapak ve kulp buna ek olarak öne çekilir; öne çekmenin çarpışma çıkardığı yerde (köşe dolabın iki kolu) pay kendiliğinden azalır.
import { MALZEME } from './ayar.js';
import { malz, cm, kolAdi } from './mobilya.js';
import { izdusum } from './cizim.js';
import { KULP } from './kulp.js';

export const ORAN = 0.5; // tam ayrılmada orta noktalar arası bu oranda açılır
const ONE = { cekmece: 0.7, kapak: 90, kulp: 45, ayna: 30 }; // öne çekme: çekmecede derinliğin oranı, öbürlerinde mm

// Montaj sırası önerisi: küçük numara önce. Parçanın adından çıkar
export const SIRA = ['Ayaklar ve taban', 'Alt tabla', 'Yan paneller ve dikmeler', 'Kayıtlar ve bağlantılar', 'Üst tabla', 'Arkalık', 'İç raflar ve askılar', 'Çekmeceler', 'Kapaklar', 'Kulplar'];
export function siraNo(s, k) {
  if (s.ad === 'kulp') return 9; if (s.grup) return k.gruplar[s.grup]?.tip === 'cekmece' ? 7 : 8;
  return [[/alt tabla/i, 1], [/^Tabla|üst tabla/i, 4], [/yan panel|dikme/i, 2], [/arkalık/i, 5], [/baza|bazası|ayak$|^Döner|^Tekerlek|^Kuşak|^Profil|^Bağlantı plakası|^Çubuk|^Ayak/i, 0], [/kayıt|kiriş|dolgusu/i, 3]].find(q => q[0].test(s.ad))?.[1] ?? 6;
}

// Parçanın kapladığı eksen kutusu (mm): [[x0,x1],[y0,y1],[z0,z1]]
export function parcaKutu(s) {
  const o = izdusum(s, 'on').yol, u = izdusum(s, 'ust').yol, ek = (s.ayak ? s.b[1] * Math.tan((s.ayak.egim || 0) * Math.PI / 180) + (s.ayak.kavis || 0) : 0) + (s.boru ? s.cap : 0), e = (l, i, f) => { let m = l[0][i]; for (const q of l) m = f(m, q[i]); return m; };
  return [[e(o, 0, Math.min) - ek, e(o, 0, Math.max) + ek], [e(o, 1, Math.min), e(o, 1, Math.max)], [-e(u, 1, Math.max) - ek, -e(u, 1, Math.min) + ek]];
}
const odada = (b, y) => { if (!y) return b; const C = Math.round(Math.cos(y.b)), S = Math.round(Math.sin(y.b)), X = b[0].flatMap(x => b[2].map(z => x * C + z * S + y.x)), Z = b[0].flatMap(x => b[2].map(z => z * C - x * S + y.z)); return [[Math.min(...X), Math.max(...X)], b[1], [Math.min(...Z), Math.max(...Z)]]; };
const birlestir = (a, b) => a ? a.map((q, i) => [Math.min(q[0], b[i][0]), Math.max(q[1], b[i][1])]) : b, orta = b => b.map(q => (q[0] + q[1]) / 2);
// Birlikte kayan parçalar: süs oyması levhasıyla, tekerlek çatalıyla, topuk çıtası rafıyla, çelik çubuk plakasıyla gider
const ekMi = s => s.sus && !/^Ray/.test(s.ad) || s.parcasi || s.ad === 'Topuk çıtası' || s.ad === 'Çubuk';
const DIS = /^(Yan panel|Üst tabla|Tabla|Arkalık|Eğimli üst tabla|Köşe arkalık|Köşe dolgusu|Köşe L üst tabla)/;

// Dönen: { parcalar: [{ s, kutu (odada), v (parçanın kendi ekseninde, s.p ile aynı), d (odada), birim, ana, dis, sira }], birimler, kutu(t), one }
// v ve d tam ayrılmadaki kaymadır (mm); aradaki haller oranla bulunur
export function ayir(p, k, { oran = ORAN } = {}) {
  const parcalar = [], birimler = [], kollar = k.kollar || [{ k, yer: null, p }];
  kollar.forEach((kol, kn) => {
    const ana = {}, kulp = {}, b = kol.yer?.b || 0, on = [Math.round(Math.sin(b)), 0, Math.round(Math.cos(b))], yeni = o => { const q = { kol: kn, on, ic: [], kutu: null, one: 0, ...o }; birimler.push(q); return q; };
    for (const s of kol.k.parcalar) {
      const gr = s.grup || '', g = kol.k.gruplar[gr]; let q;
      if (s.ad === 'kulp') q = kulp[gr] ||= yeni({ gr, g, tur: 'kulp' });
      else if (ekMi(s) && ana[gr]) q = ana[gr];
      else q = ana[gr] = yeni({ gr, g, tur: g ? g.tip === 'cekmece' ? 'cekmece' : 'kapak' : 'govde', dis: g ? g.tip !== 'cekmece' || s.ad === 'Çekmece önü' && !g.ic : DIS.test(s.ad) });
      const kutu = odada(parcaKutu(s), kol.yer), e = { s, kutu, birim: birimler.indexOf(q), ana: !q.ic.length, dis: !!q.dis, sira: siraNo(s, kol.k) }; q.ic.push(e); q.kutu = birlestir(q.kutu, kutu); parcalar.push(e);
    }
  });
  const hep = birimler.reduce((a, q) => birlestir(a, q.kutu), null), c0 = [(hep[0][0] + hep[0][1]) / 2, hep[1][0], hep[2][0]]; // çıkış: ortada, yerde, duvarda; hiçbir parça zeminin altına ya da duvarın içine kaymaz
  const grupKutu = {}; for (const q of birimler) if (q.gr && q.tur !== 'kulp') grupKutu[q.kol + q.gr] = birlestir(grupKutu[q.kol + q.gr], q.kutu);
  const one = kollar.map((_, kn) => { const c = birimler.filter(q => q.kol === kn && q.tur === 'cekmece'), enc = Math.max(0, ...c.map(q => (q.g.derin || 0) * ONE.cekmece)); return { cekmece: enc, kapak: c.some(q => q.g.ic) ? enc + ONE.kapak : ONE.kapak }; });
  const yaz = pay => { for (const q of birimler) {
    const c = orta(q.kutu), gk = q.tur === 'kulp' && orta(grupKutu[q.kol + q.gr] || q.kutu), merkez = gk ? c.map((v, i) => q.on[i] ? v : gk[i]) : c, tip = q.g ? q.g.tip === 'cekmece' ? 'cekmece' : 'kapak' : '';
    q.one = !tip ? 0 : pay[q.kol] * (one[q.kol][tip] + (q.tur === 'kulp' ? ONE.kulp + ONE.ayna : /aynası/.test(q.ic[0].s.ad) ? ONE.ayna : 0)); q.d = merkez.map((v, i) => oran * (v - c0[i]) + q.on[i] * q.one);
  } };
  // Başta bir eksende ayrık olan iki parça, o eksende birbirine yaklaşmıyorsa hiçbir anda çarpışmaz
  const ayrik = (a, b) => { let ic = true; for (let i = 0; i < 3; i++) { const A = a.kutu[i], B = b.kutu[i], f = b.d[i] - a.d[i]; if (A[1] <= B[0] + 0.05) { ic = false; if (f >= -0.05) return true; } if (B[1] <= A[0] + 0.05) { ic = false; if (f <= 0.05) return true; } } return ic; };
  const temiz = () => { for (let i = 0; i < birimler.length; i++) for (let j = i + 1; j < birimler.length; j++) if (!ayrik(birimler[i], birimler[j])) return false; return true; };
  let pay; for (pay of kollar.length > 1 ? [[1, 1, 1], [1, 0.5, 1], [1, 0, 1], [0.5, 0, 1], [0, 0, 0]] : [[1], [0.5], [0]]) { yaz(pay); if (temiz()) break; }
  for (const e of parcalar) { const q = birimler[e.birim], [x, y, z] = q.d, [S, , C] = q.on; e.d = q.d; e.v = [x * C - z * S, y, x * S + z * C]; }
  return { parcalar, birimler: birimler.map(q => ({ kutu: q.kutu, d: q.d, ana: q.ic[0], tur: q.tur })), one: pay,
    kutu: t => birimler.reduce((a, q) => birlestir(a, q.kutu.map((b, i) => b.map(v => v + q.d[i] * t))), null) };
}

// --- Parçanın anlatımı ---
const NE = [
  [/^kulp$/, 'Kapağı ya da çekmeceyi açmak için tutulan yer.'], [/^Döner tekerlek, frenli/, 'Mobilyayı yürütür; freni basılınca yerinde durur.'], [/^Döner tekerlek/, 'Mobilyayı yürütür, her yöne döner.'],
  [/^Tabla$/, 'Masanın üstü. Ayaklar ve kirişler alttan buna bağlanır.'], [/^Ara yan panel/, 'İki gövdenin ortak duvarıdır; rafları ve tablaları taşır.'], [/^Yan panel/, 'Dış duvardır. Rafları, tablaları ve menteşeleri taşır, yükü yere indirir.'],
  [/üst tabla/i, 'Gövdeyi üstten kapatır, iki yanı birbirine bağlar.'], [/alt tabla/i, 'Gövdenin tabanıdır; alttaki eşyanın yükünü taşır.'], [/^Ara dikme/, 'Gövdeyi sütunlara böler, rafların ucunu taşır; uzun raf sarkmaz.'],
  [/^Çekmece dikmesi/, 'Çekmece rayının bağlandığı dikmedir; kapağın menteşesine yer bırakır.'], [/^Ön dikme/, 'Sürgülü kapakların olmadığı yerde dikmenin önünü doldurur.'], [/^Ön kayıt/, 'Rafın önünü gövdenin ön yüzüne kadar doldurur.'],
  [/arkalık$/i, 'Arkayı kapatır. Gövdenin yana yatmasını önler, köşeleri dik tutar.'], [/^Cam raf/, 'Eşya koyulan cam kat. Işığı geçirir.'], [/^Eğimli raf/, 'Ayakkabıların öne bakarak durduğu eğik kat.'], [/^Topuk çıtası/, 'Ayakkabının topuğu buna takılır, aşağı kaymaz.'],
  [/^Köşe L raf/, 'Köşedeki boşluğu dolduran L biçimli kat.'], [/^Raf/, 'Eşya koyulan kat.'], [/^Askı borusu/, 'Askılar buna asılır.'], [/^Pantolon askılığı/, 'Öne çekilen pantolon askısı.'],
  [/^Çekmece önü/, 'Çekmecenin görünen yüzü.'], [/^Çekmece yanı/, 'Çekmece kutusunun yanı; ray buna bağlanır.'], [/^Çekmece arkası/, 'Çekmece kutusunu arkadan kapatır.'], [/^Çekmece tabanı/, 'Çekmecenin içindekileri taşır.'],
  [/^Cam çerçeve/, 'Kapağın camını tutan çerçevenin bir kenarı.'], [/^Kapak camı/, 'Kapağın camı; içerisi görünür, toz girmez.'], [/^Kapak aynası/, 'Kapağın üstüne yapışan ayna.'], [/^Kepenk tutamağı/, 'Kepengi kaldırmak için tutulan en alttaki çıta.'], [/^Kepenk çıtası/, 'Yukarı kayarak açılan kepengin bir dilimi.'],
  [/^Sürgülü kapak/, 'Rayda yana kayar; açılırken önde yer kaplamaz.'], [/^Katlanır kapak/, 'İkiye katlanarak açılır; önde az yer kaplar.'], [/^Kalkar kapak/, 'Yukarı kalkarak açılır.'], [/^Düşer kapak/, 'Aşağı doğru açılır.'], [/kapak$/i, 'İçeriyi kapatır ve tozdan korur.'],
  [/^Ray,/, 'Sürgülü kapak bunun içinde kayar.'], [/^Köşe dolgusu/, 'İki kolun arasındaki boşluğu kapatır; kapaklar birbirine çarpmadan açılır.'], [/^Köşe bazası|^Baza/, 'Gövdeyi yerden kaldırır, altına toz girmesini önler.'], [/^Kuşak/, 'Ayakları birbirine bağlar, sallanmayı azaltır.'],
  [/^Kayıt|kirişi$/, 'Ayakları birbirine bağlar; tablanın sarkmasını ve masanın sallanmasını azaltır.'], [/^Profil/, 'Metal ayak çerçevesinin bir kenarı.'], [/^Bağlantı plakası/, 'Çelik ayağı tablaya vidalayan plaka.'], [/^Çubuk/, 'Bükme çelik ayağın bir kolu.'], [/ayak/i, 'Mobilyayı taşır, yükü yere indirir.'],
];
export const neIse = ad => NE.find(q => q[0].test(ad))?.[1] || '';
const sm = v => cm(Math.round(v));
// { ad, olcu, kalinlik, malzeme, ne }
export function parcaBilgi(p, k, s) {
  const g = k.gruplar[s.grup], ne = neIse(s.ad);
  if (s.ad === 'kulp') { const q = g?.kulp; return { ad: `Kulp, ${(KULP[q?.model]?.ad || '').toLocaleLowerCase('tr')}`, olcu: `${sm(q?.boy || Math.max(...s.b))} cm`, kalinlik: '', malzeme: 'Hazır alınır', ne }; }
  const M = MALZEME[malz(p, s.m)], metal = s.m === 'metal', mal = metal ? 'Metal, hazır alınır ya da atölyede kesilir' : s.masif && !M.masif ? `Masif kayın, ${M.ad.toLocaleLowerCase('tr').replace('mdf', 'MDF')} renginde` : M.ad;
  if (s.silindir || s.ayak) { const teker = s.silindir && s.eksen !== 'y'; return { ad: kolAdi(s), olcu: teker ? `${sm(s.b[0])} cm çap` : `${sm(s.b[1])} cm uzun, ${sm(s.silindir ? 2 * Math.max(...s.silindir) : Math.max(s.b[0], s.b[2]))} cm kalın`, kalinlik: '', malzeme: mal, ne }; }
  const e = { x: 0, y: 1, z: 2 }[s.damar], kal = Math.min(...s.b), ki = s.b.indexOf(kal), boy = s.b[e], en = s.b[[0, 1, 2].find(i => i !== e && i !== ki) ?? 0], cubuk = metal || Math.max(boy, en) > 0 && Math.min(boy, en) < 3 * kal && s.masif;
  if (cubuk) { const [a, b, c] = [...s.b].sort((x, y) => y - x); return { ad: kolAdi(s), olcu: `${sm(a)} cm uzun, ${sm(b)} × ${sm(c)} cm kesit`, kalinlik: '', malzeme: mal, ne }; }
  return { ad: kolAdi(s), olcu: `${sm(Math.max(boy, en))} × ${sm(Math.min(boy, en))} cm`, kalinlik: `${Math.round(kal)} mm`, malzeme: mal + (s.kat === 2 ? ', iki kat yapıştırılır' : ''), ne };
}
