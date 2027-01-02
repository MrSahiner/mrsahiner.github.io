// Duvarın önden çizimi (SVG) ve duvar bilgisinin metin özetleri. Ölçüler mm, yazılar cm. Hesap duvar.js'tedir.
import { kur, cm, tipAdi } from './mobilya.js';
import { onResim } from './resim.js';
import { ACIKLIK, KANAT, acikAd, duvarHesap } from './duvar.js';
import { duvarGor } from './kose.js';

const c = v => cm(Math.round(v)), y = v => Math.round(v * 10) / 10, kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let resim = ['', '']; // son önden görünüş: duvar değişirken mobilya yeniden çizilmez
const mobilya = p => { const { duvar, _kk, ...q } = p, a = JSON.stringify(_kk ? [q, _kk.parcalar.map(s => [s.b, s.p])] : q); if (resim[0] !== a) resim = [a, _kk ? `<svg viewBox="${-p.g / 2 - 4} ${-p.y - 4} ${p.g + 8} ${p.y + 8}" aria-hidden="true">${onResim(p, _kk)}</svg>` : onResim(p)]; return resim[1].replace('<svg ', `<svg x="${y(duvar.x - 4)}" y="${y(-p.y - 4)}" width="${y(p.g + 8)}" height="${y(p.y + 8)}" `); };
// o.sec: seçili öge ('m' ya da açıklık kimliği), o.tut: sürüklenen alanlar çizilsin, h: hazır hesap
export function duvarSvg(p, h = duvarHesap(p), o = {}) {
  if (p.kosede) [p] = duvarGor(p);
  const D = p.duvar, sol = Math.min(0, D.x), sag = Math.max(D.en, D.x + p.g), tepe = Math.max(D.boy, p.y), f = 12.5 * Math.max((sag - sol) / 320, tepe / 250), e = f / 12.5, P = 10 * e, alt = 3.4 * f;
  const yazi = (x, yy, t, a = 'middle') => `<text x="${y(x)}" y="${y(yy)}" text-anchor="${a}" font-size="${y(f)}" fill="currentColor">${t}</text>`, cizgi = (a, b, u, v) => `<path d="M${y(a)} ${y(b)}L${y(u)} ${y(v)}"/>`;
  const ok = (a, b, yy) => b - a > 1 ? cizgi(a, yy, b, yy) + [a, b].map(x => cizgi(x, yy - 4 * e, x, yy + 4 * e)).join('') : '';
  const acik = D.acik.map(a => { const u = { x: a.x, y: -a.y - a.h }, m = u.y + a.h / 2, k = a.yon === 'sol' ? [a.x, a.x + a.g] : a.yon === 'sag' ? [a.x + a.g, a.x] : null;
    return `<g class="duvar-${a.t}"><rect x="${a.x}" y="${u.y}" width="${a.g}" height="${a.h}" fill="${a.t === 'pencere' ? '#9cc3dd' : a.t === 'priz' ? '#d19e2e' : 'currentColor'}" fill-opacity="${a.t === 'kapi' ? 0.1 : a.t === 'priz' ? 0.9 : 0.4}"/>${a.t === 'pencere' ? cizgi(a.x + a.g / 2, u.y, a.x + a.g / 2, u.y + a.h) : ''}${k ? `<path stroke-dasharray="${y(4 * e)} ${y(3 * e)}" d="M${k[0]} ${u.y}L${k[1]} ${y(m)}L${k[0]} ${u.y + a.h}"/>` : ''}</g>`; }).join('');
  const on = D.acik.map(a => h.acik.find(q => q.id === a.id).oran ? `<rect x="${a.x}" y="${-a.y - a.h}" width="${a.g}" height="${a.h}" fill="none" stroke="#d9331f" stroke-width="${y(2 * e)}" stroke-dasharray="${y(5 * e)} ${y(3 * e)}"/>` : '').join('');
  const ad = D.acik.filter(a => a.t !== 'priz' && a.g > 3.6 * f).map(a => `<g class="duvar-ad">${yazi(a.x + a.g / 2, -a.y - a.h + 1.3 * f, acikAd(D, a))}</g>`).join('');
  const bos = [h.sol > 1 ? ok(0, D.x, f) : '', h.sag > 1 ? ok(D.x + p.g, D.en, f) : ''].join(''), by = [h.sol > 1 ? yazi(Math.max(h.sol / 2, 1.2 * f), 2.3 * f, c(h.sol)) : '', h.sag > 1 ? yazi(Math.min(D.en - h.sag / 2, D.en - 1.2 * f), 2.3 * f, c(h.sag)) : ''].join('');
  const ux = D.x + p.g / 2, us = h.ust > 1 ? cizgi(ux, -p.y, ux, -D.boy) : '', uy = h.ust > 1 ? yazi(ux + 0.4 * f, h.ust > 1.5 * f ? -p.y - h.ust / 2 + 0.35 * f : -D.boy - 0.3 * f, c(h.ust), 'start') : '';
  const orta = h.sol > 3 * f || h.sag > 3 * f || h.sol <= 1 && h.sag <= 1 ? yazi(Math.min(Math.max(ux, 2 * f), D.en - 2 * f), 2.3 * f, `<tspan font-weight="700">${c(p.g)}</tspan>`) : '';
  const s = D.supurgelik ? `<rect x="0" y="${-D.supurgelik.h}" width="${D.en}" height="${D.supurgelik.h}" fill="currentColor" fill-opacity=".16"/>` : '';
  return `<svg class="duvar-svg" viewBox="${y(sol - P)} ${y(-tepe - 1.5 * f)} ${y(sag - sol + 2 * P)} ${y(tepe + 1.5 * f + alt - 0.6 * f)}" role="${o.tut ? 'group' : 'img'}" aria-label="Duvarın önden çizimi, ${c(D.en)} × ${c(D.boy)} santimetre">
  <g fill="none" stroke="currentColor" stroke-width="${y(1.2 * e)}"><rect x="0" y="${-D.boy}" width="${D.en}" height="${D.boy}" fill="currentColor" fill-opacity=".05"/>${s}${acik}</g>${mobilya(p)}<g fill="none" stroke="currentColor" stroke-width="${y(1.2 * e)}">${on}${bos}${us}</g>${by}${orta}${uy}${ad}${o.tut ? tutamaklar(p, h, o.sec, e) : ''}</svg>`;
}
// Sürüklenen alanlar: küçük olan üstte, en az 44 px. Klavyede kaydırıcı gibi okunur
function tutamaklar(p, h, sec, e) {
  const D = p.duvar, az = 46 * e, l = [{ id: 'm', ad: tipAdi(p), x: D.x, y: 0, g: p.g, h: p.y }, ...D.acik.map(a => ({ ...a, ad: acikAd(D, a) }))].slice(p._kk ? 1 : 0).sort((a, b) => b.g * b.h - a.g * a.h);
  return l.map(a => { const g = Math.max(a.g, az), b = Math.max(a.h, az), alt = Math.max(0, a.y + a.h / 2 - b / 2), s = [Math.min(0, D.en - a.g), Math.max(0, D.en - a.g)], dik = a.t === 'pencere' || a.t === 'priz';
    return `<g class="duvar-tut${sec === a.id ? ' sec' : ''}${dik ? ' dik' : ''}" id="dv-o-${a.id}" data-dv="${a.id}" tabindex="0" role="slider" aria-label="${kac(a.ad)}, soldan uzaklık, santimetre. Sağ ve sol ok taşır${dik ? ', yukarı ve aşağı ok yüksekliğini değiştirir' : ''}" aria-valuemin="${y(s[0] / 10)}" aria-valuemax="${y(s[1] / 10)}" aria-valuenow="${y(a.x / 10)}" aria-valuetext="soldan ${c(a.x)} santimetre${dik ? `, yerden ${c(a.y)} santimetre` : ''}"><rect class="duvar-alan" x="${y(a.x + a.g / 2 - g / 2)}" y="${y(-alt - b)}" width="${y(g)}" height="${y(b)}"/><rect class="duvar-cerceve" x="${y(a.x)}" y="${y(-a.y - a.h)}" width="${y(a.g)}" height="${y(a.h)}" stroke-width="${y(2.5 * e)}"/></g>`; }).join('');
}

