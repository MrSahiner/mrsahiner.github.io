// Serbest tasarım düzenleyicisi: masa için üstten, dolap için önden çizim (SVG) ve kontroller
import { kenarHtml, kenarOlcuYaz } from './tabla-kenar.js';
import { modulKapasite, satir, nasil } from './kapasite.js';
import { MALZEME, MALZEME_GRUP } from './ayar.js';
import { kur, fiyat, tl, cm, ACILIM, KAPAK_TEK, CAM_RAF_KURAL, donanimAdedi, cekmeceYuzeyi, kalemHtml, desenSigdir } from './mobilya.js';
import { serbestSecim, modulSecim, ayakYerlestir, ayakBicimSec } from './fark.js';
import { yuzDugme, gecmisHtml } from './tasarim.js';
import { kulpAyari } from './kulp.js';
import { kesonHtml, kesonDegisti, kesonTikla } from './keson.js';
import * as S from './serbest-model.js';
import * as B from './birlesik.js';
import * as K from './kenar.js';
import { ayakR, govdeMi, kopyaAyak } from './ayak.js';
import { ayakCizer } from './ayak-cizer.js';
import { kavisCizer } from './kavis-cizer.js';
import { uc, yaziYeri } from './aralik.js';

const kac = s => String(s).replace(/[&"<]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c]);
const yuv = v => Math.round(v / 10) * 10, yuv1 = v => Math.round(v), sikistir = (v, [a, b]) => Math.min(b, Math.max(a, v));
const TUR = ['Açık', 'Kapaklı', 'Çekmeceli'];
// Parça rafı düğmelerinin resimleri (24 × 24)
const SIMGE = { dolap: 'M4 3h16v18H4zM12 3v18M10 11v3M14 11v3', cekmece: 'M4 3h16v18H4zM4 9h16M4 15h16M10 6h4M10 12h4M10 18h4', raf: 'M4 3v18M20 3v18M4 3h16M4 9h16M4 15h16M4 21h16', aski: 'M4 3h16v18H4zM4 7h16M9 7v2l-3 4h6l-3-4M15 7v2l-3 4h6l-3-4', kutu: 'M4 4h4M11 4h3M17 4h3v4M20 11v3M20 17v3h-4M13 20h-3M7 20H4v-4M4 13v-3', coklu: 'M3 3h10v10H3zM11 11h10v10H11zM6 8l2 2 3-4' };
const rafDugme = (k, ad, v) => `<button type="button" data-${k}="${v}"${k === 'cz' ? ' aria-pressed="false"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIMGE[v]}"/></svg><span>${ad}</span></button>`;

// d: { p (al/ver), kaydet(alan), hafif(), hepsi(), geri(), gecmisVar(), secim, renk, SEC }
import { kabloHtml, kabloDegisti, kabloTikla, delikTutamak, delikSec } from './ekform.js';
import { delikTasi, delikSayisi } from './ekler.js';
import { ISIK } from './ayar.js';
import { SASIRT_HTML } from './renk.js';

export function serbestKur(svg, form, d) {
  let sec = null, bak = null, surukle = null, uyari = '', not = '', engel = '', detay = false, olcekIlk = null;
  // gorus: kullanıcının yakınlaştırdığı görünüm { s, cx, cy } (boşsa kendiliğinden sığar), hayalet: henüz konmamış modül veya kutu, taslak: klavyeyle çizilen kutu
  let gorus = null, sigan = 1, hayalet = null, taslak = null, arac = '', tasi = null, kistir = null, hizali = false, acik = null, dik = true, cekiyor = false; const parmak = new Map(), etiket = new Map(), kap = svg.parentElement;
  kap.insertAdjacentHTML('beforeend', `<div class="ciz-yakin" role="group" aria-label="Yakınlaştırma"><button type="button" data-yakin="-1" aria-label="Uzaklaştır">−</button><button type="button" data-yakin="0">Sığdır</button><button type="button" data-yakin="1" aria-label="Yakınlaştır">+</button></div>
    <div class="ciz-raf" role="group" aria-label="Parça rafı. Parçayı çizime sürükleyin ya da dokunun.">${Object.entries(S.PARCA).map(([v, q]) => rafDugme('parca', q.ad, v)).join('')}${rafDugme('cz', 'Kutu çiz', 'kutu')}${rafDugme('cz', 'Çoklu seç', 'coklu')}</div>
    <input class="ciz-olc" type="number" inputmode="decimal" step="0.1" min="0" hidden>`);
  const giris = kap.querySelector('.ciz-olc'), raf = kap.querySelector('.ciz-raf');
  // Çizimin üstündeki modül işlemleri
  const aracDugme = (v, ad, yol) => `<button type="button" data-arac="${v}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${yol}"/></svg><span>${ad}</span></button>`;
  kap.insertAdjacentHTML('beforeend', `<div class="ciz-arac" role="group" aria-label="Modül işlemleri">${aracDugme('ekle', 'Modül ekle', 'M12 5v14M5 12h14')}${aracDugme('kopya', 'Kopyala', 'M9 9h11v11H9zM5 15H4V4h11v1')}${aracDugme('sil', 'Sil', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')}</div>`);
  const cubuk = kap.lastElementChild;
  // Seçili modüller. Birden çoksa sec.l sıraları tutar, sec.i son dokunulandır
  // Birleşik gövdenin bir kısmına dokununca bütün gövde seçilir, sec.i dokunulan kısımdır
  const govde = i => B.govdeL(d.p.moduller, i), secL = () => sec?.t === 'modul' ? sec.l || govde(sec.i) : [], secYap = q => { const l = [...new Set(q.flatMap(govde))], i = q.at(-1); sec = q.length ? { t: 'modul', i, ...(l.length > govde(i).length && { l }) } : null; }, tekMi = () => sec?.t === 'modul' && !sec.l;
  const yapisma = () => sikistir(12 * (bak?.s || 5), [8, 90]); // yapışma uzaklığı ekranda hep aynı kalır, yakınlaşınca ince ayar yapılır
  const ayakC = ayakCizer(form, { get p() { return d.p; }, kaydet: a => kayit(a), hafif: d.hafif, hepsi() { S.ayaklariSigdir(d.p); d.hepsi(); } });
  const esler = m => d.p.moduller.filter(q => q !== m && q.y === m.y && q.h === m.h && !q.birlik && !S.egik(q)); // kavisin birlikte verilebileceği modüller
  const kavisC = kavisCizer(form, { al() { const m = tekMi() && d.p.moduller?.[sec.i]; return m ? { hedef: m, bilgi: kur(d.p).kavis?.find(q => q.i === sec.i), derin: m.d, alt: m.y + S.ayakPay(d.p, m), ust: m.y + m.h, olmaz: m.birlik ? 'Birleşik gövdede yan panel kavisli yapılmıyor.' : S.egik(m) ? 'Üstü eğimli modülde yan panel kavisli yapılmıyor.' : '' } : null; }, kaydet: a => kayit(a), hafif: d.hafif, hepsi: d.hepsi,
    hepsine: () => { const m = d.p.moduller[sec.i], n = esler(m).filter(q => JSON.stringify(q.yanKavis) !== JSON.stringify(m.yanKavis)).length; return n ? `Aynı boydaki ${n} modüle de uygula` : ''; }, yay: () => islem(q => { const m = q.moduller[sec.i]; for (const n of esler(m)) n.yanKavis = structuredClone(m.yanKavis); }) });
  const kayit = alan => { menuKapat(); uyari = not = ''; d.kaydet(alan); };
  const masaMi = () => d.p.tip === 'smasa';
  // Düğmeyle yapılan işlem: f neden metni döndürürse gösterilir; bir şey değişmediyse geçmişe boş adım yazılmaz
  function islem(f) { uyari = not = ''; const e = structuredClone(d.p), r = f(d.p); if (typeof r === 'string' && r) uyari = r; if (JSON.stringify(e) !== JSON.stringify(d.p)) d.kaydet('', e); d.yeniAdim(); d.hepsi(); }

  // --- Değişiklik denemesi: kural dışıysa eskisi kalır ---
  function kose(n) { // köşe listesini dene; olmazsa nedeni yazar
    const neden = S.tablaNeden(n); if (neden && (S.kesisiyor(n) || !S.tablaNeden(d.p.kose))) { uyari = neden; return false; }
    d.p.kose = n; return true;
  }
  // --- Masa kenarı: boyu, kavisi ---
  const kenarSec = () => masaMi() && sec?.t === 'kenar' ? sec.i : -1, sira = l => l.map(i => i + 1 + '.').join(', ').replace(/, ([^,]*)$/, ' ve $1'), ucu = (i, uc) => K.kenarUc(d.p.kose, i, uc, d.p.simetri), ekleT = i => kenarSec() === i ? 0.25 : 0.5;
  const oynarL = i => [...K.oynayan(d.p.kose, i, sec?.uc, d.p.simetri, dik).keys()].sort((a, b) => a - b), ucYazi = i => { const l = oynarL(i), m = d.p.kose.length, q = [i, (i + 1) % m].filter(k => !l.includes(k)); return `${sira(l)} köşe oynar${q.length ? `, ${sira(q)} köşe yerinde kalır` : ''}`; };
  function kenarYaz(i, v) { // yazılan kenar boyu
    const q = K.kenarBoyu(d.p.kose, i, v, sec?.uc, d.p.simetri, dik); if (typeof q === 'string') return void (uyari = q); const m = d.p.kose.length, yer = [i, (i + 1) % m].filter(k => !q.oynar.includes(k));
    if (kose(q.kose)) not = `${i + 1}. kenar ${cm(v)} cm oldu. ${sira(q.oynar)} köşe kaydı${yer.length ? `, ${sira(yer)} köşe yerinde kaldı` : ''}.`; else uyari += ' Kenar değişmedi.';
  }
  // --- Köşe açısı: dönen kenar seçilir, öbür ucundaki köşe oynar ---
  const donI = i => K.donen(d.p.kose, i, sec?.don, d.p.simetri), kolAd = i => { const n = d.p.kose, [a, b] = [n[(i + n.length - 1) % n.length], n[(i + 1) % n.length]], x = b.x - a.x, y = b.y - a.y, yan = Math.abs(x) >= Math.abs(y) * 0.2; return (yan ? x : y) >= 0 ? yan ? ['Soldaki', 'Sağdaki'] : ['Üstteki', 'Alttaki'] : yan ? ['Sağdaki', 'Soldaki'] : ['Alttaki', 'Üstteki']; }; // [önceki kenar, sonraki kenar]
  const donYazi = i => { const D = donI(i), l = [...D.oynar.keys()].sort((a, b) => a - b); return D.uc ? `${sira(D.kenar.toSorted((a, b) => a - b))} kenar döner, ${sira(l)} köşe oynar` : 'Simetri açıkken bu köşenin iki kenarı da dönemez, simetriyi kapatın'; };
  function aciYaz(i, v) { // v: derecenin onda biri
    const e = K.koseAci(d.p.kose, i); if (Math.abs(e * 10 - v) < 0.05) return; const q = K.koseAciYaz(d.p.kose, i, v / 10, sec?.don, d.p.simetri); if (typeof q === 'string') return void (uyari = q + ' Açı değişmedi.');
    if (kose(q.kose)) not = `${i + 1}. köşenin açısı ${K.aciYazi(v / 10)} oldu. ${sira(q.oynar)} köşe kaydı, dönen kenarın boyu aynı kaldı.`; else uyari += ' Açı değişmedi.';
  }
  const asti = (v, c) => v > c && !(cekiyor && v < c + 10); // sürgünün son adımı sınırı 1 cm’den az aşabilir, neden yazılmaz
  function kavisDene(i, h) { // h: artı dışa, eksi içe. Yarım daireyi aşan kavis sınırda durur, neden yazar
    const c = K.kavisEnCok(d.p.kose, i), y = Math.sign(h) * Math.min(Math.abs(h), c); if (!kose(K.kavisYaz(d.p.kose, i, y, d.p.simetri))) return false; if (h && sec?.t === 'kenar') sec.yon = Math.sign(h); // sürgü sıfırdan geçince yön unutulmasın
    if (asti(Math.abs(h), c)) uyari = `Bu kenarın kavisi en çok ${cm(c)} cm olabilir, kenarın yarısı (yarım daire).`; return true;
  }
  function kavisSec(i, yon) { // düğme: 0 düz, 1 dışa, -1 içe
    const k = d.p.kose[i].kav || 0, c = K.kenarBilgi(d.p.kose, i).c; if (!yon) return void kavisDene(i, 0); if (Math.sign(k) === yon) return; let n = '';
    for (const h of [Math.abs(k), ...[0.12, 0.06, 0.03].map(t => Math.max(10, yuv(c * t)))]) if (h) { uyari = ''; if (kavisDene(i, yon * h)) return; n ||= uyari; } uyari = n;
  }
  function kavisTasi(i, x, y, ek = 0) { const k = K.kenarBilgi(d.p.kose, i), h = (x - k.ox) * k.nx + (y - k.oy) * k.ny + ek; return kavisDene(i, Math.abs(h) < 8 * bak.s ? 0 : yuv(h)); } // düze yakınken düzleşir
  function koseYuvarla(i, v) {
    const n = structuredClone(d.p.kose), j = es(n, i), m = n.length, c = Math.min(1000, K.koseEnCok(n, i)), az = Math.floor(Math.min(K.kenarBilgi(n, (i + m - 1) % m).boy, K.kenarBilgi(n, i).boy) / 2); v = Math.max(0, v);
    n[i].r = v >= c ? 1000 : v; if (j >= 0) n[j].r = n[i].r; if (!kose(n)) return; if (asti(v, c)) uyari = `Bu köşe en çok ${cm(c)} cm yuvarlanabilir, uzun kenarının yarısı.`; else if (v > az + 9) not = `Kısa kenarda yuvarlama ${cm(az)} cm’de durur, kenarın yarısı.`;
  }
  const koseR = i => Math.min(d.p.kose[i].r, 1000, K.koseEnCok(d.p.kose, i));
  const es = (l, i) => d.p.simetri && Math.abs(l[i].x) > 5 ? K.esKose(l, i) : -1;
  function koseAday(i, x, y) {
    const n = structuredClone(d.p.kose), j = es(n, i), orta = d.p.simetri && Math.abs(n[i].x) <= 5; n[i].x = orta ? 0 : yuv(x); n[i].y = yuv(y);
    if (j >= 0) { n[j].x = -n[i].x; n[j].y = n[i].y; } return n;
  }
  const koseTasi = (i, x, y) => kose(koseAday(i, x, y));
  function ayakTasi(i, x, y) { const l = d.p.ayaklar, j = es(l, i); l[i] = { x: yuv(x), y: yuv(y) }; if (j >= 0) l[j] = { x: -l[i].x, y: l[i].y }; return true; }
  // Bir modül büyüyüp küçülünce ona bitişik komşular birlikte kayar
  function komsuKaydir(y, i, e, m) {
    const D = (a, b) => Math.min(a.y + Math.max(a.h, a.h2), b.y + Math.max(b.h, b.h2)) - Math.max(a.y, b.y) > 1, Y = (a, b) => Math.min(a.x + a.g, b.x + b.g) - Math.max(a.x, b.x) > 1;
    const sag = e.x + e.g, sol = e.x, us = S.ust(e), dR = m.x + m.g - sag, dL = m.x - sol, dU = S.ust(m) - us, l = y.filter((_, j) => j !== i);
    if (dR && l.some(n => Math.abs(n.x - sag) < 3 && D(n, e))) l.filter(n => n.x >= sag - 3).forEach(n => n.x += dR);
    if (dL && l.some(n => Math.abs(n.x + n.g - sol) < 3 && D(n, e))) l.filter(n => n.x + n.g <= sol + 3).forEach(n => n.x += dL);
    if (dU) { const k = new Set(l.filter(n => Math.abs(n.y - us) < 3 && Y(n, e))); for (let b = -1; b !== k.size;) { b = k.size; for (const a of [...k]) for (const n of l) if (Math.abs(n.y - S.ust(a)) < 3 && Y(n, a)) k.add(n); } k.forEach(n => n.y += dU); }
  }
  // Birleşik gövdede derinlik ortaktır, üstü aynı hizada olan kısımlar birlikte uzar
  function govdeUydur(y, i, e, m) {
    const dU = S.ust(m) - S.ust(e) - (m.y - e.y); for (const k of govde(i)) { if (k === i) continue; const n = y[k]; n.d = m.d; if (!dU || Math.abs(S.ust(d.p.moduller[k]) - S.ust(e)) > 0.5) continue; n.h += dU; n.h2 += dU; if (n.h < S.enazBoy(d.p, n)) return 'Gövdenin yanındaki kısmı daha kısa olamaz.'; n.raf = [...n.raf]; S.raflariAyir(d.p, n); } return '';
  }
  function modulYaz(i, o) { // ölçü sınırları ve çakışma
    const l = d.p.moduller, m = { ...l[i], ...o }, L = S.SINIR, enaz = S.ayakPay(d.p, m) + 36 + (m.raf.length + 1) * L.bolme, olcu = 'g' in o || 'h' in o || 'h2' in o;
    m.g = sikistir(yuv1(m.g), [B.enazG(m), L.mg[1]]); m.d = sikistir(yuv1(m.d), L.md); m.y = Math.max(0, yuv1(m.y)); m.x = yuv1(m.x);
    m.h = sikistir(yuv1(m.h), [Math.max(L.mh[0], enaz), L.mh[1]]); m.h2 = sikistir(yuv1(m.h2), [Math.max(L.mh[0], enaz), L.mh[1]]);
    m.raf = [...m.raf]; S.raflariAyir(d.p, m); // alçalan modülde raflar üst üste binmesin
    if (Math.abs(m.h - m.h2) > m.g * 1.2) { if (olcu) uyari = 'Eğim çok dik oldu. İki kenarın boyunu birbirine yaklaştırın ya da modülü genişletin.'; return false; } // en dik eğim ~50°
    let neden = '';
    for (const it of olcu ? [true, false] : [false]) {
      const y = l.map((q, k) => k === i ? m : { ...q }); if (it) komsuKaydir(y, i, l[i], m); const kisa = m.birlik && govdeUydur(y, i, l[i], m); const p = { ...d.p, moduller: y }, g = Math.max(...y.map(q => q.x + q.g)) - Math.min(...y.map(q => q.x));
      if (kisa) neden ||= kisa; else if (m.birlik && !B.bagli(p)) neden ||= 'Bu ölçüde gövdenin kısımları birbirinden kopar. Önce paneli geri koyun.'; else if (g > L.g) neden ||= `Toplam genişlik ${cm(L.g)} cm’yi geçemez.`; else if (Math.max(...y.map(S.ust)) > L.y) neden ||= `Toplam yükseklik ${cm(L.y)} cm’yi geçemez.`; else if (y.some(q => q.y < 0 || S.cakisiyor(p, q))) neden ||= 'Bu ölçüde modül yanındakine veya üstündekine çarpıyor. Önce onu kaydırın.';
      else { d.p.moduller = y; return true; }
    }
    engel = neden; if (olcu) uyari = neden; return false;
  }
  const boyYenile = (i, m) => modulYaz(i, { h: m.h, h2: m.h2 });
  // Fiyat farkı önizlemesi: gerçek seçim kodu kopya üstünde çalışır, uyarılar geri alınır
  function onizle(q, alan, v) {
    if (alan === 'ayakbicim') return ayakBicimSec(q, v);
    if (['kapakYuz', 'camRaf', 'arkaliksiz', 'led'].includes(alan)) return q.moduller?.[sec?.i] && modulSecim(q.moduller[sec.i], alan, v);
    const asil = d.p, u = uyari, e = engel; d.p = q;
    try { serbestSecim(q, alan, v, boyYenile); } finally { d.p = asil; uyari = u; engel = e; }
  }
  function yasla(i, x, y) { // komşu kenarlara yapış
    const l = d.p.moduller, m = l[i], [a, b, yx, yy] = S.yapis(l.filter((_, k) => k !== i), { g: m.g, H: Math.max(m.h, m.h2), egik: S.egik(m) }, x, y, yapisma()), X = yx ? a : yuv(x), Y = yy ? b : yuv(y);
    if (modulYaz(i, { x: X, y: Y })) { engel = ''; return true; }
    carpti(); return yanas(i, X, Math.max(0, Y), x, Math.max(0, y));
  }
  const carpti = () => { uyari = engel.startsWith('Toplam') ? engel : 'Buraya sığmıyor, yanındaki modüle çarpıyor.'; };
  // Engellenen sürüklemede modül, işaretçiye (x, y) en yakın geçerli yere kayar: yalnız bir yönde ilerler ya da engelin kenarına dayanır
  function yanas(i, X, Y, x, y) {
    const l = d.p.moduller, m = l[i], H = Math.max(m.h, m.h2), o = l.filter(n => n !== m), L = S.SINIR;
    const xs = new Set([m.x, X, ...o.flatMap(n => [n.x - m.g, n.x + n.g])]), ys = new Set([m.y, Y, 0, L.y - H, ...o.flatMap(n => [n.y - H, S.ust(n)])]);
    if (o.length) xs.add(Math.min(...o.map(n => n.x)) + L.g - m.g).add(Math.max(...o.map(n => n.x + n.g)) - L.g);
    const uzak = q => Math.hypot(q.x - x, q.y - y), aday = [...xs].flatMap(a => [...ys].filter(b => b >= 0).map(b => ({ x: a, y: b }))).sort((a, b) => uzak(a) - uzak(b));
    for (const q of aday) { if (q.x === m.x && q.y === m.y) return false; if (modulYaz(i, q)) return true; }
    return false;
  }

  // Seçili modülleri birlikte taşır. ilk: başlangıç yerleri [{ k, x, y }]
  function grupTasi(ilk, dx, dy, yapisik) {
    const l = d.p.moduller, ids = new Set(ilk.map(q => q.k)), o = l.filter((_, k) => !ids.has(k)), x0 = Math.min(...ilk.map(q => q.x)), y0 = Math.min(...ilk.map(q => q.y)), x1 = Math.max(...ilk.map(q => q.x + l[q.k].g)), t = Math.max(...ilk.map(q => q.y + Math.max(l[q.k].h, l[q.k].h2)));
    let X = x0 + yuv1(dx), Y = Math.max(0, y0 + yuv1(dy)); if (yapisik) { const [a, b, yx, yy] = S.yapis(o, { g: x1 - x0, H: t - y0 }, x0 + dx, y0 + dy, yapisma()); X = yx ? a : yuv(x0 + dx); Y = Math.max(0, yy ? b : yuv(y0 + dy)); }
    const s0 = ilk[0], sx = l[s0.k].x - s0.x + x0, sy = l[s0.k].y - s0.y + y0; engel = '';
    for (const [a, b] of [[X, Y], [X, sy], [sx, Y]]) { const y = l.map((m, k) => { const q = ilk.find(q => q.k === k); return q ? { ...m, x: q.x + a - x0, y: q.y + b - y0 } : m; }), n = S.yerNeden(d.p, y); if (!n) { d.p.moduller = y; if (engel) uyari = engel; return !engel; } engel ||= n; }
    uyari = engel; return false;
  }

  // --- Sürükleme aralığı: gidilebilecek uçlar. Aynı deneme işlevleri kopya üstünde çalışır, tasarım ve yazılar değişmez ---
  // iz: { t, i, e: { eksen: { o: bulunduğu yer, a: eksi uç, b: artı uç } } }; yerler { v: mm, x, y }, gidilemeyen uç null
  const ARALIK = ['sol', 'sag', 'ust', 'ustsol', 'ustsag', 'altkenar', 'raf', 'kose', 'kavis']; let iz = null, izSure = 0, izBekle = 0, izDolu = [], izYarim = {}, izSon = {}, tutYer = [];
  function kopyada(f, kose = d.p.kose) {
    const e = [d.p, uyari, not, engel, sec]; sec = sec && { ...sec }; d.p = { ...d.p, ...(kose && { kose: structuredClone(kose) }), ...(d.p.moduller && { moduller: structuredClone(d.p.moduller) }) };
    try { return f(); } finally { [d.p, uyari, not, engel, sec] = e; }
  }
  function izYer(t, i) { // tutamağın şimdiki yeri ve gösterdiği değer
    if (t === 'kose') { const k = d.p.kose[i]; return { v: 0, x: k.x, y: k.y }; } if (t === 'kavis') { const k = K.kenarBilgi(d.p.kose, i), [x, y] = k.nokta(0.5); return { v: k.h, x, y }; }
    const m = d.p.moduller[sec.i], Y = v => -(m.y + v), e = t === 'ustsol' ? 0.12 : 0.88;
    if (t === 'raf') { const b = S.bolmeler(d.p, m)[i]; return { v: b.h, x: m.x + m.g / 2, y: Y(b.y + b.h + 9) }; } if (t === 'altkenar') return { v: Math.max(m.h, m.h2), x: m.x + m.g / 2, y: -m.y };
    if (t === 'sol' || t === 'sag') return { v: m.g, x: t === 'sol' ? m.x : m.x + m.g, y: Y(Math.min(m.h, m.h2) / 2) };
    return t === 'ust' ? { v: m.h, x: m.x + m.g / 2, y: Y(m.h) } : { v: t === 'ustsol' ? m.h : m.h2, x: m.x + e * m.g, y: Y(m.h + (m.h2 - m.h) * e) };
  }
  const izUc = (t, i, yon, eksen, kose) => kopyada(() => { // yon: çizimde -1 sola veya yukarı, 1 sağa veya aşağı (kavis: -1 içe, 1 dışa)
    const o = izYer(t, i), L = S.SINIR, son = q => q && (Math.abs(q.v - o.v) > 0.5 || Math.hypot(q.x - o.x, q.y - o.y) > 0.5) ? q : null;
    if (t === 'kose') { if (eksen === 'x' && d.p.simetri && Math.abs(o.x) <= 5) return null; const yer = k => eksen === 'x' ? [i, o.x + yon * 10 * k, o.y] : [i, o.x, o.y + yon * 10 * k]; return son(uc(k => { if (!koseTasi(...yer(k))) return null; const q = izYer(t, i); return { ...q, v: q[eksen] }; }, 300, 5, k => { const n = koseAday(...yer(k)); return !K.kesisiyor(n) && es(n, i) === es(d.p.kose, i) && !(d.p.simetri && Math.abs(n[i].x) <= 5); } /* simetri eşi değişen adım atlanmaz */)); }
    if (t === 'kavis') { const k = K.kenarBilgi(d.p.kose, i), c = K.kavisEnCok(d.p.kose, i), h0 = yuv(k.h); return son(uc(n => { const h = h0 + yon * 10 * n; return kavisTasi(i, k.ox + k.nx * h, k.oy + k.ny * h) && izYer(t, i); }, Math.ceil((c - yon * h0) / 10), 8)); }
    const mi = sec.i, m = structuredClone(d.p.moduller[mi]);
    if (t === 'raf') { rafTasi(mi, i, m, -yon * 1e5); return son(izYer(t, i)); }
    if (t === 'altkenar') {
      const l = d.p.moduller, bos = S.altBosluk(d.p, mi)[i], tepe = m.y + o.v, x = bos ? bos.x + bos.g / 2 : o.x, kol = yon > 0 && bos && !bos.tam;
      const dene = n => { const r = S.altKenar(d.p, mi, bos, kol ? bos.alt : altYapis(l, m, m.y - yon * 10 * n)); if (r.kapandi || r.moduller === l && r.neden) return null; const y = r.moduller[r.sec].y; return { v: tepe - y, x, y: -y }; };
      return son(kol ? dene(1) : uc(dene, Math.ceil((yon > 0 ? m.y : o.v) / 10) + 10)); // kol en az payı aşınca doğrudan iner
    }
    const en = (t === 'sol' || t === 'sag' ? yon === (t === 'sag' ? 1 : -1) ? L.mg[1] - m.g : m.g : yon < 0 ? L.mh[1] - o.v : o.v) / 10 + 6, yatay = t === 'sol' || t === 'sag';
    return son(uc(n => { const e = d.p.moduller, r = kenar(t, mi, m, yatay ? yon * 10 * n : 0, yatay ? 0 : yon * 10 * n); return r === false || typeof r === 'string' && d.p.moduller === e ? null : izYer(t, i); }, en));
  }, kose);
  function izEksen(t, i, eksen) {
    const o = izYer(t, i); if (t === 'altkenar') { const b = S.altBosluk(d.p, sec.i)[i]; if (b) o.x = b.x + b.g / 2; }
    return { o, a: izUc(t, i, -1, eksen), b: izUc(t, i, 1, eksen) };
  }
  const izImza = () => JSON.stringify([bak.s, d.p.simetri, d.p.ayak, d.p.kose || d.p.moduller, sec?.i]);
  function izBul(t, i) { const k = t + i + izImza(); if (izSon.k !== k) izSon = { k, q: { t, i, e: t === 'kose' ? { x: izEksen(t, i, 'x'), y: izEksen(t, i, 'y') } : { x: izEksen(t, i) } } }; return { ...izSon.q, e: { ...izSon.q.e }, k: izImza() }; }
  function izBasla(t, i) { // sürükleme başında bir kez
    clearTimeout(izSure); iz = null; if (!ARALIK.includes(t)) return; if (masaMi()) { iz = { t, i, e: {} }; izYarim = {}; izAdim(); } else iz = izBul(t, i);
    const r = svg.getBoundingClientRect(); izDolu = [...kap.children].flatMap(e => { const b = e === svg || e.matches('.ipucu') ? 0 : e.getBoundingClientRect(); return b && b.width ? [[b.left - r.left, b.right - r.left, b.top - r.top, b.bottom - r.top, 10]] : []; }); izTaze();
  }
  // Masada her denetim pahalıdır: her seferinde tek yön hesaplanır, kalanı araya kare girerek gelir. Köşe öbür eksende de kayınca eskiyen aralık yenilenir, o ana kadar hesaplandığı yerde durur
  const izEski = () => { const { x, y } = iz.e; if (!x) return 'x'; if (iz.t === 'kavis') return ''; const q = d.p.kose[iz.i], l = [...(!y || y.o.x !== q.x ? ['y'] : []), ...(x.o.y !== q.y ? ['x'] : [])]; return l.find(n => n !== izYarim.son) || l[0] || ''; };
  function izAdim() {
    const Y = izYarim; if (!Y.n) { const n = izEski(); if (n) Object.assign(Y, { n, kose: d.p.kose, o: izYer(iz.t, iz.i), a: izUc(iz.t, iz.i, -1, n) }); return; }
    iz.e[Y.n] = { o: Y.o, a: Y.a, b: izUc(iz.t, iz.i, 1, Y.n, Y.kose) }; izYarim = { son: Y.n }; izYaz();
  }
  function izTaze() { if (!izBekle && iz && masaMi() && (izYarim.n || izEski())) izBekle = setTimeout(() => { izBekle = 0; if (!iz || !surukle || surukle.t !== iz.t) return; izAdim(); izTaze(); }, izYarim.n || iz.t === 'kose' && !iz.e.y ? 8 : 40); }
  const izSil = () => { clearTimeout(izSure); iz = null; izYaz(); };
  function izYazi(q, eksen) { if (iz.t === 'kavis') return Math.round(q.v) ? `${q.v > 0 ? 'dışa' : 'içe'} ${cm(Math.round(Math.abs(q.v)))} cm` : 'düz'; return iz.t === 'kose' ? `${cm(Math.round(Math.abs(q[eksen] - d.p.kose[iz.i][eksen])))} cm daha` : `${cm(Math.round(q.v))} cm`; }
  function izYaz() {
    const g = svg.querySelector('.aralik'); if (!g) return; if (!iz || !bak) { g.textContent = ''; return; }
    const s = bak.s, P = q => ({ x: (q.x - bak.x) / s, y: (q.y - bak.y) / s }), dolu = [...izDolu, ...tutYer.map(([x, y]) => { const q = P({ x, y }); return [q.x - 15, q.x + 15, q.y - 15, q.y + 15, 3]; }), ...[...etiket.values()].map(q => { const u = P(q); return [u.x - q.w / 2 - 2, u.x + q.w / 2 + 2, u.y - 14, u.y + 14, 100]; })]; let h = '', y = '';
    for (const [eksen, { o, a, b }] of Object.entries(iz.e)) {
      if (!a && !b) continue; const A = a || o, B = b || o, L = Math.hypot(B.x - A.x, B.y - A.y) || 1, ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, k = 7 * s; h += `<path class="serit" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>`;
      for (const [q, z] of [[a, -1], [b, 1]]) if (q) { h += `<path d="M${q.x - uy * k} ${q.y + ux * k}L${q.x + uy * k} ${q.y - ux * k}"/>`; const t = izYazi(q, eksen), w = t.length * 7.6 + 6, n = yaziYeri(P(q), [ux * z, uy * z], w, dolu, bak.w / s, bak.h / s); y += `<text class="orta vurgu" data-uc="${eksen}${z}" data-v="${q.v}" data-x="${q.x}" data-y="${q.y}" ${n ? `x="${bak.x + n[0] * s}" y="${bak.y + (n[1] + 5) * s}"` : 'display="none"'} font-size="${13 * s}">${t}</text>`; }
    }
    g.innerHTML = h + y;
  }
  function izMetin({ t, i, e }) { // ekran okuyucu için
    const c = v => cm(Math.round(Math.abs(v))); if (t === 'kose') { const q = d.p.kose[i], l = [['x', 'a', 'sola'], ['x', 'b', 'sağa'], ['y', 'a', 'yukarı'], ['y', 'b', 'aşağı']].flatMap(([n, u, ad]) => e[n][u] ? [`${ad} ${c(e[n][u][n] - q[n])}`] : []); return l.length ? `${l.join(', ')} santimetre gidebilir` : 'bu köşe kaymaz'; }
    const l = [e.x.o, e.x.a, e.x.b].filter(Boolean).map(q => q.v), az = Math.min(...l), cok = Math.max(...l); if (t === 'kavis') return `içe en çok ${c(Math.min(0, az))}, dışa en çok ${c(Math.max(0, cok))} santimetre`; return `${t === 'raf' ? 'altındaki bölme ' : t === 'sol' || t === 'sag' ? 'genişlik ' : 'yükseklik '}en az ${c(az)}, en çok ${c(cok)} santimetre`;
  }
  svg.addEventListener('focusin', e => { const h = e.target, { t, i } = h.dataset; if (surukle || !bak || !ARALIK.includes(t)) return; h.setAttribute('aria-label', `${h.getAttribute('aria-label').split('. Aralık: ')[0]}. Aralık: ${izMetin(izBul(t, +i))}`); });

  // --- Çizim ---
  function bakis() {
    const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return;
    let x0, x1, y0, y1; const p = d.p;
    if (masaMi()) { const b = S.sinirlar([...S.sekilYol(p.kose), ...p.kose.map(k => [k.x, k.y])]); ({ x0, x1, y0, y1 } = b); }
    else { x0 = Math.min(...p.moduller.map(m => m.x)); x1 = Math.max(...p.moduller.map(m => m.x + m.g)); y0 = -Math.max(...p.moduller.map(S.ust)); y1 = 0; const pay = Math.min(300, (S.SINIR.g - x1 + x0) / 2); x0 -= pay; x1 += pay; y0 -= Math.min(200, S.SINIR.y + y0); } // yeni modüle yer
    sigan = Math.max((x1 - x0) / (r.width - (masaMi() ? 126 : 110)), (y1 - y0) / (r.height - (masaMi() || r.height < 300 ? 100 : 150))); // mm/piksel
    const kar = gorus ? gorus.s : sigan, w = r.width * kar, h = r.height * kar, cx = gorus ? gorus.cx : (x0 + x1) / 2, cy = gorus ? gorus.cy : (y0 + y1) / 2 + (masaMi() || r.height < 300 ? -8 : 27) * kar; bak = { s: kar, w, h, x: cx - w / 2, y: cy - h / 2 };
    svg.setAttribute('viewBox', `${bak.x} ${bak.y} ${w} ${h}`);
  }
  // Yakınlaştırma: ekrandaki (px, py) noktası yerinde kalır
  function gorusYaz(s, cx, cy) {
    menuKapat();
    const [x0, x1, y0, y1] = masaMi() ? [-1400, 1400, -900, 900] : [Math.min(...d.p.moduller.map(m => m.x)) - 400, Math.max(...d.p.moduller.map(m => m.x + m.g)) + 400, -Math.max(...d.p.moduller.map(S.ust)) - 400, 200];
    gorus = { s, cx: sikistir(cx, [x0, x1]), cy: sikistir(cy, [y0, y1]) }; bakis(); ciz();
  }
  function yakinlas(k, px, py) {
    if (!bak) return; const r = svg.getBoundingClientRect(); px ??= r.width / 2; py ??= r.height / 2; const s = sikistir(bak.s / k, [sigan / 8, sigan * 2]), X = bak.x + px * bak.s, Y = bak.y + py * bak.s; gorusYaz(s, X + (r.width / 2 - px) * s, Y + (r.height / 2 - py) * s);
  }
  const sigdir = () => { menuKapat(); gorus = null; bakis(); ciz(); };
  // Dokununca değer yazılan ölçü etiketi. c ile başlayan anahtar köşe açısıdır, değeri derecenin onda biridir
  const hapYazi = (k, v, on) => on + cm(Math.round(v)) + (/^c\d/.test(k) ? '°' : '');
  function hap(k, x, y, v, ad, ic = true, on = '') {
    const t = hapYazi(k, v, on), w = t.length * 8 + 16, H = t.endsWith('°') ? 44 : 38; etiket.set(k, { x, y, v, ad, w });
    return `<g class="tut hap${ic ? ' ic' : ''}" data-t="olcu" data-i="${k}" tabindex="0" role="button" aria-label="${ad} ${cm(Math.round(v))} ${H > 38 ? 'derece' : 'santimetre'}, değiştirmek için dokunun" transform="translate(${x} ${y}) scale(${bak.s})"><rect class="alan0" x="${-Math.max(w, 44) / 2}" y="${-H / 2}" width="${Math.max(w, 44)}" height="${H}"/><rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="3"/><text y="5" font-size="14" class="orta">${t}</text></g>`;
  }
  const yazi = (x, y, t, c = '') => `<text class="${c}" x="${x}" y="${y}" font-size="${14 * bak.s}">${t}</text>`;
  function olcuCiz(x0, x1, y0, y1) {
    const s = bak.s, o = 22 * s, O = masaMi() ? 32 * s : o, k = 5 * s; // masada yan kenarın artısına binmesin
    return `<path class="olcu" d="M${x0} ${y1 + o}H${x1}M${x0} ${y1 + o - k}v${2 * k}M${x1} ${y1 + o - k}v${2 * k}M${x0 - O} ${y0}V${y1}M${x0 - O - k} ${y0}h${2 * k}M${x0 - O - k} ${y1}h${2 * k}"/>` + hap('g', (x0 + x1) / 2, y1 + o, x1 - x0, 'Toplam genişlik', false) + hap(masaMi() ? 'd' : 'y', x0 - O, (y0 + y1) / 2, y1 - y0, masaMi() ? 'Toplam derinlik' : 'Toplam yükseklik', false);
  }
  const secili = (t, i) => t === 'modul' ? secL().includes(i) : sec?.t === t && sec.i === i;
  function tut(t, i, x, y, ad, ic) { tutYer.push([x, y]); const T = t.split(' ')[0]; return `<g class="tut ${t}${secili(T, i) ? ' secili' : ''}" data-t="${T}" data-i="${i}" tabindex="0" role="button" aria-label="${ad}" transform="translate(${x} ${y}) scale(${bak.s})"><circle class="alan0" r="20"/>${ic}</g>`; }
  function ciz() {
    cubuk.hidden = masaMi(); for (const b of cubuk.querySelectorAll('[data-arac]:not([data-arac=ekle])')) b.hidden = sec?.t !== 'modul';
    if (!surukle && !hayalet || !bak) bakis(); if (!bak) return; etiket.clear(); tutYer = []; if (iz && !surukle && iz.k !== izImza()) iz = null;
    const p = d.p, s = bak.s, odak = document.activeElement?.closest?.('svg') === svg ? [document.activeElement.dataset.t, document.activeElement.dataset.i] : null; let h = '';
    const adim = 100; for (let x = Math.ceil(bak.x / adim) * adim; x < bak.x + bak.w; x += adim) h += `M${x} ${bak.y}v${bak.h}`; for (let y = Math.ceil(bak.y / adim) * adim; y < bak.y + bak.h; y += adim) h += `M${bak.x} ${y}h${bak.w}`;
    h = `<path class="izgara" d="${h}"/>`; const ARA = '<g class="aralik" aria-hidden="true"></g>'; // tutamakların ve etiketlerin altında kalır
    if (masaMi()) {
      const yol = S.sekilYol(p.kose), b = S.sinirlar(yol);
      h += `<path class="tabla" d="M${yol.map(q => q.map(Math.round).join(' ')).join('L')}Z"/><path class="kontrol" d="M${p.kose.map(k => k.x + ' ' + k.y).join('L')}Z"/>` + ARA + olcuCiz(b.x0, b.x1, b.y0, b.y1);
      const ks = kenarSec(), ko = sec?.t === 'kose' ? sec.i : -1, m = p.kose.length, oy = ks >= 0 ? K.oynayan(p.kose, ks, sec.uc, p.simetri, dik) : ko >= 0 ? donI(ko).oynar : new Map(), don = ko >= 0 ? donI(ko).kenar : [], yazilar = [], dolu = [], sira = [];
      // Etiketler üst üste binmesin: önce seçilininki yerleşir, öbürü kenarı boyunca kayar, yer yoksa yazılmaz
      const koy = (k, x, y, v, ad, on = '', zorla = true) => { const e = (hapYazi(k, v, on).length * 8 + 16) / 2 * s, q = [x - e, x + e, y - 12 * s, y + 12 * s]; if (!zorla && dolu.some(r => q[0] < r[1] + 2 * s && q[1] > r[0] - 2 * s && q[2] < r[3] + 2 * s && q[3] > r[2] - 2 * s)) return false; dolu.push(q); yazilar.push(hap(k, x, y, v, ad, true, on)); return true; };
      p.kose.forEach((a, i) => {
        const k = K.kenarBilgi(p.kose, i), v = cm(Math.round(k.c)), D = K.kenarYol(p.kose, i).map(q => q.map(v => Math.round(v * 10) / 10).join(' ')).join('L'), secik = ks === i;
        h += `<g class="tut kenar${secik ? ' secili' : ''}${don.includes(i) ? ' doner' : ''}" data-t="kenar" data-i="${i}" tabindex="0" role="button" aria-label="${i + 1}. kenar, ${v} santimetre, ${k.h ? `${cm(Math.abs(k.h))} santimetre ${k.h > 0 ? 'dışa' : 'içe'} kavisli` : 'düz'}${don.includes(i) ? ', açı değişince döner' : ''}"><path class="alan1" d="M${D}"/><path class="iz" d="M${D}"/></g>`;
        if (!(secik || ko === i || ko === (i + 1) % m || k.c / bak.s > 96 && a.r + p.kose[(i + 1) % m].r < k.c * 0.9)) return;
        const w = v.length * 8 + 16, yan = Math.abs(k.nx) > 0.7, o = ((secik ? yan ? 46 : 28 : 16) + Math.abs(k.nx) * w / 2 + Math.abs(k.ny) * 12) * s, yer = t => { const [X, Y] = k.nokta(t); return [X - k.nx * o, Y - k.ny * o]; }, ad = `${i + 1}. kenarın uzunluğu`; // etiket kenarın iç yanında, seçili kenarda tutamağın ötesinde
        if (!secik) { sira.push(() => [0.5, 0.35, 0.65, 0.22, 0.78].some(t => koy('k' + i, ...yer(t), k.c, ad, '', false))); return; }
        const [x, y] = yer(0.5); koy('k' + i, x, yan ? y - 15 * s : y, k.c, ad); koy('v' + i, yan ? x : x - k.nx * 30 * s, yan ? y + 15 * s : y - k.ny * 30 * s, Math.abs(k.h), `${i + 1}. kenarın kavis derinliği`, 'kavis ');
      });
      const aciCiz = () => { // açının yayı ve etiketi; etiket açıortay boyunca ilk boş yere konur
        const a = p.kose[(ko + m - 1) % m], c = p.kose[(ko + 1) % m], q = p.kose[ko], aci = K.koseAci(p.kose, ko), ic = aci * Math.PI / 180, t0 = Math.atan2(c.y - q.y, c.x - q.x), t1 = Math.atan2(a.y - q.y, a.x - q.x), yon = Math.hypot(Math.cos(t0 + ic) - Math.cos(t1), Math.sin(t0 + ic) - Math.sin(t1)) < 1e-3 ? 1 : -1, r = Math.min(30 * s, 0.45 * Math.hypot(a.x - q.x, a.y - q.y), 0.45 * Math.hypot(c.x - q.x, c.y - q.y)), N = Math.max(2, Math.ceil(aci / 8)), P = (t, u) => [q.x + Math.cos(t0 + yon * ic * t) * u, q.y + Math.sin(t0 + yon * ic * t) * u];
        h += `<path class="aci-yay" d="M${[...Array(N + 1).keys()].map(t => P(t / N, r).join(' ')).join('L')}"/>`;
        const e = Math.max(22, (hapYazi('c0', aci * 10, '').length * 8 + 16) / 2) * s, dugum = p.kose.map(k => [k, 13]), ayak = p.ayaklar.map(k => [k, Math.max(10, ayakR(p) / s)]), bos = ([x, y], l) => !dolu.some(r => x - e < r[1] + 2 * s && x + e > r[0] - 2 * s && y - 20 * s < r[3] && y + 20 * s > r[2]) && !l.some(([k, u]) => Math.abs(k.x - x) < e + u * s && Math.abs(k.y - y) < (14 + u) * s) && x - e > bak.x && x + e < bak.x + bak.w && y - 20 * s > bak.y && y + 20 * s < bak.y + bak.h;
        const aday = [52, 64, 78, 94, 112, 132].flatMap(u => [0.5, 0.35, 0.65, 0.2, 0.8].map(t => P(t, u * s))), yer = aday.find(k => bos(k, [...dugum, ...ayak])) || aday.find(k => bos(k, dugum)) || aday.find(k => bos(k, [])) || aday[0]; koy('c' + ko, ...yer, aci * 10, `${ko + 1}. köşenin iç açısı`);
      };
      const ky = ko >= 0 && p.kose[ko]; if (ky) { // yuvarlaklık etiketi: açının yayını örtmesin diye köşenin dış yanına, orası doluysa bugünkü gibi içeri
        const g = K.kenarBilgi(p.kose, (ko + m - 1) % m), c = K.kenarBilgi(p.kose, ko), L = Math.hypot(g.nx + c.nx, g.ny + c.ny) || 1, nx = (g.nx + c.nx) / L, ny = (g.ny + c.ny) / L, w = (hapYazi('r', koseR(ko), 'köşe ').length * 8 + 16) / 2, ust = ky.y < (b.y0 + b.y1) / 2, dy = (ust ? 36 : -36) * s;
        const bos = ([x, y]) => ![...etiket].some(([k, q]) => /^[gd]$/.test(k) && Math.abs(q.x - x) < (q.w / 2 + w + 3) * s && Math.abs(q.y - y) < 26 * s) && x - w * s > bak.x && x + w * s < bak.x + bak.w && y - 14 * s > bak.y && y + 14 * s < bak.y + bak.h;
        const dis = [30 + w * 0.5 * Math.abs(nx), 38 + w * Math.abs(nx)].map(u => [sikistir(ky.x + nx * u * s, [bak.x + (w + 2) * s, bak.x + bak.w - (w + 2) * s]), ky.y + ny * u * s]).filter(([x, y]) => Math.abs(x - ky.x) > (w + 12) * s || Math.abs(y - ky.y) > 25 * s), yer = [...dis, ...(Math.abs(nx) > 0.2 ? [[ky.x + Math.sign(nx) * (w + 16) * s, ky.y + ny * 6 * s]] : []), [ky.x, ky.y + dy]].find(bos) || [ky.x + Math.sign((b.x0 + b.x1) / 2 - ky.x) * 48 * s, ky.y + dy]; koy('r' + ko, ...yer, koseR(ko), `${ko + 1}. köşenin yuvarlaklığı`, 'köşe ');
      }
      let koseYazi = ky ? yazilar.pop() : ''; if (ky) { aciCiz(); koseYazi += yazilar.pop(); } sira.forEach(f => f());
      if (m < 16) p.kose.forEach((_, i) => { const k = K.kenarBilgi(p.kose, i), t = ekleT(i); if (k.boy / s > (t < 0.5 ? 130 : 76) && !(t < 0.5 && K.esKenar(p.kose, i) === i && p.simetri)) h += tut('ekle', i, ...k.nokta(t), `${i + 1}. kenara köşe ekle`, '<circle r="8"/><path d="M-4 0H4M0 -4V4"/>'); });
      p.ayaklar.forEach((a, i) => { const r = Math.max(9, ayakR(p) / s), dis = S.ayakSigar(yol, a, p) ? '' : ' class="dis"'; h += tut('ayak', i, a.x, a.y, `${i + 1}. ayak, ok tuşlarıyla taşınır`, p.ayakBicim === 'kare' ? `<rect${dis} x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/>` : `<circle${dis} r="${r}"/>`); });
      h += yazilar.join('');
      for (const [i, [x, y]] of oy) h += `<path class="yon" transform="translate(${p.kose[i].x} ${p.kose[i].y}) scale(${s}) rotate(${Math.atan2(y, x) * 180 / Math.PI})" d="M13 0h17m-6 -5l6 5l-6 5"/>`; // kenar uzayınca köşelerin gideceği yön
      p.kose.forEach((k, i) => h += tut(`kose${oy.has(i) ? ' oynar' : ''}`, i, k.x, k.y, `${i + 1}. köşe${oy.has(i) ? ko >= 0 ? ', açı değişince oynar' : ', kenar boyu değişince oynar' : ''}, ok tuşlarıyla taşınır`, `<circle r="${ks >= 0 || ko >= 0 ? 11 : 9}"/>${ks >= 0 || ko >= 0 ? `<text class="sira orta" y="4.5" font-size="13">${i + 1}</text>` : ''}`));
      if (ks >= 0) { const k = K.kenarBilgi(p.kose, ks); h += tut('kavis', ks, ...k.nokta(0.5), `${ks + 1}. kenarın kavisi, ${k.h ? `${cm(Math.abs(k.h))} santimetre ${k.h > 0 ? 'dışa' : 'içe'}` : 'düz'}. Oklarla değişir, Delete düzleştirir`, `<g transform="rotate(${Math.atan2(k.ny, k.nx) * 180 / Math.PI})"><rect x="-8" y="-8" width="16" height="16" rx="2" transform="rotate(45)"/><path d="M-17 0h-7m4 -4l-4 4l4 4M17 0h7m-4 -4l4 4l-4 4"/></g>`); }
      h += koseYazi;
    } else {
      const x0 = Math.min(...p.moduller.map(m => m.x)), x1 = Math.max(...p.moduller.map(m => m.x + m.g)), t = Math.max(...p.moduller.map(S.ust));
      const yan = S.ortakYan(p), oz = p.moduller.some(m => m.birlik) && B.birlesikOzet(p); h += `<path class="zemin" d="M${bak.x} 0h${bak.w}"/>`;
      p.moduller.forEach((m, i) => {
        const ay = S.ayakPay(p, m), Y = v => -(m.y + v), kos = [[m.x, Y(ay)], [m.x + m.g, Y(ay)], [m.x + m.g, Y(m.h2)], [m.x, Y(m.h)]];
        h += `<g class="modul${secili('modul', i) ? ' secili' : ''}" data-t="modul" data-i="${i}" tabindex="0" role="button" aria-label="${i + 1}. modül, ${cm(m.g)} × ${cm(Math.max(m.h, m.h2))} cm, ok tuşlarıyla taşınır"><path class="govde" d="M${kos.map(q => q.join(' ')).join('L')}Z"/>`;
        S.bolmeler(p, m).forEach((b, r) => {
          const e = S.egik(m) && b.son, y = Y(b.y), v = [m.y + b.y + 2, m.y + b.y + b.h - 2], X0 = oz && m.birlik ? oz.O.cepheX(i, -1, v) : m.x + (yan[i].sol === undefined ? 18 : 0), X1 = oz && m.birlik ? oz.O.cepheX(i, 1, v) : m.x + m.g - (yan[i].sag === undefined ? 18 : 0), a = [[X0, y], [X1, y], [X1, e ? Y(m.h2 - 22) : Y(b.y + b.h)], [X0, e ? Y(m.h - 22) : Y(b.y + b.h)]], tur = m.hucre[r] || 0;
          h += `<path class="bolme b${tur}" data-r="${r}" d="M${a.map(q => q.join(' ')).join('L')}Z"/>`;
          if (tur === 2) { const n = Math.max(1, Math.round(b.h / 260)); for (let q = 0; q < n; q++) h += `<path class="cizgi" d="M${X0} ${Y(b.y + b.h * q / n)}H${X1}M${m.x + m.g / 2 - 60} ${Y(b.y + b.h * (q + 0.5) / n)}h120"/>`; }
          const ac = m.acilim || p.acilim || 'mentese', Xo = (X0 + X1) / 2, Yo = Y(b.y + b.h / 2);
          if (tur === 1 && ac !== 'mentese' && !e) h += `<path class="cizgi" d="${{ surgu: `M${Xo} ${y}V${Y(b.y + b.h)}M${Xo - 110} ${Yo}h80m-25 -20l25 20l-25 20M${Xo + 110} ${Yo}h-80m25 -20l-25 20l25 20`, katlanir: (m.g > 656 ? [0.25, 0.5, 0.75] : [0.5]).map(t => `M${X0 + (X1 - X0) * t} ${y}V${Y(b.y + b.h)}`).join(''), yukari: `M${X0} ${y}L${Xo} ${Y(b.y + b.h)}L${X1} ${y}`, asagi: `M${X0} ${Y(b.y + b.h)}L${Xo} ${y}L${X1} ${Y(b.y + b.h)}`, kepenk: [...Array(Math.max(2, Math.round(b.h / 84))).keys()].slice(1).map(q => `M${X0} ${Y(b.y + q * 84)}H${X1}`).join('') }[ac]}"/>`;
          else if (tur === 1) h += `<path class="cizgi" d="M${m.g > 656 ? `${Xo} ${y}V${Y(b.y + b.h)}` : `${m.x + m.g - 60} ${Y(b.y + b.h / 2 - 50)}v-100`}"/>`;
        });
        if (ay) h += `<path class="govde" d="M${m.x + 30} ${-m.y}V${Y(ay)}M${m.x + m.g - 30} ${-m.y}V${Y(ay)}"/>`;
        h += '</g>';
      });
      if (oz) h += acikCiz(p, oz);
      h += ARA + olcuCiz(x0, x1, -t, 0);
      const m = tekMi() && !hayalet && !taslak && p.moduller[sec.i];
      if (m) {
        const i = sec.i, ok = '<rect x="-7" y="-13" width="14" height="26" rx="3"/>', ok2 = '<rect x="-13" y="-7" width="26" height="14" rx="3"/>', om = -(m.y + Math.min(m.h, m.h2) / 2);
        S.bolmeler(p, m).slice(0, -1).forEach((b, r) => h += tut('raf', r, m.x + m.g / 2, -(m.y + b.y + b.h + 9), `${r + 1}. raf, yukarı aşağı oklarla taşınır`, '<rect x="-16" y="-5" width="32" height="10" rx="3"/>'));
        const bos = S.altBosluk(p, i); (bos.length ? bos : [{ x: m.x, g: m.g, tam: true }]).forEach((b, k) => h += tut('altkenar', k, b.x + b.g / 2, -m.y, b.tam ? 'Alt kenar, yukarı aşağı oklarla taşınır' : `Alt kenar, ${cm(Math.round(b.g))} santimetrelik boşluk. Aşağı ok gövdeyi yere kadar uzatır, yukarı ok alt kenarı kaldırır`, ok2));
        h += tut('sol', i, m.x, om, 'Sol kenar', ok) + tut('sag', i, m.x + m.g, om, 'Sağ kenar', ok);
        h += m.egimli ? tut('ustsol', i, m.x + 0.12 * m.g, -(m.y + m.h + (m.h2 - m.h) * 0.12), 'Sol üst yükseklik', ok2) + tut('ustsag', i, m.x + 0.88 * m.g, -(m.y + m.h + (m.h2 - m.h) * 0.88), 'Sağ üst yükseklik', ok2) : tut('ust', i, m.x + m.g / 2, -(m.y + m.h), 'Yükseklik', ok2);
        S.bolmeler(p, m).forEach((b, r) => { if (m.raf.length && !(b.son && S.egik(m)) && b.h / s > 40 && m.g / s > 48) h += hap('b' + r, m.x + m.g / 2, -(m.y + b.y + b.h / 2), b.h, `Alttan ${r + 1}. bölmenin iç yüksekliği`); });
        h += hap('mg', m.x + m.g / 2, -(m.y + (m.h + m.h2) / 2) - 32 * s, m.g, 'Modülün genişliği') + hap(m.egimli ? 'mh2' : 'mh', m.x + m.g + 28 * s, -(m.y + m.h2 * 0.78), m.h2, m.egimli ? 'Modülün sağ boyu' : 'Modülün yüksekliği');
        if (m.egimli) h += hap('mh', m.x - 28 * s, -(m.y + m.h * 0.78), m.h, 'Modülün sol boyu'); if (m.y) h += hap('my', m.x + m.g / 2, -m.y + 30 * s, m.y, 'Modülün yerden yüksekliği', true, 'yerden ');
      }
    }
    h += hizaCiz() + hayaletCiz(); h += delikCiz(p); svg.innerHTML = h; if (iz) izYaz(); if (acik) girisYer();
    if (odak) svg.querySelector(`[data-t="${odak[0]}"][data-i="${odak[1]}"]`)?.focus({ preventScroll: true });
  }

  // Kablo delikleri: yüzey koordinatı çizime taşınır (masada üstten, dolapta önden)
  function delikKayma(p) {
    if (masaMi()) { const b = S.sinirlar(S.sekilYol(p.kose)); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
    return [(Math.min(...p.moduller.map(m => m.x)) + Math.max(...p.moduller.map(m => m.x + m.g))) / 2, 0];
  }
  const delikCiz = p => delikSayisi(p) ? delikTutamak(kur(p), ...delikKayma(p), bak.s) : '';
  function delikBas(e, h) {
    e.preventDefault(); const q = kur(d.p).delikler.find(q => q.key === h.dataset.delik); if (!q) return;
    const [ox, oy] = delikKayma(d.p), [x0, y0] = konum(e), sx = e.clientX, sy = e.clientY; let oldu = false; svg.setPointerCapture(e.pointerId); delikSec(q.key); ciz(); svg.focus({ preventScroll: true });
    const git = v => {
      if (v.pointerId !== e.pointerId || !oldu && Math.hypot(v.clientX - sx, v.clientY - sy) < 4) return; if (!oldu) { oldu = true; kayit(); }
      const [x, y] = konum(v); delikTasi(d.p, q, q.x + x - x0, q.sahip === 'p' ? q.y - (y - y0) : q.yuz === 'on' ? q.y - (y - y0) : q.y); d.hafif(); ciz();
    };
    const son = v => { if (v.pointerId !== e.pointerId) return; for (const a of ['pointermove', 'pointerup', 'pointercancel']) svg.removeEventListener(a, a === 'pointermove' ? git : son); d.yeniAdim(); d.asamaSec(4); d.hepsi(); };
    svg.addEventListener('pointermove', git); svg.addEventListener('pointerup', son); svg.addEventListener('pointercancel', son);
  }
  function delikTus(e, h) {
    const A = e.shiftKey ? 50 : 10, y = { ArrowLeft: [-A, 0], ArrowRight: [A, 0], ArrowUp: [0, A], ArrowDown: [0, -A] }[e.key]; if (!y && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); const q = kur(d.p).delikler.find(q => q.key === h.dataset.delik); if (!q) return; delikSec(q.key);
    if (y) { kayit('kablo' + q.key); delikTasi(d.p, q, q.x + y[0], q.y + y[1]); } d.asamaSec(4); d.hepsi(); svg.querySelector(`[data-delik="${q.key}"]`)?.focus({ preventScroll: true });
  }

  // Birleşik gövdede kaldırılan panelin yeri kapatılır, boydan boya raf tek çizilir
  function acikCiz(p, { D, yatay }) {
    const s = bak.s, kutu = (x0, x1, y0, y1, c) => `<rect class="${c}" x="${x0}" y="${-y1}" width="${x1 - x0}" height="${y1 - y0}"/>`, tur = (i, y) => { const m = p.moduller[i], r = S.bolmeler(p, m).findIndex(b => y > m.y + b.y && y < m.y + b.y + b.h); return r < 0 ? -1 : m.hucre[r] || 0; }; let h = '';
    for (const c of D) for (const [a, b] of c.acik) {
      const ys = [a, b, ...[c.i, c.j].flatMap(i => S.bolmeler(p, p.moduller[i]).flatMap(q => [p.moduller[i].y + q.y, p.moduller[i].y + q.y + q.h]))].filter(y => y >= a && y <= b).sort((x, y) => x - y), cz = c.yok ? c.B : c.sagda ? c.B + 18 : c.B - 18;
      for (let k = 1; k < ys.length; k++) { const y0 = ys[k - 1], y1 = ys[k], o = (y0 + y1) / 2, t = tur(c.i, o), u = tur(c.j, o); if (y1 - y0 < 1 || t < 0 && u < 0) continue; const e = 3 * s, bos = t !== 1 && u !== 1, x0 = (bos ? Math.min(c.B, cz) : c.B) - e, x1 = (bos ? Math.max(c.B, cz) : c.B) + e; if (!bos && c.yok) continue; h += kutu(x0, x1, y0, y1, 'govde-ic') + kutu(x0, x1, y0, y1, 'govde-ic b' + Math.max(0, bos ? 0 : c.sagda ? t : u)); if (!bos && t > 0 && u > 0) h += `<line class="cizgi" x1="${c.B}" y1="${-y0}" x2="${c.B}" y2="${-y1}"/>`; /* iki kapağın arası */ }
    }
    return h + yatay.filter(q => q.tur === 'raf' && q.x1 - q.x0 > p.moduller[q.i].g).map(q => kutu(q.x0, q.x1, q.v[0], q.v[1], 'raf-uzun')).join('');
  }

  // Taşınan veya boyutlanan modülün öbürleriyle aynı hizaya geldiği kenarlar
  function hizaCiz() {
    if (masaMi()) return ''; const l = d.p.moduller, s = surukle, g = hayalet || (s?.oynadi && ['modul', 'sol', 'sag', 'ust', 'altkenar', 'ustsol', 'ustsag'].includes(s.t) || hizali) && sec?.t === 'modul'; if (!g) return '';
    const ids = hayalet ? [] : secL(), c = hayalet ? [hayalet] : ids.map(i => l[i]), x = Math.min(...c.map(m => m.x)), y = Math.min(...c.map(m => m.y)), q = { x, y, g: Math.max(...c.map(m => m.x + m.g)) - x, H: Math.max(...c.map(S.ust)) - y }, pay = 14 * bak.s;
    return S.hizaBul(l.filter((_, i) => !ids.includes(i)), q).map(z => `<path class="hiza" d="${z.yon === 'x' ? `M${z.v} ${-z.a + pay}V${-z.b - pay}` : `M${z.a - pay} ${-z.v}H${z.b + pay}`}"/>`).join('');
  }
  function hayaletCiz() {
    const q = hayalet || taslak, s = surukle; let h = '';
    if (q) { const H = Math.max(q.h, q.h2 ?? q.h), ad = `${cm(Math.round(q.g))} × ${cm(Math.round(H))}`; h = `<g class="hayalet${q.kotu ? ' kotu' : ''}"${taslak ? ` data-t="taslak" data-i="0" tabindex="0" role="button" aria-label="Çizilen kutu, ${ad} santimetre. Oklarla taşınır, Shift ve oklarla boyutlanır, Enter ile eklenir, Esc ile vazgeçilir."` : ''}><rect x="${q.x}" y="${-q.y - H}" width="${q.g}" height="${H}"/>${yazi(q.x + q.g / 2, -q.y - H / 2 + 5 * bak.s, ad, 'orta vurgu')}</g>`; }
    if (s?.t === 'secim' && s.son) h += `<rect class="secim-alani" x="${Math.min(s.x, s.son[0])}" y="${Math.min(s.y, s.son[1])}" width="${Math.abs(s.son[0] - s.x)}" height="${Math.abs(s.son[1] - s.y)}"/>`;
    return h;
  }
  // --- Çizimin üstünde ölçü yazma ---
  function girisYer() { const q = etiket.get(acik.k); if (!q) return; const r = svg.getBoundingClientRect(); giris.style.left = sikistir((q.x - bak.x) / bak.s, [46, r.width - 46]) + 'px'; giris.style.top = sikistir((q.y - bak.y) / bak.s, [22, r.height - 22]) + 'px'; }
  function girisAc(k, bas, don) { if (masaMi() && /^[kv]\d/.test(k) && kenarSec() !== +k.slice(1)) { sec = { t: 'kenar', i: +k.slice(1) }; ciz(); formCiz(); } if (/^c\d/.test(k) && !(sec?.t === 'kose' && sec.i === +k.slice(1))) { sec = { t: 'kose', i: +k.slice(1), ...(don && { don }) }; ciz(); formCiz(); } const q = etiket.get(k); if (!q) return; acik = { k, v: Math.round(q.v), bas: bas ?? k }; giris.value = acik.v / 10; giris.setAttribute('aria-label', /^c\d/.test(k) ? `${q.ad}, derece. ${donYazi(+k.slice(1))}` : q.ad + ', santimetre' + (masaMi() && k[0] === 'k' ? '. ' + ucYazi(+k.slice(1)) : '')); giris.hidden = false; giris.enterKeyHint = siradaki(acik, 1) ? 'next' : 'done'; girisYer(); giris.focus({ preventScroll: true }); giris.select(); }
  // Enter ile dolaşılan ölçüler: masada kenarlar (başlanan kenara dönünce biter), toplam ölçüler, seçili modülün ölçüleri. Boş dönerse kutu kapanır
  function siradaki(q, y) {
    if (/^[vr]\d/.test(q.k)) return '';
    if (masaMi() && /^[kc]\d/.test(q.k)) { const m = d.p.kose.length, k = q.k[0] + (+q.k.slice(1) + y + m) % m; return k === q.bas ? '' : k; }
    const l = /^[mb]/.test(q.k) ? ['mg', 'mh', 'mh2', 'my', ...Array.from({ length: 24 }, (_, r) => 'b' + r)] : /^[gyd]$/.test(q.k) ? ['g', masaMi() ? 'd' : 'y'] : [];
    for (let i = l.indexOf(q.k) + y; i >= 0 && i < l.length; i += y) if (etiket.has(l[i])) return l[i];
    return '';
  }
  const gecerli = k => giris.value !== '' && (Math.round(giris.value * 10) > 0 || k === 'my' || masaMi() && /^[vr]\d/.test(k));
  function girisIlerle(y) { // uygula, sıradakine (Shift: öncekine) geç. Reddedilen ya da kırpılan ölçüde kalınır
    const q = acik; if (!q) return; const v = Math.round(giris.value * 10); let neden = '';
    if (!gecerli(q.k)) neden = 'Geçerli bir ölçü yazın.';
    else if (v !== q.v) {
      const eski = q.v; q.v = v; neden = olc(q.k, v); const s = etiket.get(q.k), pay = q.k[0] === 'k' ? 10 : 1, fark = s && Math.abs(s.v - (q.k[0] === 'v' ? Math.abs(v) : v)) > pay;
      q.v = s ? Math.round(s.v) : eski; if (!neden && fark) neden = 'Yazılan ölçü olduğu gibi uygulanamadı.';
    }
    if (neden) { uyari = neden; durum(); giris.value = q.v / 10; girisYer(); giris.select(); return; }
    durum(); const k = siradaki(q, y); if (k) girisAc(k, q.bas, y > 0 ? 'b' : 'a'); else /* sırayla yazarken ilerideki kenar döner, yazılmış açı bozulmaz */ girisKapat(false, true);
  }
  function girisKapat(yaz, odak) { const q = acik; if (!q) return; acik = null; const v = Math.round(giris.value * 10); giris.hidden = true; if (yaz && v !== q.v && gecerli(q.k)) olc(q.k, v); if (odak) (svg.querySelector(`[data-t="olcu"][data-i="${q.k}"]`) || svg).focus({ preventScroll: true }); }
  giris.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); girisIlerle(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); girisKapat(false, true); } });
  giris.addEventListener('blur', () => girisKapat(true));
  // Ölçü kurala uymuyorsa nedeni; kırpma sessiz kalmaz
  function sinirNeden(a, v) {
    const L = S.SINIR, m = d.p.moduller?.[sec?.i], [ad, [az, cok]] = { g: ['Tabla genişliği', [L.masaMin, L.masaG]], d: ['Tabla derinliği', [L.masaMin, L.masaD]], y: ['Masa yüksekliği', [350, 1100]], mg: ['Modül genişliği', m ? [B.enazG(m), L.mg[1]] : L.mg], md: ['Modül derinliği', L.md], mh: ['Modül yüksekliği', [m && S.enazBoy(d.p, m), L.mh[1]]], mh2: ['Modül yüksekliği', [m && S.enazBoy(d.p, m), L.mh[1]]], my: ['Yerden yükseklik', [0, 2300]] }[a];
    return v < az ? `${ad} en az ${cm(az)} cm olabilir.` : v > cok ? `${ad} en çok ${cm(cok)} cm olabilir.` : '';
  }
  function olc(a, v) { // a: g, y, d (bütün), k0… (kenar boyu), v0… (kavis), r0… (köşe yuvarlaklığı), c0… (köşe açısı), mg, mh, mh2, my (seçili modül), b0, b1… (bölme)
    islem(p => {
      if (masaMi() && /^[kvrc]\d/.test(a)) { const i = +a.slice(1), ks = 'rc'.includes(a[0]); if (!ks && kenarSec() !== i) sec = { t: 'kenar', i }; if (ks && !(sec?.t === 'kose' && sec.i === i)) sec = { t: 'kose', i }; uyari = ''; sayisal({ k: 'ku', v: 'kv', r: 'r', c: 'aci' }[a[0]], v); return uyari; }
      if (masaMi()) { const n = sinirNeden(a, v); if (a === 'y') p.y = sikistir(v, [350, 1100]); else { olcekIlk = null; uyari = ''; sayisal('t' + a, v); olcekIlk = null; } return uyari || n; }
      if (['g', 'y', 'd'].includes(a)) return S.toplamOlcekle(p, a, v);
      if (a[0] === 'b') return bolmeBoy(+a.slice(1), v);
      sayisal(a, v); return uyari;
    });
    return uyari;
  }
  function bolmeBoy(r, v) { // bölmenin üstündeki raf kayar; en üst bölmede altındaki
    const m = d.p.moduller[sec.i], IH = S.rafBoyu(d.p, m), b = S.bolmeler(d.p, m), son = r === m.raf.length, komsu = b[son ? r - 1 : r + 1].h, en = b[r].h + komsu - S.SINIR.bolme, y = sikistir(v, [S.SINIR.bolme, en]);
    m.raf = [...m.raf]; m.raf[son ? r - 1 : r] += (son ? -1 : 1) * (y - b[r].h) / IH; return y < v ? `Bu bölme en çok ${cm(Math.floor(en))} cm olabilir. Yanındaki bölme en az ${cm(S.SINIR.bolme)} cm kalmalı.` : y > v ? `Bölme en az ${cm(S.SINIR.bolme)} cm olabilir.` : '';
  }

  // --- Parça rafı ---
  const yeniParca = tur => { const m = S.parcaModul(d.p, tur), q = d.p.moduller[sec?.t === 'modul' ? sec.i : 0]; if (tur !== 'aski') m.d = q.d; return m; }; // derinlik yanındakiyle aynı başlar
  function ekle(l, secim = true) { // l: yerleri belli modüller
    if (d.p.moduller.length + l.length > 14) { uyari = 'En fazla 14 modül eklenebilir.'; return d.hepsi(); }
    kayit(); d.p.moduller = [...d.p.moduller, ...l]; if (secim) secYap(l.map((_, i) => d.p.moduller.length - l.length + i)); d.yeniAdim(); d.hepsi();
  }
  function bosaKoy(m) { // seçili modülün yanına, yoksa en sağa; yer yoksa üste
    const l = d.p.moduller, q = sec?.t === 'modul' ? l[sec.i] : null, x = q ? q.x + q.g : Math.max(...l.map(n => n.x + n.g)), y = q ? q.y : 0, yer = S.enYakinYer(d.p, m, x, y, 0, true) || S.enYakinYer(d.p, m, x, y);
    if (!yer) { uyari = 'Yeni modüle yer kalmadı. Bir modülü küçültün ya da silin.'; return d.hepsi(); } ekle([{ ...m, ...yer }]);
  }
  // Parçanın çizimde bırakıldığı yer: dar boşlukta daralır, yakın kenara yapışır. x, y: parçanın ortası istenen nokta
  function birakYeri(tur, x, y, yere = 0) {
    const m = yeniParca(tur), bos = S.bosluk(d.p, x, Math.max(1, y)); if (bos && bos.g >= S.SINIR.mg[0] && bos.g < m.g) m.g = bos.g;
    let Y = y - m.h / 2 < yere ? 0 : y - m.h / 2, dar = '';
    if (yere) { // dokunulan yerin altı ve üstü arasına göre kısalır; duvara asılan açık raf alçak başlar
      const k = d.p.moduller.filter(n => n.x < x + m.g / 2 - 1 && n.x + n.g > x - m.g / 2 + 1), alt = Math.max(0, ...k.map(S.ust).filter(v => v <= y)), tavan = Math.min(S.SINIR.y, ...k.map(n => n.y).filter(v => v >= y)), h = Math.min(m.h, tavan - alt, tur === 'raf' && Y > 0 ? 720 : Infinity);
      if (h < m.h && h >= S.SINIR.mh[0]) { m.h = m.h2 = h; m.y = alt; dar = S.icDoldur(d.p, m, tur); } Y = y - m.h / 2 < yere ? 0 : y - m.h / 2; Y = Math.max(alt, Math.min(Y, tavan - m.h));
    }
    const X = x - m.g / 2, yer = S.enYakinYer(d.p, m, X, Y, yapisma() * 1.7);
    return { m, X, Y, dar, yer: yer && { ...m, x: yuv1(yer.x), y: yuv1(yer.y) } };
  }
  // --- Boş yere dokununca açılan parça menüsü ---
  let menu = null; const kapBoyu = () => kap.clientWidth + 'x' + kap.clientHeight;
  function menuKapat(odak) { if (!menu) return; const q = menu; menu = null; q.remove(); if (odak) svg.focus({ preventScroll: true }); }
  function menuAc(px, py, koy) { // px, py: menünün dayanacağı yer (çizimde piksel), koy: seçilen parçayla yapılacak iş
    menuKapat(); kap.insertAdjacentHTML('beforeend', `<div class="ciz-menu" role="group" aria-label="Dokunduğunuz yere parça ekle">${Object.entries(S.PARCA).map(([v, q]) => rafDugme('parca', q.ad, v)).join('')}</div>`); menu = kap.lastElementChild; menu.dataset.boy = kapBoyu();
    const r = svg.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = sikistir(px - w / 2, [4, Math.max(4, r.width - w - 4)]) + 'px'; menu.style.top = sikistir(py - h - 20 < 60 ? py + 20 : py - h - 20, [4, Math.max(4, r.height - h - 4)]) + 'px'; // parmağın altında açılmasın
    menu.addEventListener('click', e => { const tur = e.target.closest('[data-parca]')?.dataset.parca; if (!tur) return; menuKapat(true); koy(tur); });
    menu.querySelector('button').focus({ preventScroll: true });
  }
  function parcaKoy(tur, x, y) { // dokunulan yeri kapsamıyorsa başka yere konmaz, nedeni yazar
    uyari = not = ''; const { m, X, Y, dar, yer } = birakYeri(tur, x, y, 150), pay = yapisma() * 1.7; if (dar) { uyari = dar; durum(); return ciz(); }
    if (yer && x >= yer.x - pay && x <= yer.x + yer.g + pay && y <= S.ust(yer) + pay && (y >= yer.y - pay || !yer.y)) return ekle([yer]);
    uyari = S.yerNeden(d.p, [...d.p.moduller, { ...m, x: X, y: Math.max(0, Y) }]) || 'Buraya sığmıyor. Daha geniş bir boşluğa dokunun.'; durum(); ciz();
  }
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target) && !svg.contains(e.target)) menuKapat(); }, true);
  document.addEventListener('keydown', e => { if (menu && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); menuKapat(true); } }, true);
  cubuk.addEventListener('click', e => {
    const a = e.target.closest('[data-arac]')?.dataset.arac; if (!a) return; if (acik) girisKapat(true);
    if (a === 'ekle') { const r = svg.getBoundingClientRect(), c = cubuk.getBoundingClientRect(); aracSec(''); return menuAc(c.left + c.width / 2 - r.left, c.top - r.top, tur => { uyari = not = ''; bosaKoy(yeniParca(tur)); durum(); }); }
    if (a === 'sil') { sil(); svg.focus({ preventScroll: true }); } else { kopyala(); durum(); }
  });
  // Delete ve Backspace seçili parçayı siler (odak çizimde olmasa da). Yazı yazılırken, pencere ya da yüz düzenleyicisi açıkken çalışmaz
  document.addEventListener('keydown', e => {
    if (e.key !== 'Delete' && e.key !== 'Backspace' || e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || surukle) return;
    if (!form.getClientRects().length || kap.closest('.tas')?.classList.contains('yuzde') || document.querySelector('dialog[open]')) return;
    const h = e.target; if (h.isContentEditable || h.closest?.('textarea, select, input:not([type=range], [type=checkbox], [type=radio])')) return;
    const t = sec?.t, var1 = masaMi() ? (t === 'kose' ? d.p.kose : t === 'ayak' ? d.p.ayaklar : null)?.[sec.i] : t === 'modul' && d.p.moduller[sec.i];
    if (var1) { e.preventDefault(); sil(); } else if (kenarSec() >= 0 && d.p.kose[sec.i]?.kav) { e.preventDefault(); islem(() => { kavisDene(sec.i, 0); return uyari; }); } else return;
    if (document.activeElement === document.body) svg.focus({ preventScroll: true });
  });
  const aracSec = a => { menuKapat(); arac = a; taslak = null; raf.querySelectorAll('[data-cz]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cz === a)); svg.classList.toggle('ciziyor', a === 'kutu'); };
  const tasiBitir = () => { tasi = null; hayalet = null; ciz(); };
  raf.addEventListener('pointerdown', e => { const b = e.target.closest('[data-parca]'); if (!b || e.button || !e.isPrimary) return; tasi = { tur: b.dataset.parca, sx: e.clientX, sy: e.clientY }; b.setPointerCapture(e.pointerId); });
  raf.addEventListener('pointermove', e => {
    if (!tasi || !tasi.oynadi && Math.hypot(e.clientX - tasi.sx, e.clientY - tasi.sy) < 6) return; if (!tasi.oynadi) { tasi.oynadi = true; uyari = not = ''; }
    const r = svg.getBoundingClientRect(), ic = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; hayalet = null;
    if (ic) { const [x, y] = konum(e), { yer } = birakYeri(tasi.tur, x, -y);
      if (yer) hayalet = yer; else uyari = 'Yeni modüle yer kalmadı. Bir modülü küçültün ya da silin.'; }
    durum(); ciz();
  });
  raf.addEventListener('pointerup', () => { const m = hayalet, t = tasi; if (!t?.oynadi) return tasi = null; raf._surukledi = true; setTimeout(() => raf._surukledi = false); tasiBitir(); if (m) ekle([m]); });
  raf.addEventListener('pointercancel', tasiBitir);
  raf.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || raf._surukledi) return; uyari = not = '';
    if (b.dataset.parca) { aracSec(''); return bosaKoy(yeniParca(b.dataset.parca)); }
    aracSec(arac === b.dataset.cz ? '' : b.dataset.cz);
    if (arac === 'kutu') { not = 'Çizimde boş bir yere basıp sürükleyin.';
      if (!e.detail) { const m = S.parcaModul(d.p, 'raf'); m.h = m.h2 = 600; const l = d.p.moduller, y = S.enYakinYer(d.p, m, Math.max(...l.map(n => n.x + n.g)), 0, 0, true) || S.enYakinYer(d.p, m, 0, 0); if (y) { taslak = { ...y, g: 600, h: 600 }; not = 'Kutuyu oklarla taşıyın, Shift ve oklarla boyutlandırın, Enter ile ekleyin.'; } } } // klavyeyle
    else if (arac === 'coklu') not = 'Modüllere dokunarak seçin ya da boş yerden çekerek çevreleyin.';
    durum(); ciz(); if (taslak) svg.querySelector('[data-t=taslak]')?.focus({ preventScroll: true });
  });
  function kutuKoy(k) { const r = S.kutudanModul(d.p, k); if (typeof r === 'string') { uyari = r; d.hepsi(); return false; } const yan = d.p.moduller.find(n => n.x <= k.x + k.g + 1 && n.x + n.g >= k.x - 1 && n.y <= k.y + k.h + 1 && S.ust(n) >= k.y - 1); if (yan) for (const m of r) m.d = yan.d; /* değdiği modülle aynı derinlik */ aracSec(''); ekle(r); return true; }
  const nokta = (x, y) => { // çizilen köşe yakındaki kenara yapışır; x sağa, y yukarı
    const E = yapisma(), l = d.p.moduller, X = [E, yuv(x)], Y = [E, yuv(y)], dene = (b, v, h) => { if (Math.abs(v - h) < b[0]) { b[0] = Math.abs(v - h); b[1] = h; } }; for (const n of l) { dene(X, x, n.x); dene(X, x, n.x + n.g); dene(Y, y, n.y); dene(Y, y, S.ust(n)); } dene(Y, y, 0);
    return [sikistir(X[1], [Math.max(...l.map(n => n.x + n.g)) - S.SINIR.g, Math.min(...l.map(n => n.x)) + S.SINIR.g]), sikistir(Y[1], [0, S.SINIR.y])];
  };
  kap.querySelector('.ciz-yakin').addEventListener('click', e => { const y = e.target.closest('button')?.dataset.yakin; if (y === '0') sigdir(); else if (y) yakinlas(y > 0 ? 1.4 : 1 / 1.4); });
  svg.addEventListener('wheel', e => {
    if (innerWidth < 900 && !e.ctrlKey || !bak) return; e.preventDefault(); const r = svg.getBoundingClientRect();
    if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) return gorusYaz(bak.s, bak.x + bak.w / 2 + (e.deltaX || e.deltaY) * bak.s, bak.y + bak.h / 2);
    yakinlas(Math.exp(-sikistir(e.deltaY, [-120, 120]) * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  const ikiParmak = () => { const r = svg.getBoundingClientRect(), [a, b] = [...parmak.values()]; return { u: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2 - r.left, y: (a[1] + b[1]) / 2 - r.top, w: r.width, h: r.height }; };
  function iptal() { const s = surukle; surukle = null; hayalet = null; izSil(); if (s && (s.oynadi || s.kayitli) && !['kutu', 'secim', 'kaydir', 'olcu', 'kenar'].includes(s.t)) { d.vazgec(); uyari = engel = ''; if (s.t === 'altkenar') sec = { t: 'modul', i: s.mi }; d.hepsi(); } else ciz(); } // yarım kalan sürükleme geri alınır
  // Yakınlaşmışken klavyeyle gelinen modül görünür alana alınır
  svg.addEventListener('focusin', e => { const t = e.target.dataset, m = t.t === 'modul' && d.p.moduller?.[t.i]; if (!gorus || surukle || !m || !bak) return; const x = m.x + m.g / 2, y = -m.y - Math.max(m.h, m.h2) / 2; if (x < bak.x || x > bak.x + bak.w || y < bak.y || y > bak.y + bak.h) gorusYaz(bak.s, x, y); });

  // --- Sürükleme ---
  const konum = e => { const r = svg.getBoundingClientRect(); return [bak.x + (e.clientX - r.left) * bak.s, bak.y + (e.clientY - r.top) * bak.s]; };
  function koseEkle(i) { const q = K.kenarBol(d.p.kose, i, ekleT(i), d.p.simetri); return kose(q.kose) ? q.i : -1; }
  svg.addEventListener('pointerdown', e => {
    const dh = e.target.closest('[data-delik]'); if (dh && bak && !e.button && e.isPrimary) { menuKapat(); return delikBas(e, dh); }
    if (!bak) return; const kapatti = menu || acik; menuKapat(); if (acik) girisKapat(true); // açık kutuyu ya da menüyü kapatan dokunuş yeni menü açmaz
    if (e.pointerType === 'touch') { parmak.set(e.pointerId, [e.clientX, e.clientY]); svg.setPointerCapture(e.pointerId); if (parmak.size === 2) { iptal(); const q = ikiParmak(); kistir = { u: q.u, s: bak.s, X: bak.x + q.x * bak.s, Y: bak.y + q.y * bak.s }; return; } if (parmak.size > 2) return; }
    const [x, y] = konum(e), bas = { x, y, sx: e.clientX, sy: e.clientY, oynadi: false };
    if (e.button === 1) { e.preventDefault(); svg.setPointerCapture(e.pointerId); surukle = { ...bas, t: 'kaydir', cx: bak.x + bak.w / 2, cy: bak.y + bak.h / 2 }; return; }
    if (e.button || !e.isPrimary) return; taslak = null; const h = arac === 'kutu' && !masaMi() ? null : e.target.closest('[data-t]:not([data-t=taslak])');
    if (!h) { if (masaMi()) { sec = null; ciz(); formCiz(); return; } e.preventDefault(); svg.setPointerCapture(e.pointerId); surukle = { ...bas, t: arac === 'coklu' ? 'secim' : 'kutu', menulu: !kapatti && !sec && !arac, an: e.timeStamp }; svg.focus({ preventScroll: true }); return; }
    e.preventDefault(); const t = h.dataset.t, i = t === 'olcu' ? h.dataset.i : +h.dataset.i; svg.setPointerCapture(e.pointerId);
    surukle = { ...bas, t, i, r: e.target.dataset.r, eskiSec: secili(t, i) && !sec?.l && (t !== 'modul' || sec.i === i) }; if (t === 'olcu') return;
    if (t === 'modul') { const l = secL(), var1 = l.includes(i), ek = e.shiftKey || e.ctrlKey || e.metaKey || arac === 'coklu'; Object.assign(surukle, { ek, zaten: var1 }); if (ek) { secYap([...l.filter(k => k !== i), i]); surukle.eskiSec = false; } else if (!(var1 && sec.l)) sec = { t, i }; surukle.ilk = secL().map(k => ({ k, x: d.p.moduller[k].x, y: d.p.moduller[k].y })); }
    if (t === 'ekle') { kayit(); const k = koseEkle(i); if (k < 0) { const n = uyari; surukle = null; d.vazgec(); uyari = n; durum(); return; } surukle = { ...surukle, t: 'kose', i: k, kayitli: true }; sec = { t: 'kose', i: k }; }
    else if (['kose', 'ayak'].includes(t)) sec = { t, i }; else if (t === 'kenar' && kenarSec() !== i) sec = { t, i };
    if (t === 'kavis') { const k = K.kenarBilgi(d.p.kose, i); surukle.ek = k.h - (x - k.ox) * k.nx - (y - k.oy) * k.ny; }
    const m = d.p.moduller?.[sec?.t === 'modul' ? sec.i : i]; if (m) surukle.m = { ...m, raf: [...m.raf] };
    if (t === 'altkenar') Object.assign(surukle, { bos: S.altBosluk(d.p, sec.i)[i], mi: sec.i, l: structuredClone(d.p.moduller) });
    ciz(); svg.focus({ preventScroll: true });
  });
  svg.addEventListener('pointermove', e => {
    if (parmak.has(e.pointerId)) parmak.set(e.pointerId, [e.clientX, e.clientY]);
    if (kistir) { if (parmak.size < 2) return; const q = ikiParmak(), z = sikistir(kistir.s * kistir.u / q.u, [sigan / 8, sigan * 2]); return gorusYaz(z, kistir.X + (q.w / 2 - q.x) * z, kistir.Y + (q.h / 2 - q.y) * z); }
    const s = surukle; if (!s || s.t === 'olcu' || s.t === 'kenar') return; if (!s.oynadi && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 5) return;
    if (s.t === 'kaydir') { s.oynadi = true; return gorusYaz(bak.s, s.cx - (e.clientX - s.sx) * bak.s, s.cy - (e.clientY - s.sy) * bak.s); }
    const [x, y] = konum(e), dx = x - s.x, dy = y - s.y, m = s.m;
    if (s.t === 'secim') { s.oynadi = true; s.son = [x, y]; return ciz(); }
    if (s.t === 'kutu') { if (!s.oynadi) { s.oynadi = true; uyari = not = ''; sec = null; s.bas = nokta(s.x, -s.y); } const k = S.kutuKirp(d.p.moduller, ...s.bas, ...nokta(x, -y)); hayalet = k && { ...k, h2: k.h, kotu: k.g < S.SINIR.mg[0] || k.h < S.SINIR.mh[0] }; uyari = k ? '' : 'Kutuya boş bir yerden başlayın.'; durum(); return ciz(); }
    if (!s.oynadi) { s.oynadi = true; if (!s.kayitli) { kayit(); if (masaMi()) s.once = JSON.stringify(d.p); } izBasla(s.t, s.i); }
    if (['kose', 'kavis'].includes(s.t)) uyari = not = ''; if (s.t === 'kose') koseTasi(s.i, x, y); else if (s.t === 'kavis') kavisTasi(s.i, x, y, s.ek); else if (s.t === 'ayak') ayakTasi(s.i, x, y);
    else if (s.t === 'modul') { if (s.ilk.length > 1) { if (grupTasi(s.ilk, dx, -dy, true)) uyari = ''; } else yasla(s.i, m.x + dx, m.y - dy); }
    else if (s.t === 'raf') rafTasi(sec.i, s.i, m, -dy);
    else if (s.t === 'altkenar') altTasi(s, m.y - dy);
    else kenar(s.t, s.i, m, dx, dy);
    d.hafif(); ciz(); izTaze();
  });
  const bitir = e => {
    parmak.delete(e.pointerId); if (kistir) { if (!parmak.size) kistir = null; return; } if (e.type === 'pointercancel') return iptal();
    const s = surukle, k = hayalet; surukle = null; hayalet = null; izSil(); if (!s) return;
    if (s.t === 'kaydir') return; if (s.t === 'olcu') return girisAc(s.i);
    if (s.t === 'kutu') { if (!s.oynadi) { sec = null; ciz(); formCiz(); if (s.menulu && e.timeStamp - s.an < 600) menuAc((s.x - bak.x) / bak.s, (s.y - bak.y) / bak.s, tur => parcaKoy(tur, s.x, -s.y)); return; } if (k && k.g > 20 * bak.s && k.h > 20 * bak.s) return void kutuKoy(k); if (k) uyari = 'Kutu çok küçük kaldı. Biraz daha sürükleyin.'; return d.hepsi(); }
    if (s.t === 'secim') { if (!s.oynadi) sec = null; else { const [a, b] = [s.x, s.son[0]].sort((p, q) => p - q), [c, f] = [-s.y, -s.son[1]].sort((p, q) => p - q); secYap(d.p.moduller.flatMap((m, i) => m.x < b && m.x + m.g > a && m.y < f && S.ust(m) > c ? [i] : [])); } return d.hepsi(); }
    if (!s.oynadi && s.t === 'modul' && s.ek) { if (s.zaten) secYap(secL().filter(q => !govde(s.i).includes(q))); return d.hepsi(); }
    if (!s.oynadi && s.t === 'modul' && sec.l) { sec = { t: 'modul', i: s.i }; return d.hepsi(); }
    if (!s.oynadi && s.t === 'modul' && s.eskiSec && s.r !== undefined) return bolmeCevir(`${s.i}:${s.r}`);
    if (s.t === 'altkenar' && s.oynadi) { const r = s.sonuc, n = uyari; if (!r || r.moduller === s.l) { d.vazgec(); sec = { t: 'modul', i: s.mi }; } else altKoy(r); uyari = n; } // değişmediyse geçmişe adım yazılmaz
    if (s.once && s.once === JSON.stringify(d.p)) { const n = uyari; d.vazgec(); uyari = n; } // yerinden oynamadıysa geçmişe adım yazılmaz
    if (s.t === 'modul' && s.oynadi && !engel) uyari = ''; // boş yere bırakıldıysa çarpma nedeni silinir
    d.yeniAdim(); d.hepsi();
  };
  svg.addEventListener('pointerup', bitir); svg.addEventListener('pointercancel', bitir);
  // Alt kenar: her harekette sürüklemenin başındaki modüllerden (s.l) yeniden hesaplanır. Altı kısmen doluysa gövde ters L olur, sığmayan kol hayalet görünür
  function altTasi(s, y) {
    const r = s.sonuc = S.altKenar({ ...d.p, moduller: s.l }, s.mi, s.bos, altYapis(s.l, s.l[s.mi], y)); uyari = r.neden; hayalet = r.hayalet ? { ...r.hayalet, kotu: true } : null; d.p.moduller = r.moduller; sec = { t: 'modul', i: r.kapandi ? r.sec : s.mi }; durum();
  }
  function altYapis(l, m, y) { const b = [yapisma(), yuv(y)]; for (const v of [0, ...l.filter(n => n !== m).flatMap(n => [n.y, n.y + n.h, n.y + n.h2])]) if (Math.abs(v - y) < b[0]) { b[0] = Math.abs(v - y); b[1] = v; } return b[1]; } // zemine ve komşu kenarlara yapışır
  function altKoy(r) { for (const k of r.sil || []) kulpKaydir(k, true); d.p.moduller = r.moduller; sec = { t: 'modul', i: r.sec }; not = r.not || (r.kapandi ? 'Kol geri çekildi, gövde yeniden dikdörtgen oldu.' : ''); }
  function altTus(k, dy) { // klavye: kol tek basışta yere iner, düz alt kenar adım adım gider
    const m = d.p.moduller[sec.i], bos = S.altBosluk(d.p, sec.i)[k], kol = dy < 0 && bos && !bos.tam, r = S.altKenar(d.p, sec.i, bos, kol ? 0 : m.y + dy);
    if (r.moduller !== d.p.moduller) { kayit(kol || r.kapandi ? '' : 'okalt' + sec.i); altKoy(r); if (kol || r.kapandi) d.yeniAdim(); } uyari = r.neden; hizali = true; d.hepsi(); hizali = false; if (kol || r.kapandi) svg.querySelector('[data-t=altkenar]')?.focus({ preventScroll: true });
  }
  // Birleşik gövde: seçili modüllerin arasındaki paneli kaldırır ya da geri koyar
  function panel(kaldir) { let n = ''; islem(p => { const r = kaldir ? B.panelKaldir(p, secL()) : B.panelKoy(p, sec.i); if (typeof r === 'string') return r; if (kaldir) altKoy(r); else p.moduller = r.moduller; n = kaldir ? not : 'Panel geri kondu, kısımlar yeniden ayrı modül.'; }); not = n; durum(); }
  function kenar(t, i, m, dx, dy) {
    const s = d.p.moduller[i], iten = n => t === 'sag' ? n.x >= s.x + s.g - 3 : t === 'sol' ? n.x + n.g <= s.x + 3 : false; // birlikte kayacak komşuya yapışılmaz
    const en = v => { let b = [45, yuv(v)]; for (const n of d.p.moduller) if (n !== s && !iten(n)) for (const h of [n.x, n.x + n.g]) if (Math.abs(h - v) < b[0]) b = [Math.abs(h - v), h]; return b[1]; };
    const boy = v => { let b = [35, yuv(v)]; for (const n of d.p.moduller) if (n !== s && Math.abs(n.y - S.ust(s)) > 3) for (const h of [n.y, n.y + n.h, n.y + n.h2]) if (Math.abs(h - m.y - v) < b[0]) b = [Math.abs(h - m.y - v), h - m.y]; return b[1]; };
    if (t === 'sag' || t === 'sol') { const r = B.araKaydir(d.p, i, t === 'sag' ? 1 : -1, t === 'sag' ? en(m.x + m.g + dx) : en(m.x + dx)); if (r !== null) return uyari = r; } // gövdenin iç sınırı: kol genişler ya da daralır
    if (t === 'sag') return modulYaz(i, { g: en(m.x + m.g + dx) - m.x });
    if (t === 'sol') { const g = sikistir(yuv(m.x + m.g - en(m.x + dx)), [B.enazG(m), S.SINIR.mg[1]]); return modulYaz(i, { g, x: m.x + m.g - g }); }
    if (t === 'ust') { const h = boy(m.h - dy); return modulYaz(i, { h, h2: h, raf: m.raf }); }
    return modulYaz(i, t === 'ustsol' ? { h: boy(m.h - dy), raf: m.raf } : { h2: boy(m.h2 - dy), raf: m.raf });
  }
  function rafTasi(mi, r, m, dy) {
    const q = d.p.moduller[mi], IH = S.rafBoyu(d.p, q), e = (S.SINIR.bolme + 18) / IH, a = (r ? q.raf[r - 1] : 0) + e, b = (r < q.raf.length - 1 ? q.raf[r + 1] : 1) - e;
    if (a <= b) q.raf[r] = sikistir(Math.round((m.raf[r] * IH + dy) / 5) * 5 / IH, [a, b]);
  }
  svg.addEventListener('keydown', e => {
    const dh = e.target.closest?.('[data-delik]'); if (dh && !e.ctrlKey && !e.metaKey) return delikTus(e, dh);
    const c = (e.ctrlKey || e.metaKey) && e.key.toLowerCase(), dolap = !masaMi();
    if (!c && ['+', '=', '-', '0'].includes(e.key)) { e.preventDefault(); return e.key === '0' ? sigdir() : yakinlas(e.key === '-' ? 1 / 1.4 : 1.4); }
    if (dolap && c === 'a') { e.preventDefault(); secYap(d.p.moduller.map((_, i) => i)); return d.hepsi(); } if (dolap && c === 'd' && secL().length) { e.preventDefault(); return kopyala(); }
    if (e.key === 'Escape' && (surukle || taslak || arac || sec)) { e.preventDefault(); if (surukle) return iptal(); if (taslak || arac) { aracSec(''); uyari = not = ''; durum(); return ciz(); } sec = null; return d.hepsi(); }
    const h = e.target.closest?.('[data-t]'); if (!h || c) return; if (h.dataset.t === 'olcu') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); girisAc(h.dataset.i); } return; }
    if (h.dataset.t === 'taslak') return taslakTus(e);
    const t = h.dataset.t, i = +h.dataset.i, A = e.shiftKey ? 50 : 10, [x, y] = { ArrowLeft: [-A, 0], ArrowRight: [A, 0], ArrowUp: [0, -A], ArrowDown: [0, A] }[e.key] || [];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (t === 'ekle') islem(() => { const k = koseEkle(i); if (k >= 0) sec = { t: 'kose', i: k }; return uyari; }); else if (t === 'kenar') { if (kenarSec() !== i) sec = { t, i }; } else if (t === 'modul' && (e.shiftKey || arac === 'coklu')) secYap(secL().includes(i) ? secL().filter(k => !govde(i).includes(k)) : [...secL(), i]); else if (['kose', 'ayak', 'modul'].includes(t)) sec = { t, i }; return d.hepsi(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && ['kose', 'ayak', 'modul'].includes(t)) { e.preventDefault(); if (e.repeat || e.altKey) return; if (!secili(t, i)) sec = { t, i }; return sil(); }
    if (t === 'kavis' && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); return islem(() => { kavisDene(i, 0); return uyari; }); }
    if (x === undefined) return; e.preventDefault(); if (t === 'kenar') return;
    if (t === 'kose' || t === 'kavis') { // kabul edilmeyen adım geçmişe yazılmaz
      const e0 = structuredClone(d.p), q = d.p.kose[i]; uyari = not = ''; if (t === 'kose') { if (!secili(t, i)) sec = { t, i }; koseTasi(i, q.x + x, q.y + y); } else { const k = K.kenarBilgi(d.p.kose, i), u = (x * k.nx + y * k.ny) / A; if (Math.abs(u) > 0.3) kavisDene(i, k.h + Math.sign(u) * A); }
      if (JSON.stringify(e0) !== JSON.stringify(d.p)) d.kaydet('ok' + t + i, e0); return d.hepsi();
    }
    if (t === 'altkenar') return y ? altTus(i, -y) : undefined; kayit('ok' + t + i); const p = d.p;
    if (t === 'ayak') { sec = { t, i }; ayakTasi(i, p.ayaklar[i].x + x, p.ayaklar[i].y + y); }
    else if (t === 'modul' && (sec?.l?.includes(i) || govde(i).length > 1)) { if (!sec?.l?.includes(i)) sec = { t, i }; grupTasi(secL().map(k => ({ k, x: p.moduller[k].x, y: p.moduller[k].y })), x, -y); }
    else if (t === 'modul') { sec = { t, i }; if (!modulYaz(i, { x: p.moduller[i].x + x, y: p.moduller[i].y - y })) carpti(); } else if (t === 'raf') rafTasi(sec.i, i, structuredClone(p.moduller[sec.i]), -y); else if (t !== 'ekle') kenar(t, i, { ...p.moduller[i] }, x, y);
    hizali = true; d.hepsi(); hizali = false;
  });
  // Okla taşırken aralık kısa süre görünür
  svg.addEventListener('keydown', e => {
    const { t, i } = e.target.dataset || {}; if (!/^Arrow/.test(e.key) || e.ctrlKey || e.metaKey || surukle || !bak || !ARALIK.includes(t) || !svg.querySelector(`[data-t="${t}"][data-i="${i}"]`)) return;
    izDolu = []; iz = izBul(t, +i); izYaz(); clearTimeout(izSure); izSure = setTimeout(izSil, 1500);
  });
  function taslakTus(e) { // klavyeyle kutu çizme
    const [x, y] = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[e.key] || [], q = taslak, L = S.SINIR;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (kutuKoy(q)) svg.querySelector(`.modul[data-i="${sec.i}"]`)?.focus({ preventScroll: true }); return; }
    if (x === undefined) return; e.preventDefault(); if (e.shiftKey) { q.g = sikistir(q.g + x, [L.mg[0], L.g]); q.h = sikistir(q.h + y, [L.mh[0], L.y - q.y]); } else { q.x += x; q.y = sikistir(q.y + y, [0, L.y - q.h]); } q.kotu = typeof S.kutudanModul(d.p, q) === 'string'; ciz();
  }

  // --- İşlemler ---
  // Raf eklenince veya çıkınca üstteki bölmelerin tek kapağa verilmiş kulp ayarı yeni sırasına taşınır (r: yeni ya da çıkan bölme)
  function kulpRaf(i, r, y) {
    const o = d.p.kulpOzel; if (!o) return; d.p.kulpOzel = Object.fromEntries(Object.entries(o).flatMap(([k, v]) => { const [, m, b, son] = k.match(/^(\d+)_(\d+)(.*)$/) || []; if (+m !== i) return [[k, v]]; if (y < 0 && +b === r) return []; return [[`${m}_${+b + (y > 0 ? +b >= r : +b > r) * y}${son}`, v]]; }));
  }
  function kulpKaydir(i, silindi) { // modül silinince veya rafı değişince tek kapağa verilmiş kulp ayarları doğru kapakta kalsın
    const o = d.p.kulpOzel; if (!o) return; const y = {}; for (const [k, v] of Object.entries(o)) { const m = +k.split('_')[0]; if (m === i) continue; y[silindi && m > i ? k.replace(/^\d+/, m - 1) : k] = v; } d.p.kulpOzel = y;
  }
  function sil() {
    const p = d.p, { t, i } = sec || {}; uyari = '';
    if (t === 'kose') { if (p.kose.length <= 3) uyari = 'Tablanın en az üç köşesi olmalı.'; else return islem(() => { const j = es(p.kose, i); if (kose(K.koseSil(p.kose, j >= 0 && p.kose.length > 4 ? [i, j] : [i]))) sec = null; return uyari && 'Köşe silinemedi. ' + uyari; }); }
    else if (t === 'ayak') { kayit(); const j = es(p.ayaklar, i); p.ayaklar = p.ayaklar.filter((_, k) => k !== i && k !== j); sec = null; }
    else if (t === 'modul') { if (p.moduller.length < 2) uyari = 'En az bir modül kalmalı.'; else if (secL().length >= p.moduller.length) uyari = 'En az bir modül kalmalı. Bir modülü seçimden çıkarın.'; else { kayit(); for (const k of [...secL()].sort((a, b) => b - a)) { p.moduller.splice(k, 1); kulpKaydir(k, true); } sec = null; not = 'Modül silindi. Geri al ile döner.'; } }
    d.hepsi(); durum();
  }
  // Tek kapağa verilmiş kulp ayarları kopyaya taşınır; aynalanınca çift kapaklar ve çekmece kulbu yer değiştirir. Dönen: eklenecek ayarlar
  function kulpAl(i, j, ayna, gr) {
    return Object.fromEntries(Object.entries(d.p.kulpOzel || {}).flatMap(([k, v]) => { const [, a, b, t, n] = k.match(/^(\d+)_(\d+)([a-z]+)(\d+)$/) || []; if (+a !== i) return []; const y = structuredClone(v); let m = n; if (ayna) { if (Number.isFinite(y.u)) y.u = 1 - y.u; if (t === 'k' && gr[`${a}_${b}k1`] && !gr[`${a}_${b}k2`]) m = 1 - n; } return [[`${j}_${b}${t}${m}`, y]]; }));
  }
  const hedef = () => secL().length ? secL() : d.p.moduller.map((_, i) => i); // seçim yoksa bütün dolap
  function yeniler(l, ids, ayna) { // kopyaları ekler, seçer ve kulp ayarlarını taşır
    const p = d.p, n = p.moduller.length, gr = ayna && p.kulpOzel ? kur(p).gruplar : {}, o = Object.assign({}, p.kulpOzel, ...ids.map((i, j) => kulpAl(i, n + j, ayna, gr))), no = B.yeniNo(p.moduller) - 1; l = l.map(m => m.birlik ? { ...m, birlik: m.birlik + no } : m); p.moduller = [...p.moduller, ...l]; if (Object.keys(o).length) p.kulpOzel = o; secYap(l.map((_, j) => n + j)); return '';
  }
  function kopyala() {
    islem(p => { const l = p.moduller, ids = secL(), c = ids.map(i => l[i]), a = Math.min(...c.map(m => m.x)), b = Math.max(...c.map(m => m.x + m.g)), x0 = Math.min(...l.map(m => m.x)), x1 = Math.max(...l.map(m => m.x + m.g)), t = Math.max(...l.map(S.ust)), y = Math.min(...c.map(m => m.y)); if (l.length + c.length > 14) return 'En fazla 14 modül eklenebilir.';
      for (const [dx, dy] of [[b - a, 0], [x1 - a, 0], [a - b, 0], [x0 - b, 0], [0, t - y], [x0 - a, t - y]]) { const k = c.map(m => ({ ...structuredClone(m), x: m.x + dx, y: m.y + dy })); if (!S.yerNeden(p, [...l, ...k])) return yeniler(k, ids); } return 'Kopyaya yer kalmadı. Bir modülü küçültün ya da silin.'; });
  }
  function aynala(kopya) { // kopya: çevrilmiş eşini yanına koyar; değilse yerinde çevirir
    islem(p => { const l = p.moduller, ids = hedef(), c = ids.map(i => l[i]), a = Math.min(...c.map(m => m.x)), b = Math.max(...c.map(m => m.x + m.g)), x0 = Math.min(...l.map(m => m.x)), x1 = Math.max(...l.map(m => m.x + m.g));
      if (kopya) { if (l.length + c.length > 14) return `En fazla 14 modül olabilir. Aynalanınca ${l.length + c.length} modül olurdu.`; let n = ''; for (const e of [2 * b, 2 * a, x1 + b, x0 + a]) { const k = c.map(m => S.aynaModul(m, e)), q = S.yerNeden(p, [...l, ...k]); if (!q) return yeniler(k, ids, true); n ||= q; } return n.startsWith('Toplam') ? n : 'Aynalanan modüllere yanında yer yok.'; }
      const y = l.map((m, i) => ids.includes(i) ? S.aynaModul(m, a + b) : m); if (c.every((m, i) => { const q = y[ids[i]]; return q.x === m.x && q.h === m.h; }) && !ids.some(i => Object.keys(p.kulpOzel || {}).some(k => k.startsWith(i + '_')))) return 'Seçtiğiniz parçanın iki yanı aynı, çevirince değişmez. Birkaç modül seçip çevirebilirsiniz.';
      const q = S.yerNeden(p, y); if (q) return q.startsWith('Toplam') ? q : 'Çevrilince yanındaki modüle çarpıyor. Önce onu da seçin.'; if (p.kulpOzel) { const gr = kur(p).gruplar, o = Object.fromEntries(Object.entries(p.kulpOzel).filter(([k]) => !ids.includes(+k.split('_')[0]))); p.kulpOzel = Object.assign(o, ...ids.map(i => kulpAl(i, i, true, gr))); } p.moduller = y; });
  }
  // Birleşik gövdede tek seçim yalnız dokunulan kısmı doldurur, kol ve üst kısım birbirine karışmaz
  function doldur(tur) { const i = sec?.i; if (tekMi() && d.p.moduller[i].birlik) { let n = ''; islem(p => { const r = B.kisimDoldur(p, i, tur); if (r) return r; kulpKaydir(i); n = B.kisimNotu(p, i); }); not = n; return durum(); } islem(p => { const n = new Set(); for (const i of secL()) { const m = structuredClone(p.moduller[i]), q = S.icDoldur(p, m, tur); if (q) n.add(q); else { p.moduller[i] = m; kulpKaydir(i); } } return [...n].join(' '); }); }
  function bolmeCevir(k) {
    const [i, r] = k.split(':').map(Number), m = d.p.moduller[i], b = S.bolmeler(d.p, m)[r]; if (!b) return; kayit(); sec = { t: 'modul', i };
    let t = ((m.hucre[r] || 0) + 1) % 3; if (t === 1 && !B.kapakKonur(d.p, i, r)) { t = 2; not = 'Bu bölmeye kapak konmaz, menteşesi için yanında boydan panel yok.'; } if (t === 2 && (b.h > 900 || (S.egik(m) && b.son))) t = 0; m.hucre[r] = t; if (t === 2 && m.birlik) not = B.cekmeceNotu(d.p, m.birlik); d.hepsi(); // eğimli ve boy bölmeye çekmece olmaz
  }
  function rafSay(m, y) {
    const IH = S.rafBoyu(d.p, m); uyari = '';
    if (y < 0) { if (m.raf.length) { kulpRaf(d.p.moduller.indexOf(m), m.raf.length, -1); m.raf.pop(); m.hucre.length = m.raf.length + 1; } return; }
    const f = [0, ...m.raf, 1], a = f.slice(1).map((b, i) => b - f[i]), i = a.indexOf(Math.max(...a));
    if (a[i] * IH < 2 * S.SINIR.bolme + 36) { uyari = 'Bu yükseklikte yeni rafa yer yok.'; return; }
    m.raf.splice(i, 0, f[i] + a[i] / 2); m.hucre.splice(i, 0, m.hucre[i] === 2 ? 2 : 0); kulpRaf(d.p.moduller.indexOf(m), i, 1);
  }

  // --- Kontroller ---
  const surgu = (id, ad, v, a, b, adim = 10) => `<div class="surgu"><label for="f-${id}">${ad}</label><input type="range" id="f-${id}" min="${a}" max="${b}" step="${adim}" value="${v}"><span class="sayi"><input type="number" id="g-${id}" min="${a / 10}" max="${b / 10}" step="0.1" value="${v / 10}" aria-label="${ad}, santimetre"> cm</span></div>`;
  const kucukResim = (k, o) => {
    let ic, v; if (o.kose) { const y = S.sekilYol(o.kose), b = S.sinirlar(y); v = [b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0]; ic = `<path d="M${y.map(q => q.map(Math.round).join(' ')).join('L')}Z"/>`; }
    else { const x1 = Math.max(...o.moduller.map(m => m.x + m.g)), t = Math.max(...o.moduller.map(S.ust)); v = [0, -t, x1, t]; ic = o.moduller.map(m => `<path d="M${m.x} ${-m.y}h${m.g}V${-m.y - m.h2}L${m.x} ${-m.y - m.h}Z"/>`).join(''); }
    const pay = Math.max(v[2], v[3]) * 0.04; return `<button data-sekil="${k}"><svg viewBox="${v[0] - pay} ${v[1] - pay} ${v[2] + 2 * pay} ${v[3] + 2 * pay}" aria-hidden="true">${ic}</svg><span>${o.ad}</span></button>`;
  };
  const tablaKenari = p => { const t = kur(p).parcalar[0]; return kenarHtml(p, t.kenar, t.kal, 'f', MALZEME[p.malzeme]); };
  function aciForm(i) { // seçili köşenin açısı ve dönen kenar
    const p = d.p, m = p.kose.length, aci = K.koseAci(p.kose, i), D = donI(i), [a, b] = kolAd(i), [az, cok] = K.KENAR.aci, v = Math.round(aci * 10), iki = D.uc === 'iki', neden = iki ? '' : [D.kapali.a && `${a} kenar dönemez, ${D.kapali.a}.`, D.kapali.b && `${b} kenar dönemez, ${D.kapali.b}.`].filter(Boolean).join(' ');
    return `<div class="tkn-olcu"><label for="g-aci">İç açı</label><span class="sayi"><input type="number" inputmode="decimal" id="g-aci" min="${az}" max="${cok}" step="0.1" value="${v / 10}" enterkeyhint="next"> °</span></div>
      <div class="uclu aci-hazir" role="group" aria-label="Hazır açılar">${[90, 120, 135].map(q => `<button type="button" class="btn bos" data-aci="${q}" aria-pressed="${v === q * 10}">${q}°</button>`).join('')}</div>
      <div class="alan"><span id="f-donad">Açı değişince dönen kenar</span><div class="uclu uclu-iki" role="group" aria-labelledby="f-donad">${[['a', a, (i + m - 1) % m], ['b', b, i]].sort((q, z) => /^(Sağ|Alt)/.test(q[1]) - /^(Sağ|Alt)/.test(z[1])).map(([x, ad, k]) => `<button type="button" class="btn bos" data-don="${x}" aria-pressed="${iki || D.uc === x}"${iki || D.kapali[x] ? ' disabled' : ''}>${ad} (${k + 1}.)</button>`).join('')}</div></div>
      <p class="soluk kucuk">${donYazi(i)}.${iki ? ' Köşe simetri ekseninde olduğu için iki kenar birlikte döner.' : ''}${neden ? ' ' + neden : ''} Çizimde oklar açı büyürken gidilen yönü gösterir. Açı köşeden köşeye düz çizgiler arasında ölçülür; kenarın kavisi ve köşenin yuvarlaklığı açıyı değiştirmez.</p>`;
  }
  // Paneldeki açı kutusu: form yeniden çizilmez, tıklanan düğme kaybolmasın. Dönen: uygulandı mı
  function aciKutusu(t) {
    const i = sec.i, e0 = structuredClone(d.p), e = Math.round(K.koseAci(d.p.kose, i) * 10), v = Math.round(t.value * 10); uyari = not = ''; if (t.value === '' || !(v > 0)) uyari = 'Geçerli bir açı yazın.'; else if (v !== e) sayisal('aci', v);
    if (JSON.stringify(e0) !== JSON.stringify(d.p)) { d.kaydet('', e0); d.yeniAdim(); } const y = Math.round(K.koseAci(d.p.kose, i) * 10); t.value = y / 10; form.querySelectorAll('[data-aci]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aci * 10 === y)); d.hafif(); ciz(); durum(); d.sakla(); return !uyari;
  }
  form.addEventListener('keydown', e => { // Enter: uygula, sıradaki köşeye geç (Shift: önceki)
    if (e.key !== 'Enter' || e.target.id !== 'g-aci') return; e.preventDefault(); if (!aciKutusu(e.target)) return e.target.select(); const m = d.p.kose.length, y = e.shiftKey ? -1 : 1, n = not; sec = { t: 'kose', i: (sec.i + y + m) % m, don: y > 0 ? 'b' : 'a' }; not = n; d.hepsi(); const q = form.querySelector('#g-aci'); q?.focus({ preventScroll: true }); q?.select();
  });
  function masaForm(p) {
    const k = sec?.t === 'kose' && p.kose[sec.i], a = sec?.t === 'ayak' && p.ayaklar[sec.i], ks = kenarSec(), q = ks >= 0 && K.kenarBilgi(p.kose, ks), yukari = v => Math.ceil(v / 10) * 10;
    const dugme = (v, l, secik, kapali = []) => l.map(([x, ad]) => `<button type="button" class="btn bos" data-${v}="${x}" aria-pressed="${x === secik}"${kapali.includes(x) ? ' disabled' : ''}>${ad}</button>`).join(''), orta = q && p.simetri && K.esKenar(p.kose, ks) === ks, son = q && (ks + 1) % p.kose.length + 1;
    return `<section data-asama="1"><fieldset><legend>Başlangıç şekli</legend><div class="sekiller">${Object.entries(S.MASA_SEKIL).map(q => kucukResim(...q)).join('')}</div></fieldset>
    <fieldset class="secim-kutu"><legend>${k ? `Seçili köşe (${sec.i + 1}.)` : q ? `Seçili kenar (${ks + 1}.)` : 'Tabla şekli'}</legend>
    ${q ? `${surgu('ku', 'Uzunluk', Math.round(q.c), 100, S.SINIR.masaG)}<p class="soluk kucuk">Köşeden köşeye ölçülür.</p>
      <div class="alan"><span id="f-ucad">Uzunluk değişince oynayan köşe</span><div class="uclu" role="group" aria-labelledby="f-ucad">${dugme('uc', [['a', `${ks + 1}. köşe`], ['b', `${son}. köşe`], ['iki', 'İki yana']], ucu(ks, sec.uc), orta ? ['a', 'b'] : [])}</div></div>
      <p class="soluk kucuk">${ucYazi(ks)}.${orta ? ' Simetri açık olduğu için iki uç birlikte oynar.' : ''} Çizimde oklar gösterir.</p>
      <label class="onay"><input type="checkbox" id="f-dik" ${dik ? 'checked' : ''}><span>Dik köşeler dik kalsın</span></label>
      <div class="alan"><span id="f-kavad">Kenarın biçimi</span><div class="uclu" role="group" aria-labelledby="f-kavad">${dugme('kav', [[0, 'Düz'], [1, 'Dışa kavisli'], [-1, 'İçe kavisli']], Math.sign(q.h))}</div></div>
      ${surgu('kv', 'Kavis derinliği', Math.round(Math.abs(q.h)), 0, yukari(K.kavisEnCok(p.kose, ks)))}${q.h ? `<p class="soluk kucuk">Yay boyu ${cm(Math.round(q.boy))} cm, yarıçapı ${cm(Math.round(q.R))} cm.</p>` : ''}` : k ? aciForm(sec.i) + surgu('r', 'Yuvarlaklık', koseR(sec.i), 0, yukari(Math.min(1000, K.koseEnCok(p.kose, sec.i)))) + '<div class="ikili2"><button class="btn bos" data-is="sil">Köşeyi sil</button><button class="btn bos" data-is="hepsine">Hepsine uygula</button></div>' : '<p class="soluk kucuk">Çizimde köşeleri sürükleyin ya da kenarın ölçüsüne dokunup değer yazın. Kavis vermek için kenara, yuvarlatmak veya silmek için köşeye dokunun. Kenardaki artı yeni köşe ekler.</p>'}
    <label class="onay"><input type="checkbox" id="f-simetri" ${p.simetri ? 'checked' : ''}><span>Sağ ve sol simetrik olsun</span></label></fieldset>
    <fieldset><legend>Ölçü</legend>${surgu('tg', 'Genişlik', p.g, S.SINIR.masaMin, S.SINIR.masaG)}${surgu('td', 'Derinlik', p.d, S.SINIR.masaMin, S.SINIR.masaD)}
    <label class="onay"><input type="checkbox" id="f-oran" ${p.oran ? 'checked' : ''}><span>Genişlik ve derinlik birlikte, aynı oranda değişsin</span></label>${surgu('y', 'Yükseklik', p.y, 350, 1100)}${surgu('kalinlik', 'Tabla kalınlığı', p.kalinlik, 18, 60, 2)}<div class="uclu" role="group" aria-label="Sık kullanılan tabla kalınlıkları">${dugme('kalinlik', [[18, '18 mm'], [30, '30 mm'], [36, '36 mm']], p.kalinlik)}</div><button type="button" class="metin olc-ac" data-rehber aria-haspopup="dialog">Nasıl ölçerim?</button> <button type="button" class="metin olc-ac" data-sigar aria-haspopup="dialog">Evime girer mi?</button></fieldset>
    ${tablaKenari(p)}</section>
    <section data-asama="2">
    ${a ? `<fieldset class="secim-kutu"><legend>Seçili ayak (${sec.i + 1}.)</legend><div class="ikili2"><button class="btn bos" data-is="sil">Ayağı sil</button></div></fieldset>` : ''}
    ${ayakC.galeri()}
    ${p.ayakOzel ? `<button class="btn bos kendi-ayak" data-ayak="ozel" aria-pressed="${p.ayakBicim === 'ozel'}">${p.ayakBicim === 'ozel' ? 'Kendi çizdiğiniz ayak seçili' : 'Kendi çizdiğim ayağa dön'}</button>` : ''}
    ${p.ayakBicim === 'ozel' ? ayakC.html() : p.ayakBicim === 'firkete' ? '' : '<button class="btn" data-is="ayaktasarla">Bu ayağı kendim tasarlayayım</button>'}
    <div class="ikili2"><button class="btn bos" data-is="ayakekle">Ayak ekle</button><button class="btn bos" data-is="ayakoto">Ayakları yerleştir</button></div>
    ${kesonHtml(p, kur(p), 'skes')}</section>
    <section data-asama="3">${SASIRT_HTML}${d.renk('Ahşap', 'malzeme')}
    ${p.ayakBicim === 'firkete' ? '' : `<label class="onay"><input type="checkbox" id="f-ayakMetal" ${p.ayakMetal ? 'checked' : ''}><span>Ayaklar siyah metal olsun</span></label>`}<button type="button" class="btn bos" data-numune-sec aria-haspopup="dialog">Renk numunesi isteyin</button></section>
    <section data-asama="4">
    <div class="alan"><label for="f-yazi">CNC ile kazınacak yazı (isteğe bağlı)</label><input id="f-yazi" maxlength="60" value="${kac(d.yaziAl())}" placeholder="Örneğin bir isim veya tarih" autocomplete="off"></div>
    ${yuzDugme(false)}`;
  }
  const modulRenk = (ad, alan, v) => `<div class="alan"><label for="f-${alan}">${ad}</label><select id="f-${alan}"><option value="">Genel renkle aynı</option>${MALZEME_GRUP.map(([g, l]) => `<optgroup label="${g}">${l.map(([k, m]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${m.ad}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
  const modulRadyo = (ad, alan, l, deger) => `<fieldset><legend>${ad}</legend><div class="secenek">${l.map(([v, a]) => `<label><input type="radio" name="f-${alan}" value="${v}" data-i="${sec.i}" ${deger === v ? 'checked' : ''}><span>${a}</span><small class="fark-sec"></small></label>`).join('')}</div></fieldset>`;
  function dolapForm(p) {
    const m = tekMi() && p.moduller[sec.i], c = sec?.l?.map(i => p.moduller[i]), L = S.SINIR, ayni = a => c.every(q => q[a] === c[0][a]) ? c[0][a] : '';
    const ic = `<div class="ic-doldur" role="group" aria-label="İçini doldur">${Object.entries(S.PARCA).map(([k, q]) => `<button type="button" class="btn bos" data-ic="${k}">${q.ad}</button>`).join('')}${m?.birlik ? '<button type="button" class="btn bos" data-ic="bos">Boş (rafsız, açık)</button>' : ''}</div>`, baslik = c ? `${c.length} modül seçili` : `Seçili ${m?.birlik ? 'kısım' : 'modül'} (${sec?.i + 1}.)`;
    const ortak = S.ortakYan({ ...p, tekPanel: true }).reduce((a, q) => a + (q.sol !== undefined) + (q.sag !== undefined), 0), fark = ortak && fiyat({ ...p, tekPanel: undefined }).toplam - fiyat({ ...p, tekPanel: true }).toplam;
    const yok = '<p class="soluk kucuk">Rafları ve bölmeleri değiştirmek için çizimde bir modüle dokunun.</p>';
    return `<section data-asama="1"><button type="button" class="metin olc-ac" data-rehber aria-haspopup="dialog">Nasıl ölçerim?</button> <button type="button" class="metin olc-ac" data-sigar aria-haspopup="dialog">Evime girer mi?</button><fieldset><legend>Başlangıç düzeni</legend><div class="sekiller">${Object.entries(S.DOLAP_SEKIL).map(q => kucukResim(...q)).join('')}</div></fieldset>
    
    ${c ? `<fieldset class="secim-kutu"><legend>${baslik}</legend><p class="soluk kucuk">Birini sürükleyince hepsi birlikte taşınır. Tek modüle dönmek için birine dokunun.</p>${surgu('cd', 'Derinlik', c.at(-1).d, ...L.md)}<button class="btn bos" data-is="panelkaldir">Aradaki paneli kaldır</button><p class="soluk kucuk">Birbirine değen modüller tek gövde olur; L, T ve U biçimleri kurulur.</p></fieldset>` : ''}
    ${m ? `<fieldset class="secim-kutu"><legend>${m.birlik ? `Birleşik gövde, seçili kısım (${sec.i + 1}.)` : `Seçili modül (${sec.i + 1}.)`}</legend>
      ${m.birlik ? '<p class="soluk kucuk">Gövde tek parçadır, birlikte taşınır ve silinir. Ölçü ve iç düzen dokunduğunuz kısma uygulanır. Kısımların arasındaki kenarı sürükleyince kolun genişliği, alt kenarı çekince boyu değişir.</p>' : ''}${surgu('mg', 'Genişlik', m.g, B.enazG(m), L.mg[1])}${m.egimli ? surgu('mh', 'Sol boy', m.h, ...L.mh) + surgu('mh2', 'Sağ boy', m.h2, ...L.mh) : surgu('mh', 'Yükseklik', m.h, ...L.mh)}${surgu('md', 'Derinlik', m.d, ...L.md)}${surgu('my', 'Yerden', m.y, 0, 2300)}
      ${m.birlik ? '<button class="btn bos" data-is="panelkoy">Aradaki paneli geri koy</button>' : `<label class="onay"><input type="checkbox" id="f-egimli" ${m.egimli ? 'checked' : ''}><span>Üstü eğimli olsun (çatı veya merdiven altı)</span></label>`}</fieldset>`
      : c ? '' : '<p class="soluk kucuk">Çizimin altındaki raftan bir parçayı sürükleyin ya da boş bir yerde çekerek kutu çizin. Modülü sürükleyip taşıyın, kenarından tutup boyutlandırın, taşan kısmın altından çekip gövdeyi yere kadar uzatın, ölçüsüne dokunup değer yazın, boş yere dokunup ya da çizimdeki “Modül ekle” düğmesine basıp parça seçin. Seçtiğiniz modülü çizimden kopyalayıp silebilirsiniz (Delete tuşu da siler). Havada bıraktığınız modül duvara asılır.</p>'}
    <fieldset><legend>Aynala</legend><div class="ikili2"><button class="btn bos" data-is="aynakopya">Eşini yanına koy</button><button class="btn bos" data-is="ayna">Yerinde çevir</button></div><p class="soluk kucuk">${c || m ? 'Seçtiğiniz modüllere uygulanır.' : 'Bütün dolaba uygulanır. Bir bölümü için önce modül seçin.'}</p></fieldset>
    ${d.duvar()}
    <div><label class="onay"><input type="checkbox" id="f-tekPanel" ${p.tekPanel ? 'checked' : ''}><span>Bitişik modüller tek yan panel paylaşsın</span></label>
    <p class="soluk kucuk">${ortak ? `${ortak} yan panel ${p.tekPanel ? 'ortak kullanılıyor' : 'ortak kullanılabilir'}${fark > 0 ? `, ${tl(fark)} ${p.tekPanel ? 'daha uygun' : 'tasarruf edilir'}` : ''}. Paylaşan modüller sonradan ayrı ayrı taşınamaz.` : 'Şu an paylaşılacak yan panel yok. Modüller bitişik ve aynı renkte olmalı; uzun olan, kısa olandan sığ olmamalı. Üstü eğimli modül kendi panelini korur.'}</p></div></section>
    <section data-asama="2">${c ? `<fieldset class="secim-kutu"><legend>${baslik}</legend><p class="soluk kucuk">Hepsinin içini aynı düzenle doldurun:</p>${ic}</fieldset>` : m ? `<fieldset class="secim-kutu"><legend>${baslik}</legend>
      ${modulRadyo(`Bu ${m.birlik ? 'kısmın' : 'modülün'} arkalığı`, 'arkaliksiz', [['', 'Var'], ['yok', 'Yok']], m.arkaliksiz ? 'yok' : '')}
      ${modulRadyo(`Bu ${m.birlik ? 'kısmın' : 'modülün'} aydınlatması`, 'led', [['', 'LED yok'], ['1', 'Raf altı LED']], m.led ? '1' : '')}${p.moduller.some(q => q.led) ? d.secim('Işık rengi (bütün dolap)', 'isik', ISIK, p.isik || 'sicak') : ''}
      <p class="soluk kucuk">${m.birlik ? 'Hazır iç düzen (yalnız bu kısma uygulanır, gövdenin öbür kısımları değişmez):' : 'Hazır iç düzen:'}</p>${ic}
      <div class="adim"><span id="f-rafad">Raf sayısı</span><div role="group" aria-labelledby="f-rafad"><button data-raf="-1" ${m.raf.length ? '' : 'disabled'} aria-label="Raf azalt">−</button><output>${m.raf.length}</output><button data-raf="1" aria-label="Raf artır">+</button></div></div>
      ${m.raf.length ? modulRadyo(`Bu ${m.birlik ? 'kısmın' : 'modülün'} rafları`, 'camRaf', [['', 'Ahşap raf'], ['cam', 'Cam raf']], m.camRaf ? 'cam' : '') + `<p class="soluk kucuk">${CAM_RAF_KURAL} Serbest tasarımda cam raf iki açık bölmenin arasında olur.</p>` : ''}
      ${(h => h && h + nasil)(satir(m.birlik ? 'Seçili kısım' : 'Seçili modül', modulKapasite(p, m)))}
      <p class="soluk kucuk">Bölmeye dokundukça açık, kapaklı ve çekmeceli olur. Rafları çizimde sürükleyebilirsiniz.</p>
      <div class="hucreler" style="grid-template-columns:minmax(0,1fr)">${m.hucre.map((t, r) => `<button data-bol="${sec.i}:${r}" class="t${t}" aria-label="Alttan ${r + 1}. bölme: ${TUR[t]}"></button>`).reverse().join('')}</div>
      <p class="aciklama kucuk"><i class="t0"></i>Açık <i class="t1"></i>Kapaklı <i class="t2"></i>Çekmeceli</p>
      ${m.hucre.includes(1) ? `<div class="alan"><label for="f-acilim">Bu ${m.birlik ? 'kısmın' : 'modülün'} kapak açılışı</label><select id="f-acilim"><option value="">Genel açılışla aynı</option>${Object.entries(ACILIM).map(([k, a]) => `<option value="${k}" ${m.acilim === k ? 'selected' : ''}>${a}</option>`).join('')}</select></div>` : ''}${m.aski || S.bolmeler(p, m).some(b => b.h > 900) ? `<label class="onay"><input type="checkbox" id="f-aski" ${m.aski ? 'checked' : ''}><span>Boy bölmeye askı borusu konsun</span></label>` : ''}</fieldset>` : yok}
    ${p.moduller.some(m => m.hucre.includes(1)) ? d.secim('Kapak açılışı', 'acilim', ACILIM) : ''}${d.secim('Yere basan modüllerin ayağı', 'ayak', d.SEC.ayak)}</section>
    <section data-asama="3">${m || c ? `<fieldset class="secim-kutu"><legend>${m?.birlik ? 'Birleşik gövde, bütün kısımları' : baslik}</legend>${modulRenk(c ? 'Seçili modüllerin gövdesi' : m.birlik ? 'Gövdenin rengi' : 'Bu modülün gövdesi', 'malzeme', c ? ayni('malzeme') : m.malzeme)}${modulRenk(c ? 'Seçili modüllerin kapakları' : m.birlik ? 'Kapaklarının rengi' : 'Bu modülün kapakları', 'kapakMalzeme', c ? ayni('kapakMalzeme') : m.kapakMalzeme)}</fieldset>` : ''}
    ${SASIRT_HTML}${d.renk('Gövde', 'malzeme')}${d.renk('Kapak ve çekmece', 'kapakMalzeme')}<button type="button" class="btn bos" data-numune-sec aria-haspopup="dialog">Renk numunesi isteyin</button></section>
    <section data-asama="4">${d.secim('Kapak yüzeyi', 'kapak', d.SEC.kapak)}${m && m.hucre.includes(1) && (m.acilim || p.acilim) !== 'kepenk' ? modulRadyo(`Bu ${m.birlik ? 'kısmın' : 'modülün'} kapak yüzeyi`, 'kapakYuz', [['', 'Genel seçimle aynı'], ...Object.entries(KAPAK_TEK)], m.kapakYuz || '') : ''}${m ? kavisC.html() : '<p class="soluk kucuk">Yan panel kavisi için çizimde bir modüle dokunun.</p>'}${p.moduller.some(m => S.egik(m) && m.hucre.at(-1) === 1) ? '<p class="soluk kucuk">Eğimli kapaklar düz yapılır.</p>' : ''}${p.moduller.some(m => m.hucre.includes(2)) ? d.secim('Çekmece yüzeyi (CNC)', 'cekmeceYuzey', d.SEC.cnc, cekmeceYuzeyi(p)) : ''}${d.secim('Kulp', 'kulp', d.SEC.kulp, kulpAyari(p, 'kapak').model)}${donanimAdedi(kur(p)).mentese ? d.secim('Menteşe', 'mentese', d.SEC.mentese) : ''}${donanimAdedi(kur(p)).ray ? d.secim('Çekmece rayı', 'ray', d.SEC.ray) : ''}${yuzDugme(p.moduller.some(m => m.hucre.some(Boolean)), d.kulpOzet())}`;
  }
  const durumHtml = n => `${[uyari, ...n.hata].filter(Boolean).map(t => `<p class="not kotu">${t}</p>${t.includes('ayak tablanın dışına') ? '<button type="button" class="btn bos" data-is="ayakoto">Ayakları yerleştir</button>' : ''}`).join('')}${[not, ...n.bilgi].filter(Boolean).map(t => `<p class="not">${t}</p>`).join('')}`;
  let sonDurum = '', sonSec = '';
  function durum() { d.cizNeden(uyari); const e = form.querySelector('.ser-durum'), h = durumHtml(S.denetle(d.p)); if (e && h !== sonDurum) e.innerHTML = sonDurum = h; }
  function formCiz() {
    const p = d.p, o = document.activeElement, od = form.contains(o) && (o.id ? '#' + o.id : ['is', 'ic', 'raf', 'bol', 'sekil', 'ayak', 'uc', 'kav', 'aci', 'don'].filter(k => o.dataset[k]).map(k => `[data-${k}="${o.dataset[k]}"]`)[0] || (o.name && `[name="${o.name}"]:checked`));
    const f = fiyat(p), n = S.denetle(p); if (sec && ![sec.i, ...(sec.l || [])].every(i => ({ kose: p.kose, kenar: p.kose, ayak: p.ayaklar, modul: p.moduller })[sec.t]?.[i])) sec = null;
    form.innerHTML = `<div class="tas-bas">${`<fieldset class="tur" data-asama="1"><legend>Ne tasarlıyorsunuz?</legend><div class="secenek"><label><input type="radio" name="f-tur" value="smasa" ${masaMi() ? 'checked' : ''}><span>Masa</span></label><label><input type="radio" name="f-tur" value="sdolap" ${masaMi() ? '' : 'checked'}><span>Dolap ve raf</span></label></div></fieldset>`}${gecmisHtml('f', d.gecmisVar(), d.ileriVar())}</div>
    <div class="t-uyari" role="status"></div>
    <div role="status" class="ser-durum">${sonDurum = durumHtml(n)}</div>
    ${masaMi() ? masaForm(p) : dolapForm(p)}
    ${kabloHtml(p, kur(p))}
    <details ${detay ? 'open' : ''}><summary>Fiyat nasıl oluşuyor?</summary><dl class="kalem">${kalemHtml(f)}</dl><p class="soluk kucuk">Montaj dahildir. Fiyat yerinde ölçüden sonra kesinleşir.</p></details></section>`;
    const yeniSec = sec ? sec.t + sec.i : ''; if (yeniSec !== sonSec && sec) { const a = d.asama(); if (sec.t === 'kose' || sec.t === 'kenar') d.asamaSec(1); else if (sec.t === 'ayak') d.asamaSec(2); else if (sec.t === 'modul' && a === 4) d.asamaSec(1); } sonSec = yeniSec;
    if (od) form.querySelector(od)?.focus({ preventScroll: true });
  }
  const sayisal = (id, v) => { // sürgü ve sayı kutusu
    const p = d.p, m = p.moduller?.[sec?.i];
    if (id === 'tg' || id === 'td') { // çizilen şekli ölçüye getir
      const L = S.SINIR, iz = JSON.stringify([p.kose, p.ayaklar]); if (olcekIlk && olcekIlk.iz !== iz) olcekIlk = null; olcekIlk ??= structuredClone({ kose: p.kose, ayaklar: p.ayaklar, g: p.g, d: p.d }); const o = olcekIlk;
      let g = id === 'tg' ? sikistir(v, [L.masaMin, L.masaG]) : p.oran ? o.g * v / o.d : o.g, e = id === 'td' ? sikistir(v, [L.masaMin, L.masaD]) : p.oran ? o.d * v / o.g : o.d;
      if (p.oran) { const k = sikistir(g / o.g, [Math.max(L.masaMin / o.g, L.masaMin / o.d), Math.min(L.masaG / o.g, L.masaD / o.d)]); g = o.g * k; e = o.d * k; }
      if (!S.tablaOlcekle(p, o, g, e)) uyari = K.kavisli(p.kose) ? 'Bu ölçüye kavisli kenarlar sığmıyor. Önce kavisi azaltın ya da kenarı düzleştirin.' : 'Bu ölçüde köşeler birbirine giriyor. Önce bir iki köşe silin.';
      for (const [a, w] of [['tg', p.g], ['td', p.d]]) if (a !== id) { form.querySelector('#f-' + a).value = w; form.querySelector('#g-' + a).value = w / 10; }
      o.iz = JSON.stringify([p.kose, p.ayaklar]); return id === 'tg' ? p.g : p.d;
    }
    if (id === 'r') { koseYuvarla(sec.i, v); return koseR(sec.i); }
    if (id === 'aci') { aciYaz(sec.i, Math.round(v)); return Math.round(K.koseAci(d.p.kose, sec.i) * 10); }
    if (id === 'ku') { kenarYaz(sec.i, v); return Math.round(K.kenarBilgi(d.p.kose, sec.i).c); }
    if (id === 'kv') { kavisDene(sec.i, v < 0 ? v : v * (Math.sign(p.kose[sec.i].kav || 0) || sec.yon || 1)); return Math.round(Math.abs(d.p.kose[sec.i].kav || 0)); }
    if (id === 'y') return p.y = sikistir(v, [350, 1100]); if (id === 'kalinlik') return p.kalinlik = sikistir(Math.round(v / 2) * 2, [18, 60]);
    if (id === 'cd') { for (const i of secL()) modulYaz(i, { d: v }); uyari ||= sinirNeden('md', v); return p.moduller[sec.i].d; }
    if (id === 'my' && m.birlik) { const ids = govde(sec.i); if (!grupTasi(ids.map(k => ({ k, x: p.moduller[k].x, y: p.moduller[k].y })), 0, v - m.y)) uyari ||= 'Gövde buraya taşınamıyor.'; return p.moduller[sec.i].y; } // gövde bütün olarak kalkar
    const a = id.slice(1), neden = sinirNeden(id, v); engel = ''; if (!modulYaz(sec.i, id === 'mh' && !m.egimli ? { h: v, h2: v } : { [a]: v })) uyari ||= engel; uyari ||= neden; return p.moduller[sec.i][a];
  };
  const kavDugme = () => { const y = Math.sign(d.p.kose[sec.i].kav || 0); form.querySelectorAll('[data-kav]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.kav === y)); };
  form.addEventListener('input', e => {
    const t = e.target, id = t.id.slice(2); uyari = '';
    if (t.type === 'range' && id in ayakC.birim) { kayit(id); const v = ayakC.sayi(id, +t.value), b = ayakC.birim[id]; form.querySelector('#b-' + id).textContent = b === 'cm' ? cm(v) + ' cm' : v + b; ayakC.yenile(); d.hafif(); ciz(); }
    else if (t.type === 'range') { kayit(id); cekiyor = true; const v = sayisal(id, +t.value); cekiyor = false; if (id === 'kv') kavDugme(); form.querySelector('#g-' + id).value = v / 10; d.hafif(); ciz(); }
    else if (id === 'yazi') { kayit('yazi'); d.yaziKisa(t.value); }
  });
  form.addEventListener('change', e => {
    const t = e.target, id = t.id.slice(2), p = d.p; if (kesonDegisti(t, kur(p), islem) || kabloDegisti(t, kur(p), islem)) return;
    if (id === 'dik') { dik = t.checked; ciz(); return formCiz(); }
    if (t.name === 'f-tur') { kayit(); sec = null; gorus = null; aracSec(''); d.p = d.turOku(t.value) || (t.value === 'smasa' ? S.masaBasla('dik', { malzeme: p.malzeme }) : S.dolapBasla('daginik', { malzeme: p.malzeme })); d.duvarTasi(p, d.p); return d.hepsi(true); } // öbür türde son çizilen geri gelir
    if (t.type === 'range') { olcekIlk = null; if (id in ayakC.birim) S.ayaklariSigdir(p); d.yeniAdim(); return d.hepsi(); }
    if (id === 'kenarOlcu' || id === 'kenarDerin') { kayit(); kenarOlcuYaz(p, id, +t.value); return d.hepsi(); }
    if (id === 'aci') return void aciKutusu(t);
    if (t.type === 'number') { if (!(+t.value > 0) && !['my', 'r', 'kv'].includes(id) || t.value === '') { t.value = form.querySelector('#f-' + id).value / 10; return; } kayit(); const v = sayisal(id, t.value * 10); olcekIlk = null; t.value = v / 10; form.querySelector('#f-' + id).value = v; if (id === 'kv') kavDugme(); d.hafif(); ciz(); return d.sakla(); } // form yeniden çizilmez, tıklanan düğme kaybolmasın
    if (id === 'yazi') return d.sakla(); if (id === 'dosya') return;
    kayit(); const m = p.moduller?.[sec?.i]; if (id === 'tekPanel') { if (t.checked) p.tekPanel = true; else delete p.tekPanel; return d.hepsi(); }
    if (['f-kapakYuz', 'f-camRaf', 'f-arkaliksiz', 'f-led'].includes(t.name)) { modulSecim(m, t.name.slice(2), t.value); return d.hepsi(); }
    if (t.type === 'radio') { const a = t.name.slice(2); serbestSecim(p, a, t.value, boyYenile);
      if (a === 'acilim') { d.hepsi(); return d.acGoster(); } }
    else if (id === 'ayumusak') p.ayakOzel.yumusak = t.checked;
    else if (id === 'acilim') { if (t.value) m.acilim = t.value; else delete m.acilim; d.hepsi(); return d.acGoster(); }
    else if (id === 'simetri') { p.simetri = t.checked; if (t.checked && !S.simetrikYap(p)) { p.simetri = false; uyari = 'Bu şekil simetrik yapılamadı. Önce birkaç köşe silin.'; } sec = null; }
    else if (id === 'ayakMetal' || id === 'oran') p[id] = t.checked;
    else if (id === 'aski') { if (t.checked) m.aski = true; else delete m.aski; }
    else if (id === 'egimli') { m.egimli = t.checked; if (t.checked) { if (!modulYaz(sec.i, { h2: m.h + 300 })) modulYaz(sec.i, { h2: m.h - 200 }); } else modulYaz(sec.i, { h: Math.min(m.h, m.h2), h2: Math.min(m.h, m.h2) }); p.moduller[sec.i].hucre = p.moduller[sec.i].hucre.map((c, r, l) => t.checked && r === l.length - 1 && c === 2 ? 1 : c); }
    else if (id === 'malzeme' || id === 'kapakMalzeme') for (const i of secL()) { const q = p.moduller[i]; if (t.value) q[id] = t.value; else delete q[id]; }
    d.hepsi();
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const p = d.p, is = b.dataset.is;
    if (kesonTikla(b, kur(p), islem) || kabloTikla(b, kur(p), islem)) return; if (b.dataset.kalinlik) return void islem(q => { q.kalinlik = +b.dataset.kalinlik; });
    if (b.dataset.yuzac) return d.yuzAc(b.dataset.yuzac);
    if (b.dataset.sigdir) return d.sigdir();
    if (b.id === 'f-geri' || b.id === 'f-ileri') { sec = null; uyari = not = ''; taslak = null; ayakC.birak(); b.id === 'f-geri' ? d.geri() : d.ileriAl(); }
    else if (b.dataset.sekil) { kayit(); sec = null; gorus = null; aracSec(''); const o = masaMi() ? { malzeme: p.malzeme, y: p.y, kalinlik: p.kalinlik, ayakMetal: p.ayakMetal, yazi: '', oran: p.oran, ayakBicim: p.ayakBicim, ayakOzel: p.ayakOzel, desen: p.desen, ...(p.keson && { keson: { ...p.keson } }), ...(p.kenarBicim && { kenarBicim: p.kenarBicim, kenarOlcu: p.kenarOlcu, kenarDerin: p.kenarDerin }) } : { malzeme: p.malzeme, kapakMalzeme: p.kapakMalzeme, kapak: p.kapak, kulp: p.kulp, ayak: p.ayak, acilim: p.acilim, cekmeceYuzey: p.cekmeceYuzey, kulpAyar: p.kulpAyar, desen: p.desen, ...(p.tekPanel && { tekPanel: true }) }; d.p = (masaMi() ? S.masaBasla : S.dolapBasla)(b.dataset.sekil, o); d.duvarTasi(p, d.p); if (d.p.desen?.length) desenSigdir(d.p); d.hepsi(true); }
    else if (b.dataset.ayak || is === 'ayaktasarla') { // ayak modeli değişince gövde/dört ayak düzeni gerekiyorsa yenilenir
      kayit(); const eski = govdeMi(p); ayakC.birak(); if (is) { p.ayakOzel = kopyaAyak(p); p.ayakBicim = 'ozel'; } else if (b.dataset.ayak === p.ayakBicim) return; else p.ayakBicim = b.dataset.ayak;
      if (ayakYerlestir(p, eski)) sec = null; d.hepsi(); d.ucGoster(); if (is) form.querySelector('.ayak-tasarim').scrollIntoView({ block: 'start' });
    }
    else if (b.dataset.uc) { sec = { ...sec, uc: b.dataset.uc }; ciz(); formCiz(); }
    else if (b.dataset.don) { sec = { ...sec, don: b.dataset.don }; ciz(); formCiz(); }
    else if (b.dataset.aci) islem(() => { aciYaz(sec.i, b.dataset.aci * 10); return uyari; });
    else if (b.dataset.kav) islem(() => { kavisSec(sec.i, +b.dataset.kav); return uyari; });
    else if (is && ayakC.islem(is)) return;
    else if (b.dataset.bol) bolmeCevir(b.dataset.bol); else if (is === 'panelkaldir' || is === 'panelkoy') panel(is === 'panelkaldir'); else if (b.dataset.ic) doldur(b.dataset.ic); else if (is === 'ayna' || is === 'aynakopya') aynala(is === 'aynakopya');
    else if (b.dataset.raf) { kayit(); rafSay(p.moduller[sec.i], +b.dataset.raf); not = B.kisimNotu(p, sec.i); d.hepsi(); }
    else if (is === 'sil') sil();
    else if (is === 'hepsine') islem(() => { const n = structuredClone(p.kose); n.forEach(k => k.r = n[sec.i].r); kose(n); return uyari; });
    else if (is === 'ayakoto') { const ustte = b.closest('.ser-durum'); kayit(); p.ayaklar = S.otoAyak(p.kose, p); sec = null; d.hepsi(); if (ustte && !form.contains(document.activeElement)) svg.focus({ preventScroll: true }); } // uyarıdaki düğme kaybolunca odak çizime
    else if (is === 'ayakekle') { if (p.ayaklar.length >= 8) uyari = 'En fazla 8 ayak eklenebilir.'; else { kayit(); const yol = S.sekilYol(p.kose), bos = [[0, 0], [0, -200], [0, 200], [300, 0], [-300, 0], [450, 150], [-450, 150], [150, -150]].map(([x, y]) => ({ x, y })).find(q => S.ayakSigar(yol, q, p) && p.ayaklar.every(a => Math.hypot(a.x - q.x, a.y - q.y) > 2 * ayakR(p) + 30)); if (bos) { p.ayaklar.push(bos); sec = { t: 'ayak', i: p.ayaklar.length - 1 }; } else uyari = 'Yeni ayağa boş yer bulunamadı.'; } d.hepsi(); }
  });
  form.addEventListener('toggle', e => detay = e.target.open, true);
  new ResizeObserver(() => { if (menu && menu.dataset.boy !== kapBoyu()) menuKapat(); if (form.offsetParent || svg.offsetParent) { bak = null; ciz(); } }).observe(svg.parentElement);
  return { islem, ciz, form: formCiz, onizle, bolmeCevir, durum, olc, not: t => { not = t; durum(); }, birak: () => { sec = null; gorus = null; uyari = not = ''; aracSec(''); ayakC.birak(); }, hata: () => S.denetle(d.p).hata };
}
