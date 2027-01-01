// İç düzen adımı: şemadan sütun ve bölüm seçme, bölüm ekleme ve taşıma, kapak takma, hazır düzenler
import { T, ACILIM, cm } from './mobilya.js';
import { BOLUM, SECENEK, DUZEN, LIM, bolumler, sayili, secenek, yerler, kolBoy, kolDer, kapakBul, bolumUyari, bolumEkle, bolumSil, bolumTasi, bolumTur, bolumSecenek, bolumSayi, bolumBoy, kolonEn, kolonOlcu, kolonEkle, kolonSil, kolonTasi, kapakKoy, kapakKaldir, rafKaydir, dikmeKaydir, duzenUygula } from './dolap.js';

const y1 = v => Math.round(v * 10) / 10, sayiAdi = t => BOLUM[t].ic === 'cekmece' ? 'Çekmece sayısı' : BOLUM[t].ic === 'ayakkabi' ? 'Kat sayısı' : 'Raf sayısı';
const ad = (t, kisa) => kisa && BOLUM[t].kisa || BOLUM[t].ad;

// Bölümün içini gösteren çizgiler. Kutu: sol alt köşe x, y ve en, boy (mm, y yukarı)
function bolumCiz(b, x, y, w, h, k) {
  const yat = (v, a = 0, c = w) => `M${y1(x + a)} ${y1(-v)}H${y1(x + c)}`, ic = BOLUM[b.t].ic, n = b.n || 0; let s = '', ince = '';
  if (ic === 'raf') for (let j = 1; j <= n; j++) s += yat(y + h * j / (n + 1));
  if (b.t === 'katli') for (let j = 0; j <= n; j++) { const a = y + h * j / (n + 1), u = h / (n + 1); for (const o of [0.14, 0.56]) for (const e of [0.18, 0.36, 0.54]) ince += `M${y1(x + w * o)} ${y1(-a - u * e)}h${y1(w * 0.3)}`; }
  if (ic === 'cekmece') for (let j = 0; j < n; j++) { const u = h / n; if (j) s += yat(y + u * j); ince += `M${y1(x + w * 0.4)} ${y1(-y - u * (j + 0.5))}h${y1(w * 0.2)}`; }
  if (ic === 'ayakkabi') for (let j = secenek(b) === 'duz' ? 1 : 0; j < n; j++) { const a = y + h * j / n, e = secenek(b) === 'duz' ? 0 : Math.min(50, h / n * 0.3); s += `M${y1(x)} ${y1(-a - e)}L${y1(x + w)} ${y1(-a)}`; }
  if (ic === 'aski' || ic === 'pantolon') {
    const u = y + h - 70, boy = Math.min(h - 130, { ceket: 850, elbise: 1300 }[b.t] || (secenek(b) === 'boy' ? 1050 : 560)), m = Math.max(2, Math.round(w / 150)), o = b.t === 'pantolon' ? 34 : 50; s += yat(u);
    for (let j = 0; j < m; j++) { const c = x + w * (j + 0.5) / m; ince += `M${y1(c)} ${y1(-u)}v30L${y1(c - o)} ${y1(-u + 60)}V${y1(-u + boy)}H${y1(c + o)}V${y1(-u + 60)}L${y1(c)} ${y1(-u + 30)}`; }
  }
  if (b.t === 'valiz') { const e = Math.min(w * 0.6, 520), q = h * 0.62; ince += `M${y1(x + (w - e) / 2)} ${y1(-y)}v${y1(-q)}h${y1(e)}v${y1(q)}M${y1(x + w / 2 - 60)} ${y1(-y - q)}v-40h120v40`; }
  return `<path class="sb${k ? ' ic' : ''}" d="${s || 'M0 0'}"/><path class="si" d="${ince || 'M0 0'}"/>`;
}
// Önden şema. kapakli: kapaklar dolu çizilir
export function sema(p, kapakli) {
  const Y = yerler(p), sol = -p.g / 2; let h = '';
  p.kolon.forEach((k, c) => {
    const q = Y[c]; h += `<path class="sg" d="M${y1(q.x - q.w / 2 - T)} ${-q.ay}V${-q.h}H${y1(q.x + q.w / 2 + T)}V${-q.ay}Z"/>`;
    k.bol.forEach((b, i) => { const r = q.bol[i]; h += `<rect class="sz" x="${y1(q.x - q.w / 2)}" y="${y1(-r.y - r.h)}" width="${y1(q.w)}" height="${y1(r.h)}"/>` + bolumCiz(b, q.x - q.w / 2, r.y, q.w, r.h, kapakBul(k, i)); });
    for (const z of k.kapak) { const a = q.bol[z.a].y, u = q.bol[z.b].y + q.bol[z.b].h; h += `<rect class="${kapakli ? 'sk' : 'sk bos'}" x="${y1(q.x - q.w / 2 + 6)}" y="${y1(-u + 6)}" width="${y1(q.w - 12)}" height="${y1(u - a - 12)}"/>`; }
  });
  return `<svg viewBox="${y1(sol)} ${-p.y} ${p.g} ${p.y}" aria-hidden="true">${h}</svg>`;
}
let kucuk = {}; // hazır düzen resimleri türe göre bir kez çizilir
const resimler = p => kucuk[p.tip] ??= Object.keys(DUZEN[p.tip]).map(a => { const q = structuredClone(p); duzenUygula(q, a); return [a, sema(q)]; });

