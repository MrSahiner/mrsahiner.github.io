// 3B görünümün üstündeki ölçü etiketleri ve bölücü tutamakları. Etikete dokununca değer yazılır.
import * as THREE from 'three';
import { cm } from './mobilya.js';

// d: { cam, tuval, yaz(anahtar, mm), surukle(e, tur, c, i, mm) }
export function olcuKur(kutu, d) {
  kutu.innerHTML = '<div class="olcu-l"></div><input class="olcu-y" type="number" inputmode="decimal" step="0.1" min="0" hidden>';
  const liste = kutu.firstElementChild, giris = kutu.lastElementChild; let etiketler = [], tutamak = [], acik = null, kapaniyor = false;
  const nokta = v => { const q = v.clone().project(d.cam), w = d.tuval.clientWidth, h = d.tuval.clientHeight; return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h, q.z]; };
  const koy = (e, v) => { const [x, y] = nokta(v); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`; };
  const oge = (havuz, n, kur) => { while (havuz.length < n) { const e = kur(); liste.append(e); havuz.push({ e }); } havuz.forEach((q, i) => q.e.hidden = i >= n); };

  // l: [{ k: anahtar, ad, v: mm, yer: Vector3, sabit? }]   t: [{ tur: 'raf' | 'dikme', c, i, yer }]
  function guncelle(l, t) {
    oge(etiketler, l.length, () => { const e = document.createElement('button'); e.type = 'button'; e.onclick = () => ac(etiketler.find(q => q.e === e).o); return e; });
    l.forEach((o, i) => { const q = etiketler[i]; q.o = o; q.e.textContent = cm(Math.round(o.v)); q.e.disabled = !!o.sabit; q.e.dataset.olcu = o.k; q.e.className = o.ic ? 'ic' : ''; q.e.setAttribute('aria-label', `${o.ad} ${cm(Math.round(o.v))} santimetre${o.sabit ? '' : ', değiştirmek için dokunun'}`); });
    oge(tutamak, t.length, () => { const e = document.createElement('div'); e.setAttribute('aria-hidden', 'true'); e.onpointerdown = b => { const o = tutamak.find(q => q.e === e).o; d.surukle(b, o.tur, o.c, o.i, cevir(o)); }; return e; });
    t.forEach((o, i) => { const q = tutamak[i]; q.o = o; q.e.className = 'tutamak ' + o.tur; q.e.dataset.dz = `${o.tur}:${o.c}:${o.i ?? ''}`; });
    if (acik && !l.some(o => o.k === acik.k)) kapat(); yerles();
  }
  function cevir(o) { // ekrandaki kaymayı, taşınan yönün ekran üstündeki izdüşümüne göre mm yapar
    const a = nokta(o.yer), b = nokta(o.yer.clone().add(o.tur === 'raf' ? new THREE.Vector3(0, 0.1, 0) : new THREE.Vector3(0.1, 0, 0))), x = b[0] - a[0], y = b[1] - a[1], u = Math.max(16, x * x + y * y); return (p, q) => (p * x + q * y) / u * 100;
  }
  function yerles() {
    for (const q of etiketler) if (!q.e.hidden) { koy(q.e, q.o.yer); q.e.style.visibility = acik?.k === q.o.k ? 'hidden' : ''; } for (const q of tutamak) if (!q.e.hidden) koy(q.e, q.o.yer);
    if (acik) { const o = etiketler.find(q => !q.e.hidden && q.o.k === acik.k)?.o; if (o) koy(giris, o.yer); }
  }
  function ac(o) { acik = o; giris.value = Math.round(o.v) / 10; giris.setAttribute('aria-label', `${o.ad}, santimetre`); giris.hidden = false; yerles(); giris.focus({ preventScroll: true }); giris.select(); }
  function kapat(yaz, odak) { // yaz: değeri uygula. Değişmeyen değer hiçbir şey yapmaz.
    if (!acik || kapaniyor) return; kapaniyor = true; const o = acik, v = Math.round(giris.value * 10); acik = null; giris.hidden = true; kapaniyor = false; yerles(); if (yaz && v > 0 && v !== Math.round(o.v)) d.yaz(o.k, v); if (odak) etiketler.find(q => q.o.k === o.k)?.e.focus({ preventScroll: true });
  }
  giris.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); kapat(true, true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(false, true); } };
  giris.onblur = () => kapat(true);
  return { guncelle, yerles };
}