// --- Metin özetleri ---
const bosluk = v => v < -0.5 ? `${c(-v)} cm taşıyor` : `${c(v)} cm`;
export const DOGRULA = 'Duvar ölçüleri müşterinin beyanıdır; yerinde ölçüde doğrulanır.';
export const duvarSatirlari = (p, h = duvarHesap(p)) => { const ks = p.kosede; if (ks) [p] = duvarGor(p); const D = p.duvar; return [...(ks ? [['Kapsam', 'Yalnız arka duvar (1. kol). Yan duvarın ölçüsü girilmez, yerinde alınır']] : []), ['Duvar', `${c(D.en)} × ${c(D.boy)} cm (en × tavan)`], ['Süpürgelik', D.supurgelik ? `yükseklik ${c(D.supurgelik.h)} cm, çıkıntı ${c(D.supurgelik.d)} cm` : 'Belirtilmedi'], ['Mobilyanın yeri', `sol kenarı duvarın solundan ${c(D.x)} cm`], ['Boşluklar', `sol ${bosluk(h.sol)}, sağ ${bosluk(h.sag)}, üst ${bosluk(h.ust)}${h.alt > 1 ? `, alt ${c(h.alt)} cm` : ''}`]]; };
const durum = (a, r) => [r.oran ? `%${Math.max(1, Math.round(r.oran * 100))} kapanıyor` : 'Açık', r.aci !== undefined && `en çok ${Math.floor(r.aci)}° açılır`].filter(Boolean).join(', ');
// İş emri ve panel. tablo, tanim: isemri.js yardımcıları; b: başlık düzeyi
export function duvarBolumu(p, { tablo, tanim }, b = 'h3') {
  const h = duvarHesap(p); if (!h) return ''; const D = p.duvar;
  return `<section class="duvar-ozet"><${b}>Duvar ve yerleşim</${b}><div class="duvar-kucuk">${duvarSvg(p, h)}</div>${tanim(duvarSatirlari(p, h))}
  ${h.moduller ? tablo('Modüllerin duvardaki yeri', ['Modül', 'Soldan (mm)', 'Sağda kalan', 'Yerden', 'Üstünde kalan'], h.moduller.map((m, i) => [i + 1, ...[m.sol, m.sag, m.alt, m.ust].map(Math.round)])) : ''}
  ${D.acik.length ? tablo('Duvar açıklıkları', ['Açıklık', 'Soldan (mm)', 'Yerden', 'En', 'Boy', 'Kanat', 'Durum'], D.acik.map(a => [acikAd(D, a), a.x, a.y, a.g, a.h, a.t === 'kapi' ? KANAT[a.yon] || 'Belirtilmedi' : '', durum(a, h.acik.find(q => q.id === a.id))])) : '<p class="kucuk">Kapı, pencere ya da priz belirtilmedi.</p>'}
  ${[...h.uyari, ...h.bilgi].map(t => `<p class="kucuk">${kac(t)}</p>`).join('')}<p class="kucuk"><b>${DOGRULA}</b></p></section>`;
}
// Müşterinin çıktısı ve onayı için kısa özet
export function duvarKisa(p) {
  const h = duvarHesap(p); if (!h) return ''; const D = p.duvar, n = Object.keys(ACIKLIK).map(t => [D.acik.filter(a => a.t === t).length, ACIKLIK[t].ad.toLocaleLowerCase('tr')]).filter(q => q[0]).map(q => q.join(' ')).join(', ');
  return `Duvar ${c(D.en)} × ${c(D.boy)} cm. Boşluklar: sol ${bosluk(h.sol)}, sağ ${bosluk(h.sag)}, üst ${bosluk(h.ust)}.${n ? ` Duvarda ${n} var.` : ''}${h.uyari.length ? ' ' + kac(h.uyari.join(' ')) : ''} Yerinde ölçüde doğrulanır.`;
}
