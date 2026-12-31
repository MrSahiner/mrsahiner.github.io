import type { Lang } from "../i18n/ui";
import type { IconName } from "../components/ui/Icon.astro";
import type { ImageMetadata } from "astro";
import type { Category } from "./projects";

import adiguzellerDesktop from "../assets/projects/adiguzeller/masaustu.png";
import adiguzellerPhone from "../assets/projects/adiguzeller/telefon.png";
import aktarDesktop from "../assets/projects/mehmet-yaman-aktar/masaustu.png";
import aktarPhone from "../assets/projects/mehmet-yaman-aktar/telefon.png";

type Localized = Record<Lang, string>;

/** Müşteriler için yapılıp yayına alınan işler. Detay sayfası yok; kart canlı siteye bağlanır. */
export interface ClientWork {
  slug: string;
  name: string;
  meta: Localized;
  pitch: Localized;
  features: { icon: IconName; text: Localized }[];
  tags: string[];
  categories: Category[];
  liveUrl: string;
  /** Ekran görüntüleri canlı siteden alındı (açık tema). */
  cover: { desktop: ImageMetadata; phone: ImageMetadata };
}

export const clientWorks: ClientWork[] = [
  {
    slug: "adiguzeller",
    name: "Adıgüzeller AVM",
    meta: { tr: "Müşteri işi · 2026 · Web", en: "Client work · 2026 · Web" },
    pitch: {
      tr: "Yozgat'taki bir halı, mobilya ve ev tekstili mağazası için 15 markanın 8.279 ürününü bir araya getiren katalog sitesi.",
      en: "A catalogue site bringing together 8,279 products from 15 brands for a rug, furniture and home textile store in Yozgat.",
    },
    features: [
      {
        icon: "file-text",
        text: {
          tr: "Markaların sitelerinden ve PDF kataloglarından betiklerle toplanan, şemayla doğrulanan ürün verisi",
          en: "Product data collected by scripts from brand websites and PDF catalogues, validated against a schema",
        },
      },
      {
        icon: "sparkles",
        text: {
          tr: "Marka, tür ve özellik filtreleri; Türkçe karakterlere duyarsız, öneri sunan arama",
          en: "Brand, type and attribute filters; search with suggestions that tolerates Turkish characters",
        },
      },
      {
        icon: "map-pin",
        text: {
          tr: "Yerel SEO: yapılandırılmış veri, site haritası, Search Console ve Google İşletme Profili",
          en: "Local SEO: structured data, sitemap, Search Console and Google Business Profile",
        },
      },
    ],
    tags: ["Astro", "TypeScript", "Tailwind CSS", "Zod", "Cloudflare Workers"],
    categories: ["web"],
    liveUrl: "https://adiguzelleryozgat.com",
    cover: { desktop: adiguzellerDesktop, phone: adiguzellerPhone },
  },
  {
    slug: "mehmet-yaman-aktar",
    name: "Mehmet Yaman Aktar",
    meta: { tr: "Müşteri işi · 2026 · Web", en: "Client work · 2026 · Web" },
    pitch: {
      tr: "Yozgat'taki bir aktar için sepeti hazır bir WhatsApp mesajına dönüştüren ürün sitesi ve dükkân sahibinin kullandığı yönetim paneli.",
      en: "A product site for a herbalist in Yozgat that turns the basket into a ready WhatsApp message, plus an admin panel for the shop owner.",
    },
    features: [
      {
        icon: "message",
        text: {
          tr: "Sepet dükkânın WhatsApp'ına hazır mesaj olarak gider; müşteri verisi tutulmaz",
          en: "The basket goes to the shop's WhatsApp as a ready message; no customer data is stored",
        },
      },
      {
        icon: "shield-check",
        text: {
          tr: "Girişli yönetim paneli: ürün, kilo ya da paket fiyatı, fotoğraf ve kategori yönetimi",
          en: "Admin panel with login: products, per-kilo or per-pack prices, photos and categories",
        },
      },
      {
        icon: "globe",
        text: {
          tr: "Cloudflare Workers ve D1 ile ücretsiz planda çalışan API ve veritabanı",
          en: "API and database on the free plan with Cloudflare Workers and D1",
        },
      },
    ],
    tags: ["JavaScript", "Cloudflare Workers", "D1 (SQLite)", "HTML", "CSS"],
    categories: ["web", "backend"],
    liveUrl: "https://mehmetyamanaktar.com",
    cover: { desktop: aktarDesktop, phone: aktarPhone },
  },
];
