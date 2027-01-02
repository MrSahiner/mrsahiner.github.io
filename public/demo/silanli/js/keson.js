// Masanın altına giren tekerlekli keson. Parçaları bağımsız keson türüyle aynı üreticiden (dolapKur) çıkar, masanın parça listesine eklenir.
// Masada saklanan alan: p.keson = { g, y, d, n (çekmece), x (masanın ortasından keson ortasına), geri (tablanın önünden içeri) }. Ölçüler mm.
// Ölçü sınırları ve paylar varsayımdır.
import { T, cm, tl, fiyat } from './mobilya.js';
import { dolapKur } from './dolap.js';
import { izdusum } from './cizim.js';
import { icinde } from './serbest-model.js';
import { TEKER } from './teker.js';

// yan: kesonla masa parçası arasında her yanda en az boşluk, ust: tablanın ya da kirişin altında kalan boşluk, oturma: rahat oturmak için genişlik
export const KESON = { g: [300, 600], y: [400, 700], d: [350, 700], n: [2, 4], geri: [0, 1000], x: 1500, ilk: { g: 400, y: 550, d: 500, n: 3, geri: 20 }, yan: 10, ust: 20, oturma: 580 };
const sik = (v, a, b) => Math.min(b, Math.max(a, v));
export const kesonOlur = p => p.tip === 'masa' || p.tip === 'smasa' || p.tip === 'calisma';
const icBoy = y => y - TEKER.boy - 2 * T;
export const kesonEnAz = n => Math.max(KESON.y[0], n * 103 + 1 + TEKER.boy + 2 * T); // çekmeceler sığsın diye en küçük yükseklik
// Saklanan ya da yazılan değeri sınırlar; bozuksa undefined
export function kesonSuz(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q) || ![q.g, q.y, q.d].every(Number.isFinite)) return undefined;
  const al = (a, y) => Math.round(sik(Number.isFinite(q[a]) ? q[a] : y, ...KESON[a])), n = al('n', 3);
  return { g: al('g'), y: Math.max(kesonEnAz(n), al('y')), d: al('d'), n, x: Math.round(sik(Number.isFinite(q.x) ? q.x : 0, -KESON.x, KESON.x)), geri: al('geri', KESON.ilk.geri) };
}

// Kesonun kendi tasarımı: rengi, kulbu ve rayı masanınkiyle aynıdır
export const kesonP = p => { const q = p.keson; return {
  tip: 'keson', g: q.g, y: q.y, d: q.d, malzeme: p.malzeme, kapakMalzeme: p.kapakMalzeme || p.malzeme, kapak: p.kapak || 'duz', cekmeceYuzey: p.cekmeceYuzey, kulp: p.kulp || 'siyah', kulpAyar: p.kulpAyar, kulpOzel: p.kulpOzel, ray: p.ray, ayak: 'tekerlek',
  kolon: [{ id: 'ks', w: q.g - 2 * T, bol: [{ id: 0, t: 'cekmece', h: icBoy(q.y), n: q.n }], kapak: [] }] }; };
const onZ = (p, q = p.keson) => p.d / 2 - q.geri - q.d / 2; // kesonun orta noktası

export function kesonEkle(p, k) {
  if (!p.keson || !kesonOlur(p)) return k;
  const kk = dolapKur(kesonP(p)), { x } = p.keson, z = onZ(p);
  for (const s of kk.parcalar) { s.p = [s.p[0] + x, s.p[1], s.p[2] + z]; s.keson = true; k.parcalar.push(s); }
  for (const [ad, g] of Object.entries(kk.gruplar)) { g.pan = { ...g.pan, x: g.pan.x + x }; g.n += z; if (g.kulp) g.kulp.hx += x; g.keson = true; k.gruplar[ad] = g; k.yuz.push({ yuzey: 'on', grup: ad, ...g.pan, n: g.n }); }
  return k;
}

