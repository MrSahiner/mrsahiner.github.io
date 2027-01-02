// Türkçe cümleyi kurallarla tasarım isteğine çevirir. Sunucu ve dış servis yoktur, sayfaya dokunmaz.
// Dönen: { istek, anlasilan: [{ ad, deger, not }], anlasilmayan: [{ metin, neden }] }. Bağlaç, rica ve oda adı (DOLGU) dışında tanınmayan hiçbir söz sessizce atılmaz.
// Yol: sözler ayrılır, sayı ve ölçüler birleştirilir, tanınan her söz "alındı" diye işaretlenir; işaretsiz kalanlar anlaşılmayandır.
import { TIPLER, KAPAKLAR, ACILIM, cm } from './mobilya.js';
import { MALZEME } from './ayar.js';
import { KULP } from './kulp.js';

export const CUMLE_SINIR = 300;
const KATLA = { ı: 'i', ş: 's', ç: 'c', ğ: 'g', ü: 'u', ö: 'o', â: 'a', î: 'i', û: 'u' };
const sade = s => s.toLocaleLowerCase('tr').normalize('NFC').replace(/[ışçğüöâîû]/g, c => KATLA[c]).replace(/\p{M}/gu, '');

// --- Sayılar ---
const BIR = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 }, ON = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
const SAYI_SOZ = new RegExp(`^(?:${[...Object.keys(ON), ...Object.keys(BIR), 'yuz', 'bin'].sort((a, b) => b.length - a.length).join('|')})`);
function sozBol(f) { const l = []; let s = f; while (s) { const m = SAYI_SOZ.exec(s); if (!m) return null; l.push(m[0]); s = s.slice(m[0].length); } return l.length ? l : null; } // "yüzelli" de ayrılır
// Basamak sırasına uyan en uzun sayı: yüz elli, iki yüz kırk. "iki kırk" ayrı döner (2 m 40)
function sayiOku(l) {
  let t = 0, son = 1e9, i = 0;
  for (; i < l.length; i++) {
    const s = l[i]; if (s === 'bin' || s === 'yuz') { const k = s === 'bin' ? 1000 : 100, a = t % k; if (son <= k && a === t && t > 9 || son < 10 && t % 10 === 0) break; if (a && a < 10) t += a * k - a; else if (!a && son > k) t += k; else break; son = k; } else { const v = ON[s] || BIR[s], b = v >= 10 ? 10 : 1; if (b >= son) break; t += v; son = b; }
  }
  return [t, i];
}
const rakam = s => { const l = s.split(/[.,]/); if (l.length > 2 || l.length === 2 && l[1].length === 3 && s.includes('.') && l[0] !== '0') return +l.join(''); return +l.join('.'); }; // 1.200 bin iki yüzdür, 1.20 bir virgül ikidir

function sozler(metin) {
  const l = []; for (const m of metin.matchAll(/\d+(?:[.,]\d+)*|[\p{L}\p{M}]+|[^\s]/gu)) {
    const ham = m[0], f = sade(ham), sayi = /^\d/.test(ham); l.push({ f: /^[×✕✖*]$/.test(ham) ? 'x' : f, ham, a: m.index, b: m.index + ham.length, ...(sayi && { v: rakam(ham), kesir: /[.,]/.test(ham) && rakam(ham) % 1 !== 0 }), im: !sayi && !/\p{L}/u.test(ham) && !/^[×✕✖*]$/.test(ham) });
  }
  // Yazıyla sayılar tek söze iner. "ön" sayı değildir
  const s = []; for (let i = 0; i < l.length;) {
    const q = []; let j = i, carpi = null; while (l[j] && l[j].v === undefined && !/ö/i.test(l[j].ham.normalize('NFC').slice(0, l[j].f.startsWith('dor') ? 0 : undefined))) { let b = sozBol(l[j].f); if (!b) { const m = /^(.+?)y?[ea]$/.exec(l[j].f), n = l[j + 1]; b = m && n && (n.v !== undefined || sozBol(n.f)) && sozBol(m[1]); if (b) { q.push(...b.map(z => [z, j])); carpi = { ...l[j], f: 'x', ham: '×', a: l[j].b }; j++; } break; } /* yüz seksene doksan: 180 × 90 */ q.push(...b.map(z => [z, j])); j++; }
    if (!q.length) { s.push(l[i++]); continue; }
    let u = 0; while (u < q.length) {
      const [v, n] = sayiOku(q.slice(u).map(z => z[0])); if (!n) break; const ilk = q[u][1], son = q[u + n - 1][1], e = { f: '#', soz: q.slice(u, u + n).map(z => z[0]).join(' '), ham: metin.slice(l[ilk].a, l[son].b), a: l[ilk].a, b: l[son].b, v };
      const once = s.at(-1); if (u && once?.soz && once.v < 10 && v >= 10 && v < 100 && !once.metreli) { once.v = once.v * 100 + v; once.metreli = true; once.b = e.b; once.ham = metin.slice(once.a, e.b); } else s.push(e); // bir seksen: 1 m 80
      u += n;
    }
    if (carpi) s.push(carpi);
    i = j;
  }
  return s;
}

