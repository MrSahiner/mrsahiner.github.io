// İç düzen adımı: şemadan sütun ve bölüm seçme, bölüm ekleme ve taşıma, kapak takma, hazır düzenler
import { ISIK } from './ayar.js';
import { T, ACILIM, KAPAK_TEK, CAM_RAF_KURAL, cm } from './mobilya.js';
import { hazirAralik, yaziYeri } from './aralik.js';
import { surukleKur } from './surukle.js';
import { kolonDiz, dizNet, BOLUM, SECENEK, DUZEN, LIM, bolumler, camRafOlur, sayili, secenek, yerler, kolBoy, kolDer, kapakBul, bolumUyari, bolumEkle, bolumSil, bolumTasi, bolumTur, bolumSecenek, bolumSayi, bolumBoy, kolonEn, kolonOlcu, kolonEkle, kolonSil, kolonTasi, kapakKoy, kapakKaldir, rafKaydir, dikmeKaydir, duzenUygula } from './dolap.js';

const y1 = v => Math.round(v * 10) / 10, sayiAdi = t => BOLUM[t].ic === 'cekmece' ? 'Çekmece sayısı' : BOLUM[t].ic === 'ayakkabi' ? 'Kat sayısı' : 'Raf sayısı';
const ARKA = [['', 'Var'], ['yok', 'Yok']], LED_SEC = [['', 'LED yok'], ['1', 'Raf altı LED']];
const ad = (t, kisa) => kisa && BOLUM[t].kisa || BOLUM[t].ad;
import { bolumKapasite, sutunToplam, dolapToplam, yaz, satir, nasil } from './kapasite.js';
const kapBolum = r => !r ? '' : `<p class="kucuk kapasite">${r.n ? `Bu bölüm yaklaşık ${r.n} ${yaz({ [r.ne]: r.n }).replace(/^\d+ /, '')}${r.ya ? ` (ya da ${r.ya})` : ''} alır. <span class="soluk">Dayanak: ${r.olcu}.</span>` : `<span class="soluk">${r.neden}</span>`}</p>`;
const DIZ_SEC = [['', 'Dolaplı'], ['1', 'Diz boşluğu']];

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
    const q = Y[c]; if (k.diz) return; h += `<path class="sg" d="M${y1(q.x - q.w / 2 - T)} ${-q.ay}V${-q.h}H${y1(q.x + q.w / 2 + T)}V${-q.ay}Z"/>`;
    k.bol.forEach((b, i) => { const r = q.bol[i]; h += `<rect class="sz" x="${y1(q.x - q.w / 2)}" y="${y1(-r.y - r.h)}" width="${y1(q.w)}" height="${y1(r.h)}"/>` + bolumCiz(b, q.x - q.w / 2, r.y, q.w, r.h, kapakBul(k, i)); });
    for (const z of k.kapak) { const a = q.bol[z.a].y, u = q.bol[z.b].y + q.bol[z.b].h; h += `<rect class="${kapakli ? 'sk' : 'sk bos'}" x="${y1(q.x - q.w / 2 + 6)}" y="${y1(-u + 6)}" width="${y1(q.w - 12)}" height="${y1(u - a - 12)}"/>`; }
  });
  return `<svg viewBox="${y1(sol)} ${-p.y} ${p.g} ${p.y}" aria-hidden="true">${h}</svg>`;
}
let kucuk = {}; // hazır düzen resimleri türe göre bir kez çizilir
const resimler = p => kucuk[p.tip] ??= Object.keys(DUZEN[p.tip]).map(a => { const q = structuredClone(p); duzenUygula(q, a); return [a, sema(q)]; });

