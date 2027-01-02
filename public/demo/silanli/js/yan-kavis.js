// Kavisli yan panel: dolabın ön yüzü yükseklik boyunca derinleşip sığlaşır. Ölçüler mm.
// Saklanan alan (sütunlu dolapta p.yanKavis, serbest modülde m.yanKavis): { iki: egri } ya da { sol?: egri, sag?: egri } (olmayan yan düzdür).
// egri: [[u, o], …] u: panelin altından yükseklik oranı (ilki 0, sonuncusu 1), o: derinlik oranı. Alan yoksa hiçbir parça değişmez.
// Kavis, dolap kurulduktan sonra parçalara uygulanır: dik parçanın ön kenarı eğriyi izler, yatay parça kendi kalınlığındaki en dar derinlikte biter,
// iki yan farklıysa yatay parçanın önü iki yan arasında düz çizgidir (yamuk). Kapak, çekmece, ray ve askı kavise uymazsa kavis bütünüyle bekler, seçim saklanır.
import { profil } from './ayak.js';
import { T, cm } from './mobilya.js';

// Varsayımlar: en az kalan derinlik ve askının istediği derinlik. Marangoz kendi ölçüsüne göre değiştirir
export const KAVIS = { enaz: 180, aski: 530, ara: 0.05, nokta: 8, oran: [0.1, 1] };
export const KAVIS_HAZIR = {
  genis: { ad: 'Aşağı genişleyen', egri: [[0, 1], [0.35, 0.95], [0.7, 0.62], [1, 0.55]] },
  ice: { ad: 'İçe kavis', egri: [[0, 1], [0.2, 0.8], [0.5, 0.5], [0.8, 0.8], [1, 1]] },
  dalga: { ad: 'Dalga', egri: [[0, 1], [0.2, 0.6], [0.4, 1], [0.6, 0.6], [0.8, 1], [1, 0.7]] },
};
const ADIM = 20, DUZ = [[0, 1], [1, 1]], sik = (v, a, b) => Math.min(b, Math.max(a, v)), y3 = v => Math.round(v * 1000) / 1000, y2 = v => Math.round(v * 100) / 100, esit = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const egriDuz = e => !e || e.every(q => q[1] >= 1);
export const yanEgri = (yk, yan) => yk?.iki || yk?.[yan] || DUZ;
// Seçili biçimin anahtarı: duz, hazır biçimlerden biri ya da ozel (müşterinin çizimi)
export const egriAdi = e => egriDuz(e) ? 'duz' : Object.keys(KAVIS_HAZIR).find(k => esit(KAVIS_HAZIR[k].egri, e)) || 'ozel';
export const kavisAdi = yk => { const ad = e => ({ duz: 'düz', ozel: 'kendi çizimi' })[egriAdi(e)] || KAVIS_HAZIR[egriAdi(e)].ad.toLocaleLowerCase('tr'); return yk.iki ? ad(yk.iki) : `sol yan ${ad(yk.sol)}, sağ yan ${ad(yk.sag)}`; };

function egriSuz(l) {
  if (!Array.isArray(l) || l.length < 2 || l.length > KAVIS.nokta || !l.every(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))) return;
  const e = l.map(([u, o]) => [y3(u), y3(sik(o, ...KAVIS.oran))]);
  return e[0][0] === 0 && e.at(-1)[0] === 1 && e.every((q, i) => !i || q[0] - e[i - 1][0] >= KAVIS.ara - 0.0015) && !egriDuz(e) ? e : undefined;
}
// Dışarıdan gelen alanı süzer; düz ya da bozuksa alan hiç yazılmaz
export function kavisSuz(h) {
  if (!h || typeof h !== 'object') return; const iki = egriSuz(h.iki); if (iki) return { iki };
  const sol = egriSuz(h.sol), sag = egriSuz(h.sag); return sol || sag ? { ...(sol && { sol }), ...(sag && { sag }) } : undefined;
}
export const kavisAyna = yk => yk.iki ? yk : { ...(yk.sag && { sol: yk.sag }), ...(yk.sol && { sag: yk.sol }) };

