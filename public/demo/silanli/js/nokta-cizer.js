// Sürüklenen noktalarla eğri çizimi: ayak profili (ayak-cizer.js) ve kavisli yan panel (kavis-cizer.js) aynı aracı kullanır.
// Noktalar { u: yükseklik oranı, r: genişlik } listesidir. a: { secici, liste(), resim(), konum(x, y, kutu) → [u, r], tasi(i, u, r), ok(tuş, e) → [du, dr], kaydet(alan), hafif(), hepsi(), sil() }
export function noktaCizer(form, a) {
  const D = { sec: null, cek: null }, tut = e => e.target.closest?.(a.secici + ' [data-n]'), svg = () => form.querySelector(a.secici);
  const odakla = i => svg()?.querySelector(`[data-n="${i}"]`)?.focus({ preventScroll: true });
  D.yenile = () => { const e = svg(); if (!e) return; const o = document.activeElement?.closest?.(a.secici) && document.activeElement.dataset.n; e.innerHTML = a.resim(); if (o) odakla(o); };
  D.hepsi = () => { a.hepsi(); if (D.sec !== null) odakla(D.sec); };
  form.addEventListener('pointerdown', e => { const g = tut(e); if (!g || e.button) return; e.preventDefault(); D.sec = +g.dataset.n; D.cek = { i: D.sec, x: e.clientX, y: e.clientY }; D.yenile(); svg().setPointerCapture(e.pointerId); });
  form.addEventListener('pointermove', e => {
    const c = D.cek; if (!c || !c.oynadi && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 4) return;
    if (!c.oynadi) { c.oynadi = true; a.kaydet(); } const b = svg().getBoundingClientRect(); a.tasi(c.i, ...a.konum(e.clientX - b.left, e.clientY - b.top, b)); D.yenile(); a.hafif();
  });
  const bitir = () => { if (D.cek) { D.cek = null; D.hepsi(); } };
  form.addEventListener('pointerup', bitir); form.addEventListener('pointercancel', bitir);
  form.addEventListener('keydown', e => {
    const g = tut(e); if (!g) return; const i = +g.dataset.n, n = a.liste()[i];
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); D.sec = i; return a.sil(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); D.sec = i; return D.hepsi(); }
    const o = a.ok(e.key, e); if (!o) return; e.preventDefault(); a.kaydet('nokta' + i); D.sec = i; a.tasi(i, n.u + o[0], n.r + o[1]); D.hepsi();
  });
  return D;
}
// Yeni noktanın yeri: seçili noktanın üstündeki aralık, darsa en geniş aralık. Dönen: aralığın altındaki noktanın sırası
export function noktaAraligi(l, sec, enaz) {
  const genis = () => l.slice(1).reduce((b, n, k) => n.u - l[k].u > l[b + 1].u - l[b].u ? k : b, 0), i = sec !== null && l[sec + 1] ? sec : genis(); return l[i + 1].u - l[i].u < 2 * enaz ? genis() : i;
}
// Uç noktalar yerinde kalır, aradakiler komşusunu geçmez
export const noktaYeri = (l, i, u, enaz) => i === 0 ? 0 : i === l.length - 1 ? 1 : Math.round(Math.min(l[i + 1].u - enaz, Math.max(l[i - 1].u + enaz, u)) * 1000) / 1000;
