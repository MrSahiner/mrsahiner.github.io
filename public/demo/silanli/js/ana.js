// Ana sayfa: açılıştaki küçük araç, oda rengi, örnek mobilyalar ve iş fotoğrafları
import { ORNEKLER, yeniOrnek, TIPLER, fiyat, tl } from './mobilya.js';
import { onResim } from './resim.js';

const $ = s => document.querySelector(s);
const INSAN = '<div class="insan" style="--w:44" title="175 cm boyunda insan"><svg viewBox="0 0 44 175" aria-hidden="true"><circle cx="22" cy="12" r="11" fill="#121a33"/><path d="M8 32Q22 24 36 32L40 92 34 93 31 56 31 175H24L22 105 20 175H13V56L10 93 4 92Z" fill="#121a33"/></svg></div>';
const DESEN = { Düz: 'duz', Baklava: 'baklava', Dalga: 'dalga', Yiv: 'yivli' };

// ac(p): tasarımı araçta açar. Dönen işlev, panelden değişen fiyatları yeniden yazar.
export function anaKur(ac) {
  document.documentElement.classList.add('js');
  // Çizim ile oda arasındaki sürgü
  const sahne = $('#sahne'), tut = $('.tutma'); let x, sur = false;
  const koy = v => { x = Math.max(10, Math.min(95, v)); sahne.style.setProperty('--x', x + '%'); tut.setAttribute('aria-valuenow', Math.round(x)); };
  const git = e => { const k = sahne.getBoundingClientRect(); koy((e.clientX - k.left) / k.width * 100); };
  koy(66);
  sahne.onpointerdown = e => { if (e.button) return; sur = true; try { sahne.setPointerCapture(e.pointerId); } catch { /* işaretçi bırakılmış */ } git(e); };
  sahne.onpointermove = e => sur && git(e);
  sahne.onpointerup = sahne.onpointercancel = () => sur = false;
  tut.onkeydown = e => { const y = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4 }[e.key]; if (y) { koy(x + y); e.preventDefault(); } };

  const grup = (kap, sec) => { const b = [...kap.querySelectorAll('button')]; b.forEach((d, i) => d.onclick = () => { b.forEach(o => o.setAttribute('aria-pressed', o === d)); sec(d, i); }); };
  const goster = (kap, i) => [...kap.children].forEach((g, j) => { g.classList.toggle('acik', i === j); if (i === j) g.loading = 'eager'; });

  // Açılıştaki konsol: aynı tasarım araçta sürer
  const konsol = structuredClone(ORNEKLER.konsol), gen = $('#genislik');
  const yaz = () => { konsol.g = gen.value * 10; $('#gen').textContent = gen.value + ' cm'; $('#fiyat').textContent = tl(fiyat(konsol).toplam); };
  gen.oninput = yaz;
  // Kapak deseni değişince fotoğraf ve çizim de değişir; görseller ilk ilgide yüklenir
  const gorseller = [...sahne.querySelectorAll('img')], yukle = () => gorseller.forEach(g => { if (g.dataset.src) { g.src = g.dataset.src; delete g.dataset.src; } }), kap = $('.kapak-desen');
  kap.addEventListener('pointerenter', yukle); kap.addEventListener('focusin', yukle);
  grup(kap, async d => {
    konsol.kapak = DESEN[d.textContent]; yaz(); yukle(); const v = konsol.kapak, yeni = gorseller.filter(g => g.dataset.desen === v);
    await Promise.all(yeni.map(g => g.decode().catch(() => {}))); if (konsol.kapak !== v || yeni.some(g => !g.naturalWidth)) return;
    gorseller.forEach(g => g.classList.toggle('acik', yeni.includes(g)));
  });
  $('#konsol-ac').onclick = () => ac(konsol);

  grup($('#kartela'), (d, i) => { goster($('#oda'), i); $('#renkad').textContent = d.getAttribute('aria-label'); });
  grup($('#sec'), (d, i) => goster($('#is'), i));

  const liste = $('#ornek-liste'), urun = t => { const p = ORNEKLER[t]; return `<a class="urun" style="--w:${p.g / 10}" href="#tasarla" data-tip="${t}">${onResim(p)}<b>${TIPLER[t].ad}</b><span></span></a>`; };
  liste.innerHTML = urun('kitaplik') + urun('dolap') + INSAN + urun('konsol') + urun('tv') + urun('masa');
  liste.onclick = e => { const a = e.target.closest('[data-tip]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ac(yeniOrnek(a.dataset.tip)); };

  // Fotoğraflar bir kez netleşerek gelir
  const goz = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('geldi'); goz.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
  document.querySelectorAll('.netles').forEach(e => goz.observe(e));

  return () => { yaz(); liste.querySelectorAll('[data-tip]').forEach(a => a.querySelector('span').textContent = tl(fiyat(ORNEKLER[a.dataset.tip]).toplam)); };
}