// Eğrinin çizgisi: [[u, derinlik]]. d: o yerin tam derinliği
const cizgi = (e, d) => profil({ nokta: e.map(([u, o]) => ({ u, r: Math.min(1, Math.max(o, KAVIS.enaz / d)) * d })), yumusak: true }, ADIM);
const oku = (l, u) => { if (u <= 0) return l[0][1]; if (u >= 1) return l.at(-1)[1]; let i = 1; while (l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]], t = (u - a[0]) / (b[0] - a[0] || 1); return a[1] + t * (b[1] - a[1]); };
export const egriDeger = (e, u) => oku(profil({ nokta: e.map(([u, o]) => ({ u, r: o })), yumusak: true }, ADIM), u);
export const egriCizgi = (e, d) => cizgi(e, d);

// Ön yüz: y yüksekliğinde, x yerinde kalan derinlik. alt, ust: panelin yerden başı ve sonu; x0, x1: yan panellerin iç yüzü
export function onYuz(yk, { alt, ust, x0, x1 }) {
  const on = new Map(), al = d => on.get(d) || on.set(d, [cizgi(yanEgri(yk, 'sol'), d), cizgi(yanEgri(yk, 'sag'), d)]).get(d), U = y => (y - alt) / (ust - alt), tx = x => sik((x - x0) / (x1 - x0 || 1), 0, 1), kat = (a, b, t) => a + (b - a) * t;
  const dar = (l, a, b) => Math.min(oku(l, a), oku(l, b), ...l.filter(q => q[0] > a && q[0] < b).map(q => q[1]));
  return {
    yer: (x, y, d) => { const [a, b] = al(d); return kat(oku(a, U(y)), oku(b, U(y)), tx(x)); },
    enaz: (x, a, b, d) => { const [l, r] = al(d); return kat(dar(l, U(a), U(b)), dar(r, U(a), U(b)), tx(x)); }, // a..b yükseklikleri arasında kalan en dar derinlik
    kirik: (a, b, d) => [a, ...[...new Set(al(d).flatMap(l => l.map(q => alt + q[0] * (ust - alt))))].filter(y => y > a + 0.01 && y < b - 0.01).sort((p, q) => p - q), b],
  };
}

const duzle = l => l.filter((q, i) => { if (!i || i === l.length - 1) return true; const a = l[i - 1], b = l[i + 1]; return Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) > 1e-6; });
// Parçayı şekilli yapar. on: ön kenarın noktaları (bant bu kenara çekilir), arka: kalan noktalar; merkez sınır kutusunun ortasıdır
function sekilVer(s, eksen, on, arka) {
  on = duzle(on); const l = [...on, ...duzle(arka)], [X, Y] = [0, 1].map(i => l.map(q => q[i])), [ax, bx, ay, by] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)], cx = (ax + bx) / 2, cy = (ay + by) / 2;
  if (eksen === 'x') { s.p = [s.p[0], cy, -cx]; s.b = [s.b[0], by - ay, bx - ax]; } else { s.p = [cx, s.p[1], -cy]; s.b = [bx - ax, s.b[1], by - ay]; }
  Object.assign(s, { sekil: l.map(q => [y2(q[0] - cx), y2(q[1] - cy)]), eksen, kal: s.b[eksen === 'x' ? 0 : 1], sekilli: true, pah: 1, on: on.length });
}

