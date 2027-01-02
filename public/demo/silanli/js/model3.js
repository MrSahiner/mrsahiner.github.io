// Odada görünen 3B model: tasarımın kendisi, gerçek ölçüde (metre). Ölçü çizgisi, oda ve insan figürü yoktur.
// Malzemeler kopyalanır: kamera ve fotoğraf kendi çizicisini kullanır, kapanınca hiçbir şey geride kalmaz.
import * as THREE from 'three';
import { RoomEnvironment } from '../kutuphane/RoomEnvironment.js';
import { kur } from './mobilya.js';
import { mobilyaKur, desenKur, ledKur, grupAc } from './sahne.js';

// t: { p, acik (0-1), isik }. Dönen grup zeminde, ortası başlangıç noktasında, ön yüzü +z yönündedir
export function odaModel({ p, acik = 0, isik = true }) {
  const k = kur(p), ic = mobilyaKur(p, k), kok = new THREE.Group(), kopya = new Map(), al = (e, yap) => { if (!kopya.has(e)) kopya.set(e, yap(e)); return kopya.get(e); };
  ic.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(ic), o = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); // ayak izi kapaklar kapalıyken alınır
  desenKur(p, k, ic, false); ic.add(ledKur(k, p.isik, isik)); Object.values(ic.userData.hareketli).forEach(g => grupAc(g, acik));
  const doku = t => al(t, q => { const c = q.clone(); c.needsUpdate = true; return c; });
  ic.traverse(x => { if (x.isMesh) x.material = al(x.material, m => { const c = m.clone(); for (const a of ['map', 'envMap']) if (c[a]) c[a] = doku(c[a]); return c; }); });
  ic.position.set(-o.x, Math.max(0, -b.min.y), -o.z); kok.add(ic); kok.updateMatrixWorld(true);
  kok.userData = { en: s.x, boy: b.max.y + ic.position.y, derin: s.z, birak() { kok.traverse(x => x.geometry?.dispose()); for (const c of kopya.values()) c.dispose(); kopya.clear(); kok.removeFromParent(); } };
  return kok;
}

// Renk değişince model yeniden kurulur; yeri, açısı ve ölçeği aynı kalır, eskisi bırakılır
export function renkYenile(eski, t) {
  const yeni = odaModel(t), ana = eski.parent; for (const a of ['position', 'rotation', 'scale']) yeni[a].copy(eski[a]);
  eski.userData.birak(); ana?.add(yeni); return yeni;
}

export function ciziciKur(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setClearColor(0, 0); r.localClippingEnabled = true;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r;
}
// Oda ışığı: yumuşak ortam ve gölge veren tek yön. isikYaz({ yon (derece, eksi sol), parlak, renk, sert })
export function isikKur(r, sc, { en, boy, derin }) {
  const pm = new THREE.PMREMGenerator(r), oda = new RoomEnvironment(), hedef = pm.fromScene(oda, 0.04); oda.dispose?.(); pm.dispose(); sc.environment = hedef.texture;
  const l = new THREE.DirectionalLight('#ffffff', 2.4), u = Math.max(en, boy, derin), yer = new THREE.Group(); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.radius = 9;
  Object.assign(l.shadow.camera, { left: -u * 1.3, right: u * 1.3, top: u * 1.3, bottom: -u * 1.3, near: 0.1, far: u * 6 }); l.shadow.camera.updateProjectionMatrix(); yer.add(l, l.target); l.target.position.set(0, boy / 2, 0); sc.add(yer);
  const yaz = ({ yon = -35, parlak = 1, renk = '#fff8ee', yuk = 58 } = {}) => { const a = yon * Math.PI / 180, y = yuk * Math.PI / 180, d = u * 2.6; l.position.set(Math.sin(a) * Math.cos(y) * d, boy / 2 + Math.sin(y) * d, Math.cos(a) * Math.cos(y) * d); l.intensity = 2.3 * parlak; l.color.set(renk); sc.environmentIntensity = 0.62 * parlak; };
  yaz(); return { l, yer, yaz, birak() { hedef.dispose(); l.shadow.dispose?.(); l.dispose(); sc.environment = null; } };
}

