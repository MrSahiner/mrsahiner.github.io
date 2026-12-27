// Ayak tasarımı: profil noktaları önden görünüşte sürüklenir. Kalınlık çizimde büyütülür, 3B görünüm gerçek orandadır.
import { ayakModel, profil, AYAK_MODEL, AYAK_SINIR, KESIT } from './ayak.js';
import { cm } from './mobilya.js';

const sik = (v, a, b) => Math.min(b, Math.max(a, v)), W = 300, H = 430, UST = 22, BOY = H - 44;
export const ayakResmi = m => { // galeri küçük resmi
  const s = profil(m, 5), R = Math.max(...s.map(q => q[1])), o = R > 100 ? 0.11 : 0.3, x = (q, i) => i * q[1] * o - m.kavis * Math.sin(2 * Math.PI * q[0]) * 0.2, y = q => 46 - q[0] * 44;
  if (m.metal) return '<svg viewBox="-26 0 52 48" aria-hidden="true"><path class="tel" d="M-13 2L0 46L13 2M-16 2H16"/></svg>';
  return `<svg viewBox="-26 0 52 48" aria-hidden="true"><path d="M${[...s.map(q => `${x(q, 1).toFixed(1)} ${y(q).toFixed(1)}`), ...[...s].reverse().map(q => `${x(q, -1).toFixed(1)} ${y(q).toFixed(1)}`)].join('L')}Z"/>${m.burgu ? [4, 13, 22, 31, 40].map(v => `<path class="burgu" d="M-9 ${v + 6}L9 ${v - 3}"/>`).join('') : ''}</svg>`;
};

