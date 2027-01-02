// "Odanızda görün": telefonda kamerayla (ar.js) ya da oda fotoğrafında, gerçek boyutlu 3B model.
// Fotoğraf yalnız bellekte durur: gönderilmez, saklanmaz, tasarıma ve siparişe girmez.
import * as THREE from 'three';
import { odaModel, renkYenile, ciziciKur, isikKur, temasGolge, golgeYuzeyi } from './model3.js';
import { renkUygula, renkAyni, renkSerit, renkIsaretle, renkGoster, boyaOku } from './renk.js';
import { kodla } from './dogrula.js';
import { izdus, zemine, yaklasik, ufuk, coz, boyPayi, odakPiksel, exifOdak, duvarUzak } from './poz.js';

const EN_BUYUK = 2000; // fotoğrafın uzun kenarı bu piksele küçültülür
const ISARET = { kapi: ['Duvarda kapı, pencere', 'duvar', 'Kapının ya da pencerenin dört köşesini işaretleyin; mobilya aynı duvarda duracaksa en doğrusudur.'], a4: ['Yerde A4 kâğıt', 'zemin', 'Kâğıdı duvara paralel, mobilyanın duracağı yere koyup yakından çekin. Dört köşesini işaretleyin.'], serbest: ['Başka dikdörtgen', 'duvar', 'Ölçüsünü bildiğiniz bir dikdörtgenin (tablo, halı, pano) dört köşesini işaretleyin.'] };
const sayi = (id, ad, ek = '') => `<label for="${id}">${ad}<span><input id="${id}" type="number" inputmode="decimal" min="0" max="2000" step="0.1" ${ek}> cm</span></label>`;
const surgu = (ad, yazi, a, b, v, adim = 1) => `<label class="foto-surgu"><span>${yazi}</span><input type="range" data-surgu="${ad}" min="${a}" max="${b}" step="${adim}" value="${v}"></label>`;
const uc = i => `<button type="button" class="foto-uc" data-uc="${i}"></button>`;
const HTML = `<div class="foto-ust"><h2>Odanızda görün</h2><button type="button" class="btn bos" data-baska>Başka fotoğraf</button><button type="button" class="btn bos" data-kapat>Kapat</button></div>
<div class="foto-secenek" data-adim="sec">
  <section class="foto-kamera"><h3>Kamerayla gerçek boyutta gör</h3><p data-ar-yazi>Telefonunuz denetleniyor…</p><a class="btn" data-ar-chrome hidden>Chrome’da aç</a><button type="button" class="btn" data-ar-ac hidden>Kamerayı aç</button><a class="btn bos" data-ar-hizmet target="_blank" rel="noopener" hidden>AR hizmetini yükle</a></section>
  <section><h3>Oda fotoğrafında gör</h3><p>Mobilyayı odanızın fotoğrafına 3B olarak yerleştirin.</p><div class="ikili2"><button type="button" class="btn bos" data-sec="kamera">Fotoğraf çek</button><button type="button" class="btn bos" data-sec="dosya">Fotoğraf seç</button></div></section>
  <p class="kucuk">Kamera görüntüsü ve fotoğraf bu cihazda kalır: <b>hiçbir yere gönderilmez, saklanmaz ve siparişe eklenmez.</b></p></div>
<input type="file" accept="image/*" data-girdi="dosya" hidden><input type="file" accept="image/*" capture="environment" data-girdi="kamera" hidden>
<div class="foto-alan" hidden><div class="foto-sahne"><canvas class="foto-resim" role="img" aria-label="Seçtiğiniz oda fotoğrafı"></canvas>
  <canvas class="foto-mobilya" tabindex="0" role="application" aria-label="Mobilya. Ok tuşlarıyla taşıyın, Shift ve sol ya da sağ okla döndürün."></canvas>
  <svg class="foto-cizgi" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke"/><path vector-effect="non-scaling-stroke"/></svg>
  ${[0, 1, 2, 3].map(uc).join('')}<canvas class="foto-buyutec" width="240" height="240" aria-hidden="true" hidden></canvas></div><p class="foto-rozet" role="status"></p></div>
<p class="foto-bilgi" role="status"></p>
<div class="foto-adim" data-adim="yer" hidden>
  <div class="foto-dugme"><button type="button" class="btn bos" data-don="-1" aria-label="Sola döndür">↺</button><button type="button" class="btn bos" data-don="1" aria-label="Sağa döndür">↻</button><button type="button" class="btn bos" data-yasla>Duvara yasla</button><button type="button" class="btn bos" data-panel="egim" aria-expanded="false">Eğim</button><button type="button" class="btn bos" data-panel="isik" aria-expanded="false">Işık</button><button type="button" class="btn bos" data-panel="renk" aria-expanded="false">Renk</button></div>
  <div class="foto-panel" data-icerik="egim" hidden>${surgu('ufuk', 'Ufuk (göz hizası)', 5, 95, 42)}${surgu('yatik', 'Yana yatma', -12, 12, 0, 0.5)}${surgu('yuk', 'Çekim yüksekliği', 60, 220, 150, 5)}<p class="kucuk">Kesik çizgi göz hizanızdır: raf, kapı üstü gibi yatay çizgiler uzaklaştıkça ona yaklaşır.</p></div>
  <div class="foto-panel" data-icerik="isik" hidden>${surgu('yon', 'Işığın yönü', -90, 90, -35)}${surgu('parlak', 'Parlaklık', 40, 150, 100)}</div>
  <div class="foto-panel foto-renk" data-icerik="renk" hidden></div>
  <div class="foto-dugme"><button type="button" class="btn" data-ayarla>Gerçek boyuta ayarla</button><button type="button" class="btn bos" data-kaydet>Görüntüyü kaydet</button></div></div>
<div class="foto-adim" data-adim="isaret" hidden>
  <div class="foto-dugme" role="group" aria-label="Ne işaretlenecek">${Object.entries(ISARET).map(([k, q]) => `<button type="button" class="btn bos" data-isaret="${k}" aria-pressed="false">${q[0]}</button>`).join('')}</div><p class="foto-ne"></p>
  <div class="foto-olcu"><label data-alan="yer" for="foto-yer">Nerede<select id="foto-yer"><option value="duvar">Duvarda</option><option value="zemin">Yerde</option></select></label>${sayi('foto-en', 'En')}${sayi('foto-boy', 'Boy')}${sayi('foto-yuk', 'Yerden yükseklik', 'value="0"')}<label data-alan="yon" for="foto-yon">Uzun kenarı<select id="foto-yon"><option value="dik">Duvara doğru</option><option value="yan">Duvar boyunca</option></select></label></div>
  <div class="foto-dugme"><button type="button" class="btn" data-uygula>Uygula</button><button type="button" class="btn bos" data-vazgec>Vazgeç</button></div></div>
<div class="foto-adim" data-adim="dibi" hidden><p>İki ucu, duvarın yerle birleştiği çizgiye koyun.</p><div class="foto-dugme"><button type="button" class="btn" data-dibi>Duvara yasla</button><button type="button" class="btn bos" data-vazgec>Vazgeç</button></div></div>`;

