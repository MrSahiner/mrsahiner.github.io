// "Oda fotoğrafında gör": fotoğrafta bilinen bir uzunluk işaretlenir, mobilyanın önden görünüşü aynı ölçekte yerleştirilir.
// Fotoğraf yalnız bellekte durur: gönderilmez, saklanmaz, tasarıma ve siparişe girmez.
import { olcek, hataPayi } from './oda-bilgi.js';

const EN_BUYUK = 2000; // fotoğrafın uzun kenarı bu piksele küçültülür
const HTML = `<div class="tamam"><div class="dl-bas"><h2>Oda fotoğrafında gör</h2><button type="button" class="btn bos" data-kapat>Kapat</button></div>
<p class="kucuk">Fotoğrafınız bu cihazda kalır: <b>hiçbir yere gönderilmez, saklanmaz ve siparişe eklenmez.</b> Görünüş yaklaşıktır; en doğru sonuç duvara dik çekilen fotoğrafta alınır.</p>
<div class="ikili2"><button type="button" class="btn bos" data-sec="dosya">Fotoğraf seç</button><button type="button" class="btn bos" data-sec="kamera">Fotoğraf çek</button></div>
<input type="file" accept="image/*" data-girdi="dosya" hidden><input type="file" accept="image/*" capture="environment" data-girdi="kamera" hidden>
<p class="foto-bilgi" role="status"></p>
<div class="foto-sahne" hidden><canvas class="foto-resim" role="img" aria-label="Seçtiğiniz oda fotoğrafı"></canvas>
  <svg class="foto-cizgi" preserveAspectRatio="none" aria-hidden="true"><line vector-effect="non-scaling-stroke"/><line vector-effect="non-scaling-stroke"/></svg>
  <canvas class="foto-mobilya" tabindex="0" role="img" aria-label="Mobilya. Sürükleyin ya da ok tuşlarıyla taşıyın."></canvas>
  <button type="button" class="foto-uc" data-uc="0" aria-label="Uzunluğun birinci ucu. Sürükleyin ya da ok tuşlarıyla taşıyın."></button><button type="button" class="foto-uc" data-uc="1" aria-label="Uzunluğun ikinci ucu. Sürükleyin ya da ok tuşlarıyla taşıyın."></button>
  <canvas class="foto-buyutec" width="150" height="150" aria-hidden="true" hidden></canvas></div>
<div class="foto-adim" data-adim="isaret" hidden><p>İki ucu, fotoğrafta uzunluğunu bildiğiniz bir şeyin başına ve sonuna sürükleyin (kapı, pencere, duvarın bir kenarı). Mobilyanın duracağı duvarda olsun.</p>
  <div class="foto-cm"><label for="foto-cm">İşaretlenen uzunluk</label><span><input id="foto-cm" type="number" inputmode="decimal" min="1" max="2000" step="0.1"> cm</span><button type="button" class="btn" data-uygula>Yerleştir</button></div></div>
<div class="foto-adim" data-adim="yer" hidden><p>Mobilyayı sürükleyerek yerine koyun. İnce taşımak için ok tuşlarını kullanın.</p>
  <label class="foto-saydam">Opaklık <input type="range" data-opak min="40" max="100" value="100"></label><label class="onay"><input type="checkbox" data-golge checked> Gölge</label>
  <div class="ikili2"><button type="button" class="btn bos" data-yeniden>Ölçeği yeniden işaretle</button><button type="button" class="btn" data-kaydet>Görüntüyü kaydet</button></div></div>
<p class="foto-hata soluk kucuk" role="status"></p></div>`;

const sinir = (v, a, b) => Math.min(b, Math.max(a, v));
const neden = f => /hei[cf]/i.test(f.type + f.name) ? 'HEIC biçimindeki fotoğraf bu tarayıcıda açılamıyor. Fotoğrafı JPEG olarak kaydedip yeniden seçin.'
  : f.type && !f.type.startsWith('image/') ? 'Bu dosya bir fotoğraf değil. JPEG, PNG ya da WebP seçin.'
  : 'Fotoğraf açılamadı: dosya bozuk ya da bu tarayıcının desteklemediği bir biçimde. JPEG ya da PNG deneyin.';