// d: { p, k, uygula(f, alan), oynat(f, alan, taban), bitir(), yenile(), neden(liste), asamaGor() }
export function duzenKur(d) {
  let iz = null, izSure = 0; // sürükleme aralığı: { t, c, i, az, cok }, mm
  const sec = { c: 0, i: 0 }, tas = surukleKur(d, { sema, ad, sec }); let mod = 'ic', ekle = false; // tas: bölüm sürükle-bırak
  const bol = () => d.p.kolon[sec.c].bol[sec.i], kol = () => d.p.kolon[sec.c];
  const toparla = () => { sec.c = Math.min(sec.c, d.p.kolon.length - 1); sec.i = Math.min(sec.i, kol().bol.length - 1); };
  const sira = (k, i) => k.bol.length === 1 ? 'tek bölüm' : i === 0 ? 'en alt bölüm' : i === k.bol.length - 1 ? 'en üst bölüm' : `alttan ${i + 1}. bölüm`;
  const dugme = (is, yazi, o = {}) => `<button type="button" class="btn bos${o.sinif ? ' ' + o.sinif : ''}" data-dz="${is}"${o.kapali ? ' disabled' : ''}${o.ad ? ` aria-label="${o.ad}"` : ''}${o.acik !== undefined ? ` aria-expanded="${o.acik}"` : ''}>${yazi}</button>`;
  const sayi = (id, yazi, v) => `<div class="dz-sayi"><label for="dz-${id}">${yazi}</label><span class="sayi"><input type="number" id="dz-${id}" inputmode="decimal" min="0" step="0.1" value="${y1(v / 10)}"> cm</span></div>`;
  const secim = (ad, alan, l, deger) => `<fieldset><legend>${ad}</legend><div class="secenek dz-sec">${l.map(([v, a]) => `<label><input type="radio" name="dz-${alan}" data-i="${sec.c}-${sec.i}" value="${v}" ${deger === v ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>`;

  // --- Şema: resmin üstünde seçilebilen bölümler ve sürüklenen çizgiler ---
  const yuzde = (v, t) => `${y1(v / t * 1000) / 10}%`;
  function yer(e) { // öğenin şemadaki yerini günceller
    const { p } = d, Y = yerler(p), [t, c, i] = e.dataset.yer.split(':'), q = Y[+c], r = q?.bol[+i], s = e.style, sol = q && q.x - q.w / 2 + p.g / 2; if (!q || t !== 'd' && !r) return;
    if (t === 'b') Object.assign(s, { left: yuzde(sol, p.g), width: yuzde(q.w, p.g), bottom: yuzde(r.y, p.y), height: yuzde(r.h, p.y) });
    else if (t === 'r') Object.assign(s, { left: yuzde(sol, p.g), width: yuzde(q.w, p.g), bottom: yuzde(r.y + r.h + T / 2, p.y) });
    else Object.assign(s, { left: yuzde(sol + q.w + T / 2, p.g), bottom: yuzde(q.ay, p.y), height: yuzde(Math.min(q.h, Y[+c + 1].h) - q.ay, p.y) });
  }
  const etiket = (k, c, b, i) => { const z = kapakBul(k, i); return `${c + 1}. sütun, ${sira(k, i)}: ${ad(b.t)}${b.n ? ', ' + sayiAdi(b.t).toLocaleLowerCase('tr') + ' ' + b.n : ''}, ${cm(Math.round(b.h))} cm${z ? ', kapaklı' : ''}`; };
  const sinir = (t, c, i) => { const q = hazirAralik(d.p, t, c, i); return `aria-valuemin="${Math.round(q.az / 10)}" aria-valuemax="${Math.round(q.cok / 10)}"`; }, sinirYazi = (t, c, i) => { const q = hazirAralik(d.p, t, c, i); return `, en az ${cm(Math.round(q.az))}, en çok ${cm(Math.round(q.cok))} cm`; };
  // Aralık şeridi: çizgilerin ve bölüm yazılarının altında kalır
  function izYaz(s) {
    let g = s?.querySelector('.dz-iz'); if (!s || !iz) return g?.remove(); if (!g) { g = document.createElement('div'); g.className = 'dz-iz'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i></i><b></b><b></b>'; s.querySelector('.dz-resim').after(g); }
    const { p } = d, raf = iz.t === 'raf', Y = yerler(p), q = Y[iz.c], W = s.clientWidth, H = s.clientHeight, kx = W / p.g, ky = H / p.y, sol = q.x - q.w / 2 + p.g / 2, k = s.getBoundingClientRect(), uclar = iz.cok - iz.az < 1 ? [iz.az] : [iz.az, iz.cok];
    const yer = v => raf ? { x: (sol + q.w / 2) * kx, y: H - (q.bol[iz.i].y + v + T / 2) * ky } : { x: (sol + v + T / 2) * kx, y: H - (q.ay + Math.min(q.h, Y[iz.c + 1].h)) / 2 * ky }, a = yer(iz.az), b = yer(iz.cok), [cz, ...yz] = g.children;
    g.classList.toggle('dik', raf); Object.assign(cz.style, { left: a.x + 'px', top: Math.min(a.y, b.y) + 'px', width: raf ? '' : b.x - a.x + 'px', height: raf ? a.y - b.y + 'px' : '' });
    const dolu = [...s.querySelectorAll('.dz-b span,.dz-b i,.dz-r,.dz-d')].flatMap(e => { const r = e.getBoundingClientRect(), l = r.left - k.left, u = r.top - k.top; if (!r.width) return []; if (e.matches('.dz-r,.dz-d')) { const x = l + r.width / 2, y = u + r.height / 2; return [[x - 15, x + 15, y - 15, y + 15, 3]]; } return [[l, r.right - k.left, u, r.bottom - k.top, 100]]; });
    yz.forEach((e, j) => { const v = uclar[j]; e.hidden = v === undefined; if (e.hidden) return; e.textContent = cm(Math.round(v)) + ' cm'; e.dataset.v = v; const z = j ? 1 : -1, n = yaziYeri(j ? b : a, raf ? [0, -z] : [z, 0], e.textContent.length * 7 + 10, dolu, W, H); e.classList.toggle('yok', !n); if (n) Object.assign(e.style, { left: n[0] + 'px', top: n[1] + 'px' }); });
  }
  const izGoster = (t, c, i, s) => { clearTimeout(izSure); iz = t ? { t, c, i, ...hazirAralik(d.p, t, c, i) } : null; izYaz(s); d.iz(iz); };
  const semaHtml = () => { const { p } = d; return `<div class="dz-sema${mod === 'kapak' ? ' kapakli' : ''}" data-oran="${p.g}:${p.y}"><div class="dz-resim">${sema(p, mod === 'kapak')}</div>${p.kolon.map((k, c) => k.bol.map((b, i) => `<button type="button" class="dz-b" data-yer="b:${c}:${i}" data-dz="sec:${c}:${i}" aria-pressed="${c === sec.c && i === sec.i}" aria-label="${etiket(k, c, b, i)}"><span>${k.diz ? 'Diz boşluğu' : ad(b.t, 1)}</span><i>${cm(Math.round(b.h))}</i></button>`).join('')).join('')}${mod === 'kapak' ? '' : p.kolon.map((k, c) => k.bol.slice(1).map((_, i) => `<div class="dz-r" role="separator" tabindex="0" aria-orientation="horizontal" data-yer="r:${c}:${i}" data-dz="raf:${c}:${i}" aria-label="${c + 1}. sütun, ${i + 1}. ile ${i + 2}. bölüm arası. Yukarı ve aşağı oklarla taşıyın" ${sinir('raf', c, i)} aria-valuenow="${Math.round(k.bol[i].h / 10)}" aria-valuetext="Alttaki bölüm ${cm(Math.round(k.bol[i].h))} cm${sinirYazi('raf', c, i)}"></div>`).join('')).join('') + p.kolon.slice(1).map((_, c) => `<div class="dz-d" role="separator" tabindex="0" aria-orientation="vertical" data-yer="d:${c}" data-dz="dikme:${c}" aria-label="${c + 1}. ile ${c + 2}. sütun arası. Sağ ve sol oklarla taşıyın" ${sinir('dikme', c)} aria-valuenow="${Math.round(p.kolon[c].w / 10)}" aria-valuetext="Soldaki sütun ${cm(Math.round(p.kolon[c].w))} cm${sinirYazi('dikme', c)}"></div>`).join('')}</div>`; };
  function semaYaz(kok) { // sürüklerken öğeler yerinde kalır, yalnız yerleri değişir
    const s = kok.querySelector('.dz-sema'); if (!s) return; const { p } = d; s.style.aspectRatio = `${p.g}/${p.y}`; s.style.maxWidth = `min(100%, ${Math.round(340 * p.g / p.y)}px)`;
    s.querySelector('.dz-resim').innerHTML = sema(p, mod === 'kapak'); s.querySelectorAll('[data-yer]').forEach(yer);
    for (const b of s.querySelectorAll('.dz-b')) { const [, c, i] = b.dataset.yer.split(':'), q = p.kolon[c]?.bol[i]; if (q) { b.querySelector('i').textContent = cm(Math.round(q.h)); const h = q.h / p.y * s.clientHeight, w = p.kolon[c].w / p.g * s.clientWidth; b.classList.toggle('dar', h < 42 || w < 62); b.classList.toggle('cokdar', h < 19 || w < 30); } } izYaz(s); if (mod === 'ic') tas.ciz(s);
    const n = kok.querySelector('#dz-h'), w = kok.querySelector('#dz-w'); if (n && n !== document.activeElement) n.value = y1(bol().h / 10); if (w && w !== document.activeElement) w.value = y1(kol().w / 10);
  }

  // --- Seçilen bölüm ve sütun ---
  const turler = () => bolumler(d.p.tip).map(t => [t, ad(t)]);
  function bolumHtml() {
    const { p } = d, k = kol(), b = bol(), u = bolumUyari(p, k, b), n = k.bol.length;
    if (k.diz) return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, diz boşluğu</h3><p class="soluk kucuk">Burada alt tabla, arkalık, raf ve kapak olmaz. Zeminden tabla altına ${cm(dizNet(p))} cm.</p>${u.map(t => `<p class="not dikkat">${t}</p>`).join('')}</div>`;
    return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, ${sira(k, sec.i)}</h3>
    ${secim('Bu bölüm ne olsun?', 'tur', turler(), b.t)}
    ${u.map(t => `<p class="not dikkat">${t}</p>`).join('')}
    ${kapBolum(bolumKapasite(p, k, b))}
    ${SECENEK[b.t] ? secim('Yapılışı', 'secenek', Object.entries(SECENEK[b.t]).map(([v, o]) => [v, o.ad]), secenek(b)) : ''}
    <div class="dz-ikili">${sayili(b.t) ? `<div class="adim"><span id="dz-sa">${sayiAdi(b.t)}</span><div role="group" aria-labelledby="dz-sa"><button type="button" data-dz="sayi:-1" ${b.n <= 1 ? 'disabled' : ''} aria-label="${sayiAdi(b.t)} azalt">−</button><output>${b.n}</output><button type="button" data-dz="sayi:1" ${b.n >= 8 ? 'disabled' : ''} aria-label="${sayiAdi(b.t)} artır">+</button></div></div>` : ''}
    ${sayi('h', 'İç yükseklik', b.h)}</div>
    <div class="dz-dugme">${dugme('ekle', 'Üstüne bölüm ekle', { acik: ekle })}${dugme('tasi', 'Taşı', { ad: 'Bölümü taşı: şemada yer seç' })}${dugme('yukari', 'Yukarı taşı', { kapali: sec.i === n - 1 })}${dugme('asagi', 'Aşağı taşı', { kapali: sec.i === 0 })}${dugme('sil', 'Bölümü sil', { kapali: n < 2 })}</div>
    ${ekle ? `<div class="dz-ekle" role="group" aria-label="Eklenecek bölüm"><p class="kucuk">Ne eklensin? Yeri bu bölümden alınır, öbürleri yerinde kalır.</p><div>${turler().map(([t, a]) => dugme('yeni:' + t, a)).join('')}</div></div>` : ''}</div>`;
  }
  const kapToplam = (p, k) => { const h = satir(`${sec.c + 1}. sütun`, sutunToplam(p, k)) + (p.kolon.length > 1 ? satir(p._kose ? 'Bu kol' : 'Bütün mobilya', dolapToplam(p)) : ''); return h && h + nasil; };
  const kolonHtml = () => { const { p } = d, k = kol(), n = p.kolon.length, masa = p.tip === 'calisma'; return `<div class="dz-kutu"><h3>${sec.c + 1}. sütunun ölçüsü</h3>${masa ? secim(`${sec.c + 1}. sütunun yapısı`, 'diz', DIZ_SEC, k.diz ? '1' : '') : ''}<div class="dz-uclu">${sayi('w', 'İç genişlik', k.w)}${masa ? '' : sayi('kh', 'Yükseklik', kolBoy(p, k))}${masa && k.diz ? '' : sayi('kd', 'Derinlik', kolDer(p, k))}</div>
    ${k.diz ? '' : secim(`${sec.c + 1}. sütunda arkalık`, 'arka', ARKA, k.arkaliksiz ? 'yok' : '')}${n > 1 ? secim('Bütün dolapta arkalık', 'arkahepsi', ARKA, p.kolon.every(q => q.arkaliksiz) ? 'yok' : p.kolon.some(q => q.arkaliksiz) ? 'karisik' : '') : ''}
    ${k.diz ? '' : secim(`${sec.c + 1}. sütunda aydınlatma`, 'led', LED_SEC, k.led ? '1' : '')}${p.kolon.some(q => q.led) ? secim('Işık rengi (bütün dolap)', 'isik', Object.entries(ISIK), p.isik || 'sicak') : ''}
    ${kapToplam(p, k)}
    <div class="dz-dugme">${dugme('kolon', 'Sağına sütun ekle', { kapali: n >= LIM.kolon })}${dugme('kopya', 'Sütunu kopyala', { kapali: n >= LIM.kolon })}${dugme('sola', 'Sola taşı', { kapali: !sec.c })}${dugme('saga', 'Sağa taşı', { kapali: sec.c === n - 1 })}${dugme('kolonsil', 'Sütunu sil', { kapali: n < 2 })}</div>${camRafOlur(k) ? secim('Bu sütunun rafları', 'raf', [['', 'Ahşap raf'], ['cam', 'Cam raf']], k.cam ? 'cam' : '') + `<p class="soluk kucuk">${CAM_RAF_KURAL}</p>` : '<p class="soluk kucuk">Bu sütunda camdan yapılabilecek ara raf yok.</p>'}</div>`; };
  function kapakHtml() {
    const k = kol(), z = kapakBul(k, sec.i), n = k.bol.length, ust = z && z.b < n - 1, alt = z && z.a > 0;
    if (k.diz) return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, diz boşluğu</h3><p class="soluk kucuk">Diz boşluğuna kapak takılmaz.</p></div>`;
    return `<div class="dz-kutu"><h3>${sec.c + 1}. sütun, ${z && z.b > z.a ? `${z.a + 1}–${z.b + 1}. bölümleri örten kapak` : sira(k, sec.i)}</h3>
    ${z ? `<p class="soluk kucuk">Bir kapak birkaç bölümü birlikte örtebilir.</p><div class="dz-dugme">${dugme('k-ust', 'Üstteki bölümü de ört', { kapali: !ust })}${dugme('k-alt', 'Alttaki bölümü de ört', { kapali: !alt })}${z.b > z.a ? dugme('k-ayir', 'Her bölüme ayrı kapak') : ''}${dugme('k-kaldir', 'Kapağı kaldır')}</div>
    ${secim('Bu kapağın açılışı', 'ac', [['', 'Dolapla aynı'], ...Object.entries(ACILIM)], z.ac || '')}${(z.ac || d.p.acilim) === 'kepenk' ? '' : secim('Bu kapağın yüzeyi', 'yuz', [['', 'Dolapla aynı'], ...Object.entries(KAPAK_TEK)], z.yuz || '')}` : `<div class="dz-dugme">${dugme('k-tak', 'Bu bölüme kapak tak', { sinif: 'dolu' })}</div>`}
    <div class="dz-dugme">${dugme('k-sutun', 'Sütunu tek kapakla ört', { kapali: z && !z.a && z.b === n - 1 })}${dugme('k-sutunsuz', 'Sütundaki kapakları kaldır', { kapali: !k.kapak.length })}</div></div>`;
  }
  function html() {
    toparla(); const { p } = d;
    return `<details class="dz-hazir" ${el.hazir === false ? '' : 'open'}><summary>Hazır iç düzenler</summary><div class="dz-serit" tabindex="0" role="group" aria-label="Hazır iç düzenler">${resimler(p).map(([a, r]) => `<button type="button" data-dz="duzen:${a}">${r}<b>${DUZEN[p.tip][a][0]}</b></button>`).join('')}</div></details>
    <div><div class="ikili dz-mod" role="group" aria-label="Ne düzenleniyor?"><button type="button" data-dz="mod:ic" aria-pressed="${mod === 'ic'}">1. Raf, çekmece, askı</button><button type="button" data-dz="mod:kapak" aria-pressed="${mod === 'kapak'}">2. Kapaklar</button></div>
    <p class="soluk kucuk dz-ipucu">${mod === 'ic' ? 'Bölüme dokunup seçin. Aradaki çizgileri sürükleyin veya ölçüyü yazın. Kapaklar bu adımda gizlenir.' : 'Kapak takmak istediğiniz bölüme dokunun.'}</p></div>
    ${mod === 'ic' ? `<div class="dz-suruk"><p class="kucuk">Türü ya da bölümü basılı tutup sürükleyin.</p>${tas.serit()}</div>` : ''}
    ${semaHtml()}${mod === 'ic' ? tas.cubuk() : ''}<div class="t-kontrol" role="status"></div>${mod === 'ic' ? bolumHtml() + kolonHtml() : kapakHtml()}`;
  }
  const el = {};

  // --- İşlemler ---
  const kimlik = () => `${kol().id}-${bol().id}`;
  const ISLEM = {
    sec(c, i) { sec.c = +c; sec.i = +i; ekle = false; d.yenile(); },
    mod(v) { mod = v; tas.birakMod(); ekle = false; d.yenile(); },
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
    'k-ayir'() { d.uygula(p => { const k = p.kolon[sec.c], z = { ...kapakBul(k, sec.i) }; for (let i = z.a; i <= z.b; i++) kapakKoy(k, i, i, z.ac, z.yuz); }); },
    'k-sutun'() { d.uygula(p => { const k = p.kolon[sec.c]; const z = kapakBul(k, sec.i); kapakKoy(k, 0, k.bol.length - 1, z?.ac, z?.yuz); }); }, 'k-sutunsuz'() { d.uygula(p => { p.kolon[sec.c].kapak = []; }); },
  };
  const kulpSil = (p, ...bas) => { for (const a of Object.keys(p.kulpOzel || {})) if (bas.some(b => a.startsWith(b))) delete p.kulpOzel[a]; }; // silinen bölümün özel kulbu yenisine geçmesin
  const kapakUzat = (x, y) => d.uygula(p => { const k = p.kolon[sec.c], z = kapakBul(k, sec.i), a = z.a + x, b = z.b + y, o = k.kapak.find(q => q !== z && q.a <= b && q.b >= a); kapakKoy(k, Math.min(a, o?.a ?? a), Math.max(b, o?.b ?? b), z.ac); });
  const tikla = b => { if (!b.dataset.dz || b.getAttribute('role') === 'separator') return !!b.dataset.dz; const [is, ...a] = b.dataset.dz.split(':'); if (mod !== 'ic' || !tas.tikla(is, ...a)) ISLEM[is]?.(...a); return true; };
  const acilimUygula = (p, v) => { const z = kapakBul(p.kolon[sec.c], sec.i); if (v) z.ac = v; else delete z.ac; };
  const rafUygula = (p, v) => { if (v) p.kolon[sec.c].cam = 1; else delete p.kolon[sec.c].cam; };
  const bayrak = (q, a, v) => { if (v) q[a] = 1; else delete q[a]; };
  const arkaUygula = (p, v) => bayrak(p.kolon[sec.c], 'arkaliksiz', v), arkaHepsiUygula = (p, v) => p.kolon.forEach(q => bayrak(q, 'arkaliksiz', v));
  const ledUygula = (p, v) => bayrak(p.kolon[sec.c], 'led', v), isikUygula = (p, v) => { if (v === 'soguk') p.isik = v; else delete p.isik; };
  const yuzUygula = (p, v) => { const z = kapakBul(p.kolon[sec.c], sec.i); if (v) z.yuz = v; else delete z.yuz; };
  function degisti(t) { // radyo ve ölçü kutuları
    tas.birakMod();
    if (t.name === 'dz-diz') return d.uygula(p => { sec.i = 0; return kolonDiz(p, sec.c, t.value); }), true;
    if (t.name === 'dz-tur') return d.uygula(p => bolumTur(p, sec.c, sec.i, t.value)), true;
    if (t.name === 'dz-secenek') return d.uygula(p => bolumSecenek(p, sec.c, sec.i, t.value)), true;
    if (t.name === 'dz-ac') return d.uygula(p => acilimUygula(p, t.value)), true;
    if (t.name === 'dz-raf') return d.uygula(p => rafUygula(p, t.value)), true;
    if (t.name === 'dz-arka') return d.uygula(p => arkaUygula(p, t.value)), true;
    if (t.name === 'dz-arkahepsi') return d.uygula(p => arkaHepsiUygula(p, t.value)), true;
    if (t.name === 'dz-led') return d.uygula(p => ledUygula(p, t.value)), true;
    if (t.name === 'dz-isik') return d.uygula(p => isikUygula(p, t.value)), true;
    if (t.name === 'dz-yuz') return d.uygula(p => yuzUygula(p, t.value)), true;
    if (!/^dz-/.test(t.id)) return false; const v = t.value * 10, a = t.id.slice(3); if (!(v > 0)) { d.yenile(); return true; }
    olc(a, v); return true;
  }
  const olc = (a, v) => d.uygula(p => a === 'h' ? bolumBoy(p, sec.c, sec.i, v) : a === 'w' ? kolonEn(p, sec.c, v) : kolonOlcu(p, sec.c, a === 'kh' ? 'h' : 'd', v));

  // --- Sürükleme: şema ve 3B aynı yolu kullanır. oran: bir pikselin mm karşılığı (x, y) ---
  function surukle(e, t, c, i, mm) {
    if (e.button) return; e.preventDefault(); const h = e.currentTarget?.dataset?.dz ? e.currentTarget : e.target, x0 = e.clientX, y0 = e.clientY, taban = structuredClone(d.p), ilk = t === 'raf' ? taban.kolon[c].bol[i].h : taban.kolon[c].w; let oldu = false;
    h.setPointerCapture(e.pointerId); h.classList.add('tut'); h.focus({ preventScroll: true }); sec.c = c; if (t === 'raf') sec.i = i;
    const git = q => { if (q.pointerId !== e.pointerId) return; const f = mm(q.clientX - x0, q.clientY - y0); if (!oldu && Math.hypot(q.clientX - x0, q.clientY - y0) < 3) return; if (!oldu) izGoster(t, c, i, document.querySelector('.tas-form .dz-sema')); oldu = true; const v = Math.round((ilk + f) / 5) * 5; d.oynat(p => t === 'raf' ? rafKaydir(p.kolon[c], i, v) : dikmeKaydir(p, c, v), 'surukle', taban); };
    const son = q => { if (q.pointerId !== e.pointerId) return; h.removeEventListener('pointermove', git); h.removeEventListener('pointerup', son); h.removeEventListener('pointercancel', son); h.classList.remove('tut'); if (oldu) izGoster(null, 0, 0, document.querySelector('.tas-form .dz-sema')); oldu ? d.bitir() : d.yenile(); };
    h.addEventListener('pointermove', git); h.addEventListener('pointerup', son); h.addEventListener('pointercancel', son);
  }
  function basla(e) { // şemada çizgiye ya da bölüme basıldı
    const h = e.target.closest?.('[role=separator][data-dz]'); if (!h) { if (mod === 'ic') tas.basla(e); return; } tas.birakMod(); tas.ciz(); const [t, c, i] = h.dataset.dz.split(':'), b = h.closest('.dz-sema').getBoundingClientRect(), { p } = d, ox = p.g / b.width, oy = p.y / b.height;
    surukle(e, t, +c, +i, (x, y) => t === 'raf' ? -y * oy : x * ox);
  }
  function tus(e) { // çizgiyi oklarla taşı; Shift ile 5 cm
    if (mod === 'ic' && tas.tus(e)) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && mod === 'ic' && !e.ctrlKey && !e.altKey && !e.metaKey && e.target.closest?.('.dz-b[aria-pressed=true]')) { e.preventDefault(); if (!e.repeat) ISLEM.sil(); return; } // seçili bölümün üstündeyken siler
    const h = e.target.closest?.('[role=separator][data-dz]'); if (!h) return; const [t, c, i] = h.dataset.dz.split(':'), y = { raf: { ArrowUp: 1, ArrowDown: -1 }, dikme: { ArrowRight: 1, ArrowLeft: -1 } }[t][e.key]; if (!y) return; e.preventDefault(); const m = y * (e.shiftKey ? 50 : 10);
    d.uygula(p => t === 'raf' ? rafKaydir(p.kolon[c], +i, p.kolon[c].bol[i].h + m) : dikmeKaydir(p, +c, p.kolon[c].w + m), h.dataset.dz);
    const s = () => document.querySelector('.tas-form .dz-sema'); izGoster(t, +c, +i, s()); izSure = setTimeout(() => izGoster(null, 0, 0, s()), 1500);
  }
  return { html, acilimUygula, yuzUygula, rafUygula, arkaUygula, arkaHepsiUygula, ledUygula, isikUygula, semaYaz, tikla, degisti, basla, tus, dokun: tas.dokun, surukle, olc, sec, toparla, kapakli: () => mod === 'kapak', hazirAc: v => el.hazir = v, bastan: () => { sec.c = sec.i = 0; ekle = false; } };
}
