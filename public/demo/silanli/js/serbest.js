// Serbest tasarım düzenleyicisi: masa için üstten, dolap için önden çizim (SVG) ve kontroller
import { MALZEME } from './ayar.js';
import { fiyat, cm, ACILIM, cekmeceYuzeyi, kalemHtml, desenSigdir } from './mobilya.js';
import { yuzDugme, gecmisHtml } from './tasarim.js';
import { kulpAyari } from './kulp.js';
import * as S from './serbest-model.js';
import { ayakR, govdeMi, kopyaAyak } from './ayak.js';
import { ayakCizer } from './ayak-cizer.js';

const kac = s => String(s).replace(/[&"<]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c]);
const yuv = v => Math.round(v / 10) * 10, yuv1 = v => Math.round(v), sikistir = (v, [a, b]) => Math.min(b, Math.max(a, v));
const TUR = ['Açık', 'Kapaklı', 'Çekmeceli'];

// d: { p (al/ver), kaydet(alan), hafif(), hepsi(), geri(), gecmisVar(), secim, renk, SEC }
export function serbestKur(svg, form, d) {
  let sec = null, bak = null, surukle = null, uyari = '', not = '', engel = '', detay = false, olcekIlk = null;
  const ayakC = ayakCizer(form, { get p() { return d.p; }, kaydet: a => kayit(a), hafif: d.hafif, hepsi() { S.ayaklariSigdir(d.p); d.hepsi(); } });
  const kayit = alan => { uyari = not = ''; d.kaydet(alan); };
  const masaMi = () => d.p.tip === 'smasa';

  // --- Değişiklik denemesi: kural dışıysa eskisi kalır ---
  function kose(n) { // köşe listesini dene
    if (S.kesisiyor(n)) return false; const b = S.sinirlar(S.sekilYol(n)), g = b.x1 - b.x0, e = b.y1 - b.y0;
    if (g < S.SINIR.masaMin || e < S.SINIR.masaMin || g > S.SINIR.masaG || e > S.SINIR.masaD) return false;
    d.p.kose = n; return true;
  }
  const es = (l, i) => { const a = l[i]; return d.p.simetri && Math.abs(a.x) > 5 ? l.findIndex((b, j) => j !== i && Math.abs(b.x + a.x) < 6 && Math.abs(b.y - a.y) < 6) : -1; };
  function koseTasi(i, x, y) {
    const n = structuredClone(d.p.kose), j = es(n, i), orta = d.p.simetri && Math.abs(n[i].x) <= 5; n[i].x = orta ? 0 : yuv(x); n[i].y = yuv(y);
    if (j >= 0) { n[j].x = -n[i].x; n[j].y = n[i].y; } return kose(n);
  }
  function ayakTasi(i, x, y) { const l = d.p.ayaklar, j = es(l, i); l[i] = { x: yuv(x), y: yuv(y) }; if (j >= 0) l[j] = { x: -l[i].x, y: l[i].y }; return true; }
  // Bir modül büyüyüp küçülünce ona bitişik komşular birlikte kayar
  function komsuKaydir(y, i, e, m) {
    const D = (a, b) => Math.min(a.y + Math.max(a.h, a.h2), b.y + Math.max(b.h, b.h2)) - Math.max(a.y, b.y) > 1, Y = (a, b) => Math.min(a.x + a.g, b.x + b.g) - Math.max(a.x, b.x) > 1;
    const sag = e.x + e.g, sol = e.x, us = S.ust(e), dR = m.x + m.g - sag, dL = m.x - sol, dU = S.ust(m) - us, l = y.filter((_, j) => j !== i);
    if (dR && l.some(n => Math.abs(n.x - sag) < 3 && D(n, e))) l.filter(n => n.x >= sag - 3).forEach(n => n.x += dR);
    if (dL && l.some(n => Math.abs(n.x + n.g - sol) < 3 && D(n, e))) l.filter(n => n.x + n.g <= sol + 3).forEach(n => n.x += dL);
    if (dU) { const k = new Set(l.filter(n => Math.abs(n.y - us) < 3 && Y(n, e))); for (let b = -1; b !== k.size;) { b = k.size; for (const a of [...k]) for (const n of l) if (Math.abs(n.y - S.ust(a)) < 3 && Y(n, a)) k.add(n); } k.forEach(n => n.y += dU); }
  }
  function modulYaz(i, o) { // ölçü sınırları ve çakışma
    const l = d.p.moduller, m = { ...l[i], ...o }, L = S.SINIR, enaz = S.ayakPay(d.p, m) + 36 + (m.raf.length + 1) * L.bolme, olcu = 'g' in o || 'h' in o || 'h2' in o;
    m.g = sikistir(yuv1(m.g), L.mg); m.d = sikistir(yuv1(m.d), L.md); m.y = Math.max(0, yuv1(m.y)); m.x = yuv1(m.x);
    m.h = sikistir(yuv1(m.h), [Math.max(L.mh[0], enaz), L.mh[1]]); m.h2 = sikistir(yuv1(m.h2), [Math.max(L.mh[0], enaz), L.mh[1]]);
    m.raf = [...m.raf]; S.raflariAyir(d.p, m); // alçalan modülde raflar üst üste binmesin
    if (Math.abs(m.h - m.h2) > m.g * 1.2) { if (olcu) uyari = 'Eğim çok dik oldu. İki kenarın boyunu birbirine yaklaştırın ya da modülü genişletin.'; return false; } // en dik eğim ~50°
    let neden = '';
    for (const it of olcu ? [true, false] : [false]) {
      const y = l.map((q, k) => k === i ? m : { ...q }); if (it) komsuKaydir(y, i, l[i], m); const p = { ...d.p, moduller: y }, g = Math.max(...y.map(q => q.x + q.g)) - Math.min(...y.map(q => q.x));
      if (g > L.g) neden ||= `Toplam genişlik ${cm(L.g)} cm’yi geçemez.`; else if (Math.max(...y.map(S.ust)) > L.y) neden ||= `Toplam yükseklik ${cm(L.y)} cm’yi geçemez.`; else if (y.some(q => q.y < 0 || S.cakisiyor(p, q))) neden ||= 'Bu ölçüde modül yanındakine veya üstündekine çarpıyor. Önce onu kaydırın.';
      else { d.p.moduller = y; return true; }
    }
    engel = neden; if (olcu) uyari = neden; return false;
  }
  function yasla(i, x, y) { // komşu kenarlara yapış
    const l = d.p.moduller, m = l[i], E = 45; let bx = [E, x], by = [E, y];
    const dene = (b, v, h) => { if (Math.abs(v - h) < b[0]) { b[0] = Math.abs(v - h); b[1] = h; } };
    l.forEach((n, k) => { if (k === i) return; for (const h of [n.x, n.x + n.g, n.x - m.g, n.x + n.g - m.g]) dene(bx, x, h); if (!S.egik(n)) dene(by, y, n.y + n.h); dene(by, y, n.y); if (!S.egik(m)) dene(by, y, S.ust(n) - m.h); }); dene(by, y, 0);
    const X = bx[1] === x ? yuv(x) : bx[1], Y = by[1] === y ? yuv(y) : by[1];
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

  // --- Çizim ---
  function bakis() {
    const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return;
    let x0, x1, y0, y1; const p = d.p;
    if (masaMi()) { const b = S.sinirlar([...S.sekilYol(p.kose), ...p.kose.map(k => [k.x, k.y])]); ({ x0, x1, y0, y1 } = b); }
    else { x0 = Math.min(...p.moduller.map(m => m.x)); x1 = Math.max(...p.moduller.map(m => m.x + m.g)); y0 = -Math.max(...p.moduller.map(S.ust)); y1 = 0; }
    const kar = Math.max((x1 - x0) / (r.width - 110), (y1 - y0) / (r.height - 100)); // mm/piksel
    const w = r.width * kar, h = r.height * kar; bak = { s: kar, w, h, x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2 - 8 * kar };
    svg.setAttribute('viewBox', `${bak.x} ${bak.y} ${w} ${h}`);
  }
  const yazi = (x, y, t, c = '') => `<text class="${c}" x="${x}" y="${y}" font-size="${14 * bak.s}">${t}</text>`;
  function olcuCiz(x0, x1, y0, y1) {
    const s = bak.s, o = 22 * s, k = 5 * s;
    return `<path class="olcu" d="M${x0} ${y1 + o}H${x1}M${x0} ${y1 + o - k}v${2 * k}M${x1} ${y1 + o - k}v${2 * k}M${x0 - o} ${y0}V${y1}M${x0 - o - k} ${y0}h${2 * k}M${x0 - o - k} ${y1}h${2 * k}"/>` +
      yazi((x0 + x1) / 2, y1 + o + 16 * s, cm(Math.round(x1 - x0)), 'orta') + `<g transform="translate(${x0 - o - 6 * s} ${(y0 + y1) / 2}) rotate(-90)">${yazi(0, 0, cm(Math.round(y1 - y0)), 'orta')}</g>`;
  }
  const secili = (t, i) => sec?.t === t && sec.i === i;
  function tut(t, i, x, y, ad, ic) { return `<g class="tut ${t}${secili(t, i) ? ' secili' : ''}" data-t="${t}" data-i="${i}" tabindex="0" role="button" aria-label="${ad}" transform="translate(${x} ${y}) scale(${bak.s})"><circle class="alan0" r="20"/>${ic}</g>`; }
  function ciz() {
    if (!surukle || !bak) bakis(); if (!bak) return;
    const p = d.p, s = bak.s, odak = document.activeElement?.closest?.('svg') === svg ? [document.activeElement.dataset.t, document.activeElement.dataset.i] : null; let h = '';
    const adim = 100; for (let x = Math.ceil(bak.x / adim) * adim; x < bak.x + bak.w; x += adim) h += `M${x} ${bak.y}v${bak.h}`; for (let y = Math.ceil(bak.y / adim) * adim; y < bak.y + bak.h; y += adim) h += `M${bak.x} ${y}h${bak.w}`;
    h = `<path class="izgara" d="${h}"/>`;
    if (masaMi()) {
      const yol = S.sekilYol(p.kose), b = S.sinirlar(yol);
      h += `<path class="tabla" d="M${yol.map(q => q.map(Math.round).join(' ')).join('L')}Z"/><path class="kontrol" d="M${p.kose.map(k => k.x + ' ' + k.y).join('L')}Z"/>` + olcuCiz(b.x0, b.x1, b.y0, b.y1);
      if (p.kose.length < 16) p.kose.forEach((k, i) => { const n = p.kose[(i + 1) % p.kose.length]; if (Math.hypot(n.x - k.x, n.y - k.y) / s > 76) h += tut('ekle', i, (k.x + n.x) / 2, (k.y + n.y) / 2, `${i + 1}. kenara köşe ekle`, '<circle r="8"/><path d="M-4 0H4M0 -4V4"/>'); });
      p.ayaklar.forEach((a, i) => { const r = Math.max(9, ayakR(p) / s), dis = S.ayakSigar(yol, a, p) ? '' : ' class="dis"'; h += tut('ayak', i, a.x, a.y, `${i + 1}. ayak, ok tuşlarıyla taşınır`, p.ayakBicim === 'kare' ? `<rect${dis} x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/>` : `<circle${dis} r="${r}"/>`); });
      p.kose.forEach((k, i) => h += tut('kose', i, k.x, k.y, `${i + 1}. köşe, ok tuşlarıyla taşınır`, '<circle r="9"/>'));
      if (sec?.t === 'kose' && p.kose[sec.i]) for (const j of [-1, 1]) { const a = p.kose[sec.i], c = p.kose[(sec.i + j + p.kose.length) % p.kose.length], u = Math.hypot(c.x - a.x, c.y - a.y); if (u / s > 60) h += yazi(a.x + (c.x - a.x) * 0.28, a.y + (c.y - a.y) * 0.28 - 12 * s, cm(Math.round(u)), 'orta vurgu'); }
    } else {
      const x0 = Math.min(...p.moduller.map(m => m.x)), x1 = Math.max(...p.moduller.map(m => m.x + m.g)), t = Math.max(...p.moduller.map(S.ust));
      h += `<path class="zemin" d="M${bak.x} 0h${bak.w}"/>`;
      p.moduller.forEach((m, i) => {
        const ay = S.ayakPay(p, m), Y = v => -(m.y + v), kos = [[m.x, Y(ay)], [m.x + m.g, Y(ay)], [m.x + m.g, Y(m.h2)], [m.x, Y(m.h)]];
        h += `<g class="modul${secili('modul', i) ? ' secili' : ''}" data-t="modul" data-i="${i}" tabindex="0" role="button" aria-label="${i + 1}. modül, ${cm(m.g)} × ${cm(Math.max(m.h, m.h2))} cm, ok tuşlarıyla taşınır"><path class="govde" d="M${kos.map(q => q.join(' ')).join('L')}Z"/>`;
        S.bolmeler(p, m).forEach((b, r) => {
          const e = S.egik(m) && b.son, y = Y(b.y), k = 18, a = [[m.x + k, y], [m.x + m.g - k, y], [m.x + m.g - k, e ? Y(m.h2 - 22) : Y(b.y + b.h)], [m.x + k, e ? Y(m.h - 22) : Y(b.y + b.h)]], tur = m.hucre[r] || 0;
          h += `<path class="bolme b${tur}" data-r="${r}" d="M${a.map(q => q.join(' ')).join('L')}Z"/>`;
          if (tur === 2) { const n = Math.max(1, Math.round(b.h / 260)); for (let q = 0; q < n; q++) h += `<path class="cizgi" d="M${m.x + k} ${Y(b.y + b.h * q / n)}h${m.g - 2 * k}M${m.x + m.g / 2 - 60} ${Y(b.y + b.h * (q + 0.5) / n)}h120"/>`; }
          const ac = m.acilim || p.acilim || 'mentese', X0 = m.x + k, X1 = m.x + m.g - k, Xo = m.x + m.g / 2, Yo = Y(b.y + b.h / 2);
          if (tur === 1 && ac !== 'mentese' && !e) h += `<path class="cizgi" d="${{ surgu: `M${Xo} ${y}V${Y(b.y + b.h)}M${Xo - 110} ${Yo}h80m-25 -20l25 20l-25 20M${Xo + 110} ${Yo}h-80m25 -20l-25 20l25 20`, katlanir: (m.g > 656 ? [0.25, 0.5, 0.75] : [0.5]).map(t => `M${X0 + (X1 - X0) * t} ${y}V${Y(b.y + b.h)}`).join(''), yukari: `M${X0} ${y}L${Xo} ${Y(b.y + b.h)}L${X1} ${y}`, asagi: `M${X0} ${Y(b.y + b.h)}L${Xo} ${y}L${X1} ${Y(b.y + b.h)}`, kepenk: [...Array(Math.max(2, Math.round(b.h / 84))).keys()].slice(1).map(q => `M${X0} ${Y(b.y + q * 84)}H${X1}`).join('') }[ac]}"/>`;
          else if (tur === 1) h += `<path class="cizgi" d="M${m.g > 656 ? `${m.x + m.g / 2} ${y}V${Y(b.y + b.h)}` : `${m.x + m.g - 60} ${Y(b.y + b.h / 2 - 50)}v-100`}"/>`;
        });
        if (ay) h += `<path class="govde" d="M${m.x + 30} ${-m.y}V${Y(ay)}M${m.x + m.g - 30} ${-m.y}V${Y(ay)}"/>`;
        h += '</g>';
      });
      h += olcuCiz(x0, x1, -t, 0);
      const m = sec?.t === 'modul' && p.moduller[sec.i];
      if (m) {
        const i = sec.i, ok = '<rect x="-7" y="-13" width="14" height="26" rx="3"/>', ok2 = '<rect x="-13" y="-7" width="26" height="14" rx="3"/>', om = -(m.y + Math.min(m.h, m.h2) / 2);
        S.bolmeler(p, m).slice(0, -1).forEach((b, r) => h += tut('raf', r, m.x + m.g / 2, -(m.y + b.y + b.h + 9), `${r + 1}. raf, yukarı aşağı oklarla taşınır`, '<rect x="-16" y="-5" width="32" height="10" rx="3"/>'));
        h += tut('sol', i, m.x, om, 'Sol kenar', ok) + tut('sag', i, m.x + m.g, om, 'Sağ kenar', ok);
        h += m.egimli ? tut('ustsol', i, m.x + 0.12 * m.g, -(m.y + m.h + (m.h2 - m.h) * 0.12), 'Sol üst yükseklik', ok2) + tut('ustsag', i, m.x + 0.88 * m.g, -(m.y + m.h + (m.h2 - m.h) * 0.88), 'Sağ üst yükseklik', ok2) : tut('ust', i, m.x + m.g / 2, -(m.y + m.h), 'Yükseklik', ok2);
        h += yazi(m.x + m.g / 2, -(m.y + (m.h + m.h2) / 2) - 14 * s, `${cm(m.g)} × ${cm(Math.max(m.h, m.h2))}`, 'orta vurgu');
      }
    }
    svg.innerHTML = h;
    if (odak) svg.querySelector(`[data-t="${odak[0]}"][data-i="${odak[1]}"]`)?.focus({ preventScroll: true });
  }

  // --- Sürükleme ---
  const konum = e => { const r = svg.getBoundingClientRect(); return [bak.x + (e.clientX - r.left) * bak.s, bak.y + (e.clientY - r.top) * bak.s]; };
  function koseEkle(i, x, y) {
    const n = structuredClone(d.p.kose), a = n[i], b = n[(i + 1) % n.length], r = Math.max(a.r, b.r), es2 = d.p.simetri && Math.abs(a.x + b.x) > 12 ? n.findIndex((q, j) => { const w = n[(j + 1) % n.length]; return j !== i && Math.abs(q.x + b.x) < 6 && Math.abs(q.y - b.y) < 6 && Math.abs(w.x + a.x) < 6 && Math.abs(w.y - a.y) < 6; }) : -1;
    const yeni = { x: Math.abs(a.x + b.x) <= 12 && d.p.simetri ? 0 : x, y, r }, l = [[i, yeni]]; if (es2 >= 0) l.push([es2, { x: -yeni.x, y, r }]);
    l.sort((q, w) => w[0] - q[0]).forEach(([k, v]) => n.splice(k + 1, 0, v));
    if (!kose(n)) return -1; return n.indexOf(yeni);
  }
  svg.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-t]'); if (e.button || !e.isPrimary) return; if (!h) { sec = null; ciz(); formCiz(); return; }
    e.preventDefault(); const t = h.dataset.t, i = +h.dataset.i, [x, y] = konum(e); svg.setPointerCapture(e.pointerId);
    surukle = { t, i, x, y, sx: e.clientX, sy: e.clientY, r: e.target.dataset.r, eskiSec: secili(t, i), oynadi: false };
    if (t === 'ekle') { kayit(); const a = d.p.kose[i], b = d.p.kose[(i + 1) % d.p.kose.length], k = koseEkle(i, (a.x + b.x) / 2, (a.y + b.y) / 2); if (k < 0) { surukle = null; return; } surukle = { ...surukle, t: 'kose', i: k, kayitli: true }; sec = { t: 'kose', i: k }; }
    else if (['kose', 'ayak', 'modul'].includes(t)) sec = { t, i };
    const m = d.p.moduller?.[sec?.t === 'modul' ? sec.i : i]; if (m) surukle.m = { ...m, raf: [...m.raf] };
    ciz(); svg.focus({ preventScroll: true });
  });
  svg.addEventListener('pointermove', e => {
    const s = surukle; if (!s) return; if (!s.oynadi && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 5) return;
    if (!s.oynadi) { s.oynadi = true; if (!s.kayitli) kayit(); }
    const [x, y] = konum(e), dx = x - s.x, dy = y - s.y, m = s.m;
    if (s.t === 'kose') koseTasi(s.i, x, y); else if (s.t === 'ayak') ayakTasi(s.i, x, y);
    else if (s.t === 'modul') yasla(s.i, m.x + dx, m.y - dy);
    else if (s.t === 'raf') rafTasi(sec.i, s.i, m, -dy);
    else kenar(s.t, s.i, m, dx, dy);
    d.hafif(); ciz();
  });
  const bitir = () => {
    const s = surukle; surukle = null; if (!s) return;
    if (!s.oynadi && s.t === 'modul' && s.eskiSec && s.r !== undefined) return bolmeCevir(`${s.i}:${s.r}`);
    if (s.t === 'modul' && s.oynadi && !engel) uyari = ''; // boş yere bırakıldıysa çarpma nedeni silinir
    d.yeniAdim(); d.hepsi();
  };
  svg.addEventListener('pointerup', bitir); svg.addEventListener('pointercancel', bitir);
  function kenar(t, i, m, dx, dy) {
    const s = d.p.moduller[i], iten = n => t === 'sag' ? n.x >= s.x + s.g - 3 : t === 'sol' ? n.x + n.g <= s.x + 3 : false; // birlikte kayacak komşuya yapışılmaz
    const en = v => { let b = [45, yuv(v)]; for (const n of d.p.moduller) if (n !== s && !iten(n)) for (const h of [n.x, n.x + n.g]) if (Math.abs(h - v) < b[0]) b = [Math.abs(h - v), h]; return b[1]; };
    const boy = v => { let b = [35, yuv(v)]; for (const n of d.p.moduller) if (n !== s && Math.abs(n.y - S.ust(s)) > 3) for (const h of [n.y, n.y + n.h, n.y + n.h2]) if (Math.abs(h - m.y - v) < b[0]) b = [Math.abs(h - m.y - v), h - m.y]; return b[1]; };
    if (t === 'sag') return modulYaz(i, { g: en(m.x + m.g + dx) - m.x });
    if (t === 'sol') { const g = sikistir(yuv(m.x + m.g - en(m.x + dx)), S.SINIR.mg); return modulYaz(i, { g, x: m.x + m.g - g }); }
    if (t === 'ust') { const h = boy(m.h - dy); return modulYaz(i, { h, h2: h, raf: m.raf }); }
    return modulYaz(i, t === 'ustsol' ? { h: boy(m.h - dy), raf: m.raf } : { h2: boy(m.h2 - dy), raf: m.raf });
  }
  function rafTasi(mi, r, m, dy) {
    const q = d.p.moduller[mi], IH = S.rafBoyu(d.p, q), e = (S.SINIR.bolme + 18) / IH, a = (r ? q.raf[r - 1] : 0) + e, b = (r < q.raf.length - 1 ? q.raf[r + 1] : 1) - e;
    if (a <= b) q.raf[r] = sikistir(Math.round((m.raf[r] * IH + dy) / 5) * 5 / IH, [a, b]);
  }
  svg.addEventListener('keydown', e => {
    const h = e.target.closest?.('[data-t]'); if (!h) return; const t = h.dataset.t, i = +h.dataset.i, A = e.shiftKey ? 50 : 10, [x, y] = { ArrowLeft: [-A, 0], ArrowRight: [A, 0], ArrowUp: [0, -A], ArrowDown: [0, A] }[e.key] || [];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (t === 'ekle') { kayit(); const a = d.p.kose[i], b = d.p.kose[(i + 1) % d.p.kose.length], k = koseEkle(i, (a.x + b.x) / 2, (a.y + b.y) / 2); if (k >= 0) sec = { t: 'kose', i: k }; } else if (['kose', 'ayak', 'modul'].includes(t)) sec = { t, i }; return d.hepsi(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && ['kose', 'ayak', 'modul'].includes(t)) { e.preventDefault(); sec = { t, i }; return sil(); }
    if (x === undefined) return; e.preventDefault(); kayit('ok' + t + i); const p = d.p;
    if (t === 'kose') { sec = { t, i }; koseTasi(i, p.kose[i].x + x, p.kose[i].y + y); } else if (t === 'ayak') { sec = { t, i }; ayakTasi(i, p.ayaklar[i].x + x, p.ayaklar[i].y + y); }
    else if (t === 'modul') { sec = { t, i }; if (!modulYaz(i, { x: p.moduller[i].x + x, y: p.moduller[i].y - y })) carpti(); } else if (t === 'raf') rafTasi(sec.i, i, structuredClone(p.moduller[sec.i]), -y); else if (t !== 'ekle') kenar(t, i, { ...p.moduller[i] }, x, y);
    d.hepsi();
  });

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
    if (t === 'kose') { if (p.kose.length <= 3) uyari = 'Tablanın en az üç köşesi olmalı.'; else { const j = es(p.kose, i), n = p.kose.filter((_, k) => k !== i && (k !== j || p.kose.length <= 4)); kayit(); if (kose(n)) sec = null; else uyari = 'Bu köşe silinirse tabla çok küçülüyor.'; } }
    else if (t === 'ayak') { kayit(); const j = es(p.ayaklar, i); p.ayaklar = p.ayaklar.filter((_, k) => k !== i && k !== j); sec = null; }
    else if (t === 'modul') { if (p.moduller.length < 2) uyari = 'En az bir modül kalmalı.'; else { kayit(); p.moduller.splice(i, 1); kulpKaydir(i, true); sec = null; } }
    d.hepsi();
  }
  function modulEkle(kaynak) {
    const p = d.p, l = p.moduller, x1 = Math.max(...l.map(m => m.x + m.g)), x0 = Math.min(...l.map(m => m.x)), m = kaynak ? { ...structuredClone(kaynak), x: x1, y: kaynak.y } : { x: x1, y: 0, g: 450, h: 900, h2: 900, d: Math.min(400, p.d), raf: [0.5], hucre: [0, 0] };
    if (l.length >= 14) { uyari = 'En fazla 14 modül eklenebilir.'; return d.hepsi(); }
    kayit();
    if (x1 + m.g - x0 > S.SINIR.g) { // sağda yer yoksa üstte ilk boş yere
      const y = Math.max(...l.map(S.ust)); m.x = x0; m.y = y; if (y + Math.max(m.h, m.h2) > S.SINIR.y) { uyari = 'Yeni modüle yer kalmadı. Bir modülü küçültün ya da silin.'; return d.hepsi(); }
    }
    l.push(m); sec = { t: 'modul', i: l.length - 1 }; d.hepsi();
  }
  function bolmeCevir(k) {
    const [i, r] = k.split(':').map(Number), m = d.p.moduller[i], b = S.bolmeler(d.p, m)[r]; if (!b) return; kayit(); sec = { t: 'modul', i };
    let t = ((m.hucre[r] || 0) + 1) % 3; if (t === 2 && (b.h > 900 || (S.egik(m) && b.son))) t = 0; m.hucre[r] = t; d.hepsi(); // eğimli ve boy bölmeye çekmece olmaz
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
  function masaForm(p) {
    const k = sec?.t === 'kose' && p.kose[sec.i], a = sec?.t === 'ayak' && p.ayaklar[sec.i];
    return `<section data-asama="1"><fieldset><legend>Başlangıç şekli</legend><div class="sekiller">${Object.entries(S.MASA_SEKIL).map(q => kucukResim(...q)).join('')}</div></fieldset>
    <fieldset class="secim-kutu"><legend>${k ? `Seçili köşe (${sec.i + 1}.)` : 'Tabla şekli'}</legend>
    ${k ? surgu('r', 'Yuvarlaklık', Math.min(1000, k.r), 0, 1000) + '<div class="ikili2"><button class="btn bos" data-is="sil">Köşeyi sil</button><button class="btn bos" data-is="hepsine">Hepsine uygula</button></div>' : '<p class="soluk kucuk">Çizimde köşeleri sürükleyin. Kenardaki artıya basınca yeni köşe eklenir. Yuvarlatmak veya silmek için köşeye dokunun.</p>'}
    <label class="onay"><input type="checkbox" id="f-simetri" ${p.simetri ? 'checked' : ''}><span>Sağ ve sol simetrik olsun</span></label></fieldset>
    <fieldset><legend>Ölçü</legend>${surgu('tg', 'Genişlik', p.g, S.SINIR.masaMin, S.SINIR.masaG)}${surgu('td', 'Derinlik', p.d, S.SINIR.masaMin, S.SINIR.masaD)}
    <label class="onay"><input type="checkbox" id="f-oran" ${p.oran ? 'checked' : ''}><span>Genişlik ve derinlik birlikte, aynı oranda değişsin</span></label>${surgu('y', 'Yükseklik', p.y, 350, 1100)}${surgu('kalinlik', 'Tabla kalınlığı', p.kalinlik, 18, 60, 2)}</fieldset></section>
    <section data-asama="2">
    ${a ? `<fieldset class="secim-kutu"><legend>Seçili ayak (${sec.i + 1}.)</legend><div class="ikili2"><button class="btn bos" data-is="sil">Ayağı sil</button></div></fieldset>` : ''}
    ${ayakC.galeri()}
    ${p.ayakOzel ? `<button class="btn bos kendi-ayak" data-ayak="ozel" aria-pressed="${p.ayakBicim === 'ozel'}">${p.ayakBicim === 'ozel' ? 'Kendi çizdiğiniz ayak seçili' : 'Kendi çizdiğim ayağa dön'}</button>` : ''}
    ${p.ayakBicim === 'ozel' ? ayakC.html() : p.ayakBicim === 'firkete' ? '' : '<button class="btn" data-is="ayaktasarla">Bu ayağı kendim tasarlayayım</button>'}
    <div class="ikili2"><button class="btn bos" data-is="ayakekle">Ayak ekle</button><button class="btn bos" data-is="ayakoto">Ayakları yerleştir</button></div></section>
    <section data-asama="3">${d.renk('Ahşap', 'malzeme')}
    ${p.ayakBicim === 'firkete' ? '' : `<label class="onay"><input type="checkbox" id="f-ayakMetal" ${p.ayakMetal ? 'checked' : ''}><span>Ayaklar siyah metal olsun</span></label>`}</section>
    <section data-asama="4">
    <div class="alan"><label for="f-yazi">CNC ile kazınacak yazı (isteğe bağlı)</label><input id="f-yazi" maxlength="60" value="${kac(d.yaziAl())}" placeholder="Örneğin bir isim veya tarih" autocomplete="off"></div>
    ${yuzDugme(false)}`;
  }
  const modulRenk = (ad, alan, v) => `<div class="alan"><label for="f-${alan}">${ad}</label><select id="f-${alan}"><option value="">Genel renkle aynı</option>${Object.entries(MALZEME).map(([k, m]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${m.ad}</option>`).join('')}</select></div>`;
  function dolapForm(p) {
    const m = sec?.t === 'modul' && p.moduller[sec.i], L = S.SINIR;
    const yok = '<p class="soluk kucuk">Rafları ve bölmeleri değiştirmek için çizimde bir modüle dokunun.</p>';
    return `<section data-asama="1"><fieldset><legend>Başlangıç düzeni</legend><div class="sekiller">${Object.entries(S.DOLAP_SEKIL).map(q => kucukResim(...q)).join('')}</div></fieldset>
    <div class="ikili2"><button class="btn" data-is="modulekle">Modül ekle</button>${m ? '<button class="btn bos" data-is="kopya">Kopyala</button><button class="btn bos" data-is="sil">Sil</button>' : ''}</div>
    ${m ? `<fieldset class="secim-kutu"><legend>Seçili modül (${sec.i + 1}.)</legend>
      ${surgu('mg', 'Genişlik', m.g, ...L.mg)}${m.egimli ? surgu('mh', 'Sol boy', m.h, ...L.mh) + surgu('mh2', 'Sağ boy', m.h2, ...L.mh) : surgu('mh', 'Yükseklik', m.h, ...L.mh)}${surgu('md', 'Derinlik', m.d, ...L.md)}${surgu('my', 'Yerden', m.y, 0, 2300)}
      <label class="onay"><input type="checkbox" id="f-egimli" ${m.egimli ? 'checked' : ''}><span>Üstü eğimli olsun (çatı veya merdiven altı)</span></label></fieldset>`
      : '<p class="soluk kucuk">Çizimde bir modüle dokunun: sürükleyip taşıyın, kenarlarından tutup boyutlandırın. Modüller birbirine yapışır; havada bıraktığınız modül duvara asılır.</p>'}</section>
    <section data-asama="2">${m ? `<fieldset class="secim-kutu"><legend>Seçili modül (${sec.i + 1}.)</legend>
      <div class="adim"><span id="f-rafad">Raf sayısı</span><div role="group" aria-labelledby="f-rafad"><button data-raf="-1" ${m.raf.length ? '' : 'disabled'} aria-label="Raf azalt">−</button><output>${m.raf.length}</output><button data-raf="1" aria-label="Raf artır">+</button></div></div>
      <p class="soluk kucuk">Bölmeye dokundukça açık, kapaklı ve çekmeceli olur. Rafları çizimde sürükleyebilirsiniz.</p>
      <div class="hucreler" style="grid-template-columns:minmax(0,1fr)">${m.hucre.map((t, r) => `<button data-bol="${sec.i}:${r}" class="t${t}" aria-label="Alttan ${r + 1}. bölme: ${TUR[t]}"></button>`).reverse().join('')}</div>
      <p class="aciklama kucuk"><i class="t0"></i>Açık <i class="t1"></i>Kapaklı <i class="t2"></i>Çekmeceli</p>
      ${m.hucre.includes(1) ? `<div class="alan"><label for="f-acilim">Bu modülün kapak açılışı</label><select id="f-acilim"><option value="">Genel açılışla aynı</option>${Object.entries(ACILIM).map(([k, a]) => `<option value="${k}" ${m.acilim === k ? 'selected' : ''}>${a}</option>`).join('')}</select></div>` : ''}${m.aski || S.bolmeler(p, m).some(b => b.h > 900) ? `<label class="onay"><input type="checkbox" id="f-aski" ${m.aski ? 'checked' : ''}><span>Boy bölmeye askı borusu konsun</span></label>` : ''}</fieldset>` : yok}
    ${p.moduller.some(m => m.hucre.includes(1)) ? d.secim('Kapak açılışı', 'acilim', ACILIM) : ''}${d.secim('Yere basan modüllerin ayağı', 'ayak', d.SEC.ayak)}</section>
    <section data-asama="3">${m ? `<fieldset class="secim-kutu"><legend>Seçili modül (${sec.i + 1}.)</legend>${modulRenk('Bu modülün gövdesi', 'malzeme', m.malzeme)}${modulRenk('Bu modülün kapakları', 'kapakMalzeme', m.kapakMalzeme)}</fieldset>` : ''}
    ${d.renk('Gövde', 'malzeme')}${d.renk('Kapak ve çekmece', 'kapakMalzeme')}</section>
    <section data-asama="4">${d.secim('Kapak yüzeyi (CNC)', 'kapak', d.SEC.kapak)}${p.moduller.some(m => S.egik(m) && m.hucre.at(-1) === 1) ? '<p class="soluk kucuk">Eğimli kapaklar düz yapılır.</p>' : ''}${p.moduller.some(m => m.hucre.includes(2)) ? d.secim('Çekmece yüzeyi (CNC)', 'cekmeceYuzey', d.SEC.kapak, cekmeceYuzeyi(p)) : ''}${d.secim('Kulp', 'kulp', d.SEC.kulp, kulpAyari(p, 'kapak').model)}${yuzDugme(p.moduller.some(m => m.hucre.some(Boolean)), d.kulpOzet())}`;
  }
  const durumHtml = n => `${[uyari, ...n.hata].filter(Boolean).map(t => `<p class="not kotu">${t}</p>`).join('')}${[not, ...n.bilgi].filter(Boolean).map(t => `<p class="not">${t}</p>`).join('')}`;
  let sonDurum = '', sonSec = '';
  function durum() { d.cizNeden(uyari); const e = form.querySelector('.ser-durum'), h = durumHtml(S.denetle(d.p)); if (e && h !== sonDurum) e.innerHTML = sonDurum = h; }
  function formCiz() {
    const p = d.p, o = document.activeElement, od = form.contains(o) && (o.id ? '#' + o.id : ['is', 'raf', 'bol', 'sekil', 'ayak'].filter(k => o.dataset[k]).map(k => `[data-${k}="${o.dataset[k]}"]`)[0] || (o.name && `[name="${o.name}"]:checked`));
    const f = fiyat(p), n = S.denetle(p); if (sec && !(({ kose: p.kose, ayak: p.ayaklar, modul: p.moduller })[sec.t]?.[sec.i])) sec = null;
    form.innerHTML = `<div class="tas-bas">${`<fieldset class="tur" data-asama="1"><legend>Ne tasarlıyorsunuz?</legend><div class="secenek"><label><input type="radio" name="f-tur" value="smasa" ${masaMi() ? 'checked' : ''}><span>Masa</span></label><label><input type="radio" name="f-tur" value="sdolap" ${masaMi() ? '' : 'checked'}><span>Dolap ve raf</span></label></div></fieldset>`}${gecmisHtml('f', d.gecmisVar(), d.ileriVar())}</div>
    <div class="t-uyari" role="status"></div>
    <div role="status" class="ser-durum">${sonDurum = durumHtml(n)}</div>
    ${masaMi() ? masaForm(p) : dolapForm(p)}
    <details ${detay ? 'open' : ''}><summary>Fiyat nasıl oluşuyor?</summary><dl class="kalem">${kalemHtml(f)}</dl><p class="soluk kucuk">Montaj dahildir. Fiyat yerinde ölçüden sonra kesinleşir.</p></details></section>`;
    const yeniSec = sec ? sec.t + sec.i : ''; if (yeniSec !== sonSec && sec) { const a = d.asama(); if (sec.t === 'kose') d.asamaSec(1); else if (sec.t === 'ayak') d.asamaSec(2); else if (sec.t === 'modul' && a === 4) d.asamaSec(1); } sonSec = yeniSec;
    if (od) form.querySelector(od)?.focus({ preventScroll: true });
  }
  const sayisal = (id, v) => { // sürgü ve sayı kutusu
    const p = d.p, m = p.moduller?.[sec?.i];
    if (id === 'tg' || id === 'td') { // çizilen şekli ölçüye getir
      const L = S.SINIR, iz = JSON.stringify([p.kose, p.ayaklar]); if (olcekIlk && olcekIlk.iz !== iz) olcekIlk = null; olcekIlk ??= structuredClone({ kose: p.kose, ayaklar: p.ayaklar, g: p.g, d: p.d }); const o = olcekIlk;
      let g = id === 'tg' ? sikistir(v, [L.masaMin, L.masaG]) : p.oran ? o.g * v / o.d : o.g, e = id === 'td' ? sikistir(v, [L.masaMin, L.masaD]) : p.oran ? o.d * v / o.g : o.d;
      if (p.oran) { const k = sikistir(g / o.g, [Math.max(L.masaMin / o.g, L.masaMin / o.d), Math.min(L.masaG / o.g, L.masaD / o.d)]); g = o.g * k; e = o.d * k; }
      if (!S.tablaOlcekle(p, o, g, e)) uyari = 'Bu ölçüde köşeler birbirine giriyor. Önce bir iki köşe silin.';
      for (const [a, w] of [['tg', p.g], ['td', p.d]]) if (a !== id) { form.querySelector('#f-' + a).value = w; form.querySelector('#g-' + a).value = w / 10; }
      o.iz = JSON.stringify([p.kose, p.ayaklar]); return id === 'tg' ? p.g : p.d;
    }
    if (id === 'r') { const n = structuredClone(p.kose), j = es(n, sec.i); n[sec.i].r = v; if (j >= 0) n[j].r = v; kose(n); return p.kose[sec.i].r; }
    if (id === 'y') return p.y = sikistir(v, [350, 1100]); if (id === 'kalinlik') return p.kalinlik = sikistir(Math.round(v / 2) * 2, [18, 60]);
    const a = id.slice(1); modulYaz(sec.i, id === 'mh' && !m.egimli ? { h: v, h2: v } : { [a]: v }); return p.moduller[sec.i][a];
  };
  form.addEventListener('input', e => {
    const t = e.target, id = t.id.slice(2); uyari = '';
    if (t.type === 'range' && id in ayakC.birim) { kayit(id); const v = ayakC.sayi(id, +t.value), b = ayakC.birim[id]; form.querySelector('#b-' + id).textContent = b === 'cm' ? cm(v) + ' cm' : v + b; ayakC.yenile(); d.hafif(); ciz(); }
    else if (t.type === 'range') { kayit(id); const v = sayisal(id, +t.value); form.querySelector('#g-' + id).value = v / 10; d.hafif(); ciz(); }
    else if (id === 'yazi') { kayit('yazi'); d.yaziKisa(t.value); }
  });
  form.addEventListener('change', e => {
    const t = e.target, id = t.id.slice(2), p = d.p;
    if (t.name === 'f-tur') { kayit(); sec = null; d.p = d.turOku(t.value) || (t.value === 'smasa' ? S.masaBasla('dik', { malzeme: p.malzeme }) : S.dolapBasla('daginik', { malzeme: p.malzeme })); return d.hepsi(true); } // öbür türde son çizilen geri gelir
    if (t.type === 'range') { olcekIlk = null; if (id in ayakC.birim) S.ayaklariSigdir(p); d.yeniAdim(); return d.hepsi(); }
    if (t.type === 'number') { if (!(+t.value > 0) && id !== 'my' || t.value === '') { t.value = form.querySelector('#f-' + id).value / 10; return; } kayit(); const v = sayisal(id, t.value * 10); olcekIlk = null; t.value = v / 10; form.querySelector('#f-' + id).value = v; d.hafif(); ciz(); return d.sakla(); } // form yeniden çizilmez, tıklanan düğme kaybolmasın
    if (id === 'yazi') return d.sakla(); if (id === 'dosya') return;
    kayit(); const m = p.moduller?.[sec?.i];
    if (t.type === 'radio') { const a = t.name.slice(2); if (a === 'akesit') p.ayakOzel.kesit = t.value; else if (a === 'kulp') d.kulpSec(t.value); else p[a] = t.value; if (a === 'ayak') p.moduller.forEach((m, i) => m.y || modulYaz(i, { h: m.h, h2: m.h2 })); // ayak yükselince alçak modül büyür
      if (a === 'acilim') { p.moduller.forEach(q => delete q.acilim); d.hepsi(); return d.acGoster(); } }
    else if (id === 'ayumusak') p.ayakOzel.yumusak = t.checked;
    else if (id === 'acilim') { if (t.value) m.acilim = t.value; else delete m.acilim; d.hepsi(); return d.acGoster(); }
    else if (id === 'simetri') { p.simetri = t.checked; if (t.checked && !S.simetrikYap(p)) { p.simetri = false; uyari = 'Bu şekil simetrik yapılamadı. Önce birkaç köşe silin.'; } sec = null; }
    else if (id === 'ayakMetal' || id === 'oran') p[id] = t.checked;
    else if (id === 'aski') { if (t.checked) m.aski = true; else delete m.aski; }
    else if (id === 'egimli') { m.egimli = t.checked; if (t.checked) { if (!modulYaz(sec.i, { h2: m.h + 300 })) modulYaz(sec.i, { h2: m.h - 200 }); } else modulYaz(sec.i, { h: Math.min(m.h, m.h2), h2: Math.min(m.h, m.h2) }); p.moduller[sec.i].hucre = p.moduller[sec.i].hucre.map((c, r, l) => t.checked && r === l.length - 1 && c === 2 ? 1 : c); }
    else if (id === 'malzeme' || id === 'kapakMalzeme') { if (t.value) m[id] = t.value; else delete m[id]; }
    d.hepsi();
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const p = d.p, is = b.dataset.is;
    if (b.dataset.yuzac) return d.yuzAc(b.dataset.yuzac);
    if (b.dataset.sigdir) return d.sigdir();
    if (b.id === 'f-geri' || b.id === 'f-ileri') { sec = null; uyari = not = ''; ayakC.birak(); b.id === 'f-geri' ? d.geri() : d.ileriAl(); }
    else if (b.dataset.sekil) { kayit(); sec = null; const o = masaMi() ? { malzeme: p.malzeme, y: p.y, kalinlik: p.kalinlik, ayakMetal: p.ayakMetal, yazi: '', oran: p.oran, ayakBicim: p.ayakBicim, ayakOzel: p.ayakOzel, desen: p.desen } : { malzeme: p.malzeme, kapakMalzeme: p.kapakMalzeme, kapak: p.kapak, kulp: p.kulp, ayak: p.ayak, acilim: p.acilim, cekmeceYuzey: p.cekmeceYuzey, kulpAyar: p.kulpAyar, desen: p.desen }; d.p = (masaMi() ? S.masaBasla : S.dolapBasla)(b.dataset.sekil, o); if (d.p.desen?.length) desenSigdir(d.p); d.hepsi(true); }
    else if (b.dataset.ayak || is === 'ayaktasarla') { // ayak modeli değişince gövde/dört ayak düzeni gerekiyorsa yenilenir
      kayit(); const eski = govdeMi(p); ayakC.birak(); if (is) { p.ayakOzel = kopyaAyak(p); p.ayakBicim = 'ozel'; } else if (b.dataset.ayak === p.ayakBicim) return; else p.ayakBicim = b.dataset.ayak;
      const yol = S.sekilYol(p.kose); if (eski !== govdeMi(p) || p.ayaklar.some(a => !S.ayakSigar(yol, a, p))) { p.ayaklar = S.otoAyak(p.kose, p); sec = null; } d.hepsi(); d.ucGoster(); if (is) form.querySelector('.ayak-tasarim').scrollIntoView({ block: 'start' });
    }
    else if (is && ayakC.islem(is)) return;
    else if (b.dataset.bol) bolmeCevir(b.dataset.bol);
    else if (b.dataset.raf) { kayit(); rafSay(p.moduller[sec.i], +b.dataset.raf); d.hepsi(); }
    else if (is === 'sil') sil(); else if (is === 'modulekle') modulEkle(); else if (is === 'kopya') modulEkle(p.moduller[sec.i]);
    else if (is === 'hepsine') { kayit(); const n = structuredClone(p.kose); n.forEach(k => k.r = n[sec.i].r); kose(n); d.hepsi(); }
    else if (is === 'ayakoto') { kayit(); p.ayaklar = S.otoAyak(p.kose, p); sec = null; d.hepsi(); }
    else if (is === 'ayakekle') { if (p.ayaklar.length >= 8) uyari = 'En fazla 8 ayak eklenebilir.'; else { kayit(); const yol = S.sekilYol(p.kose), bos = [[0, 0], [0, -200], [0, 200], [300, 0], [-300, 0], [450, 150], [-450, 150], [150, -150]].map(([x, y]) => ({ x, y })).find(q => S.ayakSigar(yol, q, p) && p.ayaklar.every(a => Math.hypot(a.x - q.x, a.y - q.y) > 2 * ayakR(p) + 30)); if (bos) { p.ayaklar.push(bos); sec = { t: 'ayak', i: p.ayaklar.length - 1 }; } else uyari = 'Yeni ayağa boş yer bulunamadı.'; } d.hepsi(); }
  });
  form.addEventListener('toggle', e => detay = e.target.open, true);
  new ResizeObserver(() => { if (form.offsetParent || svg.offsetParent) { bak = null; ciz(); } }).observe(svg.parentElement);
  return { ciz, form: formCiz, bolmeCevir, durum, not: t => { not = t; durum(); }, birak: () => { sec = null; uyari = not = ''; ayakC.birak(); }, hata: () => S.denetle(d.p).hata };
}
