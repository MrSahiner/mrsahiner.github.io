# CLAUDE.md — mrsahiner.com ve müşteri demoları

Her oturumda önce bunu oku. Sitenin yapısı ve komutları için `README.md`.

## Kim
- Muhammed Salim Şahiner (GitHub: MrSahiner). Yozgat Bozok Üniversitesi Bilgisayar Mühendisliği 4. sınıf, freelance web/mobil işler yapıyor.
- **Her zaman Türkçe yanıt ver.** Kısa ve net ol.
- Bu repo kişisel sitesi mrsahiner.com (Astro, GitHub Pages). Repo **herkese açık**: gizli bilgi, şifre, müşterinin paylaşmadığı kişisel veri koyma.

## Müşteri demoları
Yozgat'ta web sitesi olmayan işletmelere, onlar için hazırlanmış örnek sitelerle müşteri arıyor. Demolar `https://mrsahiner.com/demo/<klasör>/` altında, arama motorlarına kapalı (`public/_headers` içinde `/demo/*` için `X-Robots-Tag: noindex` ve CSP gevşetmesi var).

| Klasör (`public/demo/`) | Kaynak (`demolar/kaynak/`) | İşletme |
| --- | --- | --- |
| `ms-yapi` | yok, doğrudan `index.html` | MS Yapı Emlak (360° tur: `tur/`, Pannellum `vendor/`) |
| `sena-onder` | `avukat.src.html` | Av. Rukiye Sena Önder Hukuk Bürosu |
| `special-dental` | `dis.src.html` | Special Dental Hacettepe Ağız ve Diş Sağlığı Polikliniği |
| `bilge-mimarlik` | `mimarlik.src.html` | Bilge Mimarlık |
| `sc-dent` | `scdent.src.html` | SC Dent Ağız ve Diş Sağlığı Polikliniği (Karatepe TOKİ) |
| `ee-hukuk` | `ee.src.html` | E&E Hukuk Bürosu |
| `alper-hokelekli` | `alper.src.html` | Mimar Alper Hökelekli |
| `meta-gayrimenkul` | `meta.src.html` | META Gayrimenkul (örnek ilanlar) |
| `cankaya-emlak` | `cankaya.src.html` | Çankaya Emlak Danışmanlığı (gerçek logo `logo.png`, emlakjet ilanları) |
| `mehmet-yaman-aktar` | `aktar.src.html` | Mehmet Yaman Aktar (tasarım demosu) |
| `mehmet-yaman-aktar/site` | yok (statik dışa aktarım) | Aktarın gerçek sitesinin örnek veriyle önizlemesi |

Mehmet Yaman Aktar artık gerçek müşteri: kodu ayrı özel repoda (`MrSahiner/mehmet-yaman-aktar`), o reponun CLAUDE.md'sinde anlaşma ve kararlar var.

### Demo düzenleme akışı
1. `demolar/kaynak/<ad>.src.html` dosyasını düzenle. Ortak parçalar: `core.css` (bileşen stilleri), `core.js` (tema, kart eğimi, mıknatıs butonlar, paralaks, belirme), `icons.svg` (ikonlar). Kaynakta `/*CORE_CSS*/`, `<!--ICONS-->`, `/*CORE_JS*/` yer tutucuları var.
2. `python3 demolar/derle.py <ad>` → `public/demo/<klasör>/index.html` yazılır. Unsplash adresleri otomatik `img/<kimlik>.jpg` yoluna çevrilir; eksik görseller listelenir.
3. Eksik görsel varsa indir (aşağıda), sonra ekran görüntüsüyle kontrol et, dal → PR → CI yeşil → squash merge → yayını ve canlı sayfayı kontrol et.
- `public/demo/` ve `demolar/` Prettier dışında (`.prettierignore`).
- Yeni demo: en yakın kaynağı kopyala (`meta`/`cankaya` emlak, `avukat`/`ee` hukuk, `dis`/`scdent` sağlık, `mimarlik`/`alper` mimarlık, `aktar` dükkân), `derle.py` içindeki `DEMOLAR` tablosuna ekle.

### Görsel indirme
Bulut oturumundan Unsplash'e erişilemeyebilir. Çözüm: tek seferlik GitHub Actions işi.
1. `demolar/gorsel-indir.yml.ornek` dosyasını `.github/workflows/demo-images.yml` olarak kopyala, `branches:` satırına çalıştığın dalın adını yaz.
2. `scripts/demo-images.txt` oluştur; her satır: `<hedef yol> <adres> img` (`derle.py` eksik görselleri tam bu biçimde yazdırır; 360° panoramalar için son kelime `pano`).
3. Dala gönder; iş görselleri indirip dala commit'ler. `git pull` ile al.
4. Birleştirmeden önce iş dosyasını ve listeyi **sil**.
- Kullanmadan önce görsele bak: başlığa uymayan fotoğraf (ör. "4+1 daire" yazıp müstakil ev göstermek) değiştirilir ya da başlık düzeltilir.

### Demo içerik kuralları
- Bilgi uydurma; bilinmeyen bilgi `<span class="todo">[...]</span>` olarak kalır. İşletme bilgileri (adres, telefon, saat) internetten doğrulanmış olmalı.
- Stok fotoğraflar "Temsili görsel" etiketiyle.
- Avukat siteleri: TBB reklam yasağı — müvekkil referansı, başarı iddiası, "ücretsiz" yok.
- Sağlık siteleri: Sağlık Hizmetlerinde Tanıtım Yönetmeliği — önce/sonra ve hasta fotoğrafı yok, övgü yok, son güncelleme tarihi ve sorumlu hekim bilgisi.
- Aktar: sağlık iddiası ("X'e iyi gelir") yok.
- Ara / WhatsApp butonları gerçek işletme numaralarına gider; test ederken basma.

### Tasarım kuralları
- Önce mobil (390 px). Teslimden önce 390×844 ve 1366×900 ekran görüntüsüyle bak; taşma, kırık görsel, konsol hatası kontrol et.
- Var olan görseli, bölümü ya da animasyonu sormadan kaldırma.
- Renkler token üzerinden (`--primary`, `--accent`, `--ink`…), açık ve koyu tema birlikte; kontrast WCAG AA.
- Kullanıcı geri bildirimi örneği: Bilge Mimarlık açılışı "çok siyah" bulundu → açık, renkli açılışa çevrildi.

## Fiyat rehberi (Yozgat esnafı, Aralık 2026)
- Ödemesiz tanıtım sitesi + WhatsApp sipariş: ~12.000 TL kurulum + yıllık ~3.000 TL (pazarlık alt sınırı ~10.000).
- Ödemeli e-ticaret: 25–30 bin TL + aylık 750–1.000 TL bakım; sanal POS işletmenin vergi numarasıyla açılır.
- Tanıdık işlerinde kapsam yazılı netleşmeli.
- Şahıs şirketi Şubat 2027'de kurulacak; o zamana kadar ücret belgesi için gider pusulası.

## Git ve yayın
- `main`'e doğrudan gönderme: dal aç, PR, CI (`ci.yml`: Prettier + astro check) yeşil olunca squash merge. `deploy.yml` GitHub Pages'e yayınlar.
- Commit yazarı: Muhammed Salim Şahiner.