const DIK = /panel$|dikme(si)?$/i, YATAY = /^(Raf|Cam raf|Üst tabla|Alt tabla|Ön kayıt)$/, ALT = /^(Ayak|Kuşak|Baza)$|ekerlek/;
const bolumu = (k, s) => k.hucreler.find(h => Math.abs(s.p[0] - h.x) <= h.w / 2 + 1 && Math.abs(s.p[1] - h.y) <= h.h / 2 + 1);
// der(x): o yerdeki gövdenin tam derinliği, z0: arka yüzün yeri. Engel: kavisin bozacağı düz parçalar
function engelBul(k, f, der, hepsi) { // hepsi: kavis uysa da düz yer isteyen bütün bölümler (çizicide gösterilir)
  const l = [], bak = (ne, x0, x1, a, b, ister, kid) => { const d = der((x0 + x1) / 2), v = Math.min(f.enaz(x0, a, b, d), f.enaz(x1, a, b, d)); if (hepsi || v < ister(d) - 0.5) l.push({ ne, a, b, ister: ister(d), kalan: v, oran: Math.min(1, ister(d) / d), ...(kid && { k: kid }) }); };
  for (const h of k.hucreler) if (h.tur) bak(h.tur === 2 ? 'Çekmece' : 'Kapak', h.x - h.w / 2, h.x + h.w / 2, h.y - h.h / 2, h.y + h.h / 2, d => d, h.k);
  for (const g of Object.values(k.gruplar)) if (g.pan && !g.ic) bak(g.tip === 'cekmece' ? 'Çekmece' : 'Kapak', g.pan.x - g.pan.w / 2, g.pan.x + g.pan.w / 2, g.pan.y - g.pan.h / 2, g.pan.y + g.pan.h / 2, d => d);
  for (const s of k.parcalar) {
    const ne = /^(Askı borusu|Pantolon askılığı)$/.test(s.ad) ? 'Askı' : s.ad === 'Eğimli raf' ? 'Eğimli ayakkabı rafı' : ''; if (!ne) continue;
    const h = bolumu(k, s); if (h) bak(ne, h.x - h.w / 2, h.x + h.w / 2, h.y - h.h / 2, h.y + h.h / 2, d => ne === 'Askı' ? Math.min(KAVIS.aski, d) : Math.min(d, s.b[2] + 62), h.k);
  }
  const t = []; for (const q of l.sort((p, q) => p.ne.localeCompare(q.ne, 'tr') || p.a - q.a)) { const e = t.at(-1); if (e && e.ne === q.ne && e.ister === q.ister && q.a <= e.b + T + 1) { e.b = Math.max(e.b, q.b); e.kalan = Math.min(e.kalan, q.kalan); } else t.push({ ...q }); }
  return t;
}

