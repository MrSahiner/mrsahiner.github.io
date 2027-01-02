// "Duvarım" bölümü: formun içinde kapalı duran isteğe bağlı alan. Ölçüler yazılır, çizimde sürüklenir, ok tuşlarıyla taşınır.
// Form yeniden çizilince html() ile gelir; yazarken ve sürüklerken yalnız bu bölümün içi yenilenir.
import { kur, cm } from './mobilya.js';
import { ACIKLIK, KANAT, DUVAR_SINIR, acikAd, acikEkle, acikSigdir, doldur, duvarHesap, duvarli, ortala, temizDuvar, yapis, yeniDuvar, yerSinir } from './duvar.js';
import { duvarSvg } from './duvar-cizim.js';

// d: { p, kaydet, hafif, hepsi, sakla, vazgec }   pan: iki formu da içeren panel
export function duvarKur(pan, d) {
  let acik = false, sec = null, sur = null, taslak = {}, bellek = ['', null], not = '', notAn = ''; // not yalnız yazıldığı tasarımda görünür, geri alınca kalmaz
  const kok = () => [...pan.querySelectorAll('.duvarim')].find(e => e.offsetParent) || pan.querySelector('.duvarim');
  const model = () => { const { duvar, ...q } = d.p, a = JSON.stringify(q); if (bellek[0] !== a) bellek = [a, kur(d.p)]; return bellek[1]; }, hesap = () => duvarHesap(d.p, model());
  const s = v => Math.round(v) / 10, kutu = (id, ad, v, ek = '') => `<div class="duvar-alani"><label for="dv-${id}">${ad}</label><span class="sayi"><input type="number" id="dv-${id}" inputmode="decimal" step="0.1" value="${v}"${ek}>cm</span></div>`;
  const dugme = (is, ad, ek = '') => `<button type="button" class="btn bos" id="dv-b-${is}" data-dvis="${is}"${ek}>${ad}</button>`;
  // Priz ortasından, kapı ve pencere sol kenarından ölçülür
  const deger = (a, n) => s(a.t === 'priz' && n === 'x' ? a.x + a.g / 2 : a.t === 'priz' && n === 'y' ? a.y + a.h / 2 : a[n]);
  const baslik = h => { const D = d.p.duvar; return D ? `${cm(D.en)} × ${cm(D.boy)} cm${h.uyari.length ? `, ${h.uyari.length} uyarı` : ''}` : ''; };
  const uyariHtml = h => [not && notAn === JSON.stringify(d.p) && `<p class="not">${not}</p>`, ...h.uyari.map(t => `<p class="not dikkat">${t}</p>`), ...h.bilgi.map(t => `<p class="not">${t}</p>`)].filter(Boolean).join('');
  const acikHtml = a => { const D = d.p.duvar, P = a.t === 'priz', k = (n, ad) => kutu(`${a.id}-${n}`, ad, deger(a, n), ` data-dva="${a.id}" data-dvn="${n}"`);
    return `<fieldset class="duvar-acik"><legend>${acikAd(D, a)}</legend><div class="duvar-izgara">${k('x', P ? 'Soldan, ortası' : 'Soldan')}${a.t === 'kapi' ? '' : k('y', P ? 'Yerden, ortası' : 'Yerden')}${k('g', 'En')}${k('h', 'Boy')}</div>
    ${a.t === 'kapi' ? `<div class="duvar-alani"><label for="dv-${a.id}-yon">Kanadın yönü</label><select id="dv-${a.id}-yon" data-dva="${a.id}" data-dvn="yon"><option value="">Seçilmedi</option>${Object.entries(KANAT).map(([v, t]) => `<option value="${v}"${a.yon === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>` : ''}<button type="button" class="metin" id="dv-b-sil${a.id}" data-dvis="sil" data-dva="${a.id}">${acikAd(D, a)} ölçüsünü sil</button></fieldset>`; };
  function html() {
    const p = d.p; if (!duvarli(p)) return ''; const D = p.duvar, h = D && hesap(), S = D?.supurgelik; if (D && typeof sec === 'number' && !D.acik.some(a => a.id === sec)) sec = null;
    return `<details class="duvarim"${acik ? ' open' : ''}><summary>Duvarım (isteğe bağlı) <span class="duvar-bas">${D ? baslik(h) : ''}</span></summary>
    <p class="soluk kucuk">${D ? 'Çizimde mobilyayı, kapıyı, pencereyi ve prizi sürükleyin ya da ölçüsünü yazın. Yalnız yerleşimi gösterir, fiyatı değiştirmez.' : 'Duvarınızın ölçüsünü yazarsanız mobilyanın sığıp sığmadığını, kapı, pencere ve prizle çakışmasını görürsünüz. Boş bırakabilirsiniz.'}</p>
    <div class="duvar-izgara">${kutu('en', 'Duvar eni', D ? s(D.en) : taslak.en ?? '')}${kutu('boy', 'Tavan yüksekliği', D ? s(D.boy) : taslak.boy ?? '')}</div>
    <button type="button" class="metin olc-ac" data-rehber aria-haspopup="dialog" aria-label="Duvarımı nasıl ölçerim?">Nasıl ölçerim?</button>
    ${D ? `<div class="duvar-cizim">${duvarSvg(p, h, { tut: true, sec })}</div><div class="duvar-uyari" role="status">${uyariHtml(h)}</div>
    ${p.kosede ? '<p class="not">Yalnız arka duvar, 1. kolun duvarı hesaplanır. İkinci (yan) duvar için ayrı ölçü ve açıklık girilmez; yerinde ölçüde alınır. Mobilya köşeye dayalı gösterilir.</p>' : `<div class="duvar-izgara">${kutu('x', 'Mobilya, soldan', s(D.x))}</div><div class="ikili2">${dugme('ortala', 'Ortala')}${dugme('doldur', 'Duvarı doldur')}</div>`}
    <div class="duvar-ekle" role="group" aria-label="Duvara ekle">${Object.entries(ACIKLIK).map(([t, A]) => dugme('ekle-' + t, '+ ' + A.ad, ` aria-label="${A.ad} ekle"`)).join('')}</div>${D.acik.map(acikHtml).join('')}
    <label class="onay"><input type="checkbox" id="dv-sup"${S ? ' checked' : ''}><span>Duvarda süpürgelik var</span></label>${S ? `<div class="duvar-izgara">${kutu('sh', 'Süpürgelik boyu', s(S.h))}${kutu('sd', 'Duvardan çıkıntısı', s(S.d))}</div>` : ''}
    <button type="button" class="metin" id="dv-b-kaldir" data-dvis="kaldir">Duvarı kaldır</button>` : ''}</details>`;
  }
  const odakli = e => { const o = document.activeElement; return e.contains(o) && o.id ? o.id : ''; };
  function cizimYaz(e, h) { const t = e.querySelector('.duvar-cizim'); if (!t) return; const o = odakli(t); susuyor = true; t.innerHTML = duvarSvg(d.p, h, { tut: true, sec }); if (o) document.getElementById(o)?.focus({ preventScroll: true }); susuyor = false; }
  let son = '', susuyor = false;
  // Tasarım başka yerden de değişebilir (sürgü, 3B etiket, serbest çizim): yalnız görünen bölüm yenilenir
  function yenile(zorla) {
    const e = kok(), D = d.p.duvar; if (!e || !D || !duvarli(d.p)) return; const an = JSON.stringify(d.p) + sec + not + acik; if (!zorla && an === son && e._an === an) return; son = e._an = an;
    const h = hesap(), b = baslik(h), bs = e.querySelector('.duvar-bas'); if (bs.textContent !== b) bs.textContent = b; if (!acik || !e.querySelector('.duvar-cizim')) return;
    cizimYaz(e, h); const u = e.querySelector('.duvar-uyari'), y = uyariHtml(h); if (u._y !== y) u.innerHTML = u._y = y;
    const yaz = (id, v) => { const g = e.querySelector('#dv-' + id); if (g && +g.value !== v) g.value = v; }; yaz('en', s(D.en)); yaz('boy', s(D.boy)); yaz('x', s(D.x)); if (D.supurgelik) { yaz('sh', s(D.supurgelik.h)); yaz('sd', s(D.supurgelik.d)); } for (const a of D.acik) for (const n of ['x', 'y', 'g', 'h']) yaz(`${a.id}-${n}`, deger(a, n));
  }
  const bitir = () => { d.hafif(); d.sakla(); notAn = JSON.stringify(d.p); yenile(true); };
  // Yazılan ölçü: form yeniden çizilmez, aynı anda tıklanan düğme kaybolmaz
  function yazildi(t) {
    const id = t.id.slice(3), v = Math.round(t.value * 100) / 10, p = d.p, D = p.duvar; not = '';
    if (!D) { if (!(v > 0)) { delete taslak[id]; return; } taslak[id] = t.value; if (!(taslak.en > 0 && taslak.boy > 0)) return; d.kaydet(); p.duvar = yeniDuvar(p, taslak.en * 10, taslak.boy * 10); taslak = {}; d.sakla(); return void setTimeout(d.hepsi); } // odak yerine geçtikten sonra
    if (t.type === 'checkbox') { d.kaydet(); const q = { ...D }; if (t.checked) q.supurgelik = { h: 80, d: 15 }; else delete q.supurgelik; p.duvar = q; return d.hepsi(); }
    const q = structuredClone(D), a = q.acik.find(a => a.id === +t.dataset.dva), n = t.dataset.dvn;
    if (n === 'yon') { if (t.value) a.yon = t.value; else delete a.yon; }
    else if (t.value === '' || !Number.isFinite(v) || !a && id !== 'x' && !(v > 0)) return yenile(true);
    else if (a) { const P = a.t === 'priz'; if (n === 'g' && P) { a.x += (a.g - v) / 2; a.g = v; } else if (n === 'h' && P) { a.y += (a.h - v) / 2; a.h = v; } else a[n] = P && n === 'x' ? v - a.g / 2 : P && n === 'y' ? v - a.h / 2 : v; acikSigdir(a, q); }
    else if (id === 'x') q.x = v; else if (id === 'sh') q.supurgelik.h = v; else if (id === 'sd') q.supurgelik.d = v; else q[id] = v;
    const y = temizDuvar(q); if (y.acik.length !== q.acik.length) return yenile(true); const S = DUVAR_SINIR; if (!a && id !== 'x' && y[id] !== undefined && y[id] !== Math.round(v)) not = `${id === 'en' ? 'Duvar eni' : 'Tavan yüksekliği'} ${cm(S[id][0])} ile ${cm(S[id][1])} cm arasında olabilir.`; else if (a && n !== 'yon' && Math.abs(deger(y.acik.find(b => b.id === a.id), n) * 10 - v) > 1) not = 'Ölçü, açıklık duvarın içinde kalacak biçimde düzeltildi.';
    if (JSON.stringify(y) !== JSON.stringify(temizDuvar(D))) { d.kaydet(); p.duvar = y; } bitir();
  }
  function tikla(b) {
    const p = d.p, is = b.dataset.dvis, D = p.duvar; not = ''; const e = structuredClone(p); let odak = '';
    if (is === 'ortala') ortala(p); else if (is === 'doldur') not = doldur(p); else if (is === 'kaldir') { delete p.duvar; sec = null; taslak = {}; odak = 'dv-en'; }
    else if (is === 'sil') { p.duvar = { ...D, acik: D.acik.filter(a => a.id !== +b.dataset.dva) }; sec = null; odak = 'dv-b-ekle-' + D.acik.find(a => a.id === +b.dataset.dva).t; }
    else { const r = acikEkle(D, is.slice(5)); if (typeof r === 'string') not = r; else { sec = r.id; odak = `dv-${r.id}-x`; } }
    notAn = JSON.stringify(p);
    if (JSON.stringify(e) === JSON.stringify(p)) return yenile(true); d.kaydet('', e); d.hepsi(); if (odak) document.getElementById(odak)?.focus({ preventScroll: true });
  }
  // Taşıma: her kare baştaki yerden hesaplanır, kenar ve ortalara yumuşakça yapışır
  function tasi(ad, x, yy, esik) {
    const q = structuredClone(d.p.duvar), [a0, a1] = yerSinir(d.p, ad), X = Math.min(a1, Math.max(a0, esik ? yapis(d.p, ad, x, esik) : x)); if (ad === 'm') q.x = X; else { const a = q.acik.find(a => a.id === ad); a.x = X; if (a.t !== 'kapi') a.y = yy; acikSigdir(a, q); } return q;
  }
  const yer = ad => ad === 'm' ? { x: d.p.duvar.x, y: 0 } : d.p.duvar.acik.find(a => a.id === ad), kimlik = e => { const v = e.target.closest?.('[data-dv]')?.dataset.dv; return v === undefined ? null : v === 'm' ? 'm' : +v; };
  const secYaz = ad => { if (sec === ad) return; sec = ad; pan.querySelectorAll('.duvar-tut').forEach(g => g.classList.toggle('sec', g.dataset.dv === String(ad))); };
  function bas(e) {
    const ad = kimlik(e); if (ad === null || e.button || !e.isPrimary || sur) return; const svg = e.target.closest('.duvar-svg'), b = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, o = Math.max(v.width / b.width, v.height / b.height), y = yer(ad);
    sur = { ad, x: e.clientX, y: e.clientY, x0: y.x, y0: y.y, o, id: e.pointerId, taban: structuredClone(d.p), dik: e.pointerType === 'mouse' || sec === ad, oynadi: false }; secYaz(ad); kap = svg.parentElement; try { kap.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } if (e.pointerType === 'mouse') { e.preventDefault(); document.getElementById('dv-o-' + ad)?.focus({ preventScroll: true }); }
  }
  let kap = null;
  function git(e) {
    if (!sur || e.pointerId !== sur.id) return; const dx = e.clientX - sur.x, dy = e.clientY - sur.y; if (!sur.oynadi) { if (Math.hypot(dx, dy) < 4) return; sur.oynadi = true; not = ''; d.kaydet('', sur.taban); }
    d.p.duvar = tasi(sur.ad, sur.x0 + dx * sur.o, sur.dik ? Math.round((sur.y0 - dy * sur.o) / 5) * 5 : sur.y0, 7 * sur.o); d.hafif(); yenile(true);
  }
  function son1(e) { // dokunmada sayfa kaydırması başlarsa taşıma geri alınır
    if (!sur || e.pointerId !== sur.id) return; const q = sur; sur = null; if (!q.oynadi) return; if (e.type === 'pointercancel') { d.p.duvar = q.taban.duvar; d.vazgec(); } bitir();
  }
  function tus(e) {
    const ad = kimlik(e), a = ad !== null && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], Home: [-1e6, 0], End: [1e6, 0] }[e.key]; if (!a || e.ctrlKey || e.altKey || e.metaKey) return false;
    const y = yer(ad), n = e.shiftKey ? 100 : 10; e.preventDefault(); if (a[1] && (ad === 'm' || y.t === 'kapi')) return true; not = ''; secYaz(ad); const q = tasi(ad, y.x + a[0] * n, y.y + a[1] * n, 0); if (JSON.stringify(q) !== JSON.stringify(d.p.duvar)) { d.kaydet('dv-' + ad); d.p.duvar = q; tusVar = true; d.hafif(); yenile(true); } return true;
  }
  let tusVar = false;
  const ic = e => e.target.closest?.('.duvarim');
  // Form dinleyicilerinden önce: duvarın alanları mobilyanın ölçüsü sanılmaz
  for (const o of ['input', 'change', 'click', 'keydown', 'keyup', 'toggle', 'pointerdown']) pan.addEventListener(o, e => {
    if (!ic(e)) return;
    if (o === 'click') { const b = e.target.closest('[data-dvis]'); if (b) { e.stopPropagation(); tikla(b); } }
    else if (o === 'keydown') { if (tus(e)) e.stopPropagation(); } else if (o === 'keyup') { if (tusVar) { tusVar = false; bitir(); } }
    else if (o === 'pointerdown') bas(e); else { e.stopPropagation(); if (o === 'change') yazildi(e.target); else if (o === 'toggle' && e.target.open !== acik && e.target.isConnected) { acik = e.target.open; yenile(true); } }
  }, true);
  pan.addEventListener('focusout', e => { if (tusVar && !susuyor && ic(e)) { tusVar = false; bitir(); } });
  addEventListener('pointermove', git); addEventListener('pointerup', son1); addEventListener('pointercancel', son1);
  return { html, yenile };
}
