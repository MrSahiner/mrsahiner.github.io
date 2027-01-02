// Yan panel kavisi bölümü: hazır biçimler, iki yanı birlikte ya da ayrı ayarlama, noktaları sürükleyerek çizme, sayı yazma ve engelde öneri.
import { cm } from './mobilya.js';
import { KAVIS, KAVIS_HAZIR, egriAdi, egriCizgi, egriDeger, egriDuz, engelYazi, kavisAdi, kavisSuz, kavisUydur } from './yan-kavis.js';
import { noktaCizer, noktaAraligi, noktaYeri } from './nokta-cizer.js';

const W = 300, H = 300, SOL = 24, EN = 236, UST = 24, BOY = H - 48, BICIM = { duz: { ad: 'Düz', egri: [[0, 1], [1, 1]] }, ...KAVIS_HAZIR, ozel: { ad: 'Kendim çizeyim', egri: [[0, 1], [0.25, 0.7], [0.55, 0.95], [1, 0.6]] } };
const y1 = v => Math.round(v * 10) / 10, y3 = v => Math.round(v * 1000) / 1000, YAN = { sol: 'Sol yan', sag: 'Sağ yan' };
const resimcik = e => `<svg viewBox="0 0 34 44" aria-hidden="true"><path d="M5 2V42L${egriCizgi(e, 1000).map(([u, d]) => `${y1(5 + d * 0.024)} ${y1(42 - u * 40)}`).join('L')}Z"/></svg>`;

