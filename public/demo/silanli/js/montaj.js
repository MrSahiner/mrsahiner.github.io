// Montaj föyü: parçaları ayrılmış genel çizim ve adım adım sıra. Sıra parçanın türünden çıkar (ayir.js SIRA), öneridir.
// Çizim eğik bakışlı çizgi resimdir; takılmış parçalar ince ve beyaz, o adımda takılanlar gri ve kalın çizilir. Yalnız SVG metni üretir.
import { FIRMA } from './ayar.js';
import { tipAdi, olcu } from './mobilya.js';
import { ayir, SIRA } from './ayir.js';
import { SABIT_PARCA } from './saglamlik.js';
import { izdusum, donanim } from './cizim.js';
import { profil, kayma } from './ayak.js';
import { birlesmeSirasi } from './kose.js';
import { kac } from './cnc.js';

const y1 = v => Math.round(v * 10) / 10 + 0, RAD = Math.PI / 180;
const donder = ([x, y, z], [a, b, c]) => { [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return [x, y, z]; };
// Bakış: önden, yukarıdan ve yandan. Köşe dolapta iki kolun önü de görünsün diye açık taraftan bakılır
function bakis(p) { const a = (p.kosede?.yon === 'sag' ? -38 : 32) * RAD, e = 24 * RAD; return { c: [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], r: [Math.cos(a), 0, -Math.sin(a)], u: [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)] }; }
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Parçanın ekrandaki yüzleri: { yuz: [[[x, y]…]…] (arkadan öne), cizgi: [[[x, y]…]…], tel: kalınlığı olan tel (mm), orta }
function parcaCiz(s, yer, B) {
  const C = yer ? Math.cos(yer.b) : 1, Z = yer ? Math.sin(yer.b) : 0, oda = ([x, y, z]) => yer ? [x * C + z * Z + yer.x, y, z * C - x * Z + yer.z] : [x, y, z], yon = ([x, y, z]) => [x * C + z * Z, y, z * C - x * Z];
  const don = q => s.r ? donder(q, s.r) : q, at = q => { const d = don(q); return oda(d.map((v, i) => v + s.p[i])); }, ek = q => [nokta(q, B.r), -nokta(q, B.u)], E = q => ek(at(q)), cizgi = [], yuz = [];
  const gor = n => nokta(yon(don(n)), B.c) > 1e-6, derin = q => nokta(at(q), B.c);
  if (s.boru) { const l = s.boru.map(E); if (s.kapali) l.push(l[0]); return { yuz, cizgi: [l], tel: 2 * s.cap }; }
  if (s.ayak || s.silindir && s.eksen === 'y') { // dönel gövde: eksen boyunca sol ve sağ kenar
    const h = s.b[1], l = s.ayak ? profil(s.ayak) : [[0, s.silindir[1]], [1, s.silindir[0]]], sag = [], sol = [], egik = s.egik;
    for (const [u, r] of l) { const o = s.ayak ? kayma(s.ayak, u, h) : egik ? -(u - 0.5) * h * Math.tan(egik[1]) : 0, w = s.ayak ? s.yon : egik ? egik[0] : 0, q = E([o * Math.cos(w), (u - 0.5) * h, o * Math.sin(w)]); sag.push([q[0] + r, q[1]]); sol.push([q[0] - r, q[1]]); }
    const yol = [...sol, ...sag.reverse()]; return { yuz: [yol], cizgi: [[...yol, yol[0]]] };
  }
  if (s.silindir) { const l = izdusum(s, 'on').yol.map(([x, y]) => ek(oda([x, y, s.p[2]]))); return { yuz: [l], cizgi: [[...l, l[0]]] }; }
  const taban = s.sekil || [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * s.b[0] / 2, j * s.b[1] / 2]), k = (s.sekil ? s.kal : s.b[2]) / 2, eks = s.sekil ? s.eksen : 'z', P = ([x, y], e) => eks === 'z' ? [x, y, e] : eks === 'y' ? [x, e, -y] : [e, y, -x];
  const n = taban.length, alan = Math.sign(taban.reduce((t, a, i) => { const b = taban[(i + 1) % n]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) || 1, yn = taban.map((a, i) => { const b = taban[(i + 1) % n], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [alan * (b[1] - a[1]) / u, -alan * (b[0] - a[0]) / u]; }), g = yn.map(q => gor(P(q, 0)));
  const yanlar = taban.map((a, i) => [a, taban[(i + 1) % n], i]).filter(q => g[q[2]]).map(q => [...q, derin(P([(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], 0))]).sort((a, b) => a[3] - b[3]);
  const kat = []; // her yüz kendi çizgisiyle sırayla çizilir ki içbükey şekilde arkadaki çizgi görünmesin
  for (const [a, b, i] of yanlar) { const o = (i + n - 1) % n, e = (i + 1) % n, sert = j => yn[i][0] * yn[j][0] + yn[i][1] * yn[j][1] < 0.95 || !g[j], c = [[E(P(a, -k)), E(P(b, -k))], [E(P(a, k)), E(P(b, k))]]; if (sert(o)) c.push([E(P(a, -k)), E(P(a, k))]); if (sert(e)) c.push([E(P(b, -k)), E(P(b, k))]); kat.push({ yuz: [E(P(a, -k)), E(P(b, -k)), E(P(b, k)), E(P(a, k))], cizgi: c }); }
  for (const w of [-1, 1]) if (gor(P([0, 0], 1).map(v => v * w))) { const l = taban.map(q => E(P(q, k * w))); kat.push({ yuz: l, cizgi: [[...l, l[0]]] }); }
  return { kat };
}
// Kutuları arkadan öne sıralar: bir eksende ayrık iki parçadan bakan tarafa yakın olan sonra çizilir
function sirala(l, B) {
  const n = l.length, arka = l.map(() => []), on = new Array(n).fill(0), son = [], f = (a, b) => { for (let i = 0; i < 3; i++) { const [A, C] = [a.kutu[i], b.kutu[i]]; if (A[1] <= C[0] + 0.5) return B.c[i] > 0 ? 1 : -1; if (C[1] <= A[0] + 0.5) return B.c[i] > 0 ? -1 : 1; } return 0; };
  const ex = l.map(q => { const X = [], Y = []; for (let i = 0; i < 8; i++) { const c = [0, 1, 2].map(e => q.kutu[e][i >> e & 1]); X.push(nokta(c, B.r)); Y.push(nokta(c, B.u)); } return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; }), der = l.map(q => nokta(q.kutu.map(a => (a[0] + a[1]) / 2), B.c));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = ex[i], b = ex[j]; if (a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]) continue; const s = f(l[i], l[j]) || (der[i] < der[j] ? 1 : -1); if (s > 0) { arka[i].push(j); on[j]++; } else { arka[j].push(i); on[i]++; } }
  const kalan = new Set(l.keys()); while (kalan.size) { let s = -1; for (const i of kalan) if (on[i] === 0 && (s < 0 || der[i] < der[s])) s = i; if (s < 0) for (const i of kalan) if (s < 0 || on[i] < on[s] || on[i] === on[s] && der[i] < der[s]) s = i; kalan.delete(s); son.push(l[s]); for (const j of arka[s]) on[j]--; }
  return son;
}
// Kutudan dışarı taşmayan balonlar: önce parçanın üstü, doluysa yakındaki boş yer ve ince çizgi
function balonlar(l, px) {
  const dolu = [], h = []; let c = ''; const R = px * 2.7;
  for (const q of l) {
    const w = Math.max(R, q.yazi.length * px * 1.05 + px), boslu = (x, y) => dolu.every(d => Math.abs(d.x - x) > d.w + w + px * 0.4 || Math.abs(d.y - y) > 2 * R + px * 0.4); let [x, y] = q.orta, i = 0;
    while (!boslu(x, y) && i < 900) { i++; const a = i * 0.7, r = R * (0.5 + i * 0.055); x = q.orta[0] + Math.cos(a) * r * 1.25; y = q.orta[1] + Math.sin(a) * r; }
    dolu.push({ x, y, w }); if (i) c += `<path d="M${y1(x)} ${y1(y)}L${y1(q.orta[0])} ${y1(q.orta[1])}" fill="none" stroke="#000" stroke-width=".7" vector-effect="non-scaling-stroke"/><circle cx="${y1(q.orta[0])}" cy="${y1(q.orta[1])}" r="${y1(px * 0.6)}"/>`;
    h.push(`<rect x="${y1(x - w)}" y="${y1(y - R)}" width="${y1(2 * w)}" height="${y1(2 * R)}" rx="${y1(R)}" fill="#fff" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/><text x="${y1(x)}" y="${y1(y + px * 1.25)}" text-anchor="middle" font-size="${y1(px * 3.5)}" font-weight="700">${kac(q.yazi)}</text>`);
  }
  return { ic: `<g class="balon">${c}${h.join('')}</g>`, dolu: dolu.map(d => [d.x - d.w, d.y - R, d.x + d.w, d.y + R]) };
}
// liste: [{ e (ayir parçası), yeni, yazi }], t: ayrılma oranı
function resim(p, k, liste, t, ad, mm) {
  const B = bakis(p), yerler = k.kollar ? new Map(k.kollar.flatMap(q => q.k.parcalar.map(s => [s, q.yer]))) : null, kay = q => q.d || q.e.d.map(v => v * t), K = q => ({ kutu: q.e.kutu.map((b, i) => b.map(v => v + kay(q)[i])) });
  let X0 = Infinity, X1 = -Infinity, Y0 = Infinity, Y1 = -Infinity; const bak = ([x, y]) => { X0 = Math.min(X0, x); X1 = Math.max(X1, x); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y); };
  const sekil = new Map(liste.map(q => { const d = kay(q), o = [nokta(d, B.r), -nokta(d, B.u)], g = parcaCiz(q.e.s, yerler?.get(q.e.s), B), ot = l => l.map(([x, y]) => { const c = [x + o[0], y + o[1]]; bak(c); return c; }), c = g.kat ? { kat: g.kat.map(f => ({ yuz: ot(f.yuz), cizgi: f.cizgi.map(ot) })) } : { kat: [{ yuz: g.yuz[0] && ot(g.yuz[0]), cizgi: g.cizgi.map(ot) }], tel: g.tel }; return [q, c]; }));
  const yol = l => 'M' + l.map(c => `${y1(c[0])} ${y1(c[1])}`).join('L'), px = Math.max((X1 - X0) / (mm[0] - 8), (Y1 - Y0) / (mm[1] - 8)), ciz = q => { const { kat, tel } = sekil.get(q), renk = q.yeni ? '#000' : t ? '#333' : '#8a8a8a', kal = q.yeni ? 1.3 : 0.7;
    if (tel) return kat[0].cizgi.map(l => `<path d="${yol(l)}" fill="none" stroke="${renk}" stroke-width="${y1(Math.max(tel, px * 0.6))}" stroke-linejoin="round"/>`).join('');
    return kat.map(f => `<path d="${yol(f.yuz)}Z" fill="${q.yeni ? '#d4d4d4' : '#fff'}"/><path d="${f.cizgi.map(yol).join('')}" fill="none" stroke="${renk}" stroke-width="${q.s?.sus ? kal / 2 : kal}" vector-effect="non-scaling-stroke"/>`).join(''); };
  const dok = l => sirala(l.map(q => ({ ...K(q), q })), B).map(q => q.q), sirali = [...dok(liste.filter(q => !q.yeni)), ...dok(liste.filter(q => q.yeni))], ic = sirali.map(ciz).join('');
  // Balon, parçanın en büyük yüzünde önündeki parçaların örtmediği, ortaya en yakın noktayı gösterir. Görünmeyen parça genel çizimde numarasız kalır, kendi adımında numaralanır
  const icte = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [d, e] = l[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const orta = q => {
    const yuzler = sekil.get(q).kat.map(f => f.yuz || f.cizgi[0]), al = l => Math.abs(l.reduce((t, c, i) => { const b = l[(i + 1) % l.length]; return t + c[0] * b[1] - b[0] * c[1]; }, 0)), on = sirali.slice(sirali.indexOf(q) + 1).filter(o => !sekil.get(o).tel).flatMap(o => sekil.get(o).kat.map(f => f.yuz));
    const [x0, x1, y0, yy] = (l => [Math.min(...l.map(c => c[0])), Math.max(...l.map(c => c[0])), Math.min(...l.map(c => c[1])), Math.max(...l.map(c => c[1]))])(yuzler.reduce((m, c) => al(c) > al(m) ? c : m)), m = [(x0 + x1) / 2, (y0 + yy) / 2], N = 14;
    const ad = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) ad.push([x0 + (x1 - x0) * i / N, y0 + (yy - y0) * j / N]); ad.sort((a, b) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(b[0] - m[0], b[1] - m[1]));
    if (sekil.get(q).tel) { const l = yuzler[0]; return l[l.length >> 1]; } return ad.find(c => yuzler.some(l => icte(c, l)) && !on.some(l => icte(c, l))) || (t ? null : m);
  };
  const b = balonlar(liste.filter(q => q.yazi).map(q => ({ yazi: q.yazi, orta: orta(q) })).filter(q => q.orta), px); for (const [x0, y0, x1, yy] of b.dolu) { bak([x0, y0]); bak([x1, yy]); }
  const pay = px * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[X0 - pay, Y0 - pay, X1 - X0 + 2 * pay, Y1 - Y0 + 2 * pay].map(y1).join(' ')}" role="img" aria-label="${kac(ad)}">${ic}${b.ic}</svg>`;
}