const sinir = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180, yaz = (v, n = 1) => v.toLocaleString('tr-TR', { maximumFractionDigits: n });
const neden = f => /hei[cf]/i.test(f.type + f.name) ? 'HEIC biçimindeki fotoğraf bu tarayıcıda açılamıyor. Fotoğrafı JPEG olarak kaydedip yeniden seçin.'
  : f.type && !f.type.startsWith('image/') ? 'Bu dosya bir fotoğraf değil. JPEG, PNG ya da WebP seçin.'
  : 'Fotoğraf açılamadı: dosya bozuk ya da bu tarayıcının desteklemediği bir biçimde. JPEG ya da PNG deneyin.';

// Fotoğrafın aydınlığı, baskın ışık yönü ve ışığın rengi
function isikOku(resim) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(resim, 0, 0, 48, 36); const d = g.getImageData(0, 0, 48, 36).data, l = []; let sol = 0, sag = 0, top = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255, x = i / 4 % 48; top += y; if (x < 16) sol += y; else if (x > 31) sag += y; l.push([y, d[i], d[i + 1], d[i + 2]]); }
  l.sort((a, b) => b[0] - a[0]); const p = l.slice(20, 340), r = [1, 2, 3].map(j => p.reduce((a, q) => a + q[j], 0) / p.length), m = Math.max(...r, 1), ort = top / l.length; c.width = 0;
  return { parlak: sinir(0.42 + ort * 0.9, 0.5, 1.25), yon: (sag > sol ? 1 : -1) * sinir(Math.round(Math.abs(sag - sol) / (sag + sol + 1e-6) * 220), 28, 60), renk: new THREE.Color().setRGB(...r.map(v => 0.45 + 0.55 * v / m), THREE.SRGBColorSpace) };
}