// --- Sığma ---
const ENGEL = [[/ayak|Profil|Çubuk|plaka/i, 'ayağına'], [/Kayıt|kiriş|Kuşak/, 'kirişine']];
function engeller(p, k) { // masanın parçalarının kapladığı kutular; kesonun kendisi ve tabla hariç
  return k.parcalar.filter(s => !s.keson && !s.sus && !s.grup && s.ad !== 'Tabla' && !(p.tip === 'calisma' && s.ad === 'Üst tabla')).map(s => {
    const o = izdusum(s, 'on').yol, u = izdusum(s, 'ust').yol, ek = s.ayak ? s.b[1] * Math.tan((s.ayak.egim || 0) * Math.PI / 180) + (s.ayak.kavis || 0) : 0, en = (l, i, f) => f(...l.map(q => q[i]));
    return { ne: ENGEL.find(e => e[0].test(s.ad))?.[1] || 'dolap bölümüne', x0: en(o, 0, Math.min) - ek, x1: en(o, 0, Math.max) + ek, y0: en(o, 1, Math.min), z0: -en(u, 1, Math.max) - ek, z1: -en(u, 1, Math.min) + ek };
  });
}
const tablaAlti = k => { const s = k.parcalar.find(s => !s.keson && /^(Tabla|Üst tabla)$/.test(s.ad)); return [s, s.p[1] - s.b[1] / 2]; };
// Kesonun önü ve arkası tablanın altında kalacak biçimde, x boyunca boş aralıklar
function bosluklar(p, k, O, q) {
  const z = onZ(p, q), z0 = z - q.d / 2, z1 = z + q.d / 2, W = p.g / 2, [tabla] = tablaAlti(k); if (z0 < -p.d / 2 - 0.5) return [];
  const dolu = O.filter(o => o.y0 < q.y + KESON.ust && o.z1 > z0 && o.z0 < z1).map(o => [o.x0 - KESON.yan, o.x1 + KESON.yan]);
  if (tabla.sekil) { // yuvarlak ve şekilli tablada keson kenardan taşmasın
    const A = 20; for (let x = -W; x < W; x += A) if (![0, 0.25, 0.5, 0.75, 1].every(t => icinde(tabla.sekil, x + A / 2, -(z0 + 1 + (z1 - z0 - 2) * t)))) dolu.push([x, x + A]);
  }
  const l = []; let x = -W; for (const [a, b] of dolu.sort((u, v) => u[0] - v[0])) { if (a > x + 0.5) l.push([x, a]); x = Math.max(x, b); } if (W > x + 0.5) l.push([x, W]);
  return l;
}
const icte = (l, q) => l.some(([a, b]) => q.x - q.g / 2 >= a - 0.5 && q.x + q.g / 2 <= b + 0.5);
// Kesonun bu ölçüyle durabileceği yerler: [ad, x]
export function kesonYerleri(p, k) {
  const q = p.keson, l = bosluklar(p, k, engeller(p, k), q).filter(([a, b]) => b - a >= q.g - 0.5).map(([a, b]) => [Math.ceil(a + q.g / 2), Math.floor(b - q.g / 2)]); if (!l.length) return [];
  const orta = l.map(([a, b]) => sik(0, a, Math.max(a, b))).sort((a, b) => Math.abs(a) - Math.abs(b))[0], h = [['Sola', l[0][0]], ['Ortaya', orta], ['Sağa', l.at(-1)[1]]];
  return h.filter(([, x], i) => h.findIndex(e => Math.abs(e[1] - x) < 2) === i);
}
// En az değişiklikle sığan hal: önce yeri, sonra yüksekliği, genişliği ve derinliği değişir. Tasarıma kendiliğinden uygulanmaz
function oner(p, k, O, alt) {
  const q = p.keson, ust = Math.floor(alt - KESON.ust), enaz = kesonEnAz(q.n), ys = [...new Set([Math.min(q.y, ust), ...O.map(o => Math.floor(o.y0 - KESON.ust)).filter(y => y < Math.min(q.y, ust))])].filter(y => y >= enaz).sort((a, b) => b - a);
  const ds = [...new Set([q.d, Math.floor(Math.min(q.d, p.d - KESON.ilk.geri)), KESON.d[0]])].filter(d => d <= q.d && d >= KESON.d[0]); let en = null;
  for (const d of ds) for (const y of ys) { const gs = [q.geri]; for (let g = KESON.ilk.geri; g <= p.d - d; g += 40) gs.push(g);
    for (const geri of gs) for (const [a, b] of bosluklar(p, k, O, { ...q, y, d, geri })) {
      const g = Math.min(q.g, Math.floor((b - a) / 2) * 2); if (g < KESON.g[0]) continue;
      const x = Math.round(sik(q.x, a + g / 2, b - g / 2)), ceza = (q.g - g) * 3 + (q.y - y) * 2 + (q.d - d) * 2 + Math.abs(geri - q.geri) * 0.5 + Math.abs(x - q.x) * 0.1; if (!en || ceza < en.ceza) en = { ceza, v: { g, y, d, n: q.n, x, geri } };
    } }
  return en?.v || null;
}
let son = ['', null]; // aynı tasarım için hesap yinelenmez
// { sigar, neden: [], oner, oturma }
export function kesonDenet(p, k) {
  const an = JSON.stringify(p); if (son[0] === an) return son[1];
  const q = p.keson, O = engeller(p, k), [, alt] = tablaAlti(k), neden = [], z = onZ(p), l = bosluklar(p, k, O, q);
  if (q.y > alt - KESON.ust + 0.5) neden.push(`keson ${cm(q.y)} cm yüksek, tablanın altında ${cm(KESON.ust)} cm boşlukla en çok ${cm(Math.floor(alt - KESON.ust))} cm olabilir`);
  if (q.geri + q.d > p.d + 0.5) neden.push(`keson önden ${cm(q.geri)} cm içeride ve ${cm(q.d)} cm derin, masa ise ${cm(p.d)} cm derin`);
  if (!icte(l, q) && !(q.geri + q.d > p.d + 0.5)) {
    const de = new Set(O.filter(o => o.y0 < q.y + KESON.ust && o.z1 > z - q.d / 2 && o.z0 < z + q.d / 2 && o.x1 + KESON.yan > q.x - q.g / 2 + 0.5 && o.x0 - KESON.yan < q.x + q.g / 2 - 0.5).map(o => o.ne));
    neden.push(de.size ? `keson masanın ${[...de].join(' ve ')} denk geliyor` : 'keson tablanın kenarından dışarı taşıyor');
  }
  const sigar = !neden.length, bos = l.flatMap(([a, b]) => { const x0 = q.x - q.g / 2, x1 = q.x + q.g / 2; return x1 <= a || x0 >= b ? [b - a] : [x0 - a, b - x1]; });
  const r = { sigar, neden, oner: sigar ? null : oner(p, k, O, alt), oturma: sigar ? Math.max(0, ...bos) : null }; son = [an, r]; return r;
}
const soldan = (p, q) => cm(Math.round(q.x - q.g / 2 + p.g / 2));
export const kesonYazi = p => { const q = p.keson; return `${cm(q.g)} × ${cm(q.y)} × ${cm(q.d)} cm, ${q.n} çekmeceli, 4 tekerlekli; masanın solundan ${soldan(p, q)} cm, önünden ${cm(q.geri)} cm içeride`; };
// Müşteriye ve atölyeye söylenecekler
export function kesonUyari(p, k) {
  if (!p.keson || !kesonOlur(p)) return []; const { sigar, neden, oner: o, oturma } = kesonDenet(p, k);
  if (!sigar) return [`Keson masanın altına sığmıyor: ${neden.join('; ')}. ` + (o ? `Sığan ölçü: ${cm(o.g)} × ${cm(o.y)} × ${cm(o.d)} cm, masanın solundan ${soldan(p, o)} cm, önünden ${cm(o.geri)} cm içeride.` : `Bu masanın altında en küçük keson (${cm(KESON.g[0])} × ${cm(kesonEnAz(p.keson.n))} × ${cm(KESON.d[0])} cm) için de boş yer yok; kesonu masanın yanında kullanın ya da masayı büyütün.`)];
  return oturma < KESON.oturma ? [`Kesonun yanında oturmak için ${cm(Math.round(oturma))} cm kalıyor; en az ${cm(KESON.oturma)} cm önerilir. Keson tekerlekli olduğu için kullanırken dışarı çekilebilir.`] : [];
}

