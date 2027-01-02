// 3B görünümün üstündeki ölçü etiketleri ve bölücü tutamakları. Etikete dokununca değer yazılır.
import * as THREE from 'three';
import { cm } from './mobilya.js';
import { yaziYeri } from './aralik.js';

// d: { cam, tuval, yaz(anahtar, mm), surukle(e, tur, c, i, mm) }
export function olcuKur(kutu, d) {
  kutu.innerHTML = '<div class="olcu-iz" aria-hidden="true" hidden><i></i><b></b><b></b></div><div class="olcu-l"></div><input class="olcu-y" type="number" inputmode="decimal" step="0.1" min="0" hidden>';
  const serit = kutu.firstElementChild, liste = serit.nextElementSibling, giris = kutu.lastElementChild; let etiketler = [], tutamak = [], acik = null, aralik = null, kapaniyor = false, uyguluyor = false;
  const nokta = v => { const q = v.clone().project(d.cam), w = d.tuval.clientWidth, h = d.tuval.clientHeight; return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h, q.z]; };
  const koy = (e, v) => { const [x, y] = nokta(v); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`; };
  const oge = (havuz, n, kur) => { while (havuz.length < n) { const e = kur(); liste.append(e); havuz.push({ e }); } havuz.forEach((q, i) => q.e.hidden = i >= n); };

  // l: [{ k: anahtar, ad, v: mm, yer: Vector3, sabit? }]   t: [{ tur: 'raf' | 'dikme', c, i, yer }]
  function guncelle(l, t) {
    oge(etiketler, l.length, () => { const e = document.createElement('button'); e.type = 'button'; e.onclick = () => ac(etiketler.find(q => q.e === e).o); return e; });
    l.forEach((o, i) => { const q = etiketler[i]; q.o = o; q.e.textContent = cm(Math.round(o.v)); q.e.disabled = !!o.sabit; q.e.dataset.olcu = o.k; q.e.className = o.ic ? 'ic' : ''; q.e.setAttribute('aria-label', `${o.ad} ${cm(Math.round(o.v))} santimetre${o.sabit ? '' : ', değiştirmek için dokunun'}`); });
    oge(tutamak, t.length, () => { const e = document.createElement('div'); e.setAttribute('aria-hidden', 'true'); e.onpointerdown = b => { const o = tutamak.find(q => q.e === e).o; d.surukle(b, o.tur, o.c, o.i, cevir(o)); }; return e; });
    t.forEach((o, i) => { const q = tutamak[i]; q.o = o; q.e.className = 'tutamak ' + o.tur; q.e.dataset.dz = `${o.tur}:${o.c}:${o.i ?? ''}`; });
    if (acik && !uyguluyor && !l.some(o => o.k === acik.k)) kapat(); yerles();
  }
  // Sürükleme aralığı: q { t, c, i, v: şimdiki değer, az, cok } (mm) ya da null. Uçlar başta sahnede sabitlenir, kamera dönünce yeri güncellenir
  function iz(q) {
    const o = q && tutamak.find(z => !z.e.hidden && z.o.tur === q.t && z.o.c === q.c && (q.t === 'dikme' || z.o.i === q.i))?.o, yer = v => o.yer.clone().add(q.t === 'raf' ? new THREE.Vector3(0, (v - q.v) / 1000, 0) : (o.yon ? o.yon.clone() : new THREE.Vector3(1, 0, 0)).multiplyScalar((v - q.v) / 1000));
    aralik = o ? { l: (q.cok - q.az < 1 ? [q.az] : [q.az, q.cok]).map(v => ({ v, yer: yer(v) })) } : null; izYer();
  }
  function izYer() {
    serit.hidden = !aralik; if (!aralik) return; const W = d.tuval.clientWidth, H = d.tuval.clientHeight, [a, b = a] = aralik.l.map(q => nokta(q.yer)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = L ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : [0, -1], [cz, ...yz] = serit.children;
    cz.style.width = L + 'px'; cz.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${Math.atan2(u[1], u[0])}rad)`;
    const kut = (q, g, y, c) => { const [X, Y] = nokta(q.o.yer); return [X - g, X + g, Y - y, Y + y, c]; }, dolu = [...etiketler.filter(q => !q.e.hidden).map(q => kut(q, q.e.offsetWidth / 2 + 2, 15, 100)), ...tutamak.filter(q => !q.e.hidden).map(q => kut(q, 17, 15, 3))];
    yz.forEach((e, j) => { const q = aralik.l[j]; e.hidden = !q; if (!q) return; e.textContent = cm(Math.round(q.v)) + ' cm'; e.dataset.v = q.v; const p = j ? b : a, n = yaziYeri({ x: p[0], y: p[1] }, j ? u : [-u[0], -u[1]], e.textContent.length * 7.4 + 10, dolu, W, H); e.classList.toggle('yok', !n); if (n) e.style.transform = `translate(${Math.round(n[0])}px,${Math.round(n[1])}px) translate(-50%,-50%)`; });
  }
  function cevir(o) { // ekrandaki kaymayı, taşınan yönün ekran üstündeki izdüşümüne göre mm yapar
    const a = nokta(o.yer), b = nokta(o.yer.clone().add(o.tur === 'raf' ? new THREE.Vector3(0, 0.1, 0) : (o.yon ? o.yon.clone() : new THREE.Vector3(1, 0, 0)).multiplyScalar(0.1))), x = b[0] - a[0], y = b[1] - a[1], u = Math.max(16, x * x + y * y); return (p, q) => (p * x + q * y) / u * 100;
  }
  function yerles() {
    for (const q of etiketler) if (!q.e.hidden) { koy(q.e, q.o.yer); q.e.style.visibility = acik?.k === q.o.k ? 'hidden' : ''; } for (const q of tutamak) if (!q.e.hidden) koy(q.e, q.o.yer);
    if (acik) { const o = etiketler.find(q => !q.e.hidden && q.o.k === acik.k)?.o; if (o) koy(giris, o.yer); } izYer();
  }
  const dolas = () => etiketler.filter(q => !q.e.hidden && !q.o.sabit).map(q => q.o.k), bul = k => etiketler.find(q => !q.e.hidden && q.o.k === k);
  function ac(o, bas = o.k) { acik = { ...o, bas }; const l = dolas(), n = l[(l.indexOf(o.k) + 1) % l.length]; giris.value = Math.round(o.v) / 10; giris.setAttribute('aria-label', `${o.ad}, santimetre`); giris.enterKeyHint = n && n !== bas ? 'next' : 'done'; giris.hidden = false; yerles(); giris.focus({ preventScroll: true }); giris.select(); }
  function kapat(yaz, odak) { // yaz: değeri uygula. Değişmeyen değer hiçbir şey yapmaz.
    if (!acik || kapaniyor) return; kapaniyor = true; const o = acik, v = Math.round(giris.value * 10); acik = null; giris.hidden = true; kapaniyor = false; yerles(); if (yaz && v > 0 && v !== Math.round(o.v)) d.yaz(o.k, v); if (odak) bul(o.k)?.e.focus({ preventScroll: true });
  }
  // Enter: uygula, sıradaki (Shift: önceki) ölçüye geç, başlanana dönünce kapat. Reddedilen ya da kırpılan ölçüde kalınır. Kutu gizlenmez, klavye kapanmaz
  function ilerle(y) {
    const o = acik; if (!o) return; const v = Math.round(giris.value * 10), l = dolas(), i = l.indexOf(o.k), n = l.length; if (!(v > 0)) return giris.select();
    if (v !== Math.round(o.v)) {
      o.v = v; uyguluyor = true; d.yaz(o.k, v); uyguluyor = false; const s = bul(o.k)?.o; if (s && Math.abs(s.v - v) > 1) { acik = { ...s, bas: o.bas }; giris.value = Math.round(s.v) / 10; yerles(); return giris.select(); }
    }
    for (let a = 1; a < n; a++) { const k = l[((i + y * a) % n + n) % n]; if (k === o.bas) break; const s = bul(k)?.o; if (s && !s.sabit) return ac(s, o.bas); }
    kapat(false, true);
  }
  giris.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ilerle(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(false, true); } };
  giris.onblur = () => kapat(true);
  return { guncelle, yerles, iz };
}