// --- Sözlük ---
const BIRIM = [[/^(m|mt|metre|metreden|metreye|metrelik|metredir|metrede|metrenin)$/, 1000], [/^(cm|sm|santim|santimlik|santimetre|santimetrelik|santimde)$/, 10], [/^(mm|milim|milimetre|milimlik|milimetrelik)$/, 1]];
const birim = s => s && !s.im && BIRIM.find(q => q[0].test(s.f))?.[1];
const DEGIL = /^(yok|olmasin|olmadan|istemiyorum|istemiyoruz|istemem|degil|istemez)$/;
const DOLGU = new RegExp('^(bir|ve|ile|icin|de|da|ta|te|mi|mu|ya|lik|luk|li|lu|ise|istiyorum|istiyoruz|isterim|isteriz|istedigim|olsun|olan|olacak|olabilir|olarak|lazim|gerek|gerekiyor|var|varsa|bana|bize|benim|evime|oda|odama|odam|odasi|odasina|odami|odamiza|salon|salona|salonuma|salonum|cocuk|hol|hole|antre|antreye|yap|yapin|yapar|yaparmisiniz|misiniz|musunuz|miyiz|lutfen|tane|adet|adedi|sayisi|merhaba|selam|selamlar|renk|renkli|rengi|renginde|renkte|renkler|model|modeli|mobilya|boyut|boyutu|boyutlari|boyutlarinda|boyutunda|olcu|olcusu|olculeri|olculerinde|olcude|olcusunde|ebat|ebati|ebatlari|ebatinda|ebatlarinda|ariyorum|ihtiyacim|dusunuyorum|tasarla|tasarlayin|tasarlar|ciz|cizin|hazirla|duvar|duvara|duvarima|uzeri|yani|hem|ayrica|bolum|bolumu|bolumlu|borusu|toplamda|kisim|kismi|yeni|guzel|sade|sik)$');
const ETIKET = [['g', /^(en|eni|eninde|enli|enine|genislik|genisligi|genisliginde|genisligindeki|genislikte|genis)$/], ['L', /^(uzunluk|uzunlugu|uzunlugunda|uzunlukta|uzun)$/], ['y', /^(yukseklik|yuksekligi|yuksekliginde|yukseklikte|yuksek)$/], ['boy', /^(boy|boyu|boyunda|boylu|boyda|boyundaki|boyunun)$/], ['d', /^(derinlik|derinligi|derinliginde|derinlikte|derin)$/]];
const RENK = [ // [sözler, malzeme, not]
  [/^parlak beyaz$/, 'mdfBeyaz'], [/^kirik beyaz$/, 'beyaz'], [/^ada cayi$/, 'adacayi'], [/^gece mavisi$/, 'gece'], [/^kum beji$/, 'kum'], [/^duman grisi$/, 'duman'], [/^petrol yesili$/, 'petrol'], [/^antrasit gri$/, 'suntaAntrasit'], [/^acik mese$/, 'suntaMese', 'Açık meşe yalnız suntalamda var'],
  [/^mese$/, 'mese'], [/^ceviz$/, 'ceviz'], [/^kayin$/, 'kayin'], [/^beyaz$/, 'beyaz'], [/^adacayi$/, 'adacayi'], [/^gece$/, 'gece'], [/^kum$/, 'kum'], [/^duman$/, 'duman'], [/^kiremit$/, 'kiremit'], [/^petrol$/, 'petrol'], [/^antrasit$/, 'suntaAntrasit'], [/^vizon$/, 'mdfVizon'], [/^fume$/, 'mdfFume'],
  [/^(mavi|lacivert)$/, 'gece', 'Tek mavimiz bu'], [/^gri$/, 'duman', 'Griye en yakın renk'], [/^bej$/, 'kum', 'Tek bejimiz bu']];
const LEVHA = { suntalam: { beyaz: 'suntaBeyaz', mese: 'suntaMese', suntaMese: 'suntaMese', ceviz: 'suntaCeviz', suntaAntrasit: 'suntaAntrasit' }, mdf: { beyaz: 'mdfBeyaz', mdfBeyaz: 'mdfBeyaz', mdfVizon: 'mdfVizon', mdfFume: 'mdfFume' }, lake: { beyaz: 'beyaz', adacayi: 'adacayi', gece: 'gece', kum: 'kum', duman: 'duman', kiremit: 'kiremit', petrol: 'petrol' } };
const LEVHA_AD = { suntalam: 'suntalam', mdf: 'MDF lam', lake: 'lake' };
const TUR = [ // uzun söz önce
  ['calisma', /^(calisma|bilgisayar|ofis|ders|oyuncu) masa/], ['masa', /^(yemek|toplanti|mutfak) masa(?!j)/, 'yemek'], ['tv', /^(tv|televizyon) (unite|sehpa|dolab|dolap|konsol)/], ['ayakkabilik', /^ayakkabi (dolab|dolap)/], ['dolap', /^(elbise|giysi|kiyafet) (dolab|dolap)/],
  ['kitaplik', /^(kitapli[kg]|kutuphane)/], ['dolap', /^(gardi?ro[pb]|gardola[pb]|gardi?ola[pb])/], ['ayakkabilik', /^ayakkabili[kg]/], ['komodin', /^komodin/], ['vestiyer', /^(vestiyer|portmanto)/], ['konsol', /^konsol/], ['keson', /^keson/], ['tv', /^(tv|televizyon)$/], ['masa', /^masa(?!j|l)/], ['dolap', /^dola[pb](?!i?s)/, 'genel']];