// --- Form (hazır ve çizilen masada ortaktır) ---
const ALAN = [['g', 'Genişlik'], ['y', 'Yükseklik'], ['d', 'Derinlik'], ['sol', 'Soldan'], ['geri', 'Önden içeri']];
// on: iki form aynı sayfada durduğu için alan adlarının öneki ('kes' hazır, 'skes' çizilen masa)
export function kesonHtml(p, k, on = 'kes') {
  if (!kesonOlur(p)) return ''; const q = p.keson;
  const onay = `<label class="onay"><input type="checkbox" id="${on}-var" ${q ? 'checked' : ''}><span>Masanın altına tekerlekli keson ekle</span></label>`;
  if (!q) return `<fieldset class="keson-sec"><legend>Tekerlekli keson</legend>${onay}<p class="soluk kucuk">Çekmeceli, dört tekerlekli küçük dolap. Masayla aynı siparişte ve aynı renkte yapılır.</p></fieldset>`;
  const { keson, ...sade } = p, r = kesonDenet(p, k), deger = { ...q, sol: Math.round(q.x - q.g / 2 + p.g / 2) }, yer = kesonYerleri(p, k);
  return `<fieldset class="keson-sec"><legend>Tekerlekli keson</legend>${onay}
    <p class="soluk kucuk">Fiyata eklenen: ${tl(fiyat(p).toplam - fiyat(sade).toplam)} (örnek fiyat). İkisi frenli dört tekerlek dahildir.</p>
    <div class="dz-uclu">${ALAN.map(([a, ad]) => `<div class="dz-sayi"><label for="${on}-${a}">${ad}</label><span class="sayi"><input type="number" id="${on}-${a}" inputmode="decimal" step="0.1" value="${deger[a] / 10}"> cm</span></div>`).join('')}</div>
    <div class="secenek keson-cek" role="radiogroup" aria-label="Çekmece sayısı">${[2, 3, 4].map(n => `<label><input type="radio" name="${on}-n" value="${n}" ${n === q.n ? 'checked' : ''}><span>${n} çekmece</span></label>`).join('')}</div>
    ${yer.length ? `<div class="ikili2" role="group" aria-label="Kesonun yeri">${yer.map(([ad, x]) => `<button type="button" class="btn bos" data-keson="x:${x}" aria-pressed="${Math.abs(x - q.x) < 2}">${ad}</button>`).join('')}</div>` : ''}
    ${kesonUyari(p, k).map(t => `<p class="not dikkat">${t}</p>`).join('')}
    ${r.oner ? '<button type="button" class="btn bos" data-keson="sigdir">Sığan ölçüyü uygula</button>' : ''}</fieldset>`;
}
// uygula(f): geçmişe yazıp ekranı yeniler, f'nin döndürdüğü metin neden olarak görünür. Olayı karşıladıysa true döner
export function kesonDegisti(t, k, uygula) {
  if (/^s?kes-var$/.test(t.id)) {
    uygula(p => { if (!t.checked) { delete p.keson; return; } p.keson = { ...KESON.ilk, x: 0 };
      const l = kesonYerleri(p, k); if (l.length) p.keson.x = l.at(-1)[1]; }); // sığıyorsa sağa yaslanır, sığmıyorsa nedeni yazar
    return true;
  }
  if (/^s?kes-n$/.test(t.name)) { uygula(p => { const n = +t.value, y = kesonEnAz(n); p.keson.n = n; if (p.keson.y < y) { p.keson.y = y; return `${n} çekmece için keson yüksekliği en az ${cm(y)} cm olmalı, yükseklik ${cm(y)} cm oldu.`; } }); return true; }
  const a = /^s?kes-(g|y|d|sol|geri)$/.exec(t.id)?.[1]; if (!a) return false;
  uygula(p => {
    const q = p.keson, v = Math.round(t.value * 10), ad = ALAN.find(e => e[0] === a)[1]; if (!q || t.value === '' || !Number.isFinite(v)) return 'Bir ölçü yazın.';
    if (a === 'sol') { q.x = sik(Math.round(v + q.g / 2 - p.g / 2), -KESON.x, KESON.x); return; }
    const [az, cok] = a === 'y' ? [kesonEnAz(q.n), KESON.y[1]] : KESON[a]; q[a] = sik(v, az, cok);
    if (v !== q[a]) return `Kesonun “${ad.toLocaleLowerCase('tr')}” ölçüsü ${cm(az)} ile ${cm(cok)} cm arasında olabilir.`;
  });
  return true;
}
export function kesonTikla(b, k, uygula) {
  const is = b.dataset.keson; if (!is) return false;
  uygula(p => { if (is === 'sigdir') { const o = kesonDenet(p, k).oner; if (o) p.keson = { ...o }; } else p.keson.x = +is.slice(2); }); return true;
}
