// "Ölçünüzle başlayın" ve "Yazarak başlayın" penceresi. Hesap istek.js'tedir; burada yalnız gösterilir ve seçilen tasarım d.sec ile açılır.
import { TIPLER, fiyat, tl, cm, olcu } from './mobilya.js';
import { onResim } from './resim.js';
import { istekten, uyanlar, cumleCoz } from './istek.js';

const kac = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TAVAN = 40; // varsayım: duvardan alınan boyda tavanla bırakılan pay (mm), rehberdeki 3-5 cm
const ORNEK = ['150 cm beyaz masa, sağda çekmece', '2 metre 40 boyunda ceviz gardırop, 3 çekmeceli', '90x200x35 kitaplık, 5 raflı'];
const ALAN = [['g', 'En'], ['y', 'Boy'], ['d', 'Derinlik']];
let son = { g: '', y: '', d: '', yazi: '' }; // pencere kapanıp açılınca yazılanlar durur; sayfa yenilenince silinir

// d: { p (açık tasarım), sec(tasarım, ad) }. kip: 'olcu' ya da 'yaz'
export function baslaAc(kok, d, kip = 'olcu') {
  kok.querySelector('.basla-pencere')?.remove();
  const dl = document.createElement('dialog'), $ = s => dl.querySelector(s), D = d.p.duvar; let ek = null, liste = [], sonuc = null; // ek: cümleden gelen, listeye taşınan istekler
  dl.className = 'basla-pencere'; dl.setAttribute('aria-labelledby', 'basla-bas');
  dl.innerHTML = `<div class="tamam"><div class="dl-bas"><h2 id="basla-bas" tabindex="-1"></h2><button type="button" class="btn bos" data-kapat>Kapat</button></div>
  <div class="ikili" role="group" aria-label="Başlama yolu"><button type="button" data-kip="olcu">Ölçüyle</button><button type="button" data-kip="yaz">Yazarak</button></div>
  <form novalidate data-bolum="olcu"><p>En yeter. Boş bıraktığınız boy ve derinlikte modelin kendi ölçüsü kullanılır.</p>
    <div class="basla-uclu">${ALAN.map(([a, ad]) => `<div class="alan"><label for="b-${a}">${ad} (cm)</label><input id="b-${a}" inputmode="decimal" autocomplete="off" maxlength="7" value="${kac(son[a])}" aria-describedby="b-hata"></div>`).join('')}</div>
    ${D ? `<button type="button" class="metin" data-duvar>Duvarımın ölçüsünü yaz: ${cm(D.en)} × ${cm(D.boy - TAVAN)} cm</button>` : ''}
    <p class="hata" id="b-hata" role="alert"></p><div class="basla-ek" hidden></div><button class="btn">Uyan modelleri göster</button></form>
  <form novalidate data-bolum="yaz"><div class="alan"><label for="b-yazi">Nasıl bir mobilya istiyorsunuz?</label><textarea id="b-yazi" rows="2" maxlength="300" placeholder="Örneğin: ${ORNEK[0]}" aria-describedby="b-yazi-ne">${kac(son.yazi)}</textarea></div>
    <p class="soluk kucuk" id="b-yazi-ne">Türü, ölçüyü, rengi, çekmece, raf ve kapak sayısını yazın. Yazdığınız bu cihazda çözülür, bir yere gönderilmez.</p>
    <div class="basla-ornek" role="group" aria-label="Örnek cümleler">${ORNEK.map(o => `<button type="button" data-ornek>${o}</button>`).join('')}</div>
    <button class="btn">Ne anlaşıldığını göster</button></form>
  <div class="basla-sonuc" role="status" tabindex="-1"></div></div>`;
  const kapat = () => { dl.close(); dl.remove(); }, sonucEl = $('.basla-sonuc'), goster = h => { sonucEl.innerHTML = h; };
  const gor = () => sonucEl.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  function kipSec(k) { kip = k; $('#basla-bas').textContent = k === 'olcu' ? 'Ölçünüzle başlayın' : 'Yazarak başlayın'; dl.querySelectorAll('[data-kip]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kip === k)); dl.querySelectorAll('[data-bolum]').forEach(f => { f.hidden = f.dataset.bolum !== k; }); goster(''); }
  function ekYaz() { const e = $('.basla-ek'); e.hidden = !ek; e.innerHTML = ek ? `<p class="not">Yazdıklarınız listeye uygulanır: ${kac(ek.yazi)}. <button type="button" class="metin" data-ek-sil>Bunları çıkar</button></p>` : ''; }

  // --- Ölçüyle ---
  function oku() { // kutulardaki ölçü (mm) ya da null
    const q = {}; let hata = ''; for (const [a, ad] of ALAN) { const e = $('#b-' + a), m = e.value.trim().replace(/\s*cm$/i, '').replace(',', '.'), v = Number(m), bozuk = m !== '' && !(Number.isFinite(v) && v > 0 && v <= 2000); son[a] = e.value; e.toggleAttribute('aria-invalid', bozuk); if (bozuk) hata ||= `${ad} için santimetre olarak bir sayı yazın; örneğin 150.`; else if (m) q[a] = Math.round(v * 10); }
    if (!hata && !ek && q.g === undefined) { hata = 'Önce eni yazın.'; $('#b-g').setAttribute('aria-invalid', ''); } $('#b-hata').textContent = hata; if (hata) { $('[aria-invalid]')?.focus(); return null; } return q;
  }
  function listele() {
    const q = oku(); if (!q) return goster(''); const r = uyanlar(q, ek?.istek); liste = r.uyan; const eksik = ALAN.filter(([a]) => q[a] === undefined).map(z => z[1].toLocaleLowerCase('tr'));
    goster(`<h3>${liste.length ? `${liste.length} model bu ölçüye uyuyor` : 'Bu ölçüye uyan hazır model yok'}</h3>${liste.length ? `${eksik.length ? `<p class="soluk kucuk">Yazmadığınız ${eksik.join(' ve ')} modelin kendi ölçüsüdür.</p>` : ''}<ul class="basla-liste">${liste.map((u, i) => `<li><button type="button" data-sec="${i}"><span class="basla-resim">${onResim(u.p)}</span><b>${u.ad}</b><span>${olcu(u.p)}</span><strong>${tl(u.fiyat)}</strong>${u.yapilamayan.length ? `<small>${kac(u.yapilamayan.join(' '))}</small>` : ''}</button></li>`).join('')}</ul>` : '<p>Ölçüyü değiştirin ya da <a href="#serbest" data-serbest>Serbest tasarım</a>da şekli kendiniz çizin.</p>'}
      ${r.uymayan.length ? `<details class="basla-uymaz"${liste.length ? '' : ' open'}><summary>Uymayan ${r.uymayan.length} model ve nedeni</summary><ul>${r.uymayan.map(u => `<li><b>${u.ad}:</b> ${kac(u.neden.join('; '))}.</li>`).join('')}</ul></details>` : ''}`); gor();
  }

  // --- Yazarak ---
  function coz() {
    const yazi = $('#b-yazi').value; son.yazi = yazi; if (!yazi.trim()) { goster('<p class="not dikkat">Önce bir cümle yazın ya da örneklerden birine dokunun.</p>'); $('#b-yazi').focus(); return; }
    const r = cumleCoz(yazi), t = r.istek.tur ? istekten(r.istek) : null; sonuc = t?.p ? { p: t.p } : r;
    const maddeler = (l, f) => `<ul>${l.map(f).join('')}</ul>`;
    goster(`${r.anlasilan.length ? `<section><h3>Anladıklarım</h3><dl class="basla-anla">${r.anlasilan.map(q => `<div><dt>${kac(q.ad)}</dt><dd>${kac(q.deger)}${q.not ? `<small>${kac(q.not)}.</small>` : ''}</dd></div>`).join('')}</dl></section>` : ''}
      ${r.anlasilmayan.length ? `<section class="basla-eksik"><h3>Anlayamadıklarım</h3>${maddeler(r.anlasilmayan, q => `<li>“${kac(q.metin)}”${q.neden ? `<small>${kac(q.neden)}</small>` : ''}</li>`)}</section>` : ''}
      ${t?.yapilamayan.length ? `<section class="basla-eksik"><h3>Yapılamayanlar</h3>${maddeler(t.yapilamayan, q => `<li>${kac(q)}</li>`)}</section>` : ''}
      ${t?.p ? `<div class="basla-onay"><span class="basla-resim">${onResim(t.p)}</span><div><b>${TIPLER[t.p.tip].ad}</b><span>${olcu(t.p)}</span><strong>${tl(fiyat(t.p).toplam)}</strong><p class="soluk kucuk">Yazmadıklarınız modelin hazır hâlinden geldi; hepsini sonra değiştirebilirsiniz.</p></div></div><button type="button" class="btn" data-ac>Bu tasarımı aç</button>`
        : r.anlasilan.length ? '<p class="not">Hangi mobilya olduğunu yazmadınız. Yazdıklarınıza uyan modellerden seçebilirsiniz.</p><button type="button" class="btn" data-uyan>Uyan modelleri göster</button>' : '<p class="not">Mobilyanın türünü ve ölçüsünü yazmayı deneyin; örneğin “120 cm meşe konsol”.</p>'}`); gor();
  }

  const sec = p => { kapat(); d.sec(p); };
  dl.addEventListener('submit', e => { e.preventDefault(); kip === 'olcu' ? listele() : coz(); });
  dl.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'b-yazi') { e.preventDefault(); coz(); } });
  dl.addEventListener('input', e => { if (e.target.id === 'b-yazi') son.yazi = e.target.value; if (sonucEl.firstChild) goster(''); }); // yazı değişince eski sonuç kalmaz
  dl.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return; const q = b.dataset;
    if ('kapat' in q || 'serbest' in q) kapat(); else if (q.kip) { if (q.kip !== kip) { ek = null; ekYaz(); kipSec(q.kip); } }
    else if (q.sec) sec(liste[+q.sec].p); else if ('ac' in q) sec(sonuc.p);
    else if ('ornek' in q) { $('#b-yazi').value = b.textContent; coz(); }
    else if ('duvar' in q) { $('#b-g').value = cm(D.en).replace(/\./g, ''); $('#b-y').value = cm(D.boy - TAVAN).replace(/\./g, ''); listele(); }
    else if ('ekSil' in q) { ek = null; ekYaz(); oku() ? listele() : goster(''); $('#b-g').focus(); }
    else if ('uyan' in q) { // tür yazılmamış: ölçü ve öbür istekler listeye taşınır
      const r = sonuc, { g, y, d: der, ...kalan } = r.istek; for (const [a, v] of [['g', g], ['y', y], ['d', der]]) $('#b-' + a).value = v === undefined ? '' : cm(v).replace(/\./g, '');
      kipSec('olcu'); ek = Object.keys(kalan).length ? { istek: kalan, yazi: r.anlasilan.filter(z => !['Genişlik', 'Yükseklik', 'Derinlik', 'Ölçü sırası'].includes(z.ad)).map(z => `${z.ad.toLocaleLowerCase('tr')}: ${z.deger}`).join(', ') } : g === undefined ? { istek: {}, yazi: 'en yazılmadı' } : null; ekYaz(); listele(); $('#basla-bas').focus({ preventScroll: true });
    }
  });
  dl.addEventListener('close', () => dl.remove()); // Esc ile kapanış
  kok.append(dl); kipSec(kip); dl.showModal(); (matchMedia('(pointer:fine)').matches ? $(kip === 'olcu' ? '#b-g' : '#b-yazi') : $('#basla-bas')).focus(); dl.scrollTop = 0; // telefonda klavye kendiliğinden açılmaz
}
