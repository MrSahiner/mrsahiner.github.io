// "İçinde ne var?": 3B modelde parçaları birbirinden ayırır, dış panelleri saydam gösterir, dokunulan parçayı anlatır.
// Yeni model kurulmaz: var olan ağın her noktasına kayma yazılır, ekran kartı kaydırır. Kapanınca tasarim.js modeli baştan kurar, geride iz kalmaz.
import * as THREE from 'three';
import { parcaGeo } from './sahne.js';
import { ayir, parcaBilgi, SIRA } from './ayir.js';
import { donanim } from './cizim.js';

const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), ILK = 55; // açılışta ayrılma yüzdesi
// Kaymayı ekran kartına ekler; u: { value } ortak ayrılma oranı
const kaydir = (m, u) => { m.onBeforeCompile = s => { s.uniforms.ayrilma = u; s.vertexShader = 'attribute vec3 kayma;\nuniform float ayrilma;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += kayma * ayrilma;'); }; m.customProgramCacheKey = () => 'kayma'; return m; };

// d: { al(): { p, k, grup }, sc, cam, kon, tuval, ciz }
export function icGorKur(kutu, d) {
  let acik = false, saydam = false, sonuc = null, liste = [], secili = null, tasinan = [], ekler = [], kopya = new Map(), sec3 = null, yurur = 0, sonU = 0, kam = null;
  const u = { value: 0 }, az = matchMedia('(prefers-reduced-motion:reduce)'), $ = s => kutu.querySelector(s), al = (m, ne, yap) => { const a = m.uuid + ne; if (!kopya.has(a)) kopya.set(a, yap(m)); return kopya.get(a); };
  const kayar = m => al(m, 'k', q => kaydir(q.clone(), u)), cam = m => al(m, 'c', q => { const c = kaydir(q.clone(), u); Object.assign(c, { transparent: true, opacity: Math.min(q.opacity, 0.13), depthWrite: false }); return c; });
  const yer = e => { const y = sonuc.k.kollar?.find(q => q.no === e.s.kol)?.yer; return y ? new THREE.Matrix4().makeRotationY(y.b).setPosition(y.x / 1000, 0, y.z / 1000) : new THREE.Matrix4(); };
  const ana = e => e.ana ? e : sonuc.parcalar.find(q => q.birim === e.birim && q.ana);

  // --- Sahne ---
  function birak() { for (const o of ekler) { o.geometry.dispose(); o.removeFromParent(); } ekler = []; sec3 = null; for (const m of kopya.values()) m.dispose(); kopya.clear(); tasinan = []; }
  function yenile() { // model her kurulduğunda
    birak(); const { p, k, grup } = d.al(), a = ayir(p, k), yerAl = new Map(a.parcalar.map(e => [e.s, e])), eskiAd = secili && anahtar(secili); sonuc = { ...a, p, k }; grup.updateMatrixWorld(true);
    const digerleri = []; grup.traverse(o => { if (o.userData.delik) return void digerleri.push(o); if (!o.isMesh || o.parent.userData.delik) return; const ar = o.userData.aralik; if (!ar) return void digerleri.push(o);
      const v = new Float32Array(o.geometry.attributes.position.count * 3); for (const [s, bas, n] of ar) { const e = yerAl.get(s); e.ag = o; e.bas = bas; e.n = n; for (let i = bas; i < bas + n; i++) { v[i * 3] = e.v[0] / 1000; v[i * 3 + 1] = e.v[1] / 1000; v[i * 3 + 2] = e.v[2] / 1000; } }
      o.geometry.setAttribute('kayma', new THREE.BufferAttribute(v, 3)); o.userData.asil = o.material; o.frustumCulled = o.castShadow = o.receiveShadow = false; });
    for (const o of digerleri) { // desen, ışık şeridi ve kablo deliği en yakın parçayla gider
      if (o.material?.blending === THREE.AdditiveBlending) { o.visible = false; continue; } const n = o.getWorldPosition(new THREE.Vector3()).multiplyScalar(1000).toArray(), gr = Object.entries(grup.userData.hareketli).find(q => q[1] === o.parent)?.[0] || ''; let m = null, mu = Infinity;
      for (const e of a.parcalar) { if (e.s.sus || (e.s.grup || '') !== gr) continue; const f = Math.hypot(...e.kutu.map(([x, y], i) => Math.max(0, x - n[i], n[i] - y))); if (f < mu) { mu = f; m = e; } } if (m) tasinan.push({ o, taban: o.position.clone(), v: m.v }); }
    saydamYaz(); listeYaz(); secili = null; if (eskiAd) { const e = liste.find(q => q.ad === eskiAd)?.l[0]; if (e) sec(e); else kartYaz(); } oranYaz();
  }
  function saydamYaz() { // dış paneller ve kapaklar cam gibi; kenar çizgileri biçimi okutur
    ekler.filter(o => o.userData.kenar).forEach(o => { o.geometry.dispose(); o.removeFromParent(); }); ekler = ekler.filter(o => !o.userData.kenar); const dis = new Map(sonuc.parcalar.map(e => [e.s, e.dis]));
    d.al().grup.traverse(o => { const ar = o.userData.aralik; if (!ar) return; const g = o.geometry, m = o.userData.asil; g.clearGroups(); if (!saydam || !ar.some(q => dis.get(q[0]))) { o.material = kayar(m); return; }
      let b = null; for (const [s, bas, n] of ar) { const t = dis.get(s) ? 1 : 0; if (b && b[2] === t) b[1] += n; else { if (b) g.addGroup(...b); b = [bas, n, t]; } } g.addGroup(...b); o.material = [kayar(m), cam(m)]; });
    if (!saydam) return; const poz = [], kay = [], w = new THREE.Vector3();
    for (const e of sonuc.parcalar) if (e.dis && e.ana) { const g = parcaGeo(e.s, true), c = new THREE.EdgesGeometry(g, 28), q = c.attributes.position, y = yer(e); for (let i = 0; i < q.count; i++) { w.fromBufferAttribute(q, i).applyMatrix4(y); poz.push(w.x, w.y, w.z); kay.push(...e.d.map(v => v / 1000)); } g.dispose(); c.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('kayma', new THREE.Float32BufferAttribute(kay, 3)); const l = new THREE.LineSegments(g, al({ uuid: 'kenar' }, '', () => kaydir(new THREE.LineBasicMaterial({ color: '#5b4a3c', transparent: true, opacity: 0.6, toneMapped: false }), u))); l.frustumCulled = false; l.userData.kenar = true; d.sc.add(l); ekler.push(l);
  }
  function oranYaz() { for (const q of tasinan) q.o.position.set(q.taban.x + q.v[0] / 1000 * u.value, q.taban.y + q.v[1] / 1000 * u.value, q.taban.z + q.v[2] / 1000 * u.value); if (sec3) sec3.forEach(o => o.position.set(...secili.d.map(v => v / 1000 * u.value))); kadraj(); d.ciz(); }
  function oranla(t) { yurur++; u.value = t; oranYaz(); }
  function yuru(t) { // açılışta parçalar yumuşakça ayrılır
    if (az.matches) return oranla(t); const no = ++yurur, a = u.value, t0 = performance.now(), f = z => { if (no !== yurur || !acik) return; const e = Math.min(1, Math.max(0, (z - t0) / 700)); u.value = a + (t - a) * (1 - (1 - e) ** 3); oranYaz(); if (e < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  function kadraj() { // ayrılan parçalar ekrana sığar; müşterinin bakış açısı ve yaklaştırması korunur
    const b = sonuc.kutu(u.value), [g, y, e] = b.map(q => (q[1] - q[0]) / 1000), t = Math.tan(d.cam.fov * Math.PI / 360), uz = Math.max((y * 1.08 + e * 0.4 + 0.2) / 2 / t, (g * 0.9 + e * 0.6 + 0.15) / 2 / t / d.cam.aspect) + e / 2, v = d.cam.position.clone().sub(d.kon.target), o = sonU ? v.length() / sonU : 1; sonU = uz;
    d.kon.target.set(...b.map(q => (q[0] + q[1]) / 2000)); d.kon.minDistance = uz * 0.35; d.kon.maxDistance = uz * 1.5; d.cam.position.copy(d.kon.target).addScaledVector(v.normalize(), uz * o); d.kon.update();
  }

  // --- Seçim ---
  const isin = new THREE.Raycaster(), fare = new THREE.Vector2();
  function bul(e) { // ışının değdiği ilk parça; saydamken önce içeridekiler aranır
    const r = d.tuval.getBoundingClientRect(); fare.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); isin.setFromCamera(fare, d.cam);
    const R = isin.ray, kt = new THREE.Box3(), n = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), l = [];
    for (const q of sonuc.parcalar) { q.kutu.forEach(([x, y], i) => { const f = q.d[i] * u.value; kt.min.setComponent(i, (x + f) / 1000 - 1e-3); kt.max.setComponent(i, (y + f) / 1000 + 1e-3); }); if (!R.intersectBox(kt, n)) continue;
      const y = R.clone().applyMatrix4(q.ag.matrixWorld.clone().invert()); y.origin.sub(n.set(...q.v).multiplyScalar(u.value / 1000)); const pz = q.ag.geometry.attributes.position; let en = Infinity; for (let i = q.bas; i < q.bas + q.n; i += 3) if (y.intersectTriangle(A.fromBufferAttribute(pz, i), B.fromBufferAttribute(pz, i + 1), C.fromBufferAttribute(pz, i + 2), true, n)) en = Math.min(en, n.distanceTo(y.origin)); if (en < Infinity) l.push([en, q]); }
    l.sort((a, b) => a[0] - b[0]); const q = (saydam && l.find(z => !z[1].dis) || l[0])?.[1]; return q && ana(q);
  }
  function sec(e) {
    if (sec3) { sec3.forEach(o => { o.geometry.dispose(); o.removeFromParent(); }); ekler = ekler.filter(o => !sec3.includes(o)); sec3 = null; } secili = e;
    if (e) { const g = parcaGeo(e.s).applyMatrix4(yer(e)), k = parcaGeo(e.s, true).applyMatrix4(yer(e)), c = new THREE.EdgesGeometry(k, 28); k.dispose();
      sec3 = [new THREE.Mesh(g, al({ uuid: 'dolgu' }, '', () => new THREE.MeshBasicMaterial({ color: '#d9331f', transparent: true, opacity: 0.32, depthTest: false, depthWrite: false, toneMapped: false }))), new THREE.LineSegments(c, al({ uuid: 'cizgi' }, '', () => new THREE.LineBasicMaterial({ color: '#b3200f', depthTest: false, toneMapped: false })))]; sec3.forEach((o, i) => { o.renderOrder = 8 + i; o.position.set(...e.d.map(v => v / 1000 * u.value)); d.sc.add(o); ekler.push(o); }); }
    kartYaz(); d.ciz();
  }

  // --- Panel ---
  const anahtar = e => { const b = parcaBilgi(sonuc.p, sonuc.k, e.s); return [b.ad, b.olcu, b.kalinlik, b.malzeme].join('|'); }, olcu = b => [b.olcu, b.kalinlik && b.kalinlik + ' kalın'].filter(Boolean).join(', ');
  function listeYaz() {
    const L = new Map(); for (const e of sonuc.parcalar) if (e.ana) { const a = anahtar(e); L.has(a) ? L.get(a).l.push(e) : L.set(a, { ad: a, l: [e], b: parcaBilgi(sonuc.p, sonuc.k, e.s), sira: e.sira }); } liste = [...L.values()].sort((a, b) => a.sira - b.sira); const say = liste.reduce((t, q) => t + q.l.length, 0), h = donanim(sonuc.p);
    $('.icg-liste').innerHTML = `<p class="soluk kucuk">${say} parça. Dokunduğunuz parça modelde kırmızı görünür.</p>${SIRA.map((ad, i) => { const q = liste.filter(z => z.sira === i); return q.length ? `<h4>${ad}</h4><ul>${q.map(z => `<li><button type="button" data-icg="${liste.indexOf(z)}" aria-pressed="false"><b>${kac(z.b.ad)}${z.l.length > 1 ? ` <span>${z.l.length} adet</span>` : ''}</b><small>${kac(olcu(z.b))} · ${kac(z.b.malzeme)}</small></button></li>`).join('')}</ul>` : ''; }).join('')}`;
    $('.icg-hazir').innerHTML = `<summary>Ray, menteşe ve öbür hazır malzeme</summary>${h.length ? `<ul>${h.map(q => `<li><span>${kac(q.ad)}${q.olcu ? `, ${kac(q.olcu)}` : ''}</span><b>${q.adet.toLocaleString('tr-TR')} adet</b></li>`).join('')}</ul>` : '<p class="soluk kucuk">Bu tasarımda hazır alınan malzeme yok.</p>'}`;
    kartYaz();
  }
  function kartYaz() {
    const e = secili, k = $('.icg-kart'), a = e && anahtar(e), q = e && liste.find(z => z.ad === a), i = q ? liste.indexOf(q) : -1; kutu.querySelectorAll('[data-icg]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.icg === i));
    const h = q ? `<b>${kac(q.b.ad)}</b>${q.l.length > 1 ? ` <span class="soluk kucuk">${q.l.length} adetten ${q.l.indexOf(e) + 1}.</span>` : ''}<p>${kac(olcu(q.b))}<br>${kac(q.b.malzeme)}</p><p>${kac(q.b.ne)}</p>` : '<p>Bilgisini görmek için modelde ya da listede bir parçaya dokunun.</p>'; if (k._h !== h) k.innerHTML = k._h = h;
  }
  kutu.innerHTML = `<div class="icg-bas"><h2 tabindex="-1">İçinde ne var?</h2><button type="button" class="btn bos" data-icg-is="saydam" aria-pressed="false">Saydam</button></div>
  <div class="icg-ayar"><label for="icg-ayir">Parçaları ayır</label><input type="range" id="icg-ayir" min="0" max="100" step="1"></div>
  <div class="icg-kart" role="status"></div><div class="icg-liste" role="group" aria-label="Parça listesi"></div><details class="icg-hazir"></details>`;
  const surgu = $('#icg-ayir'), surguYaz = () => surgu.setAttribute('aria-valuetext', surgu.value === '0' ? 'kapalı, parçalar yerinde' : `yüzde ${surgu.value} ayrık`);
  surgu.addEventListener('input', () => { surguYaz(); oranla(surgu.value / 100); });
  kutu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.icgIs === 'saydam') { saydam = !saydam; b.setAttribute('aria-pressed', saydam); saydamYaz(); d.ciz(); return; }
    if (b.dataset.icg) { const q = liste[+b.dataset.icg], i = q.l.indexOf(secili); sec(q.l[(i + 1) % q.l.length]); } // aynı satıra yeniden dokununca sıradaki eş parça
  });
  return {
    get acik() { return acik; }, get hazir() { return !!sonuc; }, yenile, kadraj, tikla(e) { sec(bul(e) || null); },
    ac() { acik = true; saydam = false; secili = null; u.value = 0; sonU = 0; $('[data-icg-is=saydam]').setAttribute('aria-pressed', false); $('.icg-hazir').open = false; surgu.value = ILK; surguYaz(); const { cam: c, kon: o } = d; kam = { c: c.position.clone(), h: o.target.clone(), a: o.minDistance, b: o.maxDistance }; },
    basla() { const b = kutu.querySelector('.icg-kart'); b._h = null; kartYaz(); yuru(ILK / 100); $('h2').focus({ preventScroll: true }); },
    kapat() { acik = false; yurur++; birak(); secili = sonuc = null; liste = []; }, // kamera geriYukle ile döner
    geriYukle() { if (!kam) return; d.kon.minDistance = kam.a; d.kon.maxDistance = kam.b; d.kon.target.copy(kam.h); d.cam.position.copy(kam.c); d.kon.update(); kam = null; },
  };
}