// d: { al() → null | { hedef (alanı saklayan nesne), bilgi (kur'un kavis sonucu), derin, alt, ust, olmaz (desteklenmeme nedeni) }, kaydet(alan), hafif(), hepsi(), hepsine? (düğme yazısı), yay?() }
export function kavisCizer(form, d) {
  let acik = false, ayri = false, yan = 'sol', tekNot = false; const yk = () => d.al()?.hedef.yanKavis, ayriMi = () => yk() ? !yk().iki : ayri;
  const egri = () => { const k = yk(); return (k?.iki || k?.[yan] || BICIM.duz.egri); };
  const yaz = e => { const q = d.al().hedef; if (ayriMi()) q.yanKavis = { ...(q.yanKavis?.sol && { sol: q.yanKavis.sol }), ...(q.yanKavis?.sag && { sag: q.yanKavis.sag }), [yan]: e }; else q.yanKavis = { iki: e }; };
  const toparla = () => { const q = d.al()?.hedef; if (!q?.yanKavis) return; ayri = !q.yanKavis.iki; const s = kavisSuz(q.yanKavis); if (s) q.yanKavis = s; else delete q.yanKavis; };
  const hepsi = () => { toparla(); d.hepsi(); };
  const liste = () => egri().map(([u, r]) => ({ u, r }));
  const tam = k => !!(k.iki || k.sol && k.sag) && [k.iki, k.sol, k.sag].filter(Boolean).every(e => e.every(q => q[1] < 0.999));
  function tasi(i, u, r) { // en az bir nokta dolabın tam derinliğinde kalır, yoksa dolabın derinlik ölçüsü yanlış olurdu
    const D = d.al().derin, l = liste(), e = l.map((q, j) => j === i ? [noktaYeri(l, i, u, KAVIS.ara), y3(Math.round(Math.min(1, Math.max(r, KAVIS.enaz / D)) * D) / D)] : [q.u, q.r]); yaz(e);
    if (tekNot = tam(yk())) { e[i][1] = 1; yaz(e); }
  }
  const X = o => SOL + o * EN, Y = u => UST + (1 - u) * BOY;
  function resim() {
    const a = d.al(), e = egri(), D = a.derin, l = egriCizgi(e, D), s = e[cizer?.sec], yer = u => a.alt + u * (a.ust - a.alt), b = a.bilgi;
    return `<path class="izgara" d="M${X(0.5)} ${UST}V${UST + BOY}M${X(1)} ${UST}V${UST + BOY}M${SOL} ${Y(0.5)}H${X(1)}"/>` + (b?.ister || []).map(q => `<rect class="yk-ister" x="${SOL}" y="${y1(Y((q.b - b.alt) / (b.ust - b.alt)))}" width="${y1(q.oran * EN)}" height="${y1((q.b - q.a) / (b.ust - b.alt) * BOY)}"/>`).join('') +
      `<path class="tabla${b?.engel?.length ? ' yk-bekler' : ''}" d="M${SOL} ${Y(1)}V${Y(0)}L${l.map(([u, v]) => `${y1(X(v / D))} ${y1(Y(u))}`).join('L')}Z"/>` +
      e.map(([u, o], i) => `<g class="tut kose nokta${cizer?.sec === i ? ' secili' : ''}" data-n="${i}" tabindex="0" role="button" aria-label="${i + 1}. nokta, yerden ${cm(Math.round(yer(u)))} cm, derinlik ${cm(Math.round(Math.max(o * D, Math.min(D, KAVIS.enaz))))} cm. Ok tuşlarıyla değişir" transform="translate(${y1(X(Math.max(o, Math.min(1, KAVIS.enaz / D))))} ${y1(Y(u))})"><circle class="alan0" r="20"/><circle r="7"/></g>`).join('') +
      `<text x="${SOL}" y="16" font-size="13">Duvar tarafı</text><text x="${X(1)}" y="16" font-size="13" text-anchor="end">Ön</text>` + (s ? `<text x="${W / 2}" y="${H - 7}" font-size="13" text-anchor="middle">Yerden ${cm(Math.round(yer(s[0])))} cm, derinlik ${cm(Math.round(s[1] * D))} cm</text>` : '');
  }
  let cizer; cizer = noktaCizer(form, { secici: '#f-yanciz', liste, resim, tasi, kaydet: a => d.kaydet(a && 'yankavis' + yan + a), hafif: d.hafif, hepsi, sil: () => islem('sil'),
    konum: (x, y, b) => { const k = W / b.width; return [1 - (y * k - UST) / BOY, (x * k - SOL) / EN]; },
    ok: (t, e) => { const a = d.al(), n = e.shiftKey ? 50 : 10, [r, u] = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, n], ArrowDown: [0, -n] }[t] || []; return r === undefined ? null : [u / (a.ust - a.alt), r / a.derin]; } });
  function islem(is, v) {
    const a = d.al(), q = a.hedef; tekNot = false;
    if (is === 'bicim') { if (v === 'ozel' && egriAdi(egri()) === 'ozel') return; d.kaydet(); cizer.sec = null; yaz(structuredClone(v === 'ozel' && !egriDuz(egri()) ? egri().map(([u, o]) => [u, u > 0 && u < 1 ? y3(Math.min(1, o + 0.01)) : o]) : BICIM[v].egri)); }
    else if (is === 'ekle') { const l = liste(); if (l.length >= KAVIS.nokta) return; d.kaydet(); const i = noktaAraligi(l, cizer.sec, KAVIS.ara), u = y3((l[i].u + l[i + 1].u) / 2), e = egri().map(z => [...z]); e.splice(i + 1, 0, [u, y3(egriDeger(e, u))]); cizer.sec = i + 1; yaz(e); }
    else if (is === 'sil') { const e = egri().map(z => [...z]), i = cizer.sec; if (!(i > 0 && i < e.length - 1)) return; d.kaydet(); e.splice(i, 1); cizer.sec = null; yaz(e); if (tam(yk())) { const b = e.reduce((t, z) => z[1] > t[1] ? z : t); b[1] = 1; tekNot = true; } }
    else if (is === 'birlik') { ayri = !v; if (q.yanKavis) { d.kaydet(); const e = structuredClone(egri()); q.yanKavis = v ? { iki: e } : { sol: e, sag: structuredClone(e) }; } }
    else if (is === 'uydur') { const o = kavisUydur(q.yanKavis, a.bilgi); if (!o) return; d.kaydet(); q.yanKavis = o; cizer.sec = null; }
    else if (is === 'duz') { d.kaydet(); delete q.yanKavis; cizer.sec = null; }
    else if (is === 'yay') return d.yay();
    hepsi();
  }
  // Bölümün kendi alanları formun genel dinleyicilerine düşmez
  form.addEventListener('change', e => {
    const t = e.target; if (!t.closest('.yk-blok')) return; e.stopImmediatePropagation(); const a = d.al(), i = cizer.sec, l = liste();
    if (t.id === 'yk-birlik') return islem('birlik', t.checked); if (t.type !== 'number' || !l[i]) return;
    const v = t.value * 10; if (t.value === '' || !Number.isFinite(v)) return hepsi(); d.kaydet(); t.id === 'yk-yer' ? tasi(i, (v - a.alt) / (a.ust - a.alt), l[i].r) : tasi(i, l[i].u, v / a.derin); hepsi(); form.querySelector('#' + t.id)?.focus({ preventScroll: true });
  }, true);
  form.addEventListener('input', e => { if (e.target.closest('.yk-blok')) e.stopImmediatePropagation(); }, true);
  form.addEventListener('click', e => {
    const b = e.target.closest('.yk-blok button'); if (!b) return; e.stopImmediatePropagation(); const { yk: v, ykYan, ykIs } = b.dataset;
    if (v) islem('bicim', v); else if (ykYan) { yan = ykYan; cizer.sec = null; d.hepsi(); } else islem(ykIs);
    form.querySelector(v ? `[data-yk="${v}"]` : ykYan ? `[data-yk-yan="${ykYan}"]` : `[data-yk-is="${ykIs}"]:not([disabled])`)?.focus({ preventScroll: true }); if (!form.contains(document.activeElement)) form.querySelector('.yk-blok summary')?.focus({ preventScroll: true });
  }, true);
  form.addEventListener('toggle', e => { if (e.target.classList?.contains('yk-blok')) { acik = e.target.open; e.stopImmediatePropagation(); } }, true);

  function html() {
    const a = d.al(); if (!a || a.olmaz && !a.hedef.yanKavis) return ''; const k = a.hedef.yanKavis, b = a.bilgi, engel = b?.engel || [];
    const bas = `<details class="yk-blok" ${acik ? 'open' : ''}><summary>Yan panel kavisi: ${k ? kavisAdi(k) : 'düz'}${engel.length ? ', uygulanmıyor' : ''}</summary>`, duz = '<button type="button" class="btn bos" data-yk-is="duz">Yan paneli düz yap</button>';
    if (a.olmaz) return `${bas}<p class="not">${a.olmaz} Seçiminiz saklanıyor, paneller düz hesaplandı.</p>${duz}</details>`;
    const e = egri(), ad = egriAdi(e), ac = !egriDuz(e), iki = !ayriMi(); if (!e[cizer.sec]) cizer.sec = ac ? 1 : null; const i = cizer.sec, uc = i === 0 || i === e.length - 1;
    const oneri = engel.length ? kavisUydur(k, b) : null, dar = ac && Math.min(...egriCizgi(e, a.derin).map(q => q[1]));
    return `${bas}<p class="soluk kucuk">Yan panelin ön kenarı yükseklik boyunca içeri girer. Raflar, bölmeler ve tablalar kenara uyar.</p>
      <label class="onay"><input type="checkbox" id="yk-birlik" ${iki ? 'checked' : ''}><span>İki yan aynı olsun</span></label>
      ${iki ? '' : `<div class="ikili2" role="group" aria-label="Ayarlanan yan">${Object.entries(YAN).map(([v, t]) => `<button type="button" class="btn bos" data-yk-yan="${v}" aria-pressed="${v === yan}">${t}</button>`).join('')}</div>`}
      <div class="yk-bicim" role="group" aria-label="Kavis biçimi">${Object.entries(BICIM).map(([v, q]) => `<button type="button" data-yk="${v}" aria-pressed="${v === ad}">${resimcik(v === 'ozel' && ad === 'ozel' ? e : q.egri)}<span>${q.ad}</span></button>`).join('')}</div>
      ${engel.length ? `<div class="not kotu" role="status"><p>Kavis şu an uygulanmıyor, paneller düz hesaplandı. Seçiminiz saklanıyor.</p>${engel.slice(0, 3).map(q => `<p>${engelYazi(q, b.yer)}</p>`).join('')}${oneri ? '' : '<p>Bu bölümler bütün yüksekliği kaplıyor, kavise yer kalmıyor. Kavis istediğiniz yükseklikte kapağı ya da çekmeceyi açık rafa çevirin.</p>'}</div><div class="ikili2">${oneri ? '<button type="button" class="btn" data-yk-is="uydur">Kavisi bunlara uydur</button>' : ''}${duz}</div>` : ''}
      ${ac ? `<svg id="f-yanciz" viewBox="0 0 ${W} ${H}" role="group" aria-label="Yan panelin ön kenarı">${resim()}</svg>
      <div class="ikili2"><button type="button" class="btn bos" data-yk-is="ekle" ${e.length >= KAVIS.nokta ? 'disabled' : ''}>Nokta ekle</button><button type="button" class="btn bos" data-yk-is="sil" ${uc ? 'disabled' : ''}>Noktayı sil</button></div>
      <div class="yk-sayi"><label for="yk-yer">${i + 1}. noktanın yerden yüksekliği (cm)<input type="number" id="yk-yer" inputmode="decimal" step="0.5" value="${Math.round(a.alt + e[i][0] * (a.ust - a.alt)) / 10}" ${uc ? 'disabled' : ''}></label><label for="yk-der">Derinliği (cm)<input type="number" id="yk-der" inputmode="decimal" step="0.5" value="${Math.round(Math.max(e[i][1] * a.derin, Math.min(a.derin, KAVIS.enaz))) / 10}"></label></div>
      ${tekNot ? `<p class="not" role="status">En az bir nokta dolabın ${cm(a.derin)} cm derinliğinde kalır. Dolabın tamamını sığlaştırmak için derinlik ölçüsünü değiştirin.</p>` : ''}
      <p class="soluk kucuk">En dar yer ${cm(Math.round(dar))} cm. Derinlik en az ${cm(KAVIS.enaz)} cm kalır, askı için ${cm(KAVIS.aski)} cm gerekir; bu iki sınır varsayımdır, yerinde ölçüde kesinleşir.${b?.ister?.length ? ' Çizimde taralı yükseklikler kapak, çekmece ya da askının istediği derinliktir.' : ''}${e[0][1] * a.derin < e.at(-1)[1] * a.derin - 50 ? ' Üstü altından derin olduğu için dolap duvara sabitlenir.' : ''}</p>` : ''}
      ${k && d.hepsine?.() ? `<button type="button" class="btn bos" data-yk-is="yay">${d.hepsine()}</button>` : ''}</details>`;
  }
  return { html, birak: () => { cizer.sec = null; tekNot = false; } };
}