const NEDEN = [
  [/\b(yuvarlak|oval|elips|ucgen|altigen)\b/, 'Bu şekil hazır modelde yok; “Serbest tasarım”da çizebilirsiniz.'], [/\bsiyah\b/, 'Siyah gövde rengimiz yok; en koyusu antrasit suntalam.'], [/\byesil/, 'İki yeşilimiz var: “adaçayı” ya da “petrol yeşili” yazın.'], [/\bkrem\b/, '“Kırık beyaz” ya da “kum beji” yazın.'], [/\bkahve/, '“Ceviz” yazabilirsiniz.'], [/\b(kirmizi|sari|pembe|mor|turuncu|bordo|altin|gumus|turkuaz)\b/, 'Bu renk listemizde yok.'],
  [/\b(sehpa|yatak|sandalye|koltuk|bank|ranza|kapi|tezgah)/, 'Bu mobilya hazır modellerde yok.'], [/\b(tl|lira|₺|butce|ucuz|fiyat)/, 'Fiyat sınırı okunmaz; fiyatı tasarımda görürsünüz.'], [/\bkisi/, 'Kişi sayısı ölçüye çevrilmez; ölçüyü yazın.'], [/\bgoz(lu)?\b/, 'Raf, çekmece ya da kapak sayısı yazın.'], [/\b(suntalam|sunta|mdf|lake)\b/, 'Bu malzemenin böyle bir rengi yok ya da rengi yazılmamış.'], [/\bayakli?\b/, 'Ayağın türünü yazın: metal, ahşap, baza, tekerlek.'], [/\bkulp/, 'Kulbun türünü yazın: çubuk, düğme, yay, halka, deri.'],
  [/\ben (az|cok|fazla)\b/, 'Aralık okunmaz; yazılan ölçü kullanıldı.'], [/^[\s#\d.,–-]+$/, 'Neyin sayısı ya da ölçüsü olduğu anlaşılmadı.']];
const SAYILAN = [['cekmece', /^cekmece/, 'Çekmece'], ['raf', /^raf(li|lar|lari|i|siz|larin)?$/, 'Raf'], ['kapak', /^(kapa[kg](?!a[nt])|kapi(li|lar|siz)?$)/, 'Kapak'], ['aski', /^aski(li|lar|lik|ligi|si|siz|lari|likli)?$/, 'Askı bölümü']];
const YAN = [['sag', /^sag(da|dan|i|a|inda|ina|daki)?$/], ['sol', /^sol(da|dan|u|a|unda|una|daki)?$/]], YAN_AD = { sag: 'sağda', sol: 'solda', iki: 'iki yanda' };
const KULP_SOZ = [[/^(siyah|cubuk|cubuklu)$/, 'siyah'], [/^(pirinc|dugme)$/, 'pirinc'], [/^(ince)$/, 'ince'], [/^yay$/, 'yay'], [/^halka$/, 'halka'], [/^kabuk$/, 'kabuk'], [/^deri$/, 'deri'], [/^ahsap$/, 'ahsap'], [/^oyuk$/, 'oyuk'], [/^boydan$/, 'boydan'], [/^gizli$/, 'gizli']];
const AYAK_SOZ = [[/^(metal|demir|celik)$/, 'metal'], [/^(ahsap|agac)$/, 'ahsap'], [/^(capraz|x)$/, 'capraz'], [/^(baza|bazali)$/, 'baza']], AYAK_AD = { baza: 'Baza', metal: 'Metal', ahsap: 'Ahşap', tekerlek: 'Tekerlekli', capraz: 'Çapraz', dort: 'Dört ayak' };
const STIL = [[/^ayna(li)?$/, 'ayna'], [/^buzlu( cam(li)?)?$/, 'camBuzlu'], [/^cam(li)?$/, 'camSeffaf'], [/^yivli$/, 'yivli'], [/^cerceveli$/, 'cerceve'], [/^dalga(li)?$/, 'dalga'], [/^baklava(li)?$/, 'baklava'], [/^duz$/, 'duz']];
const ACIL = [[/^(surgu(lu)?|surme(li)?)$/, 'surgu'], [/^katlan(ir|an|abilir)$/, 'katlanir'], [/^kepenk(li)?$/, 'kepenk']];

export function cumleCoz(ham) {
  const tam = String(ham ?? ''), metin = tam.slice(0, CUMLE_SINIR).replace(/(\d)\s?½/g, '$1,5').replace(/½/g, '0,5');
  const s = sozler(metin), istek = {}, anlasilan = [], anlasilmayan = [], ek = new Map(); // ek: sözün özel nedeni
  const al = (i, j = i + 1) => { for (let k = i; k < j; k++) if (s[k]) s[k].tamam = true; }, f = i => s[i] && !s[i].im ? s[i].f : '', yaz = (ad, deger, not = '') => anlasilan.push({ ad, deger, not });
  const bos = i => s[i] && !s[i].tamam, kesme = i => s[i] && /^['’‘`´]$/.test(s[i].ham), virgul = i => s[i] && /^[,;.!?\n]$/.test(s[i].ham), iki = (i, n = 2) => s.slice(i, i + n).map((q, k) => q.im || k && q.v !== undefined ? '\u0000' : q.f).join(' ');
  for (let i = 0; i < s.length; i++) if (s[i].im && (kesme(i) || virgul(i) || /^[:=()"“”]$/.test(s[i].ham))) s[i].tamam = true;

  // --- Ölçüler: [{ i, j, mm | n (birimsiz) }] ---
  const sayilanMi = i => SAYILAN.some(q => q[1].test(f(i))), olculer = [], ekAl = j => { if (kesme(j)) { const k = j + 1; if (/^(li[kn]?|lu[kn]?|de|da|ye|ya|e|a|te|ta|in|i)$/.test(f(k)) && !(/^(e|a|ye|ya)$/.test(f(k)) && s[k + 1]?.v !== undefined)) return k + 1; } return /^(lik|luk)$/.test(f(j)) ? j + 1 : j; };
  for (let i = 0; i < s.length; i++) {
    if (s[i].v === undefined) { if (/^yarim$/.test(f(i)) && birim(s[i + 1]) === 1000) { olculer.push({ i, j: ekAl(i + 2), mm: 500 }); i++; } else if (/^(aralik|-|–)$/.test(s[i].ham) && s[i + 1]?.v !== undefined && s[i - 1]?.v !== undefined && i) { s[i + 1].aralik = s[i - 1].aralik = true; } continue; }
    let j = i + 1, v = s[i].v; if (f(j) === 'bucuk') { v += 0.5; j++; }
    const b = birim(s[j]);
    if (s[i].metreli && (!b || b === 10)) { olculer.push({ i, j: ekAl(b ? j + 1 : j), mm: v * 10 }); continue; }
    if (!b) { olculer.push({ i, j: ekAl(j), n: v, yalin: j === i + 1, kesir: s[i].kesir, lik: ekAl(j) > j }); i = j - 1; continue; }
    let mm = v * b; j++;
    const q = s[j]; if (b === 1000 && q?.v !== undefined && q.v < 100 && q.v % 1 === 0 && f(j + 1) !== 'x' && !sayilanMi(j + 1) && !/^(tane|adet)$/.test(f(j + 1))) { // 2 metre 40 (cm)
      const u = birim(s[j + 1]), son = j + (u ? 2 : 1), top = mm + q.v * 10; if ((!u || u === 10) && !(ETIKET[4][1].test(f(son)) && top > 1100) && !(s[i].v % 1)) { mm = top; j = son; }
    }
    olculer.push({ i, j: ekAl(j), mm }); i = j - 1;
  }
  const basta = new Map(olculer.map(o => [o.i, o])), sonda = new Map(olculer.map(o => [o.j, o]));
  const mmYap = (o, kume = [o]) => { // birimsiz sayının birimi, birlikte yazıldığı sayılardan anlaşılır
    if (o.mm !== undefined) return o.mm; const en = Math.max(...kume.filter(q => q.n !== undefined).map(q => q.n)); const k = en > 400 ? 1 : en < 10 && kume.some(q => q.kesir) ? 1000 : 10; o.birimsiz = k; return o.n * k;
  };
  const kullan = o => { o.tamam = true; al(o.i, o.j); };

  // --- Tabla kalınlığı ve köşe yarıçapı ---
  for (const o of olculer) {
    if (o.mm !== undefined && /^(tabla|tablali|tablasi|kalinlik|kalinliginda|kalin)$/.test(f(o.j)) && o.mm <= 100) { istek.tabla = Math.round(o.mm); let j = o.j; while (/^(tabla|tablali|tablasi|kalin|kalinlik|kalinliginda|kalinligi)$/.test(f(j))) j++; kullan(o); al(o.i, j); yaz('Tabla kalınlığı', `${cm(o.mm)} cm`); }
    else if (/^(tabla|kalinlik|kalinligi)$/.test(f(o.i - 1)) && o.mm !== undefined && o.mm <= 100) { istek.tabla = Math.round(o.mm); al(/^tabla/.test(f(o.i - 2)) ? o.i - 2 : o.i - 1, o.i); kullan(o); yaz('Tabla kalınlığı', `${cm(o.mm)} cm`); }
  }
  for (let i = 0; i < s.length; i++) if (/^yuvarlak$/.test(f(i)) && /^kose(li|ler|leri)?$/.test(f(i + 1))) { const o = sonda.get(i); istek.koseYaricap = o?.mm !== undefined && !o.tamam && o.mm <= 400 ? Math.round(o.mm) : 60; if (o?.mm <= 400) kullan(o); al(i, i + 2); yaz('Köşe', `yuvarlak, ${cm(istek.koseYaricap)} cm`); }

  // --- Çekmece, raf, kapak, askı ---
  const nerede = [];
  for (let i = 0; i < s.length; i++) for (const [a, kural, ad] of SAYILAN) {
    if (!kural.test(f(i)) || s[i].tamam) continue; if (a === 'aski' && /^(deri)$/.test(f(i - 1))) continue;
    let n = true, b = i, j = i + 1, g = i - 1; while (/^(tane|adet)$/.test(f(g))) g--;
    let o = sonda.get(g + 1); if (o && o.n !== undefined && !o.tamam && o.i === g && !s[g].aralik && f(g - 1) !== 'x') { if (Number.isInteger(o.n)) { n = o.n; b = o.i; } else o = null; } else { o = null; if (/^(tek|cift)$/.test(f(g)) && !s[g].tamam) { n = f(g) === 'tek' ? 1 : 2; b = g; } }
    const altta = n === 6 && s[b].soz === 'alti' && s.some(q => /^ust(u|te|unde|ler)?$/.test(q.f)); if (altta) { n = true; ek.set(b, 'Çekmece ve kapağın alt ya da üst sırası “İç düzen” adımında seçilir.'); b = i; o = null; } // üstü çekmeceli, altı kapaklı
    if (/s[iu]z$/.test(f(i))) n = false; else if (DEGIL.test(f(j))) { n = false; j++; }
    else if (n === true) { let k = j; while (/^(sayisi|adedi)$/.test(f(k)) || s[k]?.ham === ':') k++; const q = basta.get(k); if (q && q.n !== undefined && !q.tamam && q.yalin && !q.kesir && q.n <= 20 && !sayilanMi(q.j) && f(q.j) !== 'x' && !ETIKET.some(e => e[1].test(f(q.j)))) { n = q.n; o = q; j = q.j; } }
    if (n === 0) n = false;
    if (istek[a] !== undefined && n !== true && istek[a] !== n && istek[a] !== true) { ek.set(i, `${ad} için iki ayrı sayı yazılmış; ilki kullanıldı.`); continue; }
    if (o) kullan(o); al(b, j); if (b < i) al(b, i);
    if (istek[a] === undefined || istek[a] === true) istek[a] = n; nerede.push({ a, i });
    if (n === 6 && s[b].soz === 'alti' && a === 'kapak') ek.set('alti', 1);
    break;
  }

  // --- Sağda, solda, iki yanda ---
  const YANLAR = /^(taraf|tarafta|tarafi|tarafinda|tarafina|yan|yanda|yani|yaninda|yanina|yanlarda|taraflarda|kenarda|kisimda|bolumde)$/;
  for (let i = 0; i < s.length; i++) {
    let yan = null, j = i + 1; if (s[i].tamam) continue;
    if (s[i].v === 2 && YANLAR.test(f(j))) { yan = 'iki'; j++; } else { yan = YAN.find(q => q[1].test(f(i)))?.[0]; if (!yan) continue; if (YANLAR.test(f(j))) j++; const k = f(j) === 've' ? j + 1 : j, y = YAN.find(q => q[1].test(f(k)))?.[0]; if (y && y !== yan) { yan = 'iki'; j = k + 1; if (YANLAR.test(f(j))) j++; } }
    const b = f(i - 1) === 'her' ? i - 1 : i;
    if (/^kose(li|de|si)?$/.test(f(j)) || f(j) === 'l') { istek.kose = yan; al(b, j); continue; } // sağ köşe
    let u = j, h = null; while (s[u] && !virgul(u) && !YAN.some(q => q[1].test(f(u))) && !h) { h = nerede.find(q => q.i === u) || (/^keson/.test(f(u)) ? { a: 'keson' } : null); u++; }
    for (u = b - 1; !h && s[u] && !virgul(u); u--) h = nerede.find(q => q.i === u && !istek.yan?.[q.a]) || (/^keson/.test(f(u)) ? { a: 'keson' } : null);
    if (!h || !['cekmece', 'raf', 'keson'].includes(h.a)) { ek.set(i, h ? 'Yeri yalnız çekmece, raf ve keson için seçilir; kapak ve askının yerini “İç düzen” adımında değiştirebilirsiniz.' : 'Neyin bu yanda olacağı anlaşılmadı.'); continue; }
    (istek.yan ??= {})[h.a] = yan; const m = olculer.find(q => q.i === i); if (m) m.tamam = true; al(b, j);
  }

  // --- Ayak, kulp, LED, kapak biçimi ---
  const birlikte = (a, v, i, j, ad, deger) => { if (istek[a] !== undefined) return false; istek[a] = v; al(i, j); yaz(ad, deger); return true; };
  for (let i = 0; i < s.length; i++) {
    if (s[i].tamam) continue; const w = f(i);
    if (/^(kulpsuz)$/.test(w)) birlikte('kulp', 'gizli', i, i + 1, 'Kulp', 'kulpsuz');
    else if (/^kulp(lu|u|lar|lari)?$/.test(w)) { const q = KULP_SOZ.find(q => q[0].test(f(i - 1))); if (DEGIL.test(f(i + 1))) birlikte('kulp', 'gizli', i, i + 2, 'Kulp', 'kulpsuz'); else if (q) birlikte('kulp', q[1], i - 1, i + 1, 'Kulp', KULP[q[1]].ad.toLocaleLowerCase('tr')); }
    else if (/^(teker|tekerli|tekerlek|tekerlekli)$/.test(w) && !DEGIL.test(f(i + 1))) birlikte('ayak', 'tekerlek', i, i + 1, 'Ayak', 'tekerlekli');
    else if (/^(bazali|baza)$/.test(w) && !DEGIL.test(f(i + 1))) birlikte('ayak', 'baza', i, i + 1, 'Ayak', 'baza');
    else if (/^ayaksiz$/.test(w)) birlikte('ayak', 'baza', i, i + 1, 'Ayak', 'baza (ayaksız)');
    else if (/^ayak(li|lar|lari)?$/.test(w) && !DEGIL.test(f(i + 1))) {
      let b = i - 1; if (/^(cerceve|cerceveli)$/.test(f(b))) b--; const q = AYAK_SOZ.find(q => q[0].test(f(b)));
      if (q) { if (/^(siyah)$/.test(f(b - 1))) b--; birlikte('ayak', q[1], b, i + 1, 'Ayak', AYAK_AD[q[1]].toLocaleLowerCase('tr')); } else if (s[b]?.v === 4 && !s[b].tamam) { const o = basta.get(b); if (o) o.tamam = true; birlikte('ayak', 'dort', b, i + 1, 'Ayak', 'dört ayak'); }
    }
    else if (/^metal$/.test(w) && /^cerceve(li)?$/.test(f(i + 1)) && !/^ayak/.test(f(i + 2))) birlikte('ayak', 'metal', i, i + 2, 'Ayak', 'metal');
    else if (/^(led|ledli|isikli|aydinlatma|aydinlatmali)$/.test(w)) {
      if (DEGIL.test(f(i + 1))) { al(i, i + 2); continue; } let b = i, j = i + 1; const t = /^(sicak|soguk)$/; if (t.test(f(b - 1))) { b--; if (f(b) === 'soguk') istek.isik = 'soguk'; } if (/^(isik|isikli|aydinlatma|aydinlatmali|serit)$/.test(f(j))) j++; birlikte('led', true, b, j, 'LED', istek.isik ? 'raf altında, soğuk ışık' : 'raf altında, sıcak ışık');
    }
    else {
      const ac = ACIL.find(q => q[0].test(w)), acik = /^(yukari|asagi)$/.test(w) && /^(acilan|acilir|kalkan)$/.test(f(i + 1)), cift = STIL.find(q => q[0].test(iki(i))), st = cift || STIL.find(q => q[0].test(w));
      if (DEGIL.test(f(i + 1))) continue;
      if (ac) birlikte('acilim', ac[1], i, i + 1, 'Kapak açılışı', ACILIM[ac[1]].toLocaleLowerCase('tr')); else if (acik) birlikte('acilim', w, i, i + 2, 'Kapak açılışı', ACILIM[w].toLocaleLowerCase('tr'));
      else if (st && !/^(raf|cekmece|tabla|masa)/.test(f(i + (cift ? 2 : 1))) && (st[1] !== 'duz' || /^kapa/.test(f(i + 1)))) birlikte('kapakStil', st[1], i, i + (cift ? 2 : 1), 'Kapak yüzeyi', KAPAKLAR[st[1]].toLocaleLowerCase('tr'));
    }
  }

  // --- Tür ---
  for (let i = 0; i < s.length; i++) if (f(i) === 'yatak' && /^oda/.test(f(i + 1))) al(i, i + 2);
  const turler = []; for (let i = 0; i < s.length; i++) for (const [t, k, ne] of TUR) { const cift = k.source.includes(' '), m = cift ? k.test(iki(i)) : k.test(f(i)); if (!m || s[i].tamam) continue; turler.push({ t, ne, i, j: i + (cift ? 2 : 1) }); i += cift ? 1 : 0; break; }
  const ozel = turler.filter(q => q.ne !== 'genel'), ana = (ozel.length ? ozel : turler).find(q => q.t !== 'keson') || turler[0]; let turNot = '';
  if (ana) {
    istek.tur = ana.t; al(ana.i, ana.j); if (ana.ne === 'genel') turNot = '“Dolap” gardırop olarak okundu';
    for (const q of turler) if (q !== ana) {
      if (q.t === ana.t || q.ne === 'genel' && ana.t !== 'masa' && ana.t !== 'calisma') al(q.i, q.j); else if (q.t === 'masa' && ana.t === 'calisma') al(q.i, q.j);
      else if (q.t === 'keson' && (ana.t === 'masa' || ana.t === 'calisma')) { const yok = /siz$/.test(f(q.i)) || DEGIL.test(f(q.j)); al(q.i, q.j + (DEGIL.test(f(q.j)) ? 1 : 0)); if (!yok && !istek.keson) { istek.keson = true; } for (const k of [q.i - 1, q.i - 2]) if (/^(altinda|altina|alti|tekerlekli)$/.test(s[k]?.soz || f(k))) { al(k); const o = basta.get(k); if (o) o.tamam = true; } }
      else ek.set(q.i, 'Bir seferde tek mobilya kurulur; ilk yazılan seçildi.');
    }
    if (istek.keson && istek.ayak === 'tekerlek') { delete istek.ayak; anlasilan.splice(anlasilan.findIndex(q => q.ad === 'Ayak'), 1); }
  }
  for (let i = 0; i < s.length; i++) if (bos(i) && /^(kose|koseli|l)$/.test(f(i))) {
    if (istek.tur === 'dolap' || istek.tur === 'kitaplik') { const yan = istek.kose; istek.kose = yan === 'sol' ? 'sol' : 'sag'; al(i); if (/^(seklinde|sekilli|tipi|bicimli|biciminde)$/.test(f(i + 1))) al(i + 1); yaz('Köşe', istek.kose === 'sol' ? 'sola döner' : 'sağa döner', yan ? '' : 'Yönü yazılmamış, sağ seçildi'); } else ek.set(i, 'Köşe yalnız gardırop ve kitaplıkta yapılır.');
  }
  if (istek.kose && !['dolap', 'kitaplik'].includes(istek.tur)) delete istek.kose;

  // --- Renk ---
  for (let i = 0; i < s.length; i++) {
    if (s[i].tamam) continue; let n = 2, r = RENK.find(q => q[0].test(iki(i))); if (!r) { n = 1; r = RENK.find(q => q[0].test(f(i))); } if (!r) continue;
    let j = i + n, m = r[1], not = r[2] || ''; while (/^(renk|renkli|rengi|desenli|parlak)$/.test(f(j))) j++;
    const lv = /^(suntalam|sunta)$/.test(f(j)) ? 'suntalam' : /^(mdf|mdflam)$/.test(f(j)) ? 'mdf' : f(j) === 'lake' ? 'lake' : ''; if (lv) { const y = LEVHA[lv][m]; if (y) { m = y; j++; if (lv === 'mdf' && f(j) === 'lam') j++; not = ''; } else ek.set(j, `${MALZEME[m].ad} rengi ${LEVHA_AD[lv]} olarak yok.`); }
    if (DEGIL.test(f(j))) { ek.set(i, 'İstenmeyen renk okunmaz; istediğiniz rengi yazın.'); i = j; continue; }
    let k = j; while (STIL.some(q => q[0].test(f(k))) || ACIL.some(q => q[0].test(f(k)))) k++;
    const kapak = /^(kapa[kg]|kapi(li|lar)?$|cekmece)/.test(f(k)) || /^(kapaklari|kapagi|kapilari|cekmeceleri|cekmecesi|onleri)$/.test(f(i - 1)), a = kapak ? 'kapakMalzeme' : istek.malzeme === undefined ? 'malzeme' : 'kapakMalzeme';
    if (istek[a] !== undefined) { if (istek[a] === m) al(i, j); else ek.set(i, 'İkiden çok renk yazılmış; ilk yazılanlar kullanıldı.'); continue; }
    istek[a] = m; al(i, j); if (/^govde/.test(f(j))) al(j); if (/^govde/.test(f(i - 1))) al(i - 1); yaz(a === 'malzeme' ? 'Renk' : 'Kapak rengi', MALZEME[m].ad, !kapak && a === 'kapakMalzeme' ? 'İkinci renk kapak ve çekmeceye verildi' : not); i = j - 1;
  }
  for (let i = 0; i < s.length; i++) if (bos(i) && /^(ahsap|agac)$/.test(f(i)) && (!istek.malzeme || ['mese', 'ceviz', 'kayin'].includes(istek.malzeme))) { al(i); if (!istek.malzeme) { istek.malzeme = 'mese'; yaz('Renk', MALZEME.mese.ad, 'Ağacı yazılmamış; ceviz ya da kayın da seçebilirsiniz'); } }

  // --- Ölçülerin yeri ---
  const etiket = i => ETIKET.find(q => q[1].test(f(i)) && !(q[0] === 'g' && f(i) === 'en' && /^(az|cok|fazla|buyuk|kucuk|iyi|ucuz|guzel|son|uygun)$/.test(f(i + 1))))?.[0];
  const masa = istek.tur === 'masa' || istek.tur === 'calisma', sinir = (a, v) => { const t = TIPLER[istek.tur]; return !t || v >= t[a][0] && v <= t[a][1]; }, verilen = {}, kaynak = {}; let sira = null, siraNot = '';
  const koy = (a, v, o) => { if (verilen[a] !== undefined) { ek.set(o.i, 'Bu ölçü iki kez yazılmış; ilki kullanıldı.'); return false; } verilen[a] = v; kaynak[a] = o; kullan(o); return true; };
  // "en x boy x derinlik" sırası
  let etSira = null; for (let i = 0; i < s.length; i++) if (etiket(i) && f(i + 1) === 'x' && etiket(i + 2)) { const l = [etiket(i)]; let j = i + 1; while (f(j) === 'x' && etiket(j + 1)) { l.push(etiket(j + 1)); j += 2; } etSira = l; al(i, j); break; }
  const bagli = j => f(j) === 'x' || /^(e|a|ye|ya)$/.test(f(j)) && basta.has(j + 1) ? j + 1 : kesme(j) && /^(e|a|ye|ya)$/.test(f(j + 1)) && basta.has(j + 2) ? j + 2 : 0;
  for (const o of olculer) {
    if (o.tamam || s[o.i].aralik) { if (s[o.i].aralik && !o.tamam) { ek.set(o.i, 'Aralık okunmaz; tek ölçü yazın.'); o.tamam = true; } continue; }
    const g = [o]; let e = o; for (let j; (j = bagli(e.j)) && basta.get(j) && !basta.get(j).tamam;) { al(e.j, j); e = basta.get(j); g.push(e); }
    if (g.length > 1) { // 90x200x35
      if (g.every(q => q.n === undefined || q.n === 0)) ; else { const son = [...g].reverse().find(q => q.mm !== undefined); if (son && son === g.at(-1)) { const b = son.mm >= 1000 && s[son.j - 1]?.f.startsWith('m') && birim(s[son.j - 1]) === 1000 ? 1000 : birim(s[son.j - 1]) || 10; for (const q of g) if (q.mm === undefined) q.mm = q.n * (b === 1000 && q.n >= 10 ? 10 : b); } } // birim sonda yazılmışsa hepsinindir
      const v = g.map(q => mmYap(q, g)); const birak = neden => { for (const q of g) q.tamam = true; for (let i = o.i; i < e.j; i++) s[i].tamam = false; ek.set(o.i, neden); }; if (g.length > 3) { birak('En çok üç ölçü okunur: en, boy, derinlik.'); continue; }
      const et = etiket(e.j); let l;
      if (etSira?.length === g.length) { l = etSira; sira = null; }
      else if (et && g.length === 2) { al(e.j); l = masa && et === 'boy' ? ['d', 'L'] : et === 'g' ? ['boy', 'g'] : [masa && et === 'L' ? 'd' : 'g', et]; }
      else {
        const aday = g.length === 3 ? masa ? [['g', 'd', 'y'], ['g', 'y', 'd']] : [['g', 'y', 'd'], ['g', 'd', 'y']] : masa ? [['g', 'd'], ['g', 'y']] : [['g', 'y'], ['g', 'd']];
        const uyan = istek.tur ? aday.filter(l => l.every((a, i) => sinir(a, v[i]))) : []; l = uyan[0] || aday[0]; sira = l; if (uyan.length > 1) siraNot = 'Sırası yazılmamış; yanlışsa “en, boy, derinlik” sözleriyle yazın';
      }
      if (l.every(a => verilen[a] === undefined)) l.forEach((a, i) => koy(a, v[i], g[i])); else birak('Bu ölçü iki kez yazılmış; ilki kullanıldı.'); continue;
    }
    // Tek ölçü: etiketi önünde ya da arkasında
    let b = o.i - 1; while (s[b] && (/^[:=]$/.test(s[b].ham) || /^(yaklasik|olarak)$/.test(f(b)))) b--;
    const once = bos(b) && etiket(b), q = basta.get(o.j + 1), v0 = q && mmYap(q), ara = bos(o.j) && etiket(o.j), sonra = ara && !(ara !== 'g' && !once && q && !q.tamam && !etiket(q.j) && f(q.j) !== 'x' && sinir(ara === 'boy' ? 'y' : ara === 'L' ? 'g' : ara, v0)) && ara, et = once || sonra;
    if (et) { const v = mmYap(o), p = once ? b : o.j; if (koy(et, v, o)) { al(p); if (once) al(b, o.i); } else o.tamam = true; continue; }
    if (o.n !== undefined) { // birimsiz ve etiketsiz: yalnız tek başına ölçü sayılabiliyorsa
      const j = o.j, bil = !s[j] || s[j].im || s[j].tamam || o.lik || RENK.some(q => q[0].test(f(j)) || q[0].test(iki(j))) || /^(ahsap|istiyorum|olsun|olan)$/.test(f(j)), kisa = o.kesir && o.n < 10 && o.n >= 0.3; if (/^(tl|lira|bin|kisi)/.test(f(j)) || !bil || !(kisa || o.n >= 20 && o.n <= 400) || s[o.i].ham === '#') continue;
    }
    if (verilen.g === undefined && !olculer.some(q => q !== o && q.bekle)) { o.bekle = true; } else { ek.set(o.i, 'Hangi ölçü olduğu anlaşılmadı; “en, boy, derinlik” sözlerinden birini ekleyin.'); o.tamam = true; }
  }
  const tek = olculer.find(o => o.bekle); let tekNot = ''; if (tek) { if (verilen.g === undefined && !(masa && verilen.L !== undefined)) { if (koy('g', mmYap(tek), tek)) tekNot = 'Hangi kenar olduğu yazılmamış, genişlik sayıldı'; } else ek.set(tek.i, 'Hangi ölçü olduğu anlaşılmadı; “en, boy, derinlik” sözlerinden birini ekleyin.'); }
  // Uzunluk ve "boy": masada uzun kenar, öbür mobilyada yükseklik
  const not = {}; if (tekNot) not.g = tekNot; const V = verilen, tasi = (a, b, n) => { V[b] = V[a]; kaynak[b] = kaynak[a]; delete V[a]; if (n) not[b] = n; };
  if (V.L !== undefined) { if (V.g === undefined) tasi('L', 'g', 'Uzunluk genişlik olarak alındı'); else if (masa && V.d === undefined) { tasi('g', 'd', 'Masada en, derinlik olarak alındı'); tasi('L', 'g', 'Uzun kenar'); } else if (V.boy === undefined && V.y === undefined) tasi('L', 'y', 'Uzunluk yükseklik olarak alındı'); else ek.set(kaynak.L.i, 'Uzunluğun hangi kenar olduğu anlaşılmadı.'); }
  if (V.boy !== undefined) {
    const yukseklikOlur = istek.tur && sinir('y', V.boy), uzunOlur = istek.tur && sinir('g', V.boy);
    if (V.y !== undefined || !yukseklikOlur && uzunOlur && (V.g === undefined || masa && V.d === undefined)) {
      if (V.g === undefined) tasi('boy', 'g', '“Boy” uzunluk olarak alındı; yükseklik demek istediyseniz “yükseklik” yazın'); else if (masa && V.d === undefined) { tasi('g', 'd', '“En” derinlik olarak alındı'); tasi('boy', 'g', '“Boy” uzunluk olarak alındı'); } else ek.set(kaynak.boy.i, '“Boy”un hangi kenar olduğu anlaşılmadı.');
    } else tasi('boy', 'y', masa ? '“Boy” yükseklik olarak alındı; uzunluk demek istediyseniz “uzunluk” yazın' : '');
  }
  for (const a of ['L', 'boy']) if (V[a] !== undefined) { const o = kaynak[a]; for (let i = o.i; i < o.j; i++) s[i].tamam = false; }
  for (const a of ['g', 'y', 'd']) if (V[a] !== undefined) istek[a] = Math.round(V[a]);

  // Masada çekmece isteği: çalışma masası ya da altına keson
  if (istek.tur === 'masa' && istek.cekmece) {
    const C = TIPLER.calisma, olur = ['g', 'y', 'd'].every(a => istek[a] === undefined || istek[a] >= C[a][0] && istek[a] <= C[a][1]);
    if (!istek.keson && ana.ne !== 'yemek' && olur) { istek.tur = 'calisma'; turNot = 'Çekmeceli masa istediğiniz için çalışma masası seçildi'; }
    else { istek.keson = true; if (istek.yan?.cekmece) { const { cekmece, ...y } = istek.yan; istek.yan = { ...y, keson: y.keson || (cekmece === 'sol' ? 'sol' : 'sag') }; } turNot = 'Masada çekmece, altına giren tekerlekli kesonla olur'; }
  }
  if (istek.tur === 'keson') delete istek.keson;

  // --- Anlatım ---
  const AD = { g: 'Genişlik', y: 'Yükseklik', d: 'Derinlik' }, bas = []; if (istek.tur) bas.push({ ad: 'Mobilya', deger: TIPLER[istek.tur].ad, not: turNot });
  for (const a of ['g', 'y', 'd']) if (istek[a] !== undefined) { const o = kaynak[a], b = o?.birimsiz; bas.push({ ad: masa && a === 'g' ? 'Uzunluk' : AD[a], deger: `${cm(istek[a])} cm`, not: [not[a], b === 1 ? 'Birimi yazılmamış, milimetre sayıldı' : b === 1000 ? 'Birimi yazılmamış, metre sayıldı' : b && !sira && o.yalin ? 'Birimi yazılmamış, santimetre sayıldı' : ''].filter(Boolean).join('. ') }); }
  if (sira) bas.push({ ad: 'Ölçü sırası', deger: sira.map(a => AD[a].toLocaleLowerCase('tr')).join(' × '), not: siraNot });
  for (const [a, , ad] of SAYILAN) if (istek[a] !== undefined) { const n = istek[a], y = istek.yan?.[a]; bas.push({ ad, deger: (n === false ? 'istenmiyor' : n === true ? 'olsun' : `${n} adet`) + (y && n !== false ? `, ${YAN_AD[y]}` : ''), not: a === 'raf' && typeof n === 'number' ? 'Bir sütundaki raf sayısı' : ek.get('alti') && a === 'kapak' ? '“Altı” sayı olarak okundu; “alt kısmı” demek istediyseniz kapakların yerini “İç düzen” adımında değiştirin' : '' }); }
  if (istek.keson) bas.push({ ad: 'Keson', deger: 'masanın altına, tekerlekli' + (istek.yan?.keson ? `, ${YAN_AD[istek.yan.keson]}` : ''), not: '' });
  anlasilan.unshift(...bas);

  // Kalan sözler: yan yana olanlar tek parça
  let k = null; const bitir = () => { if (!k) return; const parca = metin.slice(s[k[0]].a, s[k[1]].b), sf = s.slice(k[0], k[1] + 1).map(q => q.f).join(' '); let neden = ''; for (let i = k[0]; i <= k[1]; i++) neden ||= ek.get(i) || ''; neden ||= NEDEN.find(q => q[0].test(sf))?.[1] || ''; anlasilmayan.push({ metin: parca, neden }); k = null; };
  const dolgu = i => !s[i].tamam && (s[i].im && !/^[₺%]$/.test(s[i].ham) || DOLGU.test(s[i].f) || s[i].f === 'x' || s[i].soz === 'bir');
  for (let i = 0; i < s.length; i++) { if (s[i].tamam) { if (!kesme(i) || !k) bitir(); } else if (!dolgu(i)) k = k ? [k[0], i] : [i, i]; else if (k && !DOLGU.test(s[i].f) && !s[i].im) k = [k[0], i]; }
  bitir(); if (tam.length > CUMLE_SINIR) anlasilmayan.push({ metin: tam.slice(CUMLE_SINIR, CUMLE_SINIR + 40).trim() + '…', neden: `Yazının yalnız ilk ${CUMLE_SINIR} harfi okundu.` });
  return { istek, anlasilan, anlasilmayan };
}