// tasarimAl(): { p, acik, isik } — o anki görünüş. renkBitti(secim): pencere kapanınca, denenen renk farklıysa
export function fotoAc(kok, tasarimAl, renkBitti) {
  const dl = document.createElement('dialog'); dl.className = 'foto-pencere'; dl.setAttribute('aria-label', 'Odanızda görün'); dl.innerHTML = HTML;
  const $ = s => dl.querySelector(s), $$ = s => [...dl.querySelectorAll(s)], alan = $('.foto-alan'), sahne = $('.foto-sahne'), resim = $('.foto-resim'), mobi = $('.foto-mobilya'), uclar = $$('.foto-uc'), lup = $('.foto-buyutec'), bilgi = t => $('.foto-bilgi').textContent = t || '';
  let tasarim = tasarimAl(), uzNo = 0; const ilkRenk = tasarim.p;
  let W = 0, H = 0, adim = 'sec', isaretTur = 'kapi', acikMi = true, f0 = 0, odakVar = false, yukNo = 0, uzIs = null, uzAdres = '', destek = null, arada = false;
  let ucl = [], kam, duvar = null, cozum = null, yer = [0, -3], aci = 0, isikD = {}, egim = { ufuk: 42, yatik: 0, yuk: 1.5 };
  let r, sc, cam, model, isik, temas, zemin, perde, istek = 0; const kes = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  // --- 3B sahne ---
  function kur3() {
    if (r) return true;
    try { r = ciziciKur(mobi); } catch { bilgi('Bu tarayıcı 3B görüntü açamıyor. Başka bir tarayıcı ya da cihaz deneyin.'); return false; }
    sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1, 0.05, 80); cam.matrixAutoUpdate = false;
    model = odaModel(tasarim); isik = isikKur(r, sc, model.userData); temas = temasGolge(r, model); zemin = golgeYuzeyi(16, 16); zemin.geometry.translate(0, -8, 0); zemin.rotation.order = 'YXZ'; zemin.rotation.x = -Math.PI / 2; /* duvarın dibinden odaya uzanır; gölge malzemesi kesme düzlemi tanımaz */ zemin.position.y = 0.001; perde = golgeYuzeyi(16, 6, 0.24); perde.visible = false;
    temas.material.clippingPlanes = [kes]; sc.add(model, temas, zemin, perde); return true;
  }
  const yarim = () => [model.userData.en / 2, model.userData.derin / 2];
  function kameraYaz() {
    cam.fov = 2 * Math.atan(H / 2 / kam.f) / RAD; cam.aspect = W / H; cam.updateProjectionMatrix(); const [a, b, c] = kam.R;
    cam.matrix.set(a[0], -b[0], -c[0], kam.C[0], a[1], -b[1], -c[1], kam.C[1], a[2], -b[2], -c[2], kam.C[2], 0, 0, 0, 1); cam.matrixWorldNeedsUpdate = true;
  }
  function yerlestir() { // model, gölgeler ve ışık mobilyayla birlikte taşınır
    if (duvar) { const u = duvarUzak(duvar, yer, yarim(), aci); if (u < 0) yer = [yer[0] - duvar.n[0] * u, yer[1] - duvar.n[1] * u]; } // duvarın içine girmez
    for (const o of [model, temas]) { o.position.x = yer[0]; o.position.z = yer[1]; } model.rotation.y = temas.rotation.y = aci; isik.yer.position.set(yer[0], 0, yer[1]);
    const n = duvar?.n || [Math.sin(aci), Math.cos(aci)], o = duvar?.o || [yer[0] - n[0] * (yarim()[1] + 0.02), yer[1] - n[1] * (yarim()[1] + 0.02)]; // duvar bilinmiyorsa gölge mobilyanın arkasında biter
    kes.setFromNormalAndCoplanarPoint(new THREE.Vector3(n[0], 0, n[1]), new THREE.Vector3(o[0], 0, o[1])); const t = (yer[0] - o[0]) * n[0] + (yer[1] - o[1]) * n[1]; zemin.position.x = yer[0] - n[0] * t; zemin.position.z = yer[1] - n[1] * t; zemin.rotation.y = Math.atan2(n[0], n[1]);
    perde.visible = !!duvar; if (duvar) { perde.position.set(yer[0] - n[0] * (t - 0.002), 3, yer[1] - n[1] * (t - 0.002)); perde.rotation.y = Math.atan2(n[0], n[1]); }
  }
  // Işığın yönü kameraya göredir; gölge ve parlaklık onunla döner
  const isikYaz = () => isik.yaz({ ...isikD, yon: isikD.yon + Math.atan2(-kam.R[2][0], -kam.R[2][2]) / RAD });
  function ciz3() { istek = 0; if (!r || !kam || !acikMi) return; kameraYaz(); yerlestir(); isikYaz(); r.render(sc, cam); rozet(); }
  const ciz = () => { if (!istek) istek = requestAnimationFrame(ciz3); };
  const tabanPx = () => izdus(kam, [yer[0], 0, yer[1]]);
  const uzakta = P => { const d = (P[0] - kam.C[0]) * kam.R[2][0] + (P[2] - kam.C[2]) * kam.R[2][2]; return d > 0.4 && d < 14; };
  function pikseleKoy(px) { const P = px && zemine(kam, px); if (!P || !uzakta(P)) return false; yer = [P[0], P[2]]; return true; }
  function ilkYer() { // mobilyanın bütünü görünecek kadar uzağa
    const i = kam.R[2], u = Math.hypot(i[0], i[2]) || 1, { en, boy, derin } = model.userData; aci = duvar ? Math.atan2(duvar.n[0], duvar.n[1]) : Math.atan2(-i[0], -i[2]);
    for (let d = 1.6; d < 8; d += 0.1) { yer = [kam.C[0] + i[0] / u * d, kam.C[2] + i[2] / u * d]; const C = Math.cos(aci), S = Math.sin(aci); let tamam = true; for (const x of [-en / 2, en / 2]) for (const y of [0, boy]) for (const z of [-derin / 2, derin / 2]) { const q = izdus(kam, [yer[0] + x * C + z * S, y, yer[1] - x * S + z * C]); if (!q || q[0] < W * 0.04 || q[0] > W * 0.96 || q[1] < H * 0.03 || q[1] > H * 0.95) tamam = false; } if (tamam) break; }
  }
  function yaklasikKur() { // ufuk çizgisinin yerinden eğim bulunur
    const e = Math.atan((0.5 - egim.ufuk / 100) * H / f0); kam = yaklasik(W, H, f0, { egim: e, yatik: egim.yatik * RAD, yuk: egim.yuk }); duvar = cozum = null;
  }
  const payYaz = () => { const t = cozum && tabanPx(), v = t && boyPayi(cozum, t, model.userData.boy, 2); return v || 0; };
  function rozet() {
    const v = cozum ? payYaz() : 0, m = model.userData.boy * 100, t = !cozum ? 'Yaklaşık boyut' : `Gerçek boyut, tahmini pay ± ${yaz(v * m)} cm (${yaz(m)} cm boyda)`, e = $('.foto-rozet'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('kesin', !!cozum && v < 0.08);
  }

  // --- Görünüm ---
  const oran = () => W / (sahne.clientWidth || W); // bir ekran pikseli kaç fotoğraf pikseli
  const yol = (l, kapali) => 'M' + l.map(q => `${q[0]} ${q[1]}`).join('L') + (kapali ? 'Z' : '');
  function arayuz() {
    dl.dataset.adim = adim; $$('[data-adim]').forEach(e => e.hidden = e.dataset.adim !== adim); $('[data-baska]').hidden = alan.hidden = adim === 'sec'; if (adim === 'sec') return;
    const n = adim === 'isaret' ? 4 : adim === 'dibi' ? 2 : 0, ad = n === 4 ? ['Sol üst köşe', 'Sağ üst köşe', 'Sağ alt köşe', 'Sol alt köşe'] : ['Duvar dibinin sol ucu', 'Duvar dibinin sağ ucu'];
    uclar.forEach((e, i) => { e.hidden = i >= n; if (i < n) { e.style.left = ucl[i][0] / W * 100 + '%'; e.style.top = ucl[i][1] / H * 100 + '%'; e.setAttribute('aria-label', ad[i] + '. Sürükleyin ya da ok tuşlarıyla taşıyın.'); } });
    const egimAcik = adim === 'yer' && !$('[data-icerik=egim]').hidden, u = egimAcik && ufuk(kam), y = n ? yol(ucl, n === 4) : u ? `M0 ${u[0]}L${W} ${u[1]}` : ''; for (const l of $('.foto-cizgi').children) l.setAttribute('d', y); $('.foto-cizgi').classList.toggle('kesik', !!u);
    mobi.hidden = adim === 'isaret'; mobi.classList.toggle('soluk-mob', adim === 'dibi'); mobi.tabIndex = adim === 'yer' ? 0 : -1;
    $('[data-panel=egim]').hidden = !!cozum; $('[data-ayarla]').textContent = cozum ? 'Yeniden işaretle' : 'Gerçek boyuta ayarla';
  }
  function boyutla() { // fotoğraf ayrılan yere sığar; model ekranın gerçek çözünürlüğünde çizilir
    if (!W || alan.hidden) return; const b = alan.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); if (!k) return;
    sahne.style.width = W * k + 'px'; sahne.style.height = H * k + 'px'; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)), false); arayuz(); ciz();
  }
  function git(a) { adim = a; if (a !== 'yer') panelAc(''); arayuz(); boyutla(); }
  function panelAc(ad) { $$('[data-panel]').forEach(b => b.setAttribute('aria-expanded', b.dataset.panel === ad)); $$('[data-icerik]').forEach(e => e.hidden = e.dataset.icerik !== ad); }

  async function yukle(f) {
    if (!f) return; const no = ++yukNo; bilgi('Fotoğraf hazırlanıyor…'); let bm, mm = 0;
    try { bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { if (no === yukNo && acikMi) bilgi(neden(f)); return; } // EXIF yönü uygulanır
    try { mm = exifOdak(await f.slice(0, 262144).arrayBuffer()); } catch { /* okunamazsa varsayılan odak */ }
    if (!acikMi || no !== yukNo || !kur3()) return bm.close();
    const k = Math.min(1, EN_BUYUK / Math.max(bm.width, bm.height)); W = Math.round(bm.width * k); H = Math.round(bm.height * k);
    resim.width = W; resim.height = H; resim.getContext('2d').drawImage(bm, 0, 0, W, H); bm.close(); $('.foto-cizgi').setAttribute('viewBox', `0 0 ${W} ${H}`); lup.hidden = true;
    odakVar = mm > 0; f0 = odakPiksel(W, H, mm); isikD = isikOku(resim); egim = { ufuk: 42, yatik: 0, yuk: 1.5 }; for (const [a, v] of Object.entries({ ufuk: 42, yatik: 0, yuk: 150, yon: isikD.yon, parlak: Math.round(isikD.parlak * 100) })) $(`[data-surgu=${a}]`).value = v;
    ucl = []; yaklasikKur(); ilkYer(); bilgi(''); git('yer'); bilgi('Sürükleyerek taşıyın, iki parmakla döndürün.'); ciz3();
  }

  // --- İşaretleme ---
  function buyut(i) { // uç taşınırken çevresi büyütülür; büyüteç uca uzak köşede durur
    const g = lup.getContext('2d'), n = lup.width, kk = 44 * oran(), [x, y] = ucl[i], o = n / kk, N = adim === 'isaret' ? 4 : 2; lup.hidden = false; lup.classList.toggle('sag', x < W / 2);
    g.fillStyle = '#121a33'; g.fillRect(0, 0, n, n); g.drawImage(resim, x - kk / 2, y - kk / 2, kk, kk, 0, 0, n, n);
    const c = (l, r, k) => { g.strokeStyle = r; g.lineWidth = k; g.beginPath(); for (const q of l) { g.moveTo(n / 2, n / 2); g.lineTo(n / 2 + (q[0] - x) * o, n / 2 + (q[1] - y) * o); } g.stroke(); }, kom = N === 4 ? [ucl[(i + 1) % 4], ucl[(i + 3) % 4]] : [ucl[1 - i]];
    c(kom, '#fff', 4); c(kom, '#d9331f', 2); g.beginPath(); g.arc(n / 2, n / 2, 9, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
  }
  const ucKoy = (i, x, y) => { ucl[i] = [sinir(x, 0, W), sinir(y, 0, H)]; arayuz(); buyut(i); };
  uclar.forEach((e, i) => {
    const bitti = () => lup.hidden = true;
    e.addEventListener('pointerdown', b => {
      if (b.button) return; b.preventDefault(); b.stopPropagation(); e.focus(); try { e.setPointerCapture(b.pointerId); } catch { /* yapay olayda yakalama yoktur */ } const [x, y] = ucl[i], k = oran(); buyut(i);
      const gitt = m => m.pointerId === b.pointerId && ucKoy(i, x + (m.clientX - b.clientX) * k, y + (m.clientY - b.clientY) * k), son = () => { e.removeEventListener('pointermove', gitt); e.removeEventListener('pointerup', son); e.removeEventListener('pointercancel', son); bitti(); };
      e.addEventListener('pointermove', gitt); e.addEventListener('pointerup', son); e.addEventListener('pointercancel', son);
    });
    e.addEventListener('keydown', t => { const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[t.key]; if (!v) return; t.preventDefault(); const k = oran() * (t.shiftKey ? 10 : 1); ucKoy(i, ucl[i][0] + v[0] * k, ucl[i][1] + v[1] * k); });
    e.addEventListener('blur', bitti);
  });
  const isaretYer = () => isaretTur === 'serbest' ? $('#foto-yer').value : ISARET[isaretTur][1];
  function isaretSec(t) {
    const a = ucl.length === 4 && isaretYer(); isaretTur = t; $$('[data-isaret]').forEach(b => b.setAttribute('aria-pressed', b.dataset.isaret === t)); $('.foto-ne').textContent = ISARET[t][2]; isaretAlan(); if (a !== isaretYer()) ilkUc(); arayuz();
  }
  function isaretAlan() { const a4 = isaretTur === 'a4', z = isaretYer() === 'zemin'; for (const id of ['foto-en', 'foto-boy']) $('#' + id).closest('label').hidden = a4; $('#foto-yuk').closest('label').hidden = z; $('[data-alan=yer]').hidden = isaretTur !== 'serbest'; $('[data-alan=yon]').hidden = !a4; }
  const ilkUc = () => ucl = (isaretYer() === 'duvar' ? [[0.38, 0.25], [0.62, 0.25], [0.62, 0.7], [0.38, 0.7]] : [[0.42, 0.7], [0.58, 0.7], [0.62, 0.86], [0.38, 0.86]]).map(([x, y]) => [x * W, y * H]);
  function uygula() {
    const a4 = isaretTur === 'a4', yan = $('#foto-yon').value === 'yan', s = id => parseFloat($(id).value) / 100, px = tabanPx(), bir = duvar || cozum ? null : px;
    const c = coz({ koseler: ucl, W, H, en: a4 ? yan ? 0.297 : 0.21 : s('#foto-en'), boy: a4 ? yan ? 0.21 : 0.297 : s('#foto-boy'), yer: isaretYer(), yukseklik: isaretYer() === 'duvar' ? s('#foto-yuk') || 0 : 0, f0, kesin: odakVar });
    if (c.neden) { bilgi(c.neden); return; }
    cozum = c; kam = c.kamera; duvar = c.duvar; aci = 0; if (!pikseleKoy(bir || px)) ilkYer(); git('yer'); ciz3();
    const v = payYaz(); bilgi(`İşaret sapması ${yaz(c.rms)} piksel. ` + (v > 0.08 ? 'Tahmini pay büyük: daha yakından çekin ya da kapı gibi büyük bir dikdörtgen işaretleyin.' : 'Mobilya artık gerçek ölçüsünde; sürükleyerek yerine koyun.')); mobi.focus({ preventScroll: true });
  }
  function yasla() {
    if (!duvar) { ucl = [[W * 0.2, H * 0.72], [W * 0.8, H * 0.72]]; bilgi(''); return git('dibi'); }
    aci = Math.atan2(duvar.n[0], duvar.n[1]); const u = duvarUzak(duvar, yer, yarim(), aci); yer = [yer[0] - duvar.n[0] * u, yer[1] - duvar.n[1] * u]; ciz();
  }
  function dibiUygula() {
    const [a, b] = ucl.map(q => zemine(kam, q)), u = a && b && Math.hypot(b[0] - a[0], b[2] - a[2]); if (!(u > 0.3 && u < 40)) { bilgi('Çizgi göz hizasının altında ve daha uzun olmalı. İki ucu duvarın dibine koyun.'); return; }
    let n = [-(b[2] - a[2]) / u, (b[0] - a[0]) / u]; if ((kam.C[0] - a[0]) * n[0] + (kam.C[2] - a[2]) * n[1] < 0) n = n.map(v => -v); duvar = { n, o: [a[0], a[2]] }; git('yer'); yasla(); bilgi('Mobilya duvara yaslandı; sürükleyince duvar boyunca kayar.');
  }

  // --- Taşıma ve döndürme: parmağın kaydığı kadar taban kayar, gerçek perspektifle zemine düşürülür ---
  const par = new Map(); let taban = null;
  function tasi(dx, dy) { if (!taban) return; taban = [taban[0] + dx, taban[1] + dy]; if (pikseleKoy(taban)) { miknatis(); ciz(); } }
  function miknatis() { if (!duvar) return; const h = Math.atan2(duvar.n[0], duvar.n[1]), f = Math.abs(Math.atan2(Math.sin(aci - h), Math.cos(aci - h))), u = duvarUzak(duvar, yer, yarim(), aci); if (f < 0.02 && u < 0.06) yer = [yer[0] - duvar.n[0] * u, yer[1] - duvar.n[1] * u]; } // duvara yaklaşınca yapışır
  const dondur = a => { aci = Math.atan2(Math.sin(aci + a), Math.cos(aci + a)); ciz(); };
  sahne.addEventListener('pointerdown', e => { if (e.button || adim !== 'yer') return; e.preventDefault(); mobi.focus({ preventScroll: true }); try { sahne.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } par.set(e.pointerId, [e.clientX, e.clientY]); taban = tabanPx(); });
  sahne.addEventListener('pointermove', e => { const q = par.get(e.pointerId); if (!q) return; const y = [e.clientX, e.clientY], k = oran();
    if (par.size === 1) tasi((y[0] - q[0]) * k, (y[1] - q[1]) * k);
    else if (par.size === 2) { const o = [...par].find(([i]) => i !== e.pointerId)[1], a = Math.atan2(y[1] - o[1], y[0] - o[0]) - Math.atan2(q[1] - o[1], q[0] - o[0]); dondur(-Math.atan2(Math.sin(a), Math.cos(a))); }
    par.set(e.pointerId, y); });
  for (const o of ['pointerup', 'pointercancel']) sahne.addEventListener(o, e => { par.delete(e.pointerId); taban = par.size && kam ? tabanPx() : null; });
  mobi.addEventListener('keydown', t => {
    const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[t.key]; if (!v) return; t.preventDefault(); if (t.shiftKey) return v[0] ? dondur(v[0] * 5 * RAD) : undefined;
    const i = kam.R[2], u = Math.hypot(i[0], i[2]) || 1, [x, z] = [i[0] / u, i[2] / u], es = yer; yer = [yer[0] + (-z * v[0] + x * v[1]) * 0.05, yer[1] + (x * v[0] + z * v[1]) * 0.05]; if (!uzakta([yer[0], 0, yer[1]])) yer = es; ciz();
  });

  function kaydet() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); r.setPixelRatio(1); r.setSize(W, H, false); ciz3(); g.drawImage(resim, 0, 0); g.drawImage(mobi, 0, 0, W, H); boyutla(); ciz3();
    c.toBlob(b => { c.width = 0; if (!acikMi) return; if (!b) return bilgi('Görüntü oluşturulamadı.');
      const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'silanli-oda-gorunumu.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); bilgi('Görüntü indirildi.'); }, 'image/png');
  }

  // --- Kamera ---
  const arYaz = t => $('[data-ar-yazi]').textContent = t, arDugme = $('[data-ar-ac]');
  const arGoster = ({ yazi, hizmet }) => { arDugme.hidden = !destek.tur; arYaz(yazi); const h = $('[data-ar-hizmet]'); h.hidden = !hizmet; if (hizmet) h.href = hizmet; };
  import('./ar.js').then(async m => { const d = await m.arDestek(); if (!acikMi) return; destek = { ...d, m }; arGoster(d); dl.classList.toggle('kamerasiz', !d.tur && !d.chrome);
    if (d.chrome) { const c = $('[data-ar-chrome]'); c.href = m.chromeAdresi(location.href.split('#')[0] + '#t=' + await kodla(tasarim.p)); c.hidden = false; arDugme.classList.add('bos'); arDugme.textContent = 'Yine de burada dene'; } }).catch(() => acikMi && arYaz('Kamera görünümü yüklenemedi. Sayfayı yenileyip yeniden deneyin.'));
  arDugme.onclick = async () => {
    if (destek.tur === 'ios') {
      if (uzAdres) return destek.m.hizliBakis(dl, uzAdres); if (uzIs) return; arDugme.disabled = true; arYaz('Model hazırlanıyor, birkaç saniye sürebilir…');
      const no = uzNo; uzIs = new Promise(c => setTimeout(c, 60)).then(() => import('./usdz.js')).then(m => m.usdzUret(tasarim)).then(b => { if (!acikMi || no !== uzNo) return; uzAdres = URL.createObjectURL(b); arYaz('Model hazır. Açılınca telefonu zemine doğru gezdirin.'); arDugme.textContent = 'Kamerada göster'; }, () => { if (no !== uzNo) return; uzIs = null; if (acikMi) arYaz('Model hazırlanamadı. Fotoğraf yolunu deneyin.'); }).finally(() => arDugme.disabled = false);
      return;
    }
    // Açık pencere en üst katmandadır ve kameranın önünü kapatır: oturum boyunca kapatılır, sonra geri açılır
    arada = true; dl.close(); let sonuc = { yazi: destek.yazi }; try { await destek.m.arAc(document.body, tasarim, boya); } catch (e) { sonuc = destek.m.arHatasi(e); } arada = false; if (!acikMi) return; if (dl.isConnected) { dl.showModal(); arGoster(sonuc); arDugme.focus({ preventScroll: true }); }
  };

  // --- Renk: model yeniden kurulur, yeri değişmez. Tasarımın kendisi değişmez ---
  function boya(c) {
    const p = renkUygula(tasarim.p, c); if (renkAyni(p, tasarim.p)) return; tasarim = { ...tasarim, p };
    if (model) model = renkYenile(model, tasarim);
    uzNo++; uzIs = null; if (uzAdres) { URL.revokeObjectURL(uzAdres); uzAdres = ''; } // hazır iPhone modeli eski renktedir
    if (destek?.tur === 'ios') { arDugme.textContent = 'Kamerayı aç'; arDugme.disabled = false; arYaz(destek.yazi); }
    const ch = $('[data-ar-chrome]'); if (!ch.hidden) kodla(p).then(k => ch.href = destek.m.chromeAdresi(location.href.split('#')[0] + '#t=' + k));
    renkIsaretle(dl, p); ciz();
  }
  const renkPanel = $('[data-icerik=renk]'); renkPanel.innerHTML = renkSerit(tasarim.p); renkIsaretle(dl, tasarim.p);
  renkPanel.onclick = e => { const b = e.target.closest('[data-boya]'); if (b) boya(boyaOku(b)); };
  $$('[data-sec]').forEach(b => b.onclick = () => $(`[data-girdi="${b.dataset.sec}"]`).click()); $('[data-baska]').onclick = () => { bilgi(''); git('sec'); };
  $$('[data-girdi]').forEach(i => i.onchange = () => { yukle(i.files[0]); i.value = ''; });
  $$('[data-don]').forEach(b => b.onclick = () => dondur(b.dataset.don * 15 * RAD)); $('[data-yasla]').onclick = yasla; $('[data-dibi]').onclick = dibiUygula; $('[data-uygula]').onclick = uygula; $('[data-kaydet]').onclick = kaydet;
  $$('[data-vazgec]').forEach(b => b.onclick = () => { bilgi(''); git('yer'); }); $('[data-ayarla]').onclick = () => { bilgi(''); git0(); };
  function git0() { if (ucl.length !== 4) ilkUc(); isaretSec(isaretTur); git('isaret'); uclar[0].focus({ preventScroll: true }); lup.hidden = true; }
  $$('[data-isaret]').forEach(b => b.onclick = () => isaretSec(b.dataset.isaret)); $('#foto-yer').onchange = () => { isaretAlan(); ilkUc(); arayuz(); };
  $$('[data-panel]').forEach(b => b.onclick = () => { panelAc(b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.panel); boyutla(); renkGoster(dl); });
  $$('[data-surgu]').forEach(s => s.oninput = () => { const a = s.dataset.surgu, v = +s.value; if (a === 'yon') isikD.yon = v; else if (a === 'parlak') isikD.parlak = v / 100; else { const px = tabanPx(); egim[a] = a === 'yuk' ? v / 100 : v; yaklasikKur(); if (!pikseleKoy(px)) ilkYer(); arayuz(); } ciz(); }); // mobilya fotoğraftaki yerinde kalır
  function birak() { // bellek ve ekran kartı kaynakları bırakılır
    if (!acikMi) return; acikMi = false; boyut.disconnect(); cancelAnimationFrame(istek); if (uzAdres) URL.revokeObjectURL(uzAdres);
    if (r) { temas.userData.birak(); zemin.userData.birak(); perde.userData.birak(); isik.birak(); model.userData.birak(); r.dispose(); r.forceContextLoss(); r = null; } resim.width = mobi.width = lup.width = 0; dl.remove();
    if (!renkAyni(ilkRenk, tasarim.p)) renkBitti?.({ govde: tasarim.p.malzeme, kapak: tasarim.p.kapakMalzeme });
  }
  $('[data-kapat]').onclick = () => { dl.close(); birak(); }; // kapandı olayı gecikebilir, beklenmez
  const boyut = new ResizeObserver(boyutla); dl.addEventListener('close', () => { if (!arada && !dl.open) birak(); }); arayuz(); kok.append(dl); dl.showModal(); boyut.observe(alan);
  dl.foto = { ciz: ciz3, durum: () => ({ adim, kam, duvar, yer: [...yer], aci, ucl, olcu: model && { ...model.userData }, rms: cozum?.rms, W, H }), bellek: () => r?.info.memory, model: () => model, renk: () => tasarim.p, koy: (x, z, a = 0) => { yer = [x, z]; aci = a; ciz3(); } }; // denemeler için
}