// d: { p, k, uygula(f, alan), oynat(f, alan, taban), bitir(), yenile(), neden(liste), asamaGor() }
export function duzenKur(d) {
  const sec = { c: 0, i: 0 }; let mod = 'ic', ekle = false;
  const bol = () => d.p.kolon[sec.c].bol[sec.i], kol = () => d.p.kolon[sec.c];
  const toparla = () => { sec.c = Math.min(sec.c, d.p.kolon.length - 1); sec.i = Math.min(sec.i, kol().bol.length - 1); };
  const sira = (k, i) => k.bol.length === 1 ? 'tek bölüm' : i === 0 ? 'en alt bölüm' : i === k.bol.length - 1 ? 'en üst bölüm' : `alttan ${i + 1}. bölüm`;
  const dugme = (is, yazi, o = {}) => `<button type="button" class="btn bos${o.sinif ? ' ' + o.sinif : ''}" data-dz="${is}"${o.kapali ? ' disabled' : ''}${o.ad ? ` aria-label="${o.ad}"` : ''}${o.acik !== undefined ? ` aria-expanded="${o.acik}"` : ''}>${yazi}</button>`;
  const sayi = (id, yazi, v) => `<div class="dz-sayi"><label for="dz-${id}">${yazi}</label><span class="sayi"><input type="number" id="dz-${id}" inputmode="decimal" min="0" step="0.1" value="${y1(v / 10)}"> cm</span></div>`;
  const secim = (ad, alan, l, deger) => `<fieldset><legend>${ad}</legend><div class="secenek dz-sec">${l.map(([v, a]) => `<label><input type="radio" name="dz-${alan}" value="${v}" ${deger === v ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>`;

  // --- Şema: resmin üstünde seçilebilen bölümler ve sürüklenen çizgiler ---
  const yuzde = (v, t) => `${y1(v / t * 1000) / 10}%`;
  function yer(e) { // öğenin şemadaki yerini günceller
    const { p } = d, Y = yerler(p), [t, c, i] = e.dataset.yer.split(':'), q = Y[+c], r = q?.bol[+i], s = e.style, sol = q && q.x - q.w / 2 + p.g / 2; if (!q || t !== 'd' && !r) return;
    if (t === 'b') Object.assign(s, { left: yuzde(sol, p.g), width: yuzde(q.w, p.g), bottom: yuzde(r.y, p.y), height: yuzde(r.h, p.y) });
    else if (t === 'r') Object.assign(s, { left: yuzde(sol, p.g), width: yuzde(q.w, p.g), bottom: yuzde(r.y + r.h + T / 2, p.y) });
    else Object.assign(s, { left: yuzde(sol + q.w + T / 2, p.g), bottom: yuzde(q.ay, p.y), height: yuzde(Math.min(q.h, Y[+c + 1].h) - q.ay, p.y) });
  }
  const etiket = (k, c, b, i) => { const z = kapakBul(k, i); return `${c + 1}. sütun, ${sira(k, i)}: ${ad(b.t)}${b.n ? ', ' + sayiAdi(b.t).toLocaleLowerCase('tr') + ' ' + b.n : ''}, ${cm(Math.round(b.h))} cm${z ? ', kapaklı' : ''}`; };
  const semaHtml = () => { const { p } = d; return `<div class="dz-sema${mod === 'kapak' ? ' kapakli' : ''}" data-oran="${p.g}:${p.y}"><div class="dz-resim">${sema(p, mod === 'kapak')}</div>${p.kolon.map((k, c) => k.bol.map((b, i) => `<button type="button" class="dz-b" data-yer="b:${c}:${i}" data-dz="sec:${c}:${i}" aria-pressed="${c === sec.c && i === sec.i}" aria-label="${etiket(k, c, b, i)}"><span>${ad(b.t, 1)}</span><i>${cm(Math.round(b.h))}</i></button>`).join('')).join('')}${mod === 'kapak' ? '' : p.kolon.map((k, c) => k.bol.slice(1).map((_, i) => `<div class="dz-r" role="separator" tabindex="0" aria-orientation="horizontal" data-yer="r:${c}:${i}" data-dz="raf:${c}:${i}" aria-label="${c + 1}. sütun, ${i + 1}. ile ${i + 2}. bölüm arası. Yukarı ve aşağı oklarla taşıyın" aria-valuenow="${Math.round(k.bol[i].h / 10)}" aria-valuetext="Alttaki bölüm ${cm(Math.round(k.bol[i].h))} cm"></div>`).join('')).join('') + p.kolon.slice(1).map((_, c) => `<div class="dz-d" role="separator" tabindex="0" aria-orientation="vertical" data-yer="d:${c}" data-dz="dikme:${c}" aria-label="${c + 1}. ile ${c + 2}. sütun arası. Sağ ve sol oklarla taşıyın" aria-valuenow="${Math.round(p.kolon[c].w / 10)}" aria-valuetext="Soldaki sütun ${cm(Math.round(p.kolon[c].w))} cm"></div>`).join('')}</div>`; };
  function semaYaz(kok) { // sürüklerken öğeler yerinde kalır, yalnız yerleri değişir
    const s = kok.querySelector('.dz-sema'); if (!s) return; const { p } = d; s.style.aspectRatio = `${p.g}/${p.y}`; s.style.maxWidth = `min(100%, ${Math.round(340 * p.g / p.y)}px)`;
    s.querySelector('.dz-resim').innerHTML = sema(p, mod === 'kapak'); s.querySelectorAll('[data-yer]').forEach(yer);
    for (const b of s.querySelectorAll('.dz-b')) { const [, c, i] = b.dataset.yer.split(':'), q = p.kolon[c]?.bol[i]; if (q) { b.querySelector('i').textContent = cm(Math.round(q.h)); const h = q.h / p.y * s.clientHeight, w = p.kolon[c].w / p.g * s.clientWidth; b.classList.toggle('dar', h < 42 || w < 62); b.classList.toggle('cokdar', h < 19 || w < 30); } }
    const n = kok.querySelector('#dz-h'), w = kok.querySelector('#dz-w'); if (n && n !== document.activeElement) n.value = y1(bol().h / 10); if (w && w !== document.activeElement) w.value = y1(kol().w / 10);
  }

  // --- Seçilen bölüm ve sütun ---
  const turler = () => bolumler(d.p.tip).map(t => [t, ad(t)]);
  function bolumHtml() {
    const { p } = d, k = kol(), b = bol(), u = bolumUyari(p, k, b), n = k.bol.length;
    return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, ${sira(k, sec.i)}</h3>
    ${secim('Bu bölüm ne olsun?', 'tur', turler(), b.t)}
    ${u.map(t => `<p class="not dikkat">${t}</p>`).join('')}
    ${SECENEK[b.t] ? secim('Yapılışı', 'secenek', Object.entries(SECENEK[b.t]).map(([v, o]) => [v, o.ad]), secenek(b)) : ''}
    <div class="dz-ikili">${sayili(b.t) ? `<div class="adim"><span id="dz-sa">${sayiAdi(b.t)}</span><div role="group" aria-labelledby="dz-sa"><button type="button" data-dz="sayi:-1" ${b.n <= 1 ? 'disabled' : ''} aria-label="${sayiAdi(b.t)} azalt">−</button><output>${b.n}</output><button type="button" data-dz="sayi:1" ${b.n >= 8 ? 'disabled' : ''} aria-label="${sayiAdi(b.t)} artır">+</button></div></div>` : ''}
    ${sayi('h', 'İç yükseklik', b.h)}</div>
    <div class="dz-dugme">${dugme('ekle', 'Üstüne bölüm ekle', { acik: ekle })}${dugme('yukari', 'Yukarı taşı', { kapali: sec.i === n - 1 })}${dugme('asagi', 'Aşağı taşı', { kapali: sec.i === 0 })}${dugme('sil', 'Bölümü sil', { kapali: n < 2 })}</div>
    ${ekle ? `<div class="dz-ekle" role="group" aria-label="Eklenecek bölüm"><p class="kucuk">Ne eklensin? Yeri bu bölümden alınır, öbürleri yerinde kalır.</p><div>${turler().map(([t, a]) => dugme('yeni:' + t, a)).join('')}</div></div>` : ''}</div>`;
  }
  const kolonHtml = () => { const { p } = d, k = kol(), n = p.kolon.length; return `<div class="dz-kutu"><h3>${sec.c + 1}. sütunun ölçüsü</h3><div class="dz-uclu">${sayi('w', 'İç genişlik', k.w)}${sayi('kh', 'Yükseklik', kolBoy(p, k))}${sayi('kd', 'Derinlik', kolDer(p, k))}</div>
    <div class="dz-dugme">${dugme('kolon', 'Sağına sütun ekle', { kapali: n >= LIM.kolon })}${dugme('kopya', 'Sütunu kopyala', { kapali: n >= LIM.kolon })}${dugme('sola', 'Sola taşı', { kapali: !sec.c })}${dugme('saga', 'Sağa taşı', { kapali: sec.c === n - 1 })}${dugme('kolonsil', 'Sütunu sil', { kapali: n < 2 })}</div></div>`; };
  function kapakHtml() {
    const k = kol(), z = kapakBul(k, sec.i), n = k.bol.length, ust = z && z.b < n - 1, alt = z && z.a > 0;
    return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, ${z && z.b > z.a ? `${z.a + 1}–${z.b + 1}. bölümleri örten kapak` : sira(k, sec.i)}</h3>
    ${z ? `<p class="soluk kucuk">Bir kapak birkaç bölümü birlikte örtebilir.</p><div class="dz-dugme">${dugme('k-ust', 'Üstteki bölümü de ört', { kapali: !ust })}${dugme('k-alt', 'Alttaki bölümü de ört', { kapali: !alt })}${z.b > z.a ? dugme('k-ayir', 'Her bölüme ayrı kapak') : ''}${dugme('k-kaldir', 'Kapağı kaldır')}</div>
    ${secim('Bu kapağın açılışı', 'ac', [['', 'Dolapla aynı'], ...Object.entries(ACILIM)], z.ac || '')}` : `<div class="dz-dugme">${dugme('k-tak', 'Bu bölüme kapak tak', { sinif: 'dolu' })}</div>`}
    <div class="dz-dugme">${dugme('k-sutun', 'Sütunu tek kapakla ört', { kapali: z && !z.a && z.b === n - 1 })}${dugme('k-sutunsuz', 'Sütundaki kapakları kaldır', { kapali: !k.kapak.length })}</div></div>`;
  }
  function html() {
    toparla(); const { p } = d;
    return `<details class="dz-hazir" ${el.hazir === false ? '' : 'open'}><summary>Hazır iç düzenler</summary><div class="dz-serit" tabindex="0" role="group" aria-label="Hazır iç düzenler">${resimler(p).map(([a, r]) => `<button type="button" data-dz="duzen:${a}">${r}<b>${DUZEN[p.tip][a][0]}</b></button>`).join('')}</div></details>
    <div><div class="ikili dz-mod" role="group" aria-label="Ne düzenleniyor?"><button type="button" data-dz="mod:ic" aria-pressed="${mod === 'ic'}">1. Raf, çekmece, askı</button><button type="button" data-dz="mod:kapak" aria-pressed="${mod === 'kapak'}">2. Kapaklar</button></div>
    <p class="soluk kucuk dz-ipucu">${mod === 'ic' ? 'Bölüme dokunup seçin. Aradaki çizgileri sürükleyin veya ölçüyü yazın. Kapaklar bu adımda gizlenir.' : 'Kapak takmak istediğiniz bölüme dokunun.'}</p></div>
    ${semaHtml()}<div class="t-kontrol" role="status"></div>${mod === 'ic' ? bolumHtml() + kolonHtml() : kapakHtml()}`;
  }
  const el = {};

  // --- İşlemler ---
  const kimlik = () => `${kol().id}-${bol().id}`;
  const ISLEM = {
    sec(c, i) { sec.c = +c; sec.i = +i; ekle = false; d.yenile(); },
    mod(v) { mod = v; ekle = false; d.yenile(); },
    duzen(a) { sec.c = sec.i = 0; d.uygula(p => duzenUygula(p, a)); },
    sayi(y) { d.uygula(p => bolumSayi(p, sec.c, sec.i, +y)); },
    ekle() { ekle = !ekle; d.yenile(); },
    yeni(t) { d.uygula(p => { const r = bolumEkle(p, sec.c, sec.i, t); if (!r) { sec.i++; ekle = false; } return r; }); },
    yukari() { d.uygula(p => { sec.i = bolumTasi(p, sec.c, sec.i, 1); }); }, asagi() { d.uygula(p => { sec.i = bolumTasi(p, sec.c, sec.i, -1); }); },
    sil() { const e = kimlik(); d.uygula(p => { const r = bolumSil(p, sec.c, sec.i); if (!r) { sec.i = Math.max(0, sec.i - 1); kulpSil(p, e + 'k', e + 'c', e + 's', e + 'f', e + 'd', e + 'r', e + 'i'); } return r; }); },
    kolon() { d.uygula(p => { const r = kolonEkle(p, sec.c); if (r.not !== undefined) { sec.c++; sec.i = 0; } return r; }); }, kopya() { d.uygula(p => { const r = kolonEkle(p, sec.c, true); if (r.not !== undefined) sec.c++; return r; }); },
    sola() { d.uygula(p => { sec.c = kolonTasi(p, sec.c, -1); }); }, saga() { d.uygula(p => { sec.c = kolonTasi(p, sec.c, 1); }); },
    kolonsil() { const e = kol().id; d.uygula(p => { const r = kolonSil(p, sec.c); if (!r) kulpSil(p, e + '-'); return r; }); },
    'k-tak'() { d.uygula(p => kapakKoy(p.kolon[sec.c], sec.i, sec.i)); }, 'k-kaldir'() { d.uygula(p => kapakKaldir(p.kolon[sec.c], sec.i)); },
    'k-ust'() { kapakUzat(0, 1); }, 'k-alt'() { kapakUzat(-1, 0); },
    'k-ayir'() { d.uygula(p => { const k = p.kolon[sec.c], z = { ...kapakBul(k, sec.i) }; for (let i = z.a; i <= z.b; i++) kapakKoy(k, i, i, z.ac); }); },
    'k-sutun'() { d.uygula(p => { const k = p.kolon[sec.c]; kapakKoy(k, 0, k.bol.length - 1, kapakBul(k, sec.i)?.ac); }); }, 'k-sutunsuz'() { d.uygula(p => { p.kolon[sec.c].kapak = []; }); },
  };
  const kulpSil = (p, ...bas) => { for (const a of Object.keys(p.kulpOzel || {})) if (bas.some(b => a.startsWith(b))) delete p.kulpOzel[a]; }; // silinen bölümün özel kulbu yenisine geçmesin
  const kapakUzat = (x, y) => d.uygula(p => { const k = p.kolon[sec.c], z = kapakBul(k, sec.i), a = z.a + x, b = z.b + y, o = k.kapak.find(q => q !== z && q.a <= b && q.b >= a); kapakKoy(k, Math.min(a, o?.a ?? a), Math.max(b, o?.b ?? b), z.ac); });
  const tikla = b => { if (!b.dataset.dz || b.getAttribute('role') === 'separator') return !!b.dataset.dz; const [is, ...a] = b.dataset.dz.split(':'); ISLEM[is]?.(...a); return true; };
  function degisti(t) { // radyo ve ölçü kutuları
    if (t.name === 'dz-tur') return d.uygula(p => bolumTur(p, sec.c, sec.i, t.value)), true;
    if (t.name === 'dz-secenek') return d.uygula(p => bolumSecenek(p, sec.c, sec.i, t.value)), true;
    if (t.name === 'dz-ac') return d.uygula(p => { const z = kapakBul(p.kolon[sec.c], sec.i); if (t.value) z.ac = t.value; else delete z.ac; }), true;
    if (!/^dz-/.test(t.id)) return false; const v = t.value * 10, a = t.id.slice(3); if (!(v > 0)) { d.yenile(); return true; }
    olc(a, v); return true;
  }
  const olc = (a, v) => d.uygula(p => a === 'h' ? bolumBoy(p, sec.c, sec.i, v) : a === 'w' ? kolonEn(p, sec.c, v) : kolonOlcu(p, sec.c, a === 'kh' ? 'h' : 'd', v));

  // --- Sürükleme: şema ve 3B aynı yolu kullanır. oran: bir pikselin mm karşılığı (x, y) ---
  function surukle(e, t, c, i, mm) {
    if (e.button) return; e.preventDefault(); const h = e.currentTarget?.dataset?.dz ? e.currentTarget : e.target, x0 = e.clientX, y0 = e.clientY, taban = structuredClone(d.p), ilk = t === 'raf' ? taban.kolon[c].bol[i].h : taban.kolon[c].w; let oldu = false;
    h.setPointerCapture(e.pointerId); h.classList.add('tut'); h.focus({ preventScroll: true }); sec.c = c; if (t === 'raf') sec.i = i;
    const git = q => { if (q.pointerId !== e.pointerId) return; const f = mm(q.clientX - x0, q.clientY - y0); if (!oldu && Math.hypot(q.clientX - x0, q.clientY - y0) < 3) return; oldu = true; const v = Math.round((ilk + f) / 5) * 5; d.oynat(p => t === 'raf' ? rafKaydir(p.kolon[c], i, v) : dikmeKaydir(p, c, v), 'surukle', taban); };
    const son = q => { if (q.pointerId !== e.pointerId) return; h.removeEventListener('pointermove', git); h.removeEventListener('pointerup', son); h.removeEventListener('pointercancel', son); h.classList.remove('tut'); oldu ? d.bitir() : d.yenile(); };
    h.addEventListener('pointermove', git); h.addEventListener('pointerup', son); h.addEventListener('pointercancel', son);
  }
  function basla(e) { // şemada çizgiye basıldı
    const h = e.target.closest?.('[role=separator][data-dz]'); if (!h) return; const [t, c, i] = h.dataset.dz.split(':'), b = h.closest('.dz-sema').getBoundingClientRect(), { p } = d, ox = p.g / b.width, oy = p.y / b.height;
    surukle(e, t, +c, +i, (x, y) => t === 'raf' ? -y * oy : x * ox);
  }
  function tus(e) { // çizgiyi oklarla taşı; Shift ile 5 cm
    const h = e.target.closest?.('[role=separator][data-dz]'); if (!h) return; const [t, c, i] = h.dataset.dz.split(':'), y = { raf: { ArrowUp: 1, ArrowDown: -1 }, dikme: { ArrowRight: 1, ArrowLeft: -1 } }[t][e.key]; if (!y) return; e.preventDefault(); const m = y * (e.shiftKey ? 50 : 10);
    d.uygula(p => t === 'raf' ? rafKaydir(p.kolon[c], +i, p.kolon[c].bol[i].h + m) : dikmeKaydir(p, +c, p.kolon[c].w + m), h.dataset.dz);
  }
  return { html, semaYaz, tikla, degisti, basla, tus, surukle, olc, sec, toparla, kapakli: () => mod === 'kapak', hazirAc: v => el.hazir = v, bastan: () => { sec.c = sec.i = 0; ekle = false; } };
}