// Kurulmuş dolaba kavisi uygular. k: { parcalar, gruplar, hucreler }, o: { alt, ust, x0, x1, der, z0, ayakPay }. Dönen: { engel, sekilli, sol, sag, dar }
export function kavisKur(yk, k, o) {
  const f = onYuz(yk, o), D = o.d, boy = o.ust - o.alt, nokta = yan => cizgi(yanEgri(yk, yan), D).filter((_, i) => i % ADIM === 0).map(([u, r]) => [Math.round(o.alt + u * boy), Math.round(r)]);
  const sonuc = { engel: engelBul(k, f, o.der), ister: engelBul(k, f, o.der, true), sekilli: 0, sol: nokta('sol'), sag: nokta('sag'), z0: o.z0, alt: o.alt, ust: o.ust, d: D };
  if (![...yanEgri(yk, 'sol'), ...yanEgri(yk, 'sag')].some(q => q[1] >= 0.999)) sonuc.engel.push({ ne: 'Derinlik', a: o.alt, b: o.ust, ister: D, kalan: D, oran: 1 });
  sonuc.dar = Math.min(...['sol', 'sag'].flatMap(y => cizgi(yanEgri(yk, y), D).map(q => q[1])));
  if (sonuc.engel.length) return sonuc;
  let kayma = 0;
  for (const s of k.parcalar) {
    if (s.grup || /^Arkalık|dolgusu$/.test(s.ad)) continue;
    const [w, h, d] = s.b, [x, y, z] = s.p, arka = z - d / 2 - o.z0, on = z + d / 2 - o.z0; // arka yüzden uzaklık
    if (ALT.test(s.ad)) { // öndeki ayak, baza ve kuşak tabanın ön kenarıyla birlikte geri gelir
      const ic = s.ad === 'Baza' ? 40 : o.ayakIc, tam = z - o.z0 + ic; if (z - o.z0 < (o.der(x) || tam) / 2) continue;
      s.p = [x, y, o.z0 + Math.min(f.enaz(o.x0, o.alt, o.alt + T, tam), f.enaz(o.x1, o.alt, o.alt + T, tam)) - ic]; continue;
    }
    if (/^(Askı borusu|Pantolon askılığı|kol|Eğimli raf|Topuk çıtası)$/.test(s.ad)) {
      const c = bolumu(k, s), D2 = o.der(x);
      if (s.ad === 'Topuk çıtası') { s.p = [x, y, z - kayma]; continue; } if (!c) continue;
      const ra = s.ad === 'Eğimli raf' ? [y - 75, y + 75] : [c.y - c.h / 2, c.y + c.h / 2], v = Math.min(f.enaz(c.x - c.w / 2, ...ra, D2), f.enaz(c.x + c.w / 2, ...ra, D2));
      kayma = s.ad === 'Askı borusu' ? (D2 - v) / 2 : D2 - v; s.p = [x, y, z - kayma]; continue; // boru kalan derinliğin ortasında durur
    }
    if (w <= T + 0.1 && DIK.test(s.ad)) {
      const D2 = /panel$/i.test(s.ad) ? d : o.der(x), ic = D2 - on, a = y - h / 2, b = y + h / 2, yz = Y => Math.min(f.yer(x - w / 2, Y, D2), f.yer(x + w / 2, Y, D2)) - ic + o.z0, l = f.kirik(a, b, D2).map(Y => [-yz(Y), Y]);
      if (l.every(q => Math.abs(-q[0] - o.z0 - on) < 0.05)) continue;
      const serit = arka > 60; // önde duran ince dikmenin arkası da eğriyi izler
      sekilVer(s, 'x', l, serit ? [...l].reverse().map(q => [q[0] + d, q[1]]) : [[-(o.z0 + arka), b], [-(o.z0 + arka), a]]); sonuc.sekilli++; continue;
    }
    if (YATAY.test(s.ad)) {
      const D2 = o.der(x), ic = D2 - on, a = x - w / 2, b = x + w / 2, l = f.enaz(a, y - h / 2, y + h / 2, D2) - ic, r = f.enaz(b, y - h / 2, y + h / 2, D2) - ic, serit = arka > 60; if (on - Math.min(l, r) < 0.05) continue;
      if (Math.abs(l - r) < 0.5 || s.ad === 'Cam raf') { const v = Math.min(l, r), dd = serit ? d : v - arka; s.b = [w, h, dd]; s.p = [x, y, o.z0 + v - dd / 2]; if (s.siparis) s.siparis = [w, dd]; }
      else { const al = serit ? l - d : arka, ar = serit ? r - d : arka; sekilVer(s, 'y', [[a, -(o.z0 + l)], [b, -(o.z0 + r)]], [[b, -(o.z0 + ar)], [a, -(o.z0 + al)]]); sonuc.sekilli++; }
      s.kavisli = true; s.dar = Math.min(l, r) - (s.p[2] - s.b[2] / 2 - o.z0);
    }
  }
  for (const c of k.hucreler) { const D2 = o.der(c.x), v = [-1, 1].map(i => f.enaz(c.x + i * c.w / 2, c.y - c.h / 2, c.y + c.h / 2, D2)); if (Math.min(...v) < D2 - 0.5) c.dar = Math.min(...v); } // bölümde kalan en dar derinlik
  return sonuc;
}
// Desen yüzünü kavisli parçaya uydurur
export function yuzUydur(y, s) {
  if (!s) return y; const yan = y.yuzey === 'ust' ? null : y.yuzey === 'sol' ? -1 : 1;
  return yan === null ? { ...y, x: s.p[0], y: -s.p[2], w: s.b[0], h: s.b[2], ...(s.sekil && { sekil: s.sekil }) } : { ...y, x: -yan * s.p[2], y: s.p[1], w: s.b[2], h: s.b[1], ...(s.sekil && { sekil: s.sekil.map(([a, b]) => [yan * a, b]) }) };
}

