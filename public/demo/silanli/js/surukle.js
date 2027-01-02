// İç düzende bölüm sürükle-bırak: tür listesinden şemaya, şemada bölümden bölüme. Fare, parmak (basılı tutarak) ve klavye aynı sonucu kullanır.
// Yerin kuralları dolap.js'deki bolumBirak'tadır; burada yalnız yer bulunur, önizleme çizilir ve bırakınca uygulanır.
import { T, cm } from './mobilya.js';
import { BOLUM, bolumler, yerler, bolumUyari, bolumBirak, birakYerleri } from './dolap.js';

const BASILI = 320, olcu = v => `${cm(Math.round(v))} cm`, yazi = t => document.createTextNode(t);
// d: düzenleyicinin bağlamı. o: { sema(p), ad(t, kisa), sec: { c, i } }
export function surukleKur(d, { sema, ad, sec }) {
  let s = null, m = null, onz = null, son = null; // s: süren sürükleme, m: klavyeyle yer seçme, onz: önizlenen { ne, yer, r }, son: son dokunulan nokta
  const $ = q => document.querySelector('.tas-form ' + q), S = () => $('.dz-sema'), turu = ne => ne.t || d.p.kolon[ne.c].bol[ne.i].t, ayniYer = (a, b) => a === b || a && b && a.c === b.c && a.i === b.i && a.ust === b.ust;

  // --- Yer ve yazılar ---
  function pencere() { // şemanın görünebildiği aralık: yapışkan başlığın altı ile alttaki fiyat çubuğunun üstü
    const kap = document.querySelector('.tas-pan'), q = kap.getBoundingClientRect(), cubuk = document.querySelector('.tas-alt'), a = cubuk?.getBoundingClientRect(), dar = getComputedStyle(kap).overflowY === 'visible';
    return { kap: dar ? window : kap, ust: Math.max(0, dar ? 0 : q.top, document.querySelector('.adimlik')?.getBoundingClientRect().bottom || 0), alt: Math.min(innerHeight, dar ? innerHeight : q.bottom, a?.height && getComputedStyle(cubuk).position === 'fixed' ? a.top : innerHeight) };
  }
  function vur(ne, x, y) { // ekrandaki noktanın gösterdiği yer; şemanın dışında ya da örtülü yerde null
    const k = S()?.getBoundingClientRect(), { p } = d, g = pencere(); if (!k || y < g.ust - 2 || y > g.alt + 2 || x < k.left - 12 || x > k.right + 12 || y < k.top - 20 || y > k.bottom + 20) return null;
    const X = (x - k.left) * p.g / k.width - p.g / 2, oy = k.height / p.y, H = (k.bottom - y) / oy, Y = yerler(p), i0 = Y.findIndex(q => X < q.x + q.w / 2 + T / 2), c = i0 < 0 ? Y.length - 1 : i0, l = Y[c].bol; if (p.kolon[c].diz) return { c, i: 0 };
    const i = l.findIndex(r => H < r.y + r.h + T / 2); if (i < 0) return { c, i: l.length }; const h = l[i].h * oy, f = (H - l[i].y) * oy, u = ne.t ? Math.min(16, h * 0.3) : h / 2;
    return f < u ? { c, i } : f > h - u ? { c, i: i + 1 } : { c, i, ust: 1 };
  }
  const konum = y => { const k = d.p.kolon[y.c], n = k.bol.length; return `${y.c + 1}. sütun, ${k.diz ? 'diz boşluğu' : y.ust ? `alttan ${y.i + 1}. bölümün üstü` : y.i === 0 ? 'en alt' : y.i === n ? 'en üst' : `${y.i}. ile ${y.i + 1}. bölüm arası`}`; };
  function anlat({ ne, yer, r }) {
    if (r.neden) return r.neden; const q = r.p, k = q.kolon[r.c], b = k.bol[r.i], eski = ne.t ? yer.ust && d.p.kolon[yer.c].bol[yer.i] : d.p.kolon[ne.c].bol[ne.i], uyari = new Set(bolumUyari(q, k, b));
    for (const e of r.etki) { const z = q.kolon[e.c], a = z.bol[e.i], o = new Set(bolumUyari(d.p, d.p.kolon[e.c], { ...a, h: e.once })); if (e.h < e.once) for (const t of bolumUyari(q, z, a)) if (!o.has(t)) uyari.add(t); }
    return [ne.t ? yer.ust ? `“${ad(eski.t)}” yerine, ${olcu(b.h)}.` : `Yeni bölüm ${olcu(b.h)}.` : Math.abs(eski.h - b.h) > 0.5 ? `${olcu(eski.h)} yerine ${olcu(b.h)} olur.` : `Boyu ${olcu(b.h)}, değişmez.`,
      ...r.etki.map(e => `${e.c + 1}. sütundaki “${ad(q.kolon[e.c].bol[e.i].t)}” ${olcu(e.once)} yerine ${olcu(e.h)} olur.`), ...r.not, ...(uyari.size ? ['Dikkat:', ...[...uyari].slice(0, 2)] : [])].join(' ');
  }

  // --- Önizleme: şemada sonucun kendisi çizilir ---
  function ciz(k = S()) {
    if (!k) return; const { p } = d; k.querySelector('.dz-oniz')?.remove(); const q = onz?.r?.p; if (q || k.classList.contains('bakis')) k.querySelector('.dz-resim').innerHTML = sema(q || p); k.classList.toggle('bakis', !!q);
    const ne = s?.oldu ? s.ne : m?.ne; for (const b of k.querySelectorAll('.dz-b')) b.classList.toggle('kalkti', !!ne && !ne.t && b.dataset.dz === `sec:${ne.c}:${ne.i}`); if (!onz?.r || onz.r.ayni) return;
    const g = document.createElement('div'), Y = yerler(q || p), { yer, r } = onz; g.className = 'dz-oniz'; g.setAttribute('aria-hidden', 'true');
    const kutu = (c, y, h, sinif, t, boy) => { const e = document.createElement('div'); e.className = 'dz-kt ' + sinif; Object.assign(e.style, { left: (Y[c].x - Y[c].w / 2 + p.g / 2) / p.g * 100 + '%', width: Y[c].w / p.g * 100 + '%', bottom: y / p.y * 100 + '%', height: h / p.y * 100 + '%' }); const px = h / p.y * k.clientHeight; for (const [a, v, en] of [['span', t, 42], ['i', boy, 15]]) if (v && px >= en) e.appendChild(document.createElement(a)).append(yazi(v)); g.append(e); };
    if (q) q.kolon.forEach((z, c) => { if (!z.diz) z.bol.forEach((b, i) => { const a = Y[c].bol[i], x = r.etki.some(e => e.c === c && e.i === i); kutu(c, a.y, a.h, c === r.c && i === r.i ? 'yeni' : x ? 'degisen' : '', ad(b.t, 1), olcu(b.h)); }); });
    else { const l = Y[yer.c].bol, a = l[yer.i], k0 = d.p.kolon[yer.c]; if (k0.diz) kutu(yer.c, 0, p.y, 'olmaz'); else if (yer.ust) kutu(yer.c, a.y, a.h, 'olmaz'); else kutu(yer.c, (a ? a.y - T / 2 : l.at(-1).y + l.at(-1).h + T / 2) - 12, 24, 'olmaz ara'); }
    k.append(g);
  }
  function sec_(ne, yer) { if (onz && ayniYer(onz.yer, yer)) return false; onz = yer && { ne, yer, r: bolumBirak(d.p, ne, yer) }; ciz(); return true; }
  const duyur = t => { const e = $('.dz-durum'); if (e && e.textContent !== t) e.textContent = t; };
  function birak(ne, yer) { // tek geri al adımı; olmayan yerde yalnız neden söylenir
    const r = bolumBirak(d.p, ne, yer), t = anlat({ ne, yer, r }), a = ad(turu(ne)), yerAd = konum(yer); onz = null; if (r.ayni) return ciz(); if (!r.p) { d.uygula(() => r.neden); return setTimeout(duyur, 60, 'Bırakılmadı. ' + r.neden); }
    d.uygula(p => { sec.c = r.c; sec.i = r.i; p.kolon = r.p.kolon; if (r.p.kulpOzel) p.kulpOzel = r.p.kulpOzel; else delete p.kulpOzel; return r.not.join(' '); });
    $('.dz-b[aria-pressed=true]')?.focus({ preventScroll: true }); setTimeout(duyur, 60, `“${a}” bırakıldı: ${yerAd}. ${t}`);
  }

  // --- Fare ve parmak ---
  const hayalYaz = () => { // şemanın yanındaki kart: ne taşındığı, yeni ölçüler ya da olmama nedeni
    const h = s.hayal; h.classList.toggle('olmaz', !!onz?.r.neden && !onz.r.ayni); h.replaceChildren(Object.assign(document.createElement('b'), { textContent: ad(turu(s.ne)) }), yazi(onz ? anlat(onz) : 'Şemada bir yere bırakın.'));
  };
  const hayalYer = () => { // kart şemayı örtmez: yanında yer varsa solunda, yoksa yapışkan adımların üstünde durur; adı yalnız şemanın dışındayken imleci izler
    const h = s.hayal, w = h.offsetWidth, b = h.offsetHeight, k = S()?.getBoundingClientRect(), a = document.querySelector('.adimlik')?.getBoundingClientRect(), yan = k && k.left - w - 16 >= 8, yer = (e, x, y) => Object.assign(e.style, { left: Math.min(document.documentElement.clientWidth - e.offsetWidth - 8, Math.max(8, x)) + 'px', top: Math.min(innerHeight - e.offsetHeight - 8, Math.max(8, y)) + 'px' });
    yan ? yer(h, k.left - w - 16, s.y - b / 2) : yer(h, (document.documentElement.clientWidth - w) / 2, (a?.top ?? s.y - 60) - b - 8); s.ucan.hidden = !!onz; if (!onz) yer(s.ucan, s.parmak ? s.x - s.ucan.offsetWidth / 2 : s.x + 14, s.parmak ? s.y - 80 : s.y + 16);
  };
  const yenile = () => { if (sec_(s.ne, vur(s.ne, s.x, s.y))) { hayalYaz(); duyur(onz ? `${konum(onz.yer)}. ${anlat(onz)}` : ''); } hayalYer(); };
  function kaldir() { // sürükleme gerçekten başladı
    clearTimeout(s.bekle); s.oldu = true; m = null; $('.dz-cubuk')?.remove(); try { s.el.setPointerCapture(s.id); } catch { /* işaretçi bırakılmış */ }
    s.hayal = document.createElement('div'); s.hayal.className = 'dz-hayal'; s.hayal.setAttribute('aria-hidden', 'true'); s.ucan = document.createElement('div'); s.ucan.className = 'dz-ucan'; s.ucan.setAttribute('aria-hidden', 'true'); s.ucan.textContent = ad(turu(s.ne)); document.body.append(s.hayal, s.ucan); document.documentElement.classList.add('dz-suruyor'); onz = null; ciz(); hayalYaz(); yenile(); s.kay = setInterval(kaydir, 40);
  }
  function kaydir() { // şema ekrana sığmıyorsa kenara gelince sayfa kayar
    const k = S()?.getBoundingClientRect(), { kap, ust, alt } = pencere(); if (!k || Math.hypot(s.x - s.x0, s.y - s.y0) < 12) return;
    const y = s.y < ust + 48 && k.top < ust + 4 ? -12 : s.y > alt - 48 && k.bottom > alt - 4 ? 12 : 0; if (!y) return; kap.scrollBy({ top: y, behavior: 'instant' }); yenile();
  }
  const git = e => { if (e.pointerId !== s.id) return; s.x = e.clientX; s.y = e.clientY; const u = Math.hypot(s.x - s.x0, s.y - s.y0); if (s.oldu) return yenile(); if (s.parmak) { if (u > 8) bitir(); } else if (u > 5) kaldir(); }; // parmak basılı tutmadan kayarsa sayfa kaydırmasıdır
  const ustu = e => { if (e.pointerId !== s.id) return; s.x = e.clientX; s.y = e.clientY; bitir(true); }, iptal = e => { if (e.pointerId === s.id) bitir(false, true); }, vazgec = () => bitir();
  const kacis = e => { if (!s.oldu) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') bitir(); }; // sürüklerken başka kısayol çalışmaz
  const OLAY = [['pointermove', git], ['pointerup', ustu], ['pointercancel', iptal], ['keydown', kacis], ['blur', vazgec]];
  function bitir(koy, kesildi) { // koy: bırakıldı, kesildi: işaretçi iptal oldu, tıklama gelmez
    const q = s, { oldu, ne } = q; clearTimeout(q.bekle); clearInterval(q.kay); if (oldu && koy) sec_(ne, vur(ne, q.x, q.y)); const yer = onz?.yer; for (const [a, f] of OLAY) removeEventListener(a, f, true); q.hayal?.remove(); q.ucan?.remove(); document.documentElement.classList.remove('dz-suruyor'); s = null; if (!oldu) return;
    const yut = e => { e.preventDefault(); e.stopPropagation(); }, sil = () => setTimeout(() => { for (const a of ['pointerup', 'pointercancel']) removeEventListener(a, sil, true); removeEventListener('click', yut, true); }, 30);
    if (!kesildi) { addEventListener('click', yut, true); if (koy) sil(); else for (const a of ['pointerup', 'pointercancel']) addEventListener(a, sil, true); } // bırakınca gelen tıklama bölüm seçmesin
    if (koy && yer) birak(ne, yer); else { onz = null; ciz(); duyur('Vazgeçildi, hiçbir şey değişmedi.'); }
  }
  function basla(e) {
    son = { x: e.clientX, y: e.clientY }; if (s) { bitir(); return true; } const b = e.target.closest?.('.dz-b,[data-tur]'); if (!b || e.button) return false; const [, c, i] = b.dataset.dz.split(':'), ne = b.dataset.tur ? { t: b.dataset.tur } : { c: +c, i: +i }; if (!ne.t && d.p.kolon[ne.c].diz) return false;
    s = { ne, el: b, id: e.pointerId, parmak: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (s.parmak) s.bekle = setTimeout(kaldir, BASILI); for (const [a, f] of OLAY) addEventListener(a, f, true); return true;
  }
  const dokun = e => { if (s?.oldu || e.type === 'contextmenu' && s?.parmak) e.preventDefault(); }; // sürüklerken sayfa kaymaz, basılı tutunca menü açılmaz

  // --- Klavye ve dokunup seçme ---
  const goster = () => { const yer = m.l[m.n]; onz = null; sec_(m.ne, yer); duyur(`${konum(yer)}. ${onz.r.neden ? 'Buraya bırakılamaz: ' : ''}${anlat(onz)}`); $('[data-dz=birak]')?.setAttribute('aria-disabled', !!onz.r.neden); };
  function ac(ne, dugme) {
    const l = birakYerleri(d.p, ne); if (!l.length) return d.uygula(() => 'Taşınacak başka yer yok. Önce bölüm ya da sütun ekleyin.');
    const puan = y => (y.ust ? 0.5 : 0) + Math.abs(y.c - sec.c) * 100 + Math.abs(y.i - sec.i - (ne.t ? 1 : 2)); m = { ne, l, n: l.indexOf(l.reduce((a, b) => puan(b) < puan(a) ? b : a)), dugme, imza: JSON.stringify(d.p.kolon) };
    d.yenile(); if (!m) return; $('[data-dz=birak]')?.focus({ preventScroll: true }); S()?.scrollIntoView({ block: 'nearest' }); setTimeout(() => m && goster(), 60);
  }
  function kapat() { const a = m?.dugme; m = onz = null; d.yenile(); duyur('Vazgeçildi, hiçbir şey değişmedi.'); $(`[data-dz="${a}"]`)?.focus({ preventScroll: true }); }
  const gez = y => { m.n = (m.n + y + m.l.length) % m.l.length; goster(); };
  function yon(x, y) {
    const a = m.l[m.n]; if (y) { if (m.l[m.n + y]?.c === a.c) m.n += y; return goster(); }
    const Y = yerler(d.p), boy = q => { const r = Y[q.c].bol[q.i], u = Y[q.c].bol.at(-1); return q.ust ? r.y + r.h / 2 : r ? r.y : u.y + u.h; }; for (let c = a.c + x; c >= 0 && c < Y.length; c += x) { const l = m.l.filter(q => q.c === c); if (l.length) { const h = boy(a), q = l.reduce((u, v) => Math.abs(boy(v) - h) < Math.abs(boy(u) - h) ? v : u); m.n = m.l.indexOf(q); break; } } goster();
  }
  const ISLEM = { tut: t => ac({ t }, 'tut:' + t), tasi: () => ac({ c: sec.c, i: sec.i }, 'tasi'), yer: y => m && gez(+y), vazgec: kapat, birak() { if (!m) return; const { ne, l, n } = m; if (bolumBirak(d.p, ne, l[n]).neden) return goster(); m = null; birak(ne, l[n]); } };
  function tikla(is, ...a) { // işlendiyse true
    if (ISLEM[is]) { ISLEM[is](...a); return true; } if (!m) return false;
    if (is !== 'sec') { m = onz = null; return false; } const y = son && vur(m.ne, son.x, son.y) || { c: +a[0], i: +a[1], ...(m.ne.t && { ust: 1 }) }, n = m.l.findIndex(q => ayniYer(q, y)); if (n >= 0) { m.n = n; goster(); } return true;
  }
  function tus(e) {
    son = null; if (!m || e.target.closest?.('input,select,textarea')) return false; const k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (k) yon(...k); else if (e.key === 'Escape') kapat(); else if (e.key === 'Enter' && !e.target.closest('.dz-cubuk,[data-tur]')) ISLEM.birak(); else return false; e.preventDefault(); return true;
  }
  const serit = () => `<div class="dz-turler" role="group" aria-label="Şemaya eklenecek bölüm türleri">${bolumler(d.p.tip).map(t => `<button type="button" data-dz="tut:${t}" data-tur="${t}" aria-label="${BOLUM[t].ad}: şemada yer seç">${ad(t, 1)}</button>`).join('')}</div>`;
  function cubuk() { // klavyeyle yer seçerken şemanın altındaki düğmeler; durum yazısı her zaman sayfadadır ki ekran okuyucu duysun
    if (m && m.imza !== JSON.stringify(d.p.kolon)) m = onz = null; const b = (is, t, e = '') => `<button type="button" class="btn bos${e}" data-dz="${is}">${t}</button>`;
    return `<p class="dz-durum${m ? '' : ' gizli'}" role="status"></p>${m ? `<div class="dz-cubuk dz-dugme" role="group" aria-label="“${ad(turu(m.ne))}” için yer seçin. Oklarla gezin, Enter bırakır, Esc vazgeçer">${b('yer:-1', 'Önceki yer')}${b('yer:1', 'Sonraki yer')}${b('birak', 'Buraya bırak', ' dolu')}${b('vazgec', 'Vazgeç')}</div>` : ''}`;
  }
  return { basla, tus, tikla, dokun, serit, cubuk, ciz, birakMod: () => { m = onz = null; } };
}