// Zemine temas gölgesi: model alttan, yerden yüksekliğine göre koyulaşarak çizilir ve bulanıklaştırılır
export function temasGolge(r, model) {
  const { en, derin } = model.userData, pay = 0.45, w = en + 2 * pay + 1, h = derin + 2 * pay + 1, px = Math.min(1024, r.capabilities.maxTextureSize), ob = { depthBuffer: true, type: THREE.HalfFloatType }, A = new THREE.WebGLRenderTarget(px, px, ob), B = new THREE.WebGLRenderTarget(px, px, { ...ob, depthBuffer: false }), C = new THREE.WebGLRenderTarget(px, px, { ...ob, depthBuffer: false });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0, 0.6), ana = model.parent; cam.up.set(0, 0, 1); cam.position.set(0, -0.002, 0); cam.lookAt(0, 1, 0);
  const derinlik = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ust: { value: 0.1 } }, vertexShader: 'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;uniform float ust;void main(){float k=clamp(1.-y/ust,0.,1.);gl_FragColor=vec4(0.,0.,0.,k*k);}' });
  const bulanik = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){float a=0.,s=0.;for(int i=-12;i<=12;i++){float g=exp(-float(i*i)/50.);a+=g*texture2D(t,v+d*float(i)/12.).a;s+=g;}gl_FragColor=vec4(0.,0.,0.,a/s);}' });
  const toplam = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, k: { value: 1 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: bulanik.vertexShader, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,k*texture2D(t,v).a);}' });
  const dortgen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bulanik), duz = new THREE.Scene(), D = new THREE.WebGLRenderTarget(px, px, { type: THREE.HalfFloatType, depthBuffer: false }), xr = r.xr.enabled, tm = r.toneMapping, gz = [model.position.clone(), model.rotation.y]; r.xr.enabled = false; r.toneMapping = THREE.NoToneMapping; dortgen.frustumCulled = false; duz.add(dortgen);
  model.position.set(0, 0, 0); model.rotation.y = 0; sc.add(model); sc.overrideMaterial = derinlik; const sil = []; model.traverse(x => { if (x.isMesh && x.material.transparent && x.visible) { x.visible = false; sil.push(x); } }); // cam ve desen gölge vermez
  const ciz = (h, s) => { r.setRenderTarget(h); r.render(s, cam); }, oto = r.autoClear; r.setRenderTarget(D); r.clear();
  for (const [ust, yay, k] of [[0.06, 0.025, 0.85], [0.7, 0.22, 0.8]]) { // dar ve koyu, geniş ve açık
    derinlik.uniforms.ust.value = ust; ciz(A, sc); dortgen.material = bulanik; let g = A;
    for (const n of [1, 0.45]) for (const [x, z, hd] of [[yay * n / w, 0, B], [0, yay * n / h, C]]) { bulanik.uniforms.t.value = g.texture; bulanik.uniforms.d.value.set(x * 1.6, z * 1.6); ciz(hd, duz); g = hd; }
    dortgen.material = toplam; toplam.uniforms.t.value = g.texture; toplam.uniforms.k.value = k; r.autoClear = false; ciz(D, duz); r.autoClear = oto;
  }
  r.setRenderTarget(null); r.xr.enabled = xr; r.toneMapping = tm; sil.forEach(x => x.visible = true); model.position.copy(gz[0]); model.rotation.y = gz[1]; if (ana) ana.add(model); else model.removeFromParent();
  for (const q of [A, B, C, derinlik, bulanik, toplam, dortgen.geometry]) q.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, -h / 2, w / 2, 0, -h / 2, w / 2, 0, h / 2, -w / 2, 0, h / 2], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: D.texture, transparent: true, depthWrite: false, toneMapped: false })); m.position.y = 0.0015; m.renderOrder = -2; m.userData.birak = () => { D.dispose(); g.dispose(); m.material.dispose(); m.removeFromParent(); };
  return m;
}
// Yönlü ışığın zemindeki ya da duvardaki gölgesi
export function golgeYuzeyi(en, boy, koyu = 0.28) { const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.ShadowMaterial({ opacity: koyu, depthWrite: false })); m.receiveShadow = true; m.renderOrder = -1; m.userData.birak = () => { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); }; return m; }