// --- Öneri: engelli yüksekliklerde istenen derinliği bırakan, başka yerde müşterinin eğrisine en yakın eğri ---
function egriUydur(e, bolge) {
  const A = KAVIS.ara, z = []; for (const q of bolge.map(q => ({ ...q })).sort((p, q) => p.a - q.a)) { const s = z.at(-1); if (s && q.a - s.b < A) { s.b = Math.max(s.b, q.b); s.oran = Math.max(s.oran, q.oran); } else z.push(q); }
  for (let tur = 0; tur < 20; tur++) {
    for (const q of z) { q.a = Math.max(0, Math.floor(q.a * 1000) / 1000); q.b = Math.min(1, Math.ceil(q.b * 1000) / 1000); if (q.a < A) q.a = 0; if (q.b > 1 - A) q.b = 1; if (q.b - q.a < A) { q.b = Math.min(1, q.a + A); q.a = Math.min(q.a, q.b - A); } }
    const uc = z.flatMap(q => [q.a, q.b].map(u => [y3(u), y3(Math.max(q.oran, egriDeger(e, u)))])), icte = u => z.find(q => u >= q.a && u <= q.b);
    let l = [...uc]; for (const [u, o] of [...e].sort((p, q) => (p[0] % 1 > 0) - (q[0] % 1 > 0) || p[1] - q[1])) if (l.every(q => Math.abs(q[0] - u) >= A)) { const q = icte(u); if (q && o <= q.oran) continue; l.push([u, q ? Math.max(o, q.oran) : o]); if (l.length > KAVIS.nokta) l.pop(); }
    l.sort((p, q) => p[0] - q[0]); for (const u of [0, 1]) if (!l.some(q => q[0] === u)) { const i = l.reduce((b, q, j) => Math.abs(q[0] - u) < Math.abs(l[b][0] - u) ? j : b, 0); if (Math.abs(l[i][0] - u) < A || l.length >= KAVIS.nokta) l[i] = [u, l[i][1]]; else l.push([u, y3(egriDeger(e, u))]); l.sort((p, q) => p[0] - q[0]); }
    if (uc.length <= KAVIS.nokta) return l;
    let i = 1; for (let j = 2; j < z.length; j++) if (z[j].a - z[j - 1].b < z[i].a - z[i - 1].b) i = j; z[i - 1] = { a: z[i - 1].a, b: z[i].b, oran: Math.max(z[i - 1].oran, z[i].oran) }; z.splice(i, 1);
  }
}
// Kavisi engellerin dışına alır. Yer kalmıyorsa null (tek çözüm düz yan ya da kapağı, çekmeceyi açık bölüme çevirmek)
export function kavisUydur(yk, sonuc) {
  const { engel, alt, ust } = sonuc, b = engel.filter(q => q.ne !== 'Derinlik').map(q => ({ a: (q.a - alt) / (ust - alt), b: (q.b - alt) / (ust - alt), oran: q.oran }));
  const y = Object.fromEntries(Object.entries(yk).map(([a, e]) => [a, b.length ? egriUydur(e, b) : e.map(q => [...q])]));
  const hep = Object.values(y).flat(), enb = Math.max(...hep.map(q => q[1])); if ((y.iki || y.sol && y.sag) && enb < 0.999) hep.forEach(q => { if (q[1] === enb) q[1] = 1; }); // en geniş yer dolabın derinliğine çıkar
  return kavisSuz(y) || null;
}