// Hazır malzemenin takıldığı adım
const DONANIM = [[/^Kulp/, 9], [/menteşe|amortisör|kapak|Kepenk|Sürgü/i, 8], [/Çekmece/, 7], [/Cam raf pimi|LED|askı/i, 6], [/birleştirme/, 3], [/ayak|tekerlek|profil|plaka|çubuk/i, 0]];
// Bir mobilyanın montaj adımları. Her parça tam bir adımdadır
// Dönen: [{ no, ad, parcalar: [{ e, parca: [numaralı parçalar] }], satirlar: [{ etiket, r, adet }], hazir: [[ad, adet]], donanim: [{ ad, olcu, adet }] }]
export function adimlar(p, N, kalem) {
  const k = N.kurulu[kalem], A = ayir(p, k), num = new Map();
  for (const a of N.parcalar) if (a.kalem === kalem && a.kopya === 0) (num.get(a.s) || num.set(a.s, []).get(a.s)).push(a);
  const l = SIRA.map((ad, i) => ({ ad, i, parcalar: A.parcalar.filter(e => e.sira === i).map(e => ({ e, parca: num.get(e.s) || [] })) })).filter(q => q.parcalar.length), don = donanim(p);
  l.forEach((q, j) => {
    q.no = j + 1; const m = new Map(), h = new Map();
    for (const { e, parca } of q.parcalar) { for (const a of parca) { const s = m.get(a.etiket); s ? s.adet++ : m.set(a.etiket, { etiket: a.etiket, no: a.no, r: a.r, adet: 1 }); } if (!parca.length && e.ana && e.s.m !== 'metal' && e.s.ad !== 'kulp') h.set(e.s.ad, (h.get(e.s.ad) || 0) + 1); }
    q.satirlar = [...m.values()].sort((a, b) => a.no - b.no || a.etiket.localeCompare(b.etiket)); q.hazir = [...h]; q.donanim = [];
  });
  for (const d of don) { const adi = k.parcalar.find(s => s.m === 'metal' && (s.ad === d.ad || s.ad === 'Ayak' && d.ad === 'Metal ayak')), ist = adi ? A.parcalar.find(e => e.s.ad === adi.ad).sira : /Kablo/.test(d.ad) ? (k.delikler.find(q => q.uretim)?.yuz === 'ust' ? 4 : 5) : DONANIM.find(q => q[0].test(d.ad))?.[1] ?? 9; if (d.ad !== SABIT_PARCA.ad) (l.find(q => q.i >= ist) || l.at(-1)).donanim.push(d); }
  const sabit = don.filter(d => d.ad === SABIT_PARCA.ad); if (sabit.length) l.push({ no: l.length + 1, ad: 'Duvara sabitleme', i: SIRA.length, parcalar: [], satirlar: [], hazir: [], donanim: sabit, yazi: 'Mobilya yerine konup terazisine getirildikten sonra, devrilmesin diye duvara sabitlenir. Bağlantının modelini ve yerini duvara göre marangoz seçer.' });
  return l;
}
const camMi = s => s.m === 'ayna' ? 'ayna' : /^cam/.test(s.m) ? 'cam' : '';
const yazisi = q => q.parca.length ? [...new Set(q.parca.map(a => a.etiket))].join('+') : q.e.ana || camMi(q.e.s) ? camMi(q.e.s) : '';
const sayi = v => String(v).replace('.', ',');
const parcaTablosu = l => `<table><thead><tr><th scope="col">No</th><th scope="col">Parça</th><th scope="col">Ölçü (mm)</th><th scope="col">Adet</th></tr></thead><tbody>${l.map(q => `<tr><td><b>${q.etiket}</b></td><td>${kac(q.r.ad)}</td><td>${q.r.boy} × ${q.r.en} × ${sayi(q.r.kal)}</td><td>${q.adet}</td></tr>`).join('')}</tbody></table>`;
// Takılırken çekmece öne çekilir ve parçaları biraz ayrılır; kapalı kutuda numaralar üst üste biner
function cekmeceKay(k, parcalar) {
  const g = new Map(), ad = e => `${e.s.kol ?? ''}|${e.s.grup}`; for (const { e } of parcalar) (g.get(ad(e)) || g.set(ad(e), []).get(ad(e))).push(e);
  return e => { const l = g.get(ad(e)), c = [0, 1, 2].map(i => l.reduce((t, q) => t + q.d[i], 0) / l.length), b = k.kollar?.find(q => q.no === e.s.kol)?.yer?.b || 0, u = (k.gruplar[e.s.grup]?.derin || 400) * 0.6; return [e.d[0] - c[0] + Math.sin(b) * u, e.d[1] - c[1], e.d[2] - c[2] + Math.cos(b) * u]; };
}
export function adimResmi(p, k, l, j) { const kay = SIRA[l[j].i] === 'Çekmeceler' && cekmeceKay(k, l[j].parcalar); return resim(p, k, l.slice(0, j + 1).flatMap((q, i) => q.parcalar.map(a => ({ e: a.e, ...(kay && i === j && { d: kay(a.e) }), s: a.e.s, yeni: i === j, yazi: i === j ? yazisi(a) : '' }))), 0, `${j + 1}. adım çizimi`, [178, 86]); }
export const ayrikResim = (p, k, l) => resim(p, k, l.flatMap(q => q.parcalar.map(a => ({ e: a.e, s: a.e.s, yeni: false, yazi: yazisi(a) }))), 1, 'Parçaları ayrılmış görünüş', [184, 165]);
// Siparişin bir kaleminin föyü. Müşteri bilgisi yazılmaz
export function montajHtml(N, no, kalem) {
  const q = N.kalemler[kalem], p = q.tasarim, k = N.kurulu[kalem], l = adimlar(p, N, kalem), adet = Number(q.adet) || 1, kat = l.some(a => a.parcalar.some(b => b.parca.length > 1));
  return `<section class="mf"><header><b>${kac(FIRMA.tam)}</b><span>${kac(no)}, ${kalem + 1}. kalem</span></header>
  <h1>Montaj föyü: ${kac(tipAdi(p))}, ${kac(olcu(p))}</h1>
  <p>Sıra öneridir; parçanın türüne göre çıkarılmıştır, atölye kendi yöntemine göre değiştirebilir. Numaralar etiketlerle, kesim listesiyle ve plaka dosyasıyla aynıdır.${adet > 1 ? ` Föy bir mobilya içindir, ${adet} adet yapılacak.` : ''}</p>
  ${/[A-Z]/.test(N.parcalar.filter(a => a.kalem === kalem).map(a => a.harf).join('')) ? '<p>Harf, ölçüsü aynı ama deliği ya da deseni farklı parçaları ayırır (7A, 7B).</p>' : ''}
  <figure class="mf-genel">${ayrikResim(p, k, l)}<figcaption>Parçaları ayrılmış görünüş</figcaption></figure>
  ${p.kosede ? `<h2>Köşede birleştirme sırası</h2><ol>${birlesmeSirasi(p).map(t => `<li>${kac(t)}</li>`).join('')}</ol>` : ''}
  ${l.map((a, j) => `<section class="mf-adim"><h2>${a.no}. adım: ${a.ad}</h2>${a.parcalar.length ? `<div class="mf-cizim">${adimResmi(p, k, l, j)}</div>` : `<p>${kac(a.yazi)}</p>`}
    ${a.satirlar.length ? parcaTablosu(a.satirlar) : ''}
    ${a.hazir.length ? `<p><b>Hazır gelen:</b> ${a.hazir.map(([b, n]) => `${kac(b)}, ${n} adet`).join('; ')}</p>` : ''}
    ${a.donanim.length ? `<p><b>Donanım:</b> ${a.donanim.map(d => `${kac(d.ad)}${d.olcu ? ` ${kac(d.olcu)}` : ''}, ${d.adet} adet`).join('; ')}</p>` : ''}</section>`).join('')}
  <p>${kat ? 'Artı ile yazılan iki numara (ör. 3+4) üst üste yapıştırılan iki kattır; montajdan önce birleştirilir. ' : ''}Gövdeyi birleştiren vida, kavela ve tutkal listede yoktur; atölyenin yöntemine göre seçilir.</p></section>`;
}