// gorselAl(): { tuval, enMm, boyMm } (önden, saydam zeminli mobilya)
export function fotoAc(kok, gorselAl) {
  const dl = document.createElement('dialog'); dl.className = 'foto-pencere'; dl.setAttribute('aria-label', 'Oda fotoğrafında gör'); dl.innerHTML = HTML;
  const $ = s => dl.querySelector(s), sahne = $('.foto-sahne'), resim = $('.foto-resim'), mobi = $('.foto-mobilya'), uclar = [...dl.querySelectorAll('.foto-uc')], lup = $('.foto-buyutec'), mob = gorselAl();
  mobi.width = mob.tuval.width; mobi.height = mob.tuval.height; mobi.getContext('2d').drawImage(mob.tuval, 0, 0);
  let W = 0, H = 0, uc = [], yer = [0, 0], ppm = 0, adim = 'isaret';
  const oran = () => W / (sahne.clientWidth || W); // bir ekran pikseli kaç fotoğraf pikseli
  const yuzde = (e, x, y) => { e.style.left = x / W * 100 + '%'; e.style.top = y / H * 100 + '%'; };
  const ekranBoy = () => Math.hypot(uc[1][0] - uc[0][0], uc[1][1] - uc[0][1]) / oran();
  function hataYaz() {
    const cm = Number($('#foto-cm').value), L = ekranBoy(), m = mob.enMm / 10;
    // işaretleme adımında henüz ölçek yoktur; cm yazılınca hata payı gösterilir
    $('.foto-hata').textContent = cm > 0 && L >= 2 ? `1 piksellik işaretleme kayması: işaretlenen ${cm} cm üzerinde yaklaşık ± ${yaz(hataPayi(cm, L))} cm, ${yaz(m)} cm genişliğindeki mobilyada yaklaşık ± ${yaz(hataPayi(m, L))} cm.${L < 150 ? ' Daha uzun bir uzunluk işaretlemek hatayı azaltır.' : ''}` : '';
  }
  const yaz = v => v.toLocaleString('tr-TR', { maximumFractionDigits: v < 1 ? 2 : 1 });
  function ciz() {
    if (!W) return; const isaret = adim === 'isaret';
    uclar.forEach((e, i) => { e.hidden = !isaret; yuzde(e, ...uc[i]); });
    const svg = $('.foto-cizgi'); svg.toggleAttribute('hidden', !isaret);
    for (const l of svg.children) { l.setAttribute('x1', uc[0][0]); l.setAttribute('y1', uc[0][1]); l.setAttribute('x2', uc[1][0]); l.setAttribute('y2', uc[1][1]); }
    mobi.hidden = isaret; mobi.tabIndex = isaret ? -1 : 0;
    if (!isaret) { const w = mob.enMm * ppm, h = mob.boyMm * ppm; yuzde(mobi, yer[0] - w / 2, yer[1] - h); mobi.style.width = w / W * 100 + '%'; mobi.style.height = h / H * 100 + '%'; }
    dl.querySelectorAll('.foto-adim').forEach(e => e.hidden = e.dataset.adim !== adim);
    hataYaz();
  }
  function buyut(i) { // uç taşınırken çevresi büyütülür; büyüteç uca uzak köşede durur
    const g = lup.getContext('2d'), n = lup.width, k = 40 * oran(), [x, y] = uc[i];
    lup.hidden = false; lup.classList.toggle('sag', x < W / 2);
    g.fillStyle = '#121a33'; g.fillRect(0, 0, n, n); g.drawImage(resim, x - k / 2, y - k / 2, k, k, 0, 0, n, n);
    for (const [renk, kal] of [['#fff', 4], ['#d9331f', 2]]) { g.strokeStyle = renk; g.lineWidth = kal; g.beginPath(); g.moveTo(n / 2, 20); g.lineTo(n / 2, n - 20); g.moveTo(20, n / 2); g.lineTo(n - 20, n / 2); g.stroke(); }
  }
  const ucKoy = (i, x, y) => { uc[i] = [sinir(x, 0, W), sinir(y, 0, H)]; ciz(); buyut(i); };
  const yerKoy = (x, y) => { yer = [sinir(x, 0, W), sinir(y, 0, H)]; ciz(); };

  async function yukle(f) {
    if (!f) return; const bilgi = $('.foto-bilgi'); bilgi.textContent = 'Fotoğraf hazırlanıyor…';
    let bm;
    try { bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); } // EXIF yönü uygulanır
    catch { bilgi.textContent = neden(f); return; }
    if (!dl.open) return bm.close();
    const k = Math.min(1, EN_BUYUK / Math.max(bm.width, bm.height)); W = Math.round(bm.width * k); H = Math.round(bm.height * k);
    resim.width = W; resim.height = H; resim.getContext('2d').drawImage(bm, 0, 0, W, H); bm.close();
    $('.foto-cizgi').setAttribute('viewBox', `0 0 ${W} ${H}`);
    sahne.hidden = false; sahne.style.aspectRatio = `${W}/${H}`; sahne.style.width = `min(100%, ${(70 * W / H).toFixed(2)}dvh)`;
    uc = [[W * 0.25, H * 0.5], [W * 0.75, H * 0.5]]; yer = [W / 2, H * 0.92]; ppm = 0; adim = 'isaret'; lup.hidden = true; bilgi.textContent = ''; ciz();
  }

  // Sürükleme: tutulan nokta parmağın kaydığı kadar taşınır, dokunulan yere sıçramaz
  function surukle(e, al, koy, bitti) {
    e.addEventListener('pointerdown', b => {
      if (b.button) return; b.preventDefault(); e.focus(); try { e.setPointerCapture(b.pointerId); } catch { /* yapay olayda yakalama yoktur */ } const [x, y] = al(), k = oran();
      const git = m => koy(x + (m.clientX - b.clientX) * k, y + (m.clientY - b.clientY) * k), son = () => { e.removeEventListener('pointermove', git); e.removeEventListener('pointerup', son); e.removeEventListener('pointercancel', son); bitti?.(); };
      e.addEventListener('pointermove', git); e.addEventListener('pointerup', son); e.addEventListener('pointercancel', son);
    });
    e.addEventListener('keydown', t => {
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[t.key]; if (!v) return; t.preventDefault();
      const [x, y] = al(), k = oran() * (t.shiftKey ? 10 : 1); koy(x + v[0] * k, y + v[1] * k);
    });
    if (bitti) e.addEventListener('blur', bitti);
  }
  uclar.forEach((e, i) => surukle(e, () => uc[i], (x, y) => ucKoy(i, x, y), () => lup.hidden = true));
  surukle(mobi, () => yer, yerKoy);

  function golge(g) { const b = mob.enMm * ppm; g.shadowColor = 'rgb(20 12 6 / .45)'; g.shadowBlur = b * 0.04; g.shadowOffsetX = b * 0.015; g.shadowOffsetY = b * 0.01; }
  const golgeYaz = () => mobi.classList.toggle('golgeli', $('[data-golge]').checked);
  function kaydet() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), w = mob.enMm * ppm, h = mob.boyMm * ppm;
    g.drawImage(resim, 0, 0); if ($('[data-golge]').checked) golge(g); g.globalAlpha = $('[data-opak]').value / 100; g.drawImage(mob.tuval, yer[0] - w / 2, yer[1] - h, w, h);
    c.toBlob(b => { c.width = 0; if (!b) { $('.foto-bilgi').textContent = 'Görüntü oluşturulamadı.'; return; }
      const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'silanli-oda-gorunumu.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      $('.foto-bilgi').textContent = 'Görüntü indirildi.'; }, 'image/png');
  }

  dl.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => $(`[data-girdi="${b.dataset.sec}"]`).click());
  dl.querySelectorAll('[data-girdi]').forEach(i => i.onchange = () => { yukle(i.files[0]); i.value = ''; });
  $('#foto-cm').oninput = hataYaz;
  $('[data-uygula]').onclick = () => {
    const o = olcek(uc[0], uc[1], $('#foto-cm').value);
    if (!o) { $('.foto-bilgi').textContent = 'İki ucu ayrı noktalara koyun ve uzunluğu santimetre olarak yazın.'; $('#foto-cm').focus(); return; }
    ppm = o; adim = 'yer'; $('.foto-bilgi').textContent = mob.enMm * ppm > W || mob.boyMm * ppm > H ? 'Bu ölçekte mobilya fotoğrafa sığmıyor. Uzunluğu kontrol edin ya da daha uzaktan çekin.' : ''; golgeYaz(); ciz(); mobi.focus();
  };
  $('[data-yeniden]').onclick = () => { adim = 'isaret'; $('.foto-bilgi').textContent = ''; ciz(); uclar[0].focus(); };
  $('[data-opak]').oninput = e => mobi.style.opacity = e.target.value / 100;
  $('[data-golge]').onchange = golgeYaz;
  $('[data-kaydet]').onclick = kaydet;
  const birak = () => { boyut.disconnect(); resim.width = mobi.width = lup.width = mob.tuval.width = 0; dl.remove(); }; // bellek bırakılır
  $('[data-kapat]').onclick = () => { dl.close(); birak(); }; // kapandı olayı gecikebilir, beklenmez
  const boyut = new ResizeObserver(() => ciz());
  dl.addEventListener('close', birak);
  kok.append(dl); dl.showModal(); boyut.observe(sahne);
}