// --- Sözler ---
export const engelYazi = (q, yer = 0) => q.ne === 'Derinlik' ? `Kavisin hiçbir noktası dolabın ${cm(q.ister)} cm derinliğine ulaşmıyor. En geniş noktayı sonuna kadar öne çekin ya da dolabın derinliğini azaltın.`
  : q.ne === 'kose' ? 'Köşe dolapta yan panel kavisli yapılmıyor.' : q.ne === 'masa' ? 'Çalışma masasında yan panel kavisli yapılmıyor.' : q.ne === 'egik' ? 'Üstü eğimli modülde yan panel kavisli yapılmıyor.' : q.ne === 'birlik' ? 'Birleşik gövdede yan panel kavisli yapılmıyor.'
  : `${q.ne} yerden ${cm(Math.round(q.a + yer))}–${cm(Math.round(q.b + yer))} cm arasında, orada ${cm(Math.round(q.ister))} cm derinlik ister; kavis ${cm(Math.round(q.kalan))} cm bırakıyor.`;
export const kavisUyari = k => (k.kavis || []).filter(q => q.engel.length).map(q => `Yan panel kavisi${q.ad ? ` (${q.ad})` : ''} şu an uygulanmıyor, paneller düz hesaplandı, şekilli kesim ücreti eklenmedi. ${q.engel.slice(0, 2).map(e => engelYazi(e, q.yer)).join(' ')}`);
// İş emri ve yazdırma satırı: yerden yükseklik ve orada kalan derinlik
const fark = l => l[0][1] < l.at(-1)[1] - 50; // üstü altından derin
export const kavisSabit = k => (k.kavis || []).some(q => !q.engel.length && (fark(q.sol) || fark(q.sag)));
export function kavisSatirlari(k) {
  return (k.kavis || []).map(q => { const ol = l => l.map(([y, d]) => `${cm(y + (q.yer || 0))} → ${cm(d)}`).join('; ');
    return ['Yan panel kavisi', `${q.ad ? q.ad + ': ' : ''}${q.engel.length ? `uygulanmadı, paneller düz. ${engelYazi(q.engel[0], q.yer)}` : `${q.bicim}. Yerden yükseklik → derinlik (cm): ${esit(q.sol, q.sag) ? ol(q.sol) : `sol ${ol(q.sol)}; sağ ${ol(q.sag)}`}${fark(q.sol) || fark(q.sag) ? '. Üstü altından derin, duvara sabitlenecek' : ''}`}`]; });
}
// Sütunlu dolabın c. parçasına düşen eğri (serbest tasarıma çevirirken): t0, t1 yan paneller arasındaki yer, uc: modül boyunun dolap boyuna oranı
export function kavisDilim(yk, t0, t1, uc = 1) {
  if (yk.iki && uc > 0.999) return structuredClone(yk);
  const us = [...new Set([yk.iki, yk.sol, yk.sag].filter(Boolean).flatMap(e => e.map(q => q[0])))].filter(u => u < uc - KAVIS.ara).sort((a, b) => a - b), se = us.filter((u, i) => !i || u - us[i - 1] >= KAVIS.ara); se.push(uc);
  while (se.length > KAVIS.nokta) { let i = 1; for (let j = 2; j < se.length - 1; j++) if (se[j + 1] - se[j - 1] < se[i + 1] - se[i - 1]) i = j; se.splice(i, 1); }
  const e = t => se.map(u => { const a = egriDeger(yanEgri(yk, 'sol'), u), b = egriDeger(yanEgri(yk, 'sag'), u); return [y3(u / uc), y3(a + (b - a) * t)]; });
  return kavisSuz(yk.iki ? { iki: e(0) } : { sol: e(t0), sag: e(t1) });
}
