// İşletme bilgileri: gerçek işletme için yalnızca burası doldurulur
const ISLETME = {
  telefon: '', // gösterilecek biçim
  whatsapp: '', // ülke koduyla, yalnızca rakam
  adres: '',
  harita: '', // harita bağlantısı
};

const $ = (id) => document.getElementById(id);
const sikistir = (x) => Math.min(1, Math.max(0, x));

if (ISLETME.telefon) for (const e of document.querySelectorAll('[data-telefon]')) { e.textContent = ISLETME.telefon; e.classList.remove('todo'); }
if (ISLETME.adres) for (const e of document.querySelectorAll('[data-adres]')) { e.textContent = ISLETME.adres; e.classList.remove('todo'); }
if (ISLETME.harita) $('harita').href = ISLETME.harita;

// Kaydırma ilerledikçe sonraki vaktin karesini öncekinin üstüne açar
(() => {
  const sahne = $('sahne');
  const kareler = [...sahne.querySelectorAll('img[data-bas]')];
  const adimlar = [...sahne.querySelectorAll('.adim')];
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  let bekliyor = false;
  const ciz = () => {
    bekliyor = false;
    const yol = Math.max(1, sahne.offsetHeight - innerHeight);
    const t = sakin.matches ? 0.67 : sikistir(-sahne.getBoundingClientRect().top / yol);
    for (const k of kareler) {
      const a = sikistir((t - k.dataset.bas) / (k.dataset.son - k.dataset.bas));
      k.style.opacity = a * a * (3 - 2 * a);
    }
    // gökyüzü karardıkça yazı arkasındaki perde açılır, yıldızlar görünür
    sahne.style.setProperty('--perde', (1 - 0.75 * sikistir((t - 0.6) / 0.3)).toFixed(2));
    const dk = Math.round((16 * 60 + sikistir(t / 0.95) * 375) / 5) * 5;
    $('saat').textContent = `${Math.floor(dk / 60)}.${String(dk % 60).padStart(2, '0')}`;
    const sira = sakin.matches ? 0 : t < 0.16 ? 0 : t < 0.42 ? 1 : t < 0.7 ? 2 : 3;
    adimlar.forEach((x, i) => { x.classList.toggle('su', i === sira); x.inert = i !== sira; });
  };
  const iste = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(ciz); } };
  addEventListener('scroll', iste, { passive: true });
  addEventListener('resize', iste);
  sakin.addEventListener('change', iste);
  ciz();
})();

// Müsaitlik formu: bilgi saklamaz, WhatsApp mesajı hazırlar
(() => {
  const sayi = { gece: 1, kisi: 2 };
  const ust = { gece: 14, kisi: 10 };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const uzun = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const bugun = new Date();
  const cumartesi = new Date(bugun);
  cumartesi.setDate(bugun.getDate() + (((6 - bugun.getDay() + 7) % 7) || 7));
  $('gir').min = iso(bugun);
  $('gir').value = iso(cumartesi);
  const ciz = () => {
    $('gece').textContent = sayi.gece;
    $('kisi').textContent = sayi.kisi;
    const taban = `https://wa.me/${ISLETME.whatsapp}`;
    const yer = $('yer').value;
    if (!$('gir').value || $('gir').value < $('gir').min) {
      $('ozet').textContent = 'Bugün ya da sonrası için bir giriş tarihi seçin, mesajınızı hazırlayalım.';
      $('git').removeAttribute('href');
      return;
    }
    const giris = new Date(`${$('gir').value}T12:00`);
    const cikis = new Date(giris);
    cikis.setDate(cikis.getDate() + sayi.gece);
    $('ozet').textContent = `${yer}, ${sayi.kisi} kişi. Giriş ${uzun(giris)}, çıkış ${uzun(cikis)}.`;
    $('git').href = `${taban}?text=${encodeURIComponent(`Merhaba, ${yer.toLocaleLowerCase('tr')} için ${uzun(giris)} girişli ${sayi.gece} gece, ${sayi.kisi} kişi müsait mi?`)}`;
  };
  $('sor').addEventListener('click', (e) => {
    const d = e.target.closest('[data-h]');
    if (!d) return;
    const h = d.dataset.h;
    sayi[h] = Math.min(ust[h], Math.max(1, sayi[h] + Number(d.dataset.d)));
    ciz();
  });
  $('sor').addEventListener('change', ciz);
  $('sor').addEventListener('submit', (e) => e.preventDefault());
  for (const x of document.querySelectorAll('[data-yer]')) x.addEventListener('click', () => {
    $('yer').value = x.dataset.yer;
    ciz();
    $('sor').scrollIntoView({ block: 'center' });
    $('gir').focus({ preventScroll: true });
  });
  ciz();
})();

// Getirilecekler listesi cihazda hatırlanır
(() => {
  const ANAHTAR = 'ornek-bungalov-liste';
  const kutular = [...document.querySelectorAll('#liste input')];
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR)) || []; for (const x of kutular) x.checked = k.includes(x.name); } catch {}
  $('liste').addEventListener('change', () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(kutular.filter((x) => x.checked).map((x) => x.name))); } catch {} });
})();

// Ateş çıtırtısı: ses dosyası yok, tarayıcı üretir
(() => {
  const b = $('ses');
  let ses = null;
  let kazanc = null;
  let durdur = 0;
  b.addEventListener('click', () => {
    if (!ses) {
      ses = new AudioContext();
      const N = ses.sampleRate * 4;
      const tampon = ses.createBuffer(1, N, ses.sampleRate);
      const d = tampon.getChannelData(0);
      let l = 0;
      for (let i = 0; i < N; i++) { l = l * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = l * 1.6; }
      for (let c = 0; c < 46; c++) {
        const s = Math.floor(Math.random() * (N - 900));
        const v = 0.1 + Math.random() * 0.5;
        for (let i = 0; i < 700; i++) d[s + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / (40 + Math.random() * 60));
      }
      const q = ses.createBufferSource();
      q.buffer = tampon; q.loop = true;
      kazanc = ses.createGain(); kazanc.gain.value = 0;
      q.connect(kazanc).connect(ses.destination); q.start();
    }
    const acik = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', acik);
    b.textContent = acik ? 'Ateş sesini kapat' : 'Ateş sesini aç';
    clearTimeout(durdur);
    ses.resume();
    kazanc.gain.setTargetAtTime(acik ? 0.5 : 0, ses.currentTime, 0.3);
    if (!acik) durdur = setTimeout(() => ses.suspend(), 1500);
  });
  document.addEventListener('visibilitychange', () => {
    if (!ses) return;
    if (document.hidden) ses.suspend();
    else if (b.getAttribute('aria-pressed') === 'true') ses.resume();
  });
})();

// Tema ve KVKK penceresi
(() => {
  const kok = document.documentElement;
  const b = $('tema');
  const yaz = () => { const koyu = kok.dataset.theme === 'dark'; b.textContent = koyu ? 'Gündüz' : 'Gece'; b.setAttribute('aria-label', koyu ? 'Açık temaya geç' : 'Koyu temaya geç'); };
  b.addEventListener('click', () => { kok.dataset.theme = kok.dataset.theme === 'dark' ? 'light' : 'dark'; yaz(); try { localStorage.setItem('ornek-bungalov-tema', kok.dataset.theme); } catch {} });
  yaz();
  $('kvac').addEventListener('click', () => $('kvkk').showModal());
  $('kvkapat').addEventListener('click', () => $('kvkk').close());
})();