// d: { p, kaydet, hafif, hepsi }
export function ayakCizer(form, d) {
  let sec = null, cek = null, olcek = 0;
  const oz = () => d.p.ayakOzel, tavan = () => Math.max(...oz().nokta.map(n => n.r)) > 100 ? 250 : 110;
  const X = r => r / olcek * (W / 2 - 22), Y = u => UST + (1 - u) * BOY;
  function resim() {
    if (!cek) olcek = tavan();
    const a = ayakModel(d.p), s = profil(a, 8), h = d.p.y - d.p.kalinlik, yol = [...s.map(q => `${W / 2 + X(q[1])} ${Y(q[0])}`), ...[...s].reverse().map(q => `${W / 2 - X(q[1])} ${Y(q[0])}`)].join('L');
    return `<path class="izgara" d="M${W / 2} 0V${H}M0 ${Y(0.25)}H${W}M0 ${Y(0.5)}H${W}M0 ${Y(0.75)}H${W}"/><path class="olcu" d="M10 ${Y(1)}H${W - 10}M10 ${Y(0)}H${W - 10}"/><path class="tabla" d="M${yol}Z"/>` +
      a.nokta.map((n, i) => `<g class="tut kose nokta${sec === i ? ' secili' : ''}" data-n="${i}" tabindex="0" role="button" aria-label="${i + 1}. nokta, yerden ${cm(Math.round(n.u * h))} cm, çap ${cm(Math.round(2 * n.r))} cm. Ok tuşlarıyla değişir" transform="translate(${W / 2 + X(n.r)} ${Y(n.u)})"><circle class="alan0" r="15"/><circle r="6.5"/></g>`).join('') +
      `<text x="12" y="15" font-size="13">Tabla</text><text x="12" y="${H - 6}" font-size="13">Zemin</text>` + (a.nokta[sec] ? `<text x="${W - 12}" y="15" font-size="13" text-anchor="end">Çap ${cm(Math.round(2 * a.nokta[sec].r))} cm</text>` : '');
  }
  const svg = () => form.querySelector('#f-ayakciz');
  function yenile() { const e = svg(); if (!e) return; const o = document.activeElement?.closest?.('#f-ayakciz') && document.activeElement.dataset.n; e.innerHTML = resim(); if (o) e.querySelector(`[data-n="${o}"]`)?.focus({ preventScroll: true }); }
  function tasi(i, u, r) {
    const l = oz().nokta, A = AYAK_SINIR.ara;
    l[i] = { u: i === 0 ? 0 : i === l.length - 1 ? 1 : Math.round(sik(u, l[i - 1].u + A, l[i + 1].u - A) * 1000) / 1000, r: Math.round(sik(r, ...AYAK_SINIR.r)) };
  }
  const konum = e => { const b = svg().getBoundingClientRect(), k = W / b.width; return [1 - ((e.clientY - b.top) * k - UST) / BOY, Math.abs((e.clientX - b.left) * k - W / 2) / (W / 2 - 22) * olcek]; };
  form.addEventListener('pointerdown', e => {
    const g = e.target.closest('#f-ayakciz [data-n]'); if (!g || e.button) return; e.preventDefault();
    sec = +g.dataset.n; cek = { i: sec, x: e.clientX, y: e.clientY }; yenile(); svg().setPointerCapture(e.pointerId);
  });
  form.addEventListener('pointermove', e => {
    if (!cek || !cek.oynadi && Math.hypot(e.clientX - cek.x, e.clientY - cek.y) < 4) return;
    if (!cek.oynadi) { cek.oynadi = true; d.kaydet(); }
    const [u, r] = konum(e); tasi(cek.i, u, Math.min(r, olcek)); yenile(); d.hafif();
  });
  const bitir = () => { if (cek) { cek = null; d.hepsi(); } };
  form.addEventListener('pointerup', bitir); form.addEventListener('pointercancel', bitir);
  form.addEventListener('keydown', e => {
    const g = e.target.closest?.('#f-ayakciz [data-n]'); if (!g) return; const i = +g.dataset.n, n = oz().nokta[i];
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sec = i; return islem('noktasil'); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec = i; return d.hepsi(); }
    const [u, r] = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [0.01, 0], ArrowDown: [-0.01, 0] }[e.key] || []; if (u === undefined) return;
    e.preventDefault(); d.kaydet('nokta' + i); sec = i; tasi(i, n.u + u, n.r + r); d.hepsi();
  });
  function islem(is) { // true: işlendi
    const l = oz()?.nokta;
    if (is === 'noktaekle') {
      if (l.length < AYAK_SINIR.nokta) { d.kaydet(); let i = sec !== null && l[sec + 1] ? sec : l.slice(1).reduce((b, n, k) => n.u - l[k].u > l[b + 1].u - l[b].u ? k : b, 0); if (l[i + 1].u - l[i].u < 2 * AYAK_SINIR.ara) i = l.slice(1).reduce((b, n, k) => n.u - l[k].u > l[b + 1].u - l[b].u ? k : b, 0); const u = (l[i].u + l[i + 1].u) / 2, s = profil(ayakModel(d.p), 20).reduce((a, q) => Math.abs(q[0] - u) < Math.abs(a[0] - u) ? q : a); l.splice(i + 1, 0, { u, r: Math.round(s[1]) }); sec = i + 1; }
    } else if (is === 'noktasil') { if (sec > 0 && sec < l.length - 1) { d.kaydet(); l.splice(sec, 1); sec = null; } } else return false;
    d.hepsi(); return true;
  }
  function sayi(id, v) { // sürgüden gelen değer
    const o = oz(), l = o.nokta;
    if (id === 'acap') return l[sec].r = Math.round(sik(v / 2, ...AYAK_SINIR.r)), 2 * l[sec].r;
    if (id === 'akalin') { const e = 2 * Math.max(...l.map(n => n.r)); l.forEach(n => n.r = Math.round(sik(n.r * v / e, ...AYAK_SINIR.r))); return 2 * Math.max(...l.map(n => n.r)); }
    if (id === 'aburgu') return o.burgu = v; if (id === 'aegim') return o.egim = v; if (id === 'akavis') return o.kavis = v;
  }
  const tek = (id, ad, v, a, b, adim, birim) => `<div class="surgu"><label for="f-${id}">${ad}</label><input type="range" id="f-${id}" min="${a}" max="${b}" step="${adim}" value="${v}"><span class="sayi" id="b-${id}">${birim === 'cm' ? cm(v) : v}${birim === '°' ? '' : ' '}${birim}</span></div>`;
  function html() {
    const o = oz(), l = o.nokta; if (sec !== null && !l[sec]) sec = null; const uc = sec === 0 || sec === l.length - 1;
    return `<fieldset class="secim-kutu ayak-tasarim"><legend>Ayağınızı çizin</legend>
      <p class="soluk kucuk">Noktayı sağa sola çekince ayak kalınlaşır veya incelir, yukarı aşağı çekince yeri değişir. Kalınlık bu çizimde büyütülmüştür; gerçek oranı 3B görünümde görürsünüz.</p>
      <svg id="f-ayakciz" viewBox="0 0 ${W} ${H}" aria-label="Ayak profili çizimi">${resim()}</svg>
      <div class="ikili2"><button class="btn bos" data-is="noktaekle" ${l.length >= AYAK_SINIR.nokta ? 'disabled' : ''}>Nokta ekle</button><button class="btn bos" data-is="noktasil" ${sec === null || uc ? 'disabled' : ''}>Noktayı sil</button></div>
      ${sec !== null ? tek('acap', 'Nokta çapı', 2 * l[sec].r, 20, 500, 2, 'cm') : ''}
      ${tek('akalin', 'Kalınlık', 2 * Math.max(...l.map(n => n.r)), 24, 500, 2, 'cm')}
      <fieldset><legend>Kesit</legend><div class="secenek">${Object.entries(KESIT).map(([v, a]) => `<label><input type="radio" name="f-akesit" value="${v}" ${o.kesit === v ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>
      ${tek('aburgu', 'Burgu', o.burgu, 0, 540, 15, '°')}${tek('aegim', 'Dışa eğim', o.egim, 0, 12, 0.5, '°')}${tek('akavis', 'Kıvrım', o.kavis, 0, 45, 1, 'mm')}
      <label class="onay"><input type="checkbox" id="f-ayumusak" ${o.yumusak ? 'checked' : ''}><span>Noktalar arası yumuşak geçsin</span></label></fieldset>`;
  }
  const galeri = () => { const b = (k, m) => `<button data-ayak="${k}" aria-pressed="${d.p.ayakBicim === k}">${ayakResmi(m)}<span>${m.ad}</span></button>`, l = Object.entries(AYAK_MODEL); return `<fieldset><legend>Sade ayaklar</legend><div class="sekiller ayaklar">${l.filter(q => q[1].sade).map(q => b(...q)).join('')}</div></fieldset><fieldset><legend>Dekoratif ayaklar</legend><div class="sekiller ayaklar">${l.filter(q => !q[1].sade).map(q => b(...q)).join('')}</div></fieldset>`; };
  return { html, galeri, islem, sayi, yenile, birak: () => sec = null, birim: { acap: 'cm', akalin: 'cm', aburgu: '°', aegim: '°', akavis: ' mm' } };
}
