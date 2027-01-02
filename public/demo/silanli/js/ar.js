// "Kamerayla gerçek boyutta gör": Android'de tarayıcının artırılmış gerçekliği (WebXR), iPhone ve iPad'de AR Hızlı Bakış.
// Kamera görüntüsüne bu sayfa erişmez; model cihazda kurulur, hiçbir yere gönderilmez.
import * as THREE from 'three';
import { odaModel, renkYenile, ciziciKur, isikKur, temasGolge, golgeYuzeyi } from './model3.js';
import { renkUygula, renkAyni, renkSerit, renkIsaretle, renkGoster, boyaOku } from './renk.js';

const HAZIR = 'Mobilya odanızda gerçek ölçüsünde durur, çevresinde yürüyebilirsiniz.';
const AR_HIZMETI = 'https://play.google.com/store/apps/details?id=com.google.ar.core'; // AR için Google Play Hizmetleri
// Açık sayfayı Chrome'da açan Android bağlantısı; Chrome yoksa aynı adres açılır
export const chromeAdresi = adres => { const u = new URL(adres); return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(adres)};end`; };
// Dönen: { tur: 'xr' | 'ios' | undefined, yazi, chrome: Chrome'da açma önerilir, hizmet: AR hizmetinin yükleme adresi }
export async function arDestek() {
  const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, android = /Android/i.test(ua);
  if (!isSecureContext) return { yazi: 'Kamera yalnız güvenli (https) adreste açılır.' };
  if (ios) { // Safari özelliği bildirir; Chrome, Edge ve Firefox bildirmese de açar
    const a = document.createElement('a'); return a.relList?.supports?.('ar') || /CriOS\/|EdgiOS\/|FxiOS\//.test(ua) ? { tur: 'ios', yazi: HAZIR + ' iPhone’da kamera açıkken renk değiştirilemez; rengi önce oda fotoğrafında ya da tasarımda seçin.' } : { yazi: 'Bu uygulamanın içinde kamera açılamıyor. Sayfayı Safari’de açın.' };
  }
  const samsung = /SamsungBrowser/.test(ua), baska = android && (samsung || /; wv\)|FBA[NV]|Instagram|OPR\/|EdgA\/|Firefox|YaBrowser|DuckDuckGo|Ddg\//.test(ua) || !/Chrome\//.test(ua)); let var_ = false;
  try { var_ = !!await navigator.xr?.isSessionSupported('immersive-ar'); } catch { /* izin verilmediyse yok sayılır */ }
  if (samsung) return { tur: var_ ? 'xr' : undefined, chrome: true, yazi: 'Samsung Internet’te kamera görünümü her telefonda açılmıyor. Bu sayfayı Chrome’da açın; tasarımınız da birlikte gider.' };
  if (var_) return { tur: 'xr', yazi: HAZIR }; if (baska) return { chrome: true, yazi: 'Bu tarayıcı kamerada 3B gösteremiyor. Bu sayfayı Chrome’da açın; tasarımınız da birlikte gider.' };
  if (android) return { hizmet: AR_HIZMETI, yazi: 'Chrome bu telefonda kamera görünümünü açamıyor. Chrome’u güncelleyin, “AR için Google Play Hizmetleri”ni yükleyin ve sayfayı yenileyin. Mağaza yüklemeye izin vermiyorsa telefon desteklemiyordur.' };
  return { yazi: 'Kamerada görmek için bu sayfayı telefonunuzda açın. Tasarımı “Bağlantıyı paylaş” ile telefona gönderebilirsiniz.' };
}

// Oturum açılamazsa nedeni: { yazi, hizmet }
export function arHatasi(e) {
  if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return { yazi: 'İzin verilmedi. Adres çubuğundaki simgeden site izinlerini açın, kamera ve artırılmış gerçeklik iznini verip yeniden deneyin.' };
  if (e?.name === 'InvalidStateError') return { yazi: 'Kamera görünümü zaten açık. Kapatıp yeniden deneyin.' };
  return { hizmet: AR_HIZMETI, yazi: 'Kamera görünümü açılamadı. “AR için Google Play Hizmetleri” eksik ya da eski olabilir: yükleyin ya da güncelleyin, sonra yeniden deneyin.' };
}
// iPhone: dosya adresi verilince görüntüleyici açılır. Dokunuşla çağrılmalıdır
export function hizliBakis(kok, adres) {
  const a = document.createElement('a'); a.rel = 'ar'; a.append(document.createElement('img')); a.href = adres + '#allowsContentScaling=0'; a.download = 'silanli-mobilya.usdz'; a.hidden = true; kok.append(a); a.click(); setTimeout(() => a.remove(), 1000);
}

const HTML = `<div class="ar-ust-sira"><p role="status"></p><button type="button" class="btn bos" data-ar="kapat">Kapat</button></div>
<div class="ar-alt"><div class="ar-renk" hidden></div><div class="ar-alt-sira" hidden><button type="button" class="btn bos" data-ar="sol" aria-label="Sola döndür">↺</button><button type="button" class="btn bos" data-ar="yeni">Yeniden yerleştir</button><button type="button" class="btn bos" data-ar="sag" aria-label="Sağa döndür">↻</button><button type="button" class="btn bos" data-ar="renk" aria-expanded="false">Renk</button></div></div>`;

// Dokunuşla çağrılır. Oturum bitince sonuçlanır; açılamazsa hata atar. renkBildir(secim): kamerada renk seçilince
export async function arAc(kok, tasarim, renkBildir) {
  const ust = document.createElement('div'); ust.className = 'ar-katman'; ust.innerHTML = HTML; kok.append(ust);
  const yazi = ust.querySelector('p'), alt = ust.querySelector('.ar-alt-sira'), yaz = t => { if (yazi.textContent !== t) yazi.textContent = t; }; yaz('Model hazırlanıyor…');
  let oturum, r, model, temas, zemin, halka, isik, vurus, sonda, capa; const V = THREE.Vector3;
  const birak = () => { r?.setAnimationLoop(null); vurus?.cancel?.(); capa?.delete?.(); temas?.userData.birak(); zemin?.userData.birak(); halka?.geometry.dispose(); halka?.material.dispose(); isik?.birak(); model?.userData.birak(); if (r) { r.dispose(); r.forceContextLoss(); r.domElement.width = r.domElement.height = 0; } ust.remove(); };
  try {
    oturum = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'light-estimation', 'anchors'], domOverlay: { root: ust } });
    let sonlandir; const bitti = new Promise(c => sonlandir = c); let acik = true; oturum.addEventListener('end', () => { acik = false; sonlandir(); });
    r = ciziciKur(document.createElement('canvas')); const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.05, 40), yer = new THREE.Group();
    model = odaModel(tasarim); isik = isikKur(r, sc, model.userData); temas = temasGolge(r, model); zemin = golgeYuzeyi(8, 8); zemin.rotation.x = -Math.PI / 2; zemin.position.y = 0.001;
    yer.add(model, temas, zemin, isik.yer); yer.visible = false; halka = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.12, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); halka.visible = false; sc.add(yer, halka);
    r.xr.enabled = true; r.xr.setReferenceSpaceType('local'); await r.xr.setSession(oturum); const uzay = r.xr.getReferenceSpace();
    vurus = await oturum.requestHitTestSource({ space: await oturum.requestReferenceSpace('viewer') }); try { sonda = await oturum.requestLightProbe?.(); } catch { /* ışık tahmini yoksa varsayılan ışık kalır */ }
    let kondu = false, sonVurus = null, istendi = false; const capaYeri = new V();
    const koy = (x, z) => yer.position.set(x, yer.position.y, z), dondur = a => { model.rotation.y += a; temas.rotation.y = model.rotation.y; };
    const yerlestir = () => { if (kondu) return; if (!halka.visible) return void (istendi = false); // halka görünene kadar dokunuş sayılmaz
      yer.position.copy(halka.position); const d = new V().setFromMatrixPosition(cam.matrixWorld).sub(yer.position); model.rotation.y = 0; dondur(Math.atan2(d.x, d.z)); kondu = true; yer.visible = true; halka.visible = false; alt.hidden = false; capaYeri.copy(yer.position); yaz('Sürükleyerek taşıyın, iki parmakla döndürün.');
      sonVurus?.createAnchor?.().then(c => { if (!acik || !kondu) return c.delete(); capa = c; capaYeri.copy(yer.position); ilkCapa = null; }).catch(() => {}); };
    let ilkCapa = null; const yeniden = () => { capa?.delete?.(); capa = null; kondu = false; yer.visible = false; alt.hidden = true; renkAc(false); };
    const renkler = ust.querySelector('.ar-renk'); renkler.innerHTML = renkSerit(tasarim.p); renkIsaretle(renkler, tasarim.p);
    function renkAc(a) { renkler.hidden = !a; ust.querySelector('[data-ar=renk]').setAttribute('aria-expanded', a); if (a) renkGoster(renkler); }
    function boya(c) { // yalnız model değişir: zemindeki yer, açı, çapa, ışık ve gölge aynı kalır
      const p = renkUygula(tasarim.p, c); if (renkAyni(p, tasarim.p)) return; tasarim = { ...tasarim, p }; model = renkYenile(model, tasarim); renkIsaretle(renkler, p); renkBildir?.(c); }
    oturum.addEventListener('select', () => istendi = !kondu);
    ust.addEventListener('beforexrselect', e => { if (e.target.closest('button, .ar-renk')) e.preventDefault(); }); // düğmeye ve renklere dokununca mobilya yerleşmez
    ust.addEventListener('click', e => { const q = e.target.closest('[data-boya]'); if (q) return boya(boyaOku(q)); const d = e.target.closest('[data-ar]')?.dataset.ar; if (d === 'renk') renkAc(renkler.hidden); else if (d === 'kapat') oturum.end(); else if (d === 'yeni') yeniden(); else if (d) dondur(d === 'sol' ? -Math.PI / 12 : Math.PI / 12); });
    // Parmak hareketi tabanın ekrandaki yerine eklenir, sonra zemine düşürülür
    const ekran = () => { const q = yer.position.clone().project(cam); return [(q.x + 1) / 2 * ust.clientWidth, (1 - q.y) / 2 * ust.clientHeight]; }, isin = new THREE.Raycaster(), duz = new THREE.Plane(), par = new Map(); let taban;
    const zemine = (x, y) => { const c = new V(x / ust.clientWidth * 2 - 1, 1 - y / ust.clientHeight * 2, 0.5).unproject(cam), o = new V().setFromMatrixPosition(cam.matrixWorld); isin.set(o, c.sub(o).normalize()); duz.setFromNormalAndCoplanarPoint(new V(0, 1, 0), yer.position); const s = isin.ray.intersectPlane(duz, new V()); return s && s.distanceTo(o) < 12 ? s : null; };
    ust.addEventListener('pointerdown', e => { if (!kondu || e.target.closest('button, .ar-renk')) return; par.set(e.pointerId, [e.clientX, e.clientY]); taban = par.size === 1 ? ekran() : null; });
    ust.addEventListener('pointermove', e => { const q = par.get(e.pointerId); if (!q || !kondu) return; const y = [e.clientX, e.clientY];
      if (par.size === 1 && taban) { taban = [taban[0] + y[0] - q[0], taban[1] + y[1] - q[1]]; const s = zemine(...taban); if (s) koy(s.x, s.z); }
      else if (par.size === 2) { const o = [...par].find(([i]) => i !== e.pointerId)[1], a = Math.atan2(y[1] - o[1], y[0] - o[0]) - Math.atan2(q[1] - o[1], q[0] - o[0]); dondur(-Math.atan2(Math.sin(a), Math.cos(a))); }
      par.set(e.pointerId, y); });
    for (const o of ['pointerup', 'pointercancel']) ust.addEventListener(o, e => { par.delete(e.pointerId); taban = null; });
    const m = new THREE.Matrix4();
    r.setAnimationLoop((_, kare) => {
      if (!kare || !acik) return;
      if (!kondu) {
        const v = kare.getHitTestResults(vurus).find(h => { const q = h.getPose(uzay); return q && q.transform.matrix[5] > 0.9; }); // yalnız yatay yüzey
        if (v) { sonVurus = v; m.fromArray(v.getPose(uzay).transform.matrix); halka.position.setFromMatrixPosition(m); } halka.visible = !!v; yaz(v ? 'Halka duracağı yerdeyken ekrana dokunun.' : 'Telefonu yavaşça zemine doğru gezdirin.'); if (istendi) yerlestir(); istendi = false;
      } else if (capa && kare.trackedAnchors?.has(capa)) { const q = kare.getPose(capa.anchorSpace, uzay)?.transform.position; if (q) { const y = new V(q.x, q.y, q.z); if (ilkCapa) yer.position.add(y.clone().sub(ilkCapa)); ilkCapa = y; } } // zemin tahmini düzelince mobilya da düzelir
      const t = sonda && kare.getLightEstimate?.(sonda); if (t) { const i = t.primaryLightIntensity, d = t.primaryLightDirection, g = Math.max(i.x, i.y, i.z), b = { parlak: Math.min(1.3, Math.max(0.45, 0.5 + g * 0.25)) }; if (d.y > 0.25) { b.yon = Math.atan2(d.x, d.z) * 180 / Math.PI; b.yuk = Math.max(35, Math.asin(Math.min(1, d.y)) * 180 / Math.PI); } isik.yaz(b); }
      r.render(sc, cam);
    });
    ust.ar = { durum: () => ({ kondu, yer: yer.position.toArray(), aci: model.rotation.y, halka: halka.visible, olcek: model.scale.toArray(), renk: [tasarim.p.malzeme, tasarim.p.kapakMalzeme] }), r };
    await bitti;
  } catch (e) { try { await oturum?.end(); } catch { /* zaten kapandı */ } throw e; } finally { birak(); }
}
