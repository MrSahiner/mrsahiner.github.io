// "Köşe dolabı yap" bölümü: Boyut adımında kapalı gelir. Seçim, ölçüler, küçük plan ve kol seçici. Kurallar kose.js'tedir
import { TIPLER, cm } from './mobilya.js';
import { KOSE, KOSE_TIP, konum, koseYap, koseKaldir, koseNotlari, yeterliYap, erisimAc } from './kose.js';
import { planSvg } from './kose-cizim.js';
import { dolapUyari } from './dolap.js';

const TUR = { kor: 'Kör köşe', lraf: 'L raflı köşe' }, YON = { sol: 'Sol köşe', sag: 'Sağ köşe' };
// d: { p, k, uygula(f, alan), kaydet, hafif, hepsi, duzelt(), kol (okunur/yazılır), yenile() }
export function koseFormKur(d) {
  let acik = false;
  const sec = (ad, alan, l, v) => `<fieldset><legend>${ad}</legend><div class="secenek">${Object.entries(l).map(([a, t]) => `<label><input type="radio" name="ks-${alan}" value="${a}"${v === a ? ' checked' : ''}><span>${t}</span><small class="fark-sec"></small></label>`).join('')}</div></fieldset>`;
  const surgu = (ad, alan, [a, b], v) => `<div class="surgu"><label for="ks-${alan}">${ad}</label><input type="range" id="ks-${alan}" min="${a}" max="${b}" step="1" value="${v}"><span class="sayi"><input type="number" id="ksn-${alan}" min="${a / 10}" max="${b / 10}" step="0.1" value="${v / 10}" aria-label="${ad}, santimetre"> cm</span></div>`;
  const ozet = p => { const k = konum(p); return `arka duvar ${cm(Math.round(k.duvar1))} cm, yan duvar ${cm(Math.round(k.duvar2))} cm`; };
  function html() {
    const p = d.p, K = p.kosede; if (!KOSE_TIP.includes(p.tip)) return '';
    if (!K) return `<details class="kose-dolap"${acik ? ' open' : ''}><summary>Köşe dolabı yap (isteğe bağlı)</summary><p class="soluk kucuk">İki duvara yaslanan dolap: şimdiki dolabınız arka duvarda aynen kalır, yan duvara ikinci bir kol eklenir. Kol hangi yanda olsun?</p><div class="ikili2"><button type="button" class="btn bos" data-ks="yap:sol">Sol köşe</button><button type="button" class="btn bos" data-ks="yap:sag">Sağ köşe</button></div></details>`;
    const S = TIPLER[p.tip], kor = K.tur === 'kor';
    return `<details class="kose-dolap" open><summary>Köşe dolabı <span class="soluk" id="ks-ozet">${ozet(p)}</span></summary>
    ${sec('İkinci kolun yeri', 'yon', YON, K.yon)}${sec('Köşe türü', 'tur', TUR, K.tur)}
    <p class="soluk kucuk">${kor ? '1. kol köşeye dayanır; 2. kolun arkasında kalan kısım kör alandır. Arka duvar boyu 1. kolun enidir.' : 'Köşede iki duvara yaslanan açık L raflar olur. Arka duvar boyu 1. kol, raf ağzı ve 2. kol derinliğinin toplamıdır.'}</p>
    ${surgu('2. kolun eni', 'g', S.g, K.g)}${surgu('2. kolun derinliği', 'd', S.d, K.d)}${kor ? surgu('Köşe dolgusu', 'dolgu', KOSE.dolgu, K.dolgu) : surgu('L rafın ağzı', 'agiz', KOSE.agiz, K.agiz) + `<div class="adim"><span id="ks-ra">Köşedeki ara raf</span><div role="group" aria-labelledby="ks-ra"><button type="button" data-ks="raf:-1"${K.raf <= 0 ? ' disabled' : ''} aria-label="Köşe rafı azalt">−</button><b>${K.raf}</b><button type="button" data-ks="raf:1"${K.raf >= 8 ? ' disabled' : ''} aria-label="Köşe rafı artır">+</button></div></div>`}
    <p class="soluk kucuk">${kor ? 'Dolgu, iki kolun kapak ve kulpları çarpışmasın diye köşede bırakılan çıtadır.' : 'Ağız, L rafın iki ön kenarının görünen boyudur.'}</p>
    <figure class="kose-plan"><div id="ks-plan">${planSvg(p)}</div><figcaption class="kucuk soluk">Plan, üstten bakış. Ölçüler cm.</figcaption></figure>
    <button type="button" class="metin" data-ks="kaldir">Köşeyi kaldır, düz dolaba dön</button></details>`;
  }
  // Seçili kol: bütün sütun ve bölüm araçları bu kolda çalışır
  const kolSec = (not = 'Aşağıdaki araçlar seçili kolda çalışır.') => d.p.kosede ? `<div class="kose-kol"><div class="ikili" role="group" aria-label="Hangi kol düzenleniyor?">${[1, 2].map(n => `<button type="button" data-ks="kol:${n}" aria-pressed="${d.kol === n}">${n}. kol</button>`).join('')}</div><p class="soluk kucuk">${d.kol === 1 ? 'Arka duvar.' : 'Yan duvar.'} ${not}</p></div>` : '';
  const uyariHtml = () => { const p = d.p, l = koseNotlari(p, d.k); return [...l.map(q => `<div class="kose-not"><p class="not dikkat">${q.t}</p>${q.is ? `<button type="button" class="btn bos" data-ks="${q.is}">${q.ad}</button>${q.is === 'erisim' ? '<button type="button" class="btn bos" data-ks="lraf">L raflı köşeye çevir</button>' : ''}` : ''}</div>`), ...dolapUyari(p).slice(l.length).map(t => `<p class="not dikkat">${t}</p>`)].join(''); };
  const koy = (a, v) => q => { q.kosede[a] = v; };
  const turKoy = v => q => { const e = konum(q).duvar1; q.kosede.tur = v; const y = konum(q).duvar1; return Math.abs(e - y) > 1 ? `Arka duvarda kaplanan boy ${cm(Math.round(e))} cm yerine ${cm(Math.round(y))} cm oldu; 1. kolun eni değişmedi.` : ''; };
  function tikla(b) {
    const [is, v] = b.dataset.ks.split(':');
    if (is === 'kol') { d.kol = +v; return d.yenile(); }
    if (is === 'yap') { acik = true; d.uygula(q => koseYap(q, v)); return; }
    if (is === 'kaldir') { d.kol = 1; d.uygula(q => { koseKaldir(q); return '2. kol kaldırıldı. “Geri al” ile döner.'; }); }
    else if (is === 'raf') d.uygula(q => { q.kosede.raf += +v; });
    else if (is === 'yeter') d.uygula(q => yeterliYap(q)); else if (is === 'erisim') d.uygula(erisimAc); else if (is === 'lraf') d.uygula(turKoy('lraf'));
  }
  // Sürgüde form yeniden çizilmez; döner: bu bölümün alanıysa true
  function girdi(t) {
    if (!/^ks-/.test(t.id) || t.type !== 'range') return false; const a = t.id.slice(3); d.sur(q => { q.kosede[a] = +t.value; }, 'ks-' + a); const n = document.getElementById('ksn-' + a); if (n) n.value = d.p.kosede[a] / 10; yenile(); return true;
  }
  function degisti(t) {
    if (t.type === 'radio' && /^ks-/.test(t.name)) { const a = t.name.slice(3); d.uygula(a === 'tur' ? turKoy(t.value) : koy(a, t.value)); return true; }
    if (!/^ksn?-/.test(t.id)) return false; const a = t.id.slice(t.id.indexOf('-') + 1); if (t.type === 'range') { d.bitir(); return true; }
    if (!(+t.value > 0)) { t.value = d.p.kosede[a] / 10; return true; } d.sur(koy(a, Math.round(t.value * 10))); d.sakla(); for (const b of ['g', 'd', 'dolgu', 'agiz']) { const n = document.getElementById('ksn-' + b), s = document.getElementById('ks-' + b); if (n) n.value = s.value = d.p.kosede[b], n.value = d.p.kosede[b] / 10; } yenile(); return true; // form yeniden çizilmez: aynı anda tıklanan düğme kaybolmaz
  }
  function yenile() { const p = d.p, pl = document.getElementById('ks-plan'); if (!pl || !p.kosede) return; const a = JSON.stringify(p); if (pl._a === a) return; pl._a = a; pl.innerHTML = planSvg(p); document.getElementById('ks-ozet').textContent = ozet(p); }
  return { html, kolSec, uyariHtml, tikla, girdi, degisti, yenile, ac: v => acik = v };
}
